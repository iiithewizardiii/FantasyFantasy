import { pgTable, text, serial, integer, varchar, json, jsonb, pgEnum, boolean, decimal } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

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
});

export const insertCharacterSchema = createInsertSchema(characters).omit({
  id: true,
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
});

export type Character = typeof characters.$inferSelect;
export type InsertCharacter = z.infer<typeof insertCharacterSchema>;
export type CharacterFormValues = z.infer<typeof characterSchema>;

export type Npc = typeof npcs.$inferSelect;
export type InsertNpc = z.infer<typeof insertNpcSchema>;
export type NpcFormValues = z.infer<typeof npcSchema>;

// Keep the users table as it's likely needed for other functionality
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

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
  allowedClasses: z.array(z.string()).max(5),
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

// Rewards table
export const rewards = pgTable("rewards", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 50 }).notNull(),
  description: varchar("description", { length: 200 }),
  type: varchar("type", { length: 20 }).notNull(), // currency, consumable, item, xp
  value: integer("value"), // for currency/xp amounts
  thumbnail: text("thumbnail"), // base64 image like abilities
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
});

export const insertLootTableSchema = createInsertSchema(lootTables).omit({
  id: true,
});

export const insertLootTableRewardSchema = createInsertSchema(lootTableRewards).omit({
  id: true,
});

// Create Zod schemas for validation
export const rewardSchema = z.object({
  id: z.number().optional(),
  name: z.string().max(50),
  description: z.string().max(200).optional(),
  type: z.enum(['currency', 'consumable', 'item', 'xp']),
  value: z.number().optional(),
  thumbnail: z.string().optional(),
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
});

export const insertFactionSchema = createInsertSchema(factions).omit({
  id: true,
});

export const factionSchema = z.object({
  id: z.number().optional(),
  name: z.string().max(50),
  description: z.string().max(200),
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
