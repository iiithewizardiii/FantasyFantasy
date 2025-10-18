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
- **Character Management**: Core feature for creating and managing player characters with identity profiles, stat allocation, ability/trait assignment, portrait uploads, and backstory creation. Includes an AI Assistant feature for roleplaying, configurable with custom system prompts or OpenAI Assistant mode, and optional world data enrichment.
- **Settings Page**: Manages application-wide settings and maps characters to specific OpenAI Assistants.
- **Abilities System**: Manages character abilities with effects and targeting.
- **Traits System**: Manages character traits that modify stats or provide passive effects.
- **NPC Management**: Simplified character structure for non-player characters.
- **Loot Tables & Rewards**: Defines reward systems and drop tables for game mechanics.
- **Images Management System**: Centralized library for reusable image assets (portraits, icons) stored as base64 in the database, browsable by category.
- **Gear Generator**: Generates random fantasy gear by combining modifiers, prefixes, items, and suffixes from an external Google Sheet, with configurable affix percentages and rarity-based color coding.
- **Tavern Games & Gold System**: Casino-style mini-games (Embers - fantasy blackjack with Dragon abilities, Chase - rune-based dice game) with a user-based gold currency economy. Features user selection (no auth), two-step betting flow, and database integration for gold balance. Comprehensive rules documented on the Rules page.
- **AI RPG Game System**: A full-featured old-school CRPG with turn-based tactical combat, XP/leveling, item-centric progression, node-based world exploration with an interactive map, quest system, inventory, achievements, and dialogue system. Utilizes existing game components and has its own dedicated database architecture.
- **Database Schema**: Core entity tables for Characters/NPCs, normalized abilities, simple traits, junction tables for loot and character-assistant mappings, images table, and a users table with gold currency.
- **API Patterns**: Standard REST CRUD operations with query parameter-based search, Zod validation, and consistent error handling.
- **Client-Server Communication**: TanStack Query for server state management, React Hook Form for client-side forms, and Base64 encoding for image uploads.

## External Dependencies

- **Database**: Neon (serverless PostgreSQL)
- **AI**: OpenAI API (for AI Assistant feature)
- **Google Services**: Google Sheets API (via `googleapis` package for Gear Generator)
- **UI Libraries**: Radix UI, Lucide React, FontAwesome