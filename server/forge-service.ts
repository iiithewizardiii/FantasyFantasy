import { storage } from "./storage";
import type { AuthUser, Recipe, RecipeIngredient, GearEffect } from "@shared/schema";
import { db } from "./db";
import { sql } from "drizzle-orm";
import { getGearName, getGearRarity } from "@shared/gearUtils";

export interface ForgeIngredient {
  inventoryId: number;
  itemType: 'gear' | 'treasure' | 'craftingMaterial';
  itemId: number;
  quantity: number;
}

export interface ForgeResult {
  success: boolean;
  resultItem?: {
    itemType: 'gear' | 'treasure' | 'craftingMaterial';
    itemId: number;
    name: string;
    category?: string;
    thumbnailImageId?: number | null;
    gearPayload?: any;
  };
  xpAwarded?: number;
  message: string;
  recipeBookEntry?: {
    isNew: boolean;
    recipeName: string;
  };
  debugInfo?: {
    recipeMatched: string | null;
    baseChance: number;
    factionBonus: number;
    elementBonus: number;
    totalChance: number;
    roll: number;
  };
}

/**
 * Attempts to forge items based on a recipe or random combination
 */
export async function forgeItems(
  user: AuthUser,
  ingredients: ForgeIngredient[],
  tomeId?: number
): Promise<ForgeResult> {
  // Validate that user has all ingredients by inventory ID
  const hasItems = await storage.hasInventoryItemsByIds(
    user.id,
    ingredients.map(ing => ({
      inventoryId: ing.inventoryId,
      quantity: ing.quantity
    }))
  );

  if (!hasItems) {
    return {
      success: false,
      message: "You don't have all the required items!"
    };
  }

  // If tome is provided, get the recipe from it
  let recipe: Recipe | null = null;
  if (tomeId) {
    const tome = await storage.getCraftingMaterialById(tomeId);
    if (tome && tome.recipeId) {
      recipe = (await storage.getRecipeById(tome.recipeId)) || null;
    }
  }

  // If no tome, try to match ingredients to a recipe
  if (!recipe) {
    const allRecipes = await storage.getAllRecipes();
    recipe = await findMatchingRecipe(allRecipes, ingredients);
  }

  // Calculate success chance
  const baseChance = recipe ? recipe.baseChance : 50; // 50% base for random forging
  const factionBonus = calculateFactionBonus(user);
  const elementBonus = calculateElementBonus(user);
  const totalChance = Math.min(100, baseChance + factionBonus + elementBonus);

  // Roll for success
  const roll = Math.random() * 100;
  const success = roll <= totalChance;

  const debugInfo = {
    recipeMatched: recipe?.name || null,
    baseChance,
    factionBonus,
    elementBonus,
    totalChance,
    roll
  };

  if (!success) {
    return {
      success: false,
      message: "The forging failed! No items were consumed.",
      debugInfo
    };
  }

  // Only consume ingredients if successful - use inventory IDs for accurate removal
  // For modifier upgrades, don't consume the gear piece (it gets modified in place)
  const ingredientsToConsume = recipe?.resultType === 'modifierUpgrade'
    ? ingredients.filter(ing => ing.itemType !== 'gear')
    : ingredients;

  if (ingredientsToConsume.length > 0) {
    await storage.consumeInventoryItemsByIds(
      user.id,
      ingredientsToConsume.map(ing => ({
        inventoryId: ing.inventoryId,
        quantity: ing.quantity
      }))
    );
  }

  // Success! Create the result item
  if (!recipe) {
    return {
      success: false,
      message: "No recipe matched your ingredients. Items were consumed.",
      debugInfo
    };
  }

  let resultItem;

  if (recipe.resultType === 'modifierUpgrade') {
    const upgradePayload = (recipe as any).modifierUpgradePayload;
    if (!upgradePayload || !upgradePayload.sourceModifierId || !upgradePayload.targetModifierId) {
      return {
        success: false,
        message: "This recipe is misconfigured — missing modifier upgrade data.",
        debugInfo
      };
    }

    const gearIngredient = ingredients.find(ing => ing.itemType === 'gear');
    if (!gearIngredient) {
      return {
        success: false,
        message: "A gear item is required for modifier upgrades.",
        debugInfo
      };
    }

    const inventoryItem = await storage.getInventoryItemById(gearIngredient.inventoryId);
    if (!inventoryItem || !inventoryItem.gearPayload) {
      return {
        success: false,
        message: "Could not find the gear item in your inventory.",
        debugInfo
      };
    }

    const gearPayload = typeof inventoryItem.gearPayload === 'string'
      ? JSON.parse(inventoryItem.gearPayload)
      : JSON.parse(JSON.stringify(inventoryItem.gearPayload));

    const affixes = gearPayload.affixes || [];
    const sourceId = upgradePayload.sourceModifierId;
    const targetId = upgradePayload.targetModifierId;

    const sourceEffect = await storage.getGearEffect(sourceId);
    if (!sourceEffect) {
      return {
        success: false,
        message: "Source modifier not found in the system.",
        debugInfo
      };
    }

    const targetEffect = await storage.getGearEffect(targetId);
    if (!targetEffect) {
      return {
        success: false,
        message: "Target modifier not found in the system.",
        debugInfo
      };
    }

    const affixIndex = affixes.findIndex((a: any) =>
      a.name === sourceEffect.name && a.subsection === 'modifier'
    );
    if (affixIndex === -1) {
      return {
        success: false,
        message: `The gear does not have the "${sourceEffect.name}" modifier to upgrade.`,
        debugInfo
      };
    }

    gearPayload.affixes[affixIndex] = {
      ...gearPayload.affixes[affixIndex],
      name: targetEffect.name,
      effects: targetEffect.effects,
      subsection: targetEffect.subsection,
      thumbnailId: targetEffect.thumbnailId,
    };

    gearPayload.name = getGearName(gearPayload);

    await storage.updateInventoryGearPayload(inventoryItem.id, gearPayload);

    const affixCount = gearPayload.affixes?.length || 1;
    const rarityMap: Record<number, string> = { 1: 'Common', 2: 'Uncommon', 3: 'Rare', 4: 'Epic', 5: 'Legendary', 6: 'Radiant' };
    const rarity = rarityMap[affixCount] || 'Common';
    const section = gearPayload.section || 'item';
    const gearType = section.charAt(0).toUpperCase() + section.slice(1);
    const category = `${rarity} ${gearType}`;
    const baseItemThumbnailId = gearPayload?.affixes?.find((a: any) => a.subsection === 'item')?.thumbnailId || null;

    resultItem = {
      itemType: 'gear' as const,
      itemId: 0,
      name: getGearName(gearPayload),
      category,
      thumbnailImageId: baseItemThumbnailId,
      gearPayload
    };
  } else if (recipe.resultType === 'gear') {
    // Generate gear with affixes
    const gearPayload = await generateGearPayload(recipe);

    // All gear uses itemId: 0 and stacks by gearPayload
    const uniqueGearId = 0;

    await storage.addInventoryItem(
      user.id,
      'gear',
      uniqueGearId,
      1,
      gearPayload
    );

    // Build category string like "Uncommon Weapon"
    const rarity = gearPayload.rarity || 'Common';
    const gearType = gearPayload.type || 'Item';
    const category = `${rarity} ${gearType}`;

    // Extract thumbnail from base item affix (first affix is always the base item)
    const baseItemThumbnailId = gearPayload?.affixes?.[0]?.thumbnailId || null;
    
    resultItem = {
      itemType: 'gear' as const,
      itemId: uniqueGearId,
      name: getGearName(gearPayload),
      category,
      thumbnailImageId: baseItemThumbnailId,
      gearPayload
    };
  } else {
    // Simple item (treasure or crafting material)
    if (!recipe.resultItemId) {
      throw new Error(`Recipe ${recipe.name} is missing resultItemId for ${recipe.resultType}`);
    }

    await storage.addInventoryItem(
      user.id,
      recipe.resultType,
      recipe.resultItemId,
      1
    );

    // Get the actual item name and details from storage
    let itemName = recipe.name;
    let thumbnailImageId: number | null = null;
    let category = recipe.resultType === 'treasure' ? 'Treasure' : 'Crafting Material';
    
    if (recipe.resultType === 'treasure') {
      const treasure = await storage.getTreasureById(recipe.resultItemId);
      if (treasure) {
        itemName = treasure.name;
        thumbnailImageId = treasure.thumbnailImageId || null;
        category = treasure.category ? `${treasure.category} Treasure` : 'Treasure';
      }
    } else if (recipe.resultType === 'craftingMaterial') {
      const material = await storage.getCraftingMaterialById(recipe.resultItemId);
      if (material) {
        itemName = material.name;
        thumbnailImageId = material.thumbnailImageId || null;
        category = 'Crafting Material';
      }
    }

    resultItem = {
      itemType: recipe.resultType,
      itemId: recipe.resultItemId,
      name: itemName,
      category,
      thumbnailImageId
    };
  }

  // Get forge settings for XP reward (clamp to non-negative for defense-in-depth)
  const forgeSettings = await storage.getForgePageSettings();
  const craftingXpReward = Math.max(0, forgeSettings?.craftingXpReward ?? 10);
  
  // Award XP to the user (only if XP > 0)
  if (craftingXpReward > 0) {
    await storage.awardUserXp(user.id, craftingXpReward);
  }

  // Track stats for achievements
  const { incrementStatAndCheckAchievements } = await import("./achievement-service");
  await incrementStatAndCheckAchievements(user.id, 'items_crafted');
  if (recipe.resultType === 'gear') {
    await incrementStatAndCheckAchievements(user.id, 'gear_collected');
  } else if (recipe.resultType === 'treasure') {
    await incrementStatAndCheckAchievements(user.id, 'treasures_found');
  } else if (recipe.resultType === 'craftingMaterial') {
    await incrementStatAndCheckAchievements(user.id, 'crafting_materials_gathered');
  }

  // Record recipe discovery in player's recipe book
  let recipeBookEntry: { isNew: boolean; recipeName: string } | undefined;
  try {
    const result = await storage.recordRecipeDiscovery(user.id, recipe.id);
    recipeBookEntry = { isNew: result.isNew, recipeName: recipe.name };
  } catch (err) {
    console.error("Failed to record recipe discovery:", err);
  }

  return {
    success: true,
    resultItem,
    xpAwarded: craftingXpReward,
    message: `You successfully forged ${recipe.name}!`,
    recipeBookEntry,
    debugInfo
  };
}

/**
 * Find a recipe that matches the given ingredients
 */
async function findMatchingRecipe(recipes: Recipe[], ingredients: ForgeIngredient[]): Promise<Recipe | null> {
  const matches: { recipe: Recipe; specificity: number }[] = [];

  console.log(`[forge-match] Checking ${recipes.length} recipes against ${ingredients.length} provided ingredients: [${ingredients.map(i => `${i.itemType}:${i.itemId}(q${i.quantity})`).join(', ')}]`);

  for (const recipe of recipes) {
    let matched = false;
    if (recipe.resultType === 'modifierUpgrade') {
      const hasGear = ingredients.some(ing => ing.itemType === 'gear');
      if (!hasGear) continue;
      const nonGearIngredients = ingredients.filter(ing => ing.itemType !== 'gear');
      matched = await ingredientsMatchRecipe(nonGearIngredients, recipe.ingredients as RecipeIngredient[]);
    } else {
      matched = await ingredientsMatchRecipe(ingredients, recipe.ingredients as RecipeIngredient[]);
    }

    if (matched) {
      const specificity = getRecipeSpecificity(recipe.ingredients as RecipeIngredient[]);
      console.log(`[forge-match] Recipe "${recipe.name}" (id:${recipe.id}) MATCHED, specificity=${specificity}`);
      matches.push({ recipe, specificity });
    }
  }

  if (matches.length === 0) {
    console.log(`[forge-match] No recipes matched`);
    return null;
  }

  // Return the most specific match (highest specificity score)
  matches.sort((a, b) => b.specificity - a.specificity);
  console.log(`[forge-match] Selected best match: "${matches[0].recipe.name}" (specificity=${matches[0].specificity}) from ${matches.length} candidates`);
  return matches[0].recipe;
}

/**
 * Calculate how specific a recipe's requirements are.
 * Higher score = more specific = should be preferred when multiple recipes match.
 */
function getRecipeSpecificity(ingredients: RecipeIngredient[]): number {
  let score = 0;
  for (const ing of ingredients) {
    // Specific itemId is more restrictive than wildcard (null)
    if (ing.itemId !== null) score += 10;
    // Required rarity adds specificity
    if (ing.requiredRarity) score += 5;
    // Higher quantity requirements are more specific
    score += ing.quantity;
  }
  return score;
}

/**
 * Check if ingredients match a recipe
 */
async function ingredientsMatchRecipe(
  provided: ForgeIngredient[],
  required: RecipeIngredient[]
): Promise<boolean> {
  // Must have same number of ingredients
  if (provided.length !== required.length) {
    return false;
  }

  // Track unmatched required ingredients
  const unmatched = [...required];

  // For each provided ingredient, find a matching required ingredient
  for (const prov of provided) {
    let matchIdx = -1;

    for (let i = 0; i < unmatched.length; i++) {
      const req = unmatched[i];
      if (req.itemType !== prov.itemType) continue;
      if (req.itemId !== null && req.itemId !== prov.itemId) continue;
      if (prov.quantity < req.quantity) continue;

      // Check required rarity for gear ingredients
      if (req.requiredRarity && prov.itemType === 'gear') {
        const inventoryItem = await storage.getInventoryItemById(prov.inventoryId);
        if (!inventoryItem || !inventoryItem.gearPayload) continue;
        const parsedPayload = typeof inventoryItem.gearPayload === 'string'
          ? JSON.parse(inventoryItem.gearPayload)
          : inventoryItem.gearPayload;
        const rarityLevel = getGearRarity(parsedPayload);
        const rarityNames: Record<number, string> = { 1: 'Common', 2: 'Uncommon', 3: 'Rare', 4: 'Epic', 5: 'Legendary', 6: 'Radiant' };
        const actualRarity = rarityNames[rarityLevel] || 'Common';
        if (actualRarity !== req.requiredRarity) continue;
      }

      matchIdx = i;
      break;
    }

    if (matchIdx === -1) return false;
    unmatched.splice(matchIdx, 1);
  }

  return unmatched.length === 0;
}

/**
 * Calculate faction bonus (0-10 based on faction)
 */
function calculateFactionBonus(user: AuthUser): number {
  // Placeholder: Different factions could give different bonuses
  return user.factionId ? 5 : 0;
}

/**
 * Calculate element bonus (0-10 based on element level)
 */
function calculateElementBonus(user: AuthUser): number {
  // Element ranges from 1-10, gives 0-5 bonus
  const element = user.element || 5;
  return Math.floor(element / 2);
}

/**
 * Generate gear payload with affixes based on recipe
 */
async function generateGearPayload(recipe: Recipe): Promise<any> {
  const resultGearPayload = recipe.resultGearPayload as any;

  if (!resultGearPayload) {
    return null;
  }

  let baseItemData: any = null;
  
  // If baseItemId is specified, look it up; otherwise pick a random base item
  if (resultGearPayload.baseItemId) {
    baseItemData = await storage.getGearById(resultGearPayload.baseItemId);
    if (!baseItemData) {
      throw new Error(`Base item with id ${resultGearPayload.baseItemId} not found.`);
    }
  } else {
    // Pick a random base item (subsection 'item') for the given section
    const allEffects = await storage.getGearEffects(resultGearPayload.section);
    const baseItems = allEffects.filter(e => e.subsection === 'item');
    if (baseItems.length === 0) {
      throw new Error(`No base items found for section ${resultGearPayload.section}`);
    }
    const randomIndex = Math.floor(Math.random() * baseItems.length);
    baseItemData = baseItems[randomIndex];
  }

  const affixes = [];

  // Add base item as an affix (preserve thumbnailId if present)
  affixes.push({
    name: baseItemData.name,
    effects: baseItemData.effects || [],
    subsection: 'item',
    ...(baseItemData.thumbnailId && { thumbnailId: baseItemData.thumbnailId })
  });

  // Add fixed affixes (separate legendary/radiant for proper ordering)
  let legendaryAffix: any = null;
  let radiantAffix: any = null;
  const regularAffixes: any[] = [];
  
  if (resultGearPayload.fixedAffixes) {
    for (const fixedAffix of resultGearPayload.fixedAffixes) {
      const gearEffect = await storage.getGearEffect(fixedAffix.gearEffectId);
      if (gearEffect) {
        const affixData = {
          subsection: fixedAffix.subsection,
          name: gearEffect.name,
          effects: gearEffect.effects,
          thumbnailId: gearEffect.thumbnailId,
        };
        
        if (fixedAffix.subsection === 'legendary') {
          legendaryAffix = affixData;
        } else if (fixedAffix.subsection === 'radiant') {
          radiantAffix = affixData;
        } else {
          regularAffixes.push(affixData);
        }
      }
    }
  }
  
  // Add regular fixed affixes
  for (const affix of regularAffixes) {
    affixes.push(affix);
  }

  // Add random affixes
  const randomAffixCount = resultGearPayload.randomAffixCount || 0;
  if (randomAffixCount > 0) {
    const allEffects = await storage.getGearEffects(
      resultGearPayload.section
    );

    // Filter out item, legendary, and radiant subsections - these shouldn't be randomly added
    // (item is already set as base item, legendary/radiant are special tiers)
    const availableAffixes = allEffects.filter(
      e => e.subsection !== 'item' && e.subsection !== 'legendary' && e.subsection !== 'radiant'
    );

    // Also exclude subsection types already used by fixed affixes
    const usedSubsections = new Set(affixes.map(a => a.subsection));

    // Fisher-Yates shuffle for proper randomization
    const shuffled = [...availableAffixes];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    // Pick random affixes ensuring each has a unique subsection type
    const selected: typeof availableAffixes = [];
    for (const candidate of shuffled) {
      if (selected.length >= randomAffixCount) break;
      if (usedSubsections.has(candidate.subsection)) continue;
      selected.push(candidate);
      usedSubsections.add(candidate.subsection);
    }
    console.log(`[forge] Random affixes: requested=${randomAffixCount}, available=${availableAffixes.length}, selected=${selected.length} (${selected.map(s => `${s.subsection}:${s.name}`).join(', ')})`);

    for (const gearEffect of selected) {
      const affixData = {
        name: gearEffect.name,
        subsection: gearEffect.subsection,
        effects: gearEffect.effects,
        thumbnailId: gearEffect.thumbnailId,
      };
      affixes.push(affixData);
    }
  }

  // Add legendary affix if specified (must have at least 4 regular affixes to be legendary tier)
  // Affix count: item(1) + regular affixes = total; legendary needs 5 total (item + 4 others)
  if (legendaryAffix) {
    // Only add legendary if we have enough affixes for legendary tier
    // Legendary = 5 affixes total (including item)
    if (affixes.length >= 4) {
      affixes.push(legendaryAffix);
    } else {
      console.warn('[forge] Legendary affix specified but not enough total affixes for legendary tier, skipping');
    }
  }
  
  // Add radiant affix only if legendary is present (radiant requires legendary)
  if (radiantAffix) {
    const hasLegendary = affixes.some(a => a.subsection === 'legendary');
    if (hasLegendary) {
      affixes.push(radiantAffix);
    } else {
      console.warn('[forge] Radiant affix specified but no legendary affix present, skipping');
    }
  }

  // Calculate rarity from affix count
  const hasRadiant = affixes.some(a => a.subsection === 'radiant');
  const hasLegendary = affixes.some(a => a.subsection === 'legendary');
  
  let rarity: string;
  if (hasRadiant) {
    rarity = 'Radiant';
  } else if (hasLegendary) {
    rarity = 'Legendary';
  } else {
    // Count non-legendary, non-radiant affixes
    const affixCount = affixes.filter(a => a.subsection !== 'legendary' && a.subsection !== 'radiant').length;
    // Map affix count to rarity: 1=Common, 2=Uncommon, 3=Rare, 4=Epic
    const rarityMap: Record<number, string> = {
      1: 'Common',
      2: 'Uncommon',
      3: 'Rare',
      4: 'Epic'
    };
    rarity = rarityMap[affixCount] || (affixCount >= 4 ? 'Epic' : 'Common');
  }
  
  // Map section to gear type display name
  const typeMap: Record<string, string> = {
    weapon: 'Weapon',
    armor: 'Armor',
    item: 'Item'
  };
  const type = typeMap[resultGearPayload.section] || 'Item';

  const result = {
    section: resultGearPayload.section,
    baseItemId: resultGearPayload.baseItemId,
    affixes,
    rarity,
    type
  };
  console.log(`[forge] Generated gear: ${rarity} ${type}, ${affixes.length} affixes: [${affixes.map(a => `${a.subsection}:${a.name}`).join(', ')}]`);
  return result;
}