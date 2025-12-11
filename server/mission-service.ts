import type { IStorage } from './storage';
import type { ActiveMission, MissionConfig, Character } from '@shared/schema';

interface CheckResult {
  success: boolean;
  death: boolean;
  checkName: string;
  statUsed: string;
  statAbbrev: string;
  statValue: number;
  roll: number;
  successChance: number;
  rewards?: {
    gold: number;
    element: number;
    xp: number;
    items: Array<{ type: string; name: string; itemId?: number; gearPayload?: any; materialId?: number; amount?: number; rarity?: string }>;
  };
}

export async function processAutoChecks(
  storage: IStorage,
  mission: ActiveMission,
  config: MissionConfig,
  character: Character
): Promise<{ updatedMission: ActiveMission; checksProcessed: number; death: boolean }> {
  if (mission.missionMode !== 'auto' || mission.status !== 'active') {
    return { updatedMission: mission, checksProcessed: 0, death: false };
  }

  const now = new Date();
  const lastCheck = new Date(mission.lastCheckAt);
  const secondsSinceLastCheck = (now.getTime() - lastCheck.getTime()) / 1000;
  const intervalsPassed = Math.floor(secondsSinceLastCheck / config.checkIntervalSeconds);

  if (intervalsPassed <= 0) {
    return { updatedMission: mission, checksProcessed: 0, death: false };
  }

  let currentMission = { ...mission };
  let checksProcessed = 0;
  let death = false;

  for (let i = 0; i < intervalsPassed && !death; i++) {
    const result = await processSingleCheck(storage, currentMission, config, character);
    checksProcessed++;

    if (result.death) {
      death = true;
      const failedCheckTime = new Date(lastCheck.getTime() + (i + 1) * config.checkIntervalSeconds * 1000);
      
      // Update checkCount for the failed check (but not successCount)
      await storage.updateMissionProgress(mission.id, {
        checkCount: currentMission.checkCount + 1,
        lastCheckAt: failedCheckTime,
      });
      
      await storage.endMission(mission.id, 'failed');
      
      await storage.createMissionEvent({
        missionId: mission.id,
        eventType: 'death',
        message: `${character.name} has fallen! All accumulated rewards were lost.`,
        details: {
          lostRewards: currentMission.accumulatedRewards,
          mathBreakdown: {
            checkName: result.checkName,
            statUsed: result.statUsed,
            statAbbrev: result.statAbbrev,
            statValue: result.statValue,
          },
          roll: result.roll,
          successChance: result.successChance,
        },
      });
      
      currentMission.checkCount += 1;
      currentMission.status = 'failed';
    } else {
      const newCheckTime = new Date(lastCheck.getTime() + (i + 1) * config.checkIntervalSeconds * 1000);
      
      const newRewards = result.rewards || currentMission.accumulatedRewards;
      
      await storage.updateMissionProgress(mission.id, {
        checkCount: currentMission.checkCount + 1,
        successCount: currentMission.successCount + 1,
        lastCheckAt: newCheckTime,
        accumulatedRewards: newRewards,
      });

      await storage.createMissionEvent({
        missionId: mission.id,
        eventType: 'success',
        message: `${character.name} passed a ${result.checkName} check!`,
        details: {
          mathBreakdown: {
            checkName: result.checkName,
            statUsed: result.statUsed,
            statAbbrev: result.statAbbrev,
            statValue: result.statValue,
          },
          roll: result.roll,
          successChance: result.successChance,
          checkRewards: result.rewards ? {
            gold: (result.rewards.gold || 0) - (currentMission.accumulatedRewards?.gold || 0),
            element: (result.rewards.element || 0) - (currentMission.accumulatedRewards?.element || 0),
            xp: (result.rewards.xp || 0) - (currentMission.accumulatedRewards?.xp || 0),
          } : undefined,
          newItems: result.rewards?.items?.slice(currentMission.accumulatedRewards?.items?.length || 0),
        },
      });

      currentMission.checkCount += 1;
      currentMission.successCount += 1;
      currentMission.lastCheckAt = newCheckTime;
      currentMission.accumulatedRewards = newRewards;
    }
  }

  const updatedMission = await storage.getActiveMission(mission.id);
  return { 
    updatedMission: updatedMission || currentMission, 
    checksProcessed, 
    death 
  };
}

async function processSingleCheck(
  storage: IStorage,
  mission: ActiveMission,
  config: MissionConfig,
  character: Character
): Promise<CheckResult> {
  const statOptions = [
    { key: 'strength', value: character.strength || 0, name: (config as any).checkNameStrength || 'Strength', abbrev: 'STR' },
    { key: 'intelligence', value: character.intelligence || 0, name: (config as any).checkNameIntelligence || 'Intelligence', abbrev: 'INT' },
    { key: 'awareness', value: character.awareness || 0, name: (config as any).checkNameAwareness || 'Awareness', abbrev: 'AWR' },
    { key: 'speed', value: character.speed || 0, name: (config as any).checkNameSpeed || 'Speed', abbrev: 'SPD' },
    { key: 'charisma', value: character.charisma || 0, name: (config as any).checkNameCharisma || 'Charisma', abbrev: 'CHA' },
    { key: 'accuracy', value: character.accuracy || 0, name: (config as any).checkNameAccuracy || 'Accuracy', abbrev: 'ACC' },
    { key: 'xFactor', value: character.xFactor || 0, name: (config as any).checkNameXFactor || 'X-Factor', abbrev: 'X-FAC' },
    { key: 'constitution', value: character.constitution || 0, name: (config as any).checkNameConstitution || 'Constitution', abbrev: 'CON' },
  ];

  const selectedStat = statOptions[Math.floor(Math.random() * statOptions.length)];
  const relevantStat = selectedStat.value;

  const baseChance = parseFloat(config.baseChance as unknown as string) || 50;
  const statMultiplier = parseFloat(config.statMultiplier as unknown as string) || 2;
  const statBonus = relevantStat * statMultiplier;
  const successChance = Math.min(95, Math.max(5, baseChance + statBonus));

  const roll = Math.random() * 100;
  const isSuccess = roll < successChance;

  if (!isSuccess) {
    return {
      success: false,
      death: true,
      checkName: selectedStat.name,
      statUsed: selectedStat.key,
      statAbbrev: selectedStat.abbrev,
      statValue: relevantStat,
      roll: Math.round(roll * 10) / 10,
      successChance: Math.round(successChance * 10) / 10,
    };
  }

  let newRewards = { 
    gold: mission.accumulatedRewards?.gold || 0,
    element: mission.accumulatedRewards?.element || 0,
    xp: mission.accumulatedRewards?.xp || 0,
    items: [...(mission.accumulatedRewards?.items || [])],
  };

  if (config.lootTableId) {
    const lootTableData = await storage.getLootTableWithRewards(config.lootTableId);
    if (lootTableData && lootTableData.rewards && lootTableData.rewards.length > 0) {
      const totalWeight = lootTableData.rewards.reduce((sum: number, entry: any) => sum + (parseFloat(entry.dropChance) || 1), 0);
      let random = Math.random() * totalWeight;

      for (const entry of lootTableData.rewards) {
        random -= parseFloat(entry.dropChance as any) || 1;
        if (random <= 0) {
          const reward = entry.reward;
          const lootQuantity = entry.quantity || 1;

          if (reward) {
            const rewardConfig = reward.config as any;
            if (reward.type === 'currency') {
              const currencyType = rewardConfig?.currencyType || 'gold';
              const amount = (rewardConfig?.amount || 10) * lootQuantity;
              if (currencyType === 'gold') {
                newRewards.gold += amount;
              } else if (currencyType === 'element') {
                newRewards.element += amount;
              }
            } else if (reward.type === 'xp') {
              const amount = (rewardConfig?.amount || 5) * lootQuantity;
              newRewards.xp += amount;
            } else if (reward.type === 'gear') {
              try {
                const { generateWeapon, generateArmor, generateItem } = await import('./gear-generation');
                const gearConfig = rewardConfig || {};

                for (let i = 0; i < lootQuantity; i++) {
                  let generatedGear;
                  let gearSection: 'weapon' | 'armor' | 'item' = 'item';

                  if (gearConfig.gearSection === 'weapon') {
                    generatedGear = await generateWeapon(storage);
                    gearSection = 'weapon';
                  } else if (gearConfig.gearSection === 'armor') {
                    generatedGear = await generateArmor(storage);
                    gearSection = 'armor';
                  } else {
                    generatedGear = await generateItem(storage);
                    gearSection = 'item';
                  }

                  newRewards.items.push({
                    type: 'gear',
                    name: generatedGear.name,
                    gearPayload: {
                      section: gearSection,
                      name: generatedGear.name,
                      affixCount: generatedGear.affixCount,
                      isRadiant: generatedGear.isRadiant,
                      affixes: generatedGear.affixes,
                    },
                  });
                }
              } catch (gearError) {
                console.error('Error generating gear for auto-mission:', gearError);
              }
            } else if (reward.type === 'crafting_material') {
              const materialConfig = rewardConfig || {};
              const baseAmount = materialConfig.amount || 1;
              const totalAmount = baseAmount * lootQuantity;

              let materialId = materialConfig.materialId;
              let materialName = reward.name;

              if (materialConfig.mode === 'random' || !materialId) {
                const allMaterials = await storage.getAllCraftingMaterials();
                if (allMaterials.length > 0) {
                  const randomMaterial = allMaterials[Math.floor(Math.random() * allMaterials.length)];
                  materialId = randomMaterial.id;
                  materialName = randomMaterial.name;
                }
              } else if (materialId) {
                const material = await storage.getCraftingMaterialById(materialId);
                if (material) {
                  materialName = material.name;
                }
              }

              if (materialId) {
                newRewards.items.push({
                  type: 'material',
                  name: materialName,
                  materialId: materialId,
                  amount: totalAmount,
                });
              }
            } else if (reward.type === 'treasure') {
              const treasureConfig = rewardConfig || {};

              for (let i = 0; i < lootQuantity; i++) {
                let treasureId = treasureConfig.treasureId;
                let treasureName = reward.name;
                let treasureRarity: string = 'common';

                if (treasureConfig.mode === 'random' || !treasureId) {
                  const allTreasures = await storage.getAllTreasure();
                  if (allTreasures.length > 0) {
                    const randomTreasure = allTreasures[Math.floor(Math.random() * allTreasures.length)];
                    treasureId = randomTreasure.id;
                    treasureName = randomTreasure.name;
                    treasureRarity = randomTreasure.rarity;
                  }
                } else if (treasureId) {
                  const treasure = await storage.getTreasureById(treasureId);
                  if (treasure) {
                    treasureName = treasure.name;
                    treasureRarity = treasure.rarity;
                  }
                }

                if (treasureId) {
                  newRewards.items.push({
                    type: 'treasure',
                    name: treasureName,
                    itemId: treasureId,
                    rarity: treasureRarity,
                  });
                }
              }
            }
          }
          break;
        }
      }
    }
  }

  return {
    success: true,
    death: false,
    checkName: selectedStat.name,
    statUsed: selectedStat.key,
    statAbbrev: selectedStat.abbrev,
    statValue: relevantStat,
    roll: Math.round(roll * 10) / 10,
    successChance: Math.round(successChance * 10) / 10,
    rewards: newRewards,
  };
}
