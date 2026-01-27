import type { IStorage } from './storage';

// In-memory cache for gear effects and percentages (TTL: 5 minutes)
const gearEffectsCache: Map<string, { data: any[]; timestamp: number }> = new Map();
const gearPercentagesCache: Map<string, { data: any; timestamp: number }> = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

async function getCachedGearEffects(storage: IStorage, section: string): Promise<any[]> {
  const cacheKey = `effects_${section}`;
  const cached = gearEffectsCache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  
  const effects = await storage.getGearEffects(section, undefined);
  gearEffectsCache.set(cacheKey, { data: effects, timestamp: Date.now() });
  return effects;
}

async function getCachedGearPercentages(storage: IStorage, section: string): Promise<any | null> {
  const cacheKey = `percentages_${section}`;
  const cached = gearPercentagesCache.get(cacheKey);
  
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  
  const config = await storage.getGearPercentagesConfig(section);
  gearPercentagesCache.set(cacheKey, { data: config, timestamp: Date.now() });
  return config;
}

// Default percentages for gear generation (used as fallback if no saved config)
const DEFAULT_PERCENTAGES = {
  oneAffixPercent: 10,
  twoAffixPercent: 20,
  threeAffixPercent: 30,
  fourAffixPercent: 35,
  legendPercent: 5,
  radiantPercent: 0
};

interface GearAffix {
  subsection: string;
  name: string;
  effects: any;
  thumbnailId?: number;
}

interface GeneratedGear {
  name: string;
  section: 'weapon' | 'armor' | 'item';
  affixCount: 1 | 2 | 3 | 4 | 5;
  isRadiant: boolean;
  affixes: GearAffix[];
}

// Map affix counts to rarity names
const AFFIX_TO_RARITY: Record<number, string> = {
  1: 'common',
  2: 'uncommon',
  3: 'rare',
  4: 'epic',
  5: 'legendary',
  6: 'radiant'
};

async function generateGear(
  storage: IStorage,
  section: 'weapon' | 'armor' | 'item',
  percentagesOverride?: typeof DEFAULT_PERCENTAGES,
  allowedRarities?: string[]
): Promise<GeneratedGear> {
  // Fetch saved percentages from cache/database, fallback to defaults
  let percentages = DEFAULT_PERCENTAGES;
  
  if (!percentagesOverride) {
    const savedConfig = await getCachedGearPercentages(storage, section);
    if (savedConfig) {
      percentages = {
        oneAffixPercent: savedConfig.oneAffixPercent,
        twoAffixPercent: savedConfig.twoAffixPercent,
        threeAffixPercent: savedConfig.threeAffixPercent,
        fourAffixPercent: savedConfig.fourAffixPercent,
        legendPercent: savedConfig.legendPercent,
        radiantPercent: savedConfig.radiantPercent
      };
    }
  } else {
    percentages = percentagesOverride;
  }

  let {
    oneAffixPercent,
    twoAffixPercent,
    threeAffixPercent,
    fourAffixPercent,
    legendPercent,
    radiantPercent
  } = percentages;

  // If allowedRarities is provided, filter and normalize percentages
  if (allowedRarities && allowedRarities.length > 0 && allowedRarities.length < 6) {
    console.log(`[gear-generation] Filtering to allowed rarities:`, allowedRarities);
    
    // Zero out percentages for disallowed rarities
    if (!allowedRarities.includes('common')) oneAffixPercent = 0;
    if (!allowedRarities.includes('uncommon')) twoAffixPercent = 0;
    if (!allowedRarities.includes('rare')) threeAffixPercent = 0;
    if (!allowedRarities.includes('epic')) fourAffixPercent = 0;
    if (!allowedRarities.includes('legendary')) legendPercent = 0;
    // Radiant requires legendary to roll first - if legendary is disabled, radiant is also disabled
    if (!allowedRarities.includes('radiant') || !allowedRarities.includes('legendary')) radiantPercent = 0;
    
    // Normalize percentages to sum to 100
    const total = oneAffixPercent + twoAffixPercent + threeAffixPercent + fourAffixPercent + legendPercent;
    if (total > 0) {
      const scale = 100 / total;
      oneAffixPercent = Math.round(oneAffixPercent * scale);
      twoAffixPercent = Math.round(twoAffixPercent * scale);
      threeAffixPercent = Math.round(threeAffixPercent * scale);
      fourAffixPercent = Math.round(fourAffixPercent * scale);
      legendPercent = Math.round(legendPercent * scale);
      
      // Fix rounding errors to ensure total is exactly 100
      const roundedTotal = oneAffixPercent + twoAffixPercent + threeAffixPercent + fourAffixPercent + legendPercent;
      if (roundedTotal !== 100) {
        // Adjust the largest percentage to make up the difference
        const diff = 100 - roundedTotal;
        if (legendPercent > 0) legendPercent += diff;
        else if (fourAffixPercent > 0) fourAffixPercent += diff;
        else if (threeAffixPercent > 0) threeAffixPercent += diff;
        else if (twoAffixPercent > 0) twoAffixPercent += diff;
        else if (oneAffixPercent > 0) oneAffixPercent += diff;
      }
      
      // Note: radiantPercent is not normalized - it's a separate chance on top of legendary
      console.log(`[gear-generation] Normalized percentages: 1=${oneAffixPercent}, 2=${twoAffixPercent}, 3=${threeAffixPercent}, 4=${fourAffixPercent}, 5=${legendPercent}, radiant=${radiantPercent}`);
    } else {
      // No valid rarities selected - this is an invalid configuration
      console.error(`[gear-generation] Invalid allowedRarities configuration - no valid rarities selected`);
      throw new Error('Invalid gear drop configuration: no valid rarities selected. At least one non-Radiant rarity must be enabled.');
    }
  }

  // Fetch all gear effects from database (cached for performance)
  const allEffects = await getCachedGearEffects(storage, section);

  // Group by subsection
  const modifiers = allEffects.filter(e => e.subsection === 'modifier');
  const prefixes = allEffects.filter(e => e.subsection === 'prefix');
  const items = allEffects.filter(e => e.subsection === 'item');
  const suffixes = allEffects.filter(e => e.subsection === 'suffix');
  const legendaries = allEffects.filter(e => e.subsection === 'legendary');
  const radiants = allEffects.filter(e => e.subsection === 'radiant');

  // Validate required subsections have data
  if (items.length === 0) {
    throw new Error(`Cannot generate ${section}: no items found in ${section} section`);
  }

  // Roll to determine affix count
  const roll = Math.floor(Math.random() * 100) + 1;
  let affixCount: 1 | 2 | 3 | 4 | 5;

  if (roll <= oneAffixPercent) {
    affixCount = 1;
  } else if (roll <= oneAffixPercent + twoAffixPercent) {
    affixCount = 2;
  } else if (roll <= oneAffixPercent + twoAffixPercent + threeAffixPercent) {
    affixCount = 3;
  } else if (roll <= oneAffixPercent + twoAffixPercent + threeAffixPercent + fourAffixPercent) {
    affixCount = 4;
  } else {
    affixCount = 5; // Legend
  }

  console.log(`${section} roll: ${roll}, affix count: ${affixCount}`);

  let generatedName: string;
  let isRadiant = false;
  const affixes: GearAffix[] = [];

  if (affixCount === 5) {
    // Legend: choose from legendary subsection
    if (legendaries.length === 0) {
      throw new Error(`Cannot generate legendary ${section}: no legendary ${section}s available`);
    }

    const randomLegendary = legendaries[Math.floor(Math.random() * legendaries.length)];
    generatedName = randomLegendary.name;

    // Track legendary affix
    affixes.push({
      subsection: randomLegendary.subsection,
      name: randomLegendary.name,
      effects: randomLegendary.effects,
      ...(randomLegendary.thumbnailId && { thumbnailId: randomLegendary.thumbnailId })
    });

    // Check for Radiant upgrade
    if (radiantPercent > 0 && radiants.length > 0) {
      const radiantRoll = Math.random() * 100;
      if (radiantRoll < radiantPercent) {
        isRadiant = true;
        const randomRadiant = radiants[Math.floor(Math.random() * radiants.length)];
        generatedName = `${randomRadiant.name} ${generatedName}`;

        // Track radiant affix (add at beginning)
        affixes.unshift({
          subsection: randomRadiant.subsection,
          name: randomRadiant.name,
          effects: randomRadiant.effects,
          ...(randomRadiant.thumbnailId && { thumbnailId: randomRadiant.thumbnailId })
        });
      }
    }
  } else if (affixCount === 1) {
    // 1 Affix: random Item only
    const randomItem = items[Math.floor(Math.random() * items.length)];
    generatedName = randomItem.name;

    // Track item affix
    affixes.push({
      subsection: randomItem.subsection,
      name: randomItem.name,
      effects: randomItem.effects,
      ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
    });
  } else if (affixCount === 2) {
    // 2 Affix: Item + 1 random from (Modifier, Prefix, Suffix)
    const randomItem = items[Math.floor(Math.random() * items.length)];

    // Build pool of available affixes with full gear effect data
    const availableAffixes: Array<typeof modifiers[0]> = [
      ...modifiers,
      ...prefixes,
      ...suffixes
    ];

    if (availableAffixes.length === 0) {
      generatedName = randomItem.name;

      // Track only item
      affixes.push({
        subsection: randomItem.subsection,
        name: randomItem.name,
        effects: randomItem.effects,
        ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
      });
    } else {
      const selectedAffix = availableAffixes[Math.floor(Math.random() * availableAffixes.length)];

      if (selectedAffix.subsection === 'modifier' || selectedAffix.subsection === 'prefix') {
        generatedName = `${selectedAffix.name} ${randomItem.name}`;

        // Track affixes in order: affix then item
        affixes.push({
          subsection: selectedAffix.subsection,
          name: selectedAffix.name,
          effects: selectedAffix.effects,
          ...(selectedAffix.thumbnailId && { thumbnailId: selectedAffix.thumbnailId })
        });
        affixes.push({
          subsection: randomItem.subsection,
          name: randomItem.name,
          effects: randomItem.effects,
          ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
        });
      } else {
        generatedName = `${randomItem.name} ${selectedAffix.name}`;

        // Track affixes in order: item then suffix
        affixes.push({
          subsection: randomItem.subsection,
          name: randomItem.name,
          effects: randomItem.effects,
          ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
        });
        affixes.push({
          subsection: selectedAffix.subsection,
          name: selectedAffix.name,
          effects: selectedAffix.effects,
          ...(selectedAffix.thumbnailId && { thumbnailId: selectedAffix.thumbnailId })
        });
      }
    }
  } else if (affixCount === 3) {
    // 3 Affix: Item + 2 random from (Modifier, Prefix, Suffix), no duplicates from same category
    const randomItem = items[Math.floor(Math.random() * items.length)];

    // Build pool of available affix types
    const availableTypes: Array<'modifier' | 'prefix' | 'suffix'> = [];
    if (modifiers.length > 0) availableTypes.push('modifier');
    if (prefixes.length > 0) availableTypes.push('prefix');
    if (suffixes.length > 0) availableTypes.push('suffix');

    if (availableTypes.length < 2) {
      // Not enough variety, fall back to simpler generation
      generatedName = randomItem.name;

      // Track only item
      affixes.push({
        subsection: randomItem.subsection,
        name: randomItem.name,
        effects: randomItem.effects,
        ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
      });
    } else {
      // Randomly select 2 different types
      const selectedTypes: Array<'modifier' | 'prefix' | 'suffix'> = [];
      const typesCopy = [...availableTypes];

      for (let i = 0; i < 2 && typesCopy.length > 0; i++) {
        const randomIndex = Math.floor(Math.random() * typesCopy.length);
        selectedTypes.push(typesCopy[randomIndex]);
        typesCopy.splice(randomIndex, 1);
      }

      // Get random items for each selected type and track the full objects
      const parts: {
        modifier?: typeof modifiers[0],
        prefix?: typeof prefixes[0],
        suffix?: typeof suffixes[0],
        item: typeof items[0]
      } = { item: randomItem };

      selectedTypes.forEach(type => {
        if (type === 'modifier' && modifiers.length > 0) {
          parts.modifier = modifiers[Math.floor(Math.random() * modifiers.length)];
        } else if (type === 'prefix' && prefixes.length > 0) {
          parts.prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
        } else if (type === 'suffix' && suffixes.length > 0) {
          parts.suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
        }
      });

      // Build name: modifier (if present) + prefix (if present) + item + suffix (if present)
      const nameParts: string[] = [];
      if (parts.modifier) nameParts.push(parts.modifier.name);
      if (parts.prefix) nameParts.push(parts.prefix.name);
      nameParts.push(parts.item.name);
      if (parts.suffix) nameParts.push(parts.suffix.name);

      generatedName = nameParts.join(' ');

      // Track affixes in the same order
      if (parts.modifier) {
        affixes.push({
          subsection: parts.modifier.subsection,
          name: parts.modifier.name,
          effects: parts.modifier.effects,
          ...(parts.modifier.thumbnailId && { thumbnailId: parts.modifier.thumbnailId })
        });
      }
      if (parts.prefix) {
        affixes.push({
          subsection: parts.prefix.subsection,
          name: parts.prefix.name,
          effects: parts.prefix.effects,
          ...(parts.prefix.thumbnailId && { thumbnailId: parts.prefix.thumbnailId })
        });
      }
      affixes.push({
        subsection: parts.item.subsection,
        name: parts.item.name,
        effects: parts.item.effects,
        ...(parts.item.thumbnailId && { thumbnailId: parts.item.thumbnailId })
      });
      if (parts.suffix) {
        affixes.push({
          subsection: parts.suffix.subsection,
          name: parts.suffix.name,
          effects: parts.suffix.effects,
          ...(parts.suffix.thumbnailId && { thumbnailId: parts.suffix.thumbnailId })
        });
      }
    }
  } else {
    // 4 Affix: Item + 1 from each (Modifier, Prefix, Suffix)
    if (modifiers.length === 0 || prefixes.length === 0 || suffixes.length === 0) {
      throw new Error(`Cannot generate 4-affix ${section}: missing modifier, prefix, or suffix data`);
    }

    const randomModifier = modifiers[Math.floor(Math.random() * modifiers.length)];
    const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const randomItem = items[Math.floor(Math.random() * items.length)];
    const randomSuffix = suffixes[Math.floor(Math.random() * suffixes.length)];

    generatedName = `${randomModifier.name} ${randomPrefix.name} ${randomItem.name} ${randomSuffix.name}`;

    // Track all affixes in order
    affixes.push({
      subsection: randomModifier.subsection,
      name: randomModifier.name,
      effects: randomModifier.effects,
      ...(randomModifier.thumbnailId && { thumbnailId: randomModifier.thumbnailId })
    });
    affixes.push({
      subsection: randomPrefix.subsection,
      name: randomPrefix.name,
      effects: randomPrefix.effects,
      ...(randomPrefix.thumbnailId && { thumbnailId: randomPrefix.thumbnailId })
    });
    affixes.push({
      subsection: randomItem.subsection,
      name: randomItem.name,
      effects: randomItem.effects,
      ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
    });
    affixes.push({
      subsection: randomSuffix.subsection,
      name: randomSuffix.name,
      effects: randomSuffix.effects,
      ...(randomSuffix.thumbnailId && { thumbnailId: randomSuffix.thumbnailId })
    });
  }

  return {
    name: generatedName,
    section,
    affixCount,
    isRadiant,
    affixes
  };
}

export async function generateWeapon(storage: IStorage, allowedRarities?: string[]): Promise<GeneratedGear> {
  return await generateGear(storage, 'weapon', undefined, allowedRarities);
}

export async function generateArmor(storage: IStorage, allowedRarities?: string[]): Promise<GeneratedGear> {
  return await generateGear(storage, 'armor', undefined, allowedRarities);
}

export async function generateItem(storage: IStorage, allowedRarities?: string[]): Promise<GeneratedGear> {
  return await generateGear(storage, 'item', undefined, allowedRarities);
}

export async function generateGearBySection(storage: IStorage, section: 'weapon' | 'armor' | 'item', allowedRarities?: string[]): Promise<GeneratedGear> {
  return await generateGear(storage, section, undefined, allowedRarities);
}
