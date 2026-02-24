import type { IStorage } from './storage';
import type { ActiveMission, MissionConfig, Character } from '@shared/schema';

interface CheckResult {
  success: boolean;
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
  
  const hpPenalty = config.checkFailHpPenalty || 5;

  for (let i = 0; i < intervalsPassed && !death; i++) {
    const result = await processSingleCheck(storage, currentMission, config, character);
    checksProcessed++;

    const checkTime = new Date(lastCheck.getTime() + (i + 1) * config.checkIntervalSeconds * 1000);

    if (!result.success) {
      const newHp = Math.max(0, currentMission.currentHp - hpPenalty);
      const isDead = newHp <= 0;

      if (isDead) {
        death = true;
        
        await storage.updateMissionProgress(mission.id, {
          checkCount: currentMission.checkCount + 1,
          lastCheckAt: checkTime,
          currentHp: 0,
        });
        
        await storage.endMission(mission.id, 'failed');
        
        await storage.createMissionEvent({
          missionId: mission.id,
          eventType: 'death',
          message: `${character.name} has fallen! All accumulated rewards were lost.`,
          details: {
            lostRewards: currentMission.accumulatedRewards,
            hpDamage: hpPenalty,
            hpRemaining: 0,
            maxHp: currentMission.maxHp,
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
        currentMission.currentHp = 0;
        currentMission.status = 'failed';
      } else {
        await storage.updateMissionProgress(mission.id, {
          checkCount: currentMission.checkCount + 1,
          lastCheckAt: checkTime,
          currentHp: newHp,
        });

        await storage.createMissionEvent({
          missionId: mission.id,
          eventType: 'failure',
          message: `${character.name} failed a ${result.checkName} check and took ${hpPenalty} damage!`,
          details: {
            hpDamage: hpPenalty,
            hpRemaining: newHp,
            maxHp: currentMission.maxHp,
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
        currentMission.currentHp = newHp;
        currentMission.lastCheckAt = checkTime;
      }
    } else {
      const newRewards = result.rewards || currentMission.accumulatedRewards;
      
      await storage.updateMissionProgress(mission.id, {
        checkCount: currentMission.checkCount + 1,
        successCount: currentMission.successCount + 1,
        lastCheckAt: checkTime,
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
      currentMission.lastCheckAt = checkTime;
      currentMission.accumulatedRewards = newRewards;
      
      // Check for level-up using per-level custom thresholds
      const currentLevel = currentMission.missionLevel || 1;
      const thresholds = (config.levelCheckThresholds as number[]) || [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100];
      // Cumulative threshold: sum of thresholds[0] through thresholds[currentLevel-1]
      const successesNeeded = thresholds.slice(0, currentLevel).reduce((sum, val) => sum + val, 0);
      
      if (currentMission.successCount >= successesNeeded && currentLevel < 20) {
        const newLevel = currentLevel + 1;
        await storage.updateActiveMission(mission.id, { missionLevel: newLevel });
        currentMission.missionLevel = newLevel;
        
        await storage.createMissionEvent({
          missionId: mission.id,
          eventType: 'level_up',
          message: `${character.name} reached Mission Level ${newLevel}!`,
          details: {
            oldLevel: currentLevel,
            newLevel: newLevel,
            successCount: currentMission.successCount,
            successesRequired: successesNeeded,
          },
        });
      }
    }
  }

  const updatedMission = await storage.getActiveMission(mission.id);
  return { 
    updatedMission: updatedMission || currentMission, 
    checksProcessed, 
    death 
  };
}

export async function processManualCheck(
  storage: IStorage,
  mission: ActiveMission,
  config: MissionConfig,
  character: Character
): Promise<{ updatedMission: ActiveMission; result: CheckResult & { hpDamage?: number; hpRemaining?: number; maxHp?: number }; death: boolean }> {
  const result = await processSingleCheck(storage, mission, config, character);
  const checkTime = new Date();
  const hpPenalty = config.checkFailHpPenalty || 5;

  if (!result.success) {
    const newHp = Math.max(0, mission.currentHp - hpPenalty);
    const isDead = newHp <= 0;

    if (isDead) {
      await storage.updateMissionProgress(mission.id, {
        checkCount: mission.checkCount + 1,
        lastCheckAt: checkTime,
        currentHp: 0,
      });
      
      await storage.endMission(mission.id, 'failed');
      
      await storage.createMissionEvent({
        missionId: mission.id,
        eventType: 'death',
        message: `${character.name} has fallen! All accumulated rewards were lost.`,
        details: {
          lostRewards: mission.accumulatedRewards,
          hpDamage: hpPenalty,
          hpRemaining: 0,
          maxHp: mission.maxHp,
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

      const updatedMission = await storage.getActiveMission(mission.id);
      return { 
        updatedMission: updatedMission || { ...mission, currentHp: 0, status: 'failed' }, 
        result: { ...result, hpDamage: hpPenalty, hpRemaining: 0, maxHp: mission.maxHp },
        death: true 
      };
    } else {
      await storage.updateMissionProgress(mission.id, {
        checkCount: mission.checkCount + 1,
        lastCheckAt: checkTime,
        currentHp: newHp,
      });

      await storage.createMissionEvent({
        missionId: mission.id,
        eventType: 'failure',
        message: `${character.name} failed a ${result.checkName} check and took ${hpPenalty} damage!`,
        details: {
          hpDamage: hpPenalty,
          hpRemaining: newHp,
          maxHp: mission.maxHp,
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

      const updatedMission = await storage.getActiveMission(mission.id);
      return { 
        updatedMission: updatedMission || { ...mission, currentHp: newHp }, 
        result: { ...result, hpDamage: hpPenalty, hpRemaining: newHp, maxHp: mission.maxHp },
        death: false 
      };
    }
  } else {
    const newRewards = result.rewards || mission.accumulatedRewards;
    
    await storage.updateMissionProgress(mission.id, {
      checkCount: mission.checkCount + 1,
      successCount: mission.successCount + 1,
      lastCheckAt: checkTime,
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
          gold: (result.rewards.gold || 0) - (mission.accumulatedRewards?.gold || 0),
          element: (result.rewards.element || 0) - (mission.accumulatedRewards?.element || 0),
          xp: (result.rewards.xp || 0) - (mission.accumulatedRewards?.xp || 0),
        } : undefined,
        newItems: result.rewards?.items?.slice(mission.accumulatedRewards?.items?.length || 0),
      },
    });

    // Check for level-up in manual mode using per-level custom thresholds
    const currentLevel = mission.missionLevel || 1;
    const newSuccessCount = mission.successCount + 1;
    const thresholds = (config.levelCheckThresholds as number[]) || [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100];
    // Cumulative threshold: sum of thresholds[0] through thresholds[currentLevel-1]
    const successesNeeded = thresholds.slice(0, currentLevel).reduce((sum, val) => sum + val, 0);
    
    if (newSuccessCount >= successesNeeded && currentLevel < 20) {
      const newLevel = currentLevel + 1;
      await storage.updateActiveMission(mission.id, { missionLevel: newLevel });
      
      await storage.createMissionEvent({
        missionId: mission.id,
        eventType: 'level_up',
        message: `${character.name} reached Mission Level ${newLevel}!`,
        details: {
          oldLevel: currentLevel,
          newLevel: newLevel,
          successCount: newSuccessCount,
          successesRequired: successesNeeded,
        },
      });
    }

    const updatedMission = await storage.getActiveMission(mission.id);
    return { 
      updatedMission: updatedMission || mission, 
      result,
      death: false 
    };
  }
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

  // Determine which loot table to use based on mission level
  const missionLevel = mission.missionLevel || 1;
  let lootTableId = config.lootTableId;
  
  // Check for level-specific loot table
  const levelLootTable = await storage.getMissionLevelLootTable(missionLevel);
  if (levelLootTable?.lootTableId) {
    lootTableId = levelLootTable.lootTableId;
  }

  if (lootTableId) {
    const lootTableData = await storage.getLootTableWithRewards(lootTableId);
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
                  const eligible = allTreasures.filter((t: any) => t.any !== false);
                  if (eligible.length > 0) {
                    const randomTreasure = eligible[Math.floor(Math.random() * eligible.length)];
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
    checkName: selectedStat.name,
    statUsed: selectedStat.key,
    statAbbrev: selectedStat.abbrev,
    statValue: relevantStat,
    roll: Math.round(roll * 10) / 10,
    successChance: Math.round(successChance * 10) / 10,
    rewards: newRewards,
  };
}
