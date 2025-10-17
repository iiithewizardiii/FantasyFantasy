# Fantasy Fantasy Character Creator

## Overview

Fantasy Fantasy is a comprehensive web-based character creator and content management system for a fantasy role-playing game. The application allows users to create, manage, and organize characters, NPCs, abilities, traits, rewards, and loot tables through an intuitive interface.

## User Preferences

Preferred communication style: Simple, everyday language.

## Environment Variables

- **DATABASE_URL**: PostgreSQL connection string for the main Fantasy Fantasy database
- **OPENAI_API_KEY**: OpenAI API key for AI Assistant feature
- **WORLD_DATA_API_URL** (optional): URL to external Replit app API that provides world/lore data for AI context enrichment

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **UI Components**: Radix UI primitives with shadcn/ui component library
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: React Hook Form for form state, TanStack Query for server state
- **Build Tool**: Vite for fast development and optimized production builds

### Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Database**: PostgreSQL (via Neon serverless)
- **API Design**: RESTful API with consistent error handling

### Component Structure
The frontend follows a modular component architecture:
- **Pages**: Route-level components (characters, abilities, traits, NPCs, rewards, loot tables)
- **Components**: Reusable UI components organized by feature (character/, npc/, ui/)
- **Shared**: Common schemas and types shared between client and server

## Key Components

### Character Management System
- **Purpose**: Core feature for creating and managing player characters
- **Features**: Identity profiles, stat allocation, ability/trait assignment, portrait uploads, backstory creation
- **Implementation**: Multi-tab form interface with real-time preview
- **AI Assistant**: Each character has an AI-powered chat interface that uses OpenAI to roleplay as the character. The system supports two modes:
  - **Custom System Prompt Mode** (default): Uses OpenAI Chat Completions API with dynamically generated system prompts that include character stats, abilities, traits, and backstory
  - **OpenAI Assistant Mode**: When configured in Settings, uses pre-configured OpenAI Assistants for more sophisticated character personalities with custom instructions and knowledge
  - Both modes support optional world data enrichment from WORLD_DATA_API_URL environment variable
  
### Settings Page
- **Purpose**: Configure application-wide settings and OpenAI Assistant assignments
- **Features**: 
  - **Character-Assistant Mapping**: Connect characters to specific OpenAI Assistants for enhanced AI chat experiences
  - **Assistant Selection**: Dropdown interface showing available assistants from your OpenAI account
  - **Flexible Configuration**: Multiple characters can share the same assistant, or each can have their own
- **Implementation**: Server-side fetches assistants from OpenAI API, stores mappings in database
- **Database**: `character_assistants` table with character_id → assistant_id mappings

### Abilities System
- **Purpose**: Manage character abilities with effects and targeting
- **Architecture**: Main abilities table with related effects table for flexible ability design
- **Features**: Class-based filtering, duration management, effect targeting (enemy/self/party)

### Traits System
- **Purpose**: Character traits that modify stats or provide passive effects
- **Implementation**: Simple name/description model with many-to-many relationships

### NPC Management
- **Purpose**: Create and manage non-player characters
- **Design**: Mirrors character structure but simplified for game master use

### Loot Tables & Rewards
- **Purpose**: Define reward systems and drop tables for game mechanics
- **Architecture**: Rewards (items/currency/XP) linked to loot tables with drop chances and quantities

### Images Management System
- **Purpose**: Centralized library for managing reusable image assets (portraits, icons, etc.)
- **Features**:
  - Upload images with name, description, and category
  - Browse images by category (Character, NPC, Item, Location, Faction, Other)
  - Search functionality across names and descriptions
  - Reusable ImageSelector component for choosing or uploading images
- **Implementation**: 
  - Images stored as base64 data in database
  - ImageSelector integrated into Character and NPC forms
  - Two selection modes: library browsing or direct upload
  - Migration script (`scripts/populate-images.ts`) to import existing images
- **Database**: `images` table with name, description, imageData (base64), and category fields
- **Current Content**: 35 images including 8 character portraits, 25 ability icons, and 2 NPC portraits

### Gear Generator
- **Purpose**: Generate random fantasy gear/equipment by combining modifier, prefix, item, and suffix components
- **Features**:
  - Configurable affix percentages (1-affix, 2-affix, 3-affix, 4-affix) that must total 100%
  - Random roll system (1-100) determines gear complexity based on percentages
  - Pulls random data from external Google Sheets database
  - Generates gear with varying complexity:
    - 1-affix: Just the gear item (e.g., "Battleaxe", "Two Nunchaku")
    - 2-affix: Prefix+Gear OR Gear+Suffix (e.g., "Ancient Battleaxe", "Battleaxe of Might")
    - 3-affix: Full Prefix+Gear+Suffix (e.g., "Ancient Battleaxe of Might")
    - 4-affix: +Modifier+Prefix+Gear+Suffix (e.g., "+Flaming Ancient Battleaxe of Destruction")
  - **Color coding by rarity**: Generated gear is color-coded based on affix count
    - 1-affix: Light gray (common)
    - 2-affix: Green (uncommon)
    - 3-affix: Blue (rare)
    - 4-affix: Purple (legendary)
- **Implementation**:
  - Uses Replit's Google Sheets connector for OAuth authentication
  - Backend fetches data from Google Sheets via googleapis package
  - Randomly selects from Modifier (column 6), Prefix (column 0), Gear (column 2), and Suffix (column 4) columns
  - Sheet ID: `1aFycx_8inIs8gknfA_JnXkCDWFA-xjIlSOXYJ04rhQA`
  - Frontend validates percentage totals and disables button when invalid
  - Dynamic color styling applied based on returned affixCount
- **API Endpoint**: `POST /api/gear/generate` accepts `{oneAffixPercent, twoAffixPercent, threeAffixPercent, fourAffixPercent}` and returns `{gear: string, affixCount: 1|2|3|4}`
- **Technical Notes**: Column mapping is hard-coded: Prefix=0, Gear=2, Suffix=4, Modifier=6. Google Sheets structure must remain consistent. Some gear items in the sheet are multi-word phrases (e.g., "Two Nunchaku"), which is expected behavior for 1-affix results.

### AI RPG Game System
- **Purpose**: Full-featured old-school CRPG accessible from Games page → AI RPG button
- **Game Design Philosophy**: Follows RPG progression best practices combining XP/Leveling with Item-Centric progression
- **Core Features**:
  - **Turn-Based Tactical Combat**: Strategic positioning (0-5 slots), action economy, status effects, ability synergies
  - **Character Progression**: XP/Leveling system with ability point unlocks, stat increases, and skill progression
  - **World Exploration**: Node-based world map with towns, dungeons, wilderness areas, and travel routes
  - **Interactive Map System**: Pannable oversized map (2x viewport size) with click-and-drag navigation
    - Database-backed custom map images via admin Map Settings page
    - Fixed viewport window (500px height) with larger explorable map area
    - Location markers with hover tooltips and click selection
    - Smart drag detection (3px threshold) prevents accidental marker placement
    - Permanent caching (Infinity staleTime/gcTime) prevents map blinking
    - Boundary clamping ensures map edges stay within viewport
  - **Quest System**: Main/side quests with branching objectives (kill, collect, talk, explore)
  - **Inventory & Loot**: Equipment system integrated with Gear Generator for randomized loot
  - **Achievement System**: Combat, exploration, quest, and collection achievements with rewards
  - **Dialogue System**: NPC conversation trees with branching responses
  
- **Database Architecture** (14 new tables):
  - **Content Tables**: `game_campaigns`, `game_locations`, `location_connections`, `game_quests`, `quest_objectives`, `game_encounters`, `game_encounter_enemies`, `game_dialogues`, `game_achievements`
  - **Player State Tables**: `game_saves`, `player_progress`, `player_inventory`, `player_quest_progress`, `player_achievements`, `game_combat_logs`
  
- **Progression Model** (Following Research Best Practices):
  - **Productivity**: Constant XP gain from combat, exploration, and quest completion with clear visual feedback
  - **Power**: Level-ups unlock new ability slots, stat increases, and better gear access
  - **Evolving Challenge**: Locations scale with level recommendations, encounters balanced by difficulty tiers
  - **Synergy**: Ability combinations, gear set bonuses, faction reputation benefits
  - **Meaningful Choices**: Quest decisions affect story, ability selection impacts playstyle
  
- **Content Management System**: Admin interface for creating campaigns, quests, locations, encounters, and achievements
- **Integration**: Leverages existing Characters, Abilities, Traits, NPCs, Factions, Gear Generator, Rewards, and Loot Tables
- **Character Creation**: Players create new game characters using existing Classes (15 classes), Stats (8 stats), Abilities, and Traits
- **Isolation**: Completely separate game section, no changes to main application unless explicitly needed

## Data Flow

### Database Schema Design
- **Characters/NPCs**: Core entity tables with embedded JSON for abilities/traits arrays
- **Abilities**: Normalized with separate effects table for complex ability design
- **Traits**: Simple key-value pairs for character modifiers
- **Loot System**: Junction table pattern linking rewards to loot tables with probability data
- **Character-Assistant Mappings**: Junction table linking characters to OpenAI Assistants for AI chat configuration
- **Images**: Central library table storing reusable image assets with name, description, category, and base64 imageData

### API Patterns
- **CRUD Operations**: Standard REST endpoints for all entities
- **Search Functionality**: Query parameter-based search across entities
- **Data Validation**: Zod schemas ensure type safety between client and server
- **Error Handling**: Consistent error responses with proper HTTP status codes

### Client-Server Communication
- **Query Management**: TanStack Query handles caching, background updates, and optimistic updates
- **Form Handling**: React Hook Form with Zod validation for type-safe form processing
- **File Uploads**: Base64 encoding for portrait images stored directly in database

## External Dependencies

### Core Framework Dependencies
- **React Ecosystem**: React, React DOM, React Hook Form, TanStack Query
- **UI Components**: Radix UI primitives, Lucide React icons, FontAwesome
- **Styling**: Tailwind CSS, class-variance-authority for component variants
- **Database**: Drizzle ORM, Neon Database serverless PostgreSQL
- **Build Tools**: Vite, TypeScript, PostCSS

### Development Dependencies
- **Type Safety**: TypeScript with strict mode, Zod for runtime validation
- **Development Experience**: Replit-specific plugins for development environment
- **Database Tools**: Drizzle Kit for migrations and schema management

## Deployment Strategy

### Development Environment
- **Local Development**: Vite dev server with HMR and TypeScript checking
- **Database**: Neon serverless PostgreSQL with connection pooling
- **Environment Variables**: DATABASE_URL required for database connectivity

### Production Build
- **Frontend**: Vite production build with code splitting and optimization
- **Backend**: esbuild compilation to ESM format for Node.js runtime
- **Static Assets**: Served directly by Express in production mode
- **Database Migrations**: Drizzle migrations applied via `db:push` command

### Architecture Decisions

**Database Choice**: PostgreSQL was chosen for its robust JSON support and ACID compliance, essential for game data integrity. Neon serverless provides cost-effective scaling.

**ORM Selection**: Drizzle ORM provides excellent TypeScript integration and performance while maintaining simplicity compared to heavier alternatives like Prisma.

**UI Framework**: Radix UI + Tailwind provides accessible, customizable components without the overhead of full design systems like Material-UI.

**State Management**: TanStack Query eliminates the need for global state management libraries by handling server state effectively, while React Hook Form manages local form state efficiently.

**Monorepo Structure**: Shared schemas between client and server ensure type safety and reduce code duplication, critical for maintaining data consistency in a game application.