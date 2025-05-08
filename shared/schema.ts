import { pgTable, text, serial, integer, varchar, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const characters = pgTable("characters", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 30 }).notNull(),
  portrait: text("portrait").default(""),
  race: text("race").notNull(),
  age: integer("age"),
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
});

export const insertCharacterSchema = createInsertSchema(characters).omit({
  id: true,
});

export const characterSchema = z.object({
  id: z.number(),
  name: z.string().max(30),
  portrait: z.string().optional(),
  race: z.string(),
  age: z.number().optional(),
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
});

export type Character = typeof characters.$inferSelect;
export type InsertCharacter = z.infer<typeof insertCharacterSchema>;
export type CharacterFormValues = z.infer<typeof characterSchema>;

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
