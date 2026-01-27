import { storage } from "./storage";
import type { CharacterEvent, Character } from "@shared/schema";

interface EventExecutionResult {
  characterId: number;
  eventId: number;
  success: boolean;
  pointsChange: number;
  message: string;
  checkDetails: {
    checkType: string;
    checkTarget: string | null;
    actualValue: number | string | null;
    checkThreshold: number | null;
    traitPresent?: boolean;
    rollMin?: number;
    rollMax?: number;
    rollResult?: number;
    totalValue?: number;
  };
}

const CHARACTER_STATS = [
  'strength', 'intelligence', 'awareness', 'speed', 
  'charisma', 'accuracy', 'xFactor', 'constitution'
] as const;

type CharacterStat = typeof CHARACTER_STATS[number];

function getCharacterStatValue(character: Character, statName: string): number {
  const stat = statName.toLowerCase();
  switch (stat) {
    case 'strength': return character.strength ?? 0;
    case 'intelligence': return character.intelligence ?? 0;
    case 'awareness': return character.awareness ?? 0;
    case 'speed': return character.speed ?? 0;
    case 'charisma': return character.charisma ?? 0;
    case 'accuracy': return character.accuracy ?? 0;
    case 'xfactor': return character.xFactor ?? 0;
    case 'constitution': return character.constitution ?? 0;
    default: return 0;
  }
}

function rollDice(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function executeEventForCharacter(
  character: Character, 
  event: CharacterEvent
): Promise<EventExecutionResult> {
  const checkType = event.checkType;
  const checkTarget = event.checkTarget;
  const checkThreshold = event.checkThreshold ?? 0;
  const rollMin = event.rollMin ?? 1;
  const rollMax = event.rollMax ?? 20;
  
  let success = false;
  let actualValue: number | string | null = null;
  let traitPresent: boolean | undefined = undefined;
  let rollResult: number | undefined = undefined;
  let totalValue: number | undefined = undefined;

  if (checkType === 'stat') {
    if (checkTarget) {
      actualValue = getCharacterStatValue(character, checkTarget);
      rollResult = rollDice(rollMin, rollMax);
      totalValue = (actualValue as number) + rollResult;
      success = totalValue >= checkThreshold;
    }
  } else if (checkType === 'trait') {
    const traitId = checkTarget ? parseInt(checkTarget) : null;
    if (traitId && character.traits) {
      const traitsArray = character.traits as number[];
      traitPresent = traitsArray.includes(traitId);
      success = traitPresent;
      actualValue = traitPresent ? 'present' : 'absent';
    }
  }

  const pointsChange = success ? (event.successPoints ?? 0) : (event.failurePoints ?? 0);
  const message = success 
    ? `${character.name} ${event.successMessage || 'succeeded in the event.'}`
    : `${character.name} ${event.failureMessage || 'failed the event.'}`;

  return {
    characterId: character.id,
    eventId: event.id,
    success,
    pointsChange,
    message,
    checkDetails: {
      checkType,
      checkTarget,
      actualValue,
      checkThreshold: checkType === 'stat' ? checkThreshold : null,
      traitPresent,
      rollMin: checkType === 'stat' ? rollMin : undefined,
      rollMax: checkType === 'stat' ? rollMax : undefined,
      rollResult,
      totalValue
    }
  };
}

async function assignRandomEventToCharacter(
  character: Character, 
  activeEvents: CharacterEvent[]
): Promise<EventExecutionResult | null> {
  if (activeEvents.length === 0) return null;
  
  const randomEvent = activeEvents[Math.floor(Math.random() * activeEvents.length)];
  return await executeEventForCharacter(character, randomEvent);
}

export async function runCharacterEventsCheck(): Promise<{
  processed: number;
  results: EventExecutionResult[];
}> {
  const settings = await storage.getCharacterEventSettings();
  
  if (!settings || !settings.isEnabled) {
    return { processed: 0, results: [] };
  }
  
  const activeEvents = await storage.getActiveCharacterEvents();
  if (activeEvents.length === 0) {
    return { processed: 0, results: [] };
  }
  
  const characters = await storage.getCharacters();
  const results: EventExecutionResult[] = [];
  
  // Get active season for scoring
  const activeSeason = await storage.getActiveSeason();
  
  for (const character of characters) {
    const result = await assignRandomEventToCharacter(character, activeEvents);
    if (result) {
      const event = activeEvents.find(e => e.id === result.eventId);
      await storage.createCharacterEventLog({
        characterId: result.characterId,
        eventId: result.eventId,
        eventName: event?.name || 'Unknown Event',
        success: result.success,
        pointsChange: result.pointsChange,
        message: result.message,
        checkDetails: result.checkDetails
      });
      
      // Update character's season score if there's an active season and points changed
      if (activeSeason && result.pointsChange !== 0) {
        await storage.updateSeasonCharacterScore(
          activeSeason.id, 
          result.characterId, 
          result.pointsChange
        );
        console.log(`[CharacterEvents] Updated ${character.name} score by ${result.pointsChange} points`);
      }
      
      results.push(result);
    }
  }
  
  await storage.updateCharacterEventSettings({ lastRunAt: new Date() });
  
  return { processed: results.length, results };
}

let eventCheckInterval: NodeJS.Timeout | null = null;

export function startCharacterEventsScheduler() {
  if (eventCheckInterval) {
    clearInterval(eventCheckInterval);
  }
  
  // Check every 2 minutes instead of every minute - still responsive but half the DB load
  eventCheckInterval = setInterval(async () => {
    try {
      const settings = await storage.getCharacterEventSettings();
      if (!settings || !settings.isEnabled) return;
      
      const frequencyMs = (settings.frequencyMinutes ?? 60) * 60 * 1000;
      const now = new Date();
      const lastRun = settings.lastRunAt ? new Date(settings.lastRunAt) : new Date(0);
      
      if (now.getTime() - lastRun.getTime() >= frequencyMs) {
        console.log('[CharacterEvents] Running scheduled event check...');
        const result = await runCharacterEventsCheck();
        console.log(`[CharacterEvents] Processed ${result.processed} character events`);
      }
    } catch (error) {
      console.error('[CharacterEvents] Error during scheduled check:', error);
    }
  }, 120000); // 2 minutes instead of 1 minute
  
  console.log('[CharacterEvents] Scheduler started (checking every 2 minutes)');
}

export function stopCharacterEventsScheduler() {
  if (eventCheckInterval) {
    clearInterval(eventCheckInterval);
    eventCheckInterval = null;
    console.log('[CharacterEvents] Scheduler stopped');
  }
}
