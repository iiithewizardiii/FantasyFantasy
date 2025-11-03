# Fantasy Fantasy Character Creator

## Overview

Fantasy Fantasy is a web-based character creator and content management system for a fantasy role-playing game. It enables users to create, manage, and organize characters, NPCs, abilities, traits, rewards, and loot tables. The application also includes features like an AI Assistant for character roleplaying, a Gear Generator, Tavern Games with a gold economy, and a comprehensive AI RPG game system with turn-based combat, world exploration, and character progression. The project aims to provide a rich, interactive platform for fantasy game enthusiasts.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
- **Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS with custom CSS variables, Radix UI primitives, shadcn/ui
- **Routing**: Wouter
- **State Management**: React Hook Form (local form state), TanStack Query (server state)
- **Build Tool**: Vite

### Backend
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM
- **Database**: PostgreSQL (via Neon serverless)
- **API Design**: RESTful

### Core Features & Design
- **Modular Component Architecture**: Organized by feature (characters, abilities, ui).
- **Authentication System**: Role-based access control with two user roles:
  - **Admin Role**: Full access to all features including CMS Admin (Characters, Abilities, Traits, NPCs), Image Management, and Loot Tables
  - **Default Role**: Access to public features (Games, Gear Generator, Tavern Games, Rules, etc.) but restricted from CMS Admin, Images, and Loot Tables
  - Password-based authentication using bcrypt hashing
  - Session management with secure HTTP-only cookies
  - Login/Signup pages with form validation
  - Initial admin account: admin@fantasy.com / admin123
- **Character Management & Ownership**: Core feature for creating and managing player characters with identity profiles, stat allocation, ability/trait assignment, portrait uploads, and backstory creation. Includes an AI Assistant feature for roleplaying, configurable with custom system prompts or OpenAI Assistant mode, and optional world data enrichment. Ownership-based access control:
  - **All authenticated users** can create characters (stored with createdBy field)
  - **Non-admin users** can only view, edit, and delete their own characters
  - **Admin users** can view, edit, and delete all characters
  - **Characters page** (admin-only): Two tabs separate "Admin Characters" (created by admins) from "Player Characters" (created by non-admin users)
  - **AI RPG access**: All authenticated users can use the AI RPG with characters they own
  - Backend enriches character data with `createdByRole` for proper admin/player tab filtering
- **Settings Page**: Manages application-wide settings and maps characters to specific OpenAI Assistants.
- **Abilities System**: Manages character abilities with effects and targeting. (Admin-only access)
- **Traits System**: Manages character traits that modify stats or provide passive effects. (Admin-only access)
- **NPC Management**: Simplified character structure for non-player characters. (Admin-only access)
- **Loot Tables & Rewards**: Defines reward systems and drop tables for game mechanics. (Admin-only access for Loot Tables)
- **Images Management System**: Centralized library for reusable image assets (portraits, icons) stored as base64 in the database, browsable by category. (Admin-only access)
- **Gear Generator**: Generates random fantasy gear by combining modifiers, prefixes, items, and suffixes from an external Google Sheet, with configurable affix percentages and rarity-based color coding.
- **Tavern Games & Gold System**: Casino-style mini-games (Embers - fantasy blackjack with Dragon abilities and dealer card reveal animation, Chase - rune-based dice game) integrated with the authentication system. Each authenticated user has a gold balance (default 500 for new accounts) tracked in the auth_users table. Games use the authenticated user's gold directly without separate user selection. Embers includes progressive dealer card reveals with 800ms delays after player Holds, creating dramatic tension. All game routes reload user balance from database before gold operations to prevent stale balance bugs. Admins can add 1000 gold to their account via the CMS Admin dashboard. Comprehensive rules documented on the Rules page.
- **Tavern Games Analytics**: Admin-only analytics dashboard (accessible via CMS Admin → Tavern Games → Analytics) tracking game performance metrics:
  - **Total Gold Bet**: Aggregate of all ante and focus bets across all games
  - **Average Initial Bet (Embers)**: Mean ante bet for Embers games
  - **Average Initial Bet (Chase)**: Mean ante bet for Chase games (excluding focus bets)
  - **House Net Winnings**: Total house profit/loss (can be negative if players winning)
  - All game results are stored in tavern_game_history table with timestamp, bet amounts, payouts, and net profit
- **AI RPG Game System**: A full-featured old-school CRPG with turn-based tactical combat (with loading spinner during action execution), XP/leveling, item-centric progression, node-based world exploration with an interactive map (750px height, full-width layout), quest system, inventory, achievements, and dialogue system. Utilizes existing game components and has its own dedicated database architecture. Player progress tracking includes XP, kill count, and quests completed, displayed in the AI RPG Dashboard.
- **Player Progress Tracking**: Automatic progress record creation for all characters with storage methods (`getPlayerProgress`, `createPlayerProgress`, `ensurePlayerProgress`). Progress data is automatically included when fetching characters and created when new characters are added. UI displays default values (0 XP, 0 Kills, 0 Quests) when progress data is missing.
- **RPG Page**: Interactive character display system with three-column layout (200px width each, scaled down by 1/3 from original design). Features include:
  - **Character Selection**: On first visit, users choose from their available characters via a dialog selector. Selection is persisted in localStorage for subsequent visits
  - **Dynamic Display**: Selected character's portrait appears as the main center image with character name displayed above
  - **Stat Overlays**: Four corner overlays on the character portrait showing Lvl (character level), HP (current HP), Gold (placeholder: 100), and Ele (placeholder: 100)
  - **Stat Buttons**: Left frame contains three stat sections with labels above buttons:
    - STR label + button showing character's strength value
    - INT label + button showing character's intelligence value
    - SPD label + button showing character's speed value
    - Buttons display "—" and are disabled when no character is selected
  - **Layout**: Left frame (44x44px stat buttons), center column shows character portrait and placeholder image (200x200px squares), right frame contains WEAP/ARM/GEAR buttons (44x44px)
  - **Action Buttons**: Three bottom buttons (A, B, C) aligned horizontally (64px tall)
  - **Action Feed**: Scrollable text feed below the three columns for future game actions
  - All proportions scaled to 2/3 of original size with 7px gaps between elements
  - Route: `/rpg-page` (requires authentication)
- **The Stronghold**: Persistent idle game system where players build and defend their stronghold. Features include:
  - **Resource Management**: Three resource types (Magic, Military, Monetary) generated passively based on power distribution
  - **Building System**: 15 purchasable items organized in three categories: Monetary (6 items: granary, dungeon, great hall, tavern, pool, forge), Military (6 items: stables, garrison, walls, towers, battlements, machines), Magic (3 items: spells, enchantments, artifacts). Items can be purchased with category-specific resources and upgraded with Element currency
  - **Upgrade System**: Item upgrades use Element currency with configurable cost multiplier (default: cost = item level × multiplier). Multiplier adjustable in Admin Configuration
  - **Game Loop**: Server-side setInterval runs every minute, accruing XP, resources, and Element currency based on configurable rates
  - **Combat System**: Periodic round-based attacks where defender HP = powerTotal * level. Awards XP on victory/defeat with automatic level-up checks
  - **Power Distribution**: Players allocate total power across three categories (Magic, Military, Monetary) affecting resource generation and combat strength
  - **Admin Configuration**: Complete admin panel (CMS Admin → Stronghold → Configuration) for adjusting game mechanics, item costs, upgrade cost multiplier, XP thresholds, attack intervals, and event messages
  - **Admin Reset**: Admin-only reset button in Stronghold UI that resets the user's stronghold to default state (Level 1, Power 3, all resources/Element at 0) with confirmation dialog
  - **Admin Attack Trigger**: Admin-only "Attack" button in Stronghold UI that manually triggers an attack phase, bypassing the timer. Executes combat, awards XP, checks for level-up, and resets the attack timer. Game progression continues normally after the triggered attack.
  - **Attack Phase Image Behavior**: Dynamic image switching with sequential notification flow:
    - **Step 1 - Attack Phase**: Main image immediately switches to attack image when Attack phase begins
    - **Step 2 - Toast Notification**: After attack completes, shows toast notification with victory/defeat result and XP awarded
    - **Step 3 - Result Overlay**: 2 seconds after toast, displays centered overlay on attack image with detailed results and Build button
    - **Step 4 - Dismiss**: Clicking Build button dismisses overlay and returns to default stronghold image
    - **Detection System**: Monitors both phase transitions and event feed for new attack events (supports manual and automatic attacks)
  - **Countdown Timer**: Real-time countdown display showing seconds until next resource refresh (60-second cycle), locks at 0 until new data arrives from backend
  - **Image Overlays**: Two badge overlays on the stronghold image - phase indicator (top-left showing "Build Phase" or "Attack Phase") and attack countdown (bottom-right showing "Next Attack: Xm Ys" until next attack)
  - **Event Feed System**: Persistent, scrollable event feed tracking all player actions with configurable retention:
    - **Event Types**: Power distribution, item purchases, upgrades, attacks (victory/defeat), level-ups, and stronghold resets
    - **Database**: stronghold_event_feed table with indexed user_id and timestamp for query performance
    - **Pruning**: Automatic event pruning keeps only maxEventFeedMessages (default 100, range 1-500) per user
    - **Display**: Scrollable container (h-[200px]) showing newest events first with timestamps (HH:MM:SS format)
    - **Auto-refresh**: Frontend queries every 10 seconds for real-time updates
    - **Configuration**: Admin-configurable retention limit via CMS Admin → Stronghold → Configuration
    - **Message Templates**: All event messages support variable replacement (e.g., "You have built new {itemName}!")
  - **XP Progress Bar**: Visual progress indicator in the Stronghold header showing XP progress toward next level:
    - **Calculation**: Displays relative progress within current level (currentXP - levelStartXP) / (nextLevelXP - levelStartXP)
    - **Tooltip**: Shows "Current XP / XP Needed for Next Level" on hover
    - **Max Level**: Shows 100% progress when at maximum level
    - **Auto-refresh**: Updates every 10 seconds with stronghold state
  - **Security**: Item name whitelist validation, JSONB shape checks, strict authorization using req.user.id from session
  - **UI Features**: Auto-refresh every 10 seconds, buy modals with category-specific item listings, upgrade dialogs showing cost and current Element balance, power distribution interface, XP progress bar with tooltip, event feed with real-time updates, admin debug view, countdown badges, dual image overlays
  - **UX Improvements**: Unpurchased items (count=0) are dimmed and non-clickable; only owned items can be clicked to open upgrade dialog
  - Routes: `/stronghold` (player page), `/stronghold-config` (admin only)
- **Database Schema**: Core entity tables for Characters/NPCs, normalized abilities, simple traits, junction tables for loot and character-assistant mappings, images table, auth_users table (authentication with gold column for Tavern Games currency), player_progress table (XP/leveling tracking for AI RPG), tavern_game_history table (stores all game results for analytics), strongholds table (player stronghold state with JSONB items), stronghold_config table (global game configuration), and stronghold_event_feed table (user action history with indexed queries). The auth_users gold column defaults to 500 for all new accounts.
- **API Patterns**: Standard REST CRUD operations with query parameter-based search, Zod validation, role-based middleware protection (requireAuth, requireRole), and consistent error handling. Character endpoints include progress data in responses. Stronghold endpoints enforce user-specific authorization and validate JSONB structures.
- **Client-Server Communication**: TanStack Query for server state management, React Hook Form for client-side forms, Base64 encoding for image uploads, and session-based authentication state.

## External Dependencies

- **Database**: Neon (serverless PostgreSQL)
- **AI**: OpenAI API (for AI Assistant feature)
- **Google Services**: Google Sheets API (via `googleapis` package for Gear Generator)
- **UI Libraries**: Radix UI, Lucide React, FontAwesome