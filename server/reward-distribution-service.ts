import { 
  Reward,
  CurrencyConfig,
  GearConfig,
  TreasureConfig,
  CraftingMaterialConfig,
  XpConfig,
  FishingConfig
} from "@shared/schema";
import { IStorage } from "./storage";
import { generateWeapon, generateArmor, generateItem, generateGearBySection } from "./gear-generation";
import { incrementStatAndCheckAchievements, batchIncrementStatsAndCheckAchievements, type StatType } from "./achievement-service";

// In-memory cache for thumbnails (TTL: 10 minutes)
const thumbnailCache: Map<number, { data: string | null; timestamp: number }> = new Map();
const THUMBNAIL_CACHE_TTL = 10 * 60 * 1000; // 10 minutes

// In-memory cache for random selection lookups (TTL: 2 minutes)
const treasureListCache: { data: any[] | null; timestamp: number } = { data: null, timestamp: 0 };
const materialsListCache: { data: any[] | null; timestamp: number } = { data: null, timestamp: 0 };
const LOOKUP_CACHE_TTL = 2 * 60 * 1000; // 2 minutes

export interface RewardDistributionResult {
  success: boolean;
  message: string;
  rewardDescription: string;
  itemsGranted?: {
    type: 'currency' | 'gear' | 'treasure' | 'material' | 'xp' | 'fishing';
    details: any;
  }[];
  pendingStats?: Map<StatType, number>; // Stats to be batched for achievement checking
}

export class RewardDistributionService {
  private storage: IStorage;
  private deferAchievements: boolean;

  constructor(storage: IStorage, deferAchievements: boolean = false) {
    this.storage = storage;
    this.deferAchievements = deferAchievements;
  }
  
  // Helper to get cached thumbnail
  private async getCachedThumbnail(thumbnailId: number): Promise<string | null> {
    const cached = thumbnailCache.get(thumbnailId);
    if (cached && Date.now() - cached.timestamp < THUMBNAIL_CACHE_TTL) {
      return cached.data;
    }
    
    const image = await this.storage.getImage(thumbnailId);
    const data = image?.imageData || null;
    thumbnailCache.set(thumbnailId, { data, timestamp: Date.now() });
    return data;
  }
  
  // Helper to get cached treasure list for random selection
  private async getCachedTreasureList(): Promise<any[]> {
    if (treasureListCache.data && Date.now() - treasureListCache.timestamp < LOOKUP_CACHE_TTL) {
      return treasureListCache.data;
    }
    const data = await this.storage.getAllTreasure();
    treasureListCache.data = data;
    treasureListCache.timestamp = Date.now();
    return data;
  }
  
  // Helper to get cached materials list for random selection
  private async getCachedMaterialsList(): Promise<any[]> {
    if (materialsListCache.data && Date.now() - materialsListCache.timestamp < LOOKUP_CACHE_TTL) {
      return materialsListCache.data;
    }
    const data = await this.storage.getAllCraftingMaterials();
    materialsListCache.data = data;
    materialsListCache.timestamp = Date.now();
    return data;
  }

  /**
   * Main method to distribute a reward to a user
   */
  async distributeReward(
    userId: number,
    reward: Reward,
    quantity: number = 1
  ): Promise<RewardDistributionResult> {
    try {
      console.log(`[RewardDistribution] Processing reward ${reward.id} (${reward.type}) for user ${userId}, quantity: ${quantity}`);

      switch (reward.type) {
        case 'currency':
          return await this.distributeCurrency(userId, reward, quantity);
        case 'gear':
          return await this.distributeGear(userId, reward, quantity);
        case 'treasure':
          return await this.distributeTreasure(userId, reward, quantity);
        case 'crafting_material':
          return await this.distributeCraftingMaterial(userId, reward, quantity);
        case 'xp':
          return await this.distributeXp(userId, reward, quantity);
        case 'fishing':
          return await this.distributeFishing(userId, reward, quantity);
        case 'influence':
          return await this.distributeInfluence(userId, reward, quantity);
        default:
          return {
            success: false,
            message: `Unknown reward type: ${reward.type}`,
            rewardDescription: 'Failed to grant reward'
          };
      }
    } catch (error) {
      console.error('[RewardDistribution] Error distributing reward:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to distribute reward',
        rewardDescription: 'An error occurred while granting your reward'
      };
    }
  }

  /**
   * Distribute currency rewards (gold or element)
   */
  private async distributeCurrency(
    userId: number,
    reward: Reward,
    quantity: number
  ): Promise<RewardDistributionResult> {
    const config = reward.config as CurrencyConfig;
    const totalAmount = config.amount * quantity;
    const pendingStats = new Map<StatType, number>();

    if (config.currencyType === 'gold') {
      await this.storage.updateUserGold(userId, totalAmount);
      // Track gold earned for achievements (deferred or immediate)
      if (this.deferAchievements) {
        pendingStats.set('gold_earned', totalAmount);
      } else {
        await incrementStatAndCheckAchievements(userId, 'gold_earned', totalAmount);
      }
      return {
        success: true,
        message: `Awarded ${totalAmount} gold`,
        rewardDescription: `${totalAmount} Gold`,
        itemsGranted: [{
          type: 'currency',
          details: { currencyType: 'gold', amount: totalAmount }
        }],
        pendingStats
      };
    } else if (config.currencyType === 'element') {
      await this.storage.updateUserElement(userId, totalAmount);
      return {
        success: true,
        message: `Awarded ${totalAmount} element`,
        rewardDescription: `${totalAmount} Element`,
        itemsGranted: [{
          type: 'currency',
          details: { currencyType: 'element', amount: totalAmount }
        }]
      };
    }

    return {
      success: false,
      message: 'Invalid currency type',
      rewardDescription: 'Failed to grant currency'
    };
  }

  /**
   * Distribute gear rewards (random or specific)
   */
  private async distributeGear(
    userId: number,
    reward: Reward,
    quantity: number
  ): Promise<RewardDistributionResult> {
    const config = reward.config as GearConfig;
    const grantedItems: any[] = [];
    const gearStart = Date.now();

    for (let i = 0; i < quantity; i++) {
      if (config.mode === 'random') {
        // Generate random gear in the specified section
        const section = config.gearSection;
        if (!section) {
          return {
            success: false,
            message: 'No gear section specified for random gear',
            rewardDescription: 'Failed to generate gear'
          };
        }

        // Get allowed rarities from config
        const allowedRarities = (config as any).allowedRarities as string[] | undefined;

        let generatedGear;
        let actualSection = section;
        
        // Handle composite sections
        if (section === 'all') {
          // Random from weapon, armor, or item
          const allSections = ['weapon', 'armor', 'item'];
          actualSection = allSections[Math.floor(Math.random() * allSections.length)];
        } else if (section === 'weapon_armor') {
          // Random from weapon or armor only
          const weaponArmorSections = ['weapon', 'armor'];
          actualSection = weaponArmorSections[Math.floor(Math.random() * weaponArmorSections.length)];
        }
        
        const genStart = Date.now();
        if (actualSection === 'weapon') {
          generatedGear = await generateWeapon(this.storage, allowedRarities);
        } else if (actualSection === 'armor') {
          generatedGear = await generateArmor(this.storage, allowedRarities);
        } else if (actualSection === 'item') {
          generatedGear = await generateItem(this.storage, allowedRarities);
        } else {
          return {
            success: false,
            message: `Invalid gear section: ${section}`,
            rewardDescription: 'Failed to generate gear'
          };
        }
        console.log(`[GearDistribute] Generate: ${Date.now() - genStart}ms`);
        
        // Add to user's inventory
        const invStart = Date.now();
        const inventoryItem = await this.storage.addInventoryItem(
          userId,
          'gear',
          0, // itemId is 0 for gear
          1, // quantity
          generatedGear
        );
        console.log(`[GearDistribute] AddInventory: ${Date.now() - invStart}ms`);

        // Extract thumbnail from the gear's item affix (cached)
        const thumbStart = Date.now();
        let thumbnail: string | null = null;
        const affixes = generatedGear.affixes || [];
        const itemAffix = affixes.find((a: any) => a.subsection === 'item' || a.type === 'item');
        if (itemAffix?.thumbnailId) {
          thumbnail = await this.getCachedThumbnail(itemAffix.thumbnailId);
        }
        console.log(`[GearDistribute] Thumbnail: ${Date.now() - thumbStart}ms, Total: ${Date.now() - gearStart}ms`);

        grantedItems.push({
          type: 'gear',
          details: {
            name: generatedGear.name,
            section: actualSection,
            inventoryId: inventoryItem.id,
            gearPayload: generatedGear,
            thumbnail: thumbnail
          }
        });
      } else if (config.mode === 'specific') {
        // Clone specific gear item
        const specificGearId = config.inventoryId;
        if (!specificGearId) {
          return {
            success: false,
            message: 'No specific gear ID provided',
            rewardDescription: 'Failed to grant gear'
          };
        }

        const sourceGear = await this.storage.getInventoryItemById(specificGearId);
        if (!sourceGear) {
          return {
            success: false,
            message: `Gear item ${specificGearId} not found`,
            rewardDescription: 'Gear item not found'
          };
        }

        const inventoryItem = await this.storage.addInventoryItem(
          userId,
          sourceGear.itemType,
          0, // itemId is 0 for gear
          1, // quantity
          sourceGear.gearPayload
        );

        // Extract thumbnail from the gear's item affix (cached)
        let thumbnail: string | null = null;
        const gearPayload = sourceGear.gearPayload as any;
        const affixes = gearPayload?.affixes || [];
        const itemAffix = affixes.find((a: any) => a.subsection === 'item' || a.type === 'item');
        if (itemAffix?.thumbnailId) {
          thumbnail = await this.getCachedThumbnail(itemAffix.thumbnailId);
        }

        const gearName = this.getGearName(sourceGear.gearPayload);
        grantedItems.push({
          type: 'gear',
          details: {
            name: gearName,
            inventoryId: inventoryItem.id,
            section: gearPayload?.section,
            gearPayload: gearPayload,
            thumbnail: thumbnail
          }
        });
      }
    }

    const itemNames = grantedItems.map(item => item.details.name).join(', ');
    const pendingStats = new Map<StatType, number>();
    
    // Track gear collected for achievements (deferred or immediate)
    if (grantedItems.length > 0) {
      if (this.deferAchievements) {
        pendingStats.set('gear_collected', grantedItems.length);
      } else {
        await incrementStatAndCheckAchievements(userId, 'gear_collected', grantedItems.length);
      }
    }
    
    return {
      success: true,
      message: `Awarded ${quantity} gear item(s)`,
      rewardDescription: quantity === 1 
        ? itemNames
        : `${quantity} items: ${itemNames}`,
      itemsGranted: grantedItems,
      pendingStats
    };
  }

  /**
   * Distribute treasure rewards (random or specific)
   */
  private async distributeTreasure(
    userId: number,
    reward: Reward,
    quantity: number
  ): Promise<RewardDistributionResult> {
    const config = reward.config as TreasureConfig;
    const grantedItems: any[] = [];

    for (let i = 0; i < quantity; i++) {
      let treasureId: number;

      if (config.mode === 'random') {
        const allTreasures = await this.getCachedTreasureList();
        const eligible = allTreasures.filter((t: any) => t.any !== false);
        if (eligible.length === 0) {
          return {
            success: false,
            message: 'No treasures available in database',
            rewardDescription: 'No treasures found'
          };
        }

        const randomTreasure = eligible[Math.floor(Math.random() * eligible.length)];
        treasureId = randomTreasure.id;
      } else if (config.mode === 'specific') {
        if (!config.treasureId) {
          return {
            success: false,
            message: 'No specific treasure ID provided',
            rewardDescription: 'Failed to grant treasure'
          };
        }
        treasureId = config.treasureId;
      } else {
        return {
          success: false,
          message: 'Invalid treasure mode',
          rewardDescription: 'Failed to grant treasure'
        };
      }

      // Get treasure details
      const treasure = await this.storage.getTreasureById(treasureId);
      if (!treasure) {
        return {
          success: false,
          message: `Treasure ${treasureId} not found`,
          rewardDescription: 'Treasure not found'
        };
      }

      // Add to user's inventory
      const inventoryItem = await this.storage.addInventoryItem(
        userId,
        'treasure',
        treasure.id, // itemId
        1 // quantity
      );

      grantedItems.push({
        type: 'treasure',
        details: {
          name: treasure.name,
          treasureId: treasure.id,
          inventoryId: inventoryItem.id,
          thumbnailId: treasure.thumbnailId || null
        }
      });
    }

    const itemNames = grantedItems.map(item => item.details.name).join(', ');
    const pendingStats = new Map<StatType, number>();
    
    // Track treasures found for achievements (deferred or immediate)
    if (grantedItems.length > 0) {
      if (this.deferAchievements) {
        pendingStats.set('treasures_found', grantedItems.length);
      } else {
        await incrementStatAndCheckAchievements(userId, 'treasures_found', grantedItems.length);
      }
    }
    
    return {
      success: true,
      message: `Awarded ${quantity} treasure(s)`,
      pendingStats,
      rewardDescription: quantity === 1
        ? `You discovered: ${itemNames}!`
        : `You discovered ${quantity} treasures: ${itemNames}!`,
      itemsGranted: grantedItems
    };
  }

  /**
   * Distribute crafting material rewards (random or specific)
   */
  private async distributeCraftingMaterial(
    userId: number,
    reward: Reward,
    quantity: number
  ): Promise<RewardDistributionResult> {
    const config = reward.config as CraftingMaterialConfig;
    const grantedItems: any[] = [];

    for (let i = 0; i < quantity; i++) {
      let materialId: number;

      if (config.mode === 'random') {
        // Get cached materials list for random selection
        const allMaterials = await this.getCachedMaterialsList();
        if (allMaterials.length === 0) {
          return {
            success: false,
            message: 'No crafting materials available in database',
            rewardDescription: 'No materials found'
          };
        }

        const randomMaterial = allMaterials[Math.floor(Math.random() * allMaterials.length)];
        materialId = randomMaterial.id;
      } else if (config.mode === 'specific') {
        if (!config.materialId) {
          return {
            success: false,
            message: 'No specific material ID provided',
            rewardDescription: 'Failed to grant material'
          };
        }
        materialId = config.materialId;
      } else {
        return {
          success: false,
          message: 'Invalid material mode',
          rewardDescription: 'Failed to grant material'
        };
      }

      // Get material details
      const material = await this.storage.getCraftingMaterialById(materialId);
      if (!material) {
        return {
          success: false,
          message: `Crafting material ${materialId} not found`,
          rewardDescription: 'Material not found'
        };
      }

      const amountToGrant = config.amount || 1;

      // Add to user's inventory
      const inventoryItem = await this.storage.addInventoryItem(
        userId,
        'craftingMaterial',
        material.id, // itemId
        amountToGrant // quantity
      );

      grantedItems.push({
        type: 'material',
        details: {
          name: material.name,
          materialId: material.id,
          amount: amountToGrant,
          inventoryId: inventoryItem.id,
          thumbnailId: material.thumbnailId || null
        }
      });
    }

    const totalAmount = grantedItems.reduce((sum, item) => sum + item.details.amount, 0);
    const materialNames = Array.from(new Set(grantedItems.map(item => item.details.name))).join(', ');
    const pendingStats = new Map<StatType, number>();
    
    // Track crafting materials gathered for achievements (deferred or immediate)
    if (totalAmount > 0) {
      if (this.deferAchievements) {
        pendingStats.set('crafting_materials_gathered', totalAmount);
      } else {
        await incrementStatAndCheckAchievements(userId, 'crafting_materials_gathered', totalAmount);
      }
    }
    
    return {
      success: true,
      message: `Awarded ${totalAmount} crafting material(s)`,
      pendingStats,
      rewardDescription: quantity === 1
        ? `${grantedItems[0].details.amount}x ${materialNames}`
        : `${materialNames} (Total: ${totalAmount})`,
      itemsGranted: grantedItems
    };
  }

  /**
   * Distribute XP rewards
   */
  private async distributeXp(
    userId: number,
    reward: Reward,
    quantity: number
  ): Promise<RewardDistributionResult> {
    const config = reward.config as XpConfig;
    const totalXp = config.amount * quantity;

    // Add XP to user's account
    const user = await this.storage.getAuthUser(userId);
    if (!user) {
      return {
        success: false,
        message: 'User not found',
        rewardDescription: 'Failed to grant XP'
      };
    }

    await this.storage.awardUserXp(userId, totalXp);

    return {
      success: true,
      message: `Awarded ${totalXp} XP`,
      rewardDescription: `You gained ${totalXp} XP!`,
      itemsGranted: [{
        type: 'xp',
        details: { amount: totalXp }
      }]
    };
  }

  /**
   * Distribute fishing rewards (fish, rods, or baits)
   */
  private async distributeFishing(
    userId: number,
    reward: Reward,
    quantity: number
  ): Promise<RewardDistributionResult> {
    const config = reward.config as FishingConfig;
    const grantedItems: any[] = [];

    for (let i = 0; i < quantity; i++) {
      const section = config.fishingSection;
      let itemId: number;
      let itemName: string;

      if (config.mode === 'random') {
        // Get all items in the section and select one randomly
        if (section === 'fish') {
          const allFish = await this.storage.getPoolFish();
          if (allFish.length === 0) {
            return {
              success: false,
              message: 'No fish available in database',
              rewardDescription: 'No fish found'
            };
          }
          const randomFish = allFish[Math.floor(Math.random() * allFish.length)];
          itemId = randomFish.id;
          itemName = randomFish.name;
        } else if (section === 'rods') {
          const allRods = await this.storage.getPoolRods();
          if (allRods.length === 0) {
            return {
              success: false,
              message: 'No rods available in database',
              rewardDescription: 'No rods found'
            };
          }
          const randomRod = allRods[Math.floor(Math.random() * allRods.length)];
          itemId = randomRod.id;
          itemName = randomRod.name;
        } else if (section === 'baits') {
          const allBaits = await this.storage.getPoolBaits();
          if (allBaits.length === 0) {
            return {
              success: false,
              message: 'No baits available in database',
              rewardDescription: 'No baits found'
            };
          }
          const randomBait = allBaits[Math.floor(Math.random() * allBaits.length)];
          itemId = randomBait.id;
          itemName = randomBait.name;
        } else {
          return {
            success: false,
            message: `Invalid fishing section: ${section}`,
            rewardDescription: 'Invalid fishing section'
          };
        }
      } else if (config.mode === 'specific') {
        if (!config.itemId) {
          return {
            success: false,
            message: 'No specific fishing item ID provided',
            rewardDescription: 'Failed to grant fishing item'
          };
        }
        itemId = config.itemId;

        // Get the item name
        if (section === 'fish') {
          const fish = await this.storage.getPoolFishItem(itemId);
          if (!fish) {
            return {
              success: false,
              message: `Fish ${itemId} not found`,
              rewardDescription: 'Fish not found'
            };
          }
          itemName = fish.name;
        } else if (section === 'rods') {
          const rod = await this.storage.getPoolRod(itemId);
          if (!rod) {
            return {
              success: false,
              message: `Rod ${itemId} not found`,
              rewardDescription: 'Rod not found'
            };
          }
          itemName = rod.name;
        } else if (section === 'baits') {
          const bait = await this.storage.getPoolBait(itemId);
          if (!bait) {
            return {
              success: false,
              message: `Bait ${itemId} not found`,
              rewardDescription: 'Bait not found'
            };
          }
          itemName = bait.name;
        } else {
          return {
            success: false,
            message: `Invalid fishing section: ${section}`,
            rewardDescription: 'Invalid fishing section'
          };
        }
      } else {
        return {
          success: false,
          message: 'Invalid fishing mode',
          rewardDescription: 'Failed to grant fishing item'
        };
      }

      // Grant the fishing item to the user
      await this.storage.grantFishingItemToPlayer(userId, section, itemId);

      grantedItems.push({
        type: 'fishing',
        details: {
          section,
          itemId,
          name: itemName
        }
      });
    }

    const itemNames = grantedItems.map(item => item.details.name).join(', ');
    const sectionLabel = config.fishingSection === 'fish' ? 'fish' : 
                        config.fishingSection === 'rods' ? 'rod(s)' : 'bait(s)';
    
    return {
      success: true,
      message: `Awarded ${quantity} fishing ${sectionLabel}`,
      rewardDescription: quantity === 1
        ? itemNames
        : `${quantity} items: ${itemNames}`,
      itemsGranted: grantedItems
    };
  }

  /**
   * Distribute influence rewards
   */
  private async distributeInfluence(
    userId: number,
    reward: Reward,
    quantity: number
  ): Promise<RewardDistributionResult> {
    const config = reward.config as { amount?: number };
    const amountPerReward = config.amount ?? 1;
    const totalAmount = amountPerReward * quantity;

    await this.storage.updateUserInfluence(userId, totalAmount);
    
    return {
      success: true,
      message: `Awarded ${totalAmount} influence`,
      rewardDescription: `You gained ${totalAmount} Influence!`,
      itemsGranted: [{
        type: 'currency',
        details: { currencyType: 'influence', amount: totalAmount }
      }]
    };
  }

  /**
   * Helper to extract gear name from gear payload
   */
  private getGearName(gearPayload: any): string {
    if (typeof gearPayload === 'object' && gearPayload !== null) {
      if ('name' in gearPayload && typeof gearPayload.name === 'string') {
        return gearPayload.name;
      }
      if ('affixes' in gearPayload && Array.isArray(gearPayload.affixes)) {
        const names = gearPayload.affixes
          .filter((affix: any) => affix?.subsection === 'item')
          .map((affix: any) => affix?.name || '')
          .filter((name: string) => name.length > 0);
        
        if (names.length > 0) {
          return names.join(' ');
        }
      }
    }
    return 'Unknown Gear';
  }
}
