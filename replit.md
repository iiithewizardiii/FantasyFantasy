# Fantasy Fantasy Character Creator

## Overview

Fantasy Fantasy is a web-based platform for a fantasy role-playing game (RPG) focused on character creation, management, and organization. It offers an AI Assistant for character roleplaying, a dynamic Gear Generator, casino-style Tavern Games with a gold economy, a comprehensive AI RPG game system with turn-based combat and world exploration, and a persistent "Stronghold" idle game. The platform also includes a robust LoreEngine for world-building, enabling users to create and manage historical events, maps, and locations. The project aims to provide a rich, interactive experience for RPG enthusiasts with a focus on deep customization and engaging gameplay loops.

## User Preferences

Preferred communication style: Simple, everyday language.

Testing Credentials (CRITICAL):
- Admin testing account: test@fantasyfantasy.com / password321
- Always use this account for all automated testing and manual verification

## System Architecture

### Core Features & Design
- **Frontend**: React 18 (TypeScript), Tailwind CSS, Radix UI, shadcn/ui; Wouter for routing; React Hook Form for local state; TanStack Query for server state; Vite as build tool.
- **Backend**: Node.js with Express.js (TypeScript, ES modules); Drizzle ORM with PostgreSQL (Neon serverless); RESTful API design.
- **Authentication**: Role-based access control (Admin, Default) with password hashing (bcrypt) and secure session management.
- **Character Management**: Full CRUD for characters, abilities, and traits with AI roleplaying assistance (OpenAI Assistant API), including ownership-based access control.
- **Admin CMS**: Manages game assets (Abilities, Traits, Classes, NPCs, Loot Tables), RPG Images, Explore Branches with Discovery Outcome item rewards (Currency/Gear/Treasure), Levels, NPC XP Rewards, Quests, Gear Effects (Weapon, Armor, Item categories with various affixes and a Combinations Calculator), Crafting system (Recipes, Crafting Materials, Treasure with Sets for organization), and All Gear Analytics with bulk deletion. Also includes configuration interfaces for Battle System parameters, Daily Rewards, and LoreEngine entities. Features a Battle Tester for simulating combat between any Characters or NPCs with real-time action feed, detailed battle math logs, and round-by-round summaries. Navigation organized with collapsible sections including a "Rewards" subsection under General containing Daily Rewards, Loot Tables, and Rewards Management. Rewards Management system features comprehensive reward creation with 5 types (Currency, Gear, Treasure, Crafting Materials, XP), dynamic forms that adapt based on reward type, JSONB config storage for type-specific configurations, integration with existing Gear/Treasure/Materials systems for specific item selection, config preservation during edits using useRef guards, search and filter functionality, and human-readable config summaries on reward cards. Reward Distribution Service handles actual reward granting to players when loot tables are rolled or rewards are claimed, supporting random selection from database tables for Treasure and Crafting Materials, dynamic gear generation, currency addition, and XP awards with level-up logic. **Admin Dashboard Analytics**: Main CMS dashboard (`/admin`) features a responsive grid of analytics cards linking to various sections with real-time statistics including Character counts (admin/player/total), unique Gear count, total Images, visible Locations, and published Timeline Events. Cards provide quick navigation to Characters page, Gear management, Images library, Battles, Tavern Analytics, Stronghold Config, and World Map.
- **Gear Generator**: Dynamically creates random fantasy gear (weapons, armor, and items) from Admin CMS Gear Effects database, featuring configurable affix percentages, color-coded rarity, and direct addition to admin inventory. Includes dedicated backend endpoints and UI at `/gear`.
- **Tavern Games**: Casino-style mini-games ("Embers", "Chase") with a persistent gold economy and an interactive "Chat with the Barkeep" (OpenAI Assistant API).
- **AI RPG Game System**: Features turn-based combat (FantasyBattleCore), XP/leveling, item progression, node-based world exploration, quests, inventory, achievements, and dialogue. Utilizes a state-based action system for exploration, scenarios, and combat, with configurable combat math parameters managed via an Admin CMS interface. Character portrait displays real-time Gold and Element balances that update automatically when currency rewards are received.
- **The Stronghold**: A persistent idle game with resource management (Magic, Military, Monetary), building/upgrading, a server-side game loop, and power distribution.
- **Player Dashboard**: Main user interface with a sticky stats bar, responsive three-column layout (navigation, main content, activity feed), character selection, faction system, and world map. Displays real character data, user's created characters, and an "Active Keepers" counter.
- **User XP and Leveling System**: Account-level progression with XP earning and leveling based on configurable thresholds from Admin CMS.
- **Crafting and Forging System**: Recipe-based crafting with polymorphic inventory management (Gear, Treasure, Crafting Materials). Admin CMS manages recipes, materials, treasure, and treasure sets for organization. Treasure items can be assigned to sets for thematic grouping. Frontend provides an inventory viewer (`The Collection Page`) with small square thumbnails for all item types and a crafting interface (`The Forge Page`).
- **Daily Rewards Pool System**: Configurable rotating reward system allowing users to claim daily rewards (gold, element, gear) from a pool, managed via Admin CMS and integrated into the dashboard.
- **LoreEngine - World Building System**: Comprehensive timeline and world management. Enables creation of historical events with dates, categories, locations, and participants, including AI event generation. Features an interactive World Map for both admin and players, displaying events on location tooltips. Includes customizable event categories and a public timeline view (`Chronicles Page`).
- **Class Management System**: Database-backed character class management with slug-based referential integrity. Full CRUD in Admin CMS. Abilities and Character creation dynamically fetch and use these classes.
- **Team Positions System**: Database-backed team roster position management with slug-based referential integrity and class restrictions. Admin CMS provides full CRUD for positions with active/inactive toggles and class multi-select.
- **Team Roster System**: Complete roster management on the Dashboard Fantasy tab with 8 position slots. Supports character assignment, class restriction enforcement, and duplicate character prevention across slots.
- **Gear Thumbnail System**: RPG page displays equipped gear with thumbnail images sourced from the Admin CMS. All gear generation automatically includes `thumbnailId` in affixes for display.
- **Battle Tester System**: Admin-only testing tool for simulating battles between any two Characters or NPCs. Features combatant selection, Ability Filter toggle (All/Own modes for filtering displayed abilities), ability-based combat execution, real-time stats display with HP bars and active effects, action feed showing all combat events, detailed battle math log with all calculations, round-by-round progression, automatic winner determination, comprehensive battle summaries, and a Reset button to return to initial selection screen at any point during battle. Fully integrated with configurable Battle System parameters and RPGBattleService.
- **Database Schema**: PostgreSQL with Drizzle ORM, including tables for characters, abilities, traits, classes, NPCs, loot, images, authentication, player progression, tavern game history, stronghold state, RPG battle state, factions, levels, team_roster, LoreEngine entities (eventCategories, events, mapPins, locations, auditLogs), crafting system entities (recipes, crafting_materials, treasure_sets, treasure, inventory), battle_config for combat parameters, and rewards (with JSONB config field for type-specific configurations supporting currency, gear, treasure, crafting_material, and xp reward types).
- **API Patterns**: Standard REST CRUD operations with Zod validation, role-based middleware, and consistent error handling.

## External Dependencies

- **Database**: Neon (serverless PostgreSQL)
- **AI**: OpenAI API
- **Google Services**: Google Sheets API
- **UI Libraries**: Radix UI, Lucide React, FontAwesome