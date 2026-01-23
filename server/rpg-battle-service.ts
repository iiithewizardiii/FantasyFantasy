import { db } from "./db";
import { abilities, abilityEffects, characters, npcs, characterEquippedGear, inventory, type BattleConfig, type ScenarioBattleConfig } from "@shared/schema";
import { eq, inArray } from "drizzle-orm";
import { storage } from "./storage";

// Active Effect Interface (buffs/debuffs with duration)
export interface ActiveEffect {
  abilityName: string;
  effectType: string; // stat name being affected
  value: number; // buff/debuff value
  remainingDuration: number; // rounds remaining
}

// Gear Trigger Effect - extracted from equipped gear for battle processing
export interface GearTriggerEffect {
  gearName: string;
  gearSlot: 'weapon' | 'armor' | 'item';
  triggeredEffect: {
    type: 'stat' | 'damage';
    // For stat effects
    stat?: string;
    value?: number;
    // For damage effects
    minDamage?: number;
    maxDamage?: number;
    rounds?: number;
  };
  target: 'self' | 'enemy';
}

// Battle Participant (player or NPC)
export interface BattleParticipant {
  id: string; // 'player' or 'npc'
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
  abilities: number[]; // ability IDs
  activeEffects: ActiveEffect[];
  gearTriggerEffects?: GearTriggerEffect[]; // Trigger effects from equipped gear
}

// Battle State
export interface RPGBattleState {
  battleId: string;
  player: BattleParticipant;
  npc: BattleParticipant;
  currentRound: number;
  isComplete: boolean;
  winnerId?: string;
  actionLog: string[];
  debugLog: string[];
  config: BattleConfig; // Store battle configuration for use in calculations
}

// Combat Event for round results
export interface CombatEvent {
  type: 'damage' | 'heal' | 'miss' | 'effect_applied' | 'effect_expired' | 'victory' | 'defeat' | 'gear_trigger';
  message: string;
  actorName?: string;
  targetName?: string;
  value?: number;
  gearName?: string; // For gear trigger events
}

// Round Result
export interface RoundResult {
  playerHp: number;
  npcHp: number;
  playerEffects: ActiveEffect[];
  npcEffects: ActiveEffect[];
  events: CombatEvent[];
  debugMessages: string[];
  isComplete: boolean;
  winnerId?: string;
}

// ============================================
// TEAM BATTLE SYSTEM - Multi-combatant battles
// ============================================

// Team Battle Participant - extends BattleParticipant with team info
export interface TeamBattleParticipant {
  id: string; // unique identifier for this combatant
  sourceId: number; // original character/npc ID
  sourceType: 'character' | 'npc';
  side: 1 | 2;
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
  activeEffects: ActiveEffect[];
  isAlive: boolean;
  matchedWith: string | null; // ID of opponent they're locked in combat with
}

// Match lock - tracks who is fighting who
export interface MatchLock {
  combatant1Id: string;
  combatant2Id: string;
  createdInRound: number;
}

// Initiative entry for turn order
export interface InitiativeEntry {
  participantId: string;
  initiativeRoll: number;
  speedBonus: number;
  totalInitiative: number;
}

// Team Battle Round Log
// Per-round scoring for a single participant
export interface RoundParticipantScore {
  participantId: string;
  participantName: string;
  side: 1 | 2;
  damageDealt: number;
  kills: number;
  healingDone: number;
  buffsApplied: number;
  debuffsApplied: number;
  hitsLanded: number;
  points: number;
  breakdown: { actionType: string; amount: number; points: number }[];
}

export interface TeamBattleRoundLog {
  roundNumber: number;
  initiativeOrder: InitiativeEntry[];
  matchesFormed: MatchLock[];
  actions: TeamBattleAction[];
  deaths: string[]; // IDs of combatants who died this round
  endOfRoundState: {
    side1Alive: number;
    side2Alive: number;
  };
  roundScoring?: RoundParticipantScore[]; // Per-round scoring for each participant
}

// Individual action in team battle
export interface EffectResult {
  targetId: string;
  targetName: string;
  effectType: 'damage' | 'heal' | 'buff' | 'debuff';
  stat?: string;
  value: number;
  duration?: number;
}

export interface TeamBattleAction {
  attackerId: string;
  attackerName: string;
  defenderId: string;
  defenderName: string;
  abilityUsed: string | null;
  damage: number;
  hit: boolean;
  defenderHpBefore: number;
  defenderHpAfter: number;
  defenderDied: boolean;
  debugLog: string[];
  effectResults?: EffectResult[];
}

// Team Battle State
export interface TeamBattleState {
  battleId: string;
  side1: TeamBattleParticipant[];
  side2: TeamBattleParticipant[];
  allParticipants: Map<string, TeamBattleParticipant>;
  activeMatches: MatchLock[];
  currentRound: number;
  maxRounds: number;
  isComplete: boolean;
  winningSide: 1 | 2 | null; // null if tie/max rounds
  roundLogs: TeamBattleRoundLog[];
  config: BattleConfig;
}

// Comprehensive battle stats per participant (for scoring)
export interface ParticipantBattleStats {
  participantId: string;
  sourceId: number;
  sourceType: 'character' | 'npc';
  name: string;
  side: 1 | 2;
  damageDealt: number;
  damageReceived: number;
  kills: number;
  deaths: number;
  healingDone: number;
  healingReceived: number;
  buffsApplied: number;
  debuffsApplied: number;
  hitsLanded: number;
  attacksMissed: number;
  attacksDodged: number;
  survived: boolean;
  roundsParticipated: number;
  gearTriggers: number;
}

// Side stats summary
export interface SideStats {
  totalDamageDealt: number;
  totalDamageReceived: number;
  totalKills: number;
  totalDeaths: number;
  totalHealingDone: number;
  totalHealingReceived: number;
  totalBuffsApplied: number;
  totalDebuffsApplied: number;
  totalHitsLanded: number;
  totalAttacksMissed: number;
  totalAttacksDodged: number;
  survivors: number;
  totalRoundsParticipated: number;
  totalGearTriggers: number;
}

// Team Battle Result
export interface TeamBattleResult {
  battleId: string;
  side1Participants: TeamBattleParticipant[];
  side2Participants: TeamBattleParticipant[];
  winningSide: 1 | 2 | null;
  totalRounds: number;
  roundLogs: TeamBattleRoundLog[];
  side1Stats: SideStats;
  side2Stats: SideStats;
  participantStats: ParticipantBattleStats[];
  summary: string[];
}

export class RPGBattleService {
  /**
   * Extract trigger effects from a character's equipped gear
   * @param characterId - The character ID to load gear for
   * @returns Array of gear trigger effects
   */
  static async loadGearTriggerEffects(characterId: number): Promise<GearTriggerEffect[]> {
    const triggerEffects: GearTriggerEffect[] = [];
    
    // Guard against invalid character IDs
    if (!characterId || characterId <= 0) {
      return triggerEffects;
    }
    
    try {
      // Get equipped gear with inventory items
      const equippedGear = await db
        .select()
        .from(characterEquippedGear)
        .where(eq(characterEquippedGear.characterId, characterId));
      
      if (equippedGear.length === 0) {
        return triggerEffects;
      }
      
      // Fetch inventory items for equipped gear
      const inventoryIds = equippedGear.map(g => g.inventoryId);
      const inventoryItems = await db
        .select()
        .from(inventory)
        .where(inArray(inventory.id, inventoryIds));
      
      // Process each equipped gear item
      for (const gear of equippedGear) {
        const inventoryItem = inventoryItems.find(item => item.id === gear.inventoryId);
        if (!inventoryItem || !inventoryItem.gearPayload) continue;
        
        const payload = inventoryItem.gearPayload as any;
        const gearName = payload.name || 'Unknown Gear';
        const gearSlot = gear.slot as 'weapon' | 'armor' | 'item';
        
        // Check affixes for trigger effects
        if (payload.affixes && Array.isArray(payload.affixes)) {
          for (const affix of payload.affixes) {
            if (!affix.effects || !Array.isArray(affix.effects)) continue;
            
            for (const effect of affix.effects) {
              if (effect.type === 'trigger' && effect.triggeredEffect) {
                const triggered = effect.triggeredEffect;
                triggerEffects.push({
                  gearName,
                  gearSlot,
                  triggeredEffect: {
                    type: triggered.type,
                    stat: triggered.stat,
                    value: triggered.value,
                    minDamage: triggered.minDamage,
                    maxDamage: triggered.maxDamage,
                    rounds: triggered.rounds || 1,
                  },
                  target: effect.target || 'self', // Default to 'self' to match schema
                });
              }
            }
          }
        }
      }
    } catch (error) {
      console.error(`Error loading gear trigger effects for character ${characterId}:`, error);
    }
    
    return triggerEffects;
  }

  /**
   * Process trigger effects when an attack successfully hits
   * This should ONLY be called after a confirmed hit (not on miss)
   * 
   * @param attacker - The attacking participant
   * @param defender - The defending participant (who was hit)
   * @param events - Combat events array to append to
   * @param debugMessages - Debug messages array to append to
   */
  static processTriggerEffects(
    attacker: BattleParticipant,
    defender: BattleParticipant,
    events: CombatEvent[],
    debugMessages: string[]
  ): void {
    // Process attacker's weapon and item triggers (fire when character hits enemy)
    if (attacker.gearTriggerEffects && attacker.gearTriggerEffects.length > 0) {
      const attackTriggers = attacker.gearTriggerEffects.filter(
        t => t.gearSlot === 'weapon' || t.gearSlot === 'item'
      );
      
      for (const trigger of attackTriggers) {
        const target = trigger.target === 'self' ? attacker : defender;
        this.applyTriggerEffect(trigger, attacker, target, events, debugMessages);
      }
    }
    
    // Process defender's armor triggers (fire when character is hit by enemy)
    if (defender.gearTriggerEffects && defender.gearTriggerEffects.length > 0) {
      const defenseTriggers = defender.gearTriggerEffects.filter(
        t => t.gearSlot === 'armor'
      );
      
      for (const trigger of defenseTriggers) {
        const target = trigger.target === 'self' ? defender : attacker;
        this.applyTriggerEffect(trigger, defender, target, events, debugMessages);
      }
    }
  }

  /**
   * Apply a single trigger effect
   */
  private static applyTriggerEffect(
    trigger: GearTriggerEffect,
    owner: BattleParticipant,
    target: BattleParticipant,
    events: CombatEvent[],
    debugMessages: string[]
  ): void {
    const triggered = trigger.triggeredEffect;
    
    if (triggered.type === 'stat' && triggered.stat && triggered.value !== undefined) {
      // Stat effect - apply as buff/debuff
      const rounds = trigger.triggeredEffect.rounds || 1;
      const statName = triggered.stat;
      const statValue = triggered.value;
      
      if (rounds > 1) {
        // Multi-round effect - add to active effects
        const effect: ActiveEffect = {
          abilityName: `${trigger.gearName} (Trigger)`,
          effectType: statName,
          value: statValue,
          remainingDuration: rounds,
        };
        target.activeEffects.push(effect);
        
        debugMessages.push(`  Gear Trigger: ${trigger.gearName} applies ${statName} ${statValue > 0 ? '+' : ''}${statValue} to ${target.name} for ${rounds} rounds`);
        
        events.push({
          type: 'gear_trigger',
          message: `${trigger.gearName} triggers! ${target.name} ${statValue > 0 ? 'gains' : 'loses'} ${Math.abs(statValue)} ${statName} for ${rounds} rounds!`,
          actorName: owner.name,
          targetName: target.name,
          gearName: trigger.gearName,
        });
      } else {
        // Immediate single-round stat buff - add to active effects with 1 round duration
        const effect: ActiveEffect = {
          abilityName: `${trigger.gearName} (Trigger)`,
          effectType: statName,
          value: statValue,
          remainingDuration: 1,
        };
        target.activeEffects.push(effect);
        
        debugMessages.push(`  Gear Trigger: ${trigger.gearName} applies ${statName} ${statValue > 0 ? '+' : ''}${statValue} to ${target.name} for 1 round`);
        
        events.push({
          type: 'gear_trigger',
          message: `${trigger.gearName} triggers! ${target.name} ${statValue > 0 ? 'gains' : 'loses'} ${Math.abs(statValue)} ${statName}!`,
          actorName: owner.name,
          targetName: target.name,
          gearName: trigger.gearName,
        });
      }
    } else if (triggered.type === 'damage' && triggered.minDamage !== undefined && triggered.maxDamage !== undefined) {
      // Damage effect
      const minDmg = triggered.minDamage;
      const maxDmg = triggered.maxDamage;
      const rounds = triggered.rounds || 1;
      const damage = Math.floor(Math.random() * (maxDmg - minDmg + 1)) + minDmg;
      
      // Apply immediate damage
      target.currentHp = Math.max(0, target.currentHp - damage);
      
      debugMessages.push(`  Gear Trigger: ${trigger.gearName} deals ${damage} damage (${minDmg}-${maxDmg}) to ${target.name}`);
      
      events.push({
        type: 'gear_trigger',
        message: `${trigger.gearName} triggers! ${target.name} takes ${damage} damage!`,
        actorName: owner.name,
        targetName: target.name,
        value: damage,
        gearName: trigger.gearName,
      });
      
      // If rounds > 1, add a DoT effect for remaining rounds (first round damage already applied)
      if (rounds > 1) {
        const dotDamage = Math.floor((minDmg + maxDmg) / 2);
        const remainingRounds = rounds - 1; // Subtract 1 since immediate damage counts as first round
        
        // Only create DoT if there are remaining rounds to apply
        if (remainingRounds > 0 && dotDamage > 0) {
          const dotEffect: ActiveEffect = {
            abilityName: `${trigger.gearName} (DoT)`,
            effectType: 'hp',
            value: -dotDamage,
            remainingDuration: remainingRounds,
          };
          target.activeEffects.push(dotEffect);
          
          const roundsText = remainingRounds === 1 ? '1 more round' : `${remainingRounds} more rounds`;
          debugMessages.push(`  Gear Trigger: ${trigger.gearName} applies ${dotDamage} damage per round to ${target.name} for ${roundsText}`);
          
          events.push({
            type: 'effect_applied',
            message: `${target.name} is burning from ${trigger.gearName} (-${dotDamage} HP/round for ${roundsText})`,
            targetName: target.name,
          });
        }
      }
    }
  }

  /**
   * Initialize a battle between player character and NPC
   * @param playerId - The player character ID
   * @param npcId - Optional specific NPC ID. If not provided, selects a random NPC
   */
  static async startBattle(playerId: number, npcId?: number): Promise<RPGBattleState> {
    // Load battle configuration from database
    const config = await storage.getBattleConfig();
    
    // Get player character
    const player = await db.query.characters.findFirst({
      where: eq(characters.id, playerId),
    });

    if (!player) {
      throw new Error("Player character not found");
    }

    let selectedNpc;

    if (npcId) {
      // Use specific NPC if provided
      selectedNpc = await db.query.npcs.findFirst({
        where: eq(npcs.id, npcId),
      });

      if (!selectedNpc) {
        throw new Error(`NPC with ID ${npcId} not found`);
      }
    } else {
      // Select random NPC if no specific NPC provided
      const allNpcs = await db.query.npcs.findMany();
      if (allNpcs.length === 0) {
        throw new Error("No NPCs available for battle");
      }
      selectedNpc = allNpcs[Math.floor(Math.random() * allNpcs.length)];
    }

    // Load gear trigger effects for the player character
    const playerGearTriggers = await this.loadGearTriggerEffects(player.id);
    
    // Create battle participants
    const playerParticipant: BattleParticipant = {
      id: 'player',
      characterId: player.id,
      name: player.name,
      portrait: player.portrait || null,
      currentHp: player.maxHp, // Start at full HP
      maxHp: player.maxHp,
      stats: {
        strength: player.strength,
        intelligence: player.intelligence,
        awareness: player.awareness,
        speed: player.speed,
        charisma: player.charisma,
        accuracy: player.accuracy,
        xFactor: player.xFactor,
        constitution: player.constitution,
      },
      abilities: Array.isArray(player.abilities)
        ? (player.abilities as any[]).map(id => typeof id === 'string' ? parseInt(id, 10) : id)
        : [],
      activeEffects: [],
      gearTriggerEffects: playerGearTriggers,
    };

    const npcParticipant: BattleParticipant = {
      id: 'npc',
      characterId: selectedNpc.id,
      name: selectedNpc.name,
      portrait: selectedNpc.portrait || null,
      currentHp: selectedNpc.maxHp,
      maxHp: selectedNpc.maxHp,
      stats: {
        strength: selectedNpc.strength,
        intelligence: selectedNpc.intelligence,
        awareness: selectedNpc.awareness,
        speed: selectedNpc.speed,
        charisma: selectedNpc.charisma,
        accuracy: selectedNpc.accuracy,
        xFactor: selectedNpc.xFactor,
        constitution: selectedNpc.constitution,
      },
      abilities: Array.isArray(selectedNpc.abilities)
        ? (selectedNpc.abilities as any[]).map(id => typeof id === 'string' ? parseInt(id, 10) : id)
        : [],
      activeEffects: [],
      gearTriggerEffects: [], // NPCs don't have equipped gear
    };

    const battleState: RPGBattleState = {
      battleId: `battle-${Date.now()}`,
      player: playerParticipant,
      npc: npcParticipant,
      currentRound: 1,
      isComplete: false,
      actionLog: [`Battle begins! ${player.name} vs ${selectedNpc.name}!`],
      debugLog: [`=== BATTLE START ===`, `${player.name} (HP: ${player.maxHp}) vs ${selectedNpc.name} (HP: ${selectedNpc.maxHp})`],
      config, // Include battle configuration
    };

    return battleState;
  }

  /**
   * Execute a combat round
   * Player chooses ability, NPC auto-selects
   * Pass null for playerAbilityId to use basic attack
   */
  static async executeRound(
    battleState: RPGBattleState,
    playerAbilityId: number | null
  ): Promise<RoundResult> {
    const events: CombatEvent[] = [];
    const debugMessages: string[] = [];
    
    debugMessages.push(`\n=== ROUND ${battleState.currentRound} ===`);

    // Step 1: Process active effects - decrease durations, remove expired
    this.processEffectDurations(battleState.player, events, debugMessages);
    this.processEffectDurations(battleState.npc, events, debugMessages);

    // Step 2: Determine initiative
    const { playerFirst, playerInitiative, npcInitiative } = this.rollInitiative(battleState.player, battleState.npc, battleState.config, debugMessages);

    // Step 3: Execute actions in initiative order
    debugMessages.push(`Initiative: ${battleState.player.name} goes ${playerFirst ? 'FIRST' : 'SECOND'}`);
    
    if (playerFirst) {
      // Player acts first
      await this.executeAction(battleState.player, battleState.npc, playerAbilityId, battleState.config, events, debugMessages);
      
      // Check if NPC is still alive
      if (battleState.npc.currentHp > 0) {
        // NPC acts second
        const npcAbilityId = this.selectNPCAbility(battleState.npc);
        await this.executeAction(battleState.npc, battleState.player, npcAbilityId, battleState.config, events, debugMessages);
      }
    } else {
      // NPC acts first
      const npcAbilityId = this.selectNPCAbility(battleState.npc);
      await this.executeAction(battleState.npc, battleState.player, npcAbilityId, battleState.config, events, debugMessages);
      
      // Check if player is still alive
      if (battleState.player.currentHp > 0) {
        // Player acts second
        await this.executeAction(battleState.player, battleState.npc, playerAbilityId, battleState.config, events, debugMessages);
      }
    }

    // Step 4: Check for battle completion
    const isComplete = battleState.player.currentHp <= 0 || battleState.npc.currentHp <= 0;
    let winnerId: string | undefined;

    if (isComplete) {
      if (battleState.player.currentHp > 0) {
        winnerId = 'player';
        events.push({
          type: 'victory',
          message: `${battleState.player.name} is victorious!`,
        });
      } else if (battleState.npc.currentHp > 0) {
        winnerId = 'npc';
        events.push({
          type: 'defeat',
          message: `${battleState.npc.name} has defeated you!`,
        });
      } else {
        // Both died somehow
        events.push({
          type: 'defeat',
          message: "Both combatants have fallen!",
        });
      }
    }

    // Log round summary before incrementing
    debugMessages.push(`Round ${battleState.currentRound} complete. ${battleState.player.name}: ${battleState.player.currentHp}/${battleState.player.maxHp} HP | ${battleState.npc.name}: ${battleState.npc.currentHp}/${battleState.npc.maxHp} HP`);
    
    // Increment round for next round
    battleState.currentRound++;
    
    return {
      playerHp: battleState.player.currentHp,
      npcHp: battleState.npc.currentHp,
      playerEffects: [...battleState.player.activeEffects],
      npcEffects: [...battleState.npc.activeEffects],
      events,
      debugMessages,
      isComplete,
      winnerId,
    };
  }

  /**
   * Process effect durations at start of round
   * Made public for use by ScenarioExecutionService
   */
  static processEffectDurations(
    participant: BattleParticipant,
    events: CombatEvent[],
    debugMessages: string[]
  ): void {
    if (participant.activeEffects.length > 0) {
      debugMessages.push(`\n${participant.name}'s Active Effects:`);
    }
    
    const stillActive: ActiveEffect[] = [];

    for (const effect of participant.activeEffects) {
      debugMessages.push(`  - ${effect.abilityName} (${effect.effectType} ${effect.value > 0 ? '+' : ''}${effect.value}): ${effect.remainingDuration} rounds remaining`);
      effect.remainingDuration--;

      if (effect.remainingDuration <= 0) {
        events.push({
          type: 'effect_expired',
          message: `${participant.name}'s ${effect.abilityName} effect has expired`,
          actorName: participant.name,
        });
        debugMessages.push(`  - Effect EXPIRED`);
      } else {
        stillActive.push(effect);
      }
    }

    participant.activeEffects = stillActive;
  }

  /**
   * Roll initiative to determine action order
   * Made public for use by ScenarioExecutionService
   */
  static rollInitiative(
    player: BattleParticipant,
    npc: BattleParticipant,
    config: BattleConfig,
    debugMessages: string[]
  ): { playerFirst: boolean; playerInitiative: number; npcInitiative: number } {
    const playerSpeedBuff = this.getEffectiveStatBuff(player, 'speed');
    const npcSpeedBuff = this.getEffectiveStatBuff(npc, 'speed');

    const playerRoll = Math.floor(Math.random() * config.initiativeDiceSize) + 1;
    const npcRoll = Math.floor(Math.random() * config.initiativeDiceSize) + 1;
    
    const playerInitiative = playerRoll + player.stats.speed + playerSpeedBuff;
    const npcInitiative = npcRoll + npc.stats.speed + npcSpeedBuff;

    debugMessages.push(`\nInitiative Roll:`);
    debugMessages.push(`  ${player.name}: d${config.initiativeDiceSize}(${playerRoll}) + Speed(${player.stats.speed}) + Buffs(${playerSpeedBuff}) = ${playerInitiative}`);
    debugMessages.push(`  ${npc.name}: d${config.initiativeDiceSize}(${npcRoll}) + Speed(${npc.stats.speed}) + Buffs(${npcSpeedBuff}) = ${npcInitiative}`);
    debugMessages.push(`  Winner: ${playerInitiative >= npcInitiative ? player.name : npc.name}`);

    return { playerFirst: playerInitiative >= npcInitiative, playerInitiative, npcInitiative };
  }

  /**
   * Execute an action (ability use)
   * Made public for use by ScenarioExecutionService
   */
  static async executeAction(
    attacker: BattleParticipant,
    defender: BattleParticipant,
    abilityId: number | null,
    config: BattleConfig,
    events: CombatEvent[],
    debugMessages: string[]
  ): Promise<void> {
    // Skip if attacker is dead
    if (attacker.currentHp <= 0) {
      debugMessages.push(`\n${attacker.name} is defeated and cannot act.`);
      return;
    }
    
    // Skip if defender is dead (can't attack a dead target)
    if (defender.currentHp <= 0) {
      debugMessages.push(`\n${attacker.name} cannot attack - ${defender.name} has already fallen.`);
      return;
    }
    
    debugMessages.push(`\n${attacker.name}'s Turn:`);
    
    // If no ability (NPC with no abilities), use basic attack
    if (abilityId === null) {
      debugMessages.push(`  Action: Basic Attack (no abilities available)`);
      const { hit, attackRoll, defenseRoll } = this.rollAttack(attacker, defender, config, debugMessages);
      
      if (hit) {
        // Basic attack: configurable dice damage + strength modifier
        const baseDamage = Math.floor(Math.random() * config.basicAttackDiceSize) + 1;
        const strengthBuff = this.getEffectiveStatBuff(attacker, 'strength');
        const strModifier = Math.floor((attacker.stats.strength + strengthBuff) * Number(config.basicAttackStrengthMultiplier));
        const damage = baseDamage + strModifier;
        defender.currentHp = Math.max(0, defender.currentHp - damage);
        
        debugMessages.push(`  Damage: d${config.basicAttackDiceSize}(${baseDamage}) + Str×${config.basicAttackStrengthMultiplier}(${strModifier}) = ${damage}`);
        
        events.push({
          type: 'damage',
          message: `${attacker.name} attacks ${defender.name} for ${damage} damage!`,
          actorName: attacker.name,
          targetName: defender.name,
          value: damage,
        });
        
        // Process gear trigger effects on successful hit
        this.processTriggerEffects(attacker, defender, events, debugMessages);
      } else {
        events.push({
          type: 'miss',
          message: `${attacker.name}'s attack on ${defender.name} misses!`,
          actorName: attacker.name,
          targetName: defender.name,
        });
      }
      return;
    }

    // Get ability details
    const ability = await db.query.abilities.findFirst({
      where: eq(abilities.id, abilityId),
    });

    if (!ability) {
      debugMessages.push(`  ERROR: Unknown ability ID ${abilityId}`);
      events.push({
        type: 'miss',
        message: `${attacker.name} tried to use an unknown ability!`,
        actorName: attacker.name,
      });
      return;
    }

    debugMessages.push(`  Action: ${ability.name} (${ability.type})`);

    // Get ability effects
    const effects = await db.query.abilityEffects.findMany({
      where: eq(abilityEffects.abilityId, ability.id),
    });

    if (effects.length === 0) {
      debugMessages.push(`  ERROR: No effects defined for ${ability.name}`);
      events.push({
        type: 'miss',
        message: `${attacker.name} uses ${ability.name} but nothing happens!`,
        actorName: attacker.name,
      });
      return;
    }

    // Determine if ability requires a hit roll (any damage effect means we need to roll)
    const hasDamageEffect = effects.some(e => e.effectAction === 'damage');
    let abilityHit = true; // Heals and buffs always "hit"
    
    // Roll to hit ONCE for the entire ability if it has damage
    if (hasDamageEffect) {
      const { hit, attackRoll, defenseRoll } = this.rollAttack(attacker, defender, config, debugMessages);
      abilityHit = hit;
      
      if (!hit) {
        // Entire ability misses - add single miss event
        events.push({
          type: 'miss',
          message: `${attacker.name}'s ${ability.name} missed ${defender.name}!`,
          actorName: attacker.name,
          targetName: defender.name,
        });
        return;
      }
    }

    // Process each effect (all effects apply since ability hit or doesn't need to hit)
    for (const effect of effects) {
      const target = effect.target === 'self' ? attacker : defender;
      debugMessages.push(`  Effect Target: ${target.name} (${effect.target})`);

      if (effect.effectAction === 'damage') {
        // DAMAGE ABILITY (already confirmed hit above)
        
        // Only deal HP damage if effectType is 'hp'
        if (effect.effectType === 'hp') {
          debugMessages.push(`  Effect Type: HP Damage (${effect.effectMin}-${effect.effectMax})`);
          const { damage, baseDamage, modifier } = this.calculateDamage(attacker, effect, ability.type, config, debugMessages);
          target.currentHp = Math.max(0, target.currentHp - damage);

          events.push({
            type: 'damage',
            message: `${attacker.name} uses ${ability.name} on ${target.name} for ${damage} damage!`,
            actorName: attacker.name,
            targetName: target.name,
            value: damage,
          });
        } else {
          // Stat debuff effect (no HP damage, just debuff)
          debugMessages.push(`  Effect Type: Stat Debuff (${effect.effectType})`);
        }

        // Apply stat debuff if duration > 1 (for both HP damage and stat debuffs)
        if (effect.duration > 1) {
          // Calculate debuff value
          let debuffValue: number;
          if (effect.effectType === 'hp') {
            // HP effects that persist use the divisor (like burning damage)
            debuffValue = -Math.floor((effect.effectMin + effect.effectMax) / config.durationEffectDivisor);
          } else {
            // Pure stat debuffs use the full value (no divisor)
            debuffValue = -Math.floor((effect.effectMin + effect.effectMax) / 2);
          }
          
          const buff: ActiveEffect = {
            abilityName: ability.name,
            effectType: effect.effectType,
            value: debuffValue,
            remainingDuration: effect.duration,
          };
          target.activeEffects.push(buff);
          
          debugMessages.push(`  Debuff Applied: ${effect.effectType} ${debuffValue} for ${effect.duration} rounds`);

          events.push({
            type: 'effect_applied',
            message: `${target.name} is debuffed by ${ability.name} (${effect.effectType} ${debuffValue}) for ${effect.duration - 1} more rounds`,
            targetName: target.name,
          });
        }
      } else if (effect.effectAction === 'heal') {
        // HEALING ABILITY (always hits)
        debugMessages.push(`  Effect Type: Healing ${effect.effectType} (${effect.effectMin}-${effect.effectMax})`);
        
        // Distinguish between HP healing and stat buffing
        if (effect.effectType === 'hp') {
          // HP HEALING - actually heals HP
          const { healing, baseHeal, modifier } = this.calculateHealing(attacker, effect, config, debugMessages);
          const actualHealing = Math.min(healing, target.maxHp - target.currentHp);
          target.currentHp = Math.min(target.maxHp, target.currentHp + healing);

          events.push({
            type: 'heal',
            message: `${attacker.name} uses ${ability.name} to heal ${target.name} for ${actualHealing} HP!`,
            actorName: attacker.name,
            targetName: target.name,
            value: actualHealing,
          });

          // Apply HP regen effect if duration > 1
          if (effect.duration > 1) {
            const buffValue = Math.floor((effect.effectMin + effect.effectMax) / config.durationEffectDivisor);
            const buff: ActiveEffect = {
              abilityName: ability.name,
              effectType: 'hp',
              value: buffValue,
              remainingDuration: effect.duration,
            };
            target.activeEffects.push(buff);
            
            debugMessages.push(`  HP Regen Applied: +${buffValue} HP/round for ${effect.duration} rounds`);

            events.push({
              type: 'effect_applied',
              message: `${target.name} receives HP regeneration from ${ability.name} for ${effect.duration - 1} more rounds`,
              targetName: target.name,
            });
          }
        } else {
          // STAT BUFF - only buffs the specified stat, does NOT heal HP
          const buffValue = Math.floor((effect.effectMin + effect.effectMax) / 2);
          
          debugMessages.push(`  Stat Buff: ${effect.effectType} +${buffValue}`);

          events.push({
            type: 'effect_applied',
            message: `${attacker.name} uses ${ability.name} to boost ${target.name}'s ${effect.effectType} by ${buffValue}!`,
            actorName: attacker.name,
            targetName: target.name,
            value: buffValue,
          });

          // Apply the stat buff
          if (effect.duration > 1) {
            const buff: ActiveEffect = {
              abilityName: ability.name,
              effectType: effect.effectType,
              value: buffValue,
              remainingDuration: effect.duration,
            };
            target.activeEffects.push(buff);
            
            debugMessages.push(`  Buff Applied: ${effect.effectType} +${buffValue} for ${effect.duration} rounds`);

            events.push({
              type: 'effect_applied',
              message: `${target.name} receives ${effect.effectType} buff from ${ability.name} for ${effect.duration - 1} more rounds`,
              targetName: target.name,
            });
          }
        }
      }
    }
    
    // Process gear trigger effects after a successful ability hit (if it had damage effects)
    if (hasDamageEffect && abilityHit) {
      this.processTriggerEffects(attacker, defender, events, debugMessages);
    }
  }

  /**
   * Get effective stat buff from active effects
   */
  private static getEffectiveStatBuff(participant: BattleParticipant, statName: string): number {
    return participant.activeEffects
      .filter(effect => effect.effectType === statName)
      .reduce((total, effect) => total + effect.value, 0);
  }

  /**
   * Roll attack vs defense (FantasyBattleCore formula)
   */
  private static rollAttack(
    attacker: BattleParticipant, 
    defender: BattleParticipant,
    config: BattleConfig,
    debugMessages: string[]
  ): { hit: boolean; attackRoll: number; defenseRoll: number } {
    const accuracyBuff = this.getEffectiveStatBuff(attacker, 'accuracy');
    const awarenessBuff = this.getEffectiveStatBuff(defender, 'awareness');

    const attackDice = Math.floor(Math.random() * config.attackDiceSize) + 1;
    const defenseDice = Math.floor(Math.random() * config.defenseDiceSize) + 1;

    // Attack roll: Random(1-dice) + (accuracyMultiplier × (accuracy + accuracyBuff)) + awareness
    const attackRoll = attackDice + 
      (Number(config.accuracyMultiplier) * (attacker.stats.accuracy + accuracyBuff)) + 
      attacker.stats.awareness;

    // Defense roll: Random(1-dice) + (awareness + awarenessBuff) + xFactor
    const defenseRoll = defenseDice + 
      (defender.stats.awareness + awarenessBuff) + 
      defender.stats.xFactor;

    const hit = attackRoll > defenseRoll;
    
    debugMessages.push(`  Attack Roll: d${config.attackDiceSize}(${attackDice}) + (${config.accuracyMultiplier}×Acc(${attacker.stats.accuracy}+${accuracyBuff})) + Aware(${attacker.stats.awareness}) = ${attackRoll}`);
    debugMessages.push(`  Defense Roll: d${config.defenseDiceSize}(${defenseDice}) + Aware(${defender.stats.awareness}+${awarenessBuff}) + xFactor(${defender.stats.xFactor}) = ${defenseRoll}`);
    debugMessages.push(`  Result: ${hit ? 'HIT' : 'MISS'} (${attackRoll} vs ${defenseRoll})`);

    return { hit, attackRoll, defenseRoll };
  }

  /**
   * Calculate damage (FantasyBattleCore formula)
   */
  private static calculateDamage(
    attacker: BattleParticipant,
    effect: any,
    abilityType: 'melee' | 'ranged',
    config: BattleConfig,
    debugMessages: string[]
  ): { damage: number; baseDamage: number; modifier: number } {
    const baseDamage = Math.floor(Math.random() * (effect.effectMax - effect.effectMin + 1)) + effect.effectMin;

    let modifier: number;
    let statName: string;
    let modifierValue: number;
    
    if (abilityType === 'melee') {
      const strengthBuff = this.getEffectiveStatBuff(attacker, 'strength');
      modifierValue = Number(config.meleeDamageStrengthMultiplier);
      modifier = Math.floor((attacker.stats.strength + strengthBuff) * modifierValue);
      statName = `Str(${attacker.stats.strength}+${strengthBuff})`;
    } else {
      const intelligenceBuff = this.getEffectiveStatBuff(attacker, 'intelligence');
      modifierValue = Number(config.rangedDamageIntelligenceMultiplier);
      modifier = Math.floor((attacker.stats.intelligence + intelligenceBuff) * modifierValue);
      statName = `Int(${attacker.stats.intelligence}+${intelligenceBuff})`;
    }
    
    const damage = baseDamage + modifier;
    debugMessages.push(`  Damage: Base(${baseDamage}) + ${statName}×${modifierValue}(${modifier}) = ${damage}`);

    return { damage, baseDamage, modifier };
  }

  /**
   * Calculate healing (FantasyBattleCore formula)
   */
  private static calculateHealing(
    attacker: BattleParticipant, 
    effect: any,
    config: BattleConfig,
    debugMessages: string[]
  ): { healing: number; baseHeal: number; modifier: number } {
    const baseHeal = Math.floor(Math.random() * (effect.effectMax - effect.effectMin + 1)) + effect.effectMin;
    const intelligenceBuff = this.getEffectiveStatBuff(attacker, 'intelligence');
    const modifier = Math.round((attacker.stats.intelligence + intelligenceBuff) * Number(config.healingIntelligenceMultiplier));
    const healing = baseHeal + modifier;
    
    debugMessages.push(`  Healing: Base(${baseHeal}) + Int(${attacker.stats.intelligence}+${intelligenceBuff})×${config.healingIntelligenceMultiplier}(${modifier}) = ${healing}`);

    return { healing, baseHeal, modifier };
  }

  /**
   * Simple AI to select an ability for NPC
   */
  private static selectNPCAbility(npc: BattleParticipant): number | null {
    if (npc.abilities.length === 0) {
      // NPC has no abilities - return null to indicate basic attack
      return null;
    }

    // Simple random selection for now
    const randomIndex = Math.floor(Math.random() * Math.min(3, npc.abilities.length));
    return npc.abilities[randomIndex];
  }

  /**
   * Execute a single battle round for the Battle Tester
   * This is a standalone method for testing combat between any two combatants
   */
  async executeBattleRound(
    leftState: any,
    rightState: any,
    leftAbility: any,
    rightAbility: any,
    roundNumber: number = 1
  ): Promise<any> {
    // Load battle configuration
    const config = await this.storage.getBattleConfig();
    
    const debugMessages: string[] = [];
    const events: CombatEvent[] = [];
    
    // Load gear trigger effects for characters (if they have characterId)
    const leftGearTriggers = leftState.characterId 
      ? await RPGBattleService.loadGearTriggerEffects(leftState.characterId)
      : [];
    const rightGearTriggers = rightState.characterId
      ? await RPGBattleService.loadGearTriggerEffects(rightState.characterId)
      : [];
    
    // Convert states to BattleParticipant format
    const leftParticipant: BattleParticipant = {
      id: 'left',
      characterId: leftState.characterId || 0,
      name: leftState.name,
      portrait: null,
      currentHp: leftState.currentHp,
      maxHp: leftState.maxHp,
      stats: {
        ...leftState.stats,
        charisma: 10,
        constitution: 10,
      },
      abilities: [],
      activeEffects: leftState.activeEffects || [],
      gearTriggerEffects: leftGearTriggers,
    };
    
    const rightParticipant: BattleParticipant = {
      id: 'right',
      characterId: rightState.characterId || 0,
      name: rightState.name,
      portrait: null,
      currentHp: rightState.currentHp,
      maxHp: rightState.maxHp,
      stats: {
        ...rightState.stats,
        charisma: 10,
        constitution: 10,
      },
      abilities: [],
      activeEffects: rightState.activeEffects || [],
      gearTriggerEffects: rightGearTriggers,
    };
    
    // Determine turn order with initiative roll
    const { playerFirst } = RPGBattleService.rollInitiative(
      leftParticipant,
      rightParticipant,
      config,
      debugMessages
    );
    
    const firstAttacker = playerFirst ? leftParticipant : rightParticipant;
    const firstDefender = playerFirst ? rightParticipant : leftParticipant;
    const firstAbility = playerFirst ? leftAbility : rightAbility;
    
    const secondAttacker = playerFirst ? rightParticipant : leftParticipant;
    const secondDefender = playerFirst ? leftParticipant : rightParticipant;
    const secondAbility = playerFirst ? rightAbility : leftAbility;
    
    // Check if either combatant is already dead (from previous round effects)
    if (leftParticipant.currentHp <= 0 || rightParticipant.currentHp <= 0) {
      debugMessages.push(`\n=== Battle already concluded - a combatant has fallen ===`);
      return this.createRoundResult(
        leftParticipant,
        rightParticipant,
        leftAbility,
        rightAbility,
        events,
        debugMessages,
        roundNumber
      );
    }
    
    // First attacker's turn (only if alive)
    if (firstAttacker.currentHp > 0) {
      debugMessages.push(`\n=== ${firstAttacker.name}'s Turn ===`);
      await RPGBattleService.executeAction(
        firstAttacker,
        firstDefender,
        firstAbility?.id ?? null,
        config,
        events,
        debugMessages
      );
    } else {
      debugMessages.push(`\n=== ${firstAttacker.name} is defeated and cannot act ===`);
    }
    
    // Check if battle is over after first action
    if (firstDefender.currentHp <= 0 || secondDefender.currentHp <= 0) {
      return this.createRoundResult(
        leftParticipant,
        rightParticipant,
        leftAbility,
        rightAbility,
        events,
        debugMessages,
        roundNumber
      );
    }
    
    // Second attacker's turn (only if alive)
    if (secondAttacker.currentHp > 0) {
      debugMessages.push(`\n=== ${secondAttacker.name}'s Turn ===`);
      await RPGBattleService.executeAction(
        secondAttacker,
        secondDefender,
        secondAbility?.id ?? null,
        config,
        events,
        debugMessages
      );
    } else {
      debugMessages.push(`\n=== ${secondAttacker.name} is defeated and cannot act ===`);
    }
    
    // Process active effects at end of round
    debugMessages.push(`\n=== End of Round Effects ===`);
    this.processEndOfRoundEffects(leftParticipant, events, debugMessages);
    this.processEndOfRoundEffects(rightParticipant, events, debugMessages);
    
    return this.createRoundResult(
      leftParticipant,
      rightParticipant,
      leftAbility,
      rightAbility,
      events,
      debugMessages,
      roundNumber
    );
  }

  /**
   * Create the round result object for Battle Tester
   */
  private createRoundResult(
    leftParticipant: BattleParticipant,
    rightParticipant: BattleParticipant,
    leftAbility: any,
    rightAbility: any,
    events: CombatEvent[],
    debugMessages: string[],
    round: number = 1
  ): any {
    
    return {
      round,
      leftAction: leftAbility?.name || 'Basic Attack',
      rightAction: rightAbility?.name || 'Basic Attack',
      events,
      debugLog: debugMessages,
      leftState: {
        name: leftParticipant.name,
        currentHp: leftParticipant.currentHp,
        maxHp: leftParticipant.maxHp,
        stats: {
          strength: leftParticipant.stats.strength,
          intelligence: leftParticipant.stats.intelligence,
          speed: leftParticipant.stats.speed,
          accuracy: leftParticipant.stats.accuracy,
          awareness: leftParticipant.stats.awareness,
          xFactor: leftParticipant.stats.xFactor,
        },
        activeEffects: leftParticipant.activeEffects.map(e => ({ ...e })),
      },
      rightState: {
        name: rightParticipant.name,
        currentHp: rightParticipant.currentHp,
        maxHp: rightParticipant.maxHp,
        stats: {
          strength: rightParticipant.stats.strength,
          intelligence: rightParticipant.stats.intelligence,
          speed: rightParticipant.stats.speed,
          accuracy: rightParticipant.stats.accuracy,
          awareness: rightParticipant.stats.awareness,
          xFactor: rightParticipant.stats.xFactor,
        },
        activeEffects: rightParticipant.activeEffects.map(e => ({ ...e })),
      },
    };
  }

  /**
   * Process end of round effects for a participant
   */
  private processEndOfRoundEffects(
    participant: BattleParticipant,
    events: CombatEvent[],
    debugMessages: string[]
  ): void {
    // Decrement durations and remove expired effects
    participant.activeEffects = participant.activeEffects.filter(effect => {
      effect.remainingDuration--;
      if (effect.remainingDuration <= 0) {
        debugMessages.push(`  ${participant.name}'s ${effect.abilityName} effect expired`);
        events.push({
          type: 'effect_expired',
          message: `${participant.name}'s ${effect.abilityName} effect has worn off`,
          targetName: participant.name,
        });
        return false;
      }
      return true;
    });
  }

  constructor(private storage: any) {}
}

// ============================================
// TEAM BATTLE RUNNER - Executes multi-combatant battles
// ============================================

// Scoring entry interface (imported from schema)
export interface ScoringEntryForRunner {
  id: number;
  name: string;
  actionType: string;
  points: number;
  pointsPer: string;
}

export class TeamBattleRunner {
  private state: TeamBattleState;
  private config: ScenarioBattleConfig;
  private scoringEntries: ScoringEntryForRunner[];

  constructor(
    side1Participants: TeamBattleParticipant[],
    side2Participants: TeamBattleParticipant[],
    config: ScenarioBattleConfig,
    maxRounds: number = 50,
    scoringEntries: ScoringEntryForRunner[] = []
  ) {
    this.config = config;
    this.scoringEntries = scoringEntries;
    
    // Build participants map
    const allParticipants = new Map<string, TeamBattleParticipant>();
    for (const p of [...side1Participants, ...side2Participants]) {
      allParticipants.set(p.id, p);
    }

    this.state = {
      battleId: `team-battle-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      side1: side1Participants,
      side2: side2Participants,
      allParticipants,
      activeMatches: [],
      currentRound: 0,
      maxRounds,
      isComplete: false,
      winningSide: null,
      roundLogs: [],
      config,
    };
  }

  /**
   * Run the entire team battle to completion
   */
  async execute(): Promise<TeamBattleResult> {
    const summary: string[] = [];
    summary.push(`=== TEAM BATTLE START ===`);
    summary.push(`Side 1: ${this.state.side1.map(p => p.name).join(', ')}`);
    summary.push(`Side 2: ${this.state.side2.map(p => p.name).join(', ')}`);

    while (!this.state.isComplete && this.state.currentRound < this.state.maxRounds) {
      this.state.currentRound++;
      await this.executeRound();
      
      // Check for battle end
      this.checkBattleEnd();
    }

    // Calculate stats
    const side1Stats = this.calculateSideStats(1);
    const side2Stats = this.calculateSideStats(2);
    const participantStats = this.calculateParticipantStats();

    summary.push(`=== BATTLE COMPLETE ===`);
    summary.push(`Total Rounds: ${this.state.currentRound}`);
    summary.push(`Winner: ${this.state.winningSide ? `Side ${this.state.winningSide}` : 'Tie/Max Rounds'}`);
    summary.push(`Side 1 - Damage: ${side1Stats.totalDamageDealt}, Kills: ${side1Stats.totalKills}, Survivors: ${side1Stats.survivors}`);
    summary.push(`Side 2 - Damage: ${side2Stats.totalDamageDealt}, Kills: ${side2Stats.totalKills}, Survivors: ${side2Stats.survivors}`);

    return {
      battleId: this.state.battleId,
      side1Participants: this.state.side1,
      side2Participants: this.state.side2,
      winningSide: this.state.winningSide,
      totalRounds: this.state.currentRound,
      roundLogs: this.state.roundLogs,
      side1Stats,
      side2Stats,
      participantStats,
      summary,
    };
  }

  /**
   * Advance one round (for step-by-step execution)
   * Returns the current partial result after executing the round
   */
  async advanceRound(): Promise<TeamBattleResult & { isComplete: boolean }> {
    if (this.state.isComplete || this.state.currentRound >= this.state.maxRounds) {
      return this.getPartialResult();
    }

    this.state.currentRound++;
    await this.executeRound();
    this.checkBattleEnd();

    return this.getPartialResult();
  }

  /**
   * Get the current battle state as a partial result
   */
  getPartialResult(): TeamBattleResult & { isComplete: boolean } {
    const side1Stats = this.calculateSideStats(1);
    const side2Stats = this.calculateSideStats(2);
    const participantStats = this.calculateParticipantStats();

    const summary: string[] = [];
    summary.push(`Round ${this.state.currentRound} complete`);
    summary.push(`Side 1 Survivors: ${side1Stats.survivors}, Side 2 Survivors: ${side2Stats.survivors}`);
    
    if (this.state.isComplete) {
      summary.push(`=== BATTLE COMPLETE ===`);
      summary.push(`Winner: ${this.state.winningSide ? `Side ${this.state.winningSide}` : 'Tie/Max Rounds'}`);
    }

    return {
      battleId: this.state.battleId,
      side1Participants: this.state.side1,
      side2Participants: this.state.side2,
      winningSide: this.state.winningSide,
      totalRounds: this.state.currentRound,
      roundLogs: this.state.roundLogs,
      side1Stats,
      side2Stats,
      participantStats,
      summary,
      isComplete: this.state.isComplete,
    };
  }

  /**
   * Check if battle has ended
   */
  private checkBattleEnd(): void {
    const side1Alive = this.state.side1.filter(p => p.isAlive).length;
    const side2Alive = this.state.side2.filter(p => p.isAlive).length;

    if (side1Alive === 0 || side2Alive === 0) {
      this.state.isComplete = true;
      if (side1Alive > 0) {
        this.state.winningSide = 1;
      } else if (side2Alive > 0) {
        this.state.winningSide = 2;
      } else {
        this.state.winningSide = null;
      }
    }
  }

  /**
   * Get the battle ID
   */
  getBattleId(): string {
    return this.state.battleId;
  }

  /**
   * Check if battle is complete
   */
  isComplete(): boolean {
    return this.state.isComplete;
  }

  /**
   * Execute a single round of team battle
   */
  private async executeRound(): Promise<void> {
    const roundLog: TeamBattleRoundLog = {
      roundNumber: this.state.currentRound,
      initiativeOrder: [],
      matchesFormed: [],
      actions: [],
      deaths: [],
      endOfRoundState: { side1Alive: 0, side2Alive: 0 },
    };

    // Step 1: Roll initiative for all alive combatants
    const initiativeOrder = this.rollGlobalInitiative();
    roundLog.initiativeOrder = initiativeOrder;

    // Step 2: Process target selection in initiative order
    // Clear old matches where one combatant died
    this.cleanupDeadMatches();
    
    // In initiative order, unmatched combatants select targets
    for (const entry of initiativeOrder) {
      const combatant = this.state.allParticipants.get(entry.participantId);
      if (!combatant || !combatant.isAlive) continue;
      
      // If already matched, skip target selection
      if (combatant.matchedWith) continue;
      
      // Find available target on opposing side
      const target = this.findAvailableTarget(combatant);
      if (target) {
        // Create match lock
        combatant.matchedWith = target.id;
        target.matchedWith = combatant.id;
        
        const matchLock: MatchLock = {
          combatant1Id: combatant.id,
          combatant2Id: target.id,
          createdInRound: this.state.currentRound,
        };
        this.state.activeMatches.push(matchLock);
        roundLog.matchesFormed.push(matchLock);
      }
    }

    // Step 3: Execute actions for all matches
    // Process in initiative order - each combatant gets one action
    for (const entry of initiativeOrder) {
      const attacker = this.state.allParticipants.get(entry.participantId);
      if (!attacker || !attacker.isAlive) continue;
      
      // Get their matched opponent
      if (!attacker.matchedWith) continue;
      
      const defender = this.state.allParticipants.get(attacker.matchedWith);
      if (!defender || !defender.isAlive) {
        // Opponent died, clear match
        attacker.matchedWith = null;
        continue;
      }

      // Execute the action
      const action = await this.executeAction(attacker, defender);
      roundLog.actions.push(action);

      // Check if defender died
      if (action.defenderDied) {
        defender.isAlive = false;
        roundLog.deaths.push(defender.id);
        
        // Clear match locks
        attacker.matchedWith = null;
        defender.matchedWith = null;
        
        // Remove from active matches
        this.state.activeMatches = this.state.activeMatches.filter(
          m => m.combatant1Id !== attacker.id && m.combatant2Id !== attacker.id
        );
      }
    }

    // Step 4: Process end-of-round effects for all alive combatants
    for (const [, participant] of this.state.allParticipants) {
      if (participant.isAlive) {
        this.processEndOfRoundEffects(participant);
        
        // Check if effects killed them
        if (participant.currentHp <= 0) {
          participant.isAlive = false;
          roundLog.deaths.push(participant.id);
          
          // Clear their match
          if (participant.matchedWith) {
            const partner = this.state.allParticipants.get(participant.matchedWith);
            if (partner) partner.matchedWith = null;
            participant.matchedWith = null;
          }
        }
      }
    }

    // Update end of round state
    roundLog.endOfRoundState = {
      side1Alive: this.state.side1.filter(p => p.isAlive).length,
      side2Alive: this.state.side2.filter(p => p.isAlive).length,
    };

    // Step 5: Calculate per-round scoring for each participant
    roundLog.roundScoring = this.calculateRoundScoring(roundLog);

    this.state.roundLogs.push(roundLog);
  }

  /**
   * Calculate per-round scoring based on actions in this round
   */
  private calculateRoundScoring(roundLog: TeamBattleRoundLog): RoundParticipantScore[] {
    const roundScores: RoundParticipantScore[] = [];
    
    // Aggregate stats per participant from this round's actions
    const participantRoundStats = new Map<string, {
      damageDealt: number;
      kills: number;
      healingDone: number;
      buffsApplied: number;
      debuffsApplied: number;
      hitsLanded: number;
    }>();
    
    // Initialize stats for all participants
    for (const [id, participant] of this.state.allParticipants) {
      participantRoundStats.set(id, {
        damageDealt: 0,
        kills: 0,
        healingDone: 0,
        buffsApplied: 0,
        debuffsApplied: 0,
        hitsLanded: 0,
      });
    }
    
    // Process actions to aggregate stats
    for (const action of roundLog.actions) {
      const stats = participantRoundStats.get(action.attackerId);
      if (stats) {
        if (action.damage > 0) {
          stats.damageDealt += action.damage;
        }
        if (action.hit) {
          stats.hitsLanded += 1;
        }
        if (action.defenderDied) {
          stats.kills += 1;
        }
        
        // Process effect results for healing/buffs/debuffs
        if (action.effectResults) {
          for (const effect of action.effectResults) {
            if (effect.effectType === 'heal') {
              stats.healingDone += effect.value;
            } else if (effect.effectType === 'buff') {
              stats.buffsApplied += 1;
            } else if (effect.effectType === 'debuff') {
              stats.debuffsApplied += 1;
            }
          }
        }
      }
    }
    
    // Calculate points for each participant
    for (const [id, stats] of participantRoundStats) {
      const participant = this.state.allParticipants.get(id);
      if (!participant) continue;
      
      const breakdown: { actionType: string; amount: number; points: number }[] = [];
      let totalPoints = 0;
      
      // Apply scoring rules
      for (const entry of this.scoringEntries) {
        // Skip per_scenario entries - those are calculated at battle end only
        if (entry.pointsPer === 'per_scenario') {
          continue;
        }
        
        let statValue = 0;
        
        switch (entry.actionType) {
          case 'damage_dealt':
            statValue = stats.damageDealt;
            break;
          case 'kills':
            statValue = stats.kills;
            break;
          case 'healing_done':
            statValue = stats.healingDone;
            break;
          case 'buffs_applied':
            statValue = stats.buffsApplied;
            break;
          case 'debuffs_applied':
            statValue = stats.debuffsApplied;
            break;
          case 'hits_landed':
            statValue = stats.hitsLanded;
            break;
          // Skip survival/rounds_participated scoring - those are calculated at battle end
          case 'survival':
          case 'rounds_participated':
            continue;
          default:
            continue;
        }
        
        if (statValue <= 0) continue;
        
        let points = 0;
        switch (entry.pointsPer) {
          case 'per_amount':
            points = statValue * entry.points;
            break;
          case 'per_completion':
          case 'per_round':
          case 'per_scenario':
            points = statValue > 0 ? entry.points : 0;
            break;
          default:
            points = statValue * entry.points;
        }
        
        if (points > 0) {
          breakdown.push({
            actionType: entry.actionType,
            amount: statValue,
            points: points,
          });
          totalPoints += points;
        }
      }
      
      roundScores.push({
        participantId: id,
        participantName: participant.name,
        side: participant.side,
        damageDealt: stats.damageDealt,
        kills: stats.kills,
        healingDone: stats.healingDone,
        buffsApplied: stats.buffsApplied,
        debuffsApplied: stats.debuffsApplied,
        hitsLanded: stats.hitsLanded,
        points: totalPoints,
        breakdown,
      });
    }
    
    return roundScores;
  }

  /**
   * Roll initiative for all alive combatants
   */
  private rollGlobalInitiative(): InitiativeEntry[] {
    const entries: InitiativeEntry[] = [];

    for (const [id, participant] of this.state.allParticipants) {
      if (!participant.isAlive) continue;

      const speedBuff = this.getEffectiveStatBuff(participant, 'speed');
      const roll = Math.floor(Math.random() * this.config.initiativeDiceSize) + 1;
      const totalInitiative = roll + participant.stats.speed + speedBuff;

      entries.push({
        participantId: id,
        initiativeRoll: roll,
        speedBonus: participant.stats.speed + speedBuff,
        totalInitiative,
      });
    }

    // Sort by initiative (highest first), with random tiebreaker
    entries.sort((a, b) => {
      if (b.totalInitiative !== a.totalInitiative) {
        return b.totalInitiative - a.totalInitiative;
      }
      return Math.random() - 0.5;
    });

    return entries;
  }

  /**
   * Find an available target for a combatant
   */
  private findAvailableTarget(combatant: TeamBattleParticipant): TeamBattleParticipant | null {
    const opposingSide = combatant.side === 1 ? this.state.side2 : this.state.side1;
    
    // Find alive, unmatched opponents
    const availableTargets = opposingSide.filter(p => p.isAlive && !p.matchedWith);
    
    if (availableTargets.length === 0) return null;
    
    // Select random target from available
    return availableTargets[Math.floor(Math.random() * availableTargets.length)];
  }

  /**
   * Clean up matches where one combatant has died
   */
  private cleanupDeadMatches(): void {
    for (const [, participant] of this.state.allParticipants) {
      if (participant.matchedWith) {
        const partner = this.state.allParticipants.get(participant.matchedWith);
        if (!partner || !partner.isAlive) {
          participant.matchedWith = null;
        }
      }
    }
    
    // Clean active matches list
    this.state.activeMatches = this.state.activeMatches.filter(match => {
      const c1 = this.state.allParticipants.get(match.combatant1Id);
      const c2 = this.state.allParticipants.get(match.combatant2Id);
      return c1?.isAlive && c2?.isAlive;
    });
  }

  /**
   * Execute an action between attacker and defender
   */
  private async executeAction(
    attacker: TeamBattleParticipant,
    defender: TeamBattleParticipant
  ): Promise<TeamBattleAction> {
    const debugLog: string[] = [];
    const effectResults: EffectResult[] = [];
    let damage = 0;
    let hit = false;
    let abilityUsed: string | null = null;
    const defenderHpBefore = defender.currentHp;

    // Skip if either is dead
    if (!attacker.isAlive || !defender.isAlive) {
      return {
        attackerId: attacker.id,
        attackerName: attacker.name,
        defenderId: defender.id,
        defenderName: defender.name,
        abilityUsed: null,
        damage: 0,
        hit: false,
        defenderHpBefore,
        defenderHpAfter: defender.currentHp,
        defenderDied: false,
        debugLog: [`${attacker.name} or ${defender.name} is already defeated.`],
        effectResults: [],
      };
    }

    debugLog.push(`${attacker.name} attacks ${defender.name}`);

    // Select ability (random from available, or basic attack)
    const abilityId = attacker.abilities.length > 0 
      ? attacker.abilities[Math.floor(Math.random() * attacker.abilities.length)]
      : null;

    if (abilityId === null) {
      // Basic attack
      abilityUsed = 'Basic Attack';
      const { hitResult, attackRoll, defenseRoll } = this.rollAttack(attacker, defender, debugLog);
      hit = hitResult;

      if (hit) {
        const baseDamage = Math.floor(Math.random() * this.config.basicAttackDiceSize) + 1;
        const strengthBuff = this.getEffectiveStatBuff(attacker, 'strength');
        const strModifier = Math.floor((attacker.stats.strength + strengthBuff) * Number(this.config.basicAttackStrengthMultiplier));
        damage = baseDamage + strModifier;
        debugLog.push(`  Damage: d${this.config.basicAttackDiceSize}(${baseDamage}) + Str×${this.config.basicAttackStrengthMultiplier}(${strModifier}) = ${damage}`);
      }
      
      // Apply basic attack damage
      if (hit && damage > 0) {
        defender.currentHp = Math.max(0, defender.currentHp - damage);
        debugLog.push(`  ${defender.name} takes ${damage} damage (HP: ${defender.currentHp}/${defender.maxHp})`);
        effectResults.push({
          targetId: defender.id,
          targetName: defender.name,
          effectType: 'damage',
          stat: 'hp',
          value: damage,
        });
      } else if (!hit) {
        debugLog.push(`  Attack missed!`);
      }
    } else {
      // Use ability - fetch from database with effects
      const ability = await db.query.abilities.findFirst({
        where: eq(abilities.id, abilityId),
      });

      if (ability) {
        abilityUsed = ability.name;
        debugLog.push(`  Using ability: ${ability.name}`);
        
        // Fetch ability effects
        const effects = await db.query.abilityEffects.findMany({
          where: eq(abilityEffects.abilityId, ability.id),
        });
        
        if (effects.length === 0) {
          debugLog.push(`  ERROR: No effects defined for ${ability.name}, using basic attack`);
          const { hitResult } = this.rollAttack(attacker, defender, debugLog);
          hit = hitResult;
          if (hit) {
            damage = Math.floor(Math.random() * this.config.basicAttackDiceSize) + 1;
            defender.currentHp = Math.max(0, defender.currentHp - damage);
            debugLog.push(`  ${defender.name} takes ${damage} damage (HP: ${defender.currentHp}/${defender.maxHp})`);
          }
        } else {
          // Check if ability has damage effects (requires hit roll)
          const hasDamageEffect = effects.some(e => e.effectAction === 'damage');
          let abilityHit = true;
          
          if (hasDamageEffect) {
            const { hitResult } = this.rollAttack(attacker, defender, debugLog);
            abilityHit = hitResult;
            hit = hitResult;
            
            if (!abilityHit) {
              debugLog.push(`  ${ability.name} missed!`);
            }
          } else {
            // Heals and buffs always succeed
            hit = true;
          }
          
          // Process each effect if ability hit (or doesn't need to hit)
          if (abilityHit) {
            for (const effect of effects) {
              const target = effect.target === 'self' ? attacker : defender;
              debugLog.push(`  Effect: ${effect.effectAction} ${effect.effectType} on ${target.name}`);
              
              if (effect.effectAction === 'damage') {
                // DAMAGE EFFECT
                if (effect.effectType === 'hp') {
                  // Calculate damage
                  const baseDamage = Math.floor(Math.random() * (effect.effectMax - effect.effectMin + 1)) + effect.effectMin;
                  const statBuff = ability.type === 'physical' 
                    ? this.getEffectiveStatBuff(attacker, 'strength')
                    : this.getEffectiveStatBuff(attacker, 'intelligence');
                  const statValue = ability.type === 'physical' ? attacker.stats.strength : attacker.stats.intelligence;
                  const damageMultiplier = ability.type === 'physical' 
                    ? Number(this.config.physicalDamageStrengthMultiplier || 0.5)
                    : Number(this.config.magicalDamageIntelligenceMultiplier || 0.5);
                  const modifier = Math.floor((statValue + statBuff) * damageMultiplier);
                  const totalDamage = baseDamage + modifier;
                  damage += totalDamage;
                  
                  target.currentHp = Math.max(0, target.currentHp - totalDamage);
                  debugLog.push(`    HP Damage: ${effect.effectMin}-${effect.effectMax} rolled ${baseDamage} + mod ${modifier} = ${totalDamage}`);
                  debugLog.push(`    ${target.name} HP: ${target.currentHp}/${target.maxHp}`);
                  effectResults.push({
                    targetId: target.id,
                    targetName: target.name,
                    effectType: 'damage',
                    stat: 'hp',
                    value: totalDamage,
                  });
                } else {
                  // Stat debuff (e.g., reduce enemy's strength)
                  const statusEffectDivisor = Number(this.config.statusEffectDivisor || 2);
                  const defaultDuration = Number(this.config.defaultEffectDuration || 2);
                  const debuffValue = -Math.floor((effect.effectMin + effect.effectMax) / statusEffectDivisor);
                  const buff: ActiveEffect = {
                    abilityName: ability.name,
                    effectType: effect.effectType,
                    value: debuffValue,
                    remainingDuration: effect.duration || defaultDuration,
                  };
                  target.activeEffects.push(buff);
                  debugLog.push(`    Debuff: ${effect.effectType} ${debuffValue} for ${effect.duration || defaultDuration} rounds`);
                  effectResults.push({
                    targetId: target.id,
                    targetName: target.name,
                    effectType: 'debuff',
                    stat: effect.effectType,
                    value: debuffValue,
                    duration: effect.duration || 2,
                  });
                }
              } else if (effect.effectAction === 'heal') {
                // HEAL EFFECT
                if (effect.effectType === 'hp') {
                  // HP healing
                  const baseHeal = Math.floor(Math.random() * (effect.effectMax - effect.effectMin + 1)) + effect.effectMin;
                  const intBuff = this.getEffectiveStatBuff(attacker, 'intelligence');
                  const healingMultiplier = Number(this.config.healingIntelligenceMultiplier || 0.3);
                  const modifier = Math.floor((attacker.stats.intelligence + intBuff) * healingMultiplier);
                  const healing = baseHeal + modifier;
                  const actualHealing = Math.min(healing, target.maxHp - target.currentHp);
                  target.currentHp = Math.min(target.maxHp, target.currentHp + healing);
                  debugLog.push(`    Heal: ${effect.effectMin}-${effect.effectMax} rolled ${baseHeal} + mod ${modifier} = ${actualHealing} HP`);
                  debugLog.push(`    ${target.name} HP: ${target.currentHp}/${target.maxHp}`);
                  effectResults.push({
                    targetId: target.id,
                    targetName: target.name,
                    effectType: 'heal',
                    stat: 'hp',
                    value: actualHealing,
                  });
                } else {
                  // Stat buff (e.g., Roar buffing accuracy)
                  const statusEffectDivisor = Number(this.config.statusEffectDivisor || 2);
                  const defaultDuration = Number(this.config.defaultEffectDuration || 2);
                  const buffValue = Math.floor((effect.effectMin + effect.effectMax) / statusEffectDivisor);
                  const buff: ActiveEffect = {
                    abilityName: ability.name,
                    effectType: effect.effectType,
                    value: buffValue,
                    remainingDuration: effect.duration || defaultDuration,
                  };
                  target.activeEffects.push(buff);
                  debugLog.push(`    Buff: ${effect.effectType} +${buffValue} for ${effect.duration || defaultDuration} rounds`);
                  effectResults.push({
                    targetId: target.id,
                    targetName: target.name,
                    effectType: 'buff',
                    stat: effect.effectType,
                    value: buffValue,
                    duration: effect.duration || 2,
                  });
                }
              }
            }
          }
        }
      } else {
        // Fallback to basic attack
        abilityUsed = 'Basic Attack';
        const { hitResult } = this.rollAttack(attacker, defender, debugLog);
        hit = hitResult;
        if (hit) {
          damage = Math.floor(Math.random() * this.config.basicAttackDiceSize) + 1;
          defender.currentHp = Math.max(0, defender.currentHp - damage);
          debugLog.push(`  ${defender.name} takes ${damage} damage (HP: ${defender.currentHp}/${defender.maxHp})`);
          effectResults.push({
            targetId: defender.id,
            targetName: defender.name,
            effectType: 'damage',
            stat: 'hp',
            value: damage,
          });
        } else {
          debugLog.push(`  Attack missed!`);
        }
      }
    }

    const defenderDied = defender.currentHp <= 0;
    if (defenderDied) {
      debugLog.push(`  ${defender.name} has been defeated!`);
    }

    return {
      attackerId: attacker.id,
      attackerName: attacker.name,
      defenderId: defender.id,
      defenderName: defender.name,
      abilityUsed,
      damage,
      hit,
      defenderHpBefore,
      defenderHpAfter: defender.currentHp,
      defenderDied,
      debugLog,
      effectResults,
    };
  }

  /**
   * Roll attack vs defense
   */
  private rollAttack(
    attacker: TeamBattleParticipant,
    defender: TeamBattleParticipant,
    debugLog: string[]
  ): { hitResult: boolean; attackRoll: number; defenseRoll: number } {
    const accuracyBuff = this.getEffectiveStatBuff(attacker, 'accuracy');
    const attackerAwarenessBuff = this.getEffectiveStatBuff(attacker, 'awareness');
    const defenderAwarenessBuff = this.getEffectiveStatBuff(defender, 'awareness');
    const xFactorBuff = this.getEffectiveStatBuff(defender, 'xFactor');

    const attackDice = Math.floor(Math.random() * this.config.attackDiceSize) + 1;
    const defenseDice = Math.floor(Math.random() * this.config.defenseDiceSize) + 1;

    const accMultiplier = Number(this.config.accuracyMultiplier || 2);
    
    // AttackRoll = dX + (AccMult × (Accuracy + AccBuff)) + (Awareness + AwrBuff)
    const totalAttack = attackDice + 
      (accMultiplier * (attacker.stats.accuracy + accuracyBuff)) + 
      (attacker.stats.awareness + attackerAwarenessBuff);
    
    // DefenseRoll = dX + (Awareness + AwrBuff) + (XFactor + XBuff)
    const totalDefense = defenseDice + 
      (defender.stats.awareness + defenderAwarenessBuff) + 
      (defender.stats.xFactor + xFactorBuff);

    debugLog.push(`  Attack: d${this.config.attackDiceSize}(${attackDice}) + ${accMultiplier}×(Acc ${attacker.stats.accuracy}+${accuracyBuff}) + (Awr ${attacker.stats.awareness}+${attackerAwarenessBuff}) = ${totalAttack}`);
    debugLog.push(`  Defense: d${this.config.defenseDiceSize}(${defenseDice}) + (Awr ${defender.stats.awareness}+${defenderAwarenessBuff}) + (XF ${defender.stats.xFactor}+${xFactorBuff}) = ${totalDefense}`);

    const hitResult = totalAttack >= totalDefense;
    debugLog.push(`  Result: ${hitResult ? 'HIT' : 'MISS'}`);

    return { hitResult, attackRoll: attackDice, defenseRoll: defenseDice };
  }

  /**
   * Get effective stat buff from active effects
   */
  private getEffectiveStatBuff(participant: TeamBattleParticipant, stat: string): number {
    return participant.activeEffects
      .filter(e => e.effectType === stat)
      .reduce((sum, e) => sum + e.value, 0);
  }

  /**
   * Process end of round effects (duration decrement)
   */
  private processEndOfRoundEffects(participant: TeamBattleParticipant): void {
    participant.activeEffects = participant.activeEffects.filter(effect => {
      effect.remainingDuration--;
      return effect.remainingDuration > 0;
    });
  }

  /**
   * Calculate comprehensive stats for a side
   */
  private calculateSideStats(side: 1 | 2): SideStats {
    const stats: SideStats = {
      totalDamageDealt: 0,
      totalDamageReceived: 0,
      totalKills: 0,
      totalDeaths: 0,
      totalHealingDone: 0,
      totalHealingReceived: 0,
      totalBuffsApplied: 0,
      totalDebuffsApplied: 0,
      totalHitsLanded: 0,
      totalAttacksMissed: 0,
      totalAttacksDodged: 0,
      survivors: 0,
      totalRoundsParticipated: 0,
      totalGearTriggers: 0,
    };

    const sideParticipants = side === 1 ? this.state.side1 : this.state.side2;
    const opposingSide = side === 1 ? 2 : 1;
    
    for (const p of sideParticipants) {
      if (p.isAlive) stats.survivors++;
      else stats.totalDeaths++;
    }

    // Track participation per participant per round
    const participantRounds = new Map<string, Set<number>>();
    for (const p of sideParticipants) {
      participantRounds.set(p.id, new Set());
    }

    // Calculate from round logs
    for (const roundLog of this.state.roundLogs) {
      for (const action of roundLog.actions) {
        const attacker = this.state.allParticipants.get(action.attackerId);
        const defender = this.state.allParticipants.get(action.defenderId);
        
        if (attacker && attacker.side === side) {
          // Track attacker stats
          stats.totalDamageDealt += action.damage;
          if (action.defenderDied) stats.totalKills++;
          if (action.hit) stats.totalHitsLanded++;
          else stats.totalAttacksMissed++;
          
          // Track round participation
          participantRounds.get(action.attackerId)?.add(roundLog.roundNumber);
          
          // Track effect results
          if (action.effectResults) {
            for (const effect of action.effectResults) {
              if (effect.effectType === 'heal') {
                stats.totalHealingDone += effect.value;
              } else if (effect.effectType === 'buff') {
                stats.totalBuffsApplied++;
              } else if (effect.effectType === 'debuff') {
                stats.totalDebuffsApplied++;
              }
            }
          }
        }
        
        if (defender && defender.side === side) {
          // Track defender stats
          stats.totalDamageReceived += action.damage;
          if (!action.hit) stats.totalAttacksDodged++;
          
          // Track round participation
          participantRounds.get(action.defenderId)?.add(roundLog.roundNumber);
          
          // Track healing received
          if (action.effectResults) {
            for (const effect of action.effectResults) {
              if (effect.effectType === 'heal' && effect.targetId === defender.id) {
                stats.totalHealingReceived += effect.value;
              }
            }
          }
        }
      }
    }

    // Sum up rounds participated
    for (const rounds of participantRounds.values()) {
      stats.totalRoundsParticipated += rounds.size;
    }

    return stats;
  }

  /**
   * Calculate per-participant battle stats for scoring
   */
  private calculateParticipantStats(): ParticipantBattleStats[] {
    const statsMap = new Map<string, ParticipantBattleStats>();

    // Initialize all participants
    for (const [id, p] of this.state.allParticipants) {
      statsMap.set(id, {
        participantId: id,
        sourceId: p.sourceId,
        sourceType: p.sourceType,
        name: p.name,
        side: p.side,
        damageDealt: 0,
        damageReceived: 0,
        kills: 0,
        deaths: p.isAlive ? 0 : 1,
        healingDone: 0,
        healingReceived: 0,
        buffsApplied: 0,
        debuffsApplied: 0,
        hitsLanded: 0,
        attacksMissed: 0,
        attacksDodged: 0,
        survived: p.isAlive,
        roundsParticipated: 0,
        gearTriggers: 0,
      });
    }

    // Track rounds participated per participant
    const roundsActive = new Map<string, Set<number>>();
    for (const id of statsMap.keys()) {
      roundsActive.set(id, new Set());
    }

    // Process round logs
    for (const roundLog of this.state.roundLogs) {
      for (const action of roundLog.actions) {
        const attackerStats = statsMap.get(action.attackerId);
        const defenderStats = statsMap.get(action.defenderId);

        if (attackerStats) {
          attackerStats.damageDealt += action.damage;
          if (action.defenderDied) attackerStats.kills++;
          if (action.hit) attackerStats.hitsLanded++;
          else attackerStats.attacksMissed++;
          
          roundsActive.get(action.attackerId)?.add(roundLog.roundNumber);

          // Process effect results
          if (action.effectResults) {
            for (const effect of action.effectResults) {
              if (effect.effectType === 'heal') {
                attackerStats.healingDone += effect.value;
                // Also track healing received for target
                const targetStats = statsMap.get(effect.targetId);
                if (targetStats) {
                  targetStats.healingReceived += effect.value;
                }
              } else if (effect.effectType === 'buff') {
                attackerStats.buffsApplied++;
              } else if (effect.effectType === 'debuff') {
                attackerStats.debuffsApplied++;
              }
            }
          }
        }

        if (defenderStats) {
          defenderStats.damageReceived += action.damage;
          if (!action.hit) defenderStats.attacksDodged++;
          roundsActive.get(action.defenderId)?.add(roundLog.roundNumber);
        }
      }
    }

    // Apply rounds participated
    for (const [id, rounds] of roundsActive) {
      const stats = statsMap.get(id);
      if (stats) {
        stats.roundsParticipated = rounds.size;
      }
    }

    return Array.from(statsMap.values());
  }

  /**
   * Create a TeamBattleParticipant from a character or NPC
   */
  static createParticipant(
    source: { id: number; name: string; portrait?: string | null; maxHp: number; strength: number; intelligence: number; awareness: number; speed: number; charisma: number; accuracy: number; xFactor: number; constitution: number; abilities?: any },
    sourceType: 'character' | 'npc',
    side: 1 | 2,
    index: number
  ): TeamBattleParticipant {
    return {
      id: `${sourceType}-${source.id}-${side}-${index}`,
      sourceId: source.id,
      sourceType,
      side,
      name: source.name,
      portrait: source.portrait || null,
      currentHp: source.maxHp,
      maxHp: source.maxHp,
      stats: {
        strength: source.strength,
        intelligence: source.intelligence,
        awareness: source.awareness,
        speed: source.speed,
        charisma: source.charisma,
        accuracy: source.accuracy,
        xFactor: source.xFactor,
        constitution: source.constitution,
      },
      abilities: Array.isArray(source.abilities)
        ? (source.abilities as any[]).map(id => typeof id === 'string' ? parseInt(id, 10) : id)
        : [],
      activeEffects: [],
      isAlive: true,
      matchedWith: null,
    };
  }
}
