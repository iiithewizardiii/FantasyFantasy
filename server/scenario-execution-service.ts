import { db } from "./db";
import { characters, npcs, scenarios, factions } from "@shared/schema";
import { eq, inArray } from "drizzle-orm";
import { storage } from "./storage";
import type { Scenario, Character, Npc, BattleConfig } from "@shared/schema";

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

export interface BattleMatch {
  matchId: string;
  side1Combatant: ScenarioCombatant;
  side2Combatant: ScenarioCombatant;
  winner: ScenarioCombatant | null;
  rounds: number;
  log: string[];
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
    
    let side1Characters: Character[] = [];
    let side2Characters: Character[] = [];
    
    if (pvpConfig.selectionMode === 'random') {
      const side1Count = pvpConfig.randomConfig?.side1Count || 1;
      const side2Count = pvpConfig.randomConfig?.side2Count || 1;
      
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
    
    let playerCharacters: Character[] = [];
    let selectedNpcs: Npc[] = [];
    
    const playerMode = pveConfig.playerSelection?.mode || 'random';
    
    if (playerMode === 'random') {
      const count = pveConfig.playerSelection?.randomCount || 1;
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
      const count = pveConfig.npcSelection?.randomCount || 1;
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
      id: npc.id * 1000 + index,
      name: npc.name,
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

  private static async runMatches(
    side1: ScenarioCombatant[],
    side2: ScenarioCombatant[],
    config: BattleConfig
  ): Promise<BattleMatch[]> {
    const matches: BattleMatch[] = [];
    
    for (const combatant1 of side1) {
      for (const combatant2 of side2) {
        const match = await this.runSingleMatch(combatant1, combatant2, config);
        matches.push(match);
      }
    }
    
    return matches;
  }

  private static async runSingleMatch(
    combatant1: ScenarioCombatant,
    combatant2: ScenarioCombatant,
    config: BattleConfig
  ): Promise<BattleMatch> {
    const log: string[] = [];
    let rounds = 0;
    const maxRounds = 50;
    
    const fighter1 = { ...combatant1, currentHp: combatant1.maxHp };
    const fighter2 = { ...combatant2, currentHp: combatant2.maxHp };
    
    log.push(`=== ${fighter1.name} vs ${fighter2.name} ===`);
    log.push(`${fighter1.name} HP: ${fighter1.maxHp} | ${fighter2.name} HP: ${fighter2.maxHp}`);
    
    while (fighter1.currentHp > 0 && fighter2.currentHp > 0 && rounds < maxRounds) {
      rounds++;
      log.push(`\n--- Round ${rounds} ---`);
      
      const f1Init = this.rollInitiative(fighter1, config);
      const f2Init = this.rollInitiative(fighter2, config);
      
      const firstAttacker = f1Init >= f2Init ? fighter1 : fighter2;
      const secondAttacker = f1Init >= f2Init ? fighter2 : fighter1;
      const firstDefender = f1Init >= f2Init ? fighter2 : fighter1;
      const secondDefender = f1Init >= f2Init ? fighter1 : fighter2;
      
      log.push(`Initiative: ${firstAttacker.name} (${f1Init >= f2Init ? f1Init : f2Init}) goes first`);
      
      this.executeAttack(firstAttacker, firstDefender, config, log);
      
      if (firstDefender.currentHp > 0) {
        this.executeAttack(secondAttacker, secondDefender, config, log);
      }
      
      log.push(`End of Round ${rounds}: ${fighter1.name} ${fighter1.currentHp}/${fighter1.maxHp} HP | ${fighter2.name} ${fighter2.currentHp}/${fighter2.maxHp} HP`);
    }
    
    let winner: ScenarioCombatant | null = null;
    if (fighter1.currentHp > 0 && fighter2.currentHp <= 0) {
      winner = combatant1;
      log.push(`\n*** ${combatant1.name} WINS! ***`);
    } else if (fighter2.currentHp > 0 && fighter1.currentHp <= 0) {
      winner = combatant2;
      log.push(`\n*** ${combatant2.name} WINS! ***`);
    } else {
      log.push(`\n*** DRAW (max rounds reached) ***`);
    }
    
    return {
      matchId: `match-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      side1Combatant: combatant1,
      side2Combatant: combatant2,
      winner,
      rounds,
      log,
    };
  }

  private static rollInitiative(combatant: ScenarioCombatant, config: BattleConfig): number {
    const roll = Math.floor(Math.random() * config.initiativeDiceSize) + 1;
    return roll + combatant.stats.speed;
  }

  private static executeAttack(
    attacker: ScenarioCombatant,
    defender: ScenarioCombatant,
    config: BattleConfig,
    log: string[]
  ): void {
    const attackRoll = Math.floor(Math.random() * config.hitDiceSize) + 1 + attacker.stats.accuracy;
    const defenseRoll = Math.floor(Math.random() * config.hitDiceSize) + 1 + defender.stats.awareness;
    
    const hit = attackRoll >= defenseRoll;
    log.push(`${attacker.name} attacks: Roll ${attackRoll} vs Defense ${defenseRoll} = ${hit ? 'HIT' : 'MISS'}`);
    
    if (hit) {
      const baseDamage = Math.floor(Math.random() * config.basicAttackDiceSize) + 1;
      const strMod = Math.floor(attacker.stats.strength * Number(config.basicAttackStrengthMultiplier));
      const totalDamage = Math.max(1, baseDamage + strMod);
      
      defender.currentHp = Math.max(0, defender.currentHp - totalDamage);
      log.push(`  Damage: d${config.basicAttackDiceSize}(${baseDamage}) + STR×${config.basicAttackStrengthMultiplier}(${strMod}) = ${totalDamage}`);
      log.push(`  ${defender.name} takes ${totalDamage} damage (${defender.currentHp}/${defender.maxHp} HP remaining)`);
    }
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
