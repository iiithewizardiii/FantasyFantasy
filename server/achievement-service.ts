import { storage } from "./storage";
import type { Achievement, PlayerStats, StatType } from "@shared/schema";
import { STAT_TYPES } from "@shared/schema";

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
};

export interface AchievementCheckResult {
  achievement: Achievement;
  awarded: boolean;
  currentValue: number;
  targetValue: number;
  progress: number;
}

export async function checkAndAwardAchievements(userId: number): Promise<AchievementCheckResult[]> {
  const results: AchievementCheckResult[] = [];
  
  const [playerStatsData, allAchievements, userAchievements] = await Promise.all([
    storage.getOrCreatePlayerStats(userId),
    storage.getAchievements(),
    storage.getUserAchievements(userId),
  ]);

  const earnedAchievementIds = new Set(userAchievements.map(ua => ua.achievementId));

  for (const achievement of allAchievements) {
    if (!achievement.isActive || !achievement.statType || !achievement.targetValue) {
      continue;
    }

    if (earnedAchievementIds.has(achievement.id)) {
      continue;
    }

    const statType = achievement.statType as StatType;
    if (!STAT_TYPES.includes(statType)) {
      console.warn(`Unknown stat type: ${statType} for achievement ${achievement.id}`);
      continue;
    }

    const columnName = STAT_COLUMN_MAP[statType];
    const currentValue = (playerStatsData[columnName] as number) || 0;
    const targetValue = achievement.targetValue;
    const progress = Math.min(100, Math.round((currentValue / targetValue) * 100));

    const result: AchievementCheckResult = {
      achievement,
      awarded: false,
      currentValue,
      targetValue,
      progress,
    };

    if (currentValue >= targetValue) {
      const awarded = await storage.awardAchievement(userId, achievement.id);
      if (awarded) {
        result.awarded = true;
        console.log(`[Achievement] Awarded "${achievement.name}" to user ${userId}`);
      }
    }

    results.push(result);
  }

  return results;
}

export async function checkAchievementsForStat(userId: number, statType: StatType): Promise<AchievementCheckResult[]> {
  const results: AchievementCheckResult[] = [];
  
  const [playerStatsData, allAchievements, userAchievements] = await Promise.all([
    storage.getOrCreatePlayerStats(userId),
    storage.getAchievements(),
    storage.getUserAchievements(userId),
  ]);

  const earnedAchievementIds = new Set(userAchievements.map(ua => ua.achievementId));

  const relevantAchievements = allAchievements.filter(
    a => a.isActive && a.statType === statType && a.targetValue
  );

  for (const achievement of relevantAchievements) {
    if (earnedAchievementIds.has(achievement.id)) {
      continue;
    }

    const columnName = STAT_COLUMN_MAP[statType];
    const currentValue = (playerStatsData[columnName] as number) || 0;
    const targetValue = achievement.targetValue!;
    const progress = Math.min(100, Math.round((currentValue / targetValue) * 100));

    const result: AchievementCheckResult = {
      achievement,
      awarded: false,
      currentValue,
      targetValue,
      progress,
    };

    if (currentValue >= targetValue) {
      const awarded = await storage.awardAchievement(userId, achievement.id);
      if (awarded) {
        result.awarded = true;
        console.log(`[Achievement] Awarded "${achievement.name}" to user ${userId}`);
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
): Promise<{ stats: PlayerStats; newAchievements: Achievement[] }> {
  const stats = await storage.incrementPlayerStat(userId, statType, amount);
  
  const checkResults = await checkAchievementsForStat(userId, statType);
  const newAchievements = checkResults.filter(r => r.awarded).map(r => r.achievement);

  return { stats, newAchievements };
}

export async function getAchievementProgress(userId: number): Promise<AchievementCheckResult[]> {
  const results: AchievementCheckResult[] = [];
  
  const [playerStatsData, allAchievements, userAchievements] = await Promise.all([
    storage.getOrCreatePlayerStats(userId),
    storage.getAchievements(),
    storage.getUserAchievements(userId),
  ]);

  const earnedAchievementIds = new Set(userAchievements.map(ua => ua.achievementId));

  for (const achievement of allAchievements) {
    if (!achievement.isActive) {
      continue;
    }

    let currentValue = 0;
    let targetValue = achievement.targetValue || 0;
    let progress = 0;

    if (achievement.statType && achievement.targetValue) {
      const statType = achievement.statType as StatType;
      if (STAT_TYPES.includes(statType)) {
        const columnName = STAT_COLUMN_MAP[statType];
        currentValue = (playerStatsData[columnName] as number) || 0;
        targetValue = achievement.targetValue;
        progress = targetValue > 0 ? Math.min(100, Math.round((currentValue / targetValue) * 100)) : 0;
      }
    }

    if (earnedAchievementIds.has(achievement.id)) {
      progress = 100;
      currentValue = targetValue;
    }

    results.push({
      achievement,
      awarded: earnedAchievementIds.has(achievement.id),
      currentValue,
      targetValue,
      progress,
    });
  }

  return results;
}
