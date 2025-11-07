# Fantasy Fantasy Character Creator

## Overview

Fantasy Fantasy is a web-based platform for a fantasy role-playing game, allowing users to create, manage, and organize characters, NPCs, abilities, traits, rewards, and loot. It includes an AI Assistant for character roleplaying, a Gear Generator, casino-style Tavern Games with a gold economy, a comprehensive AI RPG game system with turn-based combat and world exploration, and a persistent "Stronghold" idle game. The project aims to provide a rich, interactive experience for fantasy game enthusiasts.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Core Features & Design
- **Frontend**: React 18 with TypeScript, Tailwind CSS, Radix UI, shadcn/ui for styling; Wouter for routing; React Hook Form for local state; TanStack Query for server state; Vite as build tool.
- **Backend**: Node.js with Express.js, TypeScript, ES modules; Drizzle ORM with PostgreSQL (Neon serverless); RESTful API design.
- **Authentication**: Role-based access control (Admin, Default) with password hashing (bcrypt) and secure session management.
- **Character Management**: Create, manage, and assign abilities/traits to characters. Includes an AI Assistant for roleplaying, configurable with custom prompts or OpenAI Assistant mode. Ownership-based access control ensures users manage their own characters, while Admins can manage all. Characters are linked to player progress for the AI RPG.
- **Admin CMS**: Dedicated sections for managing Abilities, Traits, NPCs, Loot Tables, and an Image Management System. The Image Manager supports full CRUD operations including uploading new images, editing image metadata (name, category, description), replacing image files while preserving references, and deleting images. Images are stored as base64 data. Includes RPG Images section for configuring event images (e.g., treasure discovery) displayed in the RPG game, with image selection from the existing image manager. Includes Explore Branches section for creating and managing exploration paths with hierarchical outcomes (branch → option → sub-option). Each branch is categorized as City, Wilderness, or Dungeon, with branches grouped by category in the admin interface. Branches, options, and sub-options all support full CRUD operations (create, edit, delete). Sub-options feature configurable outcome types (Encounter/Discovery/Event), associated images, and action feed text. Multiple active branches enable randomized exploration experiences. Includes Levels management system with 50 pre-configured character levels (1-50), each with XP requirements calculated using the formula XP = 500 × Level × (Level - 1). Admin can edit XP values with validation ensuring monotonically increasing progression. Includes NPC XP Rewards management under RPG section, allowing admins to configure the XP awarded when each NPC is defeated in combat. Defaults to 1 XP per NPC with inline editing support. The RPG section now includes a dedicated Quests page for quest management specific to the RPG system (separate from AI RPG quests). Includes comprehensive Gear Effects management under General section with three main categories (Weapon, Armor, Item), each containing six subsections (Modifier, Prefix, Item, Suffix, Legendary, Radiant). Admins can create named gear effects with three effect types: Stat effects (boost character stats while equipped), Damage effects (reduce target HP), and Trigger effects (activate stat or damage effects each time used). Each effect includes a Target field ('self' or 'enemy') that determines whether the effect applies to the user or opponent in combat. Effects are stored in JSONB with expandable lists per subsection. Full CRUD operations supported with dialog-based creation/editing interface. A migration endpoint (POST /api/gear-effects/migrate-target) recursively adds default 'self' targets to legacy effects at all nested levels. The Gear Management page features a Combinations Calculator with four buttons: a purple "Total Gear" button showing total combinations across all sections, and individual buttons for Weapons, Armor, and Items displaying section-specific calculations. The calculator displays combinations by affix count (1-5 affixes plus radiant legendaries) with real-time calculations based on current database counts using formulas: 1 Affix = items, 2 Affixes = items × (modifiers + prefixes + suffixes), 3 Affixes = items × (modifier×prefix + modifier×suffix + prefix×suffix), 4 Affixes = items × modifiers × prefixes × suffixes, Legendary = legendary count, Radiant Legendary = legendaries × radiants.
- **Gear Generator**: Dynamically generates random fantasy gear based on data from an external Google Sheet.
- **Tavern Games**: Casino-style mini-games (Embers, Chase) with a persistent gold economy integrated with user accounts. Includes admin analytics for game performance.
- **AI RPG Game System**: A full-featured CRPG with turn-based combat, XP/leveling, item progression, node-based world exploration, quests, inventory, achievements, and dialogue. Player progress is tracked and displayed.
- **RPG Page**: Interactive character display system with character selection, dynamic stat overlays, equipment buttons, and an action feed. Features a state-based action system with five distinct modes:
  - **Initial Mode**: Buttons display Explore, Battle, Quest. Explore uses admin-managed Explore Branches system. Quest loads scenario-specific actions from Google Sheets "RPG" tab.
  - **Explore-Options Mode**: Displays branch options (e.g., City, Wilderness, Dungeon) as A/B/C buttons from a randomly selected active explore branch.
  - **Explore-Sub-Options Mode**: Shows sub-options for the selected exploration path as A/B/C buttons, each with configurable outcomes.
  - **Scenario Mode**: Clicking Quest transitions to scenario-driven gameplay with context-specific actions (A, B, C) from Google Sheets.
  - **Battle Mode**: Clicking Battle or selecting an Encounter outcome initiates turn-based 1v1 combat using the FantasyBattleCore system. Features include:
    - Random NPC opponent selection from database
    - Player ability selection via A/B/C buttons with hover tooltips displaying ability effects
    - **Ability Tooltips**: Interactive tooltips appear when hovering over ability buttons during battle, showing formatted effect descriptions (e.g., "Damage -2-10 (Enemy)", "Heal +5-8 (Self)"). Tooltips display effect type, damage/heal range, target, and duration. Backend endpoint `GET /api/rpg/abilities?ids=1,2,3` fetches abilities with effects for authenticated users.
    - Initiative-based combat with d50 rolls
    - Attack/defense calculations using character stats (strength, intelligence, awareness, accuracy)
    - Damage and healing with stat modifiers
    - Active effects system for buffs/debuffs
    - Persistent action feed displaying complete combat history
    - **Admin Debug Log**: Admin-only scrolling dialogue box below action feed showing detailed battle math including every RNG roll (d50 initiative, d100 attack/defense), ability usage with full damage/healing calculations (base + stat modifiers), status effects with durations, and complete round-by-round combat breakdowns. Styled with dark background, yellow border, and color-coded monospace text for readability. Server-side security ensures debugLog data is only included in API responses for admin users, preventing non-admins from accessing detailed battle mechanics even via network inspection.
    - Victory/defeat conditions with battle state persistence
    - Database storage of battle state for round-by-round progression (including debugLog for admins)
  - Admin controls include: "New Game" button to restart the entire game session with character selection, "Scenario" button to reset from any mode back to initial Explore/Battle/Quest choices, and "Change Image" button for customizing RPG page images. The Change Image dialog allows admins to select both the main character portrait background image and the placeholder image (shown below the character when not in battle), with thumbnail previews in dropdown selectors for easy visual identification.
- **The Stronghold**: A persistent idle game where players build and defend a stronghold. Features include resource management (Magic, Military, Monetary), a building and upgrade system, server-side game loop for resource generation and combat, and power distribution mechanics. Includes an extensive admin configuration panel for game mechanics, an admin-only reset function, and a manual attack trigger. Dynamic image switching, toast notifications, countdown timers, and an event feed with configurable retention enhance the user experience.
- **Database Schema**: Utilizes PostgreSQL for various entities including characters, abilities, traits, NPCs, loot, images, authentication (with gold balance and player progression stats: level, xp, element), player progress, tavern game history, stronghold state (using JSONB for items), stronghold configuration, event feeds, and RPG battle state (for tracking active battles with HP, effects, combat logs, and admin debugLog for detailed battle math).
- **API Patterns**: Standard REST CRUD operations with Zod validation, role-based middleware, and consistent error handling.

## External Dependencies

- **Database**: Neon (serverless PostgreSQL)
- **AI**: OpenAI API
- **Google Services**: Google Sheets API (via `googleapis` package)
- **UI Libraries**: Radix UI, Lucide React, FontAwesome