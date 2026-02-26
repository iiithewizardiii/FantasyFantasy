import { pgTable, text, serial, integer, varchar, json, jsonb, pgEnum, boolean, decimal, unique, timestamp, index, real } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Auth Role Enum
export const authRoleEnum = pgEnum('auth_role', ['admin', 'default']);

// Character Type Enum - distinguishes between admin-created and player-created characters
export const characterTypeEnum = pgEnum('character_type', ['admin', 'player']);

// Gear Drop Type Enum - determines what type of gear a drop awards
export const gearDropTypeEnum = pgEnum('gear_drop_type', ['weapon', 'armor', 'item', 'random']);

// Gear Drop Mode Enum - determines if drop generates random gear or uses a specific existing item
export const gearDropModeEnum = pgEnum('gear_drop_mode', ['random', 'specific']);

// Auth Users table - includes gold for tavern games and player progression
export const authUsers = pgTable("auth_users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  username: varchar("username", { length: 50 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: authRoleEnum("role").notNull().default('default'),
  gold: integer("gold").notNull().default(100),
  xp: integer("xp").notNull().default(0),
  level: integer("level").notNull().default(1),
  element: integer("element").notNull().default(5),
  influence: integer("influence").notNull().default(0),
  factionId: integer("faction_id"),
  factionPortrait: text("faction_portrait"),
  portrait: text("portrait"),
  lastActiveAt: timestamp("last_active_at"),
  // Pool (fishing game) columns
  bait: integer("bait").notNull().default(10),
  upgradePoints: integer("upgrade_points").notNull().default(0),
  pityCounter: integer("pity_counter").notNull().default(0),
  totalGoldEarned: integer("total_gold_earned").notNull().default(0),
  totalXpEarned: integer("total_xp_earned").notNull().default(0),
  totalCasts: integer("total_casts").notNull().default(0),
  activeFisherCharacterId: integer("active_fisher_character_id"),
});

export const insertAuthUserSchema = createInsertSchema(authUsers).omit({
  id: true,
  passwordHash: true,
}).extend({
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const loginAuthUserSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export type AuthUser = typeof authUsers.$inferSelect;
export type InsertAuthUser = z.infer<typeof insertAuthUserSchema>;
export type LoginAuthUser = z.infer<typeof loginAuthUserSchema>;

export const characters = pgTable("characters", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 30 }).notNull(),
  portrait: text("portrait").default(""),
  race: text("race").notNull(),
  age: integer("age"),
  sex: text("sex").default("Male"),
  class: text("class").notNull(),
  faction: text("faction").notNull(),
  level: integer("level").notNull(),
  currentHp: integer("current_hp").notNull(),
  maxHp: integer("max_hp").notNull(),
  // Stats
  strength: integer("strength").notNull().default(10),
  intelligence: integer("intelligence").notNull().default(10),
  awareness: integer("awareness").notNull().default(10),
  speed: integer("speed").notNull().default(10),
  charisma: integer("charisma").notNull().default(10),
  accuracy: integer("accuracy").notNull().default(10),
  xFactor: integer("x_factor").notNull().default(10),
  constitution: integer("constitution").notNull().default(10),
  // Abilities & Traits (stored as JSON arrays)
  abilities: json("abilities").default([]).notNull(),
  traits: json("traits").default([]).notNull(),
  // Backstory
  backstory: text("backstory").default(""),
  // Voice for TTS (alloy, echo, fable, onyx, nova, shimmer)
  voice: text("voice").default("nova"),
  // Header image for character preview modal background
  headerImage: text("header_image").default(""),
  // Ownership tracking
  createdBy: integer("created_by").references(() => authUsers.id),
  // Character type - distinguishes admin characters from player characters
  characterType: characterTypeEnum("character_type").notNull().default('player'),
});

// NPCs table - mirrors the characters table structure
export const npcs = pgTable("npcs", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 30 }).notNull(),
  portrait: text("portrait").default(""),
  race: text("race").notNull(),
  age: integer("age"),
  sex: text("sex").default("Male"),
  class: text("class").notNull(),
  faction: text("faction").notNull(),
  level: integer("level").notNull(),
  currentHp: integer("current_hp").notNull(),
  maxHp: integer("max_hp").notNull(),
  // Stats
  strength: integer("strength").notNull().default(10),
  intelligence: integer("intelligence").notNull().default(10),
  awareness: integer("awareness").notNull().default(10),
  speed: integer("speed").notNull().default(10),
  charisma: integer("charisma").notNull().default(10),
  accuracy: integer("accuracy").notNull().default(10),
  xFactor: integer("x_factor").notNull().default(10),
  constitution: integer("constitution").notNull().default(10),
  // Abilities & Traits (stored as JSON arrays)
  abilities: json("abilities").default([]).notNull(),
  traits: json("traits").default([]).notNull(),
  // Backstory
  backstory: text("backstory").default(""),
  // XP reward upon defeat
  xpReward: integer("xp_reward").notNull().default(1),
});

export const insertCharacterSchema = createInsertSchema(characters).omit({
  id: true,
  createdBy: true, // Set automatically from authenticated user
}).extend({
  characterType: z.enum(['admin', 'player']).default('player'),
});

export const insertNpcSchema = createInsertSchema(npcs).omit({
  id: true,
});

export const characterSchema = z.object({
  id: z.number(),
  name: z.string().max(30),
  portrait: z.string().optional(),
  race: z.string(),
  age: z.number().optional(),
  sex: z.string().default("Male"),
  class: z.string(),
  faction: z.string(),
  level: z.number(),
  currentHp: z.number(),
  maxHp: z.number(),
  strength: z.number(),
  intelligence: z.number(),
  awareness: z.number(),
  speed: z.number(),
  charisma: z.number(),
  accuracy: z.number(),
  xFactor: z.number(),
  constitution: z.number(),
  abilities: z.array(z.string()).default([]),
  traits: z.array(z.string()).default([]),
  backstory: z.string().default(""),
  voice: z.enum(['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer']).default('nova').optional(),
  headerImage: z.string().default("").optional(),
  characterType: z.enum(['admin', 'player']).default('player').optional(),
});

export const npcSchema = z.object({
  id: z.number(),
  name: z.string().max(30),
  portrait: z.string().optional(),
  race: z.string(),
  age: z.number().optional(),
  sex: z.string().default("Male"),
  class: z.string(),
  faction: z.string(),
  level: z.number(),
  currentHp: z.number(),
  maxHp: z.number(),
  strength: z.number(),
  intelligence: z.number(),
  awareness: z.number(),
  speed: z.number(),
  charisma: z.number(),
  accuracy: z.number(),
  xFactor: z.number(),
  constitution: z.number(),
  abilities: z.array(z.string()).default([]),
  traits: z.array(z.string()).default([]),
  backstory: z.string().default(""),
  xpReward: z.number().default(1),
});

export type Character = typeof characters.$inferSelect;
export type InsertCharacter = z.infer<typeof insertCharacterSchema>;
export type CharacterFormValues = z.infer<typeof characterSchema>;

export type Npc = typeof npcs.$inferSelect;
export type InsertNpc = z.infer<typeof insertNpcSchema>;
export type NpcFormValues = z.infer<typeof npcSchema>;

// Enums for ability type and effect types
export const abilityTypeEnum = pgEnum('ability_type', ['melee', 'ranged']);
export const effectTypeEnum = pgEnum('effect_type', [
  'strength', 'intelligence', 'awareness', 'speed', 
  'charisma', 'accuracy', 'xFactor', 'constitution', 'hp'
]);
export const effectActionEnum = pgEnum('effect_action', ['heal', 'damage']);
export const effectTargetEnum = pgEnum('effect_target', ['enemy', 'self', 'party']);

// Abilities table
export const abilities = pgTable("abilities", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 30 }).notNull(),
  description: varchar("description", { length: 100 }).notNull(),
  type: abilityTypeEnum("type").notNull(),
  // Classes allowed to use this ability (stored as JSON array)
  allowedClasses: json("allowed_classes").default([]).notNull(),
  // Thumbnail image (stored as base64 string)
  thumbnail: text("thumbnail").default(""),
});

// Effects table with foreign key reference to abilities
export const abilityEffects = pgTable("ability_effects", {
  id: serial("id").primaryKey(),
  abilityId: integer("ability_id").references(() => abilities.id, { 
    onDelete: 'cascade' 
  }).notNull(),
  effectType: effectTypeEnum("effect_type").notNull(),
  effectAction: effectActionEnum("effect_action").notNull(),
  effectMin: integer("effect_min").notNull(),
  effectMax: integer("effect_max").notNull(),
  // Duration in battle rounds (1-99)
  duration: integer("duration").default(1).notNull(),
  // Target of the effect (enemy, self, party)
  target: effectTargetEnum("target").default('enemy').notNull(),
});

// Create schemas for insert operations
export const insertAbilitySchema = createInsertSchema(abilities).omit({
  id: true,
});

export const insertAbilityEffectSchema = createInsertSchema(abilityEffects).omit({
  id: true,
});

// Create Zod schemas for validation
export const abilitySchema = z.object({
  id: z.number().optional(),
  name: z.string().max(30),
  description: z.string().max(100),
  type: z.enum(['melee', 'ranged']),
  allowedClasses: z.array(z.string()),
  thumbnail: z.string().optional(),
  effects: z.array(z.object({
    id: z.number().optional(),
    effectType: z.enum(['strength', 'intelligence', 'awareness', 'speed', 
                         'charisma', 'accuracy', 'xFactor', 'constitution', 'hp']),
    effectAction: z.enum(['heal', 'damage']),
    effectMin: z.number(),
    effectMax: z.number(),
    duration: z.number().int().min(1).max(99).default(1),
    target: z.enum(['enemy', 'self', 'party']).default('enemy'),
  })).max(3).optional(),
});

export const abilityEffectSchema = z.object({
  id: z.number().optional(),
  abilityId: z.number(),
  effectType: z.enum(['strength', 'intelligence', 'awareness', 'speed', 
                       'charisma', 'accuracy', 'xFactor', 'constitution', 'hp']),
  effectAction: z.enum(['heal', 'damage']),
  effectMin: z.number(),
  effectMax: z.number(),
  duration: z.number().int().min(1).max(99).default(1),
  target: z.enum(['enemy', 'self', 'party']).default('enemy'),
});

// Export types
export type Ability = typeof abilities.$inferSelect;
export type InsertAbility = z.infer<typeof insertAbilitySchema>;
export type AbilityFormValues = z.infer<typeof abilitySchema>;

export type AbilityEffect = typeof abilityEffects.$inferSelect;
export type InsertAbilityEffect = z.infer<typeof insertAbilityEffectSchema>;
export type AbilityEffectFormValues = z.infer<typeof abilityEffectSchema>;

// Traits table
export const traits = pgTable("traits", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 30 }).notNull(),
  description: varchar("description", { length: 100 }).notNull(),
});

// Character Traits junction table
export const characterTraits = pgTable("character_traits", {
  id: serial("id").primaryKey(),
  characterId: integer("character_id").references(() => characters.id, {
    onDelete: 'cascade'
  }).notNull(),
  traitId: integer("trait_id").references(() => traits.id, {
    onDelete: 'cascade'
  }).notNull(),
});

// NPC Traits junction table
export const npcTraits = pgTable("npc_traits", {
  id: serial("id").primaryKey(),
  npcId: integer("npc_id").references(() => npcs.id, {
    onDelete: 'cascade'
  }).notNull(),
  traitId: integer("trait_id").references(() => traits.id, {
    onDelete: 'cascade'
  }).notNull(),
});

// Create schemas for insert operations
export const insertTraitSchema = createInsertSchema(traits).omit({
  id: true,
});

export const insertCharacterTraitSchema = createInsertSchema(characterTraits).omit({
  id: true,
});

export const insertNpcTraitSchema = createInsertSchema(npcTraits).omit({
  id: true,
});

// Create Zod schemas for validation
export const traitSchema = z.object({
  id: z.number().optional(),
  name: z.string().max(30),
  description: z.string().max(100),
});

export const characterTraitSchema = z.object({
  id: z.number().optional(),
  characterId: z.number(),
  traitId: z.number(),
});

// Classes table for game classes
export const classes = pgTable("classes", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 50 }).notNull().unique(),
  slug: varchar("slug", { length: 50 }).notNull().unique(),
  description: varchar("description", { length: 200 }),
});

// Create schemas for insert operations
export const insertClassSchema = createInsertSchema(classes).omit({
  id: true,
}).extend({
  slug: z.string().min(1).max(50).optional(), // Make slug optional for creation (server can generate it)
});

// Create Zod schema for validation
export const classSchema = z.object({
  id: z.number().optional(),
  name: z.string().min(1).max(50),
  slug: z.string().min(1).max(50),
  description: z.string().max(200).optional(),
});

export type Class = typeof classes.$inferSelect;
export type InsertClass = z.infer<typeof insertClassSchema>;
export type ClassFormValues = z.infer<typeof classSchema>;

// Positions table for team positions
export const positions = pgTable("positions", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 50 }).notNull().unique(),
  slug: varchar("slug", { length: 50 }).notNull().unique(),
  description: varchar("description", { length: 200 }),
  active: boolean("active").notNull().default(true),
  allowedClasses: json("allowed_classes").default([]).notNull(), // Array of class slugs
});

// Create schemas for insert operations
export const insertPositionSchema = createInsertSchema(positions).omit({
  id: true,
}).extend({
  slug: z.string().min(1).max(50).optional(), // Make slug optional for creation (server can generate it)
  active: z.boolean().optional().default(true),
  allowedClasses: z.array(z.string()).optional().default([]),
});

// Create Zod schema for validation
export const positionSchema = z.object({
  id: z.number().optional(),
  name: z.string().min(1).max(50),
  slug: z.string().min(1).max(50),
  description: z.string().max(200).optional(),
  active: z.boolean(),
  allowedClasses: z.array(z.string()),
});

export type Position = typeof positions.$inferSelect;
export type InsertPosition = z.infer<typeof insertPositionSchema>;
export type PositionFormValues = z.infer<typeof positionSchema>;

// Team Roster table - stores which character is in which position for each user
export const teamRoster = pgTable("team_roster", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => authUsers.id, { onDelete: 'cascade' }).notNull(),
  positionSlug: varchar("position_slug", { length: 50 }).notNull(), // References positions.slug
  slotIndex: integer("slot_index").notNull().default(0), // 0 for first slot, 1 for second (e.g., bench)
  characterId: integer("character_id").references(() => characters.id, { onDelete: 'cascade' }),
}, (table) => ({
  // Unique constraint: one character per position slot per user
  uniqueSlot: unique().on(table.userId, table.positionSlug, table.slotIndex),
  // Index on userId for faster roster queries
  userIdIdx: index('team_roster_user_id_idx').on(table.userId),
}));

export const insertTeamRosterSchema = createInsertSchema(teamRoster).omit({
  id: true,
});

export type TeamRoster = typeof teamRoster.$inferSelect;
export type InsertTeamRoster = z.infer<typeof insertTeamRosterSchema>;

export const npcTraitSchema = z.object({
  id: z.number().optional(),
  npcId: z.number(),
  traitId: z.number(),
});

// Export types
export type Trait = typeof traits.$inferSelect;
export type InsertTrait = z.infer<typeof insertTraitSchema>;
export type TraitFormValues = z.infer<typeof traitSchema>;

export type CharacterTrait = typeof characterTraits.$inferSelect;
export type InsertCharacterTrait = z.infer<typeof insertCharacterTraitSchema>;

export type NpcTrait = typeof npcTraits.$inferSelect;
export type InsertNpcTrait = z.infer<typeof insertNpcTraitSchema>;

// Reward Type Enum
export const rewardTypeEnum = pgEnum('reward_type', ['currency', 'gear', 'treasure', 'crafting_material', 'xp', 'fishing', 'influence']);

// Rewards table - Reconfigured to integrate with existing systems
export const rewards = pgTable("rewards", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: varchar("description", { length: 500 }),
  type: rewardTypeEnum("type").notNull(),
  config: jsonb("config").notNull(), // Type-specific configuration
  thumbnailId: integer("thumbnail_id").references(() => images.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Loot Tables table
export const lootTables = pgTable("loot_tables", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 50 }).notNull(),
  description: varchar("description", { length: 200 }),
  isActive: boolean("is_active").default(true),
});

// Loot Table Rewards junction table
export const lootTableRewards = pgTable("loot_table_rewards", {
  id: serial("id").primaryKey(),
  lootTableId: integer("loot_table_id").references(() => lootTables.id, {
    onDelete: 'cascade'
  }).notNull(),
  rewardId: integer("reward_id").references(() => rewards.id, {
    onDelete: 'cascade'
  }).notNull(),
  quantity: integer("quantity").notNull().default(1),
  dropChance: decimal("drop_chance", { precision: 5, scale: 2 }).notNull(), // percentage 0-100
});

// Relations for loot tables
export const rewardsRelations = relations(rewards, ({ many }) => ({
  lootTableRewards: many(lootTableRewards),
}));

export const lootTablesRelations = relations(lootTables, ({ many }) => ({
  lootTableRewards: many(lootTableRewards),
}));

export const lootTableRewardsRelations = relations(lootTableRewards, ({ one }) => ({
  lootTable: one(lootTables, {
    fields: [lootTableRewards.lootTableId],
    references: [lootTables.id],
  }),
  reward: one(rewards, {
    fields: [lootTableRewards.rewardId],
    references: [rewards.id],
  }),
}));

// Create schemas for insert operations
export const insertRewardSchema = createInsertSchema(rewards).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLootTableSchema = createInsertSchema(lootTables).omit({
  id: true,
});

export const insertLootTableRewardSchema = createInsertSchema(lootTableRewards).omit({
  id: true,
});

// Zod schemas for reward configurations by type
export const currencyConfigSchema = z.object({
  currencyType: z.enum(['gold', 'element']),
  amount: z.number().int().min(1),
});

export const gearConfigSchema = z.object({
  mode: z.enum(['specific', 'random']),
  inventoryId: z.number().int().optional(), // For specific gear
  gearSection: z.enum(['weapon', 'armor', 'item']).optional(), // For random gear
});

export const treasureConfigSchema = z.object({
  mode: z.enum(['specific', 'random']),
  treasureId: z.number().int().optional(), // For specific treasure
});

export const craftingMaterialConfigSchema = z.object({
  mode: z.enum(['specific', 'random']),
  materialId: z.number().int().optional(), // For specific material
  amount: z.number().int().min(1),
});

export const xpConfigSchema = z.object({
  amount: z.number().int().min(1),
});

export const fishingConfigSchema = z.object({
  mode: z.enum(['specific', 'random']),
  fishingSection: z.enum(['fish', 'rods', 'baits']),
  itemId: z.number().int().optional(), // For specific fish/rod/bait
});

export const influenceConfigSchema = z.object({
  amount: z.number().int().min(1),
});

// Main reward schema with discriminated union for config
export const rewardSchema = z.object({
  id: z.number().optional(),
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  type: z.enum(['currency', 'gear', 'treasure', 'crafting_material', 'xp', 'fishing', 'influence']),
  config: z.union([
    currencyConfigSchema,
    gearConfigSchema,
    treasureConfigSchema,
    craftingMaterialConfigSchema,
    xpConfigSchema,
    fishingConfigSchema,
    influenceConfigSchema,
  ]),
  thumbnailId: z.number().int().optional(),
});

export const lootTableSchema = z.object({
  id: z.number().optional(),
  name: z.string().max(50),
  description: z.string().max(200).optional(),
  isActive: z.boolean().default(true),
});

export const lootTableRewardSchema = z.object({
  id: z.number().optional(),
  lootTableId: z.number(),
  rewardId: z.number(),
  quantity: z.number().int().min(1).default(1),
  dropChance: z.number().min(0).max(100),
});

// Export types
export type Reward = typeof rewards.$inferSelect;
export type InsertReward = z.infer<typeof insertRewardSchema>;
export type RewardFormValues = z.infer<typeof rewardSchema>;

// Export config types
export type CurrencyConfig = z.infer<typeof currencyConfigSchema>;
export type GearConfig = z.infer<typeof gearConfigSchema>;
export type TreasureConfig = z.infer<typeof treasureConfigSchema>;
export type CraftingMaterialConfig = z.infer<typeof craftingMaterialConfigSchema>;
export type XpConfig = z.infer<typeof xpConfigSchema>;
export type FishingConfig = z.infer<typeof fishingConfigSchema>;
export type InfluenceConfig = z.infer<typeof influenceConfigSchema>;

export type LootTable = typeof lootTables.$inferSelect;
export type InsertLootTable = z.infer<typeof insertLootTableSchema>;
export type LootTableFormValues = z.infer<typeof lootTableSchema>;

export type LootTableReward = typeof lootTableRewards.$inferSelect;
export type InsertLootTableReward = z.infer<typeof insertLootTableRewardSchema>;
export type LootTableRewardFormValues = z.infer<typeof lootTableRewardSchema>;

// Character-Assistant mappings table
export const characterAssistants = pgTable("character_assistants", {
  id: serial("id").primaryKey(),
  characterId: integer("character_id").references(() => characters.id, {
    onDelete: 'cascade'
  }).notNull().unique(),
  assistantId: text("assistant_id").notNull(), // OpenAI Assistant ID
});

export const insertCharacterAssistantSchema = createInsertSchema(characterAssistants).omit({
  id: true,
});

export const characterAssistantSchema = z.object({
  id: z.number().optional(),
  characterId: z.number(),
  assistantId: z.string(),
});

export type CharacterAssistant = typeof characterAssistants.$inferSelect;
export type InsertCharacterAssistant = z.infer<typeof insertCharacterAssistantSchema>;
export type CharacterAssistantFormValues = z.infer<typeof characterAssistantSchema>;

// Factions table
export const factions = pgTable("factions", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 50 }).notNull(),
  description: varchar("description", { length: 200 }).notNull(),
  thumbnailId: integer("thumbnail_id").references(() => images.id),
});

export const insertFactionSchema = createInsertSchema(factions).omit({
  id: true,
});

export const factionSchema = z.object({
  id: z.number().optional(),
  name: z.string().max(50),
  description: z.string().max(200),
  thumbnailId: z.number().nullable().optional(),
});

export type Faction = typeof factions.$inferSelect;
export type InsertFaction = z.infer<typeof insertFactionSchema>;
export type FactionFormValues = z.infer<typeof factionSchema>;

// Images table for reusable game images
export const images = pgTable("images", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: varchar("description", { length: 200 }),
  imageData: text("image_data").notNull(), // base64 encoded image
  category: varchar("category", { length: 50 }).notNull(), // portrait, item, ability, etc.
});

export const insertImageSchema = createInsertSchema(images).omit({
  id: true,
});

export const imageSchema = z.object({
  id: z.number().optional(),
  name: z.string().max(100),
  description: z.string().max(200).optional(),
  imageData: z.string(),
  category: z.string().max(50),
});

export type Image = typeof images.$inferSelect;
export type InsertImage = z.infer<typeof insertImageSchema>;
export type ImageFormValues = z.infer<typeof imageSchema>;

// ========== AI RPG GAME TABLES ==========

// Game Campaigns - Main storylines
export const gameCampaigns = pgTable("game_campaigns", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description").notNull(),
  thumbnail: text("thumbnail"),
  minLevel: integer("min_level").notNull().default(1),
  maxLevel: integer("max_level").notNull().default(10),
  isActive: boolean("is_active").default(true),
});

// Game Locations - Places in the world
export const gameLocations = pgTable("game_locations", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description").notNull(),
  type: varchar("type", { length: 20 }).notNull(), // town, dungeon, wilderness, camp
  thumbnail: text("thumbnail"),
  campaignId: integer("campaign_id").references(() => gameCampaigns.id, {
    onDelete: 'cascade'
  }),
  hasShop: boolean("has_shop").default(false),
  hasInn: boolean("has_inn").default(false),
  mapX: integer("map_x"), // X coordinate on map image (pixels)
  mapY: integer("map_y"), // Y coordinate on map image (pixels)
});

// Location Connections - Travel routes between locations
export const locationConnections = pgTable("location_connections", {
  id: serial("id").primaryKey(),
  fromLocationId: integer("from_location_id").references(() => gameLocations.id, {
    onDelete: 'cascade'
  }).notNull(),
  toLocationId: integer("to_location_id").references(() => gameLocations.id, {
    onDelete: 'cascade'
  }).notNull(),
  travelTime: integer("travel_time").default(1), // in game time units
  requiredLevel: integer("required_level").default(1),
}, (table) => ({
  uniqueConnection: unique("unique_connection").on(table.fromLocationId, table.toLocationId),
}));

// Game Quests - Story and side quests
export const gameQuests = pgTable("game_quests", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaign_id").references(() => gameCampaigns.id, {
    onDelete: 'cascade'
  }),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description").notNull(),
  questGiverId: integer("quest_giver_id").references(() => npcs.id), // NPC who gives quest
  questGiverLocationId: integer("quest_giver_location_id").references(() => gameLocations.id),
  type: varchar("type", { length: 20 }).notNull(), // main, side, daily
  requiredLevel: integer("required_level").default(1),
  xpReward: integer("xp_reward").notNull(),
  goldReward: integer("gold_reward").default(0),
  lootTableId: integer("loot_table_id").references(() => lootTables.id), // Optional loot reward
  isActive: boolean("is_active").default(true),
});

// Quest Objectives - Tasks within quests
export const questObjectives = pgTable("quest_objectives", {
  id: serial("id").primaryKey(),
  questId: integer("quest_id").references(() => gameQuests.id, {
    onDelete: 'cascade'
  }).notNull(),
  description: text("description").notNull(),
  type: varchar("type", { length: 20 }).notNull(), // kill, collect, talk, explore
  targetId: integer("target_id"), // NPC id for kill/talk, location id for explore, item id for collect
  targetCount: integer("target_count").default(1),
  orderIndex: integer("order_index").notNull(), // Order of objectives
});

// Game Encounters - Combat encounters
export const gameEncounters = pgTable("game_encounters", {
  id: serial("id").primaryKey(),
  locationId: integer("location_id").references(() => gameLocations.id, {
    onDelete: 'cascade'
  }),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  difficulty: varchar("difficulty", { length: 20 }).notNull(), // easy, medium, hard, boss
  xpReward: integer("xp_reward").notNull(),
  goldReward: integer("gold_reward").default(0),
  lootTableId: integer("loot_table_id").references(() => lootTables.id),
  isActive: boolean("is_active").default(true),
});

// Encounter Enemies - NPCs in encounters
export const gameEncounterEnemies = pgTable("game_encounter_enemies", {
  id: serial("id").primaryKey(),
  encounterId: integer("encounter_id").references(() => gameEncounters.id, {
    onDelete: 'cascade'
  }).notNull(),
  npcId: integer("npc_id").references(() => npcs.id, {
    onDelete: 'cascade'
  }).notNull(),
  position: integer("position").notNull(), // 0-5 for positioning
  quantity: integer("quantity").default(1), // For multiple same enemies
}, (table) => ({
  uniqueEncounterPosition: unique("unique_encounter_position").on(table.encounterId, table.position),
}));

// Game Dialogues - NPC conversations
export const gameDialogues = pgTable("game_dialogues", {
  id: serial("id").primaryKey(),
  npcId: integer("npc_id").references(() => npcs.id, {
    onDelete: 'cascade'
  }),
  questId: integer("quest_id").references(() => gameQuests.id, {
    onDelete: 'cascade'
  }),
  text: text("text").notNull(),
  type: varchar("type", { length: 20 }).notNull(), // greeting, quest_offer, quest_complete, general
  responseOptions: json("response_options").default([]), // Array of {text, nextDialogueId, action}
});

// Game Achievements - Achievement definitions
export const gameAchievements = pgTable("game_achievements", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description").notNull(),
  thumbnail: text("thumbnail"),
  type: varchar("type", { length: 20 }).notNull(), // combat, exploration, quest, collection
  condition: json("condition").notNull(), // {type: 'kill_count', value: 100} etc
  rewardXp: integer("reward_xp").default(0),
  rewardGold: integer("reward_gold").default(0),
  isSecret: boolean("is_secret").default(false),
});

// Game Saves - Player game state
export const gameSaves = pgTable("game_saves", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").references(() => characters.id, {
    onDelete: 'cascade'
  }).notNull(),
  saveName: varchar("save_name", { length: 50 }).notNull(),
  currentLocationId: integer("current_location_id").references(() => gameLocations.id),
  campaignId: integer("campaign_id").references(() => gameCampaigns.id),
  gold: integer("gold").default(0),
  playTime: integer("play_time").default(0), // in minutes
  lastSaved: integer("last_saved").notNull(), // Unix timestamp
  gameState: json("game_state").default({}), // Flexible state storage
});

// Player Progress - Character XP and level tracking
export const playerProgress = pgTable("player_progress", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").references(() => characters.id, {
    onDelete: 'cascade'
  }).notNull().unique(),
  currentXp: integer("current_xp").default(0),
  totalXp: integer("total_xp").default(0),
  unspentAbilityPoints: integer("unspent_ability_points").default(0),
  unspentStatPoints: integer("unspent_stat_points").default(0),
  killCount: integer("kill_count").default(0),
  questsCompleted: integer("quests_completed").default(0),
});

// Player Inventory - Items and gear
export const playerInventory = pgTable("player_inventory", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").references(() => characters.id, {
    onDelete: 'cascade'
  }).notNull(),
  itemName: text("item_name").notNull(),
  itemType: varchar("item_type", { length: 20 }).notNull(), // weapon, armor, consumable, quest_item
  itemRarity: varchar("item_rarity", { length: 20 }).notNull(), // common, uncommon, rare, legendary
  quantity: integer("quantity").default(1),
  isEquipped: boolean("is_equipped").default(false),
  stats: json("stats").default({}), // {strength: 5, damage: 10} etc
});

// Player Quest Progress - Active and completed quests
export const playerQuestProgress = pgTable("player_quest_progress", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").references(() => characters.id, {
    onDelete: 'cascade'
  }).notNull(),
  questId: integer("quest_id").references(() => gameQuests.id, {
    onDelete: 'cascade'
  }).notNull(),
  status: varchar("status", { length: 20 }).notNull(), // active, completed, failed
  objectives: json("objectives").default([]), // [{objectiveId, currentCount, isComplete}]
  startedAt: integer("started_at"), // Unix timestamp
  completedAt: integer("completed_at"), // Unix timestamp
}, (table) => ({
  playerQuestUnique: unique("player_quest_unique").on(table.playerId, table.questId),
}));

// Player Achievements - Unlocked achievements
export const playerAchievements = pgTable("player_achievements", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").references(() => characters.id, {
    onDelete: 'cascade'
  }).notNull(),
  achievementId: integer("achievement_id").references(() => gameAchievements.id, {
    onDelete: 'cascade'
  }).notNull(),
  unlockedAt: integer("unlocked_at").notNull(), // Unix timestamp
}, (table) => ({
  playerAchievementUnique: unique("player_achievement_unique").on(table.playerId, table.achievementId),
}));

// Game Combat Logs - For turn-based combat history (optional, for debugging/replay)
export const gameCombatLogs = pgTable("game_combat_logs", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").references(() => characters.id),
  encounterId: integer("encounter_id").references(() => gameEncounters.id),
  turnNumber: integer("turn_number").notNull(),
  action: text("action").notNull(), // Description of action taken
  combatState: json("combat_state").default({}), // State snapshot
  timestamp: integer("timestamp").notNull(), // Unix timestamp
});

// Game Chat Messages - AI RPG character chat history
export const gameChatMessages = pgTable("game_chat_messages", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").references(() => characters.id, {
    onDelete: 'cascade'
  }).notNull(),
  role: varchar("role", { length: 20 }).notNull(), // 'user' or 'assistant'
  content: text("content").notNull(),
  timestamp: integer("timestamp").notNull(), // Unix timestamp
});

// Insert schemas
export const insertGameCampaignSchema = createInsertSchema(gameCampaigns).omit({ id: true });
export const insertGameLocationSchema = createInsertSchema(gameLocations).omit({ id: true });
export const insertLocationConnectionSchema = createInsertSchema(locationConnections).omit({ id: true });
export const insertGameQuestSchema = createInsertSchema(gameQuests).omit({ id: true });
export const insertQuestObjectiveSchema = createInsertSchema(questObjectives).omit({ id: true });
export const insertGameEncounterSchema = createInsertSchema(gameEncounters).omit({ id: true });
export const insertGameEncounterEnemySchema = createInsertSchema(gameEncounterEnemies).omit({ id: true });
export const insertGameDialogueSchema = createInsertSchema(gameDialogues).omit({ id: true });
export const insertGameAchievementSchema = createInsertSchema(gameAchievements).omit({ id: true });
export const insertGameSaveSchema = createInsertSchema(gameSaves).omit({ id: true });
export const insertPlayerProgressSchema = createInsertSchema(playerProgress).omit({ id: true });
export const insertPlayerInventorySchema = createInsertSchema(playerInventory).omit({ id: true });
export const insertPlayerQuestProgressSchema = createInsertSchema(playerQuestProgress).omit({ id: true });
export const insertPlayerAchievementSchema = createInsertSchema(playerAchievements).omit({ id: true });
export const insertGameCombatLogSchema = createInsertSchema(gameCombatLogs).omit({ id: true });
export const insertGameChatMessageSchema = createInsertSchema(gameChatMessages).omit({ id: true });

// Zod schemas for validation
export const gameCampaignSchema = z.object({
  id: z.number().optional(),
  name: z.string().max(100),
  description: z.string(),
  thumbnail: z.string().optional(),
  minLevel: z.number().int().min(1).default(1),
  maxLevel: z.number().int().min(1).default(10),
  isActive: z.boolean().default(true),
});

export const gameLocationSchema = z.object({
  id: z.number().optional(),
  name: z.string().max(100),
  description: z.string(),
  type: z.enum(['town', 'dungeon', 'wilderness', 'camp']),
  thumbnail: z.string().optional(),
  campaignId: z.number().optional(),
  hasShop: z.boolean().default(false),
  hasInn: z.boolean().default(false),
  mapX: z.number().optional(),
  mapY: z.number().optional(),
});

export const locationConnectionSchema = z.object({
  id: z.number().optional(),
  fromLocationId: z.number(),
  toLocationId: z.number(),
  travelTime: z.number().default(1),
  requiredLevel: z.number().default(1),
});

export const gameQuestSchema = z.object({
  id: z.number().optional(),
  campaignId: z.number().optional(),
  name: z.string().max(100),
  description: z.string(),
  questGiverId: z.number().optional(),
  questGiverLocationId: z.number().optional(),
  type: z.enum(['main', 'side', 'daily']),
  requiredLevel: z.number().default(1),
  xpReward: z.number(),
  goldReward: z.number().default(0),
  lootTableId: z.number().optional(),
  isActive: z.boolean().default(true),
});

export const questObjectiveSchema = z.object({
  id: z.number().optional(),
  questId: z.number(),
  description: z.string(),
  type: z.enum(['kill', 'collect', 'talk', 'explore']),
  targetId: z.number().optional(),
  targetCount: z.number().default(1),
  orderIndex: z.number(),
});

export const gameEncounterSchema = z.object({
  id: z.number().optional(),
  locationId: z.number().optional(),
  name: z.string().max(100),
  description: z.string().optional(),
  difficulty: z.enum(['easy', 'medium', 'hard', 'boss']),
  xpReward: z.number(),
  goldReward: z.number().default(0),
  lootTableId: z.number().optional(),
  isActive: z.boolean().default(true),
});

export const gameEncounterEnemySchema = z.object({
  id: z.number().optional(),
  encounterId: z.number(),
  npcId: z.number(),
  position: z.number().int().min(0).max(5),
  quantity: z.number().default(1),
});

export const gameDialogueSchema = z.object({
  id: z.number().optional(),
  npcId: z.number().optional(),
  questId: z.number().optional(),
  text: z.string(),
  type: z.enum(['greeting', 'quest_offer', 'quest_complete', 'general']),
  responseOptions: z.array(z.any()).default([]),
});

export const gameAchievementSchema = z.object({
  id: z.number().optional(),
  name: z.string().max(100),
  description: z.string(),
  thumbnail: z.string().optional(),
  type: z.enum(['combat', 'exploration', 'quest', 'collection']),
  condition: z.any(),
  rewardXp: z.number().default(0),
  rewardGold: z.number().default(0),
  isSecret: z.boolean().default(false),
});

export const gameSaveSchema = z.object({
  id: z.number().optional(),
  playerId: z.number(),
  saveName: z.string().max(50),
  currentLocationId: z.number().optional(),
  campaignId: z.number().optional(),
  gold: z.number().default(0),
  playTime: z.number().default(0),
  lastSaved: z.number(),
  gameState: z.any().default({}),
});

export const playerProgressSchema = z.object({
  id: z.number().optional(),
  playerId: z.number(),
  currentXp: z.number().default(0),
  totalXp: z.number().default(0),
  unspentAbilityPoints: z.number().default(0),
  unspentStatPoints: z.number().default(0),
  killCount: z.number().default(0),
  questsCompleted: z.number().default(0),
});

export const playerInventorySchema = z.object({
  id: z.number().optional(),
  playerId: z.number(),
  itemName: z.string(),
  itemType: z.enum(['weapon', 'armor', 'consumable', 'quest_item']),
  itemRarity: z.enum(['common', 'uncommon', 'rare', 'legendary']),
  quantity: z.number().default(1),
  isEquipped: z.boolean().default(false),
  stats: z.any().default({}),
});

export const playerQuestProgressSchema = z.object({
  id: z.number().optional(),
  playerId: z.number(),
  questId: z.number(),
  status: z.enum(['active', 'completed', 'failed']),
  objectives: z.array(z.any()).default([]),
  startedAt: z.number().optional(),
  completedAt: z.number().optional(),
});

export const playerAchievementSchema = z.object({
  id: z.number().optional(),
  playerId: z.number(),
  achievementId: z.number(),
  unlockedAt: z.number(),
});

export const gameCombatLogSchema = z.object({
  id: z.number().optional(),
  playerId: z.number().optional(),
  encounterId: z.number().optional(),
  turnNumber: z.number(),
  action: z.string(),
  combatState: z.any().default({}),
  timestamp: z.number(),
});

export const gameChatMessageSchema = z.object({
  id: z.number().optional(),
  playerId: z.number(),
  role: z.enum(['user', 'assistant']),
  content: z.string(),
  timestamp: z.number(),
});

// Export types
export type GameCampaign = typeof gameCampaigns.$inferSelect;
export type InsertGameCampaign = z.infer<typeof insertGameCampaignSchema>;
export type GameCampaignFormValues = z.infer<typeof gameCampaignSchema>;

export type GameLocation = typeof gameLocations.$inferSelect;
export type InsertGameLocation = z.infer<typeof insertGameLocationSchema>;
export type GameLocationFormValues = z.infer<typeof gameLocationSchema>;

export type LocationConnection = typeof locationConnections.$inferSelect;
export type InsertLocationConnection = z.infer<typeof insertLocationConnectionSchema>;
export type LocationConnectionFormValues = z.infer<typeof locationConnectionSchema>;

export type GameQuest = typeof gameQuests.$inferSelect;
export type InsertGameQuest = z.infer<typeof insertGameQuestSchema>;
export type GameQuestFormValues = z.infer<typeof gameQuestSchema>;

export type QuestObjective = typeof questObjectives.$inferSelect;
export type InsertQuestObjective = z.infer<typeof insertQuestObjectiveSchema>;
export type QuestObjectiveFormValues = z.infer<typeof questObjectiveSchema>;

export type GameEncounter = typeof gameEncounters.$inferSelect;
export type InsertGameEncounter = z.infer<typeof insertGameEncounterSchema>;
export type GameEncounterFormValues = z.infer<typeof gameEncounterSchema>;

export type GameEncounterEnemy = typeof gameEncounterEnemies.$inferSelect;
export type InsertGameEncounterEnemy = z.infer<typeof insertGameEncounterEnemySchema>;
export type GameEncounterEnemyFormValues = z.infer<typeof gameEncounterEnemySchema>;

export type GameDialogue = typeof gameDialogues.$inferSelect;
export type InsertGameDialogue = z.infer<typeof insertGameDialogueSchema>;
export type GameDialogueFormValues = z.infer<typeof gameDialogueSchema>;

export type GameAchievement = typeof gameAchievements.$inferSelect;
export type InsertGameAchievement = z.infer<typeof insertGameAchievementSchema>;
export type GameAchievementFormValues = z.infer<typeof gameAchievementSchema>;

export type GameSave = typeof gameSaves.$inferSelect;
export type InsertGameSave = z.infer<typeof insertGameSaveSchema>;
export type GameSaveFormValues = z.infer<typeof gameSaveSchema>;

export type PlayerProgress = typeof playerProgress.$inferSelect;
export type InsertPlayerProgress = z.infer<typeof insertPlayerProgressSchema>;
export type PlayerProgressFormValues = z.infer<typeof playerProgressSchema>;

export type PlayerInventory = typeof playerInventory.$inferSelect;
export type InsertPlayerInventory = z.infer<typeof insertPlayerInventorySchema>;
export type PlayerInventoryFormValues = z.infer<typeof playerInventorySchema>;

export type PlayerQuestProgress = typeof playerQuestProgress.$inferSelect;
export type InsertPlayerQuestProgress = z.infer<typeof insertPlayerQuestProgressSchema>;
export type PlayerQuestProgressFormValues = z.infer<typeof playerQuestProgressSchema>;

export type PlayerAchievement = typeof playerAchievements.$inferSelect;
export type InsertPlayerAchievement = z.infer<typeof insertPlayerAchievementSchema>;
export type PlayerAchievementFormValues = z.infer<typeof playerAchievementSchema>;

export type GameCombatLog = typeof gameCombatLogs.$inferSelect;
export type InsertGameCombatLog = z.infer<typeof insertGameCombatLogSchema>;
export type GameCombatLogFormValues = z.infer<typeof gameCombatLogSchema>;

export type GameChatMessage = typeof gameChatMessages.$inferSelect;
export type InsertGameChatMessage = z.infer<typeof insertGameChatMessageSchema>;
export type GameChatMessageFormValues = z.infer<typeof gameChatMessageSchema>;

// Map Settings table - stores the current world map image
export const mapSettings = pgTable("map_settings", {
  id: serial("id").primaryKey(),
  mapImage: text("map_image").notNull(),
});

export const insertMapSettingsSchema = createInsertSchema(mapSettings).omit({
  id: true,
});

export const mapSettingsSchema = z.object({
  id: z.number().optional(),
  mapImage: z.string(),
});

export type MapSettings = typeof mapSettings.$inferSelect;
export type InsertMapSettings = z.infer<typeof insertMapSettingsSchema>;
export type MapSettingsFormValues = z.infer<typeof mapSettingsSchema>;

// Map Reveal Settings table - stores reveal effect configuration
export const mapRevealSettings = pgTable("map_reveal_settings", {
  id: serial("id").primaryKey(),
  baseImageId: integer("base_image_id").references(() => images.id, { onDelete: 'set null' }),
  topImageId: integer("top_image_id").references(() => images.id, { onDelete: 'set null' }),
  baseImageUrl: text("base_image_url"),
  topImageUrl: text("top_image_url"),
  revealRadius: integer("reveal_radius").notNull().default(150),
  edgeSoftness: integer("edge_softness").notNull().default(50),
  defaultZoom: real("default_zoom").notNull().default(1),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertMapRevealSettingsSchema = createInsertSchema(mapRevealSettings).omit({
  id: true,
  updatedAt: true,
});

export type MapRevealSettings = typeof mapRevealSettings.$inferSelect;
export type InsertMapRevealSettings = z.infer<typeof insertMapRevealSettingsSchema>;

// RPG Page Settings table - stores the RPG page hero image, treasure image, and placeholder image
export const rpgPageSettings = pgTable("rpg_page_settings", {
  id: serial("id").primaryKey(),
  imageId: integer("image_id").references(() => images.id),
  treasureImageId: integer("treasure_image_id").references(() => images.id),
  placeholderImageId: integer("placeholder_image_id").references(() => images.id),
});

export const insertRpgPageSettingsSchema = createInsertSchema(rpgPageSettings).omit({
  id: true,
});

export const rpgPageSettingsSchema = z.object({
  id: z.number().optional(),
  imageId: z.number().nullable(),
  treasureImageId: z.number().nullable(),
  placeholderImageId: z.number().nullable(),
});

export type RpgPageSettings = typeof rpgPageSettings.$inferSelect;
export type InsertRpgPageSettings = z.infer<typeof insertRpgPageSettingsSchema>;
export type RpgPageSettingsFormValues = z.infer<typeof rpgPageSettingsSchema>;

// Forge Page Settings table - stores reference to the forge header image and crafting XP reward
export const forgePageSettings = pgTable("forge_page_settings", {
  id: serial("id").primaryKey(),
  imageId: integer("image_id").references(() => images.id),
  craftingXpReward: integer("crafting_xp_reward").default(10).notNull(),
});

export type ForgePageSettings = typeof forgePageSettings.$inferSelect;
export const updateForgePageSettingsSchema = z.object({
  imageId: z.number().nullable().optional(),
  craftingXpReward: z.number().int().min(0).optional(),
});
export type UpdateForgePageSettings = z.infer<typeof updateForgePageSettingsSchema>;

// RPG Explore Branches - main exploration branches
export const exploreBranches = pgTable("explore_branches", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  category: varchar("category", { length: 20 }).notNull().default("city"),
  isActive: boolean("is_active").default(true).notNull(),
});

export const insertExploreBranchSchema = createInsertSchema(exploreBranches).omit({
  id: true,
});

export const updateExploreBranchSchema = insertExploreBranchSchema.partial();

export type ExploreBranch = typeof exploreBranches.$inferSelect;
export type InsertExploreBranch = z.infer<typeof insertExploreBranchSchema>;
export type UpdateExploreBranch = z.infer<typeof updateExploreBranchSchema>;

// RPG Explore Options - initial choices (City, Wilderness, Dungeon)
export const exploreOptions = pgTable("explore_options", {
  id: serial("id").primaryKey(),
  branchId: integer("branch_id").references(() => exploreBranches.id, {
    onDelete: 'cascade'
  }).notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  orderIndex: integer("order_index").notNull().default(0),
});

export const insertExploreOptionSchema = createInsertSchema(exploreOptions).omit({
  id: true,
});

export const updateExploreOptionSchema = insertExploreOptionSchema.partial();

export type ExploreOption = typeof exploreOptions.$inferSelect;
export type InsertExploreOption = z.infer<typeof insertExploreOptionSchema>;
export type UpdateExploreOption = z.infer<typeof updateExploreOptionSchema>;

// RPG Explore Sub-Options - outcomes for each option
export const exploreSubOptions = pgTable("explore_sub_options", {
  id: serial("id").primaryKey(),
  optionId: integer("option_id").references(() => exploreOptions.id, {
    onDelete: 'cascade'
  }).notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  outcomeType: varchar("outcome_type", { length: 20 }).notNull(), // 'encounter', 'discovery', 'event'
  outcomeData: jsonb("outcome_data").notNull(), // flexible JSON for outcome details
  imageId: integer("image_id").references(() => images.id),
  actionText: text("action_text").notNull(),
  orderIndex: integer("order_index").notNull().default(0),
});

export const insertExploreSubOptionSchema = createInsertSchema(exploreSubOptions).omit({
  id: true,
});

export const updateExploreSubOptionSchema = insertExploreSubOptionSchema.partial();

export type ExploreSubOption = typeof exploreSubOptions.$inferSelect;
export type InsertExploreSubOption = z.infer<typeof insertExploreSubOptionSchema>;
export type UpdateExploreSubOption = z.infer<typeof updateExploreSubOptionSchema>;

// Discovery Outcome Item Schemas - typed payloads for discovery outcomes
export const discoveryItemCurrencySchema = z.object({
  itemType: z.literal('currency'),
  currencyType: z.enum(['gold', 'element']),
  currencyAmount: z.number().int().positive(),
});

export const discoveryItemGearSchema = z.object({
  itemType: z.literal('gear'),
  gearSource: z.enum(['specific', 'drop']),
  specificGearId: z.number().int().positive().nullable(),
  gearDropId: z.number().int().positive().nullable(),
});

export const discoveryItemTreasureSchema = z.object({
  itemType: z.literal('treasure'),
});

export const discoveryItemPayloadSchema = z.discriminatedUnion('itemType', [
  discoveryItemCurrencySchema,
  discoveryItemGearSchema,
  discoveryItemTreasureSchema,
]);

export const discoveryOutcomeDataSchema = z.object({
  discoveryType: z.enum(['item', 'area', 'secret']),
  description: z.string(),
  itemPayload: discoveryItemPayloadSchema.optional(),
}).refine(
  (data) => {
    if (data.discoveryType === 'item') {
      return data.itemPayload !== undefined;
    }
    return true;
  },
  {
    message: 'itemPayload is required when discoveryType is "item"',
  }
);

export type DiscoveryItemCurrency = z.infer<typeof discoveryItemCurrencySchema>;
export type DiscoveryItemGear = z.infer<typeof discoveryItemGearSchema>;
export type DiscoveryItemTreasure = z.infer<typeof discoveryItemTreasureSchema>;
export type DiscoveryItemPayload = z.infer<typeof discoveryItemPayloadSchema>;
export type DiscoveryOutcomeData = z.infer<typeof discoveryOutcomeDataSchema>;

// Tavern Game History table - tracks all game bets and outcomes
export const tavernGameHistory = pgTable("tavern_game_history", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => authUsers.id),
  game: varchar("game", { length: 20 }).notNull(), // 'embers' or 'chase'
  anteBet: integer("ante_bet").notNull(),
  focusBet: integer("focus_bet").notNull().default(0), // only for Chase
  payout: integer("payout").notNull(), // total amount returned to player
  netProfit: integer("net_profit").notNull(), // payout - (anteBet + focusBet)
  timestamp: integer("timestamp").notNull(), // Unix timestamp
});

export const insertTavernGameHistorySchema = createInsertSchema(tavernGameHistory).omit({
  id: true,
});

export const tavernGameHistorySchema = z.object({
  id: z.number().optional(),
  userId: z.number(),
  game: z.enum(['embers', 'chase']),
  anteBet: z.number(),
  focusBet: z.number().default(0),
  payout: z.number(),
  netProfit: z.number(),
  timestamp: z.number(),
});

export type TavernGameHistory = typeof tavernGameHistory.$inferSelect;
export type InsertTavernGameHistory = z.infer<typeof insertTavernGameHistorySchema>;
export type TavernGameHistoryFormValues = z.infer<typeof tavernGameHistorySchema>;

// Strongholds table - player's personal stronghold state
export const strongholds = pgTable("strongholds", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => authUsers.id).unique(),
  level: integer("level").notNull().default(1),
  xp: integer("xp").notNull().default(0),
  powerTotal: integer("power_total").notNull().default(3),
  powerMagic: integer("power_magic").notNull().default(1),
  powerMilitary: integer("power_military").notNull().default(1),
  powerMonetary: integer("power_monetary").notNull().default(1),
  resourcesMagic: decimal("resources_magic", { precision: 10, scale: 2 }).notNull().default("0"),
  resourcesMilitary: decimal("resources_military", { precision: 10, scale: 2 }).notNull().default("0"),
  resourcesMonetary: decimal("resources_monetary", { precision: 10, scale: 2 }).notNull().default("0"),
  currencyElement: integer("currency_element").notNull().default(10),
  items: jsonb("items").notNull().default({}),
  createdAt: integer("created_at").notNull(),
  lastUpdated: integer("last_updated").notNull(),
});

export const insertStrongholdSchema = createInsertSchema(strongholds).omit({
  id: true,
});

export const strongholdSchema = z.object({
  id: z.number().optional(),
  userId: z.number(),
  level: z.number().default(1),
  xp: z.number().default(0),
  powerTotal: z.number().default(3),
  powerMagic: z.number().default(1),
  powerMilitary: z.number().default(1),
  powerMonetary: z.number().default(1),
  resourcesMagic: z.string().default("0"),
  resourcesMilitary: z.string().default("0"),
  resourcesMonetary: z.string().default("0"),
  currencyElement: z.number().default(10),
  items: z.record(z.object({
    count: z.number(),
    level: z.number(),
  })).default({}),
  createdAt: z.number(),
  lastUpdated: z.number(),
});

export type Stronghold = typeof strongholds.$inferSelect;
export type InsertStronghold = z.infer<typeof insertStrongholdSchema>;
export type StrongholdFormValues = z.infer<typeof strongholdSchema>;

// Stronghold Config table - global game configuration
export const strongholdConfig = pgTable("stronghold_config", {
  id: serial("id").primaryKey(),
  xpPerMinute: integer("xp_per_minute").notNull().default(1),
  resourcePerPowerPerMinute: decimal("resource_per_power_per_minute", { precision: 10, scale: 2 }).notNull().default("1"),
  attackIntervalMinutes: integer("attack_interval_minutes").notNull().default(60),
  elementPerLevel: integer("element_per_level").notNull().default(1),
  elementPerLevelIntervalMinutes: integer("element_per_level_interval_minutes").notNull().default(10),
  attackerBasePower: integer("attacker_base_power").notNull().default(1),
  attackerBaseHp: integer("attacker_base_hp").notNull().default(100),
  victoryXpAward: integer("victory_xp_award").notNull().default(50),
  upgradeItemCostMultiplier: integer("upgrade_item_cost_multiplier").notNull().default(1),
  maxEventFeedMessages: integer("max_event_feed_messages").notNull().default(100),
  itemCosts: jsonb("item_costs").notNull().default({
    "granary": 10,
    "dungeon": 10,
    "greathall": 10,
    "tavern": 10,
    "pool": 10,
    "forge": 10,
    "stables": 10,
    "garrison": 10,
    "walls": 10,
    "towers": 10,
    "battlements": 10,
    "machines": 10,
    "spells": 10,
    "enchantments": 10,
    "artifacts": 10
  }),
  xpLevelThresholds: jsonb("xp_level_thresholds").notNull().default({
    "2": 50,
    "3": 150,
    "4": 300,
    "5": 500,
    "6": 750,
    "7": 1050,
    "8": 1400,
    "9": 1800,
    "10": 2250
  }),
  defaultImageId: integer("default_image_id").references(() => images.id),
  attackImageId: integer("attack_image_id").references(() => images.id),
  strongholdDefaultImageUrl: text("stronghold_default_image_url").default(""),
  attackImageUrl: text("attack_image_url").default(""),
  eventFeedMessages: jsonb("event_feed_messages").notNull().default({
    "purchase_success": "You have built new {itemName}!",
    "level_up": "Your Stronghold has reached Level {level}!",
    "attack_victory": "You successfully defended against an attack! (+{xp} XP)",
    "attack_defeat": "Your Stronghold was breached! (+{xp} XP for {rounds} rounds survived)",
    "upgrade_success": "{itemName} upgraded to Level {level}!",
    "power_distributed": "Power distributed: Magic {magic}, Military {military}, Monetary {monetary}"
  }),
});

export const insertStrongholdConfigSchema = createInsertSchema(strongholdConfig).omit({
  id: true,
});

export const strongholdConfigSchema = z.object({
  id: z.number().optional(),
  xpPerMinute: z.number().default(1),
  resourcePerPowerPerMinute: z.string().default("1"),
  attackIntervalMinutes: z.number().default(60),
  elementPerLevel: z.number().default(1),
  elementPerLevelIntervalMinutes: z.number().default(10),
  attackerBasePower: z.number().default(1),
  attackerBaseHp: z.number().default(100),
  victoryXpAward: z.number().default(50),
  upgradeItemCostMultiplier: z.number().default(1),
  maxEventFeedMessages: z.number().default(100),
  itemCosts: z.record(z.number()).default({
    "granary": 10,
    "dungeon": 10,
    "greathall": 10,
    "tavern": 10,
    "pool": 10,
    "forge": 10,
    "stables": 10,
    "garrison": 10,
    "walls": 10,
    "towers": 10,
    "battlements": 10,
    "machines": 10,
    "spells": 10,
    "enchantments": 10,
    "artifacts": 10
  }),
  xpLevelThresholds: z.record(z.number()).default({
    "2": 50,
    "3": 150,
    "4": 300,
    "5": 500,
    "6": 750,
    "7": 1050,
    "8": 1400,
    "9": 1800,
    "10": 2250
  }),
  defaultImageId: z.number().nullable().optional(),
  attackImageId: z.number().nullable().optional(),
  strongholdDefaultImageUrl: z.string().default(""),
  attackImageUrl: z.string().default(""),
  eventFeedMessages: z.record(z.string()).default({
    "purchase_success": "You have built new {itemName}!",
    "level_up": "Your Stronghold has reached Level {level}!",
    "attack_victory": "You successfully defended against an attack! (+{xp} XP)",
    "attack_defeat": "Your Stronghold was breached! (+{xp} XP for {rounds} rounds survived)",
    "upgrade_success": "{itemName} upgraded to Level {level}!",
    "power_distributed": "Power distributed: Magic {magic}, Military {military}, Monetary {monetary}"
  }),
});

export type StrongholdConfig = typeof strongholdConfig.$inferSelect;
export type InsertStrongholdConfig = z.infer<typeof insertStrongholdConfigSchema>;
export type StrongholdConfigFormValues = z.infer<typeof strongholdConfigSchema>;

export const VALID_STRONGHOLD_ITEMS = [
  'granary', 'dungeon', 'greathall', 'tavern', 'pool', 'forge',
  'stables', 'garrison', 'walls', 'towers', 'battlements', 'machines',
  'spells', 'enchantments', 'artifacts'
] as const;
export type StrongholdItemName = typeof VALID_STRONGHOLD_ITEMS[number];

// Stronghold Event Feed table - persists player action history
export const strongholdEventFeed = pgTable("stronghold_event_feed", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => authUsers.id, {
    onDelete: 'cascade'
  }).notNull(),
  eventType: varchar("event_type", { length: 50 }).notNull(), // purchase, upgrade, attack, power, reset
  message: text("message").notNull(),
  timestamp: integer("timestamp").notNull(), // Unix timestamp
});

export const insertStrongholdEventFeedSchema = createInsertSchema(strongholdEventFeed).omit({
  id: true,
});

export type StrongholdEventFeed = typeof strongholdEventFeed.$inferSelect;
export type InsertStrongholdEventFeed = z.infer<typeof insertStrongholdEventFeedSchema>;

// RPG Battle State table - tracks active battles on RPG page
export const rpgBattleState = pgTable("rpg_battle_state", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => authUsers.id, {
    onDelete: 'cascade'
  }).notNull(),
  battleId: varchar("battle_id", { length: 50 }).notNull(),
  playerCharacterId: integer("player_character_id").references(() => characters.id).notNull(),
  npcId: integer("npc_id").references(() => npcs.id).notNull(),
  playerHp: integer("player_hp").notNull(),
  npcHp: integer("npc_hp").notNull(),
  currentRound: integer("current_round").notNull().default(1),
  playerEffects: jsonb("player_effects").default([]).notNull(), // Active effects on player
  npcEffects: jsonb("npc_effects").default([]).notNull(), // Active effects on NPC
  actionLog: jsonb("action_log").default([]).notNull(), // Array of combat messages
  debugLog: jsonb("debug_log").default([]).notNull(), // Detailed combat math for admin debugging
  isComplete: boolean("is_complete").notNull().default(false),
  winnerId: varchar("winner_id", { length: 10 }), // 'player' or 'npc'
});

export const insertRpgBattleStateSchema = createInsertSchema(rpgBattleState).omit({
  id: true,
});

export type RpgBattleState = typeof rpgBattleState.$inferSelect;
export type InsertRpgBattleState = z.infer<typeof insertRpgBattleStateSchema>;

// Levels table - XP requirements for each level
export const levels = pgTable("levels", {
  id: serial("id").primaryKey(),
  level: integer("level").notNull().unique(),
  xpNeeded: integer("xp_needed").notNull(),
});

export const insertLevelSchema = createInsertSchema(levels).omit({
  id: true,
});

export const updateLevelSchema = insertLevelSchema.partial();

export type Level = typeof levels.$inferSelect;
export type InsertLevel = z.infer<typeof insertLevelSchema>;
export type UpdateLevel = z.infer<typeof updateLevelSchema>;

// Gear Effects - for the Gear Generator system
export const gearSectionEnum = pgEnum('gear_section', ['weapon', 'armor', 'item']);
export const gearSubsectionEnum = pgEnum('gear_subsection', ['modifier', 'prefix', 'item', 'suffix', 'legendary', 'radiant']);
export const equipmentSlotEnum = pgEnum('equipment_slot', ['weapon', 'armor', 'item']);

export const gearEffects = pgTable("gear_effects", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  section: gearSectionEnum("section").notNull(),
  subsection: gearSubsectionEnum("subsection").notNull(),
  effects: jsonb("effects").notNull().default([]),
  thumbnailId: integer("thumbnail_id").references(() => images.id),
  upgradesToId: integer("upgrades_to_id"),
});

// Effect schemas for validation with discriminated unions
const statEffectSchema = z.object({
  type: z.literal('stat'),
  stat: z.enum(['hp', 'strength', 'intelligence', 'awareness', 'accuracy', 'speed', 'charisma', 'xFactor', 'constitution']),
  value: z.number(),
  target: z.enum(['self', 'enemy']).default('self'),
});

const damageEffectSchema = z.object({
  type: z.literal('damage'),
  minDamage: z.number(),
  maxDamage: z.number(),
  rounds: z.number().int().min(1).default(1),
  target: z.enum(['self', 'enemy']).default('self'),
}).refine(data => data.minDamage <= data.maxDamage, {
  message: "Min damage must be less than or equal to max damage",
});

const triggerEffectSchema: z.ZodType<any> = z.lazy(() => z.object({
  type: z.literal('trigger'),
  triggeredEffect: z.union([statEffectSchema, damageEffectSchema]),
  target: z.enum(['self', 'enemy']).default('self'),
}));

const effectSchema = z.union([statEffectSchema, damageEffectSchema, triggerEffectSchema]);

export const insertGearEffectSchema = createInsertSchema(gearEffects).omit({
  id: true,
}).extend({
  effects: z.array(effectSchema).default([]),
  thumbnailId: z.number().nullable().optional(),
  upgradesToId: z.number().nullable().optional(),
});

export const updateGearEffectSchema = insertGearEffectSchema.partial();

export type GearEffect = typeof gearEffects.$inferSelect;
export type InsertGearEffect = z.infer<typeof insertGearEffectSchema>;
export type UpdateGearEffect = z.infer<typeof updateGearEffectSchema>;

// ========================================
// CRAFTING & FORGING SYSTEM
// ========================================

// Item type enum for inventory
export const itemTypeEnum = pgEnum('item_type', ['gear', 'treasure', 'craftingMaterial']);
export const resultTypeEnum = pgEnum('result_type', ['gear', 'treasure', 'craftingMaterial', 'modifierUpgrade']);

// Crafting Materials table (includes Tomes which have a recipeId)
export const craftingMaterials = pgTable("crafting_materials", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  thumbnailId: integer("thumbnail_id").references(() => images.id),
  description: text("description"),
  recipeId: integer("recipe_id"), // If set, this material is a Tome for the recipe
});

export const insertCraftingMaterialSchema = createInsertSchema(craftingMaterials).omit({
  id: true,
});

export const updateCraftingMaterialSchema = insertCraftingMaterialSchema.partial();

export type CraftingMaterial = typeof craftingMaterials.$inferSelect;
export type InsertCraftingMaterial = z.infer<typeof insertCraftingMaterialSchema>;
export type UpdateCraftingMaterial = z.infer<typeof updateCraftingMaterialSchema>;

// Treasure Sets table - for organizing treasure into collections
export const treasureSets = pgTable("treasure_sets", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  thumbnailId: integer("thumbnail_id").references(() => images.id),
  description: text("description"),
});

export const insertTreasureSetSchema = createInsertSchema(treasureSets).omit({
  id: true,
});

export const updateTreasureSetSchema = insertTreasureSetSchema.partial();

export type TreasureSet = typeof treasureSets.$inferSelect;
export type InsertTreasureSet = z.infer<typeof insertTreasureSetSchema>;
export type UpdateTreasureSet = z.infer<typeof updateTreasureSetSchema>;

// Treasure rarity enum
export const treasureRarityEnum = pgEnum("treasure_rarity", [
  "common",
  "uncommon", 
  "rare",
  "epic",
  "legendary",
  "radiant"
]);

// Treasure table
export const treasure = pgTable("treasure", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  thumbnailId: integer("thumbnail_id").references(() => images.id),
  description: text("description"),
  setId: integer("set_id").references(() => treasureSets.id),
  rarity: treasureRarityEnum("rarity").default("common").notNull(),
  any: boolean("any").default(true).notNull(),
});

export const insertTreasureSchema = createInsertSchema(treasure).omit({
  id: true,
});

export const updateTreasureSchema = insertTreasureSchema.partial();

export type Treasure = typeof treasure.$inferSelect;
export type InsertTreasure = z.infer<typeof insertTreasureSchema>;
export type UpdateTreasure = z.infer<typeof updateTreasureSchema>;

// Recipe ingredient schema
const recipeIngredientSchema = z.object({
  itemType: z.enum(['gear', 'treasure', 'craftingMaterial']),
  itemId: z.number().int().positive().nullable(), // null means "any item of this type"
  quantity: z.number().int().min(1).default(1),
  requiredRarity: z.enum(['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Radiant']).nullable().optional(), // For gear: require a specific rarity
});

// Gear result payload schema (for crafting gear)
const gearResultPayloadSchema = z.object({
  section: z.enum(['weapon', 'armor', 'item']),
  baseItemId: z.number().int().positive().nullable(), // Which base gear item to use
  fixedAffixes: z.array(z.object({
    subsection: z.enum(['modifier', 'prefix', 'suffix', 'legendary', 'radiant']),
    gearEffectId: z.number().int().positive(),
  })).default([]),
  randomAffixCount: z.number().int().min(0).max(4).default(0), // How many random affixes to add
});

// Modifier upgrade payload schema (for upgrading a modifier on existing gear)
const modifierUpgradePayloadSchema = z.object({
  sourceModifierId: z.number().int().positive(), // The gear effect ID being upgraded FROM
  targetModifierId: z.number().int().positive(), // The gear effect ID being upgraded TO
});

// Recipes table
export const recipes = pgTable("recipes", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  ingredients: jsonb("ingredients").notNull().default([]), // Array of recipeIngredientSchema
  resultType: resultTypeEnum("result_type").notNull(),
  resultItemId: integer("result_item_id"), // For treasure/craftingMaterial results
  resultGearPayload: jsonb("result_gear_payload"), // For gear results
  modifierUpgradePayload: jsonb("modifier_upgrade_payload"), // For modifier upgrade results
  baseChance: integer("base_chance").notNull().default(100), // Base percentage chance of success
});

export const insertRecipeSchema = createInsertSchema(recipes).omit({
  id: true,
}).extend({
  ingredients: z.array(recipeIngredientSchema).min(1).max(5),
  resultGearPayload: gearResultPayloadSchema.nullable().optional(),
  modifierUpgradePayload: modifierUpgradePayloadSchema.nullable().optional(),
});

export const updateRecipeSchema = insertRecipeSchema.partial();

export type Recipe = typeof recipes.$inferSelect;
export type InsertRecipe = z.infer<typeof insertRecipeSchema>;
export type UpdateRecipe = z.infer<typeof updateRecipeSchema>;
export type RecipeIngredient = z.infer<typeof recipeIngredientSchema>;
export type GearResultPayload = z.infer<typeof gearResultPayloadSchema>;
export type ModifierUpgradePayload = z.infer<typeof modifierUpgradePayloadSchema>;

// Player Recipe Book - tracks which recipes each player has successfully forged
export const playerRecipeBook = pgTable("player_recipe_book", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => authUsers.id, { onDelete: 'cascade' }).notNull(),
  recipeId: integer("recipe_id").references(() => recipes.id, { onDelete: 'cascade' }).notNull(),
  discoveredAt: timestamp("discovered_at").defaultNow().notNull(),
  timesForged: integer("times_forged").notNull().default(1),
});

export type PlayerRecipeBookEntry = typeof playerRecipeBook.$inferSelect;

// Player Inventory table (polymorphic - stores all item types)
export const inventory = pgTable("inventory", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => authUsers.id, {
    onDelete: 'cascade'
  }).notNull(),
  itemType: itemTypeEnum("item_type").notNull(),
  itemId: integer("item_id").notNull(), // References appropriate table based on itemType
  quantity: integer("quantity").notNull().default(1),
  gearPayload: jsonb("gear_payload"), // For instantiated gear (stores affix data)
  gearKey: text("gear_key"), // Deterministic key for grouping identical gear (used for analytics)
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  // Unique constraint: each user can only have one inventory entry per item
  // (for stackable items like materials/treasure, we increment quantity)
  // For gear with gearPayload, each instance gets its own row with quantity=1
  uniqueUserItem: unique().on(table.userId, table.itemType, table.itemId, table.gearPayload),
  // Index on gearKey for performant analytics queries
  gearKeyIdx: index('inventory_gear_key_idx').on(table.gearKey),
  // Index on userId for faster user inventory queries
  userIdIdx: index('inventory_user_id_idx').on(table.userId),
}));

export const insertInventorySchema = createInsertSchema(inventory).omit({
  id: true,
  userId: true,
  gearKey: true,
  createdAt: true,
  updatedAt: true,
});

export const updateInventorySchema = insertInventorySchema.partial();

export type InventoryItem = typeof inventory.$inferSelect;
export type InsertInventoryItem = z.infer<typeof insertInventorySchema>;
export type UpdateInventoryItem = z.infer<typeof updateInventorySchema>;

// Gear Analytics table - tracks historical gear addition metrics
export const gearAnalytics = pgTable("gear_analytics", {
  id: serial("id").primaryKey(),
  gearKey: text("gear_key").notNull().unique(), // Deterministic key from gearPayload
  section: varchar("section", { length: 20 }).notNull(), // weapon, armor, item
  gearName: text("gear_name").notNull(), // Constructed name for display
  gearPayload: jsonb("gear_payload").notNull(), // Sample gearPayload for reference
  totalAdded: integer("total_added").notNull().default(0), // Total count ever added across all users
  lastAddedAt: timestamp("last_added_at").defaultNow().notNull(), // When this gear was last added to any inventory
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertGearAnalyticsSchema = createInsertSchema(gearAnalytics).omit({
  id: true,
  createdAt: true,
});

// Character Equipped Gear - tracks which gear each character has equipped
export const characterEquippedGear = pgTable("character_equipped_gear", {
  id: serial("id").primaryKey(),
  characterId: integer("character_id").references(() => characters.id, { onDelete: 'cascade' }).notNull(),
  slot: equipmentSlotEnum("slot").notNull(),
  inventoryId: integer("inventory_id").references(() => inventory.id, { onDelete: 'cascade' }).notNull(),
  equippedAt: timestamp("equipped_at").defaultNow().notNull(),
}, (table) => ({
  // Unique constraint: one item per slot per character
  uniqueCharacterSlot: unique().on(table.characterId, table.slot),
  // Unique constraint: one inventory item can only be equipped to one character at a time
  inventoryUniqueIdx: unique().on(table.inventoryId),
}));

export const insertCharacterEquippedGearSchema = createInsertSchema(characterEquippedGear).omit({
  id: true,
  equippedAt: true,
});

export type CharacterEquippedGear = typeof characterEquippedGear.$inferSelect;
export type InsertCharacterEquippedGear = z.infer<typeof insertCharacterEquippedGearSchema>;

export const updateGearAnalyticsSchema = insertGearAnalyticsSchema.partial();

export type GearAnalytics = typeof gearAnalytics.$inferSelect;
export type InsertGearAnalytics = z.infer<typeof insertGearAnalyticsSchema>;
export type UpdateGearAnalytics = z.infer<typeof updateGearAnalyticsSchema>;

// Gear Drops table - defines preset gear drop configurations
export const gearDrops = pgTable("gear_drops", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  dropType: gearDropTypeEnum("drop_type").notNull(),
  dropMode: gearDropModeEnum("drop_mode").notNull().default('random'),
  specificInventoryId: integer("specific_inventory_id").references(() => inventory.id),
  allowedRarities: jsonb("allowed_rarities").$type<string[]>().default(['common', 'uncommon', 'rare', 'epic', 'legendary', 'radiant']),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertGearDropSchema = createInsertSchema(gearDrops).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateGearDropSchema = insertGearDropSchema.partial();

export type GearDrop = typeof gearDrops.$inferSelect;
export type InsertGearDrop = z.infer<typeof insertGearDropSchema>;
export type UpdateGearDrop = z.infer<typeof updateGearDropSchema>;

// ========================================
// LORE ENGINE - World Events & Map System
// ========================================

// Event status enum
export const eventStatusEnum = pgEnum('event_status', ['draft', 'published', 'archived']);

// Event Categories table
export const eventCategories = pgTable("event_categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  color: varchar("color", { length: 7 }).notNull(), // Hex color code
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Effect schema for events (JSON structure)
export const eventEffectSchema = z.object({
  id: z.string().optional(),
  target_type: z.enum(["character", "realm", "race", "veil", "faction", "npc"]),
  target_name: z.string().min(1).max(100),
  effect_type: z.string().min(1).max(50),
  value: z.number(),
  description: z.string().optional(),
});

export type EventEffect = z.infer<typeof eventEffectSchema>;

// Highlight schema for events (JSON structure) - ordered slideshow content
export const eventHighlightSchema = z.object({
  id: z.string(),
  imageId: z.number().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  text: z.string().min(1).max(1000),
  order: z.number(),
});

export type EventHighlight = z.infer<typeof eventHighlightSchema>;

// Events table - The core of the Lore Engine
export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description").notNull(),
  categoryId: integer("category_id").references(() => eventCategories.id).notNull(),
  year: integer("year").notNull(),
  month: integer("month"),
  day: integer("day"),
  hour: integer("hour"),
  minute: integer("minute"),
  location: text("location"),
  locationId: integer("location_id").references(() => locations.id),
  participants: json("participants").$type<string[]>(),
  effects: jsonb("effects").$type<EventEffect[]>(),
  highlights: jsonb("highlights").$type<EventHighlight[]>(),
  autoShare: boolean("auto_share").default(false).notNull(),
  status: eventStatusEnum("status").default('draft').notNull(),
  scheduledPublishAt: timestamp("scheduled_publish_at"),
  imageUrl: text("image_url"),
  imageAltText: text("image_alt_text"),
  aiAssistance: boolean("ai_assistance").default(false).notNull(),
  aiSystemPrompt: text("ai_system_prompt"),
  aiUserPrompt: text("ai_user_prompt"),
  aiResponse: text("ai_response"),
  scenarioId: integer("scenario_id").references(() => scenarios.id),
  scenarioExecuteWithPublish: boolean("scenario_execute_with_publish").default(true),
  scenarioExecuteAt: timestamp("scenario_execute_at"),
  scenarioExecutedAt: timestamp("scenario_executed_at"),
  scenarioResults: jsonb("scenario_results").$type<Record<string, any>>(),
  scenarioExecutionId: integer("scenario_execution_id"),
  scenarioIsScored: boolean("scenario_is_scored").default(true).notNull(),
  scenarioDurationMinutes: integer("scenario_duration_minutes").default(0),
  createdBy: integer("created_by").references(() => authUsers.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  statusIdx: index('events_status_idx').on(table.status),
  statusDateIdx: index('events_status_date_idx').on(table.status, table.year, table.month, table.day),
}));

// Audit Logs table - Track all changes to events
export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  action: varchar("action", { length: 20 }).notNull(), // 'create', 'update', 'delete'
  entityType: varchar("entity_type", { length: 20 }).notNull(), // 'event', 'category', etc.
  entityId: varchar("entity_id", { length: 50 }).notNull(),
  userId: integer("user_id").references(() => authUsers.id), // nullable to support user deletion (anonymization)
  changes: jsonb("changes").$type<Record<string, any>>(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

// Map Pins table - Points of interest on the map
export const mapPins = pgTable("map_pins", {
  id: serial("id").primaryKey(),
  mapImageId: integer("map_image_id").references(() => images.id),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  x: integer("x").notNull(),
  y: integer("y").notNull(),
  imageUrl: text("image_url"),
  createdBy: integer("created_by").references(() => authUsers.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Locations table - Named locations on the map
export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  x: real("x").notNull(),
  y: real("y").notNull(),
  imageUrl: text("image_url"),
  visible: boolean("visible").default(true).notNull(),
  clickable: boolean("clickable").default(true).notNull(),
  createdBy: integer("created_by").references(() => authUsers.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  visibleIdx: index('locations_visible_idx').on(table.visible),
}));

// Relations for Lore Engine tables
export const eventsRelations = relations(events, ({ one }) => ({
  category: one(eventCategories, {
    fields: [events.categoryId],
    references: [eventCategories.id],
  }),
  location: one(locations, {
    fields: [events.locationId],
    references: [locations.id],
  }),
  createdBy: one(authUsers, {
    fields: [events.createdBy],
    references: [authUsers.id],
  }),
  scenario: one(scenarios, {
    fields: [events.scenarioId],
    references: [scenarios.id],
  }),
}));

export const eventCategoriesRelations = relations(eventCategories, ({ many }) => ({
  events: many(events),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(authUsers, {
    fields: [auditLogs.userId],
    references: [authUsers.id],
  }),
}));

export const mapPinsRelations = relations(mapPins, ({ one }) => ({
  mapImage: one(images, {
    fields: [mapPins.mapImageId],
    references: [images.id],
  }),
  createdBy: one(authUsers, {
    fields: [mapPins.createdBy],
    references: [authUsers.id],
  }),
}));

export const locationsRelations = relations(locations, ({ one, many }) => ({
  events: many(events),
  createdBy: one(authUsers, {
    fields: [locations.createdBy],
    references: [authUsers.id],
  }),
}));

// Insert schemas for Lore Engine tables
export const insertEventCategorySchema = createInsertSchema(eventCategories).omit({
  id: true,
  createdAt: true,
});

const dateOrStringToDate = z.union([
  z.date(),
  z.string().transform((val) => new Date(val)),
]).nullable().optional();

export const insertEventSchema = createInsertSchema(events).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  createdBy: true, // Set from authenticated user
}).extend({
  effects: z.array(eventEffectSchema).optional(),
  scheduledPublishAt: dateOrStringToDate,
  scenarioExecuteAt: dateOrStringToDate,
});

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({
  id: true,
  timestamp: true,
});

export const insertMapPinSchema = createInsertSchema(mapPins).omit({
  id: true,
  createdAt: true,
  createdBy: true, // Set from authenticated user
});

export const insertLocationSchema = createInsertSchema(locations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  createdBy: true, // Set from authenticated user
});

// Type exports for Lore Engine
export type EventCategory = typeof eventCategories.$inferSelect;
export type InsertEventCategory = z.infer<typeof insertEventCategorySchema>;

export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;

export type MapPin = typeof mapPins.$inferSelect;
export type InsertMapPin = z.infer<typeof insertMapPinSchema>;

export type Location = typeof locations.$inferSelect;
export type InsertLocation = z.infer<typeof insertLocationSchema>;

// Daily Rewards System
export const dailyRewardTypeEnum = pgEnum('daily_reward_type', ['gold', 'element', 'gear']);

export const dailyRewardsConfig = pgTable("daily_rewards_config", {
  id: serial("id").primaryKey(),
  rewardType: dailyRewardTypeEnum("reward_type").notNull().default('gold'),
  minAmount: integer("min_amount").notNull().default(10),
  maxAmount: integer("max_amount").notNull().default(50),
  cooldownHours: integer("cooldown_hours").notNull().default(24),
  isActive: boolean("is_active").notNull().default(true),
});

export const userDailyClaims = pgTable("user_daily_claims", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => authUsers.id, {
    onDelete: 'cascade'
  }).notNull().unique(), // Unique for upsert optimization
  lastClaimAt: timestamp("last_claim_at").notNull(),
  lastRewardSnapshot: jsonb("last_reward_snapshot"), // { type: string, amount: number }
});

// New reward pool system
export const dailyRewardsSettings = pgTable("daily_rewards_settings", {
  id: serial("id").primaryKey(),
  isActive: boolean("is_active").notNull().default(true),
  cooldownMinutes: integer("cooldown_minutes").notNull().default(1440), // 24 hours = 1440 minutes
  currentRewardIndex: integer("current_reward_index").notNull().default(0),
  influenceAmount: integer("influence_amount").notNull().default(0), // Influence awarded on each daily reward claim
});

export const dailyRewardsPool = pgTable("daily_rewards_pool", {
  id: serial("id").primaryKey(),
  rewardId: integer("reward_id").references(() => rewards.id, { onDelete: 'cascade' }),
  lootTableId: integer("loot_table_id").references(() => lootTables.id, { onDelete: 'set null' }),
  position: integer("position").notNull().default(0), // For ordering in rotation
  thumbnailImageId: integer("thumbnail_image_id").references(() => images.id, { onDelete: 'set null' }),
});

export const insertDailyRewardsConfigSchema = createInsertSchema(dailyRewardsConfig).omit({
  id: true,
});

export const insertUserDailyClaimSchema = createInsertSchema(userDailyClaims).omit({
  id: true,
});

export const insertDailyRewardsSettingsSchema = createInsertSchema(dailyRewardsSettings).omit({
  id: true,
});

export const updateDailyRewardsSettingsSchema = insertDailyRewardsSettingsSchema.partial();

export const insertDailyRewardsPoolSchema = createInsertSchema(dailyRewardsPool).omit({
  id: true,
});

export const updateDailyRewardsPoolSchema = insertDailyRewardsPoolSchema.partial();

export type DailyRewardsConfig = typeof dailyRewardsConfig.$inferSelect;
export type InsertDailyRewardsConfig = z.infer<typeof insertDailyRewardsConfigSchema>;

export type UserDailyClaim = typeof userDailyClaims.$inferSelect;
export type InsertUserDailyClaim = z.infer<typeof insertUserDailyClaimSchema>;

export type DailyRewardsSettings = typeof dailyRewardsSettings.$inferSelect;
export type InsertDailyRewardsSettings = z.infer<typeof insertDailyRewardsSettingsSchema>;
export type UpdateDailyRewardsSettings = z.infer<typeof updateDailyRewardsSettingsSchema>;

export type DailyRewardsPool = typeof dailyRewardsPool.$inferSelect;
export type InsertDailyRewardsPool = z.infer<typeof insertDailyRewardsPoolSchema>;
export type UpdateDailyRewardsPool = z.infer<typeof updateDailyRewardsPoolSchema>;

// Battle Configuration System - makes all RPG battle math configurable
export const battleConfig = pgTable("battle_config", {
  id: serial("id").primaryKey(),
  // Initiative System
  initiativeDiceSize: integer("initiative_dice_size").notNull().default(50),
  // Attack/Defense System  
  attackDiceSize: integer("attack_dice_size").notNull().default(100),
  defenseDiceSize: integer("defense_dice_size").notNull().default(100),
  accuracyMultiplier: decimal("accuracy_multiplier", { precision: 10, scale: 2 }).notNull().default('2.00'),
  // Basic Attack (when no abilities)
  basicAttackDiceSize: integer("basic_attack_dice_size").notNull().default(6),
  basicAttackStrengthMultiplier: decimal("basic_attack_strength_multiplier", { precision: 10, scale: 2 }).notNull().default('0.10'),
  // Damage Calculation
  meleeDamageStrengthMultiplier: decimal("melee_damage_strength_multiplier", { precision: 10, scale: 2 }).notNull().default('0.20'),
  rangedDamageIntelligenceMultiplier: decimal("ranged_damage_intelligence_multiplier", { precision: 10, scale: 2 }).notNull().default('0.20'),
  // Healing Calculation
  healingIntelligenceMultiplier: decimal("healing_intelligence_multiplier", { precision: 10, scale: 2 }).notNull().default('0.20'),
  // Status Effects
  durationEffectDivisor: integer("duration_effect_divisor").notNull().default(4),
  // Metadata
  updatedAt: timestamp("updated_at").defaultNow(),
  updatedBy: integer("updated_by").references(() => authUsers.id),
});

export const insertBattleConfigSchema = createInsertSchema(battleConfig).omit({
  id: true,
  updatedAt: true,
  updatedBy: true,
}).extend({
  accuracyMultiplier: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
  basicAttackStrengthMultiplier: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
  meleeDamageStrengthMultiplier: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
  rangedDamageIntelligenceMultiplier: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
  healingIntelligenceMultiplier: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
});

export const updateBattleConfigSchema = insertBattleConfigSchema.partial();

export type BattleConfig = typeof battleConfig.$inferSelect;
export type InsertBattleConfig = z.infer<typeof insertBattleConfigSchema>;
export type UpdateBattleConfig = z.infer<typeof updateBattleConfigSchema>;

// Scenario Battle Configuration System - makes all Team Battle (Scenarios) math configurable
export const scenarioBattleConfig = pgTable("scenario_battle_config", {
  id: serial("id").primaryKey(),
  // Initiative System
  initiativeDiceSize: integer("initiative_dice_size").notNull().default(50),
  // Attack/Defense System  
  attackDiceSize: integer("attack_dice_size").notNull().default(50),
  defenseDiceSize: integer("defense_dice_size").notNull().default(50),
  // Accuracy Multiplier for Attack Roll
  accuracyMultiplier: decimal("accuracy_multiplier", { precision: 10, scale: 2 }).notNull().default('2.00'),
  // Basic Attack (when no abilities)
  basicAttackDiceSize: integer("basic_attack_dice_size").notNull().default(10),
  basicAttackStrengthMultiplier: decimal("basic_attack_strength_multiplier", { precision: 10, scale: 2 }).notNull().default('0.00'),
  // Damage Calculation (physical/magical)
  physicalDamageStrengthMultiplier: decimal("physical_damage_strength_multiplier", { precision: 10, scale: 2 }).notNull().default('0.50'),
  magicalDamageIntelligenceMultiplier: decimal("magical_damage_intelligence_multiplier", { precision: 10, scale: 2 }).notNull().default('0.50'),
  // Healing Calculation
  healingIntelligenceMultiplier: decimal("healing_intelligence_multiplier", { precision: 10, scale: 2 }).notNull().default('0.30'),
  // Status Effects
  statusEffectDivisor: integer("status_effect_divisor").notNull().default(2),
  defaultEffectDuration: integer("default_effect_duration").notNull().default(2),
  // Battle Limits
  maxRounds: integer("max_rounds").notNull().default(50),
  // Metadata
  updatedAt: timestamp("updated_at").defaultNow(),
  updatedBy: integer("updated_by").references(() => authUsers.id),
});

export const insertScenarioBattleConfigSchema = createInsertSchema(scenarioBattleConfig).omit({
  id: true,
  updatedAt: true,
  updatedBy: true,
}).extend({
  accuracyMultiplier: z.union([z.string(), z.number()]).transform(v => String(v)).optional(),
  basicAttackStrengthMultiplier: z.union([z.string(), z.number()]).transform(v => String(v)).optional(),
  physicalDamageStrengthMultiplier: z.union([z.string(), z.number()]).transform(v => String(v)).optional(),
  magicalDamageIntelligenceMultiplier: z.union([z.string(), z.number()]).transform(v => String(v)).optional(),
  healingIntelligenceMultiplier: z.union([z.string(), z.number()]).transform(v => String(v)).optional(),
});

export const updateScenarioBattleConfigSchema = insertScenarioBattleConfigSchema.partial();

export type ScenarioBattleConfig = typeof scenarioBattleConfig.$inferSelect;
export type InsertScenarioBattleConfig = z.infer<typeof insertScenarioBattleConfigSchema>;
export type UpdateScenarioBattleConfig = z.infer<typeof updateScenarioBattleConfigSchema>;

// Mission Mode Enum - determines how missions process checks
export const missionModeEnum = pgEnum('mission_mode', ['turns', 'auto']);

// Mission Configuration System - configurable idle mission parameters
export const missionConfig = pgTable("mission_config", {
  id: serial("id").primaryKey(),
  // Mode: turns (player clicks to check) or auto (checks run automatically)
  missionMode: missionModeEnum("mission_mode").notNull().default('turns'),
  // Timing
  checkIntervalSeconds: integer("check_interval_seconds").notNull().default(30),
  // Check Calculation: baseChance + (statMultiplier * stat) = total % chance
  baseChance: decimal("base_chance", { precision: 5, scale: 2 }).notNull().default('50.00'),
  statMultiplier: decimal("stat_multiplier", { precision: 5, scale: 2 }).notNull().default('2.00'),
  // Loot Table for drops (default/fallback for all levels)
  lootTableId: integer("loot_table_id").references(() => lootTables.id),
  // Level progression: custom check thresholds for each of 20 levels
  // Array of 20 numbers: index 0 = checks to reach level 2, index 1 = checks to reach level 3, etc.
  levelCheckThresholds: jsonb("level_check_thresholds").$type<number[]>().notNull().default([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100]),
  // Check names per stat - displayed in Mission Log when that stat is used
  checkNameStrength: text("check_name_strength").notNull().default('Default'),
  checkNameIntelligence: text("check_name_intelligence").notNull().default('Default'),
  checkNameAwareness: text("check_name_awareness").notNull().default('Default'),
  checkNameSpeed: text("check_name_speed").notNull().default('Default'),
  checkNameCharisma: text("check_name_charisma").notNull().default('Default'),
  checkNameAccuracy: text("check_name_accuracy").notNull().default('Default'),
  checkNameXFactor: text("check_name_x_factor").notNull().default('Default'),
  checkNameConstitution: text("check_name_constitution").notNull().default('Default'),
  // HP penalty for failed checks
  checkFailHpPenalty: integer("check_fail_hp_penalty").notNull().default(5),
  // Configurable status display strings for dashboard
  activeStatusLabel: text("active_status_label").notNull().default('{count} Active Mission{s}'),
  failedStatusLabel: text("failed_status_label").notNull().default('{count} Mission{s} Failed'),
  failedStatusMessage: text("failed_status_message").notNull().default('{characterName} has disgraced you.'),
  // Metadata
  updatedAt: timestamp("updated_at").defaultNow(),
  updatedBy: integer("updated_by").references(() => authUsers.id),
});

export const insertMissionConfigSchema = createInsertSchema(missionConfig).omit({
  id: true,
  updatedAt: true,
  updatedBy: true,
}).extend({
  baseChance: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
  statMultiplier: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
  checkFailHpPenalty: z.coerce.number().int().min(1).optional(),
  levelCheckThresholds: z.array(z.number().int().min(1).max(1000)).length(20).optional(),
});

export const updateMissionConfigSchema = insertMissionConfigSchema.partial();

export type MissionConfig = typeof missionConfig.$inferSelect;
export type InsertMissionConfig = z.infer<typeof insertMissionConfigSchema>;
export type UpdateMissionConfig = z.infer<typeof updateMissionConfigSchema>;

// Active Missions - tracks characters currently on missions
export const activeMissions = pgTable("active_missions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => authUsers.id),
  characterId: integer("character_id").notNull().references(() => characters.id),
  missionMode: missionModeEnum("mission_mode").notNull().default('turns'),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  lastCheckAt: timestamp("last_check_at").defaultNow().notNull(),
  checkCount: integer("check_count").notNull().default(0),
  successCount: integer("success_count").notNull().default(0),
  accumulatedRewards: jsonb("accumulated_rewards").$type<{
    gold: number;
    element: number;
    xp: number;
    items: Array<{ type: string; name: string; itemId?: number }>;
  }>().notNull().default({ gold: 0, element: 0, xp: 0, items: [] }),
  status: text("status").$type<'active' | 'completed' | 'failed'>().notNull().default('active'),
  // Track character HP during mission
  currentHp: integer("current_hp").notNull().default(0),
  maxHp: integer("max_hp").notNull().default(0),
  // Mission level progression (1-20)
  missionLevel: integer("mission_level").notNull().default(1),
  // Successful checks since last level up
  successesSinceLevelUp: integer("successes_since_level_up").notNull().default(0),
}, (table) => ({
  userIdIdx: index('active_missions_user_id_idx').on(table.userId),
  userStatusIdx: index('active_missions_user_status_idx').on(table.userId, table.status),
}));

// Mission Events - log of all mission checks and results
export const missionEvents = pgTable("mission_events", {
  id: serial("id").primaryKey(),
  missionId: integer("mission_id").notNull().references(() => activeMissions.id),
  eventType: text("event_type").$type<'check' | 'success' | 'failure' | 'reward' | 'death' | 'level_up'>().notNull(),
  message: text("message").notNull(),
  details: jsonb("details").$type<Record<string, unknown>>().default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  missionIdIdx: index('mission_events_mission_id_idx').on(table.missionId),
}));

// Mission Level Loot Tables - configurable loot tables per mission level (1-20)
export const missionLevelLootTables = pgTable("mission_level_loot_tables", {
  id: serial("id").primaryKey(),
  level: integer("level").notNull().unique(), // 1-20
  lootTableId: integer("loot_table_id").references(() => lootTables.id),
}, (table) => ({
  levelIdx: index('mission_level_loot_tables_level_idx').on(table.level),
}));

export const insertMissionLevelLootTableSchema = createInsertSchema(missionLevelLootTables).omit({
  id: true,
});

export type MissionLevelLootTable = typeof missionLevelLootTables.$inferSelect;
export type InsertMissionLevelLootTable = z.infer<typeof insertMissionLevelLootTableSchema>;

export const insertActiveMissionSchema = createInsertSchema(activeMissions).omit({
  id: true,
  startedAt: true,
  lastCheckAt: true,
  checkCount: true,
  successCount: true,
  accumulatedRewards: true,
  status: true,
});

export const insertMissionEventSchema = createInsertSchema(missionEvents).omit({
  id: true,
  createdAt: true,
});

export type ActiveMission = typeof activeMissions.$inferSelect;
export type InsertActiveMission = z.infer<typeof insertActiveMissionSchema>;
export type MissionEvent = typeof missionEvents.$inferSelect;
export type InsertMissionEvent = z.infer<typeof insertMissionEventSchema>;

// Scoring Points Per Enum - determines how points are awarded
export const scoringPointsPerEnum = pgEnum('scoring_points_per', ['per_amount', 'per_completion', 'per_round', 'per_scenario']);

// Scoring Action Type Enum - all possible scoreable actions in battle
export const scoringActionTypeEnum = pgEnum('scoring_action_type', [
  'damage_dealt',
  'damage_received', 
  'kills',
  'deaths',
  'healing_done',
  'healing_received',
  'buffs_applied',
  'debuffs_applied',
  'hits_landed',
  'attacks_missed',
  'attacks_dodged',
  'survival',
  'rounds_participated',
  'gear_triggers'
]);

// Human-readable labels for scoring action types
export const SCORING_ACTION_LABELS: Record<string, string> = {
  damage_dealt: 'Damage Dealt',
  damage_received: 'Damage Received',
  kills: 'Kills',
  deaths: 'Deaths',
  healing_done: 'Healing Done',
  healing_received: 'Healing Received',
  buffs_applied: 'Buffs Applied',
  debuffs_applied: 'Debuffs Applied',
  hits_landed: 'Hits Landed',
  attacks_missed: 'Attacks Missed',
  attacks_dodged: 'Attacks Dodged',
  survival: 'Survival',
  rounds_participated: 'Rounds Participated',
  gear_triggers: 'Gear Triggers',
};

// Scoring Entries - defines ways Characters score points in Scenarios
export const scoringEntries = pgTable("scoring_entries", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: varchar("description", { length: 500 }),
  actionType: scoringActionTypeEnum("action_type").notNull().default('damage_dealt'),
  points: real("points").notNull().default(1),
  pointsPer: scoringPointsPerEnum("points_per").notNull().default('per_completion'),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertScoringEntrySchema = createInsertSchema(scoringEntries).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const scoringEntrySchema = z.object({
  id: z.number().optional(),
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(500).optional().nullable(),
  actionType: z.enum(['damage_dealt', 'damage_received', 'kills', 'deaths', 'healing_done', 'healing_received', 'buffs_applied', 'debuffs_applied', 'hits_landed', 'attacks_missed', 'attacks_dodged', 'survival', 'rounds_participated', 'gear_triggers']),
  points: z.coerce.number().multipleOf(0.1, "Points must be in increments of 0.1").refine(val => val !== 0, "Points cannot be zero"),
  pointsPer: z.enum(['per_amount', 'per_completion', 'per_round', 'per_scenario']),
});

export type ScoringEntry = typeof scoringEntries.$inferSelect;
export type InsertScoringEntry = z.infer<typeof insertScoringEntrySchema>;
export type ScoringEntryFormValues = z.infer<typeof scoringEntrySchema>;
export type ScoringActionType = typeof scoringActionTypeEnum.enumValues[number];

// Scenario Type Enum - defines the type of scenario
export const scenarioTypeEnum = pgEnum('scenario_type', ['pvp', 'pve', 'trait']);

// Scenarios - simulated Battles, events, and other simulations where Characters score points for Teams
export const scenarios = pgTable("scenarios", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: varchar("description", { length: 500 }),
  type: scenarioTypeEnum("type").notNull(),
  config: jsonb("config").notNull().default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertScenarioSchema = createInsertSchema(scenarios).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// PVP Config Schema
const pvpConfigSchema = z.object({
  selectionMode: z.enum(['random', 'all', 'specific']),
  battleType: z.enum(['team', 'freeForAll']).optional().default('team'),
  randomConfig: z.object({
    side1Count: z.number().optional(),
    side2Count: z.number().optional(),
    ffaCount: z.number().optional(),
  }).optional(),
  specificConfig: z.object({
    mode: z.enum(['faction', 'characters']),
    side1: z.object({
      factionIds: z.array(z.number()).optional(),
      characterIds: z.array(z.number()).optional(),
    }),
    side2: z.object({
      factionIds: z.array(z.number()).optional(),
      characterIds: z.array(z.number()).optional(),
    }),
    ffaCharacterIds: z.array(z.number()).optional(),
    ffaFactionIds: z.array(z.number()).optional(),
  }).optional(),
});

// PVE Config Schema
const pveConfigSchema = z.object({
  playerSelection: z.object({
    mode: z.enum(['random', 'all', 'specific']),
    specificConfig: z.object({
      type: z.enum(['faction', 'characters']),
      factionIds: z.array(z.number()).optional(),
      characterIds: z.array(z.number()).optional(),
    }).optional(),
  }),
  npcSelection: z.object({
    mode: z.enum(['random', 'specific']),
    randomCount: z.number().optional(),
    specificConfig: z.array(z.object({
      npcId: z.number(),
      count: z.number().min(1),
    })).optional(),
  }),
});

// Trait Config Schema (empty for future functionality)
const traitConfigSchema = z.object({});

// Combined Scenario Config Schema
export const scenarioConfigSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('pvp'), ...pvpConfigSchema.shape }),
  z.object({ type: z.literal('pve'), ...pveConfigSchema.shape }),
  z.object({ type: z.literal('trait'), ...traitConfigSchema.shape }),
]);

export const scenarioSchema = z.object({
  id: z.number().optional(),
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(500).optional().nullable(),
  type: z.enum(['pvp', 'pve', 'trait']),
  config: z.record(z.any()).default({}),
});

export type Scenario = typeof scenarios.$inferSelect;
export type InsertScenario = z.infer<typeof insertScenarioSchema>;
export type ScenarioFormValues = z.infer<typeof scenarioSchema>;
export type PvpConfig = z.infer<typeof pvpConfigSchema>;
export type PveConfig = z.infer<typeof pveConfigSchema>;

// Scenario Execution Type Enum - distinguishes test runs from event-triggered executions
export const scenarioExecutionTypeEnum = pgEnum('scenario_execution_type', ['test', 'event']);

// Scenario Executions - tracks individual instances of scenario runs with outcomes
export const scenarioExecutions = pgTable("scenario_executions", {
  id: serial("id").primaryKey(),
  scenarioId: integer("scenario_id").references(() => scenarios.id).notNull(),
  eventId: integer("event_id").references(() => events.id), // null for test executions
  seasonId: integer("season_id").references(() => seasons.id), // null for test executions or unscored
  executionType: scenarioExecutionTypeEnum("execution_type").notNull(),
  isScored: boolean("is_scored").notNull().default(false), // whether this execution counts for scoring
  results: jsonb("results").notNull().default({}),
  executedAt: timestamp("executed_at").defaultNow().notNull(),
  executedById: integer("executed_by_id").references(() => authUsers.id), // who triggered it
  // Summary columns for fast list queries (avoid loading massive results JSONB)
  summaryWinner: varchar("summary_winner", { length: 50 }), // 'side1', 'side2', 'draw', or null
  summaryTotalRounds: integer("summary_total_rounds"),
  summaryMatchCount: integer("summary_match_count"),
  summarySide1Points: real("summary_side1_points"),
  summarySide2Points: real("summary_side2_points"),
}, (table) => ({
  seasonIdIdx: index('scenario_executions_season_id_idx').on(table.seasonId),
  executionTypeIdx: index('scenario_executions_execution_type_idx').on(table.executionType),
  scenarioIdIdx: index('scenario_executions_scenario_id_idx').on(table.scenarioId),
}));

export const scenarioExecutionsRelations = relations(scenarioExecutions, ({ one }) => ({
  scenario: one(scenarios, {
    fields: [scenarioExecutions.scenarioId],
    references: [scenarios.id],
  }),
  event: one(events, {
    fields: [scenarioExecutions.eventId],
    references: [events.id],
  }),
  executedBy: one(authUsers, {
    fields: [scenarioExecutions.executedById],
    references: [authUsers.id],
  }),
}));

export const insertScenarioExecutionSchema = createInsertSchema(scenarioExecutions).omit({
  id: true,
  executedAt: true,
});

export type ScenarioExecution = typeof scenarioExecutions.$inferSelect;
export type InsertScenarioExecution = z.infer<typeof insertScenarioExecutionSchema>;

// ============================================
// THE POOL - Fishing Game Schema
// ============================================

// Pool Rarity Enum
export const poolRarityEnum = pgEnum('pool_rarity', ['common', 'uncommon', 'rare', 'epic', 'legendary', 'radiant']);

// Pool Catch Type Enum
export const poolCatchTypeEnum = pgEnum('pool_catch_type', ['fish', 'gold', 'xp', 'gear', 'treasure']);

// Pool Quest Type Enum
export const poolQuestTypeEnum = pgEnum('pool_quest_type', ['catch_fish', 'upgrade_equipment', 'spend_gold', 'earn_xp', 'cast_times']);

// Pool Config - Game configuration settings
export const poolConfig = pgTable("pool_config", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value").notNull(),
  description: text("description"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPoolConfigSchema = createInsertSchema(poolConfig).omit({ id: true, updatedAt: true });
export type PoolConfig = typeof poolConfig.$inferSelect;
export type InsertPoolConfig = z.infer<typeof insertPoolConfigSchema>;

// Pool Rods - Fishing rod items
export const poolRods = pgTable("pool_rods", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  rarity: poolRarityEnum("rarity").notNull().default('common'),
  fishBonus: integer("fish_bonus").notNull().default(0),
  goldBonus: integer("gold_bonus").notNull().default(0),
  xpBonus: integer("xp_bonus").notNull().default(0),
  gearBonus: integer("gear_bonus").notNull().default(0),
  imageUrl: text("image_url"),
  isActive: boolean("is_active").notNull().default(true),
  price: integer("price").notNull().default(100),
});

export const insertPoolRodSchema = createInsertSchema(poolRods).omit({ id: true });
export type PoolRod = typeof poolRods.$inferSelect;
export type InsertPoolRod = z.infer<typeof insertPoolRodSchema>;

// Pool Baits - Bait items
export const poolBaits = pgTable("pool_baits", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  rarity: poolRarityEnum("rarity").notNull().default('common'),
  fishBonus: integer("fish_bonus").notNull().default(0),
  goldBonus: integer("gold_bonus").notNull().default(0),
  xpBonus: integer("xp_bonus").notNull().default(0),
  gearBonus: integer("gear_bonus").notNull().default(0),
  imageUrl: text("image_url"),
  isActive: boolean("is_active").notNull().default(true),
  price: integer("price").notNull().default(10),
});

export const insertPoolBaitSchema = createInsertSchema(poolBaits).omit({ id: true });
export type PoolBait = typeof poolBaits.$inferSelect;
export type InsertPoolBait = z.infer<typeof insertPoolBaitSchema>;

// Pool Gear - Equipment items for gear slots
export const poolGear = pgTable("pool_gear", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  rarity: poolRarityEnum("rarity").notNull().default('common'),
  fishBonus: integer("fish_bonus").notNull().default(0),
  goldBonus: integer("gold_bonus").notNull().default(0),
  xpBonus: integer("xp_bonus").notNull().default(0),
  gearBonus: integer("gear_bonus").notNull().default(0),
  imageUrl: text("image_url"),
  isActive: boolean("is_active").notNull().default(true),
});

export const insertPoolGearSchema = createInsertSchema(poolGear).omit({ id: true });
export type PoolGear = typeof poolGear.$inferSelect;
export type InsertPoolGear = z.infer<typeof insertPoolGearSchema>;

// Pool Fish - Fish species that can be caught
export const poolFish = pgTable("pool_fish", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  rarity: poolRarityEnum("rarity").notNull().default('common'),
  xpValue: integer("xp_value").notNull().default(5),
  goldValue: integer("gold_value").notNull().default(1),
  imageUrl: text("image_url"),
  isActive: boolean("is_active").notNull().default(true),
});

export const insertPoolFishSchema = createInsertSchema(poolFish).omit({ id: true });
export type PoolFish = typeof poolFish.$inferSelect;
export type InsertPoolFish = z.infer<typeof insertPoolFishSchema>;

// Pool Player Rods - Player's rod inventory
export const poolPlayerRods = pgTable("pool_player_rods", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").references(() => authUsers.id).notNull(),
  rodId: integer("rod_id").references(() => poolRods.id).notNull(),
  isEquipped: boolean("is_equipped").notNull().default(false),
  upgradeLevel: integer("upgrade_level").notNull().default(0),
  acquiredAt: timestamp("acquired_at").defaultNow(),
});

export const insertPoolPlayerRodSchema = createInsertSchema(poolPlayerRods).omit({ id: true, acquiredAt: true });
export type PoolPlayerRod = typeof poolPlayerRods.$inferSelect;
export type InsertPoolPlayerRod = z.infer<typeof insertPoolPlayerRodSchema>;

// Pool Player Baits - Player's bait inventory
export const poolPlayerBaits = pgTable("pool_player_baits", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").references(() => authUsers.id).notNull(),
  baitId: integer("bait_id").references(() => poolBaits.id).notNull(),
  isEquipped: boolean("is_equipped").notNull().default(false),
  upgradeLevel: integer("upgrade_level").notNull().default(0),
  quantity: integer("quantity").notNull().default(0),
  acquiredAt: timestamp("acquired_at").defaultNow(),
});

export const insertPoolPlayerBaitSchema = createInsertSchema(poolPlayerBaits).omit({ id: true, acquiredAt: true });
export type PoolPlayerBait = typeof poolPlayerBaits.$inferSelect;
export type InsertPoolPlayerBait = z.infer<typeof insertPoolPlayerBaitSchema>;

// Pool Player Gear - Player's gear inventory (3 equip slots)
export const poolPlayerGear = pgTable("pool_player_gear", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").references(() => authUsers.id).notNull(),
  gearId: integer("gear_id").references(() => poolGear.id).notNull(),
  isEquipped: boolean("is_equipped").notNull().default(false),
  equipSlot: integer("equip_slot"), // 0, 1, or 2 for gear slots
  upgradeLevel: integer("upgrade_level").notNull().default(0),
  acquiredAt: timestamp("acquired_at").defaultNow(),
});

export const insertPoolPlayerGearSchema = createInsertSchema(poolPlayerGear).omit({ id: true, acquiredAt: true });
export type PoolPlayerGear = typeof poolPlayerGear.$inferSelect;
export type InsertPoolPlayerGear = z.infer<typeof insertPoolPlayerGearSchema>;

// Pool Catches - Catch history
export const poolCatches = pgTable("pool_catches", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").references(() => authUsers.id).notNull(),
  catchType: poolCatchTypeEnum("catch_type").notNull(),
  itemId: integer("item_id"), // References fish, gear, or treasure depending on type
  amount: integer("amount").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPoolCatchSchema = createInsertSchema(poolCatches).omit({ id: true, createdAt: true });
export type PoolCatch = typeof poolCatches.$inferSelect;
export type InsertPoolCatch = z.infer<typeof insertPoolCatchSchema>;

// Pool Quest Templates - Quest definitions
export const poolQuestTemplates = pgTable("pool_quest_templates", {
  id: serial("id").primaryKey(),
  questType: poolQuestTypeEnum("quest_type").notNull(),
  questDescription: text("quest_description").notNull(),
  targetAmount: integer("target_amount").notNull().default(10),
  rewardType: varchar("reward_type", { length: 50 }).notNull(), // gold, bait, xp
  rewardAmount: integer("reward_amount").notNull().default(50),
  isActive: boolean("is_active").notNull().default(true),
});

export const insertPoolQuestTemplateSchema = createInsertSchema(poolQuestTemplates).omit({ id: true });
export type PoolQuestTemplate = typeof poolQuestTemplates.$inferSelect;
export type InsertPoolQuestTemplate = z.infer<typeof insertPoolQuestTemplateSchema>;

// Pool Daily Quests - Player's active daily quests
export const poolDailyQuests = pgTable("pool_daily_quests", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").references(() => authUsers.id).notNull(),
  templateId: integer("template_id").references(() => poolQuestTemplates.id).notNull(),
  questDate: timestamp("quest_date").defaultNow().notNull(),
  currentProgress: integer("current_progress").notNull().default(0),
  isCompleted: boolean("is_completed").notNull().default(false),
  isClaimed: boolean("is_claimed").notNull().default(false),
});

export const insertPoolDailyQuestSchema = createInsertSchema(poolDailyQuests).omit({ id: true });
export type PoolDailyQuest = typeof poolDailyQuests.$inferSelect;
export type InsertPoolDailyQuest = z.infer<typeof insertPoolDailyQuestSchema>;

// Pool Catch Thumbnails - Images for catch types
export const poolCatchThumbnails = pgTable("pool_catch_thumbnails", {
  id: serial("id").primaryKey(),
  catchType: poolCatchTypeEnum("catch_type").notNull(),
  rarity: poolRarityEnum("rarity"),
  imageUrl: text("image_url").notNull(),
});

export const insertPoolCatchThumbnailSchema = createInsertSchema(poolCatchThumbnails).omit({ id: true });
export type PoolCatchThumbnail = typeof poolCatchThumbnails.$inferSelect;
export type InsertPoolCatchThumbnail = z.infer<typeof insertPoolCatchThumbnailSchema>;

// Pool Player Fish Collection - Track fish caught for achievements
export const poolPlayerFish = pgTable("pool_player_fish", {
  id: serial("id").primaryKey(),
  playerId: integer("player_id").references(() => authUsers.id).notNull(),
  fishId: integer("fish_id").references(() => poolFish.id).notNull(),
  timesCaught: integer("times_caught").notNull().default(1),
  firstCaughtAt: timestamp("first_caught_at").defaultNow(),
});

export const insertPoolPlayerFishSchema = createInsertSchema(poolPlayerFish).omit({ id: true, firstCaughtAt: true });
export type PoolPlayerFish = typeof poolPlayerFish.$inferSelect;
export type InsertPoolPlayerFish = z.infer<typeof insertPoolPlayerFishSchema>;

// =============================================================================
// SEASONS SYSTEM
// =============================================================================

// Season Status Enum - designates the type/importance of the season
export const seasonStatusEnum = pgEnum('season_status', ['canon', 'alpha', 'beta']);

// Seasons - time periods during which Characters score points in Scenarios
export const seasons = pgTable("seasons", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  isActive: boolean("is_active").notNull().default(false),
  startDateTime: timestamp("start_datetime"),
  endDateTime: timestamp("end_datetime"),
  status: seasonStatusEnum("status").notNull().default('beta'),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSeasonSchema = createInsertSchema(seasons).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type Season = typeof seasons.$inferSelect;
export type InsertSeason = z.infer<typeof insertSeasonSchema>;

// Season Player Scores - tracks total score for each player per season
export const seasonPlayerScores = pgTable("season_player_scores", {
  id: serial("id").primaryKey(),
  seasonId: integer("season_id").references(() => seasons.id, { onDelete: 'cascade' }).notNull(),
  playerId: integer("player_id").references(() => authUsers.id, { onDelete: 'cascade' }).notNull(),
  totalPoints: integer("total_points").notNull().default(0),
  lastUpdatedAt: timestamp("last_updated_at").defaultNow().notNull(),
}, (table) => ({
  uniqueSeasonPlayer: unique().on(table.seasonId, table.playerId),
}));

export const insertSeasonPlayerScoreSchema = createInsertSchema(seasonPlayerScores).omit({
  id: true,
  lastUpdatedAt: true,
});

export type SeasonPlayerScore = typeof seasonPlayerScores.$inferSelect;
export type InsertSeasonPlayerScore = z.infer<typeof insertSeasonPlayerScoreSchema>;

// Season Character Scores - tracks total score for each character per season
export const seasonCharacterScores = pgTable("season_character_scores", {
  id: serial("id").primaryKey(),
  seasonId: integer("season_id").references(() => seasons.id, { onDelete: 'cascade' }).notNull(),
  characterId: integer("character_id").references(() => characters.id, { onDelete: 'cascade' }).notNull(),
  totalPoints: integer("total_points").notNull().default(0),
  lastUpdatedAt: timestamp("last_updated_at").defaultNow().notNull(),
}, (table) => ({
  uniqueSeasonCharacter: unique().on(table.seasonId, table.characterId),
}));

export const insertSeasonCharacterScoreSchema = createInsertSchema(seasonCharacterScores).omit({
  id: true,
  lastUpdatedAt: true,
});

export type SeasonCharacterScore = typeof seasonCharacterScores.$inferSelect;
export type InsertSeasonCharacterScore = z.infer<typeof insertSeasonCharacterScoreSchema>;

// Season Faction Scores - tracks total score for each faction per season
export const seasonFactionScores = pgTable("season_faction_scores", {
  id: serial("id").primaryKey(),
  seasonId: integer("season_id").references(() => seasons.id, { onDelete: 'cascade' }).notNull(),
  factionId: integer("faction_id").references(() => factions.id, { onDelete: 'cascade' }).notNull(),
  totalPoints: integer("total_points").notNull().default(0),
  lastUpdatedAt: timestamp("last_updated_at").defaultNow().notNull(),
}, (table) => ({
  uniqueSeasonFaction: unique().on(table.seasonId, table.factionId),
}));

export const insertSeasonFactionScoreSchema = createInsertSchema(seasonFactionScores).omit({
  id: true,
  lastUpdatedAt: true,
});

export type SeasonFactionScore = typeof seasonFactionScores.$inferSelect;
export type InsertSeasonFactionScore = z.infer<typeof insertSeasonFactionScoreSchema>;

// Season Score Events - atomic log of every score change for audit and recomputation
export const seasonScoreEvents = pgTable("season_score_events", {
  id: serial("id").primaryKey(),
  seasonId: integer("season_id").references(() => seasons.id, { onDelete: 'cascade' }).notNull(),
  scenarioExecutionId: integer("scenario_execution_id").references(() => scenarioExecutions.id, { onDelete: 'cascade' }).notNull(),
  characterId: integer("character_id").references(() => characters.id, { onDelete: 'cascade' }).notNull(),
  playerId: integer("player_id").references(() => authUsers.id, { onDelete: 'cascade' }),
  factionId: integer("faction_id").references(() => factions.id, { onDelete: 'cascade' }),
  points: integer("points").notNull(),
  metadata: jsonb("metadata").$type<Record<string, any>>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ([
  index("season_score_events_character_id_idx").on(table.characterId),
  index("season_score_events_season_id_idx").on(table.seasonId),
  index("season_score_events_season_character_idx").on(table.seasonId, table.characterId),
  index("season_score_events_created_at_idx").on(table.createdAt),
]));

export const insertSeasonScoreEventSchema = createInsertSchema(seasonScoreEvents).omit({
  id: true,
  createdAt: true,
});

export type SeasonScoreEvent = typeof seasonScoreEvents.$inferSelect;
export type InsertSeasonScoreEvent = z.infer<typeof insertSeasonScoreEventSchema>;

// =============================================================================
// TAVERN GAMES CONFIGURATION
// =============================================================================

// Embers Card Configuration - individual card settings
export interface EmbersCardConfig {
  name: string;
  value: number;
  suit: string;
  rulesDescription: string;
}

// Embers Game Configuration
export const embersConfig = pgTable("embers_config", {
  id: serial("id").primaryKey(),
  tableImageId: integer("table_image_id").references(() => images.id),
  cards: jsonb("cards").$type<EmbersCardConfig[]>().default([]),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertEmbersConfigSchema = createInsertSchema(embersConfig).omit({
  id: true,
  updatedAt: true,
});

export type EmbersConfig = typeof embersConfig.$inferSelect;
export type InsertEmbersConfig = z.infer<typeof insertEmbersConfigSchema>;

// Chase Rune Configuration - individual rune settings
export interface ChaseRuneConfig {
  name: string;
  symbol: string;
  category: 'pursuit' | 'evasion' | 'elemental' | 'agent';
  description: string;
  rulesDescription: string;
}

// Chase Game Configuration
export const chaseConfig = pgTable("chase_config", {
  id: serial("id").primaryKey(),
  tableImageId: integer("table_image_id").references(() => images.id),
  runes: jsonb("runes").$type<ChaseRuneConfig[]>().default([]),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertChaseConfigSchema = createInsertSchema(chaseConfig).omit({
  id: true,
  updatedAt: true,
});

export type ChaseConfig = typeof chaseConfig.$inferSelect;
export type InsertChaseConfig = z.infer<typeof insertChaseConfigSchema>;

// =============================================================================
// ACHIEVEMENTS SYSTEM
// =============================================================================

// Achievement Categories - groups achievements by theme/activity type
export const achievementCategories = pgTable("achievement_categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  iconName: varchar("icon_name", { length: 50 }), // Lucide icon name
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAchievementCategorySchema = createInsertSchema(achievementCategories).omit({
  id: true,
  createdAt: true,
});

export const updateAchievementCategorySchema = insertAchievementCategorySchema.partial();

export type AchievementCategory = typeof achievementCategories.$inferSelect;
export type InsertAchievementCategory = z.infer<typeof insertAchievementCategorySchema>;
export type UpdateAchievementCategory = z.infer<typeof updateAchievementCategorySchema>;

// Achievements - parent achievement definitions (container for levels)
export const achievements = pgTable("achievements", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  categoryId: integer("category_id").references(() => achievementCategories.id, { onDelete: 'set null' }),
  thumbnailId: integer("thumbnail_id").references(() => images.id),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAchievementSchema = createInsertSchema(achievements).omit({
  id: true,
  createdAt: true,
});

export const updateAchievementSchema = insertAchievementSchema.partial();

export type Achievement = typeof achievements.$inferSelect;
export type InsertAchievement = z.infer<typeof insertAchievementSchema>;
export type UpdateAchievement = z.infer<typeof updateAchievementSchema>;

// Achievement Levels - individual level definitions within an achievement (1-10)
export const achievementLevels = pgTable("achievement_levels", {
  id: serial("id").primaryKey(),
  achievementId: integer("achievement_id").references(() => achievements.id, { onDelete: 'cascade' }).notNull(),
  levelNumber: integer("level_number").notNull(), // 1-10
  // Level-specific criteria
  statType: varchar("stat_type", { length: 50 }),
  targetValue: integer("target_value"),
  // Level-specific rewards
  lootTableId: integer("loot_table_id").references(() => lootTables.id, { onDelete: 'set null' }),
  rewardId: integer("reward_id").references(() => rewards.id, { onDelete: 'set null' }),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  uniqueAchievementLevel: unique("unique_achievement_level").on(table.achievementId, table.levelNumber),
}));

export const insertAchievementLevelSchema = createInsertSchema(achievementLevels).omit({
  id: true,
  createdAt: true,
});

export const updateAchievementLevelSchema = insertAchievementLevelSchema.partial();

export type AchievementLevel = typeof achievementLevels.$inferSelect;
export type InsertAchievementLevel = z.infer<typeof insertAchievementLevelSchema>;
export type UpdateAchievementLevel = z.infer<typeof updateAchievementLevelSchema>;

// User Achievements - tracks which achievement levels users have earned
export const userAchievements = pgTable("user_achievements", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => authUsers.id, { onDelete: 'cascade' }).notNull(),
  achievementId: integer("achievement_id").references(() => achievements.id, { onDelete: 'cascade' }).notNull(),
  earnedAt: timestamp("earned_at").defaultNow().notNull(),
  rewardsClaimed: boolean("rewards_claimed").default(false),
  achievementLevelId: integer("achievement_level_id").references(() => achievementLevels.id, { onDelete: 'cascade' }),
}, (table) => ({
  uniqueUserAchievementLevel: unique("unique_user_achievement_level").on(table.userId, table.achievementLevelId),
}));

export const insertUserAchievementSchema = createInsertSchema(userAchievements).omit({
  id: true,
  earnedAt: true,
});

export type UserAchievement = typeof userAchievements.$inferSelect;
export type InsertUserAchievement = z.infer<typeof insertUserAchievementSchema>;

// Player Stats - tracks cumulative statistics for achievement progress
export const playerStats = pgTable("player_stats", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => authUsers.id, { onDelete: 'cascade' }).notNull().unique(),
  // Combat stats
  battlesWon: integer("battles_won").default(0).notNull(),
  battlesLost: integer("battles_lost").default(0).notNull(),
  totalDamageDealt: integer("total_damage_dealt").default(0).notNull(),
  enemiesDefeated: integer("enemies_defeated").default(0).notNull(),
  // Collection stats
  gearCollected: integer("gear_collected").default(0).notNull(),
  treasuresFound: integer("treasures_found").default(0).notNull(),
  craftingMaterialsGathered: integer("crafting_materials_gathered").default(0).notNull(),
  recipesUnlocked: integer("recipes_unlocked").default(0).notNull(),
  // Economy stats
  goldEarned: integer("gold_earned").default(0).notNull(),
  goldSpent: integer("gold_spent").default(0).notNull(),
  // Activity stats
  missionsCompleted: integer("missions_completed").default(0).notNull(),
  itemsCrafted: integer("items_crafted").default(0).notNull(),
  nodesExplored: integer("nodes_explored").default(0).notNull(),
  questsCompleted: integer("quests_completed").default(0).notNull(),
  // Tavern games stats
  embersGamesPlayed: integer("embers_games_played").default(0).notNull(),
  embersGamesWon: integer("embers_games_won").default(0).notNull(),
  chaseGamesPlayed: integer("chase_games_played").default(0).notNull(),
  chaseGamesWon: integer("chase_games_won").default(0).notNull(),
  // Stronghold stats
  buildingsBuilt: integer("buildings_built").default(0).notNull(),
  buildingsUpgraded: integer("buildings_upgraded").default(0).notNull(),
  // Character stats
  charactersCreated: integer("characters_created").default(0).notNull(),
  levelsGained: integer("levels_gained").default(0).notNull(),
  // Login stats
  daysLoggedIn: integer("days_logged_in").default(0).notNull(),
  loginStreak: integer("login_streak").default(0).notNull(),
  lastLoginDate: timestamp("last_login_date"),
  // Tower stats
  towerRuns: integer("tower_runs").default(0).notNull(),
  towerWins: integer("tower_wins").default(0).notNull(),
  towerDeaths: integer("tower_deaths").default(0).notNull(),
  dailyClaims: integer("daily_claims").default(0).notNull(),
  // Duels stats
  duelsPlayed: integer("duels_played").default(0).notNull(),
  duelsWon: integer("duels_won").default(0).notNull(),
  duelsLost: integer("duels_lost").default(0).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertPlayerStatsSchema = createInsertSchema(playerStats).omit({
  id: true,
  updatedAt: true,
});

export type PlayerStats = typeof playerStats.$inferSelect;
export type InsertPlayerStats = z.infer<typeof insertPlayerStatsSchema>;

// Define all trackable stat types for achievements
export const STAT_TYPES = [
  'battles_won',
  'battles_lost',
  'total_damage_dealt',
  'enemies_defeated',
  'gear_collected',
  'treasures_found',
  'crafting_materials_gathered',
  'recipes_unlocked',
  'gold_earned',
  'gold_spent',
  'missions_completed',
  'items_crafted',
  'nodes_explored',
  'quests_completed',
  'embers_games_played',
  'embers_games_won',
  'chase_games_played',
  'chase_games_won',
  'buildings_built',
  'buildings_upgraded',
  'characters_created',
  'levels_gained',
  'days_logged_in',
  'login_streak',
  'tower_runs',
  'tower_wins',
  'tower_deaths',
  'daily_claims',
  'duels_played',
  'duels_won',
  'duels_lost',
] as const;

export type StatType = typeof STAT_TYPES[number];

// =============================================================================
// THE TOWER - ROGUELIKE GAME MODE
// =============================================================================

// Tower Run Status Enum
export const towerRunStatusEnum = pgEnum('tower_run_status', ['active', 'death', 'exit', 'victory']);

// Tower Settings - Global configuration for The Tower
export const towerSettings = pgTable("tower_settings", {
  id: serial("id").primaryKey(),
  defaultAf: integer("default_af").notNull().default(10),
  defaultDf: integer("default_df").notNull().default(5),
  towerImageId: integer("tower_image_id").references(() => images.id),
  trapImageId: integer("trap_image_id").references(() => images.id),
  boostImageId: integer("boost_image_id").references(() => images.id),
  deathLootTableId: integer("death_loot_table_id").references(() => lootTables.id),
  exitLootTableId: integer("exit_loot_table_id").references(() => lootTables.id),
  victoryLootTableId: integer("victory_loot_table_id").references(() => lootTables.id),
  baseHitThreshold: integer("base_hit_threshold").notNull().default(80),
  maxBattleTurns: integer("max_battle_turns").notNull().default(20),
  damageMultiplier: integer("damage_multiplier").notNull().default(100),
  // Weapon rarity AF bonuses
  weaponAfCommon: integer("weapon_af_common").notNull().default(3),
  weaponAfUncommon: integer("weapon_af_uncommon").notNull().default(7),
  weaponAfRare: integer("weapon_af_rare").notNull().default(15),
  weaponAfEpic: integer("weapon_af_epic").notNull().default(25),
  weaponAfLegendary: integer("weapon_af_legendary").notNull().default(50),
  weaponAfRadiant: integer("weapon_af_radiant").notNull().default(100),
  // Armor rarity DF bonuses
  armorDfCommon: integer("armor_df_common").notNull().default(3),
  armorDfUncommon: integer("armor_df_uncommon").notNull().default(7),
  armorDfRare: integer("armor_df_rare").notNull().default(15),
  armorDfEpic: integer("armor_df_epic").notNull().default(25),
  armorDfLegendary: integer("armor_df_legendary").notNull().default(50),
  armorDfRadiant: integer("armor_df_radiant").notNull().default(100),
  exploreWeightBoost: integer("explore_weight_boost").notNull().default(1),
  exploreWeightTreasure: integer("explore_weight_treasure").notNull().default(1),
  exploreWeightTrap: integer("explore_weight_trap").notNull().default(1),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertTowerSettingsSchema = createInsertSchema(towerSettings).omit({
  id: true,
  updatedAt: true,
});

export type TowerSettings = typeof towerSettings.$inferSelect;
export type InsertTowerSettings = z.infer<typeof insertTowerSettingsSchema>;

// Tower Levels - Configuration for each of 100 levels
export const towerLevels = pgTable("tower_levels", {
  id: serial("id").primaryKey(),
  levelNumber: integer("level_number").notNull().unique(),
  name: varchar("name", { length: 100 }),
  npcId: integer("npc_id").references(() => npcs.id),
  npcAf: integer("npc_af").notNull().default(10),
  npcDf: integer("npc_df").notNull().default(5),
  healMin: integer("heal_min").notNull().default(5),
  healMax: integer("heal_max").notNull().default(15),
  trapDamage: integer("trap_damage").notNull().default(10),
  boostMin: integer("boost_min").notNull().default(1),
  boostMax: integer("boost_max").notNull().default(5),
  treasure1Id: integer("treasure_1_id").references(() => treasure.id),
  treasure2Id: integer("treasure_2_id").references(() => treasure.id),
  treasure3Id: integer("treasure_3_id").references(() => treasure.id),
  gear1Id: integer("gear_1_id").references(() => inventory.id),
  gear2Id: integer("gear_2_id").references(() => inventory.id),
  gear3Id: integer("gear_3_id").references(() => inventory.id),
  rewardId: integer("reward_id").references(() => rewards.id),
}, (table) => ({
  levelNumberIdx: index('tower_levels_level_number_idx').on(table.levelNumber),
}));

export const insertTowerLevelSchema = createInsertSchema(towerLevels).omit({
  id: true,
});

export const towerLevelSchema = z.object({
  id: z.number().optional(),
  levelNumber: z.number().int().min(1).max(100),
  name: z.string().max(100).optional().nullable(),
  npcId: z.number().int().optional().nullable(),
  npcAf: z.number().int().default(10),
  npcDf: z.number().int().default(5),
  healMin: z.number().int().default(5),
  healMax: z.number().int().default(15),
  trapDamage: z.number().int().default(10),
  boostMin: z.number().int().default(1),
  boostMax: z.number().int().default(5),
  treasure1Id: z.number().int().optional().nullable(),
  treasure2Id: z.number().int().optional().nullable(),
  treasure3Id: z.number().int().optional().nullable(),
  gear1Id: z.number().int().optional().nullable(),
  gear2Id: z.number().int().optional().nullable(),
  gear3Id: z.number().int().optional().nullable(),
  rewardId: z.number().int().optional().nullable(),
});

export type TowerLevel = typeof towerLevels.$inferSelect;
export type InsertTowerLevel = z.infer<typeof insertTowerLevelSchema>;
export type TowerLevelFormValues = z.infer<typeof towerLevelSchema>;

// Tower Runs - Tracks active and completed runs
export const towerRuns = pgTable("tower_runs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => authUsers.id, { onDelete: 'cascade' }).notNull(),
  characterId: integer("character_id").references(() => characters.id, { onDelete: 'cascade' }).notNull(),
  currentLevel: integer("current_level").notNull().default(1),
  currentHp: integer("current_hp").notNull(),
  maxHp: integer("max_hp").notNull(),
  af: integer("af").notNull().default(10),
  df: integer("df").notNull().default(5),
  influence: integer("influence").notNull().default(0),
  treasuresFound: integer("treasures_found").notNull().default(0),
  moves: integer("moves").notNull().default(0),
  foundTreasureIds: jsonb("found_treasure_ids").default([]).notNull(),
  // Temporary gear storage for this run only (not persisted to player inventory)
  towerInventory: jsonb("tower_inventory").default([]).notNull(),
  // Equipped gear indices reference items in towerInventory array
  equippedWeaponIndex: integer("equipped_weapon_index"),
  equippedArmorIndex: integer("equipped_armor_index"),
  status: towerRunStatusEnum("status").notNull().default('active'),
  mathLog: jsonb("math_log").default([]).notNull(),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  endedAt: timestamp("ended_at"),
}, (table) => ({
  userIdIdx: index('tower_runs_user_id_idx').on(table.userId),
  statusIdx: index('tower_runs_status_idx').on(table.status),
}));

export const insertTowerRunSchema = createInsertSchema(towerRuns).omit({
  id: true,
  startedAt: true,
  endedAt: true,
});

// Type for gear stored in tower inventory
export const towerGearItemSchema = z.object({
  id: z.number().int(), // Local ID within the run
  type: z.enum(['weapon', 'armor', 'item']),
  gearPayload: z.any(), // Full gear data including affixes
  foundAtLevel: z.number().int(),
});

export type TowerGearItem = z.infer<typeof towerGearItemSchema>;

export const towerRunSchema = z.object({
  id: z.number().optional(),
  userId: z.number().int(),
  characterId: z.number().int(),
  currentLevel: z.number().int().min(1).max(100).default(1),
  currentHp: z.number().int(),
  maxHp: z.number().int(),
  af: z.number().int().default(10),
  df: z.number().int().default(5),
  influence: z.number().int().default(0),
  treasuresFound: z.number().int().default(0),
  moves: z.number().int().default(0),
  foundTreasureIds: z.array(z.number().int()).default([]),
  towerInventory: z.array(towerGearItemSchema).default([]),
  equippedWeaponIndex: z.number().int().optional().nullable(),
  equippedArmorIndex: z.number().int().optional().nullable(),
  status: z.enum(['active', 'death', 'exit', 'victory']).default('active'),
  mathLog: z.array(z.object({
    timestamp: z.number(),
    action: z.string(),
    details: z.string(),
  })).default([]),
});

export type TowerRun = typeof towerRuns.$inferSelect;
export type InsertTowerRun = z.infer<typeof insertTowerRunSchema>;
export type TowerRunFormValues = z.infer<typeof towerRunSchema>;

// =============================================================================
// GEAR PERCENTAGES CONFIG - Save gear generation percentages
// =============================================================================

export const gearPercentagesConfig = pgTable("gear_percentages_config", {
  id: serial("id").primaryKey(),
  section: varchar("section", { length: 50 }).notNull().unique(),
  oneAffixPercent: integer("one_affix_percent").notNull().default(10),
  twoAffixPercent: integer("two_affix_percent").notNull().default(20),
  threeAffixPercent: integer("three_affix_percent").notNull().default(30),
  fourAffixPercent: integer("four_affix_percent").notNull().default(35),
  legendPercent: integer("legend_percent").notNull().default(5),
  radiantPercent: real("radiant_percent").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertGearPercentagesConfigSchema = createInsertSchema(gearPercentagesConfig).omit({
  id: true,
  updatedAt: true,
});

export type GearPercentagesConfig = typeof gearPercentagesConfig.$inferSelect;
export type InsertGearPercentagesConfig = z.infer<typeof insertGearPercentagesConfigSchema>;

// =============================================================================
// CHAT MESSAGES - Live chat for players
// =============================================================================

export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => authUsers.id).notNull(),
  username: varchar("username", { length: 100 }).notNull(),
  message: text("message").notNull(),
  replyToId: integer("reply_to_id"),
  replyToUsername: varchar("reply_to_username", { length: 100 }),
  replyToMessage: varchar("reply_to_message", { length: 200 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});

export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;

// =============================================================================
// SHARE CONFIGS - Configurable share templates for social media
// =============================================================================

export const shareConfigs = pgTable("share_configs", {
  id: serial("id").primaryKey(),
  feature: varchar("feature", { length: 50 }).notNull().unique(),
  textTemplate: text("text_template").notNull(),
  imageUrl: text("image_url"),
  linkUrl: text("link_url"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertShareConfigSchema = createInsertSchema(shareConfigs).omit({
  id: true,
  updatedAt: true,
});

export type ShareConfig = typeof shareConfigs.$inferSelect;
export type InsertShareConfig = z.infer<typeof insertShareConfigSchema>;

// =============================================================================
// AI CHAT CONFIG - Configurable AI chat system prompt template
// =============================================================================

export const voiceProviderEnum = pgEnum('voice_provider', ['openai', 'grok']);

export const aiChatConfig = pgTable("ai_chat_config", {
  id: serial("id").primaryKey(),
  systemPromptTemplate: text("system_prompt_template").notNull(),
  model: varchar("model", { length: 50 }).notNull().default("gpt-4o"),
  maxTokens: integer("max_tokens").notNull().default(1000),
  temperature: real("temperature").notNull().default(0.8),
  includeBattleHistory: boolean("include_battle_history").notNull().default(true),
  includeEquippedGear: boolean("include_equipped_gear").notNull().default(true),
  includeInventory: boolean("include_inventory").notNull().default(false),
  maxHistoryMessages: integer("max_history_messages").notNull().default(10),
  useConversationsApi: boolean("use_conversations_api").notNull().default(false),
  voiceProvider: voiceProviderEnum("voice_provider").notNull().default('openai'),
  openaiVoice: varchar("openai_voice", { length: 20 }).notNull().default('alloy'),
  grokVoice: varchar("grok_voice", { length: 20 }).notNull().default('sage'),
  grokEnableWebSearch: boolean("grok_enable_web_search").notNull().default(false),
  grokEnableXSearch: boolean("grok_enable_x_search").notNull().default(false),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAiChatConfigSchema = createInsertSchema(aiChatConfig).omit({
  id: true,
  updatedAt: true,
});

export type AiChatConfig = typeof aiChatConfig.$inferSelect;
export type InsertAiChatConfig = z.infer<typeof insertAiChatConfigSchema>;

// Character AI Chat Messages - conversation history with characters
export const characterChatMessages = pgTable("character_chat_messages", {
  id: serial("id").primaryKey(),
  characterId: integer("character_id").references(() => characters.id, { onDelete: 'cascade' }).notNull(),
  userId: integer("user_id").references(() => authUsers.id).notNull(),
  role: varchar("role", { length: 20 }).notNull(), // 'user' or 'assistant'
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCharacterChatMessageSchema = createInsertSchema(characterChatMessages).omit({
  id: true,
  createdAt: true,
});

export type CharacterChatMessage = typeof characterChatMessages.$inferSelect;
export type InsertCharacterChatMessage = z.infer<typeof insertCharacterChatMessageSchema>;

// =============================================================================
// CHARACTER CONVERSATIONS - OpenAI Conversations API tracking
// =============================================================================

export const conversationStatusEnum = pgEnum('conversation_status', ['active', 'archived']);

export const characterConversations = pgTable("character_conversations", {
  id: serial("id").primaryKey(),
  characterId: integer("character_id").references(() => characters.id, { onDelete: 'cascade' }).notNull(),
  userId: integer("user_id").references(() => authUsers.id, { onDelete: 'cascade' }).notNull(),
  openaiConversationId: varchar("openai_conversation_id", { length: 255 }).notNull(),
  title: varchar("title", { length: 255 }),
  status: conversationStatusEnum("status").notNull().default('active'),
  messageCount: integer("message_count").notNull().default(0),
  lastMessageAt: timestamp("last_message_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("character_conversations_character_id_idx").on(table.characterId),
  index("character_conversations_user_id_idx").on(table.userId),
  index("character_conversations_openai_id_idx").on(table.openaiConversationId),
]);

export const insertCharacterConversationSchema = createInsertSchema(characterConversations).omit({
  id: true,
  messageCount: true,
  lastMessageAt: true,
  createdAt: true,
});

export type CharacterConversation = typeof characterConversations.$inferSelect;
export type InsertCharacterConversation = z.infer<typeof insertCharacterConversationSchema>;

// =============================================================================
// CHARACTER EVENTS SYSTEM - Random events that affect character points
// =============================================================================

// Check type enum - determines how the event evaluates success
export const characterEventCheckTypeEnum = pgEnum('character_event_check_type', ['stat', 'trait']);

// Character Events - definitions of possible events
export const characterEvents = pgTable("character_events", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  checkType: characterEventCheckTypeEnum("check_type").notNull().default('stat'),
  // For stat checks: the stat name (strength, intelligence, etc.)
  // For trait checks: the trait ID
  checkTarget: varchar("check_target", { length: 100 }).notNull(),
  // For stat checks: minimum value required for success
  // For trait checks: this is ignored (trait presence = success)
  checkThreshold: integer("check_threshold").default(10),
  // Roll range for stat checks (random number between min and max added to stat)
  rollMin: integer("roll_min").default(1),
  rollMax: integer("roll_max").default(20),
  // Points awarded on success
  successPoints: real("success_points").notNull().default(5),
  // Points deducted on failure (stored as positive, will be subtracted)
  failurePoints: real("failure_points").notNull().default(2),
  // Success/failure messages for logging
  successMessage: text("success_message").default('succeeded'),
  failureMessage: text("failure_message").default('failed'),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertCharacterEventSchema = createInsertSchema(characterEvents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const characterEventSchema = z.object({
  id: z.number().optional(),
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().optional().nullable(),
  checkType: z.enum(['stat', 'trait']),
  checkTarget: z.string().min(1, "Check target is required"),
  checkThreshold: z.coerce.number().int().min(1).max(100).optional().nullable(),
  rollMin: z.coerce.number().int().min(0).max(100).default(1),
  rollMax: z.coerce.number().int().min(0).max(100).default(20),
  successPoints: z.coerce.number(),
  failurePoints: z.coerce.number(),
  successMessage: z.string().optional().nullable(),
  failureMessage: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
});

export type CharacterEvent = typeof characterEvents.$inferSelect;
export type InsertCharacterEvent = z.infer<typeof insertCharacterEventSchema>;
export type CharacterEventFormValues = z.infer<typeof characterEventSchema>;

// Character Event Settings - global configuration for event timing
export const characterEventSettings = pgTable("character_event_settings", {
  id: serial("id").primaryKey(),
  // Frequency in minutes between event cycles
  frequencyMinutes: integer("frequency_minutes").notNull().default(60),
  // Whether the event system is enabled
  isEnabled: boolean("is_enabled").notNull().default(true),
  // Last time events were run
  lastRunAt: timestamp("last_run_at"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertCharacterEventSettingsSchema = createInsertSchema(characterEventSettings).omit({
  id: true,
  lastRunAt: true,
  updatedAt: true,
});

export type CharacterEventSettings = typeof characterEventSettings.$inferSelect;
export type InsertCharacterEventSettings = z.infer<typeof insertCharacterEventSettingsSchema>;

// Character Event Logs - records of each event execution
export const characterEventLogs = pgTable("character_event_logs", {
  id: serial("id").primaryKey(),
  characterId: integer("character_id").references(() => characters.id, { onDelete: 'cascade' }).notNull(),
  eventId: integer("event_id").references(() => characterEvents.id, { onDelete: 'set null' }),
  eventName: varchar("event_name", { length: 100 }).notNull(),
  success: boolean("success").notNull(),
  pointsChange: real("points_change").notNull(),
  message: text("message"),
  // Snapshot of the check details for history
  checkDetails: jsonb("check_details").$type<{
    checkType: string;
    checkTarget: string;
    checkThreshold?: number;
    actualValue?: number | boolean;
    rollMin?: number;
    rollMax?: number;
    rollResult?: number;
    totalValue?: number;
  }>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("character_event_logs_character_id_idx").on(table.characterId),
  index("character_event_logs_created_at_idx").on(table.createdAt),
]);

export const insertCharacterEventLogSchema = createInsertSchema(characterEventLogs).omit({
  id: true,
  createdAt: true,
});

export type CharacterEventLog = typeof characterEventLogs.$inferSelect;
export type InsertCharacterEventLog = z.infer<typeof insertCharacterEventLogSchema>;

// Character Log Entry - combined type for character scoring log (Moments + Battles)
export interface CharacterLogEntry {
  id: number;
  type: 'moment' | 'battle';
  date: string; // ISO date string
  eventName: string;
  won: boolean; // W/L indicator
  points: number;
  seasonId: number | null;
  seasonName: string | null;
  // For battles - breakdown data
  metadata?: Record<string, any>;
  // For moments - check details
  checkDetails?: {
    checkType: string;
    checkTarget: string;
    checkThreshold?: number;
    actualValue?: number | boolean;
    rollMin?: number;
    rollMax?: number;
    rollResult?: number;
    totalValue?: number;
  };
}

// Gear Acquisition Source Enum - tracks where gear came from
export const gearAcquisitionSourceEnum = pgEnum('gear_acquisition_source', [
  'loot_drop',
  'crafting',
  'reward',
  'battle',
  'quest',
  'purchase',
  'gift',
  'mission',
  'pool',
  'daily_reward',
  'other'
]);

// Player Gear History - permanent audit trail of all gear acquired by players
export const playerGearHistory = pgTable("player_gear_history", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => authUsers.id, { onDelete: 'cascade' }).notNull(),
  gearType: text("gear_type").notNull(), // 'weapon', 'armor', 'item'
  gearName: text("gear_name").notNull(),
  gearRarity: text("gear_rarity"), // common, uncommon, rare, epic, legendary
  source: gearAcquisitionSourceEnum("source").notNull().default('other'),
  sourceDetails: jsonb("source_details").$type<{
    sourceId?: number;
    sourceName?: string;
    additionalInfo?: string;
  }>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("player_gear_history_user_id_idx").on(table.userId),
  index("player_gear_history_created_at_idx").on(table.createdAt),
  index("player_gear_history_source_idx").on(table.source),
]);

export const insertPlayerGearHistorySchema = createInsertSchema(playerGearHistory).omit({
  id: true,
  createdAt: true,
});

export type PlayerGearHistory = typeof playerGearHistory.$inferSelect;
export type InsertPlayerGearHistory = z.infer<typeof insertPlayerGearHistorySchema>;

// =============================================================================
// CHAT NPCs - NPCs with custom system prompts for chat (not battle NPCs)
// =============================================================================

export const chatNpcs = pgTable("chat_npcs", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  portrait: text("portrait"),
  description: text("description"),
  systemPrompt: text("system_prompt").notNull(),
  model: varchar("model", { length: 50 }).notNull().default("gpt-4o"),
  maxTokens: integer("max_tokens").notNull().default(1000),
  temperature: real("temperature").notNull().default(0.8),
  voice: varchar("voice", { length: 20 }).default('nova'),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertChatNpcSchema = createInsertSchema(chatNpcs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type ChatNpc = typeof chatNpcs.$inferSelect;
export type InsertChatNpc = z.infer<typeof insertChatNpcSchema>;

// Chat NPC Conversations - tracks chat sessions with NPCs
export const chatNpcConversations = pgTable("chat_npc_conversations", {
  id: serial("id").primaryKey(),
  npcId: integer("npc_id").references(() => chatNpcs.id, { onDelete: 'cascade' }).notNull(),
  userId: integer("user_id").references(() => authUsers.id, { onDelete: 'cascade' }).notNull(),
  openaiConversationId: varchar("openai_conversation_id", { length: 255 }).notNull(),
  title: varchar("title", { length: 255 }),
  status: conversationStatusEnum("status").notNull().default('active'),
  messageCount: integer("message_count").notNull().default(0),
  lastMessageAt: timestamp("last_message_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("chat_npc_conversations_npc_id_idx").on(table.npcId),
  index("chat_npc_conversations_user_id_idx").on(table.userId),
  index("chat_npc_conversations_openai_id_idx").on(table.openaiConversationId),
]);

export const insertChatNpcConversationSchema = createInsertSchema(chatNpcConversations).omit({
  id: true,
  messageCount: true,
  lastMessageAt: true,
  createdAt: true,
});

export type ChatNpcConversation = typeof chatNpcConversations.$inferSelect;
export type InsertChatNpcConversation = z.infer<typeof insertChatNpcConversationSchema>;

// Site Settings - global site configuration including login image
export const siteSettings = pgTable("site_settings", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertSiteSettingSchema = createInsertSchema(siteSettings).omit({
  id: true,
  updatedAt: true,
});

export type SiteSetting = typeof siteSettings.$inferSelect;
export type InsertSiteSetting = z.infer<typeof insertSiteSettingSchema>;

// =============================================================================
// DUELS - ASYNCHRONOUS PVP BATTLES
// =============================================================================

// Duel Status Enum
export const duelStatusEnum = pgEnum('duel_status', ['pending', 'completed', 'cancelled']);

// Duel Config - Admin configuration for duel rewards
export const duelConfig = pgTable("duel_config", {
  id: serial("id").primaryKey(),
  winnerInfluence: integer("winner_influence").notNull().default(0),
  loserInfluence: integer("loser_influence").notNull().default(0),
  winnerLootTableId: integer("winner_loot_table_id").references(() => lootTables.id, { onDelete: 'set null' }),
  loserLootTableId: integer("loser_loot_table_id").references(() => lootTables.id, { onDelete: 'set null' }),
  isEnabled: boolean("is_enabled").notNull().default(true),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertDuelConfigSchema = createInsertSchema(duelConfig).omit({
  id: true,
  updatedAt: true,
});

export type DuelConfig = typeof duelConfig.$inferSelect;
export type InsertDuelConfig = z.infer<typeof insertDuelConfigSchema>;

// Duel Queue - Players waiting to be matched
export const duelQueue = pgTable("duel_queue", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => authUsers.id, { onDelete: 'cascade' }).notNull().unique(),
  rosterSnapshot: jsonb("roster_snapshot").notNull(), // Array of character IDs and data at queue time
  queuedAt: timestamp("queued_at").defaultNow().notNull(),
}, (table) => ({
  queuedAtIdx: index('duel_queue_queued_at_idx').on(table.queuedAt),
}));

export const insertDuelQueueSchema = createInsertSchema(duelQueue).omit({
  id: true,
  queuedAt: true,
});

export type DuelQueue = typeof duelQueue.$inferSelect;
export type InsertDuelQueue = z.infer<typeof insertDuelQueueSchema>;

// Duels - Records of completed/pending duels between players
export const duels = pgTable("duels", {
  id: serial("id").primaryKey(),
  player1Id: integer("player1_id").references(() => authUsers.id, { onDelete: 'cascade' }).notNull(),
  player2Id: integer("player2_id").references(() => authUsers.id, { onDelete: 'cascade' }).notNull(),
  player1Username: varchar("player1_username", { length: 50 }).notNull(),
  player2Username: varchar("player2_username", { length: 50 }).notNull(),
  player1Roster: jsonb("player1_roster").notNull(), // Snapshot of player 1's active roster
  player2Roster: jsonb("player2_roster").notNull(), // Snapshot of player 2's active roster
  winnerId: integer("winner_id").references(() => authUsers.id, { onDelete: 'set null' }),
  loserId: integer("loser_id").references(() => authUsers.id, { onDelete: 'set null' }),
  scenarioResults: jsonb("scenario_results"), // Full battle results using same format as scenario executions
  status: duelStatusEnum("status").notNull().default('pending'),
  // Rewards tracking
  player1Rewards: jsonb("player1_rewards"), // { influence: number, lootItems: [] }
  player2Rewards: jsonb("player2_rewards"), // { influence: number, lootItems: [] }
  player1ViewedAt: timestamp("player1_viewed_at"), // When player 1 viewed results
  player2ViewedAt: timestamp("player2_viewed_at"), // When player 2 viewed results
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
}, (table) => ({
  player1Idx: index('duels_player1_idx').on(table.player1Id),
  player2Idx: index('duels_player2_idx').on(table.player2Id),
  statusIdx: index('duels_status_idx').on(table.status),
  createdAtIdx: index('duels_created_at_idx').on(table.createdAt),
}));

export const insertDuelSchema = createInsertSchema(duels).omit({
  id: true,
  createdAt: true,
  completedAt: true,
  player1ViewedAt: true,
  player2ViewedAt: true,
});

export type Duel = typeof duels.$inferSelect;
export type InsertDuel = z.infer<typeof insertDuelSchema>;

// =============================================================================
// THE SHOPPE - IN-GAME STORE
// =============================================================================

// Currency type for Shoppe prices
export const shoppeCurrencyEnum = pgEnum('shoppe_currency', ['gold', 'element']);

// Shoppe Settings - Admin configuration for the in-game store
export const shoppeSettings = pgTable("shoppe_settings", {
  id: serial("id").primaryKey(),
  // Shoppe header image
  shoppeImageId: integer("shoppe_image_id").references(() => images.id, { onDelete: 'set null' }),
  // Product slot 1
  product1Type: text("product1_type").$type<'reward' | 'loot_table'>().notNull().default('loot_table'),
  product1RewardId: integer("product1_reward_id").references(() => rewards.id, { onDelete: 'set null' }),
  product1LootTableId: integer("product1_loot_table_id").references(() => lootTables.id, { onDelete: 'set null' }),
  product1Price: integer("product1_price").notNull().default(10),
  product1Currency: shoppeCurrencyEnum("product1_currency").notNull().default('gold'),
  product1Label: text("product1_label").notNull().default('Mystery Item'),
  // Product slot 2
  product2Type: text("product2_type").$type<'reward' | 'loot_table'>().notNull().default('loot_table'),
  product2RewardId: integer("product2_reward_id").references(() => rewards.id, { onDelete: 'set null' }),
  product2LootTableId: integer("product2_loot_table_id").references(() => lootTables.id, { onDelete: 'set null' }),
  product2Price: integer("product2_price").notNull().default(10),
  product2Currency: shoppeCurrencyEnum("product2_currency").notNull().default('gold'),
  product2Label: text("product2_label").notNull().default('Mystery Item'),
  // Product slot 3
  product3Type: text("product3_type").$type<'reward' | 'loot_table'>().notNull().default('loot_table'),
  product3RewardId: integer("product3_reward_id").references(() => rewards.id, { onDelete: 'set null' }),
  product3LootTableId: integer("product3_loot_table_id").references(() => lootTables.id, { onDelete: 'set null' }),
  product3Price: integer("product3_price").notNull().default(10),
  product3Currency: shoppeCurrencyEnum("product3_currency").notNull().default('gold'),
  product3Label: text("product3_label").notNull().default('Mystery Item'),
  // Product slot 4
  product4Type: text("product4_type").$type<'reward' | 'loot_table'>().notNull().default('loot_table'),
  product4RewardId: integer("product4_reward_id").references(() => rewards.id, { onDelete: 'set null' }),
  product4LootTableId: integer("product4_loot_table_id").references(() => lootTables.id, { onDelete: 'set null' }),
  product4Price: integer("product4_price").notNull().default(10),
  product4Currency: shoppeCurrencyEnum("product4_currency").notNull().default('gold'),
  product4Label: text("product4_label").notNull().default('Mystery Item'),
  // Product slot 5
  product5Type: text("product5_type").$type<'reward' | 'loot_table'>().notNull().default('loot_table'),
  product5RewardId: integer("product5_reward_id").references(() => rewards.id, { onDelete: 'set null' }),
  product5LootTableId: integer("product5_loot_table_id").references(() => lootTables.id, { onDelete: 'set null' }),
  product5Price: integer("product5_price").notNull().default(10),
  product5Currency: shoppeCurrencyEnum("product5_currency").notNull().default('gold'),
  product5Label: text("product5_label").notNull().default('Mystery Item'),
  // Metadata
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertShoppeSettingsSchema = createInsertSchema(shoppeSettings).omit({
  id: true,
  updatedAt: true,
});

export const updateShoppeSettingsSchema = insertShoppeSettingsSchema.partial();

export type ShoppeSettings = typeof shoppeSettings.$inferSelect;
export type InsertShoppeSettings = z.infer<typeof insertShoppeSettingsSchema>;
export type UpdateShoppeSettings = z.infer<typeof updateShoppeSettingsSchema>;

// ============ Shoppe Products (Dynamic) ============

export const shoppeProducts = pgTable("shoppe_products", {
  id: serial("id").primaryKey(),
  label: text("label").notNull().default('New Product'),
  type: text("type").$type<'reward' | 'loot_table'>().notNull().default('loot_table'),
  rewardId: integer("reward_id").references(() => rewards.id, { onDelete: 'set null' }),
  lootTableId: integer("loot_table_id").references(() => lootTables.id, { onDelete: 'set null' }),
  price: integer("price").notNull().default(10),
  currency: shoppeCurrencyEnum("currency").notNull().default('gold'),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertShoppeProductSchema = createInsertSchema(shoppeProducts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateShoppeProductSchema = insertShoppeProductSchema.partial();

export type ShoppeProduct = typeof shoppeProducts.$inferSelect;
export type InsertShoppeProduct = z.infer<typeof insertShoppeProductSchema>;
export type UpdateShoppeProduct = z.infer<typeof updateShoppeProductSchema>;

// ============ Notifications System ============

export const notificationTypeEnum = pgEnum('notification_type', ['system', 'player']);

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  type: notificationTypeEnum("type").notNull().default('system'),
  headline: text("headline").notNull(),
  message: text("message"),
  active: boolean("active").notNull().default(true),
  criteria: text("criteria"), // For player notifications - criteria to determine recipients
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateNotificationSchema = insertNotificationSchema.partial();

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type UpdateNotification = z.infer<typeof updateNotificationSchema>;

// Player notifications - tracks which notifications each player has received/dismissed
export const playerNotifications = pgTable("player_notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => authUsers.id, { onDelete: 'cascade' }),
  notificationId: integer("notification_id").notNull().references(() => notifications.id, { onDelete: 'cascade' }),
  dismissed: boolean("dismissed").notNull().default(false),
  readAt: timestamp("read_at"),
  dismissedAt: timestamp("dismissed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertPlayerNotificationSchema = createInsertSchema(playerNotifications).omit({
  id: true,
  createdAt: true,
});

export type PlayerNotification = typeof playerNotifications.$inferSelect;
export type InsertPlayerNotification = z.infer<typeof insertPlayerNotificationSchema>;

// ============================================================
// STRONGHOLD V2 - Castle Builder & Siege Defense System
// ============================================================

// CMS: Resource Types - defines all gatherable/craftable resources
export const shResourceTypes = pgTable("sh_resource_types", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 50 }).notNull().unique(),
  tier: integer("tier").notNull().default(1),
  category: varchar("category", { length: 50 }).notNull().default("raw"),
  gatherTimeSeconds: integer("gather_time_seconds").notNull().default(300),
  baseYield: integer("base_yield").notNull().default(1),
  description: text("description"),
  iconImageId: integer("icon_image_id").references(() => images.id),
  requiredBuildingSlug: varchar("required_building_slug", { length: 50 }),
  requiredCastleTier: integer("required_castle_tier").notNull().default(1),
  refinedFromJson: jsonb("refined_from_json").default([]),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  craftingMaterialId: integer("crafting_material_id"),
});

export const insertShResourceTypeSchema = createInsertSchema(shResourceTypes).omit({ id: true });
export const updateShResourceTypeSchema = insertShResourceTypeSchema.partial();
export type ShResourceType = typeof shResourceTypes.$inferSelect;
export type InsertShResourceType = z.infer<typeof insertShResourceTypeSchema>;

// CMS: Building Types - defines all constructable structures
export const shBuildingTypes = pgTable("sh_building_types", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 50 }).notNull().unique(),
  category: varchar("category", { length: 50 }).notNull().default("gathering"),
  tier: integer("tier").notNull().default(1),
  maxLevel: integer("max_level").notNull().default(5),
  buildTimeSeconds: integer("build_time_seconds").notNull().default(600),
  description: text("description"),
  iconImageId: integer("icon_image_id").references(() => images.id),
  costsJson: jsonb("costs_json").notNull().default([]),
  upgradeCostsJson: jsonb("upgrade_costs_json").notNull().default([]),
  effectsJson: jsonb("effects_json").notNull().default({}),
  prerequisitesJson: jsonb("prerequisites_json").notNull().default([]),
  workerSlots: integer("worker_slots").notNull().default(1),
  requiredCastleTier: integer("required_castle_tier").notNull().default(1),
  gathersResourceSlug: varchar("gathers_resource_slug", { length: 50 }),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
});

export const insertShBuildingTypeSchema = createInsertSchema(shBuildingTypes).omit({ id: true });
export const updateShBuildingTypeSchema = insertShBuildingTypeSchema.partial();
export type ShBuildingType = typeof shBuildingTypes.$inferSelect;
export type InsertShBuildingType = z.infer<typeof insertShBuildingTypeSchema>;

// CMS: Castle Tiers - defines progression tiers
export const shCastleTiers = pgTable("sh_castle_tiers", {
  id: serial("id").primaryKey(),
  tier: integer("tier").notNull().unique(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  workerCap: integer("worker_cap").notNull().default(10),
  requirementsJson: jsonb("requirements_json").notNull().default({}),
  unlocksJson: jsonb("unlocks_json").notNull().default([]),
  iconImageId: integer("icon_image_id").references(() => images.id),
});

export const insertShCastleTierSchema = createInsertSchema(shCastleTiers).omit({ id: true });
export const updateShCastleTierSchema = insertShCastleTierSchema.partial();
export type ShCastleTier = typeof shCastleTiers.$inferSelect;
export type InsertShCastleTier = z.infer<typeof insertShCastleTierSchema>;

// CMS: Enemy Factions - defines siege enemy groups
export const shEnemyFactions = pgTable("sh_enemy_factions", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 50 }).notNull().unique(),
  theme: text("theme"),
  minSiegeLevel: integer("min_siege_level").notNull().default(1),
  maxSiegeLevel: integer("max_siege_level").notNull().default(10),
  unitsJson: jsonb("units_json").notNull().default([]),
  bossJson: jsonb("boss_json"),
  lootTableJson: jsonb("loot_table_json").notNull().default([]),
  iconImageId: integer("icon_image_id").references(() => images.id),
  active: boolean("active").notNull().default(true),
});

export const insertShEnemyFactionSchema = createInsertSchema(shEnemyFactions).omit({ id: true });
export const updateShEnemyFactionSchema = insertShEnemyFactionSchema.partial();
export type ShEnemyFaction = typeof shEnemyFactions.$inferSelect;
export type InsertShEnemyFaction = z.infer<typeof insertShEnemyFactionSchema>;

// CMS: Defense Types - defines passive, manned, and consumable defenses
export const shDefenseTypes = pgTable("sh_defense_types", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 50 }).notNull().unique(),
  category: varchar("category", { length: 50 }).notNull().default("passive"),
  tier: integer("tier").notNull().default(1),
  damage: integer("damage").notNull().default(0),
  hp: integer("hp").notNull().default(100),
  operatorsNeeded: integer("operators_needed").notNull().default(0),
  description: text("description"),
  effectsJson: jsonb("effects_json").notNull().default({}),
  costsJson: jsonb("costs_json").notNull().default([]),
  requiredCastleTier: integer("required_castle_tier").notNull().default(1),
  iconImageId: integer("icon_image_id").references(() => images.id),
  active: boolean("active").notNull().default(true),
});

export const insertShDefenseTypeSchema = createInsertSchema(shDefenseTypes).omit({ id: true });
export const updateShDefenseTypeSchema = insertShDefenseTypeSchema.partial();
export type ShDefenseType = typeof shDefenseTypes.$inferSelect;
export type InsertShDefenseType = z.infer<typeof insertShDefenseTypeSchema>;

// CMS: Stronghold Global Config
export const shConfig = pgTable("sh_config", {
  id: serial("id").primaryKey(),
  siegeWarningMinutes: integer("siege_warning_minutes").notNull().default(480),
  siegeIntervalHours: integer("siege_interval_hours").notNull().default(48),
  baseVillagerArrivalMinutes: integer("base_villager_arrival_minutes").notNull().default(480),
  maxIdleCollectHours: integer("max_idle_collect_hours").notNull().default(8),
  characterStatMultiplier: decimal("character_stat_multiplier", { precision: 5, scale: 2 }).notNull().default("0.05"),
  gatherSpeedBonusPerStr: decimal("gather_speed_bonus_per_str", { precision: 5, scale: 3 }).notNull().default("0.010"),
  buildSpeedBonusPerInt: decimal("build_speed_bonus_per_int", { precision: 5, scale: 3 }).notNull().default("0.010"),
  defenseBonusPerCon: decimal("defense_bonus_per_con", { precision: 5, scale: 3 }).notNull().default("0.010"),
  siegeXpPerLevel: integer("siege_xp_per_level").notNull().default(100),
  bannerImageId: integer("banner_image_id").references(() => images.id),
});

export const insertShConfigSchema = createInsertSchema(shConfig).omit({ id: true });
export const updateShConfigSchema = insertShConfigSchema.partial();
export type ShConfig = typeof shConfig.$inferSelect;
export type InsertShConfig = z.infer<typeof insertShConfigSchema>;

// Player: Stronghold State - one per player
export const playerStrongholds = pgTable("player_strongholds", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => authUsers.id, { onDelete: 'cascade' }).unique(),
  castleTier: integer("castle_tier").notNull().default(1),
  castleName: varchar("castle_name", { length: 100 }).notNull().default("My Stronghold"),
  siegeLevel: integer("siege_level").notNull().default(0),
  siegeXp: integer("siege_xp").notNull().default(0),
  influence: integer("influence").notNull().default(0),
  villagersTotal: integer("villagers_total").notNull().default(5),
  villagersAvailable: integer("villagers_available").notNull().default(5),
  lastCollectedAt: integer("last_collected_at").notNull(),
  createdAt: integer("created_at").notNull(),
});

export const insertPlayerStrongholdSchema = createInsertSchema(playerStrongholds).omit({ id: true });
export type PlayerStronghold = typeof playerStrongholds.$inferSelect;
export type InsertPlayerStronghold = z.infer<typeof insertPlayerStrongholdSchema>;

// Player: Resource Stockpile
export const shPlayerResources = pgTable("sh_player_resources", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => authUsers.id, { onDelete: 'cascade' }),
  resourceTypeId: integer("resource_type_id").notNull().references(() => shResourceTypes.id, { onDelete: 'cascade' }),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull().default("0"),
}, (table) => ({
  uniqueResource: unique().on(table.userId, table.resourceTypeId),
}));

export const insertShPlayerResourceSchema = createInsertSchema(shPlayerResources).omit({ id: true });
export type ShPlayerResource = typeof shPlayerResources.$inferSelect;

// Player: Constructed Buildings
export const shPlayerBuildings = pgTable("sh_player_buildings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => authUsers.id, { onDelete: 'cascade' }),
  buildingTypeId: integer("building_type_id").notNull().references(() => shBuildingTypes.id, { onDelete: 'cascade' }),
  level: integer("level").notNull().default(1),
  isConstructing: boolean("is_constructing").notNull().default(false),
  constructionStartedAt: integer("construction_started_at"),
  constructionEndsAt: integer("construction_ends_at"),
}, (table) => ({
  uniqueBuilding: unique().on(table.userId, table.buildingTypeId),
}));

export const insertShPlayerBuildingSchema = createInsertSchema(shPlayerBuildings).omit({ id: true });
export type ShPlayerBuilding = typeof shPlayerBuildings.$inferSelect;

// Player: Worker/Character Assignments to tasks
export const shAssignments = pgTable("sh_assignments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => authUsers.id, { onDelete: 'cascade' }),
  characterId: integer("character_id").references(() => characters.id, { onDelete: 'cascade' }),
  isVillager: boolean("is_villager").notNull().default(false),
  taskType: varchar("task_type", { length: 50 }).notNull(),
  targetBuildingId: integer("target_building_id").references(() => shPlayerBuildings.id, { onDelete: 'cascade' }),
  targetResourceTypeId: integer("target_resource_type_id").references(() => shResourceTypes.id),
  startedAt: integer("started_at").notNull(),
  collectableAt: integer("collectable_at").notNull(),
  collected: boolean("collected").notNull().default(false),
});

export const insertShAssignmentSchema = createInsertSchema(shAssignments).omit({ id: true });
export type ShAssignment = typeof shAssignments.$inferSelect;
export type InsertShAssignment = z.infer<typeof insertShAssignmentSchema>;

// Player: Defense placements
export const shPlayerDefenses = pgTable("sh_player_defenses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => authUsers.id, { onDelete: 'cascade' }),
  defenseTypeId: integer("defense_type_id").notNull().references(() => shDefenseTypes.id, { onDelete: 'cascade' }),
  level: integer("level").notNull().default(1),
  currentHp: integer("current_hp").notNull().default(100),
  position: varchar("position", { length: 50 }).notNull().default("north"),
  assignedCharacterId: integer("assigned_character_id").references(() => characters.id),
  assignedVillagers: integer("assigned_villagers").notNull().default(0),
});

export const insertShPlayerDefenseSchema = createInsertSchema(shPlayerDefenses).omit({ id: true });
export type ShPlayerDefense = typeof shPlayerDefenses.$inferSelect;

// Player: Siege History
export const shSieges = pgTable("sh_sieges", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => authUsers.id, { onDelete: 'cascade' }),
  enemyFactionId: integer("enemy_faction_id").references(() => shEnemyFactions.id),
  siegeLevel: integer("siege_level").notNull().default(1),
  status: varchar("status", { length: 20 }).notNull().default("warning"),
  warningStartedAt: integer("warning_started_at"),
  siegeStartsAt: integer("siege_starts_at"),
  resolvedAt: integer("resolved_at"),
  outcome: varchar("outcome", { length: 30 }),
  battleReportJson: jsonb("battle_report_json"),
  rewardsJson: jsonb("rewards_json"),
  influenceEarned: integer("influence_earned").notNull().default(0),
  siegeXpEarned: integer("siege_xp_earned").notNull().default(0),
});

export const insertShSiegeSchema = createInsertSchema(shSieges).omit({ id: true });
export type ShSiege = typeof shSieges.$inferSelect;
export type InsertShSiege = z.infer<typeof insertShSiegeSchema>;

// Player: Stronghold Event Feed v2
export const shEventFeed = pgTable("sh_event_feed", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => authUsers.id, { onDelete: 'cascade' }),
  eventType: varchar("event_type", { length: 50 }).notNull(),
  message: text("message").notNull(),
  timestamp: integer("timestamp").notNull(),
});

// =============================================================================
// INFLUENCE SYSTEM
// =============================================================================

export const influenceSystemConfig = pgTable("influence_system_config", {
  id: serial("id").primaryKey(),
  resetHour: integer("reset_hour").notNull().default(12),
  resetMinute: integer("reset_minute").notNull().default(0),
  darkVeilTarget: integer("dark_veil_target").notNull().default(1000000),
  darkVeilCurrent: integer("dark_veil_current").notNull().default(1000000),
  darkVeilOpen: boolean("dark_veil_open").notNull().default(false),
  loreChoice1: text("lore_choice_1").notNull().default("1. This is choice 1."),
  loreChoice2: text("lore_choice_2").notNull().default("2. This is choice 2."),
  loreChoice3: text("lore_choice_3").notNull().default("3. This is choice 3."),
  loreInfluence1: integer("lore_influence_1").notNull().default(0),
  loreInfluence2: integer("lore_influence_2").notNull().default(0),
  loreInfluence3: integer("lore_influence_3").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertInfluenceSystemConfigSchema = createInsertSchema(influenceSystemConfig).omit({ id: true, updatedAt: true });
export type InfluenceSystemConfig = typeof influenceSystemConfig.$inferSelect;
export type InsertInfluenceSystemConfig = z.infer<typeof insertInfluenceSystemConfigSchema>;

export const influenceAllocations = pgTable("influence_allocations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => authUsers.id, { onDelete: 'cascade' }),
  dayKey: varchar("day_key", { length: 10 }).notNull(),
  allocationType: varchar("allocation_type", { length: 20 }).notNull(),
  targetId: integer("target_id"),
  amount: integer("amount").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertInfluenceAllocationSchema = createInsertSchema(influenceAllocations).omit({ id: true, createdAt: true });
export type InfluenceAllocation = typeof influenceAllocations.$inferSelect;
export type InsertInfluenceAllocation = z.infer<typeof insertInfluenceAllocationSchema>;

export const influenceDarkVeilContributions = pgTable("influence_dark_veil_contributions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => authUsers.id, { onDelete: 'cascade' }),
  totalContributed: integer("total_contributed").notNull().default(0),
});

export const influenceBoonDaily = pgTable("influence_boon_daily", {
  id: serial("id").primaryKey(),
  dayKey: varchar("day_key", { length: 10 }).notNull(),
  characterId: integer("character_id").notNull().references(() => characters.id, { onDelete: 'cascade' }),
  totalInfluence: integer("total_influence").notNull().default(0),
});
