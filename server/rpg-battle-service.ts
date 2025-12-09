import { db } from "./db";
import { abilities, abilityEffects, characters, npcs, type BattleConfig } from "@shared/schema";
import { eq } from "drizzle-orm";
import { storage } from "./storage";

// Active Effect Interface (buffs/debuffs with duration)
export interface ActiveEffect {
  abilityName: string;
  effectType: string; // stat name being affected
  value: number; // buff/debuff value
  remainingDuration: number; // rounds remaining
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
  type: 'damage' | 'heal' | 'miss' | 'effect_applied' | 'effect_expired' | 'victory' | 'defeat';
  message: string;
  actorName?: string;
  targetName?: string;
  value?: number;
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

export class RPGBattleService {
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
    
    // Convert states to BattleParticipant format
    const leftParticipant: BattleParticipant = {
      id: 'left',
      characterId: 0,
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
    };
    
    const rightParticipant: BattleParticipant = {
      id: 'right',
      characterId: 0,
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
