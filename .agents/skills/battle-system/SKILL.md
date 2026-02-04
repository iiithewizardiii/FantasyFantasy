---
name: battle-system
description: Reference guide for Fantasy Fantasy's main Battle System. Use when modifying scenarios, combat mechanics, scoring formulas, or battle-related features. Covers architecture, key files, and conventions.
---

# Battle System Reference

The main Battle System handles competitive scenarios (PVP, PVE, Trait-based) with character/NPC combat, scoring, and season integration.

## Architecture Overview

### Core Components

| Component | File | Purpose |
|-----------|------|---------|
| Scenario Execution | `server/scenario-execution-service.ts` | Main orchestrator - runs scenarios, tracks results, handles scoring |
| Team Battle Runner | `server/rpg-battle-service.ts` | Combat engine - damage calculations, turn order, abilities |
| Scheduled Scenarios | `server/scheduled-scenario-service.ts` | Cron service for auto-running scenarios as events |
| Scoring System | `server/storage.ts` (scoring methods) | Points calculation based on configurable scoring entries |

### Key Database Tables (shared/schema.ts)

- `scenarios` - Scenario definitions (type: pvp/pve/trait, config JSONB)
- `scoringEntries` - Point values per action (kill, damage, healing, etc.)
- `scenarioBattleConfig` - Global battle math settings (damage formulas, HP scaling)
- `scenarioExecutions` - Historical record of all scenario runs
- `seasonScoreEvents` / `seasonCharacterScores` - Season leaderboard integration

### Frontend Pages

- `/scenarios` - Player view of scenarios and execution (`client/src/pages/scenarios.tsx`)
- `/admin/battles` - Scenario management (`client/src/pages/admin/battles.tsx`)
- `/admin/battle-tester` - Live battle simulation tool (`client/src/pages/admin/battle-tester.tsx`)
- `/admin/scenario-battle-config` - Configure combat math (`client/src/pages/admin/scenario-battle-config.tsx`)
- `/scoring` - Scoring entry management (`client/src/pages/scoring.tsx`)

## Scenario Types

### PVP (Player vs Player)
```typescript
type: 'pvp'
config: {
  selectionMode: 'random' | 'all' | 'specific',
  battleType: 'team' | 'freeForAll',
  randomConfig?: { side1Count, side2Count, ffaCount },
  specificConfig?: { mode: 'faction' | 'characters', side1, side2 }
}
```

### PVE (Player vs Environment)
```typescript
type: 'pve'
config: {
  playerSelection: { mode, randomCount, specificConfig },
  npcSelection: { mode, randomCount, specificConfig: [{ npcId, count }] }
}
```

### Trait Scenarios
Check if characters have specific traits for success/failure outcomes.

## Combat Flow

1. **Initialization**: `ScenarioExecutionService.executeScenario(scenarioId)`
2. **Combatant Selection**: Based on scenario config, selects characters/NPCs
3. **Battle Setup**: Creates `TeamBattleRunner` with participants and scoring entries
4. **Round Execution**: Turn-based combat using initiative (speed-based)
5. **Damage Calculation**: Uses `scenarioBattleConfig` formulas
6. **Scoring**: Points assigned per action using `scoringEntries`
7. **Result Recording**: Saved to `scenarioExecutions` table
8. **Season Integration**: If event-type, updates `seasonCharacterScores`

## Key Interfaces

```typescript
// Combat participant
interface ScenarioCombatant {
  id: number;
  name: string;
  type: 'character' | 'npc';
  side: 0 | 1 | 2;  // 0=FFA, 1/2=teams
  stats: { strength, intelligence, awareness, speed, charisma, accuracy, xFactor, constitution };
  abilities: number[];
}

// Execution result
interface ScenarioExecutionResult {
  scenarioId: number;
  side1/side2: ScenarioCombatant[];
  overallWinner: 'side1' | 'side2' | 'tie';
  scoringSummary: ScenarioScoreSummary;
  teamBattleResult?: TeamBattleResult;
}
```

## Scoring System

Scoring entries define points per action:
- `type`: 'damage' | 'kill' | 'healing' | 'survival' | 'round_win'
- `pointsPerUnit`: Points awarded per occurrence/amount
- `context`: 'battle' | 'scenario' | 'all'

Player scores flow to seasons via `seasonCharacterScores` table for leaderboards.

## Conventions

1. **Test vs Event**: Use `executionType: 'test'` for simulations (no scoring), `'event'` for real season-affecting executions
2. **Config Storage**: Scenario configs stored as JSONB - always validate before execution
3. **Stepped Execution**: Use `startSteppedExecution` / `advanceSteppedExecution` for round-by-round viewing in Battle Tester
4. **Caching**: Stepped executions cached 30 minutes in memory before cleanup

## Modifying Battle Math

Edit `scenarioBattleConfig` via Admin CMS → Battle Config. Key fields:
- `baseDamage`, `strengthMultiplier`, `weaponMultiplier`
- `baseHp`, `constitutionMultiplier`
- `initiativeFormula` (speed-based turn order)
- `criticalHitChance`, `criticalHitMultiplier`

## API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/scenarios` | GET/POST | List/create scenarios |
| `/api/scenarios/:id/execute` | POST | Run a scenario |
| `/api/scenario-battle-config` | GET/PUT | Battle math settings |
| `/api/scoring` | GET/POST/PUT/DELETE | Manage scoring entries |
| `/api/scenario-executions` | GET | Execution history |

## Related Systems

- **RPG Battle System** (`/rpg` page): Separate turn-based combat for exploration - uses `server/combat-service.ts`
- **Character Events ("Moments")**: Stat/trait checks - uses `server/characterEventsService.ts`
- **Duels**: Async PvP challenges between players
