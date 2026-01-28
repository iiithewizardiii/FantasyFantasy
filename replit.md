# Fantasy Fantasy Character Creator

## Overview
Fantasy Fantasy is a web-based platform for a fantasy role-playing game (RPG) centered on character creation, management, and organization. It features an AI Assistant for character roleplaying, a dynamic Gear Generator, casino-style Tavern Games with a gold economy, a comprehensive AI RPG game system (turn-based combat, world exploration), and a persistent "Stronghold" idle game. The platform also includes a robust LoreEngine for world-building, allowing users to create and manage historical events, maps, and locations. The project aims to provide an immersive experience for RPG enthusiasts through deep customization and engaging gameplay.

## User Preferences
Preferred communication style: Simple, everyday language.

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
- **Backend**: Node.js with Express.js (TypeScript, ES modules); Drizzle ORM with PostgreSQL (Neon serverless); RESTful API design.
- **Authentication**: Role-based access control (Admin, Default) with password hashing (bcrypt) and secure session management.
- **Character Management**: Full CRUD for characters, abilities, and traits with AI roleplaying assistance.
- **AI Character Chat System**: Configurable character roleplaying chat using OpenAI Chat Completions API with streaming responses. Features:
  - Database-stored system prompt template with placeholder substitution ({{character_name}}, {{stats}}, {{backstory}}, {{abilities}}, {{traits}}, {{equipped_gear}}, {{battle_history}}, {{world_context}})
  - Voice input via OpenAI Whisper speech-to-text API
  - Voice output via OpenAI TTS text-to-speech API (6 voices: alloy, echo, fable, onyx, nova, shimmer)
  - Animated portrait with speaking/listening visual states
  - Admin CMS "Chat" page for configuration and testing
  - Configurable model (GPT-4o, GPT-4o-mini, GPT-4-turbo), temperature, max tokens, and history length
- **Admin CMS**: Manages game assets (Abilities, Traits, Classes, NPCs, Loot Tables, RPG Images, Explore Branches, Levels, Quests, Gear Effects, Crafting, Treasure Sets). Includes a Battle Tester, configuration for Battle System parameters, Daily Rewards, and LoreEngine. Features a comprehensive Rewards Management system with 7 reward types (Currency, Gear, Treasure, Crafting Materials, XP, Fishing, Influence) and a Reward Distribution Service. An Admin Dashboard provides analytics and quick navigation to key sections.
- **Gear Generator**: Dynamically creates random fantasy gear based on Admin CMS configurations, with configurable affix percentages and rarity.
- **Tavern Games**: Casino-style mini-games ("Embers", "Chase") with a persistent gold economy and an interactive "Chat with the Barkeep" (OpenAI Assistant API). Configurable via Admin CMS.
- **AI RPG Game System**: Turn-based combat (FantasyBattleCore), XP/leveling, item progression, node-based world exploration, quests, inventory, achievements, and dialogue. Configurable combat math via Admin CMS.
- **The Stronghold**: Persistent idle game with resource management (Magic, Military, Monetary), building/upgrading, and a server-side game loop.
- **Player Dashboard**: Main user interface with sticky stats bar, responsive layout, character selection, faction system, and world map. Includes navigation to Stronghold, Missions, RPG, Tavern Games, The Pool, Collection, and Forge. Features a player portrait system (separate from character portraits) that allows players to represent themselves in the game. Includes a Live Chat panel for real-time player communication.
- **Live Chat System**: Real-time messaging for players via WebSocket with REST API fallback. Features minimizable chat panel, online user count, auto-scroll to newest messages, message persistence in PostgreSQL, and graceful degradation when WebSocket unavailable.
- **User XP and Leveling System**: Account-level progression with configurable XP thresholds.
- **Crafting and Forging System**: Recipe-based crafting with polymorphic inventory management. Admin CMS manages recipes, materials, and treasure.
- **Daily Rewards Pool System**: Configurable rotating reward system integrated with unified Rewards Management.
- **Missions System**: Time-based idle quest system with periodic stat checks, accumulated rewards, real-time event feed, and a character "death" mechanic. Features a Level Progression system (1-20) with custom per-level success thresholds (admin sets individual check requirements for each of 19 level transitions) and level-specific Loot Tables for all 20 levels. Configurable via Admin CMS with tabbed interfaces for thresholds and loot tables. Integrated with Loot Tables.
- **LoreEngine - World Building System**: Comprehensive timeline and world management for historical events, locations, and interactive World Map. Supports AI event generation and scenarios execution. Features **Active Battle Duration** for scenario events: configurable delay (in minutes) before results are revealed. When a scenario executes with duration > 0, shows "Active Battle" badge with countdown timer; results are computed immediately but hidden until timer expires, then revealed instantly.
- **Class Management System**: Database-backed character class management with full CRUD in Admin CMS.
- **Team Positions System**: Database-backed team roster position management with class restrictions, full CRUD in Admin CMS.
- **Team Roster System**: Dashboard roster management with 8 position slots, enforcing class restrictions and preventing duplicate characters.
- **Characters Page**: Player-facing page (/characters) displaying all characters with season statistics including position, position rank, battles count, moments count, last score, and total season score. Positions are assigned based on character class (Tank: Barbarian/Fighter/Knight/Paladin, Striker: Shadow/Rogue/Druid/Monk, Slinger: Wizard/Ranger/Gunslinger/Sorcerer, Support: Bard/Cleric/Engineer). Features filtering by position (Tank, Striker, Slinger, Support) and sortable columns. Click character name to open Character Preview Modal.
- **Character Preview Modal**: Reusable modal overlay displaying full character details (portrait, stats, abilities, traits). Triggered from Characters page (click name) and Dashboard roster (click avatar). Shows race, gender, class, level, faction, HP bar, all 8 stats, abilities list, and traits list.
- **Gear Thumbnail System**: RPG page displays equipped gear with thumbnails managed via Admin CMS.
- **Battle Tester System**: Admin-only tool for simulating battles between Characters/NPCs, featuring combatant selection, ability filtering, real-time stats, action feed, detailed math logs, and battle summaries.
- **Scoring System**: Database-backed scoring management for Battles, Scenarios, and simulations, configurable via Admin CMS.
- **Scenarios System**: Comprehensive scenario management (PVP, PVE, Trait) for simulated battles and events, with character scoring for teams. Configurable via Admin CMS with JSONB config storage. Features **Scenario Projections** tool for pre-battle analysis: win probability calculator, team stat comparisons (HP, damage output, stat bars), matchup advantage analysis, and combatant roster preview.
- **Scenario Execution Tracking System**: Full historical audit trail for 'test' and 'event' scenario executions, accessible via Admin CMS Execution History page.
- **Seasons System**: Competitive fantasy sports-style season management with player, character, and faction scoring. Admin CMS provides full CRUD, activation controls, and status designation. Features a Roster-Based Scoring Model for scenarios.
- **Achievement System**: Multi-level achievement progression with parent-child architecture. Achievements are parent containers (name, description, category, thumbnail, isActive) with up to 10 child levels per achievement. Each achievement_level has its own criteria (statType, targetValue) and rewards (lootTableId, rewardId). User progress tracked via user_achievements referencing achievement_levels. Admin CMS provides full CRUD for achievements/levels with embedded levels manager. Analytics tab shows per-level award statistics.
- **Character Events System**: Automatic random event assignment system for characters at configurable intervals. Features two check types: stat checks (compare character stat to threshold) and trait presence checks (verify trait exists). Events have configurable success/failure point changes and messages. Includes background scheduler service (checks every minute, respects frequency settings), manual run trigger, and execution logging. Admin CMS page under World Building section with three tabs: Events (CRUD), Settings (frequency, enable/disable), and Logs (execution history). Three default events seeded: Brawl (strength), Discovery (intelligence), Solo Quest (speed). Character event results automatically update season_character_scores for season leaderboards.
- **Player Gear Leaderboard**: All-time gear collection tracking system. Records every piece of gear acquired by players (from loot drops, rewards, crafting, etc.) to player_gear_history table. Leaderboard displays on Leaderboards page "Gear" tab showing player rankings by total gear collected. Includes gear that has been forged, deleted, or dropped - tracks acquisition history, not current inventory.
- **Database Schema**: PostgreSQL with Drizzle ORM, covering all game entities including characters, abilities, classes, NPCs, loot, images, auth, progression, tavern games, stronghold, RPG battles, factions, levels, team roster, LoreEngine, crafting, rewards (with JSONB config), scoring, scenarios, execution history, and character events.
- **API Patterns**: Standard REST CRUD operations with Zod validation, role-based middleware, and consistent error handling.
- **Performance Optimizations**: Database indexes (including season_score_events composite indexes), HTTP caching middleware (60s, 5min, 30min), React Query staleTime, lightweight image metadata endpoint, and consolidated dashboard data fetching endpoint. **Request Deduplication**: 2-second TTL caching layer (`server/request-cache.ts`) for abilities, traits, and classes with cache invalidation on mutations. **Lightweight Reference Endpoints**: `/api/reference/*` endpoints return only id/name pairs for dropdowns (abilities, traits, characters, npcs, classes, factions). **Background Service Optimization**: Character Events and Scheduled Scenarios run every 2 minutes instead of 1 minute; Stronghold game loop has early-exit logic when no strongholds need processing. **Reward Distribution Service**: In-memory caching for thumbnails (10min TTL), treasure lists (2min TTL), and crafting materials (2min TTL). **Achievement Batching**: `batchIncrementStatsAndCheckAchievements` function for processing multiple stat updates with a single achievement check. **Deferred Achievements Mode**: RewardDistributionService collects pending stats during reward processing for batch achievement evaluation. **Image Reference System**: ImageSelector component supports `useImageRef` prop to store "imageref:{id}" format instead of base64 data URLs. Dedicated `/api/images/:id/file` endpoint serves binary images with 24-hour cache headers, reducing payload sizes by ~33% and enabling browser caching. Used for Pool background images. **Chronicles Timeline Optimization**: Feed endpoint returns lightweight data with `hasImage` boolean (no base64); dedicated `/api/events/:id/thumbnail` endpoint serves event images as binary with 24-hour browser caching; native lazy loading ensures images load as user scrolls; initial load fetches 20 events with "Load More" pagination.
- **Auto-Save Image Library**: All uploaded images (character portraits, NPC portraits, ability thumbnails, gear effect thumbnails, map images) are automatically saved to the Manage Images library with appropriate categories (Character, NPC, Ability, Gear, Map). Prevents duplicates and handles errors gracefully.

## External Dependencies
- **Database**: Neon (serverless PostgreSQL)
- **AI**: OpenAI API
- **Google Services**: Google Sheets API
- **UI Libraries**: Radix UI, Lucide React, FontAwesome