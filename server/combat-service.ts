import { db } from "./db";
import { 
  characters, 
  npcs, 
  abilities, 
  abilityEffects,
  playerProgress,
  gameCombatLogs
} from "@shared/schema";
import { eq, and } from "drizzle-orm";
import { GearAggregationService } from "./gear-aggregation-service";

// Combat types
export interface Combatant {
  id: string; // 'player-{id}' or 'enemy-{id}'
  entityId: number;
  entityType: 'player' | 'enemy';
  name: string;
  position: number; // 0-5
  portrait?: string | null; // character/NPC portrait
  
  // Base stats
  baseStats: {
    maxHp: number;
    strength: number;
    intelligence: number;
    awareness: number;
    speed: number;
    charisma: number;
    accuracy: number;
    xFactor: number;
    constitution: number;
  };
  
  // Current state
  currentHp: number;
  initiative: number;
  actionPoints: number;
  
  // Abilities and traits
  abilities: number[]; // ability IDs
  traits: string[]; // trait names
  
  // Active status effects
  statusEffects: StatusEffect[];
}

export interface StatusEffect {
  id: string;
  sourceId: string; // combatant id that applied it
  abilityName: string;
  effectType: 'strength' | 'intelligence' | 'awareness' | 'speed' | 'charisma' | 'accuracy' | 'xFactor' | 'constitution' | 'hp';
  effectAction: 'heal' | 'damage';
  magnitude: number; // current effect value
  remainingDuration: number; // turns remaining
  tickTiming: 'start' | 'end'; // when effect triggers
  target: 'enemy' | 'self' | 'party';
}

export interface CombatState {
  id: string;
  encounterId: number;
  round: number;
  turn: number;
  phase: 'player' | 'enemy' | 'victory' | 'defeat';
  
  playerFormation: (Combatant | null)[];
  enemyFormation: (Combatant | null)[];
  
  turnOrder: string[]; // combatant ids in initiative order
  currentActorId: string;
  
  log: CombatLogEntry[];
}

export interface CombatLogEntry {
  turn: number;
  actorId: string;
  actorName: string;
  actionType: string;
  targetId?: string;
  targetName?: string;
  damage?: number;
  healing?: number;
  effectApplied?: string;
  message: string;
}

export interface CombatAction {
  type: 'ability' | 'move' | 'pass';
  abilityId?: number;
  targetId?: string;
  newPosition?: number;
}

export class CombatService {
  /**
   * Initialize combat from encounter
   */
  static async initializeCombat(encounterId: number, playerId: number): Promise<CombatState> {
    // Get encounter details with enemies
    const { gameEncounters, gameEncounterEnemies } = await import("@shared/schema");
    
    const encounter = await db.query.gameEncounters.findFirst({
      where: eq(gameEncounters.id, encounterId),
    });
    
    if (!encounter) {
      throw new Error("Encounter not found");
    }
    
    // Get player character with enhanced stats (base stats + equipped gear bonuses)
    const playerWithGear = await GearAggregationService.getCharacterEnhancedStats(playerId);
    const player = playerWithGear.character;
    const enhancedStats = playerWithGear.totalStats;
    
    // Get enemies for this encounter
    const encounterEnemies = await db.query.gameEncounterEnemies.findMany({
      where: eq(gameEncounterEnemies.encounterId, encounterId),
    });
    
    // Load enemy NPCs
    const enemies = await Promise.all(
      encounterEnemies.map(async (ee) => {
        const enemy = await db.query.npcs.findFirst({
          where: eq(npcs.id, ee.npcId),
        });
        if (!enemy) throw new Error(`Enemy NPC ${ee.npcId} not found`);
        return { ...enemy, position: ee.position };
      })
    );
    
    // Create player combatant using enhanced stats
    const playerCombatant: Combatant = {
      id: `player-${player.id}`,
      entityId: player.id,
      entityType: 'player',
      name: player.name,
      position: 2, // center position
      portrait: player.portrait,
      baseStats: {
        maxHp: enhancedStats.hp,
        strength: enhancedStats.strength,
        intelligence: enhancedStats.intelligence,
        awareness: enhancedStats.awareness,
        speed: enhancedStats.speed,
        charisma: enhancedStats.charisma,
        accuracy: enhancedStats.accuracy,
        xFactor: enhancedStats.xFactor,
        constitution: enhancedStats.constitution,
      },
      currentHp: player.currentHp,
      initiative: this.calculateInitiative(enhancedStats.speed, enhancedStats.awareness),
      actionPoints: 2,
      abilities: Array.isArray(player.abilities) 
        ? (player.abilities as any[]).map(id => typeof id === 'string' ? parseInt(id, 10) : id).filter(id => !isNaN(id))
        : [],
      traits: (player.traits as string[]) || [],
      statusEffects: [],
    };
    
    // Create enemy combatants
    const enemyCombatants: Combatant[] = enemies.map((enemy, index) => ({
      id: `enemy-${enemy.id}-${index}`,
      entityId: enemy.id!,
      entityType: 'enemy',
      name: enemy.name!,
      position: enemy.position || 0,
      portrait: enemy.portrait,
      baseStats: {
        maxHp: enemy.maxHp!,
        strength: enemy.strength!,
        intelligence: enemy.intelligence!,
        awareness: enemy.awareness!,
        speed: enemy.speed!,
        charisma: enemy.charisma!,
        accuracy: enemy.accuracy!,
        xFactor: enemy.xFactor!,
        constitution: enemy.constitution!,
      },
      currentHp: enemy.currentHp!,
      initiative: this.calculateInitiative(enemy.speed!, enemy.awareness!),
      actionPoints: 2,
      abilities: Array.isArray(enemy.abilities)
        ? (enemy.abilities as any[]).map(id => typeof id === 'string' ? parseInt(id, 10) : id).filter(id => !isNaN(id))
        : [],
      traits: (enemy.traits as string[]) || [],
      statusEffects: [],
    }));
    
    // Create formations
    const playerFormation: (Combatant | null)[] = new Array(6).fill(null);
    playerFormation[playerCombatant.position] = playerCombatant;
    
    const enemyFormation: (Combatant | null)[] = new Array(6).fill(null);
    enemyCombatants.forEach((enemy) => {
      enemyFormation[enemy.position] = enemy;
    });
    
    // Calculate turn order
    const allCombatants = [playerCombatant, ...enemyCombatants];
    const turnOrder = allCombatants
      .sort((a, b) => b.initiative - a.initiative)
      .map((c) => c.id);
    
    const combatState: CombatState = {
      id: `combat-${encounterId}-${Date.now()}`,
      encounterId,
      round: 1,
      turn: 1,
      phase: turnOrder[0].startsWith('player') ? 'player' : 'enemy',
      playerFormation,
      enemyFormation,
      turnOrder,
      currentActorId: turnOrder[0],
      log: [{
        turn: 0,
        actorId: 'system',
        actorName: 'System',
        actionType: 'start',
        message: 'Combat begins!',
      }],
    };
    
    return combatState;
  }
  
  /**
   * Calculate initiative based on speed and awareness
   */
  static calculateInitiative(speed: number, awareness: number): number {
    const base = speed * 10;
    const bonus = awareness;
    const randomness = Math.floor(Math.random() * 10);
    return base + bonus + randomness;
  }
  
  /**
   * Execute combat action
   */
  static async executeAction(
    combatState: CombatState,
    action: CombatAction
  ): Promise<CombatState> {
    const newState = { ...combatState };
    const actor = this.getCombatant(combatState, combatState.currentActorId);
    
    if (!actor) {
      throw new Error("Current actor not found");
    }
    
    if (action.type === 'ability' && action.abilityId && action.targetId) {
      // Execute ability
      await this.executeAbility(newState, actor, action.abilityId, action.targetId);
    } else if (action.type === 'move' && action.newPosition !== undefined) {
      // Move to new position
      this.moveCombatant(newState, actor.id, action.newPosition);
    } else if (action.type === 'pass') {
      // Pass turn
      newState.log.push({
        turn: newState.turn,
        actorId: actor.id,
        actorName: actor.name,
        actionType: 'pass',
        message: `${actor.name} passes their turn.`,
      });
    }
    
    // Process end-of-turn effects
    this.processEndOfTurnEffects(newState, actor.id);
    
    // Advance turn
    this.advanceTurn(newState);
    
    // Check victory/defeat
    this.checkCombatEnd(newState);
    
    return newState;
  }
  
  /**
   * Execute ability on target
   */
  static async executeAbility(
    combatState: CombatState,
    actor: Combatant,
    abilityId: number,
    targetId: string
  ): Promise<void> {
    // OWNERSHIP VALIDATION: Verify actor owns this ability
    if (!actor.abilities.includes(abilityId)) {
      throw new Error(`Actor ${actor.name} does not own ability ${abilityId}`);
    }
    
    // Get ability details
    const ability = await db.query.abilities.findFirst({
      where: eq(abilities.id, abilityId),
    });
    
    if (!ability) {
      throw new Error(`Ability ${abilityId} not found`);
    }
    
    // Get ability effects
    const effects = await db.query.abilityEffects.findMany({
      where: eq(abilityEffects.abilityId, ability.id),
    });
    
    if (effects.length === 0) {
      // Ability has no effects, log and skip
      combatState.log.push({
        turn: combatState.turn,
        actorId: actor.id,
        actorName: actor.name,
        actionType: 'ability',
        message: `${actor.name} uses ${ability.name} but nothing happens.`,
      });
      return;
    }
    
    const target = this.getCombatant(combatState, targetId);
    if (!target) {
      throw new Error("Target not found");
    }
    
    // Apply each effect
    for (const effect of effects) {
      if (effect.effectAction === 'damage') {
        const damage = this.calculateDamage(actor, target, effect.effectMin, effect.effectMax);
        target.currentHp = Math.max(0, target.currentHp - damage);
        
        combatState.log.push({
          turn: combatState.turn,
          actorId: actor.id,
          actorName: actor.name,
          actionType: 'ability',
          targetId: target.id,
          targetName: target.name,
          damage,
          message: `${actor.name} uses ${ability.name} on ${target.name} for ${damage} damage!`,
        });
        
        // Apply duration effect if > 1
        if (effect.duration > 1) {
          const statusEffect: StatusEffect = {
            id: `${actor.id}-${ability.name}-${Date.now()}`,
            sourceId: actor.id,
            abilityName: ability.name,
            effectType: effect.effectType,
            effectAction: effect.effectAction,
            magnitude: Math.floor((effect.effectMin + effect.effectMax) / 4), // 25% per turn
            remainingDuration: effect.duration - 1,
            tickTiming: 'end',
            target: effect.target,
          };
          target.statusEffects.push(statusEffect);
        }
      } else if (effect.effectAction === 'heal') {
        const healing = this.calculateHealing(actor, effect.effectMin, effect.effectMax);
        target.currentHp = Math.min(target.baseStats.maxHp, target.currentHp + healing);
        
        combatState.log.push({
          turn: combatState.turn,
          actorId: actor.id,
          actorName: actor.name,
          actionType: 'ability',
          targetId: target.id,
          targetName: target.name,
          healing,
          message: `${actor.name} uses ${ability.name} on ${target.name} for ${healing} healing!`,
        });
      }
    }
  }
  
  /**
   * Calculate damage
   */
  static calculateDamage(attacker: Combatant, defender: Combatant, min: number, max: number): number {
    const baseDamage = Math.floor(Math.random() * (max - min + 1)) + min;
    const attackPower = attacker.baseStats.strength + attacker.baseStats.intelligence;
    const defense = defender.baseStats.constitution;
    
    const multiplier = 1 + (attackPower - defense) / 100;
    const finalDamage = Math.max(1, Math.floor(baseDamage * multiplier));
    
    // Crit chance based on accuracy vs awareness
    const critChance = (attacker.baseStats.accuracy - defender.baseStats.awareness) / 100;
    if (Math.random() < Math.max(0.05, Math.min(0.5, critChance))) {
      return Math.floor(finalDamage * 1.5);
    }
    
    return finalDamage;
  }
  
  /**
   * Calculate healing
   */
  static calculateHealing(healer: Combatant, min: number, max: number): number {
    const baseHealing = Math.floor(Math.random() * (max - min + 1)) + min;
    const healingPower = healer.baseStats.intelligence + healer.baseStats.charisma;
    const multiplier = 1 + healingPower / 100;
    
    return Math.floor(baseHealing * multiplier);
  }
  
  /**
   * Move combatant to new position
   */
  static moveCombatant(combatState: CombatState, combatantId: string, newPosition: number): void {
    const combatant = this.getCombatant(combatState, combatantId);
    if (!combatant) return;
    
    const isPlayer = combatantId.startsWith('player');
    const formation = isPlayer ? combatState.playerFormation : combatState.enemyFormation;
    
    // Clear old position
    formation[combatant.position] = null;
    
    // Move to new position
    combatant.position = newPosition;
    formation[newPosition] = combatant;
    
    combatState.log.push({
      turn: combatState.turn,
      actorId: combatant.id,
      actorName: combatant.name,
      actionType: 'move',
      message: `${combatant.name} moves to position ${newPosition}.`,
    });
  }
  
  /**
   * Process end-of-turn effects (status effects)
   */
  static processEndOfTurnEffects(combatState: CombatState, actorId: string): void {
    const actor = this.getCombatant(combatState, actorId);
    if (!actor) return;
    
    // Process status effects
    actor.statusEffects = actor.statusEffects.filter((effect) => {
      if (effect.tickTiming === 'end') {
        if (effect.effectAction === 'damage') {
          actor.currentHp = Math.max(0, actor.currentHp - effect.magnitude);
          combatState.log.push({
            turn: combatState.turn,
            actorId: actor.id,
            actorName: actor.name,
            actionType: 'status',
            damage: effect.magnitude,
            effectApplied: effect.abilityName,
            message: `${actor.name} takes ${effect.magnitude} damage from ${effect.abilityName}!`,
          });
        } else if (effect.effectAction === 'heal') {
          const healing = Math.min(effect.magnitude, actor.baseStats.maxHp - actor.currentHp);
          actor.currentHp += healing;
          combatState.log.push({
            turn: combatState.turn,
            actorId: actor.id,
            actorName: actor.name,
            actionType: 'status',
            healing,
            effectApplied: effect.abilityName,
            message: `${actor.name} heals ${healing} HP from ${effect.abilityName}!`,
          });
        }
      }
      
      effect.remainingDuration--;
      return effect.remainingDuration > 0;
    });
  }
  
  /**
   * Advance to next turn
   */
  static advanceTurn(combatState: CombatState): void {
    const currentIndex = combatState.turnOrder.indexOf(combatState.currentActorId);
    let nextIndex = (currentIndex + 1) % combatState.turnOrder.length;
    
    // Skip dead combatants
    let attempts = 0;
    while (attempts < combatState.turnOrder.length) {
      const nextId = combatState.turnOrder[nextIndex];
      const nextCombatant = this.getCombatant(combatState, nextId);
      
      if (nextCombatant && nextCombatant.currentHp > 0) {
        combatState.currentActorId = nextId;
        combatState.phase = nextId.startsWith('player') ? 'player' : 'enemy';
        
        // New round if we've cycled through all
        if (nextIndex === 0) {
          combatState.round++;
        }
        
        combatState.turn++;
        return;
      }
      
      nextIndex = (nextIndex + 1) % combatState.turnOrder.length;
      attempts++;
    }
  }
  
  /**
   * Check if combat has ended
   */
  static checkCombatEnd(combatState: CombatState): void {
    const playersAlive = combatState.playerFormation.some((c) => c && c.currentHp > 0);
    const enemiesAlive = combatState.enemyFormation.some((c) => c && c.currentHp > 0);
    
    if (!playersAlive) {
      combatState.phase = 'defeat';
      combatState.log.push({
        turn: combatState.turn,
        actorId: 'system',
        actorName: 'System',
        actionType: 'end',
        message: 'Defeat! All players have fallen.',
      });
    } else if (!enemiesAlive) {
      combatState.phase = 'victory';
      combatState.log.push({
        turn: combatState.turn,
        actorId: 'system',
        actorName: 'System',
        actionType: 'end',
        message: 'Victory! All enemies have been defeated!',
      });
    }
  }
  
  /**
   * Get combatant by ID
   */
  static getCombatant(combatState: CombatState, combatantId: string): Combatant | null {
    const isPlayer = combatantId.startsWith('player');
    const formation = isPlayer ? combatState.playerFormation : combatState.enemyFormation;
    
    return formation.find((c) => c && c.id === combatantId) || null;
  }
  
  /**
   * Get available abilities for combatant
   */
  static async getAvailableAbilities(combatantId: string): Promise<any[]> {
    // Extract entity ID from combatant ID
    const [type, idStr] = combatantId.split('-');
    const entityId = parseInt(idStr);
    
    if (type === 'player') {
      const character = await db.query.characters.findFirst({
        where: eq(characters.id, entityId),
      });
      
      if (!character) return [];
      
      const abilityIds = (character.abilities as number[]) || [];
      const abilityList = await Promise.all(
        abilityIds.map(async (id): Promise<any> => {
          const ability = await db.query.abilities.findFirst({
            where: eq(abilities.id, id),
          });
          return ability;
        })
      );
      // Filter out any null/undefined abilities
      return abilityList.filter((ability: any) => ability != null);
    } else {
      const npc = await db.query.npcs.findFirst({
        where: eq(npcs.id, entityId),
      });
      
      if (!npc) return [];
      
      const abilityIds = Array.isArray(npc.abilities)
        ? (npc.abilities as any[]).map(id => typeof id === 'string' ? parseInt(id, 10) : id).filter(id => !isNaN(id))
        : [];
      const abilityList = await Promise.all(
        abilityIds.map(async (id): Promise<any> => {
          const ability = await db.query.abilities.findFirst({
            where: eq(abilities.id, id),
          });
          return ability;
        })
      );
      // Filter out any null/undefined abilities
      return abilityList.filter((ability: any) => ability != null);
    }
  }
  
  /**
   * AI decision making for enemy turns
   */
  static async makeAIDecision(combatState: CombatState, enemyId: string): Promise<CombatAction> {
    const enemy = this.getCombatant(combatState, enemyId);
    if (!enemy) {
      return { type: 'pass' };
    }
    
    const availableAbilities = await this.getAvailableAbilities(enemyId);
    
    if (availableAbilities.length === 0) {
      return { type: 'pass' };
    }
    
    // Simple AI: pick random ability and target lowest HP player
    const randomAbility = availableAbilities[Math.floor(Math.random() * availableAbilities.length)];
    
    const alivePlayers = combatState.playerFormation.filter((c) => c && c.currentHp > 0);
    if (alivePlayers.length === 0) {
      return { type: 'pass' };
    }
    
    const target = alivePlayers.reduce((prev, curr) => {
      if (!prev || !curr) return prev || curr;
      return (curr.currentHp < prev.currentHp) ? curr : prev;
    });
    
    if (!target) {
      return { type: 'pass' };
    }
    
    return {
      type: 'ability',
      abilityId: randomAbility.id,
      targetId: target.id,
    };
  }
}
