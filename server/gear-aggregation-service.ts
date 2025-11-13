import { db } from "./db";
import { characters, characterEquippedGear, inventory } from "@shared/schema";
import { eq, inArray } from "drizzle-orm";
import type { Character, CharacterEquippedGear, InventoryItem } from "@shared/schema";

/**
 * Gear Aggregation Service
 * 
 * KNOWN LIMITATIONS (to be addressed in future iterations):
 * - Trusts gear payload structure without Zod validation
 * - Limited stat normalization (may miss some legacy formats like hpMax, critChance)
 * - Uses console.warn for errors (not production-ready structured logging)
 * - Silently skips malformed payloads (should surface errors to admins)
 * 
 * TODO: Implement comprehensive Zod validation and error surfacing (see architect feedback)
 */

export interface EnhancedStats {
  strength: number;
  intelligence: number;
  awareness: number;
  speed: number;
  charisma: number;
  accuracy: number;
  xFactor: number;
  constitution: number;
  hp: number; // maxHp bonus
}

export interface CharacterWithEnhancedStats {
  character: Character;
  baseStats: EnhancedStats;
  gearStats: EnhancedStats;
  totalStats: EnhancedStats;
  equippedGear: Array<CharacterEquippedGear & { inventoryItem: InventoryItem }>;
}

export class GearAggregationService {
  // Stat name normalization map for legacy payloads
  private static readonly statAliases: Record<string, keyof EnhancedStats> = {
    'maxHp': 'hp',
    'maxhp': 'hp',
    'HP': 'hp',
    'Strength': 'strength',
    'Intelligence': 'intelligence',
    'Awareness': 'awareness',
    'Speed': 'speed',
    'Charisma': 'charisma',
    'Accuracy': 'accuracy',
    'XFactor': 'xFactor',
    'xfactor': 'xFactor',
    'Constitution': 'constitution',
  };

  /**
   * Get enhanced stats for a character by aggregating base stats + equipped gear effects
   */
  static async getCharacterEnhancedStats(characterId: number): Promise<CharacterWithEnhancedStats> {
    // Fetch character
    const character = await db.query.characters.findFirst({
      where: eq(characters.id, characterId),
    });

    if (!character) {
      throw new Error('Character not found');
    }

    // Get base stats
    const baseStats: EnhancedStats = {
      strength: character.strength,
      intelligence: character.intelligence,
      awareness: character.awareness,
      speed: character.speed,
      charisma: character.charisma,
      accuracy: character.accuracy,
      xFactor: character.xFactor,
      constitution: character.constitution,
      hp: character.maxHp,
    };

    // Fetch equipped gear with inventory items
    const equippedGear = await db
      .select()
      .from(characterEquippedGear)
      .where(eq(characterEquippedGear.characterId, characterId));

    if (equippedGear.length === 0) {
      // No gear equipped, return base stats
      return {
        character,
        baseStats,
        gearStats: this.createZeroStats(),
        totalStats: { ...baseStats },
        equippedGear: [],
      };
    }

    // Fetch inventory items for equipped gear
    const inventoryIds = equippedGear.map(g => g.inventoryId);
    const inventoryItems = await db
      .select()
      .from(inventory)
      .where(inArray(inventory.id, inventoryIds));

    // Map equipped gear to inventory items, filtering out missing items
    const equippedGearWithItems = equippedGear
      .map(gear => {
        const inventoryItem = inventoryItems.find(item => item.id === gear.inventoryId);
        if (!inventoryItem) {
          console.warn(`Inventory item ${gear.inventoryId} not found for equipped gear on character ${characterId}`);
          return null;
        }
        return { ...gear, inventoryItem };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    // Aggregate gear stat bonuses
    const gearStats = await this.aggregateGearStats(equippedGearWithItems.map(g => g.inventoryItem));

    // Calculate total stats
    const totalStats: EnhancedStats = {
      strength: baseStats.strength + gearStats.strength,
      intelligence: baseStats.intelligence + gearStats.intelligence,
      awareness: baseStats.awareness + gearStats.awareness,
      speed: baseStats.speed + gearStats.speed,
      charisma: baseStats.charisma + gearStats.charisma,
      accuracy: baseStats.accuracy + gearStats.accuracy,
      xFactor: baseStats.xFactor + gearStats.xFactor,
      constitution: baseStats.constitution + gearStats.constitution,
      hp: baseStats.hp + gearStats.hp,
    };

    return {
      character,
      baseStats,
      gearStats,
      totalStats,
      equippedGear: equippedGearWithItems,
    };
  }

  /**
   * Aggregate stat bonuses from multiple gear items
   */
  private static async aggregateGearStats(gearItems: InventoryItem[]): Promise<EnhancedStats> {
    const stats = this.createZeroStats();

    // Process each gear item's affixes (effects are embedded in the payload)
    for (const item of gearItems) {
      if (!item.gearPayload) continue;
      
      const payload = item.gearPayload as any;
      
      // Check if payload has affixes array (new structure)
      if (payload.affixes && Array.isArray(payload.affixes)) {
        for (const affix of payload.affixes) {
          if (!affix.effects || !Array.isArray(affix.effects)) continue;
          
          // Process each effect in the affix
          for (const effect of affix.effects) {
            if (effect.type === 'stat' && effect.target === 'self') {
              let statName = effect.stat;
              const value = effect.value || 0;
              
              // Normalize stat name using aliases
              if (statName in this.statAliases) {
                statName = this.statAliases[statName];
              }
              
              // Apply stat bonus
              if (statName in stats) {
                (stats as any)[statName] += value;
              } else {
                console.warn(`Unknown stat name "${statName}" in gear effect, skipping`);
              }
            }
          }
        }
      }
    }

    return stats;
  }

  /**
   * Create a zero-initialized stats object
   */
  private static createZeroStats(): EnhancedStats {
    return {
      strength: 0,
      intelligence: 0,
      awareness: 0,
      speed: 0,
      charisma: 0,
      accuracy: 0,
      xFactor: 0,
      constitution: 0,
      hp: 0,
    };
  }

  /**
   * Get simple stat bonuses for display purposes (without fetching full character)
   */
  static async getGearStatBonuses(inventoryItems: InventoryItem[]): Promise<EnhancedStats> {
    return this.aggregateGearStats(inventoryItems);
  }
}
