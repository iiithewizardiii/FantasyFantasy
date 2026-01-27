import { storage } from "./storage";
import type { Stronghold, StrongholdConfig } from "@shared/schema";

interface AttackLog {
  timestamp: number;
  strongholdUserId: number;
  strongholdLevel: number;
  attackerHp: number;
  defenderHp: number;
  rounds: number;
  victory: boolean;
  xpAwarded: number;
}

const attackLogs: AttackLog[] = [];

function randomDamage(power: number): number {
  const multiplier = Math.floor(Math.random() * 10) + 1;
  return power * multiplier;
}

export async function executeAttack(
  stronghold: Stronghold,
  config: StrongholdConfig
): Promise<{ victory: boolean; xpAwarded: number; rounds: number }> {
  let defenderHp = stronghold.powerTotal * stronghold.level;
  let attackerHp = config.attackerBaseHp;
  let rounds = 0;
  
  const defenderPower = stronghold.powerTotal;
  const attackerPower = config.attackerBasePower;

  while (defenderHp > 0 && attackerHp > 0) {
    rounds++;
    
    const defenderDamage = randomDamage(defenderPower);
    const attackerDamage = randomDamage(attackerPower);
    
    attackerHp -= defenderDamage;
    defenderHp -= attackerDamage;
  }

  const victory = defenderHp > 0;
  let xpAwarded: number;

  if (victory) {
    xpAwarded = config.victoryXpAward;
  } else {
    xpAwarded = Math.floor(rounds * 2);
  }

  const attackLog: AttackLog = {
    timestamp: Math.floor(Date.now() / 1000),
    strongholdUserId: stronghold.userId,
    strongholdLevel: stronghold.level,
    attackerHp: config.attackerBaseHp,
    defenderHp: stronghold.powerTotal * stronghold.level,
    rounds,
    victory,
    xpAwarded
  };
  
  attackLogs.push(attackLog);
  if (attackLogs.length > 100) {
    attackLogs.shift();
  }
  
  // Add event feed entry for attack result
  try {
    const eventType = victory ? 'attack_victory' : 'attack_defeat';
    let message = '';
    
    if (config.eventFeedMessages && typeof config.eventFeedMessages === 'object') {
      const messages = config.eventFeedMessages as Record<string, string>;
      if (victory && messages.attack_victory) {
        message = messages.attack_victory.replace('{xp}', xpAwarded.toString());
      } else if (!victory && messages.attack_defeat) {
        message = messages.attack_defeat
          .replace('{xp}', xpAwarded.toString())
          .replace('{rounds}', rounds.toString());
      }
    }
    
    if (message) {
      await storage.addStrongholdEvent(stronghold.userId, eventType, message);
      
      // Prune old events
      if (config.maxEventFeedMessages) {
        await storage.pruneStrongholdEvents(stronghold.userId, config.maxEventFeedMessages);
      }
    }
  } catch (error) {
    console.error('Error adding attack event to feed:', error);
  }

  return { victory, xpAwarded, rounds };
}

export function checkLevelUp(currentXp: number, currentLevel: number, config: StrongholdConfig): number {
  const xpThresholds = config.xpLevelThresholds as Record<string, number>;
  let newLevel = currentLevel;

  for (let level = currentLevel + 1; level <= 10; level++) {
    const threshold = xpThresholds[level.toString()];
    if (threshold && currentXp >= threshold) {
      newLevel = level;
    } else {
      break;
    }
  }

  return newLevel;
}

async function processStronghold(stronghold: Stronghold, config: StrongholdConfig, now: number) {
  const minutesElapsed = Math.floor((now - stronghold.lastUpdated) / 60);
  
  if (minutesElapsed === 0) {
    return;
  }

  let updates: Partial<Stronghold> = {
    lastUpdated: now
  };

  let xpAccrued = minutesElapsed * config.xpPerMinute;
  const resourcePerPower = parseFloat(String(config.resourcePerPowerPerMinute));
  
  const magicAccrued = minutesElapsed * stronghold.powerMagic * resourcePerPower;
  const militaryAccrued = minutesElapsed * stronghold.powerMilitary * resourcePerPower;
  const monetaryAccrued = minutesElapsed * stronghold.powerMonetary * resourcePerPower;

  updates.resourcesMagic = (parseFloat(String(stronghold.resourcesMagic)) + magicAccrued).toFixed(2);
  updates.resourcesMilitary = (parseFloat(String(stronghold.resourcesMilitary)) + militaryAccrued).toFixed(2);
  updates.resourcesMonetary = (parseFloat(String(stronghold.resourcesMonetary)) + monetaryAccrued).toFixed(2);

  const elementIntervalMinutes = config.elementPerLevelIntervalMinutes;
  const elementIntervalsPassed = Math.floor(minutesElapsed / elementIntervalMinutes);
  if (elementIntervalsPassed > 0) {
    const elementPerLevel = config.elementPerLevel || 1;
    const elementAccrued = elementIntervalsPassed * stronghold.level * elementPerLevel;
    updates.currencyElement = stronghold.currencyElement + elementAccrued;
  }

  // Calculate attacks based on createdAt for stable countdown reference
  const attackIntervalMinutes = config.attackIntervalMinutes;
  const minutesSinceCreation = Math.floor((now - stronghold.createdAt) / 60);
  const totalAttackIntervalsPassed = Math.floor(minutesSinceCreation / attackIntervalMinutes);
  
  // Calculate how many attacks have already been processed
  const minutesProcessed = Math.floor((stronghold.lastUpdated - stronghold.createdAt) / 60);
  const attacksAlreadyProcessed = Math.floor(minutesProcessed / attackIntervalMinutes);
  
  // Process only new attacks
  const newAttacksToProcess = totalAttackIntervalsPassed - attacksAlreadyProcessed;
  
  if (newAttacksToProcess > 0) {
    for (let i = 0; i < newAttacksToProcess; i++) {
      const attackResult = await executeAttack(stronghold, config);
      xpAccrued += attackResult.xpAwarded;
    }
  }

  updates.xp = stronghold.xp + xpAccrued;

  const newLevel = checkLevelUp(updates.xp, stronghold.level, config);
  if (newLevel > stronghold.level) {
    updates.level = newLevel;
    
    // Add event feed entry for level up
    try {
      if (config.eventFeedMessages && typeof config.eventFeedMessages === 'object') {
        const messages = config.eventFeedMessages as Record<string, string>;
        if (messages.level_up) {
          const message = messages.level_up.replace('{level}', newLevel.toString());
          await storage.addStrongholdEvent(stronghold.userId, 'level_up', message);
          
          // Prune old events
          if (config.maxEventFeedMessages) {
            await storage.pruneStrongholdEvents(stronghold.userId, config.maxEventFeedMessages);
          }
        }
      }
    } catch (error) {
      console.error('Error adding level up event to feed:', error);
    }
  }

  await storage.updateStronghold(stronghold.userId, updates);
}

let gameLoopInterval: NodeJS.Timeout | null = null;

export async function startGameLoop() {
  if (gameLoopInterval) {
    console.log("Game loop already running");
    return;
  }

  console.log("Starting Stronghold game loop (running every minute)");

  async function runGameLoop() {
    try {
      const strongholds = await storage.getAllStrongholds();
      
      // Early exit if no strongholds exist - skip config fetch
      if (strongholds.length === 0) {
        return;
      }
      
      const config = await storage.getStrongholdConfig();
      if (!config) {
        console.error("Stronghold config not found, skipping game loop iteration");
        return;
      }

      const now = Math.floor(Date.now() / 1000);
      
      // Only process strongholds that need updates (lastUpdated is at least 60 seconds old)
      const strongholdsToProcess = strongholds.filter(s => 
        Math.floor((now - s.lastUpdated) / 60) > 0
      );
      
      if (strongholdsToProcess.length === 0) {
        return; // Nothing to process
      }

      for (const stronghold of strongholdsToProcess) {
        try {
          await processStronghold(stronghold, config, now);
        } catch (error) {
          console.error(`Error processing stronghold for user ${stronghold.userId}:`, error);
        }
      }
    } catch (error) {
      console.error("Error in game loop:", error);
    }
  }

  gameLoopInterval = setInterval(runGameLoop, 60 * 1000);

  await runGameLoop();
}

export function stopGameLoop() {
  if (gameLoopInterval) {
    clearInterval(gameLoopInterval);
    gameLoopInterval = null;
    console.log("Stronghold game loop stopped");
  }
}

export function getAttackLogs(): AttackLog[] {
  return [...attackLogs];
}
