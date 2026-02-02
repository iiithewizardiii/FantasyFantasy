import { storage } from "./storage";
import type { Achievement, AchievementLevel, PlayerStats, StatType, UserAchievement, Reward, XpConfig, CurrencyConfig, InfluenceConfig } from "@shared/schema";
import { STAT_TYPES } from "@shared/schema";

async function distributeAchievementReward(userId: number, level: AchievementLevel): Promise<void> {
  if (!level.rewardId) return;
  
  try {
    const reward = await storage.getReward(level.rewardId);
    if (!reward) {
      console.warn(`[Achievement] Reward ${level.rewardId} not found for level ${level.id}`);
      return;
    }
    
    switch (reward.type) {
      case 'xp': {
        const config = reward.config as XpConfig;
        if (config?.amount) {
          await storage.awardUserXp(userId, config.amount);
          console.log(`[Achievement Reward] Awarded ${config.amount} XP to user ${userId}`);
        }
        break;
      }
      case 'currency': {
        const config = reward.config as CurrencyConfig;
        if (config?.currencyType === 'gold' && config.amount) {
          await storage.updateUserGold(userId, config.amount);
          console.log(`[Achievement Reward] Awarded ${config.amount} gold to user ${userId}`);
        }
        break;
      }
      case 'influence': {
        const config = reward.config as InfluenceConfig;
        if (config?.amount) {
          await storage.updateUserInfluence(userId, config.amount);
          console.log(`[Achievement Reward] Awarded ${config.amount} influence to user ${userId}`);
        }
        break;
      }
      default:
        console.log(`[Achievement Reward] Reward type ${reward.type} not yet supported for achievement levels`);
    }
  } catch (error) {
    console.error(`[Achievement Reward] Error distributing reward for level ${level.id}:`, error);
  }
}

const STAT_COLUMN_MAP: Record<StatType, keyof PlayerStats> = {
  'battles_won': 'battlesWon',
  'battles_lost': 'battlesLost',
  'total_damage_dealt': 'totalDamageDealt',
  'enemies_defeated': 'enemiesDefeated',
  'gear_collected': 'gearCollected',
  'treasures_found': 'treasuresFound',
  'crafting_materials_gathered': 'craftingMaterialsGathered',
  'recipes_unlocked': 'recipesUnlocked',
  'gold_earned': 'goldEarned',
  'gold_spent': 'goldSpent',
  'missions_completed': 'missionsCompleted',
  'items_crafted': 'itemsCrafted',
  'nodes_explored': 'nodesExplored',
  'quests_completed': 'questsCompleted',
  'embers_games_played': 'embersGamesPlayed',
  'embers_games_won': 'embersGamesWon',
  'chase_games_played': 'chaseGamesPlayed',
  'chase_games_won': 'chaseGamesWon',
  'buildings_built': 'buildingsBuilt',
  'buildings_upgraded': 'buildingsUpgraded',
  'characters_created': 'charactersCreated',
  'levels_gained': 'levelsGained',
  'days_logged_in': 'daysLoggedIn',
  'login_streak': 'loginStreak',
  'tower_runs': 'towerRuns',
  'tower_wins': 'towerWins',
  'tower_deaths': 'towerDeaths',
  'daily_claims': 'dailyClaims',
  'duels_played': 'duelsPlayed',
  'duels_won': 'duelsWon',
  'duels_lost': 'duelsLost',
};

export interface AchievementLevelCheckResult {
  achievement: Achievement;
  level: AchievementLevel;
  awarded: boolean;
  currentValue: number;
  targetValue: number;
  progress: number;
}

export interface AchievementCheckResult {
  achievement: Achievement;
  awarded: boolean;
  currentValue: number;
  targetValue: number;
  progress: number;
}

export async function checkAndAwardAchievementLevels(userId: number): Promise<AchievementLevelCheckResult[]> {
  const results: AchievementLevelCheckResult[] = [];
  
  const [playerStatsData, allAchievements, allLevels, userAchievements] = await Promise.all([
    storage.getOrCreatePlayerStats(userId),
    storage.getAchievements(),
    storage.getAllAchievementLevels(),
    storage.getUserAchievements(userId),
  ]);

  const earnedLevelIds = new Set(userAchievements.map(ua => ua.achievementLevelId).filter(Boolean));
  const achievementMap = new Map(allAchievements.map(a => [a.id, a]));

  for (const level of allLevels) {
    const achievement = achievementMap.get(level.achievementId);
    if (!achievement || !achievement.isActive || !level.isActive) {
      continue;
    }

    if (!level.statType || !level.targetValue) {
      continue;
    }

    if (earnedLevelIds.has(level.id)) {
      continue;
    }

    const statType = level.statType as StatType;
    if (!STAT_TYPES.includes(statType)) {
      console.warn(`Unknown stat type: ${statType} for achievement level ${level.id}`);
      continue;
    }

    const columnName = STAT_COLUMN_MAP[statType];
    const currentValue = (playerStatsData[columnName] as number) || 0;
    const targetValue = level.targetValue;
    const progress = Math.min(100, Math.round((currentValue / targetValue) * 100));

    const result: AchievementLevelCheckResult = {
      achievement,
      level,
      awarded: false,
      currentValue,
      targetValue,
      progress,
    };

    if (currentValue >= targetValue) {
      const awarded = await storage.awardAchievementLevel(userId, level.id);
      if (awarded) {
        result.awarded = true;
        console.log(`[Achievement] Awarded "${achievement.name}" Level ${level.levelNumber} to user ${userId}`);
        await distributeAchievementReward(userId, level);
      }
    }

    results.push(result);
  }

  return results;
}

export async function checkAchievementLevelsForStat(userId: number, statType: StatType): Promise<AchievementLevelCheckResult[]> {
  const results: AchievementLevelCheckResult[] = [];
  
  const [playerStatsData, allAchievements, allLevels, userAchievements] = await Promise.all([
    storage.getOrCreatePlayerStats(userId),
    storage.getAchievements(),
    storage.getAllAchievementLevels(),
    storage.getUserAchievements(userId),
  ]);

  const earnedLevelIds = new Set(userAchievements.map(ua => ua.achievementLevelId).filter(Boolean));
  const achievementMap = new Map(allAchievements.map(a => [a.id, a]));

  const relevantLevels = allLevels.filter(
    l => l.isActive && l.statType === statType && l.targetValue
  );

  for (const level of relevantLevels) {
    const achievement = achievementMap.get(level.achievementId);
    if (!achievement || !achievement.isActive) {
      continue;
    }

    if (earnedLevelIds.has(level.id)) {
      continue;
    }

    const columnName = STAT_COLUMN_MAP[statType];
    const currentValue = (playerStatsData[columnName] as number) || 0;
    const targetValue = level.targetValue!;
    const progress = Math.min(100, Math.round((currentValue / targetValue) * 100));

    const result: AchievementLevelCheckResult = {
      achievement,
      level,
      awarded: false,
      currentValue,
      targetValue,
      progress,
    };

    if (currentValue >= targetValue) {
      const awarded = await storage.awardAchievementLevel(userId, level.id);
      if (awarded) {
        result.awarded = true;
        console.log(`[Achievement] Awarded "${achievement.name}" Level ${level.levelNumber} to user ${userId}`);
        await distributeAchievementReward(userId, level);
      }
    }

    results.push(result);
  }

  return results;
}

export async function incrementStatAndCheckAchievements(
  userId: number, 
  statType: StatType, 
  amount: number = 1
): Promise<{ stats: PlayerStats; newAchievements: AchievementLevelCheckResult[] }> {
  const stats = await storage.incrementPlayerStat(userId, statType, amount);
  
  const checkResults = await checkAchievementLevelsForStat(userId, statType);
  const newAchievements = checkResults.filter(r => r.awarded);

  return { stats, newAchievements };
}

/**
 * Batch increment multiple stats and check achievements once.
 * This is more efficient than calling incrementStatAndCheckAchievements multiple times.
 */
export async function batchIncrementStatsAndCheckAchievements(
  userId: number,
  statUpdates: Map<StatType, number>
): Promise<{ stats: PlayerStats; newAchievements: AchievementLevelCheckResult[] }> {
  if (statUpdates.size === 0) {
    const stats = await storage.getOrCreatePlayerStats(userId);
    return { stats, newAchievements: [] };
  }

  // Increment all stats in parallel
  const incrementPromises = Array.from(statUpdates.entries()).map(([statType, amount]) =>
    storage.incrementPlayerStat(userId, statType, amount)
  );
  await Promise.all(incrementPromises);

  // Get final stats
  const stats = await storage.getOrCreatePlayerStats(userId);

  // Check achievements for all affected stat types in one batch
  const statTypes = Array.from(statUpdates.keys());
  const allNewAchievements: AchievementLevelCheckResult[] = [];
  
  // Get all achievement data once
  const [allAchievements, allLevels, userAchievements] = await Promise.all([
    storage.getAchievements(),
    storage.getAllAchievementLevels(),
    storage.getUserAchievements(userId),
  ]);

  const achievementMap = new Map(allAchievements.map(a => [a.id, a]));
  
  // Build a map of achievementId -> highest earned level number
  // Since user_achievements only stores ONE record per achievement (the current level),
  // we need to track which level number that corresponds to
  const earnedLevelNumbers = new Map<number, number>();
  for (const ua of userAchievements) {
    if (ua.achievementLevelId) {
      const level = allLevels.find(l => l.id === ua.achievementLevelId);
      if (level) {
        earnedLevelNumbers.set(ua.achievementId, level.levelNumber);
      }
    }
  }
  
  // Filter levels that match any of our stat types
  const relevantLevels = allLevels.filter(level => {
    if (!level.statType || !level.isActive) return false;
    return statTypes.includes(level.statType as StatType);
  });

  for (const level of relevantLevels) {
    const achievement = achievementMap.get(level.achievementId);
    if (!achievement || !achievement.isActive) continue;
    
    // Check if we've already earned this level OR a higher level of this achievement
    const highestEarnedLevel = earnedLevelNumbers.get(level.achievementId) || 0;
    if (level.levelNumber <= highestEarnedLevel) continue; // Already passed this level

    const columnName = STAT_COLUMN_MAP[level.statType as StatType];
    const currentValue = (stats[columnName] as number) || 0;
    const targetValue = level.targetValue || 0;

    if (currentValue >= targetValue) {
      // Award this level
      await storage.awardAchievementLevel(userId, level.id);
      await distributeAchievementReward(userId, level);
      
      // Update our tracking so we don't re-award lower levels in this batch
      earnedLevelNumbers.set(level.achievementId, level.levelNumber);
      
      allNewAchievements.push({
        achievement,
        level,
        awarded: true,
        currentValue,
        targetValue,
        progress: 100,
      });
    }
  }

  return { stats, newAchievements: allNewAchievements };
}

export async function getAchievementProgress(userId: number): Promise<AchievementLevelCheckResult[]> {
  const results: AchievementLevelCheckResult[] = [];
  
  const [playerStatsData, allAchievements, allLevels, userAchievements] = await Promise.all([
    storage.getOrCreatePlayerStats(userId),
    storage.getAchievements(),
    storage.getAllAchievementLevels(),
    storage.getUserAchievements(userId),
  ]);

  const earnedLevelIds = new Set(userAchievements.map(ua => ua.achievementLevelId).filter(Boolean));
  const achievementMap = new Map(allAchievements.map(a => [a.id, a]));

  for (const level of allLevels) {
    const achievement = achievementMap.get(level.achievementId);
    if (!achievement || !achievement.isActive || !level.isActive) {
      continue;
    }

    let currentValue = 0;
    let targetValue = level.targetValue || 0;
    let progress = 0;

    if (level.statType && level.targetValue) {
      const statType = level.statType as StatType;
      if (STAT_TYPES.includes(statType)) {
        const columnName = STAT_COLUMN_MAP[statType];
        currentValue = (playerStatsData[columnName] as number) || 0;
        targetValue = level.targetValue;
        progress = targetValue > 0 ? Math.min(100, Math.round((currentValue / targetValue) * 100)) : 0;
      }
    }

    const isEarned = earnedLevelIds.has(level.id);
    if (isEarned) {
      progress = 100;
      currentValue = targetValue;
    }

    results.push({
      achievement,
      level,
      awarded: isEarned,
      currentValue,
      targetValue,
      progress,
    });
  }

  return results;
}

// Legacy function for backward compatibility with old achievement structure
export async function checkAndAwardAchievements(userId: number): Promise<AchievementCheckResult[]> {
  const levelResults = await checkAndAwardAchievementLevels(userId);
  
  // Convert level results to old format for backward compatibility
  return levelResults.map(r => ({
    achievement: r.achievement,
    awarded: r.awarded,
    currentValue: r.currentValue,
    targetValue: r.targetValue,
    progress: r.progress,
  }));
}

// Legacy function for backward compatibility
export async function checkAchievementsForStat(userId: number, statType: StatType): Promise<AchievementCheckResult[]> {
  const levelResults = await checkAchievementLevelsForStat(userId, statType);
  
  return levelResults.map(r => ({
    achievement: r.achievement,
    awarded: r.awarded,
    currentValue: r.currentValue,
    targetValue: r.targetValue,
    progress: r.progress,
  }));
}
