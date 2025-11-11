# Fantasy Fantasy Character Creator

## Overview

Fantasy Fantasy is a web-based platform for a fantasy role-playing game (RPG) designed for creating, managing, and organizing characters, NPCs, abilities, traits, rewards, and loot. The platform offers a rich, interactive experience with features such as an AI Assistant for character roleplaying, a dynamic Gear Generator, casino-style Tavern Games with a gold economy, a comprehensive AI RPG game system featuring turn-based combat and world exploration, and a persistent "Stronghold" idle game. It also includes a robust LoreEngine for world-building, allowing users to create and manage historical events, maps, and locations.

## User Preferences

Preferred communication style: Simple, everyday language.

**Testing Credentials (CRITICAL):**
- Admin testing account: test@fantasyfantasy.com / password321
- Always use this account for all automated testing and manual verification

## System Architecture

### Core Features & Design
- **Frontend**: React 18 with TypeScript, Tailwind CSS, Radix UI, shadcn/ui for styling; Wouter for routing; React Hook Form for local state; TanStack Query for server state; Vite as build tool.
- **Backend**: Node.js with Express.js, TypeScript, ES modules; Drizzle ORM with PostgreSQL (Neon serverless); RESTful API design.
- **Authentication**: Role-based access control (Admin, Default) with password hashing (bcrypt) and secure session management.
- **Character Management**: Full CRUD for characters, abilities, and traits with AI roleplaying assistance (OpenAI Assistant API). Ownership-based access control and admin oversight.
- **Admin CMS**: Dedicated sections for managing game assets (Abilities, Traits, NPCs, Loot Tables), an Image Management System (base64 storage, CRUD for images and metadata), RPG Images for event configuration, Explore Branches for hierarchical exploration paths (City, Wilderness, Dungeon categories with configurable outcomes), Levels (50 pre-configured, XP editable), NPC XP Rewards, Quests, a comprehensive Gear Effects management system (Weapon, Armor, Item categories with Modifier, Prefix, Item, Suffix, Legendary, Radiant subsections, stat/damage/trigger effect types, target configuration, and a Combinations Calculator), and crafting system management (Recipes with dynamic ingredients and gear configuration, Crafting Materials with Tome support, Treasure).
- **Gear Generator**: Dynamically generates random fantasy gear using external data.
- **Tavern Games**: Casino-style mini-games (Embers, Chase) with a persistent gold economy. Includes an interactive "Chat with the Barkeep" powered by OpenAI Assistant API.
- **AI RPG Game System**: A full-featured CRPG with turn-based combat (FantasyBattleCore), XP/leveling, item progression, node-based world exploration, quests, inventory, achievements, and dialogue. Features a state-based action system with modes for exploration, scenarios, and combat. Combat includes initiative, ability selection with tooltips, stat-based calculations, active effects (buffs/debuffs with visual indicators), a persistent action feed, and an admin-only debug log for detailed battle math.
- **The Stronghold**: A persistent idle game featuring resource management (Magic, Military, Monetary), building/upgrading, server-side game loop, and power distribution. Includes admin configuration, reset functions, and dynamic UI elements.
- **Player Dashboard**: Main hub featuring sticky stats bar (Gold, Portrait, Username/Level/XP, Faction, Element), three-column responsive layout with left navigation sidebar (Stronghold, RPG, Tavern Games, The Pool buttons with Collection and Forge cards at bottom), center tabbed main content area (World Map, Fantasy), and right Feed panel displaying activity. Displays real character data with ownership-based character selection (users see their own created characters). Includes click-to-edit portrait functionality allowing users to select from Character category images. Features redesigned faction system with click-to-edit faction selection, allowing users to choose from actual factions (with names, descriptions, and thumbnails) rather than raw images. The session endpoint enriches user data server-side by joining factions and images tables, returning factionName and factionThumbnail fields, and automatically recalculates user level based on current XP using the Admin CMS levels table. New users automatically receive a default character on signup with proper ownership tracking (created_by field). The World Map section displays an "Active Keepers" counter showing the number of users who have been active within the last 30 minutes, auto-refreshing every minute. Admins can click the Active Keepers count to view a detailed scrollable list of all active users with their usernames and relative last active times (e.g., "5 minutes ago"). The Feed panel spans the full height of the right column and displays published World Events from the Chronicles system. Links to The Collection and The Forge pages in the navigation sidebar.
- **User XP and Leveling System**: Account-level progression system where users earn XP and level up based on thresholds configured in the Admin CMS Levels page (50 levels pre-configured). The system automatically calculates user levels based on total XP using the levels table. API endpoints allow awarding XP to users (POST /api/auth/user/award-xp), fetching XP progress including next level requirements (GET /api/auth/user/xp-progress), and the session endpoint automatically recalculates level on every request. Storage layer includes awardUserXp method that adds XP and returns level-up status. Level calculation utilities in server/levelUtils.ts handle all XP-to-level conversions dynamically from the database.
- **Crafting and Forging System**: Comprehensive recipe-based crafting system featuring polymorphic inventory management and gear generation. Includes:
    - **Database Design**: Polymorphic inventory table (userId, itemType, itemId, quantity, optional gearPayload for gear instances) managing Gear, Treasure, and Crafting Materials. PostgreSQL sequence (gear_id_seq) for atomic, collision-proof gear ID generation initialized on server startup. Four crafting tables: recipes (up to 5 ingredients, discriminated union for results), crafting_materials (with Tome support via recipeId), treasure, and inventory.
    - **Admin CMS - Recipes**: Dynamic ingredient builder supporting up to 5 ingredients, result type selection (simple items or gear), success chance configuration, faction/element bonus multipliers, and gear affix recipe payload (category, rarity tier, modifier/prefix/item/suffix/legendary/radiant selections) integrated with existing gear_effects system.
    - **Admin CMS - Crafting Materials**: Name, thumbnail, description, and optional recipeId field for Tomes that unlock specific recipes in The Forge.
    - **Admin CMS - Treasure**: Name, thumbnail, description for collectible items.
    - **The Collection Page**: Three-tab inventory viewer displaying player's Gear (with affix-generated names and stats), Treasure, and Crafting Materials with search, filtering, and visual thumbnails.
    - **The Forge Page**: Recipe-based crafting interface with 5 ingredient slots, optional Tome selector (pre-populates recipe ingredients), real-time success chance calculation (base + faction/element bonuses), FORGE button with success/failure feedback, ingredient consumption on attempt, and admin-only debug output showing calculation details.
    - **Forge Service**: Recipe matching engine, success probability calculation with user faction/element bonuses, atomic item consumption, gear generation using existing affix system, and result delivery to player inventory. Uses PostgreSQL sequence for gear ID uniqueness guarantees.
- **LoreEngine - World Building System**: A comprehensive timeline and world management system. Includes:
    - **World Events**: Create and manage historical events with date/time, custom categories, location, images, effects tracking (characters, realms, races, factions), participants, and publish status. Features AI event generation.
    - **Event Categories**: Customizable color-coded categories for events.
    - **World Map**: Interactive map system available in both admin CMS and player dashboard. Admin version includes click-to-place location workflow with placement mode. Features green location pins with labels, hover tooltips (showing thumbnail/name/description/coordinates), click popovers (admin: Edit/Delete controls; dashboard: read-only info), and ESC key to cancel placement mode.
    - **WorldMapViewer Component**: Shared read-only map viewer component displaying map images with location pins, tooltips on hover, and popovers on click. Used in both admin and dashboard contexts.
    - **Locations**: World locations stored with x/y percentage coordinates, name, description, and optional thumbnail images. Admin workflow: click "Add Location" → click map position → fill dialog → location appears as green pin on map with interactive popover.
    - **Chronicles Page**: Public-facing timeline view with filters and search for exploring world history.
    - **Audit Logs**: Automatic tracking of all create/update/delete operations with user attribution.
- **Database Schema**: PostgreSQL with Drizzle ORM. Tables for characters (with created_by ownership tracking), abilities, traits, NPCs, loot, images, authentication (with xp and level fields for user progression, factionId field linking to factions table), player progression, tavern game history, stronghold state, RPG battle state (including debug logs), factions (with thumbnail_id linking to images), levels (configurable XP thresholds for each level), LoreEngine entities (eventCategories, events, mapPins, locations, auditLogs), and crafting system (recipes, crafting_materials, treasure, inventory with polymorphic design). PostgreSQL sequence gear_id_seq for unique gear instance IDs.
- **API Patterns**: Standard REST CRUD operations with Zod validation, role-based middleware, and consistent error handling.

## External Dependencies

- **Database**: Neon (serverless PostgreSQL)
- **AI**: OpenAI API
- **Google Services**: Google Sheets API (via `googleapis` package)
- **UI Libraries**: Radix UI, Lucide React, FontAwesome