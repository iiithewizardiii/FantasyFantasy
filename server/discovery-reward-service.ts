import { DiscoveryItemPayload } from "@shared/schema";
import { IStorage } from "./storage";
import { incrementStatAndCheckAchievements } from "./achievement-service";

interface RewardResult {
  success: boolean;
  message: string;
  rewardDescription: string;
}

export class DiscoveryRewardService {
  private storage: IStorage;

  constructor(storage: IStorage) {
    this.storage = storage;
  }

  async executeItemReward(
    userId: number,
    itemPayload: DiscoveryItemPayload
  ): Promise<RewardResult> {
    try {
      if (itemPayload.itemType === 'currency') {
        return await this.executeCurrencyReward(userId, itemPayload);
      } else if (itemPayload.itemType === 'gear') {
        return await this.executeGearReward(userId, itemPayload);
      } else if (itemPayload.itemType === 'treasure') {
        return await this.executeTreasureReward(userId, itemPayload);
      }

      return {
        success: false,
        message: 'Unknown item type',
        rewardDescription: 'Unknown reward'
      };
    } catch (error) {
      console.error('[DiscoveryRewardService] Error executing reward:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to execute reward',
        rewardDescription: 'Failed to grant reward'
      };
    }
  }

  private async executeCurrencyReward(
    userId: number,
    payload: Extract<DiscoveryItemPayload, { itemType: 'currency' }>
  ): Promise<RewardResult> {
    const { currencyType, currencyAmount } = payload;

    if (currencyType === 'gold') {
      await this.storage.updateUserGold(userId, currencyAmount);
      // Track gold earned for achievements
      await incrementStatAndCheckAchievements(userId, 'gold_earned', currencyAmount);
      return {
        success: true,
        message: `Awarded ${currencyAmount} gold`,
        rewardDescription: `${currencyAmount} Gold`
      };
    } else if (currencyType === 'element') {
      await this.storage.updateUserElement(userId, currencyAmount);
      return {
        success: true,
        message: `Awarded ${currencyAmount} element`,
        rewardDescription: `${currencyAmount} Element`
      };
    }

    return {
      success: false,
      message: 'Unknown currency type',
      rewardDescription: 'Failed to grant currency'
    };
  }

  private async executeGearReward(
    userId: number,
    payload: Extract<DiscoveryItemPayload, { itemType: 'gear' }>
  ): Promise<RewardResult> {
    const { gearSource, specificGearId, gearDropId } = payload;

    if (gearSource === 'specific' && specificGearId) {
      const sourceGear = await this.storage.getInventoryItemById(specificGearId);
      if (!sourceGear) {
        return {
          success: false,
          message: 'Gear not found',
          rewardDescription: 'Gear item not found'
        };
      }

      const newGear = await this.storage.createInventoryItem({
        userId,
        itemType: sourceGear.itemType,
        gearPayload: sourceGear.gearPayload,
        gearSource: 'reward',
        sourceDetails: { sourceName: 'Discovery Reward' }
      });

      // Track gear collected for achievements
      await incrementStatAndCheckAchievements(userId, 'gear_collected', 1);

      const gearName = this.getGearName(sourceGear.gearPayload);
      return {
        success: true,
        message: `Awarded gear: ${gearName}`,
        rewardDescription: gearName
      };
    } else if (gearSource === 'drop' && gearDropId) {
      const gearDrop = await this.storage.getGearDropById(gearDropId);
      if (!gearDrop) {
        return {
          success: false,
          message: 'Gear drop configuration not found',
          rewardDescription: 'Gear drop not found'
        };
      }

      const generatedGear = await this.storage.executeGearDrop(gearDropId, userId);
      
      // Track gear collected for achievements
      await incrementStatAndCheckAchievements(userId, 'gear_collected', 1);
      
      const gearName = this.getGearName(generatedGear.gearPayload);
      
      return {
        success: true,
        message: `Awarded gear from drop: ${gearName}`,
        rewardDescription: gearName
      };
    }

    return {
      success: false,
      message: 'Invalid gear reward configuration',
      rewardDescription: 'Failed to grant gear'
    };
  }

  private async executeTreasureReward(
    userId: number,
    payload: Extract<DiscoveryItemPayload, { itemType: 'treasure' }>
  ): Promise<RewardResult> {
    return {
      success: true,
      message: 'Treasure reward (placeholder)',
      rewardDescription: 'You discovered a treasure! (Coming soon)'
    };
  }

  private getGearName(gearPayload: any): string {
    if (typeof gearPayload === 'object' && gearPayload !== null) {
      if ('name' in gearPayload && typeof gearPayload.name === 'string') {
        return gearPayload.name;
      }
      if ('affixes' in gearPayload && Array.isArray(gearPayload.affixes)) {
        const names = gearPayload.affixes
          .filter((affix: any) => affix?.affixType === 'item')
          .map((affix: any) => affix?.name || affix?.affixName || '')
          .filter((name: string) => name.length > 0);
        
        if (names.length > 0) {
          return names.join(' ');
        }
      }
    }
    return 'Unknown Gear';
  }
}
