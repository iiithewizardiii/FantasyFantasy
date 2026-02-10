# STRONGHOLD IDLE — Fantasy Fantasy Edition

## Game Design Document v2.0

**Revised for Fantasy Fantasy Integration**

**February 2026 — CONFIDENTIAL**

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [The Core Loop](#2-the-core-loop)
3. [Resource System](#3-resource-system)
4. [Workers: Characters & Villagers](#4-workers-characters--villagers)
5. [Castle Tiers & Progression](#5-castle-tiers--progression)
6. [Building System](#6-building-system)
7. [Defense System](#7-defense-system)
8. [Enemies & Siege System](#8-enemies--siege-system)
9. [Currency Integration](#9-currency-integration)
10. [CMS Administration](#10-cms-administration)
11. [Player Experience](#11-player-experience)
12. [Technical Architecture](#12-technical-architecture)
13. [Future Expansion Opportunities](#13-future-expansion-opportunities)
14. [Design Summary](#14-design-summary)

---

## 1. Executive Summary

Stronghold Idle is a castle-builder idle game embedded within Fantasy Fantasy. Players build, upgrade, and defend a personal stronghold using their existing roster characters alongside recruitable villagers. The game uses Fantasy Fantasy's existing currencies (Gold, Honor, Element), character stats, and Admin CMS patterns — it is not a standalone game, but a deeply integrated feature of the broader Fantasy Fantasy ecosystem.

The core fantasy: you are the lord of a fledgling settlement, and your roster characters serve as elite named workers alongside common villagers, gathering resources, raising walls, and defending against sieges.

### 1.1 Design Pillars

- **Your Characters, Your Castle**: Roster characters are your elite workers. Their existing stats (Strength, Intelligence, Constitution) directly affect gathering speed, build speed, and defense power.
- **Defend What You Built**: Sieges create stakes. Damage is real, rebuilding takes time, and better preparation yields better results.
- **Idle-First, Strategy-Second**: The game respects your time (2–3 check-ins per day) but rewards strategic planning during those check-ins.
- **CMS-Driven Everything**: All resource types, buildings, defenses, enemy factions, and castle tiers are configurable through the existing Admin CMS without code changes.

---

## 2. The Core Loop

The Stronghold Idle core loop operates on two interlocking cycles: the **Build Cycle** (player-driven, idle-based) and the **Siege Cycle** (event-driven, semi-automated). Together they create a rhythm of preparation and payoff that sustains long-term engagement.

### 2.1 The Build Cycle (Idle Backbone)

1. **Assign Workers**: Deploy roster characters or villagers to gathering, building, or defense tasks.
2. **Start Idle Timers**: Each task runs for a configurable duration (default 5 minutes for gathering, 10 minutes for building). Character stats reduce timers (Strength reduces gather time, Intelligence reduces build time).
3. **Return & Collect**: Click the Collect button to harvest resources. The worker then automatically restarts the same task with a fresh timer.
4. **Upgrade & Decide**: Spend resources to construct new buildings, upgrade castle tier, or place defenses.
5. **Repeat**: Adjust assignments based on priorities — preparing for siege, pushing for next castle tier, or stockpiling resources.

> **Integration Note**: Workers are either roster characters (pulled from the player's Team Roster, using their existing character stats) or villagers (generic workers that arrive passively). A character assigned to the Stronghold cannot simultaneously be on a Mission or other timed activity.

**Target cadence**: 2–3 check-ins per day, 2–5 minutes each. The morning check-in collects overnight results and sets the day's plan. The evening check-in adjusts before the long overnight window. An optional midday check-in optimizes shorter tasks.

### 2.2 The Siege Cycle

Sieges are the payoff moment. They test everything the player has built and create consequences that drive the next Build Cycle.

1. **Threat Warning**: A scout report appears (configurable hours before attack, default 8h), describing the enemy faction and estimated strength.
2. **Final Preparation**: Reposition defenders, assign characters to manned defenses, activate consumable defenses.
3. **Siege Resolution**: Auto-resolves in multiple phases (Approach → Assault → Breach → Last Stand → Boss). Defense placement, character stats, and equipment determine outcomes.
4. **Aftermath**: Damage assessed, rewards collected. Honor earned proportional to performance. Siege XP earned toward Siege Level progression.
5. **Rewards**: Victory awards Gold, Honor, and Siege XP. Loot is distributed through the existing RewardDistributionService to the player's Collection.

> **Integration Note**: Siege rewards use the same Loot Table and Reward system as the rest of Fantasy Fantasy. Enemy faction loot tables are configured in the Admin CMS just like Mission or Scenario loot tables.

Sieges happen on a configurable schedule (default: every 48 hours for active players). The warning period ensures the player always has at least one check-in to prepare. Sieges never resolve while the player is offline for less than the warning period.

---

## 3. Resource System

Resources are gathered by workers, consumed by buildings and defenses, and flow through an interconnected dependency web. All resource types are CMS-configurable.

### 3.1 Resource Tiers

| Tier | Category | Examples | How Obtained |
|------|----------|----------|-------------|
| 1 | Raw | Timber, Stone, Iron Ore, Food, Herbs, Clay, Hides | Workers gather directly |
| 2 | Refined | Planks, Cut Stone, Iron Bars, Bricks, Leather, Meals | Processed at refining buildings (requires raw inputs) |
| 3 | Special | Siege Trophies, Ancient Runes, Dragon Glass | Siege victories, late-game excavation, rare mining |

Each resource type in the CMS has:
- `gatherTimeSeconds` — base time to gather one batch
- `baseYield` — how many units per gather cycle
- `requiredBuildingSlug` — which building must be constructed to gather/refine this resource
- `requiredCastleTier` — minimum castle tier to access
- `refinedFromJson` — for Tier 2+, defines what raw resources are consumed
- `iconImageId` — references the image library for display
- `sortOrder` — controls display ordering
- `active` — toggle to enable/disable without deleting

### 3.2 Raw Resources (Tier 1)

| Resource | Gathered By | Used For | Progression |
|----------|------------|----------|-------------|
| Timber | Woodcutters | Palisades, scaffolding, basic buildings, fuel | Softwood → Hardwood → Ironwood → Petrified Oak → Wyrmwood |
| Stone | Quarriers | Walls, towers, foundations, roads | Fieldstone → Limestone → Granite → Marble → Dragonite |
| Iron Ore | Miners | Smelting into bars, basic weapons | Bog Iron → Iron → Steel Ore → Mithril Ore → Adamantine |
| Food (Grain) | Farmers | Feeding workers, cooking, brewing | Barley → Wheat → Golden Grain → Elvenbread Flour |
| Herbs | Foragers | Medicine, alchemy, enchantments | Common Herbs → Medicinal → Rare Blooms → Moonpetal → Dragonthorn |
| Clay | Diggers | Bricks, pottery, mortar | River Clay → Potter's Clay → Firecite Clay → Runic Clay |
| Hides | Hunters | Leather armor, repairs, siege padding | Rabbit Pelts → Deer Hide → Boar Leather → Wyvern Scale |
| Water | Well Workers | Cooking, alchemy, moats, boiling oil base | Passive generation; upgradable wells increase flow |

### 3.3 Refined Resources (Tier 2)

| Refined Resource | Inputs Required | Building Required | Primary Use |
|-----------------|----------------|-------------------|-------------|
| Planks | Timber + Sawpit | Lumber Mill | Construction, siege engines |
| Cut Stone | Stone + Mason Tools | Stonecutter's Workshop | Walls, towers, fortifications |
| Iron Bars | Iron Ore + Fuel | Smelter | Weapons, armor, fittings |
| Steel Bars | Iron Bars + Coal + Flux | Advanced Smelter | Elite weapons, advanced defenses |
| Bricks | Clay + Fuel | Kiln | Walls, roads, ovens |
| Leather | Hides + Tannin | Tannery | Armor, siege padding, bags |
| Bread / Meals | Grain + Water + Fuel | Kitchen / Bakery | Worker sustenance, morale |
| Potions | Herbs + Water + Catalyst | Apothecary | Healing, buffs, enchantments |
| Mortar | Clay + Limestone + Water | Mason's Workshop | Upgrades stone walls |
| Oil | Animal Fat + Herbs + Fire | Rendering Pit | Boiling oil defense, lanterns |

### 3.4 Special Resources (Tier 3)

| Special Resource | Source | Use |
|-----------------|--------|-----|
| Siege Trophies | Defeating siege bosses | Prestige upgrades, legendary weapons, castle cosmetics |
| Ancient Runes | Excavation (unlocked at Castle Tier 4) | Enchanting defenses and weapons with magical properties |
| Dragon Glass | Rare mining (Tier 5 mines only) | Ultimate-tier weapons and the Dragon Beacon defense |

### 3.5 Resource Dependency Flow

Raw resources → Refining buildings → Refined resources → Construction/Defense costs

This creates natural dependency chains:
- Timber → Lumber Mill → Planks → Building construction
- Iron Ore → Smelter → Iron Bars → Weapons/defenses
- Stone → Stonecutter → Cut Stone → Stone walls/towers
- Food → Kitchen → Meals → Worker sustenance (future morale system)
- Clay → Kiln → Bricks → Advanced buildings

> **Design Note**: The three-tier resource model ensures that early-game players have a clear, simple resource flow (chop wood, build walls), mid-game players engage with refining chains (mine ore, smelt bars, forge weapons), and late-game players pursue rare and strategic resources. Every resource has a place in the castle.

---

## 4. Workers: Characters & Villagers

Workers are the heart of Stronghold Idle. Fantasy Fantasy uniquely uses the player's existing roster characters as elite named workers alongside generic villagers. Managing your workforce — deciding who gathers, who builds, who defends — is the central strategic decision.

### 4.1 Worker Types

| Type | Source | Stats Used | Notes |
|------|--------|-----------|-------|
| **Roster Characters** | Player's Team Roster | Strength, Intelligence, Constitution from character sheet | Elite workers. Named, with portraits. Their existing FF stats directly affect performance. |
| **Villagers** | Passive arrival (configurable interval, default 8h per villager) | Generic, no individual stats | Common laborers. Available in bulk. Player starts with 5. |

### 4.2 How Character Stats Affect Stronghold

These multipliers are all configurable in the Admin CMS (`sh_config` table):

| Character Stat | Stronghold Effect | Config Key |
|---------------|-------------------|-----------|
| **Strength** | Reduces gathering time, increases resource yield | `gatherSpeedBonusPerStr`, `characterStatMultiplier` |
| **Intelligence** | Reduces building construction time | `buildSpeedBonusPerInt` |
| **Constitution** | Increases defense effectiveness during sieges | `defenseBonusPerCon` |

> **Integration Note**: This creates a meaningful reason to level up characters across multiple FF systems. A high-Strength character is valuable for gathering; a high-Constitution character is valuable on the castle walls during a siege. Every character investment pays dividends across the game.

### 4.3 Worker Assignment Rules

- A roster character can only be assigned to **one Stronghold task at a time**.
- Villagers are assigned as a count (e.g., "2 villagers to gather Stone"), not individually.
- Workers wait at task completion until Collect is clicked, then auto-restart the same task.
- Characters already assigned elsewhere (Missions, etc.) cannot be assigned to Stronghold tasks.
- Worker cap is determined by castle tier (Tier 1 = 10, Tier 2 = 25, etc.).

### 4.4 Worker Acquisition

| Source | Type | Notes |
|--------|------|-------|
| Team Roster | Roster Characters | Characters the player has created and added to their roster |
| Passive Arrival | Villagers | One new villager every 8 hours (configurable via `baseVillagerArrivalMinutes` in CMS) |
| Siege Refugees | Villagers (future) | Survivors from defeated siege armies who defect to the player |
| Quest Rewards | Named Characters (future) | Special characters earned through quest completion |

---

## 5. Castle Tiers & Progression

The castle visually and mechanically evolves through tiers. Each tier unlocks new buildings, defenses, higher worker caps, and harder siege enemies. All tiers are CMS-configurable (`sh_castle_tiers` table).

### 5.1 Castle Tier Definitions

| Tier | Name | Worker Cap | Visual Description | Unlocks |
|------|------|-----------|-------------------|---------|
| 1 | Wooden Palisade | 10 | Rough timber fence, tents, campfire, single watchtower | Basic gathering, simple wooden gates |
| 2 | Stockade Fort | 25 | Reinforced wooden walls, small timber keep, workshop buildings | Refined resources, basic defenses, lumber mill, kiln |
| 3 | Stone Keep | 50 | Stone walls replacing wood, 3-story central keep, courtyard | Advanced crafting, ballista mounts, stone walls, apothecary |
| 4 | Walled Castle | 100 | Full stone curtain walls, multiple towers, drawbridge, filled moat | Engineers, trebuchets, boiling oil, excavation, enchanting |

Each tier has:
- `requirementsJson` — what resources/buildings are needed to upgrade
- `unlocksJson` — what becomes available at this tier
- `workerCap` — maximum combined workers (characters + villagers)
- `iconImageId` — visual representation

> **Already Implemented**: The `sh_castle_tiers` table and Admin CMS tab for managing tiers are live. Player strongholds track `castleTier` in the `player_strongholds` table.

### 5.2 Upgrade Requirements

Upgrading castle tier requires progress across multiple systems simultaneously, preventing over-investment in a single area:

| Upgrade | Example Requirements |
|---------|---------------------|
| Tier 1 → 2 | 500 Timber, 200 Stone, Lumber Camp built |
| Tier 2 → 3 | 1000 Cut Stone, 500 Iron Bars, Smelter built, 3 successful siege defenses |
| Tier 3 → 4 | 2000 Cut Stone, 1000 Steel Bars, Barracks Lv 3, Siege Level 10+ |

---

## 6. Building System

Buildings are constructed by assigning workers to build tasks. Each building type is CMS-configurable (`sh_building_types` table).

### 6.1 Building Categories

| Category | Examples | Function |
|----------|----------|----------|
| Gathering | Lumber Camp, Quarry, Mine, Farm, Herb Garden, Well | Enable or boost raw resource production |
| Refining | Lumber Mill, Stonecutter, Smelter, Kiln, Tannery, Kitchen | Process raw → refined resources |
| Military | Barracks, Archery Range, Siege Workshop, Armory | Train defenders, craft weapons |
| Defensive | Walls, Towers, Gates, Moat | Physical castle infrastructure |
| Support | Houses, Tavern, Market, Chapel, Hospital | Worker capacity, morale, commerce |
| Special | Great Hall, Dragon Beacon, Runic Forge | Late-game prestige, unique effects |

### 6.2 Building Properties (CMS Fields)

Each building has:
- `costsJson` — resources required to build
- `buildTimeSeconds` — base construction time (reduced by character Intelligence)
- `maxLevel` — upgrade cap (typically 5–10)
- `workerSlots` — how many workers can operate this building
- `requiredCastleTier` — minimum tier to construct
- `prerequisitesJson` — other buildings that must exist first
- `gathersResourceSlug` — if this building is a gathering station, which resource it gathers
- `effectsJson` — special effects when built/upgraded
- `upgradeCostsJson` — per-level upgrade costs

Each building has multiple upgrade levels, with each level improving output, capacity, or unlocking new features. Upgrade costs scale with material tier.

> **Already Implemented**: Building types CMS, player building construction with timer system, and level tracking are live.

---

## 7. Defense System

Defenses protect the castle during sieges. They are placed by the player and configured in the Admin CMS (`sh_defense_types` table).

### 7.1 Defense Categories

| Category | Examples | Operators Needed | Behavior |
|----------|----------|-----------------|----------|
| **Passive** | Walls, Moats, Spike Traps, Crenellations, Murder Holes, Barbican | 0 | Auto-function during sieges |
| **Manned** | Archer Posts, Crossbow Emplacements, Ballista, Trebuchet, Boiling Oil, Greek Fire Siphon, Falconry Tower | 1–3 | Require trained operators (characters or villagers) |
| **Consumable** | Fire Arrows, Caltrops, Healing Salves, Alchemical Bombs, Fortification Kits, War Horns | 0 | Pre-crafted, one-use per siege |

### 7.2 Passive Defenses

| Defense | Unlocked At | Effect | Upgrades |
|---------|------------|--------|----------|
| Walls (Wood) | Tier 1 | Basic HP barrier | Thickness (HP), height |
| Walls (Stone) | Tier 3 | High HP, fire resistant | Reinforcement, machicolations |
| Moat (Dry) | Tier 2 | Slows attackers | Depth, stakes |
| Moat (Filled) | Tier 4 | Blocks ground assault | Width, depth |
| Spike Traps | Tier 2 | Damage to first wave | Damage, area, concealment |
| Murder Holes | Tier 4 | Auto-damage in gateways | Damage type options |
| Crenellations | Tier 3 | Ranged defender bonus | Arrow slits, wider platforms |
| Barbican | Tier 5 | Fortified gatehouse | Inner gate, flanking towers |

### 7.3 Manned Defenses

| Weapon | Unlocked At | Operators | Effect |
|--------|------------|-----------|--------|
| Archer Posts | Tier 1 | 1 each | Consistent ranged damage |
| Crossbow Emplacements | Tier 2 | 1 each | Slower, higher damage, armor piercing |
| Ballista | Tier 3 | 2 | High single-target damage vs. bosses |
| Trebuchet | Tier 4 | 3 | AoE damage at range |
| Boiling Oil | Tier 3 | 1 per cauldron | AoE damage + slow |
| Greek Fire Siphon | Tier 5 | 2–3 | Continuous fire cone |
| Falconry Tower | Tier 3 | 1 | Vision bonus, ranged accuracy boost |

### 7.4 Consumable Defenses

| Consumable | Crafted From | Effect |
|-----------|-------------|--------|
| Fire Arrows | Arrows + Oil + Cloth | AoE fire damage |
| Caltrops | Iron Bars | Area denial, slow + damage |
| Healing Salves | Herbs + Oil | Heals defenders during siege |
| Alchemical Bombs | Potions + Clay Pots + Fuse | Throwable AoE, high damage |
| Fortification Kits | Planks + Nails + Mortar | Temporary wall HP boost |
| War Horns | Bronze + Leather | Morale boost for all defenders |

### 7.5 Defense Properties (CMS Fields)

Each defense has:
- `damage` and `hp` — combat stats
- `operatorsNeeded` — how many workers must be assigned
- `costsJson` — resources to build
- `requiredCastleTier` — minimum tier
- `effectsJson` — special abilities (AoE, slow, fire damage, etc.)
- `position` — which wall section (north/south/east/west)

### 7.6 Defense Assignment

Manned defenses can have a **roster character** assigned (getting stat bonuses from Constitution) and/or **villagers** assigned to fill remaining operator slots.

> **Design Note**: A well-prepared Tier 3 castle can repel a Tier 4 threat through smart weapon placement, good consumable use, and well-trained operators. Preparation matters more than raw level — this is the strategic depth that makes each siege feel meaningful.

> **Already Implemented**: Defense types CMS, player defense placement with position and HP tracking, character/villager assignment to defenses are all live.

---

## 8. Enemies & Siege System

The enemies that attack the stronghold are diverse, escalating, and configurable through the CMS. Each enemy type demands different defensive strategies.

### 8.1 Enemy Factions

All enemy factions are CMS-configurable (`sh_enemy_factions` table). Each has:
- `minSiegeLevel` / `maxSiegeLevel` — when this faction starts appearing
- `unitsJson` — unit types with HP, attack, defense, speed, abilities
- `bossJson` — siege commander with special abilities
- `lootTableJson` — rewards for defeating this faction

**Default Factions (CMS-seeded):**

| Faction | Theme | Siege Level | Signature Units | Strategic Threat |
|---------|-------|-------------|----------------|-----------------|
| The Wildborn | Barbarian raiders | 1–10 | Berserkers, Wolf Riders, Battering Rams | Fast, numerous, low armor. Overwhelm weak points. |
| The Ironmarch | Organized army | 11–25 | Shielded Infantry, Siege Towers, Sappers | Methodical. Siege engines and tunneling. Requires layered defense. |
| The Rotwood | Undead hordes | 11–25 | Skeleton Horde, Bone Giants, Plague Carriers | Endless numbers, morale attacks. |
| The Drakesworn | Dragon cultists | 26–50 | Fire Mages, Drake Riders, Infernal Beasts | Fire damage bypasses wooden defenses. Requires stone walls. |
| The Deep Horde | Subterranean creatures | 26–50 | Tunnel Worms, Goblin Sappers, Cave Trolls | Attack from below. Moats counter tunneling. |

### 8.2 Siege Phases

Each siege unfolds in phases, giving different defenses their moment to shine:

| Phase | Name | What Happens | Key Defenses |
|-------|------|-------------|-------------|
| 1 | Approach | Enemy forces advance. Ranged combat only. | Trebuchets, archers, falconry (vision), caltrops |
| 2 | Assault | Enemies reach walls. Ladders, siege towers, rams deployed. | Boiling oil, murder holes, wall HP, crossbows |
| 3 | Breach | If walls break, enemies pour through gaps. Melee combat. | War dogs, knights, alchemical bombs |
| 4 | Last Stand | Inner keep threatened. Final defense. | All remaining defenders, consumables |
| Boss | Commander | Powerful unique enemy appears. | Ballistas (anti-boss), concentrated defense |

### 8.3 Siege Difficulty & Scaling

Siege difficulty scales based on the player's **Siege Level** (earned from victories), castle tier, and a configurable threat multiplier:

- **Siege Level 1–10**: Wildborn raids. Small barbarian groups. Teaches wall defense and archer placement.
- **Siege Level 11–25**: Mixed factions. Ironmarch and Rotwood. Siege engines introduced. Must diversify defenses.
- **Siege Level 26–50**: Advanced factions. Drakesworn and Deep Horde. Fire and tunnel attacks. Forces stone upgrades.

### 8.4 Siege Outcomes

| Outcome | Condition | Rewards | Consequences |
|---------|-----------|---------|-------------|
| Flawless Victory | No breaches, no deaths | Full loot + bonus Honor + XP bonus | Castle intact, morale boost |
| Victory | Keep held | Full loot + Siege XP | Some damage to repair |
| Pyrrhic Victory | Keep held, 50%+ destruction | Reduced loot | Major rebuilding needed |
| Defeat | Keep breached | Minimal loot | Significant damage, resources lost |
| Catastrophic Defeat | Total overrun | None | Major destruction, heavy losses (rare) |

After every siege, a detailed **Battle Report** is generated showing: damage dealt by each defense, performance of each wall section, individual defender contributions (with named roster characters highlighted), enemy composition, and phase-by-phase narrative.

> **Design Note**: Defeat is painful but never catastrophic enough to make a player quit. The recovery phase gives a clear rebuild goal. Most resources lost are recoverable within 1–2 days, and the player retains all character progress. The sting motivates without punishing.

> **Already Implemented**: Siege table (`sh_sieges`) tracks warning, resolution, outcome, battle report, and rewards. Honor and Siege XP are recorded per siege.

---

## 9. Currency Integration

Stronghold uses Fantasy Fantasy's existing currencies — **no new currencies are introduced**.

| Currency | Source in Stronghold | Spent On |
|----------|---------------------|----------|
| **Gold** | Siege victory bonuses, selling excess resources | Hiring villagers from Recruitment Board (future), building costs supplement |
| **Honor** | Siege performance (proportional to defense effectiveness) | Elite military upgrades, prestige defense cosmetics, hard-mode siege difficulties |
| **Element** | *Not directly earned in Stronghold* | Could be used for premium QoL (extended idle timers, auto-collect) in future |

> **Integration Note**: Gold and Honor are stored on the player's `auth_users` record, same as everywhere else in FF. Stronghold siege rewards update these balances through the same mechanisms used by Tavern Games, Scenarios, and The Shoppe.

The `player_strongholds` table also tracks a local `honor` field for Stronghold-specific Honor earned, which supplements the global Honor display.

### 9.1 Currency Flow

- **Gold In**: Siege victories award Gold bonuses. Future market building allows selling excess resources for Gold.
- **Gold Out**: Building construction can require Gold supplements. Recruitment Board (future) charges Gold for premium villager hires.
- **Honor In**: Earned proportionally to siege defense performance. Better outcomes = more Honor.
- **Honor Out**: Unlock elite defenses, prestige castle cosmetics, hard-mode siege difficulties.

---

## 10. CMS Administration

The Stronghold Admin CMS is accessible at `/admin/stronghold` with 6 tabs, following the same patterns as other Fantasy Fantasy Admin CMS sections (Abilities, Traits, Classes, etc.):

| Tab | Manages | Table |
|-----|---------|-------|
| Resources | Resource types (all tiers) | `sh_resource_types` |
| Buildings | Building types (all categories) | `sh_building_types` |
| Castle Tiers | Tier definitions & requirements | `sh_castle_tiers` |
| Defenses | Defense types (passive/manned/consumable) | `sh_defense_types` |
| Enemies | Enemy factions & siege compositions | `sh_enemy_factions` |
| Config | Global settings (timers, stat multipliers, siege intervals) | `sh_config` |

### 10.1 Global Configuration (`sh_config`)

| Setting | Default | Purpose |
|---------|---------|---------|
| `siegeWarningHours` | 8 | Hours of advance warning before siege |
| `siegeIntervalHours` | 48 | Hours between sieges |
| `baseVillagerArrivalMinutes` | 480 | Minutes between new villager arrivals (8h) |
| `maxIdleCollectHours` | 8 | Maximum hours of idle accumulation |
| `characterStatMultiplier` | 0.05 | How much character stats boost yield |
| `gatherSpeedBonusPerStr` | 0.010 | Gathering speed reduction per Strength point |
| `buildSpeedBonusPerInt` | 0.010 | Build speed reduction per Intelligence point |
| `defenseBonusPerCon` | 0.010 | Defense bonus per Constitution point |
| `siegeXpPerLevel` | 100 | XP required to gain a Siege Level |

All values are editable through the Admin CMS without code changes.

> **Already Implemented**: All 6 Admin CMS tabs, all schema tables, all CRUD API routes under `/api/sh/`.

---

## 11. Player Experience

### 11.1 Stronghold Page (`/stronghold`)

The player page displays:
- **Castle overview** with name (renameable), tier, siege level, honor
- **Workers panel** showing assigned roster characters and available villagers
- **Resources panel** showing current stockpile of all gathered resources
- **Buildings panel** with construction status, progress timers, and available builds
- **Defenses panel** with placement grid (N/S/E/W positions) and operator assignment
- **Event Feed** showing recent Stronghold activity (assignments, collections, siege events)
- **Siege status** (warning countdown, active siege, or peace)

### 11.2 Integration with Other FF Systems

| FF System | Integration |
|-----------|-------------|
| **Team Roster** | Characters from roster serve as elite Stronghold workers |
| **Character Stats** | STR/INT/CON directly affect Stronghold performance |
| **Gold Economy** | Siege rewards add Gold to player balance |
| **Honor System** | Siege performance earns Honor |
| **Notifications** | Siege warnings delivered through Notification system |
| **Achievements** | Stronghold milestones integrate with Achievement system |
| **Loot Tables** | Siege rewards distributed via RewardDistributionService |
| **Leaderboards** | Stronghold rankings (castle tier + siege level) on Leaderboards page |
| **Admin CMS** | 6-tab admin panel following existing CMS patterns |

---

## 12. Technical Architecture

### 12.1 Implementation (Already Built)

| Layer | Implementation |
|-------|---------------|
| Schema | `shared/schema.ts` — 13 Stronghold tables |
| Storage | `server/stronghold-storage.ts` — all CRUD operations |
| Routes | `server/stronghold-routes.ts` — REST API under `/api/sh/` |
| Admin CMS | `client/src/pages/admin/stronghold.tsx` — 6-tab admin panel |
| Player Page | `client/src/pages/stronghold.tsx` — card-based UI |
| Game Loop | Background timer running every 60 seconds for passive processes |
| Auth | Uses existing `requireAuth` and `requireRole` middleware |

### 12.2 Database Tables

| Table | Purpose |
|-------|---------|
| `sh_resource_types` | CMS: All resource definitions |
| `sh_building_types` | CMS: All building definitions |
| `sh_castle_tiers` | CMS: Castle tier progression |
| `sh_enemy_factions` | CMS: Enemy faction configurations |
| `sh_defense_types` | CMS: Defense type definitions |
| `sh_config` | CMS: Global game settings |
| `player_strongholds` | Player: Castle state (tier, name, siege level, honor, villagers) |
| `sh_player_resources` | Player: Resource stockpile |
| `sh_player_buildings` | Player: Constructed buildings with levels |
| `sh_assignments` | Player: Active worker task assignments |
| `sh_player_defenses` | Player: Placed defenses with positions |
| `sh_sieges` | Player: Siege history and battle reports |
| `sh_event_feed` | Player: Activity log |

### 12.3 API Routes

All routes are under `/api/sh/` and use existing authentication middleware:
- Resource types: CRUD at `/api/sh/resource-types`
- Building types: CRUD at `/api/sh/building-types`
- Castle tiers: CRUD at `/api/sh/castle-tiers`
- Enemy factions: CRUD at `/api/sh/enemy-factions`
- Defense types: CRUD at `/api/sh/defense-types`
- Config: GET/PATCH at `/api/sh/config`
- Player state: GET at `/api/sh/state`
- Assignments: POST/COLLECT at `/api/sh/assign`, `/api/sh/collect/:id`
- Buildings: POST at `/api/sh/build`
- Defenses: POST/ASSIGN at `/api/sh/defenses`
- Sieges: GET/RESOLVE at `/api/sh/sieges`

---

## 13. Future Expansion Opportunities

These are features that could be added in later phases, all fitting within FF's ecosystem:

| Feature | FF Integration Point |
|---------|---------------------|
| **Worker Specializations** | Characters gain Stronghold-specific bonuses after extended assignment → Achievement system |
| **Alliance/Faction Sieges** | Faction members cooperate to defend each other's strongholds → Faction system |
| **Stronghold Leaderboard** | Ranked by castle tier + siege level → Leaderboards page |
| **Seasonal Siege Campaigns** | Time-limited enemy factions with exclusive loot → Seasons system |
| **Crafting Integration** | Refining buildings produce materials for Crafting & Forging system |
| **Daily Stronghold Duties** | Daily tasks rewarding Gold → Daily Rewards system |
| **The Shoppe Integration** | Stronghold-themed products purchasable with Gold/Element → The Shoppe |
| **Worker Morale System** | Food/housing/rest needs affecting efficiency → adds depth to resource management |
| **Visual Castle Progression** | Layered rendering showing buildings, walls, activity → canvas/sprite system |
| **Consumable Crafting** | Pre-siege preparation of one-use defenses → ties gathering to siege preparation |

---

## 14. Design Summary

| Original GDD Concept | Fantasy Fantasy Adaptation |
|----------------------|---------------------------|
| Crown Coins (primary currency) | Uses existing **Gold** |
| Honor (secondary currency) | Uses existing **Honor** (already on player record + local stronghold tracking) |
| Sovereign Marks (premium currency) | Uses existing **Element** currency |
| Standalone workers with custom stats | **Roster Characters** (elite, using FF stats) + **Villagers** (generic) |
| Custom worker stats system | Uses existing **Character Stats** (STR/INT/CON) |
| Standalone CMS | Integrated into existing **Admin CMS** at `/admin/stronghold` |
| Custom loot system | Uses existing **Loot Tables + RewardDistributionService** |
| Custom notifications | Uses existing **Notification system** |
| Custom achievement system | Uses existing **Achievement system** |
| Standalone tech stack | Built in FF's **React + Express + Drizzle + PostgreSQL** stack |
| Player-driven market (future) | Could integrate with existing **Gold economy** |
| Alliance system (future) | Could integrate with existing **Faction system** |

---

### Implementation Status

**Live and Working:**
- All 13 database schema tables
- Full storage layer with CRUD operations
- REST API routes under `/api/sh/`
- Admin CMS with 6 configuration tabs
- Player Stronghold page with card-based UI
- Worker assignment system (gather/build/defend)
- Building construction with timers
- Defense placement with character/villager assignment
- Resource gathering with character stat bonuses
- Siege data model (warning, resolution, outcome tracking)
- Event feed for player activity
- Background game loop (60-second interval)

**Remaining to Build:**
- Siege resolution engine (phase-by-phase combat simulation)
- Siege loot table integration with RewardDistributionService
- Battle report generation
- Castle tier upgrade flow
- Visual castle progression
- Notification integration for siege warnings

---

*This document is a living reference. As features are built and iterated, update this GDD to reflect the current state of the Stronghold system within Fantasy Fantasy.*

**END OF DOCUMENT**
