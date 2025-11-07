import { z } from "zod";
import { pgTable, varchar, text, timestamp, boolean, integer, json, serial } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";

// Drizzle Tables
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 100 }).notNull().unique(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: varchar("password", { length: 255 }),
  is_admin: boolean("is_admin").default(false).notNull(),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const eventCategories = pgTable("event_categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  color: varchar("color", { length: 7 }).notNull(),
  description: text("description"),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description").notNull(),
  category_id: integer("category_id").notNull(),
  event_date: timestamp("event_date").notNull(),
  location: text("location"),
  participants: json("participants").$type<string[]>(),
  effects: json("effects").$type<Effect[] | null>(),
  auto_share: boolean("auto_share").default(false).notNull(),
  status: varchar("status", { length: 20 }).default("draft").notNull(),
  scheduled_publish_at: timestamp("scheduled_publish_at"),
  image_url: text("image_url"),
  image_alt_text: text("image_alt_text"),
  ai_assistance: boolean("ai_assistance").default(false).notNull(),
  ai_system_prompt: text("ai_system_prompt"),
  ai_user_prompt: text("ai_user_prompt"),
  ai_response: text("ai_response"),
  created_by: integer("created_by").notNull(),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
});

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  action: varchar("action", { length: 20 }).notNull(),
  entity_type: varchar("entity_type", { length: 20 }).notNull(),
  entity_id: varchar("entity_id", { length: 50 }).notNull(),
  user_id: integer("user_id").notNull(),
  changes: json("changes").$type<Record<string, any>>(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const mapImage = pgTable("map_image", {
  id: serial("id").primaryKey(),
  image_id: varchar("image_id", { length: 255 }).notNull(),
  image_url: text("image_url").notNull(),
  image_name: varchar("image_name", { length: 255 }).notNull(),
  set_by: integer("set_by").notNull(),
  set_at: timestamp("set_at").defaultNow().notNull(),
});

export const mapPins = pgTable("map_pins", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  x: integer("x").notNull(),
  y: integer("y").notNull(),
  image_url: text("image_url"),
  created_by: integer("created_by").notNull(),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  x: integer("x").notNull(),
  y: integer("y").notNull(),
  image_url: text("image_url"),
  created_by: integer("created_by").notNull(),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  events: many(events),
  auditLogs: many(auditLogs),
}));

export const eventCategoriesRelations = relations(eventCategories, ({ many }) => ({
  events: many(events),
}));

export const eventsRelations = relations(events, ({ one }) => ({
  category: one(eventCategories, {
    fields: [events.category_id],
    references: [eventCategories.id],
  }),
  createdBy: one(users, {
    fields: [events.created_by],
    references: [users.id],
  }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, {
    fields: [auditLogs.user_id],
    references: [users.id],
  }),
}));

export const mapImageRelations = relations(mapImage, ({ one }) => ({
  setBy: one(users, {
    fields: [mapImage.set_by],
    references: [users.id],
  }),
}));

export const mapPinsRelations = relations(mapPins, ({ one }) => ({
  createdBy: one(users, {
    fields: [mapPins.created_by],
    references: [users.id],
  }),
}));

export const locationsRelations = relations(locations, ({ one }) => ({
  createdBy: one(users, {
    fields: [locations.created_by],
    references: [users.id],
  }),
}));

// Zod schemas from Drizzle tables
export const userSchema = createSelectSchema(users);
export const insertUserSchema = createInsertSchema(users).omit({ id: true, created_at: true });

export const eventCategorySchema = createSelectSchema(eventCategories);
export const insertEventCategorySchema = createInsertSchema(eventCategories).omit({ id: true, created_at: true });

// Effects (standalone Zod schema since it's JSON in events table)
export const effectSchema = z.object({
  id: z.string(),
  target_type: z.enum(["character", "realm", "race", "veil", "faction"]),
  target_name: z.string().min(1).max(100),
  effect_type: z.string().min(1).max(50),
  value: z.number(),
  description: z.string().optional(),
});

export const insertEffectSchema = effectSchema.partial({
  id: true,
});

export const eventSchema = createSelectSchema(events, {
  effects: z.array(effectSchema).nullable(),
});
export const insertEventSchema = createInsertSchema(events, {
  effects: z.array(insertEffectSchema).optional(),
}).omit({ id: true, created_at: true, updated_at: true });

export const auditLogSchema = createSelectSchema(auditLogs);
export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({ id: true, timestamp: true });

export const mapImageSchema = createSelectSchema(mapImage);
export const insertMapImageSchema = createInsertSchema(mapImage).omit({ id: true, set_at: true });

export const mapPinSchema = createSelectSchema(mapPins);
export const insertMapPinSchema = createInsertSchema(mapPins).omit({ id: true, created_at: true });

export const locationSchema = createSelectSchema(locations);
export const insertLocationSchema = createInsertSchema(locations).omit({ id: true, created_at: true, updated_at: true });

// Type exports
export type User = z.infer<typeof userSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type EventCategory = z.infer<typeof eventCategorySchema>;
export type InsertEventCategory = z.infer<typeof insertEventCategorySchema>;
export type Effect = z.infer<typeof effectSchema>;
export type InsertEffect = z.infer<typeof insertEffectSchema>;
export type Event = z.infer<typeof eventSchema>;
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type AuditLog = z.infer<typeof auditLogSchema>;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type MapImage = z.infer<typeof mapImageSchema>;
export type InsertMapImage = z.infer<typeof insertMapImageSchema>;
export type MapPin = z.infer<typeof mapPinSchema>;
export type InsertMapPin = z.infer<typeof insertMapPinSchema>;
export type Location = z.infer<typeof locationSchema>;
export type InsertLocation = z.infer<typeof insertLocationSchema>;

// API Response types
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Google Service Account Configuration Schema
export const googleServiceAccountSchema = z.object({
  type: z.string(),
  project_id: z.string(),
  private_key_id: z.string(),
  private_key: z.string(),
  client_email: z.string(),
  client_id: z.string(),
  auth_uri: z.string(),
  token_uri: z.string(),
  auth_provider_x509_cert_url: z.string(),
  client_x509_cert_url: z.string(),
});

// Google Sheets Data Structure Schemas
export const sheetColumnSchema = z.object({
  columnHeader: z.string(),
  events: z.array(z.string()),
});

export const categorySheetSchema = z.object({
  categoryId: z.number(),
  categoryName: z.string(),
  columns: z.array(sheetColumnSchema),
});

export const sheetsDataSchema = z.object({
  spreadsheetId: z.string(),
  sheets: z.array(categorySheetSchema),
  locations: z.array(z.string()).optional(),
});

// AI Content Generation Schemas
export const aiPromptConfigSchema = z.object({
  systemPrompt: z.string(),
  userPromptTemplate: z.string(),
  maxTokens: z.number().optional().default(2048),
  temperature: z.number().optional(),
});

export const aiGeneratedContentSchema = z.object({
  title: z.string(),
  description: z.string(),
  location: z.string().optional(),
  participants: z.array(z.string()).optional(),
  effects: z.array(insertEffectSchema).optional(),
  eventDate: z.string(),
});

// Enhanced AI result that includes prompts and response for tracking
export const aiGenerationResultSchema = z.object({
  content: aiGeneratedContentSchema,
  prompts: z.object({
    systemPrompt: z.string(),
    userPrompt: z.string(),
    response: z.string(),
  }),
});

// Random Selection Result Schema
export const selectionResultSchema = z.object({
  selectedCategory: z.object({
    id: z.number(),
    name: z.string(),
  }),
  selectedColumn: z.string(),
  selectedEvent: z.string(),
  selectedLocation: z.string().optional(),
});

// Automated Event Generation Configuration Schema
export const eventGenerationConfigSchema = z.object({
  googleSheetsId: z.string(),
  googleDocsId: z.string().optional(),
  aiPromptConfig: aiPromptConfigSchema,
  autoPublish: z.boolean().default(false),
  scheduledPublishDelay: z.number().optional(), // minutes
});

// Google Docs Output Schema
export const googleDocsOutputSchema = z.object({
  documentId: z.string(),
  documentUrl: z.string(),
  content: z.string(),
});

// Type exports for Google integration
export type GoogleServiceAccount = z.infer<typeof googleServiceAccountSchema>;
export type SheetColumn = z.infer<typeof sheetColumnSchema>;
export type CategorySheet = z.infer<typeof categorySheetSchema>;
export type SheetsData = z.infer<typeof sheetsDataSchema>;
export type AiPromptConfig = z.infer<typeof aiPromptConfigSchema>;
export type AiGeneratedContent = z.infer<typeof aiGeneratedContentSchema>;
export type AiGenerationResult = z.infer<typeof aiGenerationResultSchema>;
export type SelectionResult = z.infer<typeof selectionResultSchema>;
export type EventGenerationConfig = z.infer<typeof eventGenerationConfigSchema>;
export type GoogleDocsOutput = z.infer<typeof googleDocsOutputSchema>;
