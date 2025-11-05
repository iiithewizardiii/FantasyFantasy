import { db } from "./db";
import { abilities, abilityEffects, characters, npcs } from "@shared/schema";
import { eq } from "drizzle-orm";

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
    };

    return battleState;
  }

  /**
   * Execute a combat round
   * Player chooses ability, NPC auto-selects
   */
  static async executeRound(
    battleState: RPGBattleState,
    playerAbilityId: number
  ): Promise<RoundResult> {
    const events: CombatEvent[] = [];

    // Step 1: Process active effects - decrease durations, remove expired
    this.processEffectDurations(battleState.player, events);
    this.processEffectDurations(battleState.npc, events);

    // Step 2: Determine initiative
    const { playerFirst } = this.rollInitiative(battleState.player, battleState.npc);

    // Step 3: Execute actions in initiative order
    if (playerFirst) {
      // Player acts first
      await this.executeAction(battleState.player, battleState.npc, playerAbilityId, events);
      
      // Check if NPC is still alive
      if (battleState.npc.currentHp > 0) {
        // NPC acts second
        const npcAbilityId = this.selectNPCAbility(battleState.npc);
        await this.executeAction(battleState.npc, battleState.player, npcAbilityId, events);
      }
    } else {
      // NPC acts first
      const npcAbilityId = this.selectNPCAbility(battleState.npc);
      await this.executeAction(battleState.npc, battleState.player, npcAbilityId, events);
      
      // Check if player is still alive
      if (battleState.player.currentHp > 0) {
        // Player acts second
        await this.executeAction(battleState.player, battleState.npc, playerAbilityId, events);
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

    // Increment round
    battleState.currentRound++;

    return {
      playerHp: battleState.player.currentHp,
      npcHp: battleState.npc.currentHp,
      playerEffects: [...battleState.player.activeEffects],
      npcEffects: [...battleState.npc.activeEffects],
      events,
      isComplete,
      winnerId,
    };
  }

  /**
   * Process effect durations at start of round
   */
  private static processEffectDurations(
    participant: BattleParticipant,
    events: CombatEvent[]
  ): void {
    const stillActive: ActiveEffect[] = [];

    for (const effect of participant.activeEffects) {
      effect.remainingDuration--;

      if (effect.remainingDuration <= 0) {
        events.push({
          type: 'effect_expired',
          message: `${participant.name}'s ${effect.abilityName} effect has expired`,
          actorName: participant.name,
        });
      } else {
        stillActive.push(effect);
      }
    }

    participant.activeEffects = stillActive;
  }

  /**
   * Roll initiative to determine action order
   */
  private static rollInitiative(
    player: BattleParticipant,
    npc: BattleParticipant
  ): { playerFirst: boolean } {
    const playerSpeedBuff = this.getEffectiveStatBuff(player, 'speed');
    const npcSpeedBuff = this.getEffectiveStatBuff(npc, 'speed');

    const playerInitiative = Math.floor(Math.random() * 50) + 1 + player.stats.speed + playerSpeedBuff;
    const npcInitiative = Math.floor(Math.random() * 50) + 1 + npc.stats.speed + npcSpeedBuff;

    return { playerFirst: playerInitiative >= npcInitiative };
  }

  /**
   * Execute an action (ability use)
   */
  private static async executeAction(
    attacker: BattleParticipant,
    defender: BattleParticipant,
    abilityId: number | null,
    events: CombatEvent[]
  ): Promise<void> {
    // If no ability (NPC with no abilities), use basic attack
    if (abilityId === null) {
      const hit = this.rollAttack(attacker, defender);
      
      if (hit) {
        // Basic attack: 1-6 damage + strength modifier
        const baseDamage = Math.floor(Math.random() * 6) + 1;
        const strengthBuff = this.getEffectiveStatBuff(attacker, 'strength');
        const damage = baseDamage + Math.floor((attacker.stats.strength + strengthBuff) * 0.1);
        defender.currentHp = Math.max(0, defender.currentHp - damage);
        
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
      events.push({
        type: 'miss',
        message: `${attacker.name} tried to use an unknown ability!`,
        actorName: attacker.name,
      });
      return;
    }

    // Get ability effects
    const effects = await db.query.abilityEffects.findMany({
      where: eq(abilityEffects.abilityId, ability.id),
    });

    if (effects.length === 0) {
      events.push({
        type: 'miss',
        message: `${attacker.name} uses ${ability.name} but nothing happens!`,
        actorName: attacker.name,
      });
      return;
    }

    // Process each effect
    for (const effect of effects) {
      const target = effect.target === 'self' ? attacker : defender;

      if (effect.effectAction === 'damage') {
        // DAMAGE ABILITY
        const hit = this.rollAttack(attacker, defender);

        if (hit) {
          const damage = this.calculateDamage(attacker, effect, ability.type);
          target.currentHp = Math.max(0, target.currentHp - damage);

          events.push({
            type: 'damage',
            message: `${attacker.name} uses ${ability.name} on ${target.name} for ${damage} damage!`,
            actorName: attacker.name,
            targetName: target.name,
            value: damage,
          });

          // Apply duration effect if > 1
          if (effect.duration > 1) {
            const buff: ActiveEffect = {
              abilityName: ability.name,
              effectType: effect.effectType,
              value: Math.floor((effect.effectMin + effect.effectMax) / 4), // 25% per turn
              remainingDuration: effect.duration - 1,
            };
            target.activeEffects.push(buff);

            events.push({
              type: 'effect_applied',
              message: `${target.name} is affected by ${ability.name} for ${effect.duration - 1} more rounds`,
              targetName: target.name,
            });
          }
        } else {
          events.push({
            type: 'miss',
            message: `${attacker.name}'s ${ability.name} missed ${target.name}!`,
            actorName: attacker.name,
            targetName: target.name,
          });
        }
      } else if (effect.effectAction === 'heal') {
        // HEALING ABILITY (always hits)
        const healing = this.calculateHealing(attacker, effect);
        const actualHealing = Math.min(healing, target.maxHp - target.currentHp);
        target.currentHp = Math.min(target.maxHp, target.currentHp + healing);

        events.push({
          type: 'heal',
          message: `${attacker.name} uses ${ability.name} to heal ${target.name} for ${actualHealing} HP!`,
          actorName: attacker.name,
          targetName: target.name,
          value: actualHealing,
        });

        // Apply duration effect if > 1
        if (effect.duration > 1) {
          const buff: ActiveEffect = {
            abilityName: ability.name,
            effectType: effect.effectType,
            value: Math.floor((effect.effectMin + effect.effectMax) / 4),
            remainingDuration: effect.duration - 1,
          };
          target.activeEffects.push(buff);

          events.push({
            type: 'effect_applied',
            message: `${target.name} receives ${ability.name} buff for ${effect.duration - 1} more rounds`,
            targetName: target.name,
          });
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
  private static rollAttack(attacker: BattleParticipant, defender: BattleParticipant): boolean {
    const accuracyBuff = this.getEffectiveStatBuff(attacker, 'accuracy');
    const awarenessBuff = this.getEffectiveStatBuff(defender, 'awareness');

    // Attack roll: Random(1-100) + (2 × (accuracy + accuracyBuff)) + awareness
    const attackRoll = Math.floor(Math.random() * 100) + 1 + 
      (2 * (attacker.stats.accuracy + accuracyBuff)) + 
      attacker.stats.awareness;

    // Defense roll: Random(1-100) + (awareness + awarenessBuff) + xFactor
    const defenseRoll = Math.floor(Math.random() * 100) + 1 + 
      (defender.stats.awareness + awarenessBuff) + 
      defender.stats.xFactor;

    return attackRoll > defenseRoll;
  }

  /**
   * Calculate damage (FantasyBattleCore formula)
   */
  private static calculateDamage(
    attacker: BattleParticipant,
    effect: any,
    abilityType: 'melee' | 'ranged'
  ): number {
    const baseDamage = Math.floor(Math.random() * (effect.effectMax - effect.effectMin + 1)) + effect.effectMin;

    if (abilityType === 'melee') {
      const strengthBuff = this.getEffectiveStatBuff(attacker, 'strength');
      return baseDamage + Math.floor((attacker.stats.strength + strengthBuff) * 0.2);
    } else {
      const intelligenceBuff = this.getEffectiveStatBuff(attacker, 'intelligence');
      return baseDamage + Math.floor((attacker.stats.intelligence + intelligenceBuff) * 0.2);
    }
  }

  /**
   * Calculate healing (FantasyBattleCore formula)
   */
  private static calculateHealing(attacker: BattleParticipant, effect: any): number {
    const baseHeal = Math.floor(Math.random() * (effect.effectMax - effect.effectMin + 1)) + effect.effectMin;
    const intelligenceBuff = this.getEffectiveStatBuff(attacker, 'intelligence');
    return baseHeal + Math.round((attacker.stats.intelligence + intelligenceBuff) * 0.2);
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
}
