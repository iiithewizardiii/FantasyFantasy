import { db } from "./db";
import { characters, npcs, scenarios, factions, scoringEntries } from "@shared/schema";
import { eq, inArray } from "drizzle-orm";
import { storage } from "./storage";
import type { Scenario, Character, Npc, BattleConfig, ScoringEntry } from "@shared/schema";
import { RPGBattleService, type BattleParticipant, type RPGBattleState } from "./rpg-battle-service";

export interface ScenarioCombatant {
  id: number;
  name: string;
  portrait: string | null;
  type: 'character' | 'npc';
  side: 1 | 2;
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
  side: 1 | 2;
  damageDealt: number;
  kills: number;
  totalPoints: number;
  breakdown: ScoreBreakdown[];
}

export interface ScoreBreakdown {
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
  matches: BattleMatch[];
  side1Wins: number;
  side2Wins: number;
  overallWinner: 'side1' | 'side2' | 'tie';
  executionTime: number;
  summary: string[];
  scoringSummary: ScenarioScoreSummary;
}

interface PvpConfig {
  selectionMode: 'random' | 'all' | 'specific';
  randomConfig?: {
    side1Count: number;
    side2Count: number;
  };
  specificConfig?: {
    mode: 'faction' | 'characters';
    side1: { factionIds?: number[]; characterIds?: number[] };
    side2: { factionIds?: number[]; characterIds?: number[] };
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

export class ScenarioExecutionService {
  
  static async executeScenario(scenarioId: number): Promise<ScenarioExecutionResult> {
    const startTime = Date.now();
    
    const scenario = await db.query.scenarios.findFirst({
      where: eq(scenarios.id, scenarioId),
    });

    if (!scenario) {
      throw new Error(`Scenario with ID ${scenarioId} not found`);
    }

    const config = await storage.getBattleConfig();
    
    let result: ScenarioExecutionResult;
    
    switch (scenario.type) {
      case 'pvp':
        result = await this.executePvpScenario(scenario, config);
        break;
      case 'pve':
        result = await this.executePveScenario(scenario, config);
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
    config: BattleConfig
  ): Promise<ScenarioExecutionResult> {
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

    const side1Combatants = side1Characters.map(c => this.characterToCombatant(c, 1));
    const side2Combatants = side2Characters.map(c => this.characterToCombatant(c, 2));

    const matches = await this.runMatches(side1Combatants, side2Combatants, config);
    
    const side1Wins = matches.filter(m => m.winner?.side === 1).length;
    const side2Wins = matches.filter(m => m.winner?.side === 2).length;
    
    return {
      scenarioId: scenario.id,
      scenarioName: scenario.name,
      scenarioType: scenario.type,
      side1: side1Combatants,
      side2: side2Combatants,
      matches,
      side1Wins,
      side2Wins,
      overallWinner: side1Wins > side2Wins ? 'side1' : side2Wins > side1Wins ? 'side2' : 'tie',
      executionTime: 0,
      summary: this.generateSummary(scenario.name, side1Combatants, side2Combatants, matches, side1Wins, side2Wins),
    };
  }

  private static async executePveScenario(
    scenario: Scenario,
    config: BattleConfig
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

    const matches = await this.runMatches(side1Combatants, side2Combatants, config);
    
    const side1Wins = matches.filter(m => m.winner?.side === 1).length;
    const side2Wins = matches.filter(m => m.winner?.side === 2).length;
    
    return {
      scenarioId: scenario.id,
      scenarioName: scenario.name,
      scenarioType: scenario.type,
      side1: side1Combatants,
      side2: side2Combatants,
      matches,
      side1Wins,
      side2Wins,
      overallWinner: side1Wins > side2Wins ? 'side1' : side2Wins > side1Wins ? 'side2' : 'tie',
      executionTime: 0,
      summary: this.generateSummary(scenario.name, side1Combatants, side2Combatants, matches, side1Wins, side2Wins),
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
    config: BattleConfig
  ): Promise<BattleMatch[]> {
    const matches: BattleMatch[] = [];
    
    for (const combatant1 of side1) {
      for (const combatant2 of side2) {
        const match = await this.runSingleMatchWithBattleService(combatant1, combatant2, config);
        matches.push(match);
      }
    }
    
    return matches;
  }

  private static async runSingleMatchWithBattleService(
    combatant1: ScenarioCombatant,
    combatant2: ScenarioCombatant,
    config: BattleConfig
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
    
    log.push(`=== ${player.name} vs ${npc.name} ===`);
    log.push(`${player.name} HP: ${player.maxHp} | ${npc.name} HP: ${npc.maxHp}`);
    log.push(`${player.name} Abilities: ${player.abilities.length > 0 ? player.abilities.join(', ') : 'None (basic attack)'}`);
    log.push(`${npc.name} Abilities: ${npc.abilities.length > 0 ? npc.abilities.join(', ') : 'None (basic attack)'}`);
    
    while (!battleState.isComplete && battleState.currentRound <= maxRounds) {
      const playerAbilityId = this.selectAbility(battleState.player);
      
      const roundResult = await RPGBattleService.executeRound(battleState, playerAbilityId);
      
      log.push(`\n--- Round ${battleState.currentRound - 1} ---`);
      
      for (const msg of roundResult.debugMessages) {
        log.push(`  ${msg}`);
      }
      
      for (const event of roundResult.events) {
        if (event.message) {
          log.push(`  >> ${event.message}`);
        }
      }
      
      log.push(`End of Round: ${player.name} ${roundResult.playerHp}/${player.maxHp} HP | ${npc.name} ${roundResult.npcHp}/${npc.maxHp} HP`);
      
      if (roundResult.isComplete) {
        battleState.isComplete = true;
        battleState.winnerId = roundResult.winnerId;
      }
    }
    
    let winner: ScenarioCombatant | null = null;
    if (battleState.winnerId === 'player') {
      winner = combatant1;
      log.push(`\n*** ${combatant1.name} WINS! ***`);
    } else if (battleState.winnerId === 'npc') {
      winner = combatant2;
      log.push(`\n*** ${combatant2.name} WINS! ***`);
    } else if (battleState.player.currentHp <= 0 && battleState.npc.currentHp <= 0) {
      log.push(`\n*** DOUBLE KNOCKOUT! ***`);
    } else {
      log.push(`\n*** DRAW (max rounds reached) ***`);
    }
    
    return {
      matchId: battleState.battleId,
      side1Combatant: combatant1,
      side2Combatant: combatant2,
      winner,
      rounds: battleState.currentRound - 1,
      log,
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
