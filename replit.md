# Fantasy Fantasy

## Overview
Fantasy Fantasy is a game where fantasy sports mechanics and gameplay meet a persistent multiplayer fantasy world. Fantasy Fantasy is also a web-based platform focused on character creation, management, and organization. Think of it as a cross between fantasy sports, fantasy RPGs and idle RPGs. It integrates an AI Assistant for character roleplaying, a dynamic Gear Generator, casino-style Tavern Games with a gold economy, idle missions, crafting, collecting, and a persistent "Stronghold" idle game. There's even fishing. The platform also includes a robust LoreEngine for world-building, enabling users to create and manage historical events and locations. The project aims to deliver an immersive and deeply customizable RPG experience.

## User Preferences
Preferred communication style: Simple, everyday language.

UI/UX Rules:
- **Always verify text/badge contrast** against their background colors when creating or modifying UI elements. Avoid low-contrast combinations like light outline badges on light backgrounds. Use solid backgrounds with strong text contrast (e.g., amber-200 bg with amber-900 text).

Terminology:
- **Battle System** = Main scenarios battles (the competitive system with PVP, PVE, trait scenarios)
- **RPG Battle System** = The separate turn-based combat on the /rpg page
- **Moments** = Character Events system (random events that check stats/traits for success/failure)

Testing Credentials (CRITICAL):
- Admin testing account: test@fantasyfantasy.com / password321
- Always use this account for all automated testing and manual verification

## System Architecture
### Core Features & Design
- **Frontend**: React 18 (TypeScript), Tailwind CSS, Radix UI, shadcn/ui; Wouter for routing; React Hook Form for local state; TanStack Query for server state; Vite as build tool.
- **Backend**: Node.js with Express.js (TypeScript, ES modules); Drizzle ORM with PostgreSQL; RESTful API design.
- **Authentication**: Role-based access control (Admin, Default) with password hashing and secure session management.
- **Character Management**: Full CRUD operations for characters, abilities, and traits, enhanced by AI roleplaying assistance.
- **AI Character Chat System**: Configurable character roleplaying chat using OpenAI Chat Completions API with streaming, voice input/output, and an Admin CMS for template and model configuration.
- **Admin CMS**: Comprehensive management system for game assets (Abilities, Traits, Classes, NPCs, Loot Tables, RPG Images, Explore Branches, Levels, Quests, Gear Effects, Crafting, Treasure Sets), battle configurations, daily rewards, and LoreEngine content. Includes an Admin Dashboard and a unified Rewards Management system.
- **Gear Generator**: Dynamically creates randomized fantasy gear based on Admin CMS configurations, allowing for configurable affix percentages and rarity.
- **Tavern Games**: Casino-style mini-games ("Embers", "Chase") with a persistent gold economy and an interactive "Chat with the Barkeep" (OpenAI Assistant API), configurable via Admin CMS.
- **Pool (Fishing) Loot Table Integration**: Fish and Gear catch outcomes can be linked to Loot Tables via Admin CMS Pool Configuration. When assigned, catching Fish or Gear rolls from the configured Loot Table and distributes rewards via RewardDistributionService to the player's Collection. Falls back to default pool fish/gear systems if no Loot Table is assigned. Config keys: fish_loot_table_id, gear_loot_table_id in pool_config table.
- **AI RPG Game System**: Features turn-based combat (FantasyBattleCore), XP/leveling, item progression, node-based world exploration, quests, inventory, and achievements, with configurable combat math via Admin CMS.
- **The Stronghold (V2)**: Castle-builder idle game with named workers (roster characters + villagers), resource gathering (10 types across raw/refined/special), building construction (10 building types across 6 categories), 4 castle tiers, defense placement (8 defense types), multi-phase siege system with 5 enemy factions, honor currency, and real-time task timers. Admin CMS at /admin/stronghold with 6 tabs. Player page at /stronghold. API routes under /api/sh/. Schema tables: sh_resource_types, sh_building_types, sh_castle_tiers, sh_enemy_factions, sh_defense_types, sh_config, player_strongholds, sh_player_resources, sh_player_buildings, sh_assignments, sh_player_defenses, sh_sieges, sh_event_feed. Storage layer: server/stronghold-storage.ts. Routes: server/stronghold-routes.ts.
- **Player Dashboard**: Main user interface providing sticky stats, character selection, faction system, world map, and navigation to various game sections. Includes a player portrait system and a Live Chat panel.
- **Live Chat System**: Real-time messaging for players via WebSocket with REST API fallback, including message persistence and online user tracking.
- **User XP and Leveling System**: Account-level progression with configurable XP thresholds.
- **Crafting and Forging System**: Recipe-based crafting with polymorphic inventory management, configurable via Admin CMS for recipes, materials, and treasure, including XP rewards.
- **Daily Rewards Pool System**: Configurable rotating reward system integrated with the unified Rewards Management.
- **Missions System**: Time-based idle quest system with periodic stat checks, accumulated rewards, real-time event feed, and a character "death" mechanic. Features a Level Progression system (1-20) with custom per-level success thresholds and level-specific Loot Tables, configurable via Admin CMS.
- **LoreEngine - World Building System**: Manages historical events, locations, and an interactive World Map. Supports AI event generation and scenarios, including configurable active battle durations.
- **Class Management System**: Database-backed character class management with full CRUD in Admin CMS.
- **Team Positions System**: Database-backed team roster position management with class restrictions, full CRUD in Admin CMS.
- **Team Roster System**: Dashboard roster management with 8 position slots, enforcing class restrictions and preventing duplicate characters.
- **Characters Page**: Player-facing page displaying all characters with season statistics, filtering by position, and sortable columns.
- **Character Preview Modal**: Reusable modal displaying full character details (portrait, stats, abilities, traits).
- **Gear Thumbnail System**: RPG page displays equipped gear with thumbnails managed via Admin CMS.
- **Battle Tester System**: Admin-only tool for simulating battles between Characters/NPCs, offering combatant selection, real-time stats, and detailed logs.
- **Scoring System**: Database-backed scoring management for Battles, Scenarios, and simulations, configurable via Admin CMS.
- **Scenarios System**: Comprehensive management for PVP, PVE, and Trait-based simulated battles and events, with character scoring and a Scenario Projections tool for pre-battle analysis.
- **Scenario Execution Tracking System**: Full historical audit trail for scenario executions, accessible via Admin CMS.
- **Seasons System**: Competitive fantasy sports-style season management with player, character, and faction scoring, including a Roster-Based Scoring Model for scenarios.
- **Achievement System**: Multi-level achievement progression with parent-child architecture, configurable criteria, and rewards.
- **Character Events System**: Automatic random event assignment system for characters at configurable intervals, featuring stat and trait checks, point changes, and messages. Includes a background scheduler and Admin CMS management.
- **Player Gear Leaderboard**: Tracks all acquired gear by players in `player_gear_history` for an all-time collection leaderboard.
- **The Shoppe**: Dynamic in-game store with unlimited configurable products via `shoppe_products` table. Each product has a label, type (Loot Table or Reward), price, currency (gold/element), active/inactive toggle, and sort order. Admin CMS at /admin/shoppe provides CRUD management with active toggle switches. Dashboard ShoppeTab shows only active products. Background image configurable via shoppeSettings. API: GET/POST /api/shoppe/products (admin), PUT/DELETE /api/shoppe/products/:id (admin), GET /api/shoppe (player, returns { settings, products }), POST /api/shoppe/purchase (uses productId).
- **Notifications System**: Player notification system with System notifications (auto-distributed to all players) and Player-targeted notifications. Features a 3-item feed on the Dashboard World Map tab, dismiss/mark-as-read tracking, full notification modal view, and paginated "All Notifications" view (50 per page). Admin CMS includes notification creation, editing, deletion, and paginated log (20 per page).
- **Database Schema**: PostgreSQL with Drizzle ORM, covering all game entities.
- **API Patterns**: Standard REST CRUD operations with Zod validation, role-based middleware, and consistent error handling.
- **Performance Optimizations**: Includes database indexes, HTTP caching, React Query staleTime, request deduplication (2-second TTL), lightweight reference endpoints, background service optimization (2-minute intervals), reward distribution service caching, achievement batching, a deferred achievements mode, and an image reference system with dedicated binary endpoints and browser caching. Performance monitoring for API response times and slow queries is integrated.
- **Auto-Save Image Library**: Uploaded images are automatically categorized and saved to a central library, preventing duplicates and handling errors.

## Design Direction (Idle Game Cohesion Design Doc)

Full reference: `public/design-exercises/idle-game-cohesion-design.md` (viewable from Admin CMS Dashboard → Design Exercises)

### Core Design Problem
Systems exist side by side but don't deeply need each other. The goal is to make each system's output become another system's input, creating a web where engaging with one thing naturally pulls you toward three others.

### Design Principles (The Idle Game Commandments)
1. **Progress should never stop.** Even offline, missions tick, stronghold generates, events fire. Every login should feel productive.
2. **The next goal should always be visible.** After every achievement, surface what's next.
3. **Meaningful choices, not just clicking.** Tension between competing uses of characters/resources IS the game.
4. **Respect the player's time.** Short sessions (2 min) and long sessions (30 min) should both feel rewarding in different ways.
5. **Compound interest.** Every system should have a multiplier relationship with at least two other systems. THere is always something to discover.
6. **The Core Fantasy** Players are league managers over their team of Characters, Stronghold, and Inventory. Everything they do in the game matters at a macro level.

### Implementation Priorities (Sequenced by Impact)
**Phase 1 — Connect the Core Loop:**
1. Stronghold building → system unlocks (buildings unlock capabilities in other systems, making Stronghold the progression backbone)
2. Crafting web (Stronghold resources → crafting materials, mission drops → materials, fishing salvage → materials)

**Phase 2 — Guide and Motivate:**
3. Dashboard daily briefing (computed recommended actions from game state, solves "what do I do today")
4. Character stats affecting non-combat systems (STR → Stronghold gathering, INT → crafting quality, AWR → rare fish, etc.)

**Phase 3 — Competitive Structure:**
5. Season objectives and milestones (concrete goals beyond leaderboard position)
6. Faction Wars / territory control (make factions mechanically meaningful)

**Phase 4 — Economic Health:**
7. Gold sinks at every tier (Stronghold maintenance, modifier upgrade costs, character training, faction contributions)
8. Shoppe rotation improvements (daily rotation with high-value items)

**Phase 5 — Delight and Retention:**
9. Discovery/hidden content (hidden recipes, event chains, codex completion)
10. Social/faction mechanics (bounties, trading, faction projects)

### Key System Connections (From Design Doc)
- **Characters as Central Hub:** Stats should matter in every system, not just combat. Creates roster management tension.
- **Stronghold as Progression Backbone:** Buildings should unlock/enhance other systems (Smithy → forge recipes, Barracks → mission slots, Great Hall → roster slots, Arcane Tower → modifier upgrades).
- **Forge as Conversion Engine:** Every system should feed materials into crafting (Stronghold refined resources, mission drops, fish salvage, tavern jackpots, treasure catalysts).
- **Seasons as Competitive Heartbeat:** Season objectives, exclusive content, faction territory control, personal milestones at point thresholds.
- **Gold Economy:** Needs meaningful sinks (Stronghold maintenance, modifier upgrade costs, character training, faction contributions) to create spending decisions.

## External Dependencies
- **Database**: Neon (serverless PostgreSQL)
- **AI**: OpenAI API
- **Google Services**: Google Sheets API
- **UI Libraries**: Radix UI, Lucide React, FontAwesome