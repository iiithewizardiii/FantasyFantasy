import { db } from "./db";
import { characters, npcs, scenarios, factions, scoringEntries, events } from "@shared/schema";
import { eq, inArray } from "drizzle-orm";
import { storage } from "./storage";
import type { Scenario, Character, Npc, BattleConfig, ScenarioBattleConfig, ScoringEntry, ScenarioExecution, Event } from "@shared/schema";
import { RPGBattleService, TeamBattleRunner, type BattleParticipant, type RPGBattleState, type TeamBattleParticipant, type TeamBattleResult, type TeamBattleRoundLog, type TeamBattleAction, type ParticipantBattleStats } from "./rpg-battle-service";

export interface ScenarioCombatant {
  id: number;
  name: string;
  portrait: string | null;
  type: 'character' | 'npc';
  side: 0 | 1 | 2; // 0 for FFA, 1 or 2 for team battles
  currentHp: number;
  maxHp: number;
  stats: {
    strength: number;
    intelligence: number;
    awareness: number;
    speed: number;
    charisma: number;
    accuracy: number;
    xFactor: number;
    constitution: number;
  };
  abilities: number[];
}

export interface CombatantScore {
  combatantId: number;
  combatantName: string;
  side: 0 | 1 | 2; // 0 for FFA, 1 or 2 for team battles
  stats?: ParticipantBattleStats | { damageDealt: number; kills: number };
  kills?: number;
  deaths?: number;
  damageDealt?: number;
  healingDone?: number;
  totalPoints: number;
  breakdown: ScoreBreakdown[] | { actionType: string; amount: number; points: number }[];
}

export interface ScoreBreakdown {
  scoringEntryId: number;
  scoringEntryName: string;
  amount: number;
  pointsPerUnit: number;
  totalPoints: number;
}

export interface RoundScore {
  round: number;
  side1DamageDealt: number;
  side2DamageDealt: number;
  side1PointsEarned: number;
  side2PointsEarned: number;
}

export interface MatchScoring {
  side1Score: CombatantScore;
  side2Score: CombatantScore;
  roundScores: RoundScore[];
}

export interface BattleMatch {
  matchId: string;
  side1Combatant: ScenarioCombatant;
  side2Combatant: ScenarioCombatant;
  winner: ScenarioCombatant | null;
  rounds: number;
  log: string[];
  scoring: MatchScoring;
}

export interface ScenarioScoreSummary {
  side1TotalPoints: number;
  side2TotalPoints: number;
  combatantScores: CombatantScore[];
  scoringEntriesUsed: ScoringEntry[];
}

export interface ScenarioExecutionResult {
  scenarioId: number;
  scenarioName: string;
  scenarioType: string;
  side1: ScenarioCombatant[];
  side2: ScenarioCombatant[];
  matches: BattleMatch[]; // Legacy - will be empty for team battles
  side1Wins: number; // For team battles: side1 kills
  side2Wins: number; // For team battles: side2 kills
  overallWinner: 'side1' | 'side2' | 'tie';
  executionTime: number;
  summary: string[];
  scoringSummary: ScenarioScoreSummary;
  // New team battle fields
  teamBattleResult?: TeamBattleResult;
  ffaResult?: FfaBattleResult;
  totalRounds?: number;
  side1Survivors?: number;
  side2Survivors?: number;
}

// Free-For-All Battle Types
export interface FfaParticipant {
  id: string;
  characterId: number;
  name: string;
  portrait: string | null;
  currentHp: number;
  maxHp: number;
  stats: {
    strength: number;
    intelligence: number;
    awareness: number;
    speed: number;
    charisma: number;
    accuracy: number;
    xFactor: number;
    constitution: number;
  };
  abilities: number[];
  isAlive: boolean;
  kills: number;
  damageDealt: number;
  placement: number;
  eliminatedRound: number | null;
}

export interface FfaAction {
  attackerId: string;
  attackerName: string;
  targetId: string;
  targetName: string;
  damage: number;
  targetHpAfter: number;
  killed: boolean;
}

export interface FfaRoundLog {
  roundNumber: number;
  actions: FfaAction[];
  deaths: string[];
  remainingAlive: number;
}

export interface FfaBattleResult {
  totalRounds: number;
  participants: FfaParticipant[];
  roundLogs: FfaRoundLog[];
  placements: { participantId: string; placement: number; name: string }[];
  survivors: FfaParticipant[];
  winner: FfaParticipant | null;
}

interface PvpConfig {
  selectionMode: 'random' | 'all' | 'specific';
  battleType?: 'team' | 'freeForAll';
  randomConfig?: {
    side1Count: number;
    side2Count: number;
    ffaCount?: number;
  };
  specificConfig?: {
    mode: 'faction' | 'characters';
    side1: { factionIds?: number[]; characterIds?: number[] };
    side2: { factionIds?: number[]; characterIds?: number[] };
    ffaCharacterIds?: number[];
    ffaFactionIds?: number[];
  };
}

interface PveConfig {
  playerSelection: {
    mode: 'random' | 'all' | 'specific';
    randomCount?: number;
    specificConfig?: {
      type: 'faction' | 'characters';
      factionIds?: number[];
      characterIds?: number[];
    };
  };
  npcSelection: {
    mode: 'random' | 'specific';
    randomCount?: number;
    specificConfig?: Array<{ npcId: number; count: number }>;
  };
}

export interface ExecutionOptions {
  executionType: 'test' | 'event';
  eventId?: number;
  executedById?: number;
}

export interface ExecutionResultWithRecord {
  execution: ScenarioExecution;
  result: ScenarioExecutionResult;
}

// Stepped execution interfaces
export interface SteppedExecutionState {
  executionId: string;
  scenarioId: number;
  scenario: Scenario;
  runner: TeamBattleRunner;
  side1Combatants: ScenarioCombatant[];
  side2Combatants: ScenarioCombatant[];
  scoringEntries: ScoringEntry[];
  createdAt: number;
  userId?: number;
}

export interface SteppedExecutionResult {
  executionId: string;
  scenarioId: number;
  scenarioName: string;
  scenarioType: string;
  currentRound: number;
  isComplete: boolean;
  side1: ScenarioCombatant[];
  side2: ScenarioCombatant[];
  teamBattleResult: TeamBattleResult & { isComplete: boolean };
  scoringSummary?: ScenarioScoreSummary;
}

// In-memory cache for stepped executions (with 30 minute timeout)
const steppedExecutionCache = new Map<string, SteppedExecutionState>();
const STEPPED_EXECUTION_TIMEOUT = 30 * 60 * 1000; // 30 minutes

// Cleanup expired stepped executions periodically
setInterval(() => {
  const now = Date.now();
  for (const [id, state] of steppedExecutionCache.entries()) {
    if (now - state.createdAt > STEPPED_EXECUTION_TIMEOUT) {
      steppedExecutionCache.delete(id);
      console.log(`[SteppedExecution] Cleaned up expired execution ${id}`);
    }
  }
}, 5 * 60 * 1000); // Check every 5 minutes

export class ScenarioExecutionService {
  
  /**
   * Execute a scenario and record it in the database
   * @param scenarioId - The scenario to execute
   * @param options - Execution options including type (test/event), eventId, and who triggered it
   * @returns The execution record and full results
   */
  static async executeAndRecord(
    scenarioId: number,
    options: ExecutionOptions
  ): Promise<ExecutionResultWithRecord> {
    // Execute the scenario
    const result = await this.executeScenario(scenarioId);
    
    // Extract summary data for lightweight queries
    const summaryWinner = result.overallWinner === 'side1' ? 'Side 1' : 
                          result.overallWinner === 'side2' ? 'Side 2' : 'Tie';
    const summaryTotalRounds = result.totalRounds || result.matches?.length || 0;
    const summaryMatchCount = result.matches?.length || 
                              Math.min(result.side1?.length || 0, result.side2?.length || 0);
    const summarySide1Points = result.scoringSummary?.side1TotalPoints || 0;
    const summarySide2Points = result.scoringSummary?.side2TotalPoints || 0;
    
    // Create execution record
    const execution = await storage.createScenarioExecution({
      scenarioId,
      eventId: options.eventId ?? null,
      executionType: options.executionType,
      results: result as any,
      executedById: options.executedById ?? null,
      summaryWinner,
      summaryTotalRounds,
      summaryMatchCount,
      summarySide1Points,
      summarySide2Points,
    });
    
    // Handle season scoring for event executions
    if (options.executionType === 'event' && options.eventId) {
      await this.processSeasonScoring(execution.id, options.eventId, result);
    }
    
    return { execution, result };
  }

  // ============================================
  // STEPPED EXECUTION METHODS (Round-by-Round)
  // ============================================

  /**
   * Start a stepped execution (round-by-round mode)
   * Initializes the battle but doesn't run any rounds yet
   */
  static async startSteppedExecution(
    scenarioId: number,
    userId?: number
  ): Promise<SteppedExecutionResult> {
    const scenario = await storage.getScenario(scenarioId);
    if (!scenario) {
      throw new Error(`Scenario ${scenarioId} not found`);
    }

    // Only PVP and PVE scenarios support stepped execution
    if (scenario.type !== 'pvp' && scenario.type !== 'pve') {
      throw new Error(`Stepped execution only supported for PVP and PVE scenarios`);
    }

    // Get scenario battle config (for team battles)
    const battleConfig = await storage.getScenarioBattleConfig();
    if (!battleConfig) {
      throw new Error('Scenario battle config not found');
    }

    // Get scoring entries (include null/undefined context as battle context for backwards compatibility)
    const allScoringEntries = await storage.getScoringEntries();
    const battleScoringEntries = allScoringEntries.filter(e => e.context === 'battle' || e.context === null || e.context === undefined);

    // Build combatants based on scenario type
    const { side1Combatants, side2Combatants } = await this.buildScenarioCombatants(scenario);

    // Convert to TeamBattleParticipants
    const side1Participants = side1Combatants.map((c, i) =>
      TeamBattleRunner.createParticipant(
        { ...c, ...c.stats },
        c.type,
        1,
        i
      )
    );
    const side2Participants = side2Combatants.map((c, i) =>
      TeamBattleRunner.createParticipant(
        { ...c, ...c.stats },
        c.type,
        2,
        i
      )
    );

    // Create the battle runner with scoring entries for per-round scoring
    const runner = new TeamBattleRunner(side1Participants, side2Participants, battleConfig, 50, battleScoringEntries);
    
    // Generate execution ID
    const executionId = `stepped-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Store in cache
    const state: SteppedExecutionState = {
      executionId,
      scenarioId,
      scenario,
      runner,
      side1Combatants,
      side2Combatants,
      scoringEntries: battleScoringEntries,
      createdAt: Date.now(),
      userId,
    };
    steppedExecutionCache.set(executionId, state);

    console.log(`[SteppedExecution] Started execution ${executionId} for scenario ${scenario.name}`);

    // Return initial state (round 0, no combat yet)
    return {
      executionId,
      scenarioId,
      scenarioName: scenario.name,
      scenarioType: scenario.type,
      currentRound: 0,
      isComplete: false,
      side1: side1Combatants,
      side2: side2Combatants,
      teamBattleResult: runner.getPartialResult(),
    };
  }

  /**
   * Advance a stepped execution by one round
   */
  static async advanceSteppedExecution(
    executionId: string,
    userId?: number
  ): Promise<SteppedExecutionResult> {
    const state = steppedExecutionCache.get(executionId);
    if (!state) {
      throw new Error(`Stepped execution ${executionId} not found or expired`);
    }

    // Optional: verify user ownership
    if (userId && state.userId && state.userId !== userId) {
      throw new Error(`Not authorized to advance this execution`);
    }

    // Advance one round
    const battleResult = await state.runner.advanceRound();

    // Build scoring summary if complete
    let scoringSummary: ScenarioScoreSummary | undefined;
    if (battleResult.isComplete) {
      scoringSummary = this.buildTeamBattleScoringSummary(
        battleResult,
        state.scoringEntries
      );

      // Clean up cache when complete
      steppedExecutionCache.delete(executionId);
      console.log(`[SteppedExecution] Completed and cleaned up execution ${executionId}`);
    }

    // Update side combatants with current HP from battle result
    const updatedSide1 = state.side1Combatants.map(c => {
      const participant = battleResult.side1Participants.find(
        p => p.sourceId === c.id && p.sourceType === c.type
      );
      if (participant) {
        return { ...c, currentHp: participant.currentHp };
      }
      return c;
    });

    const updatedSide2 = state.side2Combatants.map(c => {
      const participant = battleResult.side2Participants.find(
        p => p.sourceId === c.id && p.sourceType === c.type
      );
      if (participant) {
        return { ...c, currentHp: participant.currentHp };
      }
      return c;
    });

    return {
      executionId,
      scenarioId: state.scenarioId,
      scenarioName: state.scenario.name,
      scenarioType: state.scenario.type,
      currentRound: battleResult.totalRounds,
      isComplete: battleResult.isComplete,
      side1: updatedSide1,
      side2: updatedSide2,
      teamBattleResult: battleResult,
      scoringSummary,
    };
  }

  /**
   * Cancel a stepped execution
   */
  static cancelSteppedExecution(executionId: string, userId?: number): boolean {
    const state = steppedExecutionCache.get(executionId);
    if (!state) {
      return false;
    }
    
    // Verify user ownership
    if (userId && state.userId && state.userId !== userId) {
      throw new Error(`Not authorized to cancel this execution`);
    }
    
    steppedExecutionCache.delete(executionId);
    console.log(`[SteppedExecution] Cancelled execution ${executionId}`);
    return true;
  }

  /**
   * Build combatants for a scenario (shared between auto and stepped execution)
   */
  private static async buildScenarioCombatants(scenario: Scenario): Promise<{
    side1Combatants: ScenarioCombatant[];
    side2Combatants: ScenarioCombatant[];
  }> {
    if (scenario.type === 'pvp') {
      return this.buildPvpCombatants(scenario);
    } else if (scenario.type === 'pve') {
      return this.buildPveCombatants(scenario);
    }
    throw new Error(`Unsupported scenario type for team battle: ${scenario.type}`);
  }

  /**
   * Build combatants for a PVP scenario
   */
  private static async buildPvpCombatants(scenario: Scenario): Promise<{
    side1Combatants: ScenarioCombatant[];
    side2Combatants: ScenarioCombatant[];
  }> {
    const pvpConfig = scenario.config as PvpConfig;
    const allCharacters = await db.query.characters.findMany();
    
    if (allCharacters.length < 2) {
      throw new Error("Not enough characters available for PVP scenario (minimum 2 required)");
    }
    
    let side1Characters: Character[] = [];
    let side2Characters: Character[] = [];
    
    if (pvpConfig.selectionMode === 'random') {
      const side1Count = Math.min(pvpConfig.randomConfig?.side1Count ?? 1, allCharacters.length);
      const side2Count = Math.min(pvpConfig.randomConfig?.side2Count ?? 1, allCharacters.length - side1Count);
      
      if (side1Count + side2Count > allCharacters.length) {
        throw new Error(`Not enough characters for requested counts: ${side1Count} + ${side2Count} > ${allCharacters.length}`);
      }
      
      const shuffled = [...allCharacters].sort(() => Math.random() - 0.5);
      side1Characters = shuffled.slice(0, side1Count);
      side2Characters = shuffled.slice(side1Count, side1Count + side2Count);
      
    } else if (pvpConfig.selectionMode === 'all') {
      const midpoint = Math.ceil(allCharacters.length / 2);
      side1Characters = allCharacters.slice(0, midpoint);
      side2Characters = allCharacters.slice(midpoint);
      
    } else if (pvpConfig.selectionMode === 'specific') {
      const specificConfig = pvpConfig.specificConfig;
      
      if (specificConfig?.mode === 'faction') {
        if (specificConfig.side1.factionIds?.length) {
          const factionList = await db.query.factions.findMany({
            where: inArray(factions.id, specificConfig.side1.factionIds),
          });
          const factionNames = factionList.map(f => f.name);
          side1Characters = allCharacters.filter(c => factionNames.includes(c.faction));
        }
        if (specificConfig.side2.factionIds?.length) {
          const factionList = await db.query.factions.findMany({
            where: inArray(factions.id, specificConfig.side2.factionIds),
          });
          const factionNames = factionList.map(f => f.name);
          side2Characters = allCharacters.filter(c => factionNames.includes(c.faction));
        }
      } else if (specificConfig?.mode === 'characters') {
        if (specificConfig.side1.characterIds?.length) {
          side1Characters = allCharacters.filter(c => 
            specificConfig.side1.characterIds!.includes(c.id)
          );
        }
        if (specificConfig.side2.characterIds?.length) {
          side2Characters = allCharacters.filter(c => 
            specificConfig.side2.characterIds!.includes(c.id)
          );
        }
      }
    }

    if (side1Characters.length === 0 || side2Characters.length === 0) {
      throw new Error("Both sides must have at least one combatant");
    }

    return {
      side1Combatants: side1Characters.map(c => this.characterToCombatant(c, 1)),
      side2Combatants: side2Characters.map(c => this.characterToCombatant(c, 2)),
    };
  }

  /**
   * Build combatants for a PVE scenario
   */
  private static async buildPveCombatants(scenario: Scenario): Promise<{
    side1Combatants: ScenarioCombatant[];
    side2Combatants: ScenarioCombatant[];
  }> {
    const pveConfig = scenario.config as PveConfig;
    const allCharacters = await db.query.characters.findMany();
    const allNpcs = await db.query.npcs.findMany();
    
    if (allCharacters.length === 0) {
      throw new Error("No characters available for PVE scenario");
    }
    
    if (allNpcs.length === 0) {
      throw new Error("No NPCs available for PVE scenario");
    }
    
    let playerCharacters: Character[] = [];
    let selectedNpcs: Npc[] = [];
    
    const playerMode = pveConfig.playerSelection?.mode || 'random';
    
    if (playerMode === 'random') {
      const count = Math.min(pveConfig.playerSelection?.randomCount || 1, allCharacters.length);
      const shuffled = [...allCharacters].sort(() => Math.random() - 0.5);
      playerCharacters = shuffled.slice(0, count);
    } else if (playerMode === 'all') {
      playerCharacters = allCharacters;
    } else if (playerMode === 'specific') {
      const specificConfig = pveConfig.playerSelection?.specificConfig;
      if (specificConfig?.type === 'faction' && specificConfig.factionIds?.length) {
        const factionList = await db.query.factions.findMany({
          where: inArray(factions.id, specificConfig.factionIds),
        });
        const factionNames = factionList.map(f => f.name);
        playerCharacters = allCharacters.filter(c => factionNames.includes(c.faction));
      } else if (specificConfig?.type === 'characters' && specificConfig.characterIds?.length) {
        playerCharacters = allCharacters.filter(c => 
          specificConfig.characterIds!.includes(c.id)
        );
      }
    }

    const npcMode = pveConfig.npcSelection?.mode || 'random';
    
    if (npcMode === 'random') {
      const count = Math.min(pveConfig.npcSelection?.randomCount || 1, allNpcs.length);
      const shuffled = [...allNpcs].sort(() => Math.random() - 0.5);
      selectedNpcs = shuffled.slice(0, count);
    } else if (npcMode === 'specific' && pveConfig.npcSelection?.specificConfig) {
      for (const npcSpec of pveConfig.npcSelection.specificConfig) {
        const npc = allNpcs.find(n => n.id === npcSpec.npcId);
        if (npc) {
          for (let i = 0; i < npcSpec.count; i++) {
            selectedNpcs.push(npc);
          }
        }
      }
    }

    if (playerCharacters.length === 0) {
      throw new Error("No player characters selected for PVE scenario");
    }
    
    if (selectedNpcs.length === 0) {
      throw new Error("No NPCs selected for PVE scenario");
    }

    return {
      side1Combatants: playerCharacters.map(c => this.characterToCombatant(c, 1)),
      side2Combatants: selectedNpcs.map((n, i) => this.npcToCombatant(n, 2, i)),
    };
  }
  
  /**
   * Process season scoring for a scenario execution
   * Fantasy Sports Model: Points are awarded to ALL players who have the character
   * on their active roster (any position except 'bench')
   * 
   * Only creates score events if:
   * 1. The event has scenarioIsScored = true
   * 2. There is an active season
   * 3. The combatant is a character (not an NPC)
   */
  private static async processSeasonScoring(
    executionId: number,
    eventId: number,
    result: ScenarioExecutionResult
  ): Promise<void> {
    try {
      // Get the event to check if scoring is enabled
      const event = await storage.getEvent(eventId);
      if (!event || !event.scenarioIsScored) {
        console.log(`[SeasonScoring] Skipping - event ${eventId} is not scored`);
        return;
      }
      
      // Check for active season
      const activeSeason = await storage.getActiveSeason();
      if (!activeSeason) {
        console.log(`[SeasonScoring] Skipping - no active season`);
        return;
      }
      
      console.log(`[SeasonScoring] Processing scores for execution ${executionId} in season "${activeSeason.name}"`);
      
      // Get all characters and factions for lookups
      const allCharacters = await db.query.characters.findMany();
      const allFactions = await db.query.factions.findMany();
      
      // Create a set of character IDs for quick lookup
      const characterIds = new Set(allCharacters.map(c => c.id));
      
      // Filter combatant scores to only include characters (not NPCs)
      const characterScores = result.scoringSummary.combatantScores.filter(
        score => characterIds.has(score.combatantId)
      );
      
      // Track players who already received points for a character in this execution
      // to avoid duplicates if a player has the same character in multiple active slots
      const playerCharacterScored = new Set<string>();
      
      for (const combatantScore of characterScores) {
        const character = allCharacters.find(c => c.id === combatantScore.combatantId);
        if (!character) {
          console.log(`[SeasonScoring] Character ${combatantScore.combatantId} not found, skipping`);
          continue;
        }
        
        const points = combatantScore.totalPoints;
        if (points <= 0) {
          console.log(`[SeasonScoring] Character ${character.name} has 0 points, skipping`);
          continue;
        }
        
        // Find faction ID from faction name
        const faction = character.faction ? allFactions.find(f => f.name === character.faction) : null;
        
        // Always update character score ledger (character earns points regardless of roster)
        await storage.updateSeasonCharacterScore(activeSeason.id, character.id, points);
        console.log(`[SeasonScoring] Character ${character.name} earned ${points} points`);
        
        // Always update faction score ledger if applicable (faction earns points regardless of roster)
        if (faction) {
          await storage.updateSeasonFactionScore(activeSeason.id, faction.id, points);
          console.log(`[SeasonScoring] Faction ${faction.name} earned ${points} points from ${character.name}`);
        }
        
        // Get all players who have this character on their ACTIVE roster (not bench)
        const rosterEntries = await storage.getActiveRosterEntriesForCharacter(character.id);
        
        // Always create a character-level score event for the log (regardless of roster)
        // This ensures the character's battle log shows all battles, not just rostered ones
        const characterEventKey = `char-${character.id}`;
        if (!playerCharacterScored.has(characterEventKey)) {
          playerCharacterScored.add(characterEventKey);
          
          await storage.createSeasonScoreEvent({
            seasonId: activeSeason.id,
            playerId: null, // No player - just character battle log entry
            characterId: character.id,
            factionId: faction?.id ?? null,
            points,
            scenarioExecutionId: executionId,
            metadata: {
              breakdown: combatantScore.breakdown,
              stats: combatantScore.stats,
              isCharacterLogEntry: true, // Mark as character-only entry
            },
          });
          console.log(`[SeasonScoring] Created battle log entry for character ${character.name}`);
        }
        
        if (rosterEntries.length === 0) {
          console.log(`[SeasonScoring] Character ${character.name} is not on any active roster, no player points awarded`);
          continue;
        }
        
        // Award points to each player with this character on their active roster
        for (const entry of rosterEntries) {
          const playerCharacterKey = `${entry.userId}-${character.id}`;
          
          // Skip if this player already received points for this character in this execution
          if (playerCharacterScored.has(playerCharacterKey)) {
            console.log(`[SeasonScoring] Player ${entry.userId} already scored for ${character.name}, skipping duplicate`);
            continue;
          }
          playerCharacterScored.add(playerCharacterKey);
          
          // Create score event with scoring breakdown for the player
          await storage.createSeasonScoreEvent({
            seasonId: activeSeason.id,
            playerId: entry.userId,
            characterId: character.id,
            factionId: faction?.id ?? null,
            points,
            scenarioExecutionId: executionId,
            metadata: {
              breakdown: combatantScore.breakdown,
              stats: combatantScore.stats,
            },
          });
          
          // Update player score ledger
          await storage.updateSeasonPlayerScore(activeSeason.id, entry.userId, points);
          
          console.log(`[SeasonScoring] Player ${entry.userId} earned ${points} points for ${character.name} (position: ${entry.positionSlug})`);
        }
      }
      
      console.log(`[SeasonScoring] Completed processing for execution ${executionId}`);
    } catch (error) {
      console.error(`[SeasonScoring] Error processing season scoring:`, error);
      // Don't throw - scoring errors shouldn't break scenario execution
    }
  }
  
  /**
   * Execute a scenario without recording (for backwards compatibility)
   * @deprecated Use executeAndRecord instead for proper tracking
   */
  static async executeScenario(scenarioId: number): Promise<ScenarioExecutionResult> {
    const startTime = Date.now();
    
    const scenario = await db.query.scenarios.findFirst({
      where: eq(scenarios.id, scenarioId),
    });

    if (!scenario) {
      throw new Error(`Scenario with ID ${scenarioId} not found`);
    }

    const config = await storage.getScenarioBattleConfig();
    
    const allScoringEntries = await db.query.scoringEntries.findMany();
    
    let result: ScenarioExecutionResult;
    
    switch (scenario.type) {
      case 'pvp':
        result = await this.executePvpScenario(scenario, config, allScoringEntries);
        break;
      case 'pve':
        result = await this.executePveScenario(scenario, config, allScoringEntries);
        break;
      case 'trait':
        throw new Error("Trait scenarios are not yet implemented");
      default:
        throw new Error(`Unknown scenario type: ${scenario.type}`);
    }
    
    result.executionTime = Date.now() - startTime;
    return result;
  }

  private static async executePvpScenario(
    scenario: Scenario,
    config: BattleConfig,
    allScoringEntries: ScoringEntry[]
  ): Promise<ScenarioExecutionResult> {
    const pvpConfig = scenario.config as PvpConfig;
    const battleType = pvpConfig.battleType || 'team';
    
    const allCharacters = await db.query.characters.findMany();
    
    if (allCharacters.length < 2) {
      throw new Error("Not enough characters available for PVP scenario (minimum 2 required)");
    }
    
    // Handle Free-For-All battles
    if (battleType === 'freeForAll') {
      return await this.executeFreeForAllBattle(scenario, pvpConfig, config, allScoringEntries, allCharacters);
    }
    
    // Standard team-based PVP
    let side1Characters: Character[] = [];
    let side2Characters: Character[] = [];
    
    if (pvpConfig.selectionMode === 'random') {
      const side1Count = Math.min(pvpConfig.randomConfig?.side1Count ?? 1, allCharacters.length);
      const side2Count = Math.min(pvpConfig.randomConfig?.side2Count ?? 1, allCharacters.length - side1Count);
      
      if (side1Count + side2Count > allCharacters.length) {
        throw new Error(`Not enough characters for requested counts: ${side1Count} + ${side2Count} > ${allCharacters.length}`);
      }
      
      const shuffled = [...allCharacters].sort(() => Math.random() - 0.5);
      side1Characters = shuffled.slice(0, side1Count);
      side2Characters = shuffled.slice(side1Count, side1Count + side2Count);
      
    } else if (pvpConfig.selectionMode === 'all') {
      const midpoint = Math.ceil(allCharacters.length / 2);
      side1Characters = allCharacters.slice(0, midpoint);
      side2Characters = allCharacters.slice(midpoint);
      
    } else if (pvpConfig.selectionMode === 'specific') {
      const specificConfig = pvpConfig.specificConfig;
      
      if (specificConfig?.mode === 'faction') {
        if (specificConfig.side1.factionIds?.length) {
          const factionList = await db.query.factions.findMany({
            where: inArray(factions.id, specificConfig.side1.factionIds),
          });
          const factionNames = factionList.map(f => f.name);
          side1Characters = allCharacters.filter(c => factionNames.includes(c.faction));
        }
        if (specificConfig.side2.factionIds?.length) {
          const factionList = await db.query.factions.findMany({
            where: inArray(factions.id, specificConfig.side2.factionIds),
          });
          const factionNames = factionList.map(f => f.name);
          side2Characters = allCharacters.filter(c => factionNames.includes(c.faction));
        }
      } else if (specificConfig?.mode === 'characters') {
        if (specificConfig.side1.characterIds?.length) {
          side1Characters = allCharacters.filter(c => 
            specificConfig.side1.characterIds!.includes(c.id)
          );
        }
        if (specificConfig.side2.characterIds?.length) {
          side2Characters = allCharacters.filter(c => 
            specificConfig.side2.characterIds!.includes(c.id)
          );
        }
      }
    }

    if (side1Characters.length === 0 || side2Characters.length === 0) {
      throw new Error("Both sides must have at least one combatant");
    }

    const side1Combatants = side1Characters.map(c => this.characterToCombatant(c, 1));
    const side2Combatants = side2Characters.map(c => this.characterToCombatant(c, 2));

    // Use new team battle system
    const teamBattleResult = await this.runTeamBattle(
      side1Characters, 
      side2Characters, 
      [], // No NPCs in PVP
      [],
      config
    );
    
    const side1Kills = teamBattleResult.side1Stats.totalKills;
    const side2Kills = teamBattleResult.side2Stats.totalKills;
    
    // Build scoring summary from team battle results
    const scoringSummary = this.buildTeamBattleScoringSummary(teamBattleResult, allScoringEntries);
    
    // Determine winner based on survivors (not kills)
    const side1Survivors = teamBattleResult.side1Stats.survivors;
    const side2Survivors = teamBattleResult.side2Stats.survivors;
    let overallWinner: 'side1' | 'side2' | 'tie';
    if (teamBattleResult.winningSide === 1) {
      overallWinner = 'side1';
    } else if (teamBattleResult.winningSide === 2) {
      overallWinner = 'side2';
    } else {
      overallWinner = 'tie';
    }
    
    return {
      scenarioId: scenario.id,
      scenarioName: scenario.name,
      scenarioType: scenario.type,
      side1: side1Combatants,
      side2: side2Combatants,
      matches: [], // Legacy - empty for team battles
      side1Wins: side1Kills,
      side2Wins: side2Kills,
      overallWinner,
      executionTime: 0,
      summary: this.generateTeamBattleSummary(scenario.name, teamBattleResult),
      scoringSummary,
      teamBattleResult,
      totalRounds: teamBattleResult.totalRounds,
      side1Survivors,
      side2Survivors,
    };
  }

  /**
   * Execute a Free-For-All PVP battle where every character fights independently
   */
  private static async executeFreeForAllBattle(
    scenario: Scenario,
    pvpConfig: PvpConfig,
    config: BattleConfig,
    allScoringEntries: ScoringEntry[],
    allCharacters: Character[]
  ): Promise<ScenarioExecutionResult> {
    let ffaCharacters: Character[] = [];
    
    if (pvpConfig.selectionMode === 'random') {
      const ffaCount = Math.min(pvpConfig.randomConfig?.ffaCount ?? 3, allCharacters.length);
      
      if (ffaCount < 3) {
        throw new Error("Free-For-All requires at least 3 combatants");
      }
      
      const shuffled = [...allCharacters].sort(() => Math.random() - 0.5);
      ffaCharacters = shuffled.slice(0, ffaCount);
      
    } else if (pvpConfig.selectionMode === 'all') {
      ffaCharacters = allCharacters;
      
    } else if (pvpConfig.selectionMode === 'specific') {
      const specificConfig = pvpConfig.specificConfig;
      
      if (specificConfig?.ffaFactionIds?.length) {
        const factionList = await db.query.factions.findMany({
          where: inArray(factions.id, specificConfig.ffaFactionIds),
        });
        const factionNames = factionList.map(f => f.name);
        ffaCharacters = allCharacters.filter(c => factionNames.includes(c.faction));
      } else if (specificConfig?.ffaCharacterIds?.length) {
        ffaCharacters = allCharacters.filter(c => 
          specificConfig.ffaCharacterIds!.includes(c.id)
        );
      }
    }

    if (ffaCharacters.length < 3) {
      throw new Error("Free-For-All requires at least 3 combatants");
    }

    // Run the FFA battle
    const ffaResult = await this.runFreeForAllBattle(ffaCharacters, config);
    
    // Convert all combatants for the result (use side 0 for FFA)
    const allCombatants = ffaCharacters.map(c => this.characterToCombatant(c, 0));
    
    // Build FFA scoring summary
    const scoringSummary = this.buildFfaScoringSummary(ffaResult, allScoringEntries);
    
    return {
      scenarioId: scenario.id,
      scenarioName: scenario.name,
      scenarioType: scenario.type,
      side1: allCombatants, // All combatants in side1 for FFA
      side2: [], // Empty for FFA
      matches: [],
      side1Wins: 0, // Not applicable for FFA
      side2Wins: 0,
      overallWinner: 'tie', // FFA doesn't have team winners
      executionTime: 0,
      summary: this.generateFfaSummary(scenario.name, ffaResult),
      scoringSummary,
      ffaResult, // Include the FFA-specific result
      totalRounds: ffaResult.totalRounds,
      side1Survivors: ffaResult.survivors.length,
      side2Survivors: 0,
    };
  }

  /**
   * Run a Free-For-All battle where each combatant fights independently
   */
  private static async runFreeForAllBattle(
    characters: Character[],
    config: ScenarioBattleConfig
  ): Promise<FfaBattleResult> {
    // Create FFA participants
    const participants: FfaParticipant[] = characters.map((char, index) => ({
      id: `ffa-char-${char.id}`,
      characterId: char.id,
      name: char.name,
      portrait: char.portrait,
      currentHp: this.calculateMaxHp(char, config as BattleConfig),
      maxHp: this.calculateMaxHp(char, config as BattleConfig),
      stats: {
        strength: char.strength,
        intelligence: char.intelligence,
        awareness: char.awareness,
        speed: char.speed,
        charisma: char.charisma,
        accuracy: char.accuracy,
        xFactor: char.xFactor,
        constitution: char.constitution,
      },
      abilities: char.abilities || [],
      isAlive: true,
      kills: 0,
      damageDealt: 0,
      placement: 0, // Will be set when eliminated or at end
      eliminatedRound: null,
    }));
    
    const maxRounds = 50;
    let currentRound = 0;
    const roundLogs: FfaRoundLog[] = [];
    const placements: { participantId: string; placement: number; name: string }[] = [];
    let nextPlacement = participants.length;
    
    while (currentRound < maxRounds) {
      currentRound++;
      const aliveParticipants = participants.filter(p => p.isAlive);
      
      // Check win condition: only one survivor or no survivors
      if (aliveParticipants.length <= 1) {
        if (aliveParticipants.length === 1) {
          aliveParticipants[0].placement = 1;
          placements.push({
            participantId: aliveParticipants[0].id,
            placement: 1,
            name: aliveParticipants[0].name,
          });
        }
        break;
      }
      
      // Sort by speed for initiative
      const turnOrder = [...aliveParticipants].sort((a, b) => {
        const aSpeed = a.stats.speed + Math.floor(Math.random() * 20);
        const bSpeed = b.stats.speed + Math.floor(Math.random() * 20);
        return bSpeed - aSpeed;
      });
      
      const roundActions: FfaAction[] = [];
      const deathsThisRound: string[] = [];
      
      for (const attacker of turnOrder) {
        if (!attacker.isAlive) continue;
        
        // Find random target (any other alive participant)
        const possibleTargets = participants.filter(p => p.isAlive && p.id !== attacker.id);
        if (possibleTargets.length === 0) continue;
        
        const target = possibleTargets[Math.floor(Math.random() * possibleTargets.length)];
        
        // Calculate damage
        const damage = this.calculateFfaDamage(attacker, target, config);
        target.currentHp -= damage;
        attacker.damageDealt += damage;
        
        const action: FfaAction = {
          attackerId: attacker.id,
          attackerName: attacker.name,
          targetId: target.id,
          targetName: target.name,
          damage,
          targetHpAfter: Math.max(0, target.currentHp),
          killed: false,
        };
        
        // Check for kill
        if (target.currentHp <= 0) {
          target.isAlive = false;
          target.eliminatedRound = currentRound;
          target.placement = nextPlacement;
          placements.push({
            participantId: target.id,
            placement: nextPlacement,
            name: target.name,
          });
          nextPlacement--;
          attacker.kills++;
          action.killed = true;
          deathsThisRound.push(target.id);
        }
        
        roundActions.push(action);
      }
      
      roundLogs.push({
        roundNumber: currentRound,
        actions: roundActions,
        deaths: deathsThisRound,
        remainingAlive: participants.filter(p => p.isAlive).length,
      });
    }
    
    // Sort placements by placement number
    placements.sort((a, b) => a.placement - b.placement);
    
    return {
      totalRounds: currentRound,
      participants,
      roundLogs,
      placements,
      survivors: participants.filter(p => p.isAlive),
      winner: participants.find(p => p.placement === 1) || null,
    };
  }
  
  /**
   * Calculate damage for FFA battle
   */
  private static calculateFfaDamage(
    attacker: FfaParticipant,
    defender: FfaParticipant,
    config: ScenarioBattleConfig
  ): number {
    // Simple damage calculation based on strength and some randomness
    const baseDamage = 10;
    const strengthBonus = Math.floor(attacker.stats.strength * (config.strengthDamageMultiplier || 0.5));
    const randomVariance = Math.floor(Math.random() * 10) - 5;
    
    // Defense reduction based on constitution
    const defenseReduction = Math.floor(defender.stats.constitution * 0.3);
    
    const totalDamage = Math.max(1, baseDamage + strengthBonus + randomVariance - defenseReduction);
    return totalDamage;
  }
  
  /**
   * Calculate max HP for a character in FFA
   */
  private static calculateMaxHp(char: Character, config: BattleConfig): number {
    const baseHp = config.baseHp ?? 100;
    const constitutionBonus = Math.floor(char.constitution * (config.constitutionHpMultiplier ?? 5));
    return baseHp + constitutionBonus;
  }
  
  /**
   * Build scoring summary for FFA battles
   */
  private static buildFfaScoringSummary(
    result: FfaBattleResult,
    scoringEntries: ScoringEntry[]
  ): ScenarioScoreSummary {
    const combatantScores: CombatantScore[] = [];
    
    for (const participant of result.participants) {
      // Calculate points based on kills, damage, and placement
      const killPoints = participant.kills * 100;
      const damagePoints = Math.floor(participant.damageDealt / 10);
      const placementBonus = participant.placement === 1 ? 500 : 
                             participant.placement === 2 ? 300 :
                             participant.placement === 3 ? 150 : 0;
      const survivalBonus = participant.isAlive ? 200 : 0;
      
      const totalPoints = killPoints + damagePoints + placementBonus + survivalBonus;
      
      combatantScores.push({
        combatantId: participant.characterId,
        combatantName: participant.name,
        side: 0, // FFA has no sides
        kills: participant.kills,
        deaths: participant.isAlive ? 0 : 1,
        damageDealt: participant.damageDealt,
        healingDone: 0,
        totalPoints,
        breakdown: [
          { actionType: 'kills', amount: participant.kills, points: killPoints },
          { actionType: 'damage', amount: participant.damageDealt, points: damagePoints },
          { actionType: 'placement', amount: participant.placement, points: placementBonus },
          { actionType: 'survival', amount: participant.isAlive ? 1 : 0, points: survivalBonus },
        ],
      });
    }
    
    // Sort by total points descending
    combatantScores.sort((a, b) => b.totalPoints - a.totalPoints);
    
    return {
      side1TotalPoints: combatantScores.reduce((sum, s) => sum + s.totalPoints, 0),
      side2TotalPoints: 0, // Not applicable for FFA
      combatantScores,
      scoringEntriesUsed: scoringEntries,
    };
  }
  
  /**
   * Generate summary text for FFA battle
   */
  private static generateFfaSummary(
    scenarioName: string,
    result: FfaBattleResult
  ): string[] {
    const summary: string[] = [];
    
    summary.push(`=== ${scenarioName} - Free-For-All Battle Results ===`);
    summary.push('');
    summary.push(`Combatants: ${result.participants.map(p => p.name).join(', ')}`);
    summary.push('');
    summary.push(`Total Rounds: ${result.totalRounds}`);
    summary.push('');
    
    // Winner announcement
    if (result.winner) {
      summary.push(`WINNER: ${result.winner.name}`);
      summary.push(`  Kills: ${result.winner.kills}`);
      summary.push(`  Damage Dealt: ${result.winner.damageDealt}`);
    } else {
      summary.push('RESULT: No winner (mutual elimination or max rounds reached)');
    }
    summary.push('');
    
    // Placements
    summary.push('=== Final Placements ===');
    for (const placement of result.placements) {
      summary.push(`  ${placement.placement}. ${placement.name}`);
    }
    summary.push('');
    
    // Stats for all participants
    summary.push('=== Combatant Stats ===');
    const sortedByKills = [...result.participants].sort((a, b) => b.kills - a.kills);
    for (const p of sortedByKills) {
      summary.push(`  ${p.name}: ${p.kills} kills, ${p.damageDealt} damage${p.isAlive ? ' (SURVIVED)' : ` (eliminated round ${p.eliminatedRound})`}`);
    }
    
    return summary;
  }

  private static async executePveScenario(
    scenario: Scenario,
    config: BattleConfig,
    allScoringEntries: ScoringEntry[]
  ): Promise<ScenarioExecutionResult> {
    const pveConfig = scenario.config as PveConfig;
    
    const allCharacters = await db.query.characters.findMany();
    const allNpcs = await db.query.npcs.findMany();
    
    if (allCharacters.length === 0) {
      throw new Error("No characters available for PVE scenario");
    }
    
    if (allNpcs.length === 0) {
      throw new Error("No NPCs available for PVE scenario");
    }
    
    let playerCharacters: Character[] = [];
    let selectedNpcs: Npc[] = [];
    
    const playerMode = pveConfig.playerSelection?.mode || 'random';
    
    if (playerMode === 'random') {
      const count = Math.min(pveConfig.playerSelection?.randomCount || 1, allCharacters.length);
      const shuffled = [...allCharacters].sort(() => Math.random() - 0.5);
      playerCharacters = shuffled.slice(0, count);
    } else if (playerMode === 'all') {
      playerCharacters = allCharacters;
    } else if (playerMode === 'specific') {
      const specificConfig = pveConfig.playerSelection?.specificConfig;
      if (specificConfig?.type === 'faction' && specificConfig.factionIds?.length) {
        const factionList = await db.query.factions.findMany({
          where: inArray(factions.id, specificConfig.factionIds),
        });
        const factionNames = factionList.map(f => f.name);
        playerCharacters = allCharacters.filter(c => factionNames.includes(c.faction));
      } else if (specificConfig?.type === 'characters' && specificConfig.characterIds?.length) {
        playerCharacters = allCharacters.filter(c => 
          specificConfig.characterIds!.includes(c.id)
        );
      }
    }

    const npcMode = pveConfig.npcSelection?.mode || 'random';
    
    if (npcMode === 'random') {
      const count = Math.min(pveConfig.npcSelection?.randomCount || 1, allNpcs.length);
      const shuffled = [...allNpcs].sort(() => Math.random() - 0.5);
      selectedNpcs = shuffled.slice(0, count);
    } else if (npcMode === 'specific' && pveConfig.npcSelection?.specificConfig) {
      for (const npcSpec of pveConfig.npcSelection.specificConfig) {
        const npc = allNpcs.find(n => n.id === npcSpec.npcId);
        if (npc) {
          for (let i = 0; i < npcSpec.count; i++) {
            selectedNpcs.push(npc);
          }
        }
      }
    }

    if (playerCharacters.length === 0) {
      throw new Error("No player characters selected for PVE scenario");
    }
    
    if (selectedNpcs.length === 0) {
      throw new Error("No NPCs selected for PVE scenario");
    }

    const side1Combatants = playerCharacters.map(c => this.characterToCombatant(c, 1));
    const side2Combatants = selectedNpcs.map((n, i) => this.npcToCombatant(n, 2, i));

    // Use new team battle system
    const teamBattleResult = await this.runTeamBattle(
      playerCharacters,
      [], // No side2 characters in PVE
      [], // No side1 NPCs in PVE
      selectedNpcs,
      config
    );
    
    const side1Kills = teamBattleResult.side1Stats.totalKills;
    const side2Kills = teamBattleResult.side2Stats.totalKills;
    
    // Build scoring summary from team battle results
    const scoringSummary = this.buildTeamBattleScoringSummary(teamBattleResult, allScoringEntries);
    
    // Determine winner based on survivors
    const side1Survivors = teamBattleResult.side1Stats.survivors;
    const side2Survivors = teamBattleResult.side2Stats.survivors;
    let overallWinner: 'side1' | 'side2' | 'tie';
    if (teamBattleResult.winningSide === 1) {
      overallWinner = 'side1';
    } else if (teamBattleResult.winningSide === 2) {
      overallWinner = 'side2';
    } else {
      overallWinner = 'tie';
    }
    
    return {
      scenarioId: scenario.id,
      scenarioName: scenario.name,
      scenarioType: scenario.type,
      side1: side1Combatants,
      side2: side2Combatants,
      matches: [], // Legacy - empty for team battles
      side1Wins: side1Kills,
      side2Wins: side2Kills,
      overallWinner,
      executionTime: 0,
      summary: this.generateTeamBattleSummary(scenario.name, teamBattleResult),
      scoringSummary,
      teamBattleResult,
      totalRounds: teamBattleResult.totalRounds,
      side1Survivors,
      side2Survivors,
    };
  }

  private static characterToCombatant(char: Character, side: 1 | 2): ScenarioCombatant {
    return {
      id: char.id,
      name: char.name,
      portrait: char.portrait || null,
      type: 'character',
      side,
      currentHp: char.maxHp,
      maxHp: char.maxHp,
      stats: {
        strength: char.strength,
        intelligence: char.intelligence,
        awareness: char.awareness,
        speed: char.speed,
        charisma: char.charisma,
        accuracy: char.accuracy,
        xFactor: char.xFactor,
        constitution: char.constitution,
      },
      abilities: Array.isArray(char.abilities)
        ? (char.abilities as any[]).map(id => typeof id === 'string' ? parseInt(id, 10) : id)
        : [],
    };
  }

  private static npcToCombatant(npc: Npc, side: 1 | 2, index: number): ScenarioCombatant {
    return {
      id: npc.id,
      name: index > 0 ? `${npc.name} #${index + 1}` : npc.name,
      portrait: npc.portrait || null,
      type: 'npc',
      side,
      currentHp: npc.maxHp,
      maxHp: npc.maxHp,
      stats: {
        strength: npc.strength,
        intelligence: npc.intelligence,
        awareness: npc.awareness,
        speed: npc.speed,
        charisma: npc.charisma,
        accuracy: npc.accuracy,
        xFactor: npc.xFactor,
        constitution: npc.constitution,
      },
      abilities: Array.isArray(npc.abilities)
        ? (npc.abilities as any[]).map(id => typeof id === 'string' ? parseInt(id, 10) : id)
        : [],
    };
  }

  /**
   * Run a team battle using the new TeamBattleRunner
   * Supports mixed teams of characters and NPCs on each side
   */
  private static async runTeamBattle(
    side1Characters: Character[],
    side2Characters: Character[],
    side1Npcs: Npc[],
    side2Npcs: Npc[],
    config: ScenarioBattleConfig
  ): Promise<TeamBattleResult> {
    // Create team battle participants for side 1
    const side1Participants: TeamBattleParticipant[] = [];
    side1Characters.forEach((char, index) => {
      side1Participants.push(TeamBattleRunner.createParticipant(char, 'character', 1, index));
    });
    side1Npcs.forEach((npc, index) => {
      side1Participants.push(TeamBattleRunner.createParticipant(npc, 'npc', 1, index));
    });

    // Create team battle participants for side 2
    const side2Participants: TeamBattleParticipant[] = [];
    side2Characters.forEach((char, index) => {
      side2Participants.push(TeamBattleRunner.createParticipant(char, 'character', 2, index));
    });
    side2Npcs.forEach((npc, index) => {
      side2Participants.push(TeamBattleRunner.createParticipant(npc, 'npc', 2, index));
    });

    // Get scoring entries for per-round scoring (include null/undefined context for backwards compatibility)
    const allScoringEntries = await storage.getScoringEntries();
    const battleScoringEntries = allScoringEntries.filter(e => e.context === 'battle' || e.context === null || e.context === undefined);
    
    // Create and run the team battle
    const runner = new TeamBattleRunner(side1Participants, side2Participants, config, 50, battleScoringEntries);
    return await runner.execute();
  }

  /**
   * Build scoring summary from team battle results using comprehensive participant stats
   */
  private static buildTeamBattleScoringSummary(
    result: TeamBattleResult,
    scoringEntries: ScoringEntry[]
  ): ScenarioScoreSummary {
    const combatantScores: CombatantScore[] = [];
    let side1TotalPoints = 0;
    let side2TotalPoints = 0;
    
    // Use the comprehensive participant stats from battle result
    for (const stats of result.participantStats) {
      const score = this.calculateCombatantScoreFromStats(stats, scoringEntries);
      combatantScores.push(score);
      
      if (stats.side === 1) {
        side1TotalPoints += score.totalPoints;
      } else {
        side2TotalPoints += score.totalPoints;
      }
    }
    
    // Sort by total points descending
    combatantScores.sort((a, b) => b.totalPoints - a.totalPoints);
    
    return {
      side1TotalPoints,
      side2TotalPoints,
      combatantScores,
      scoringEntriesUsed: scoringEntries,
    };
  }

  /**
   * Generate summary text for team battle
   */
  private static generateTeamBattleSummary(
    scenarioName: string,
    result: TeamBattleResult
  ): string[] {
    const summary: string[] = [];
    
    summary.push(`=== ${scenarioName} - Team Battle Results ===`);
    summary.push('');
    summary.push(`Side 1: ${result.side1Participants.map(p => p.name).join(', ')}`);
    summary.push(`Side 2: ${result.side2Participants.map(p => p.name).join(', ')}`);
    summary.push('');
    summary.push(`Total Rounds: ${result.totalRounds}`);
    summary.push('');
    
    // Battle outcome
    if (result.winningSide === 1) {
      summary.push('WINNER: Side 1');
    } else if (result.winningSide === 2) {
      summary.push('WINNER: Side 2');
    } else {
      summary.push('RESULT: Draw (max rounds reached or mutual elimination)');
    }
    summary.push('');
    
    // Stats
    summary.push('=== Side 1 Stats ===');
    summary.push(`  Total Damage: ${result.side1Stats.totalDamageDealt}`);
    summary.push(`  Total Kills: ${result.side1Stats.totalKills}`);
    summary.push(`  Survivors: ${result.side1Stats.survivors}`);
    summary.push('');
    summary.push('=== Side 2 Stats ===');
    summary.push(`  Total Damage: ${result.side2Stats.totalDamageDealt}`);
    summary.push(`  Total Kills: ${result.side2Stats.totalKills}`);
    summary.push(`  Survivors: ${result.side2Stats.survivors}`);
    summary.push('');
    
    // Casualty report
    const side1Dead = result.side1Participants.filter(p => !p.isAlive);
    const side2Dead = result.side2Participants.filter(p => !p.isAlive);
    
    if (side1Dead.length > 0 || side2Dead.length > 0) {
      summary.push('=== Casualties ===');
      if (side1Dead.length > 0) {
        summary.push(`  Side 1 fallen: ${side1Dead.map(p => p.name).join(', ')}`);
      }
      if (side2Dead.length > 0) {
        summary.push(`  Side 2 fallen: ${side2Dead.map(p => p.name).join(', ')}`);
      }
    }
    
    return summary;
  }

  private static createFreshBattleParticipant(combatant: ScenarioCombatant, id: string): BattleParticipant {
    return {
      id,
      characterId: combatant.id,
      name: combatant.name,
      portrait: combatant.portrait,
      currentHp: combatant.maxHp,
      maxHp: combatant.maxHp,
      stats: {
        strength: combatant.stats.strength,
        intelligence: combatant.stats.intelligence,
        awareness: combatant.stats.awareness,
        speed: combatant.stats.speed,
        charisma: combatant.stats.charisma,
        accuracy: combatant.stats.accuracy,
        xFactor: combatant.stats.xFactor,
        constitution: combatant.stats.constitution,
      },
      abilities: combatant.abilities.slice(),
      activeEffects: [],
    };
  }

  private static async runMatches(
    side1: ScenarioCombatant[],
    side2: ScenarioCombatant[],
    config: BattleConfig,
    scoringEntries: ScoringEntry[]
  ): Promise<BattleMatch[]> {
    const matches: BattleMatch[] = [];
    
    for (const combatant1 of side1) {
      for (const combatant2 of side2) {
        const match = await this.runSingleMatchWithBattleService(combatant1, combatant2, config, scoringEntries);
        matches.push(match);
      }
    }
    
    return matches;
  }

  private static async runSingleMatchWithBattleService(
    combatant1: ScenarioCombatant,
    combatant2: ScenarioCombatant,
    config: BattleConfig,
    scoringEntries: ScoringEntry[]
  ): Promise<BattleMatch> {
    const log: string[] = [];
    const maxRounds = 50;
    
    const player = this.createFreshBattleParticipant(combatant1, 'player');
    const npc = this.createFreshBattleParticipant(combatant2, 'npc');
    
    const battleState: RPGBattleState = {
      battleId: `scenario-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      player,
      npc,
      currentRound: 1,
      isComplete: false,
      actionLog: [],
      debugLog: [],
      config,
    };
    
    // Track comprehensive stats for both combatants
    const side1Stats: ParticipantBattleStats = {
      participantId: `${combatant1.type}-${combatant1.id}`,
      sourceId: combatant1.id,
      sourceType: combatant1.type,
      name: combatant1.name,
      side: 1,
      damageDealt: 0,
      damageReceived: 0,
      kills: 0,
      deaths: 0,
      healingDone: 0,
      healingReceived: 0,
      buffsApplied: 0,
      debuffsApplied: 0,
      hitsLanded: 0,
      attacksMissed: 0,
      attacksDodged: 0,
      survived: true,
      roundsParticipated: 0,
      gearTriggers: 0,
    };
    
    const side2Stats: ParticipantBattleStats = {
      participantId: `${combatant2.type}-${combatant2.id}`,
      sourceId: combatant2.id,
      sourceType: combatant2.type,
      name: combatant2.name,
      side: 2,
      damageDealt: 0,
      damageReceived: 0,
      kills: 0,
      deaths: 0,
      healingDone: 0,
      healingReceived: 0,
      buffsApplied: 0,
      debuffsApplied: 0,
      hitsLanded: 0,
      attacksMissed: 0,
      attacksDodged: 0,
      survived: true,
      roundsParticipated: 0,
      gearTriggers: 0,
    };
    
    const roundScores: RoundScore[] = [];
    
    log.push(`=== ${player.name} vs ${npc.name} ===`);
    log.push(`${player.name} HP: ${player.maxHp} | ${npc.name} HP: ${npc.maxHp}`);
    log.push(`${player.name} Abilities: ${player.abilities.length > 0 ? player.abilities.join(', ') : 'None (basic attack)'}`);
    log.push(`${npc.name} Abilities: ${npc.abilities.length > 0 ? npc.abilities.join(', ') : 'None (basic attack)'}`);
    
    const prevPlayerHp = { value: player.currentHp };
    const prevNpcHp = { value: npc.currentHp };
    
    while (!battleState.isComplete && battleState.currentRound <= maxRounds) {
      const playerAbilityId = this.selectAbility(battleState.player);
      const currentRound = battleState.currentRound;
      
      const roundResult = await RPGBattleService.executeRound(battleState, playerAbilityId);
      
      // Calculate damage from HP changes
      const side1RoundDamage = Math.max(0, prevNpcHp.value - roundResult.npcHp);
      const side2RoundDamage = Math.max(0, prevPlayerHp.value - roundResult.playerHp);
      
      side1Stats.damageDealt += side1RoundDamage;
      side2Stats.damageDealt += side2RoundDamage;
      side1Stats.damageReceived += side2RoundDamage;
      side2Stats.damageReceived += side1RoundDamage;
      side1Stats.roundsParticipated++;
      side2Stats.roundsParticipated++;
      
      // Parse events for comprehensive stat tracking
      // Guard against missing actor/target names by using explicit name matching
      for (const event of roundResult.events) {
        // Determine actor: only count if we have a valid actorName
        if (!event.actorName) continue;
        
        const isPlayerActor = event.actorName === player.name;
        const isNpcActor = event.actorName === npc.name;
        
        // Skip if we can't identify the actor
        if (!isPlayerActor && !isNpcActor) continue;
        
        const actorStats = isPlayerActor ? side1Stats : side2Stats;
        const targetStats = isPlayerActor ? side2Stats : side1Stats;
        
        switch (event.type) {
          case 'damage':
            // Only count hit if target is the opponent
            if (event.targetName) {
              const isTargetOpponent = (isPlayerActor && event.targetName === npc.name) ||
                                       (isNpcActor && event.targetName === player.name);
              if (isTargetOpponent) {
                actorStats.hitsLanded++;
              }
            }
            break;
          case 'heal':
            if (event.value && event.value > 0) {
              actorStats.healingDone += event.value;
              // Self-healing: target is same as actor
              if (event.targetName === event.actorName) {
                actorStats.healingReceived += event.value;
              } else if (event.targetName) {
                // Healing an ally (not applicable in 1v1, but guard anyway)
                const isTargetPlayer = event.targetName === player.name;
                const isTargetNpc = event.targetName === npc.name;
                if (isTargetPlayer) {
                  side1Stats.healingReceived += event.value;
                } else if (isTargetNpc) {
                  side2Stats.healingReceived += event.value;
                }
              }
            }
            break;
          case 'miss':
            // Only count if target is the opponent
            if (event.targetName) {
              const isTargetOpponent = (isPlayerActor && event.targetName === npc.name) ||
                                       (isNpcActor && event.targetName === player.name);
              if (isTargetOpponent) {
                actorStats.attacksMissed++;
                targetStats.attacksDodged++;
              }
            }
            break;
          case 'effect_applied':
            // Buff if applied to self or ally, debuff if applied to enemy
            if (event.targetName) {
              const isSelfTarget = event.targetName === event.actorName;
              if (isSelfTarget) {
                actorStats.buffsApplied++;
              } else {
                // Applied to opponent = debuff
                const isTargetOpponent = (isPlayerActor && event.targetName === npc.name) ||
                                         (isNpcActor && event.targetName === player.name);
                if (isTargetOpponent) {
                  actorStats.debuffsApplied++;
                }
              }
            }
            break;
          case 'gear_trigger':
            actorStats.gearTriggers++;
            break;
          case 'victory':
          case 'defeat':
            // Handled after the loop
            break;
        }
      }
      
      prevPlayerHp.value = roundResult.playerHp;
      prevNpcHp.value = roundResult.npcHp;
      
      const side1RoundPoints = this.calculateDamagePoints(side1RoundDamage, scoringEntries);
      const side2RoundPoints = this.calculateDamagePoints(side2RoundDamage, scoringEntries);
      
      roundScores.push({
        round: currentRound,
        side1DamageDealt: side1RoundDamage,
        side2DamageDealt: side2RoundDamage,
        side1PointsEarned: side1RoundPoints,
        side2PointsEarned: side2RoundPoints,
      });
      
      log.push(`\n--- Round ${currentRound} ---`);
      
      for (const msg of roundResult.debugMessages) {
        log.push(`  ${msg}`);
      }
      
      for (const event of roundResult.events) {
        if (event.message) {
          log.push(`  >> ${event.message}`);
        }
      }
      
      log.push(`End of Round: ${player.name} ${roundResult.playerHp}/${player.maxHp} HP | ${npc.name} ${roundResult.npcHp}/${npc.maxHp} HP`);
      log.push(`  [SCORING] ${combatant1.name}: +${side1RoundDamage} dmg (${side1RoundPoints} pts) | ${combatant2.name}: +${side2RoundDamage} dmg (${side2RoundPoints} pts)`);
      
      if (roundResult.isComplete) {
        battleState.isComplete = true;
        battleState.winnerId = roundResult.winnerId;
      }
    }
    
    // Determine winner and update kill/death/survival stats
    let winner: ScenarioCombatant | null = null;
    if (battleState.winnerId === 'player') {
      winner = combatant1;
      side1Stats.kills = 1;
      side2Stats.deaths = 1;
      side2Stats.survived = false;
      log.push(`\n*** ${combatant1.name} WINS! ***`);
    } else if (battleState.winnerId === 'npc') {
      winner = combatant2;
      side2Stats.kills = 1;
      side1Stats.deaths = 1;
      side1Stats.survived = false;
      log.push(`\n*** ${combatant2.name} WINS! ***`);
    } else if (battleState.player.currentHp <= 0 && battleState.npc.currentHp <= 0) {
      side1Stats.kills = 1;
      side2Stats.kills = 1;
      side1Stats.deaths = 1;
      side2Stats.deaths = 1;
      side1Stats.survived = false;
      side2Stats.survived = false;
      log.push(`\n*** DOUBLE KNOCKOUT! ***`);
    } else {
      log.push(`\n*** DRAW (max rounds reached) ***`);
    }
    
    // Use comprehensive stats for scoring
    const side1Score = this.calculateCombatantScoreFromStats(side1Stats, scoringEntries);
    const side2Score = this.calculateCombatantScoreFromStats(side2Stats, scoringEntries);
    
    log.push(`\n=== MATCH SCORING ===`);
    log.push(`${combatant1.name}: ${side1Stats.damageDealt} damage, ${side1Stats.kills} kills, ${side1Stats.healingDone} healing = ${side1Score.totalPoints} points`);
    log.push(`${combatant2.name}: ${side2Stats.damageDealt} damage, ${side2Stats.kills} kills, ${side2Stats.healingDone} healing = ${side2Score.totalPoints} points`);
    
    return {
      matchId: battleState.battleId,
      side1Combatant: combatant1,
      side2Combatant: combatant2,
      winner,
      rounds: battleState.currentRound - 1,
      log,
      scoring: {
        side1Score,
        side2Score,
        roundScores,
      },
    };
  }
  
  private static calculateDamagePoints(damage: number, scoringEntries: ScoringEntry[]): number {
    const damageEntry = scoringEntries.find(e => e.actionType === 'damage_dealt');
    if (!damageEntry) return 0;
    
    if (damageEntry.pointsPer === 'per_amount') {
      return damage * damageEntry.points;
    }
    return damage > 0 ? damageEntry.points : 0;
  }
  
  /**
   * Calculate combatant score using actionType enum-based matching
   */
  private static calculateCombatantScoreFromStats(
    stats: ParticipantBattleStats,
    scoringEntries: ScoringEntry[]
  ): CombatantScore {
    const breakdown: ScoreBreakdown[] = [];
    let totalPoints = 0;
    
    // Map actionType to stat values
    const statMapping: Record<string, number> = {
      damage_dealt: stats.damageDealt,
      damage_received: stats.damageReceived,
      kills: stats.kills,
      deaths: stats.deaths,
      healing_done: stats.healingDone,
      healing_received: stats.healingReceived,
      buffs_applied: stats.buffsApplied,
      debuffs_applied: stats.debuffsApplied,
      hits_landed: stats.hitsLanded,
      attacks_missed: stats.attacksMissed,
      attacks_dodged: stats.attacksDodged,
      survival: stats.survived ? 1 : 0,
      rounds_participated: stats.roundsParticipated,
      gear_triggers: stats.gearTriggers,
    };
    
    // Calculate points for each scoring entry by actionType
    for (const entry of scoringEntries) {
      const statValue = statMapping[entry.actionType];
      if (statValue === undefined || statValue <= 0) continue;
      
      let points = 0;
      switch (entry.pointsPer) {
        case 'per_amount':
          points = statValue * entry.points;
          break;
        case 'per_completion':
          points = statValue > 0 ? entry.points : 0;
          break;
        case 'per_round':
          points = entry.actionType === 'rounds_participated' 
            ? statValue * entry.points 
            : statValue > 0 ? entry.points : 0;
          break;
        case 'per_scenario':
          points = statValue > 0 ? entry.points : 0;
          break;
        default:
          points = statValue * entry.points;
      }
      
      if (points !== 0) {
        breakdown.push({
          scoringEntryId: entry.id,
          scoringEntryName: entry.name,
          amount: statValue,
          pointsPerUnit: entry.points,
          totalPoints: points,
        });
        totalPoints += points;
      }
    }
    
    return {
      combatantId: stats.sourceId,
      combatantName: stats.name,
      side: stats.side,
      stats,
      totalPoints,
      breakdown,
    };
  }
  
  /**
   * Legacy function for backward compatibility
   */
  private static calculateCombatantScore(
    combatantId: number,
    combatantName: string,
    side: 1 | 2,
    damageDealt: number,
    kills: number,
    scoringEntries: ScoringEntry[]
  ): CombatantScore {
    const breakdown: ScoreBreakdown[] = [];
    let totalPoints = 0;
    
    // Use actionType for matching instead of name
    const damageEntry = scoringEntries.find(e => e.actionType === 'damage_dealt');
    if (damageEntry && damageDealt > 0) {
      const damagePoints = damageEntry.pointsPer === 'per_amount' 
        ? damageDealt * damageEntry.points 
        : damageEntry.points;
      breakdown.push({
        scoringEntryId: damageEntry.id,
        scoringEntryName: damageEntry.name,
        amount: damageDealt,
        pointsPerUnit: damageEntry.points,
        totalPoints: damagePoints,
      });
      totalPoints += damagePoints;
    }
    
    const killsEntry = scoringEntries.find(e => e.actionType === 'kills');
    if (killsEntry && kills > 0) {
      const killPoints = killsEntry.pointsPer === 'per_amount' 
        ? kills * killsEntry.points 
        : killsEntry.points;
      breakdown.push({
        scoringEntryId: killsEntry.id,
        scoringEntryName: killsEntry.name,
        amount: kills,
        pointsPerUnit: killsEntry.points,
        totalPoints: killPoints,
      });
      totalPoints += killPoints;
    }
    
    return {
      combatantId,
      combatantName,
      side,
      stats: { damageDealt, kills },
      totalPoints,
      breakdown,
    };
  }
  
  private static aggregateScoringSummary(
    matches: BattleMatch[],
    scoringEntries: ScoringEntry[]
  ): ScenarioScoreSummary {
    const combatantScoresMap = new Map<string, CombatantScore>();
    let side1TotalPoints = 0;
    let side2TotalPoints = 0;
    
    // Helper to get damageDealt and kills from stats
    const getBasicStats = (stats: ParticipantBattleStats | { damageDealt: number; kills: number }) => {
      if ('damageDealt' in stats && 'kills' in stats && !('participantId' in stats)) {
        return stats;
      }
      const fullStats = stats as ParticipantBattleStats;
      return { damageDealt: fullStats.damageDealt, kills: fullStats.kills };
    };
    
    for (const match of matches) {
      const key1 = `${match.side1Combatant.type}-${match.side1Combatant.id}`;
      const key2 = `${match.side2Combatant.type}-${match.side2Combatant.id}`;
      
      const existing1 = combatantScoresMap.get(key1);
      const score1Stats = getBasicStats(match.scoring.side1Score.stats);
      if (existing1) {
        const existingStats = getBasicStats(existing1.stats);
        existing1.stats = { 
          damageDealt: existingStats.damageDealt + score1Stats.damageDealt, 
          kills: existingStats.kills + score1Stats.kills 
        };
        existing1.totalPoints += match.scoring.side1Score.totalPoints;
        for (const bd of match.scoring.side1Score.breakdown) {
          const existingBd = existing1.breakdown.find(b => b.scoringEntryName === bd.scoringEntryName);
          if (existingBd) {
            existingBd.amount += bd.amount;
            existingBd.totalPoints += bd.totalPoints;
          } else {
            existing1.breakdown.push({ ...bd });
          }
        }
      } else {
        combatantScoresMap.set(key1, { 
          ...match.scoring.side1Score, 
          stats: { ...score1Stats },
          breakdown: [...match.scoring.side1Score.breakdown] 
        });
      }
      
      const existing2 = combatantScoresMap.get(key2);
      const score2Stats = getBasicStats(match.scoring.side2Score.stats);
      if (existing2) {
        const existingStats = getBasicStats(existing2.stats);
        existing2.stats = { 
          damageDealt: existingStats.damageDealt + score2Stats.damageDealt, 
          kills: existingStats.kills + score2Stats.kills 
        };
        existing2.totalPoints += match.scoring.side2Score.totalPoints;
        for (const bd of match.scoring.side2Score.breakdown) {
          const existingBd = existing2.breakdown.find(b => b.scoringEntryName === bd.scoringEntryName);
          if (existingBd) {
            existingBd.amount += bd.amount;
            existingBd.totalPoints += bd.totalPoints;
          } else {
            existing2.breakdown.push({ ...bd });
          }
        }
      } else {
        combatantScoresMap.set(key2, { 
          ...match.scoring.side2Score, 
          stats: { ...score2Stats },
          breakdown: [...match.scoring.side2Score.breakdown] 
        });
      }
      
      side1TotalPoints += match.scoring.side1Score.totalPoints;
      side2TotalPoints += match.scoring.side2Score.totalPoints;
    }
    
    const combatantScores = Array.from(combatantScoresMap.values())
      .sort((a, b) => b.totalPoints - a.totalPoints);
    
    return {
      side1TotalPoints,
      side2TotalPoints,
      combatantScores,
      scoringEntriesUsed: scoringEntries,
    };
  }

  private static selectAbility(participant: BattleParticipant): number | null {
    if (!participant.abilities || participant.abilities.length === 0) {
      return null;
    }
    const randomIndex = Math.floor(Math.random() * participant.abilities.length);
    return participant.abilities[randomIndex];
  }

  private static generateSummary(
    scenarioName: string,
    side1: ScenarioCombatant[],
    side2: ScenarioCombatant[],
    matches: BattleMatch[],
    side1Wins: number,
    side2Wins: number
  ): string[] {
    const summary: string[] = [];
    
    summary.push(`=== SCENARIO: ${scenarioName} ===`);
    summary.push(``);
    summary.push(`SIDE 1 (${side1.length} combatants): ${side1.map(c => c.name).join(', ')}`);
    summary.push(`SIDE 2 (${side2.length} combatants): ${side2.map(c => c.name).join(', ')}`);
    summary.push(``);
    summary.push(`TOTAL MATCHES: ${matches.length}`);
    summary.push(`SIDE 1 WINS: ${side1Wins}`);
    summary.push(`SIDE 2 WINS: ${side2Wins}`);
    summary.push(`DRAWS: ${matches.filter(m => !m.winner).length}`);
    summary.push(``);
    
    const overallWinner = side1Wins > side2Wins ? 'SIDE 1' : side2Wins > side1Wins ? 'SIDE 2' : 'TIE';
    summary.push(`=== OVERALL WINNER: ${overallWinner} ===`);
    
    return summary;
  }
}
