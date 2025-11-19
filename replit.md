# Fantasy Fantasy Character Creator

## Overview

Fantasy Fantasy is a web-based platform for a fantasy role-playing game (RPG) focused on character creation, management, and organization. It offers an AI Assistant for character roleplaying, a dynamic Gear Generator, casino-style Tavern Games with a gold economy, a comprehensive AI RPG game system with turn-based combat and world exploration, and a persistent "Stronghold" idle game. The platform also includes a robust LoreEngine for world-building, enabling users to create and manage historical events, maps, and locations. The project aims to provide a rich, interactive experience for RPG enthusiasts.

## User Preferences

Preferred communication style: Simple, everyday language.

Testing Credentials (CRITICAL):
- Admin testing account: test@fantasyfantasy.com / password321
- Always use this account for all automated testing and manual verification

## System Architecture

### Core Features & Design
- **Frontend**: React 18 with TypeScript, Tailwind CSS, Radix UI, shadcn/ui; Wouter for routing; React Hook Form for local state; TanStack Query for server state; Vite as build tool.
- **Backend**: Node.js with Express.js, TypeScript, ES modules; Drizzle ORM with PostgreSQL (Neon serverless); RESTful API design.
- **Authentication**: Role-based access control (Admin, Default) with password hashing (bcrypt) and secure session management.
- **Character Management**: Full CRUD for characters, abilities, and traits with AI roleplaying assistance (OpenAI Assistant API), including ownership-based access control.
- **Admin CMS**: Manages game assets (Abilities, Traits, Classes, NPCs, Loot Tables), RPG Images, Explore Branches, Levels, NPC XP Rewards, Quests, Gear Effects (Weapon, Armor, Item categories with various affixes and a Combinations Calculator), Crafting system (Recipes, Crafting Materials, Treasure), and All Gear Analytics with bulk deletion.
- **Gear Generator**: Dynamically creates random fantasy gear (weapons, armor, and items) from Admin CMS Gear Effects database. Each generator features:
    - **Affix Percentages**: Configurable percentages for 1-4 affixes, Legend (5 affixes), and Radiant (applied only to Legends). Must total 100% (excluding Radiant %).
    - **Color Coding**: Generated gear names display in colors based on affix count (1-affix: Gray, 2-affix: Green, 3-affix: Blue, 4-affix: Purple, Legend: Yellow, Radiant: Red).
    - **Admin Inventory Add**: Admin users can add generated gear directly to their inventory via "Add to My Inventory" button.
    - **Backend Endpoints**: POST /api/gear/generate-weapon, POST /api/gear/generate-armor, POST /api/gear/generate-item with affix percentage inputs.
    - **Gear Page UI**: Three separate generator cards at /gear with identical form layouts and styling for weapons, armor, and items.
- **Tavern Games**: Casino-style mini-games ("Embers", "Chase") with a persistent gold economy and an interactive "Chat with the Barkeep" (OpenAI Assistant API).
- **AI RPG Game System**: Features turn-based combat (FantasyBattleCore), XP/leveling, item progression, node-based world exploration, quests, inventory, achievements, and dialogue. Includes a state-based action system for exploration, scenarios, and combat, with detailed combat mechanics and an admin debug log.
- **The Stronghold**: A persistent idle game with resource management (Magic, Military, Monetary), building/upgrading, a server-side game loop, and power distribution.
- **Player Dashboard**: Main user interface with a sticky stats bar, responsive three-column layout (navigation, main content, activity feed), character selection, faction system, and world map. Displays real character data, user's created characters, and an "Active Keepers" counter with detailed user list for admins.
- **User XP and Leveling System**: Account-level progression with XP earning and leveling based on configurable thresholds from Admin CMS. API endpoints for awarding XP and fetching progress.
- **Crafting and Forging System**: Recipe-based crafting with polymorphic inventory management. Includes:
    - **Database Design**: Polymorphic inventory table (Gear, Treasure, Crafting Materials) with a PostgreSQL sequence for unique gear IDs. Tables for recipes, crafting materials, treasure.
    - **Admin CMS**: Manages recipes (up to 5 ingredients, result type, success chance, gear affix payload) and crafting materials (with Tome support) and treasure.
    - **The Collection Page**: Inventory viewer for Gear (with affix-generated names, stats, effects, delete functionality), Treasure, and Crafting Materials. Gear tab includes filter UI with toggle buttons to filter by All, Weapons, Armor, or Items, displaying counts for each category.
    - **The Forge Page**: Crafting interface with ingredient slots, Tome selector, real-time success chance, and crafting feedback.
    - **Forge Service**: Handles recipe matching, success probability, item consumption, and gear generation.
- **Daily Rewards Pool System**: Configurable rotating reward system allowing users to claim daily rewards (gold, element, gear) from a pool.
    - **Database Design**: `daily_rewards_settings`, `daily_rewards_pool`, and `user_daily_claims` tables.
    - **Admin CMS**: Manages global settings (active status, cooldown) and reward pool (CRUD, reordering).
    - **Backend API**: Endpoints for settings, pool management, status, and claiming rewards, with role-based protection.
    - **Rotation Logic**: Automatic rotation of rewards after each claim, with intelligent index adjustment on pool modifications.
    - **Dashboard Integration**: "Daily Claim" card on dashboard with availability status, countdown timer, and claim dialog.
    - **Cooldown Enforcement**: Backend validation and frontend countdown for claim availability.
- **LoreEngine - World Building System**: Comprehensive timeline and world management.
    - **World Events**: Create and manage historical events with dates, categories, locations, images, effects, and participants, including AI event generation.
        - **Location Assignment**: Admin can assign events to specific map locations via dropdown menu (replacing free-text input). Dropdown shows all locations with "None" as default option. Uses locationId foreign key for data integrity.
        - **Event Display on Map**: Published events appear in location tooltips when users hover over locations on the World Map (both admin and dashboard views). Shows event title and date.
    - **Event Categories**: Customizable color-coded categories.
    - **World Map**: Interactive map system for both admin (click-to-place locations) and players (read-only viewer). Includes location visibility controls and published event display.
    - **Locations**: Stored with x/y coordinates, name, description, thumbnail, and visibility status (visible boolean, default true).
    - **Location Visibility Controls**: Admin can toggle individual location visibility in the World Map editor. Dashboard World Map filters to show only visible locations (visible !== false). Storage layer explicitly sets updatedAt timestamp to ensure Drizzle ORM persistence and React Query cache invalidation.
    - **Location-Event Integration**: GET /api/locations/:locationId/events endpoint fetches published events for a specific location. LocationEvents component displays events in both admin and player World Map tooltips.
    - **Chronicles Page**: Public timeline view for world history.
    - **Audit Logs**: Automatic tracking of CRUD operations with user attribution.
- **Class Management System**: Database-backed character class management with slug-based referential integrity. Includes:
    - **Database Design**: Classes table with id, name, slug (unique, auto-generated), description, created_at. Slug field uses kebab-case format (e.g., "warrior", "frost-mage") as stable identifier for cross-table references.
    - **Admin CMS - Classes**: Full CRUD interface at /admin/classes with live validation. Client-side auto-generates slug from name input (debounced). Form submissions include slug for data integrity.
    - **Backend API**: POST /api/classes uses insertClassSchema with optional slug (auto-generates if missing/empty), PATCH /api/classes/:id preprocesses empty slugs before validation and auto-regenerates when name changes without explicit slug, DELETE /api/classes/:id with cascade consideration.
    - **Ability Integration**: Abilities store allowedClasses as array of class slugs (not names) for referential integrity. Ability editor dynamically loads classes from database and uses slug-based selection.
    - **Character Integration**: Character creation/editing forms (IdentityTab) dynamically fetch classes from database. Class dropdown displays all available classes with loading skeleton. Characters store class name in character.class field.
    - **Slug Generation**: Consistent slug generation logic (lowercase, alphanumeric with hyphens, trim edges) implemented in both frontend (TypeScript) and backend (server-side fallback). Prevents empty slugs through preprocessing.
    - **Initial Data**: Seeded with 15 core classes: Wizard, Cleric, Knight, Barbarian, Engineer, Ranger, Gunslinger, Rogue, Shadow, Bard, Druid, Paladin, Sorcerer, Fighter, Monk.
- **Team Positions System**: Database-backed team roster position management with slug-based referential integrity and class restrictions. Includes:
    - **Database Design**: Positions table with id, name, slug (unique, auto-generated), description, active (boolean), allowedClasses (JSON array of class slugs). Slug field uses kebab-case format as stable identifier.
    - **Admin CMS - Positions**: Full CRUD interface at /admin/positions with active/inactive toggle, class restriction multi-select. Client-side auto-generates slug from name input (debounced).
    - **Backend API**: POST /api/positions, PATCH /api/positions/:id, DELETE /api/positions/:id with slug auto-generation and validation using insertPositionSchema.
    - **Class Restrictions**: Positions can restrict which classes are allowed via allowedClasses array (empty array = all classes allowed). Uses class slugs for referential integrity.
    - **Active/Inactive**: Positions can be toggled active/inactive to enable/disable without deletion.
    - **Initial Data**: Seeded with 7 roster positions: Leader, Tank, Striker, Slinger, Support, Optional, Bench (all active, all classes allowed).
- **Team Roster System**: Complete roster management on Dashboard Fantasy tab with 8 position slots (Leader, Tank, Striker, Slinger, Support, Optional, Bench x2).
    - **Database Design**: team_roster table with userId, positionSlug, slotIndex, characterId. Unique constraint on (userId, positionSlug, slotIndex).
    - **Backend API**: GET /api/team-roster, PUT /api/team-roster, GET /api/team-roster/eligible-characters/:positionSlug?slotIndex with class-based filtering and duplicate prevention.
    - **Storage Methods**: getTeamRoster(), setTeamRosterSlot(), clearTeamRoster() with transaction support.
    - **Frontend UI**: TeamRosterManager component with position dropdowns, character thumbnails (displayed between position name and dropdown when character assigned), character badges (name, level, class), visual separator between Optional and Bench positions. Heading displays "{username}'s Roster" dynamically based on logged-in user. Character avatars are 32x32px with portrait fallback to User icon.
    - **Character Eligibility**: Includes user-owned characters (createdBy matches userId) and admin characters (characterType='admin' or createdBy=null).
    - **Class Restrictions**: Position allowedClasses enforced server-side to filter eligible characters by class slug.
    - **Duplicate Prevention**: Characters assigned to one position do not appear in other position dropdowns. When editing a slot with an assigned character, that character remains visible in its own dropdown while being filtered from all others. Cache invalidation ensures immediate dropdown refresh after roster updates.
    - **TanStack Query Pattern**: IMPORTANT - Use full URL interpolation with slotIndex for queryKey: `queryKey: [\`/api/team-roster/eligible-characters/${positionSlug}?slotIndex=${slotIndex}\`]` to ensure proper slot-aware filtering.
- **Gear Thumbnail System**: RPG page displays equipped gear with thumbnail images from the Admin CMS.
    - **Migration Completed (Nov 2025)**: Backfilled thumbnailId in existing inventory gear affixes by matching affix names to gear_effects table (updated 12 items, skipped 4). Migration script: server/migrate-gear-thumbnails.ts.
    - **Display Logic**: RPG page getGearThumbnail function looks up thumbnailId from base item affix (subsection='item') and fetches image from imageMap. Falls back to default lucide-react icons when thumbnail not available.
    - **New Gear Generation**: All gear generation endpoints (POST /api/gear/generate-weapon, POST /api/gear/generate-armor, POST /api/gear/generate-item, ForgeService) automatically include thumbnailId in affixes using spread operator pattern.
- **Database Schema**: PostgreSQL with Drizzle ORM. Includes tables for characters, abilities, traits, classes, NPCs, loot, images, authentication (with XP, level, factionId), player progression, tavern game history, stronghold state, RPG battle state, factions, levels, team_roster, LoreEngine entities (eventCategories, events, mapPins, locations, auditLogs), and crafting system entities (recipes, crafting_materials, treasure, inventory). Utilizes PostgreSQL sequence for gear_id_seq.
- **API Patterns**: Standard REST CRUD operations with Zod validation, role-based middleware, and consistent error handling.

## External Dependencies

- **Database**: Neon (serverless PostgreSQL)
- **AI**: OpenAI API
- **Google Services**: Google Sheets API (via `googleapis` package)
- **UI Libraries**: Radix UI, Lucide React, FontAwesome