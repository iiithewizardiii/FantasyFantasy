import { db } from "./db";
import { levels } from "@shared/schema";
import { asc, eq } from "drizzle-orm";

/**
 * Calculate the user's level based on their current XP
 * Uses the levels table configured in the Admin CMS
 */
export async function calculateUserLevel(currentXp: number): Promise<number> {
  // Fetch all levels ordered by level ascending
  const allLevels = await db.query.levels.findMany({
    orderBy: [asc(levels.level)],
  });

  if (allLevels.length === 0) {
    // If no levels configured, default to level 1
    return 1;
  }

  // Start at level 1
  let userLevel = 1;

  // Find the highest level the user qualifies for
  for (const levelData of allLevels) {
    if (currentXp >= levelData.xpNeeded) {
      userLevel = levelData.level;
    } else {
      // Stop once we find a level they haven't reached
      break;
    }
  }

  return userLevel;
}

/**
 * Get XP needed for the next level
 */
export async function getXpForNextLevel(currentLevel: number): Promise<number | null> {
  const nextLevelData = await db.query.levels.findFirst({
    where: eq(levels.level, currentLevel + 1),
  });

  return nextLevelData?.xpNeeded ?? null;
}

/**
 * Get XP progress towards next level
 */
export async function getXpProgress(currentXp: number, currentLevel: number): Promise<{
  currentXp: number;
  currentLevel: number;
  nextLevel: number;
  xpNeeded: number | null;
  xpProgress: number;
  percentProgress: number;
}> {
  const nextLevel = currentLevel + 1;
  const xpNeeded = await getXpForNextLevel(currentLevel);
  
  if (xpNeeded === null) {
    // Max level reached
    return {
      currentXp,
      currentLevel,
      nextLevel,
      xpNeeded: null,
      xpProgress: 0,
      percentProgress: 100,
    };
  }

  // Get XP needed for current level (to calculate progress from level start)
  const currentLevelData = await db.query.levels.findFirst({
    where: eq(levels.level, currentLevel),
  });

  const currentLevelXp = currentLevelData?.xpNeeded ?? 0;
  const xpIntoLevel = currentXp - currentLevelXp;
  const xpNeededForLevel = xpNeeded - currentLevelXp;
  const percentProgress = Math.min(100, Math.max(0, (xpIntoLevel / xpNeededForLevel) * 100));

  return {
    currentXp,
    currentLevel,
    nextLevel,
    xpNeeded,
    xpProgress: xpIntoLevel,
    percentProgress: Math.round(percentProgress),
  };
}
