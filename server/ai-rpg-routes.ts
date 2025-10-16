import type { Express } from "express";
import { db } from "./db";
import { 
  characters, 
  gameCampaigns, 
  gameLocations, 
  locationConnections,
  gameQuests,
  questObjectives,
  gameEncounters,
  gameEncounterEnemies,
  gameDialogues,
  gameAchievements,
  gameSaves,
  playerProgress,
  playerInventory,
  playerQuestProgress,
  playerAchievements,
  gameCombatLogs,
  gameChatMessages,
  npcs,
  abilities,
  abilityEffects,
  insertGameCampaignSchema,
  insertGameLocationSchema,
  insertLocationConnectionSchema,
  insertGameQuestSchema,
  insertQuestObjectiveSchema,
  insertGameEncounterSchema,
  insertGameEncounterEnemySchema,
  insertGameDialogueSchema,
  insertGameAchievementSchema,
  insertGameSaveSchema,
  insertPlayerProgressSchema,
  insertPlayerInventorySchema,
  insertPlayerQuestProgressSchema,
  insertPlayerAchievementSchema,
  insertCharacterSchema,
  insertGameChatMessageSchema,
} from "@shared/schema";
import { eq, and, desc, or, sql } from "drizzle-orm";
import { ZodError, z } from "zod";
import { fromZodError } from "zod-validation-error";
import { CombatService, type CombatState, type CombatAction } from "./combat-service";
import { isSameCalendarDay } from "./utils";

// In-memory cache for active combat states
const activeCombatStates = new Map<string, CombatState>();

export function registerAiRpgRoutes(app: Express) {
  
  // ==================== CHARACTER ROUTES ====================
  
  // Create new game character
  app.post("/api/ai-rpg/characters", async (req, res) => {
    try {
      const characterData = insertCharacterSchema.parse(req.body);
      
      const [newCharacter] = await db
        .insert(characters)
        .values(characterData)
        .returning();
      
      // Initialize player progress
      await db.insert(playerProgress).values({
        playerId: newCharacter.id,
        currentXp: 0,
        totalXp: 0,
        unspentAbilityPoints: 0,
        unspentStatPoints: 0,
        killCount: 0,
        questsCompleted: 0,
      });
      
      res.json(newCharacter);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Get character with progress
  app.get("/api/ai-rpg/characters/:id", async (req, res) => {
    try {
      const characterId = parseInt(req.params.id);
      if (isNaN(characterId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const character = await db.query.characters.findFirst({
        where: eq(characters.id, characterId),
      });
      
      if (!character) {
        return res.status(404).json({ error: "Character not found" });
      }
      
      const progress = await db.query.playerProgress.findFirst({
        where: eq(playerProgress.playerId, characterId),
      });
      
      res.json({ ...character, progress });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // ==================== CAMPAIGN ROUTES ====================
  
  // List all campaigns
  app.get("/api/ai-rpg/campaigns", async (req, res) => {
    try {
      const campaigns = await db
        .select()
        .from(gameCampaigns)
        .where(eq(gameCampaigns.isActive, true));
      
      res.json(campaigns);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Create campaign (CMS)
  app.post("/api/ai-rpg/campaigns", async (req, res) => {
    try {
      const campaignData = insertGameCampaignSchema.parse(req.body);
      const [campaign] = await db
        .insert(gameCampaigns)
        .values(campaignData)
        .returning();
      
      res.json(campaign);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Get campaign details
  app.get("/api/ai-rpg/campaigns/:id", async (req, res) => {
    try {
      const campaignId = parseInt(req.params.id);
      if (isNaN(campaignId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const campaign = await db.query.gameCampaigns.findFirst({
        where: eq(gameCampaigns.id, campaignId),
      });
      
      if (!campaign) {
        return res.status(404).json({ error: "Campaign not found" });
      }
      
      // Get all locations for this campaign
      const locations = await db
        .select()
        .from(gameLocations)
        .where(eq(gameLocations.campaignId, campaignId));
      
      // Get all quests for this campaign
      const quests = await db
        .select()
        .from(gameQuests)
        .where(eq(gameQuests.campaignId, campaignId));
      
      res.json({ ...campaign, locations, quests });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Update campaign (CMS)
  app.put("/api/ai-rpg/campaigns/:id", async (req, res) => {
    try {
      const campaignId = parseInt(req.params.id);
      if (isNaN(campaignId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      const validatedData = insertGameCampaignSchema.partial().parse(req.body);
      
      const [updated] = await db
        .update(gameCampaigns)
        .set(validatedData)
        .where(eq(gameCampaigns.id, campaignId))
        .returning();
      
      if (!updated) {
        return res.status(404).json({ error: "Resource not found" });
      }
      
      res.json(updated);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Delete campaign (CMS)
  app.delete("/api/ai-rpg/campaigns/:id", async (req, res) => {
    try {
      const campaignId = parseInt(req.params.id);
      if (isNaN(campaignId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const result = await db
        .delete(gameCampaigns)
        .where(eq(gameCampaigns.id, campaignId))
        .returning();
      
      if (result.length === 0) {
        return res.status(404).json({ error: "Resource not found" });
      }
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // ==================== LOCATION ROUTES ====================
  
  // List all locations
  app.get("/api/ai-rpg/locations", async (req, res) => {
    try {
      const campaignId = req.query.campaignId ? parseInt(req.query.campaignId as string) : undefined;
      
      if (campaignId !== undefined && isNaN(campaignId)) {
        return res.status(400).json({ error: "Invalid campaignId format" });
      }
      
      let locations;
      
      if (campaignId !== undefined) {
        locations = await db
          .select()
          .from(gameLocations)
          .where(eq(gameLocations.campaignId, campaignId));
      } else {
        locations = await db.select().from(gameLocations);
      }
      res.json(locations);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Create location (CMS)
  app.post("/api/ai-rpg/locations", async (req, res) => {
    try {
      const locationData = insertGameLocationSchema.parse(req.body);
      const [location] = await db
        .insert(gameLocations)
        .values(locationData)
        .returning();
      
      res.json(location);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Get location with connections and encounters
  app.get("/api/ai-rpg/locations/:id", async (req, res) => {
    try {
      const locationId = parseInt(req.params.id);
      if (isNaN(locationId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const location = await db.query.gameLocations.findFirst({
        where: eq(gameLocations.id, locationId),
      });
      
      if (!location) {
        return res.status(404).json({ error: "Location not found" });
      }
      
      // Get connections from this location
      const connections = await db
        .select({
          id: locationConnections.id,
          toLocationId: locationConnections.toLocationId,
          toLocationName: gameLocations.name,
          travelTime: locationConnections.travelTime,
          requiredLevel: locationConnections.requiredLevel,
        })
        .from(locationConnections)
        .leftJoin(gameLocations, eq(locationConnections.toLocationId, gameLocations.id))
        .where(eq(locationConnections.fromLocationId, locationId));
      
      // Get encounters at this location
      const encounters = await db
        .select()
        .from(gameEncounters)
        .where(and(
          eq(gameEncounters.locationId, locationId),
          eq(gameEncounters.isActive, true)
        ));
      
      res.json({ ...location, connections, encounters });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Update location (CMS)
  app.put("/api/ai-rpg/locations/:id", async (req, res) => {
    try {
      const locationId = parseInt(req.params.id);
      if (isNaN(locationId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      const validatedData = insertGameLocationSchema.partial().parse(req.body);
      
      const [updated] = await db
        .update(gameLocations)
        .set(validatedData)
        .where(eq(gameLocations.id, locationId))
        .returning();
      
      if (!updated) {
        return res.status(404).json({ error: "Resource not found" });
      }
      
      res.json(updated);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Delete location (CMS)
  app.delete("/api/ai-rpg/locations/:id", async (req, res) => {
    try {
      const locationId = parseInt(req.params.id);
      if (isNaN(locationId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const result = await db
        .delete(gameLocations)
        .where(eq(gameLocations.id, locationId))
        .returning();
      
      if (result.length === 0) {
        return res.status(404).json({ error: "Resource not found" });
      }
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Create location connection (CMS)
  app.post("/api/ai-rpg/locations/:id/connections", async (req, res) => {
    try {
      const fromLocationId = parseInt(req.params.id);
      if (isNaN(fromLocationId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      // Verify fromLocation exists
      const fromLocation = await db.query.gameLocations.findFirst({
        where: eq(gameLocations.id, fromLocationId),
      });
      
      if (!fromLocation) {
        return res.status(404).json({ error: "From location not found" });
      }
      
      const connectionData = insertLocationConnectionSchema.parse({
        fromLocationId,
        ...req.body,
      });
      
      const [connection] = await db
        .insert(locationConnections)
        .values(connectionData)
        .returning();
      
      res.json(connection);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // ==================== QUEST ROUTES ====================
  
  // List all quests
  app.get("/api/ai-rpg/quests", async (req, res) => {
    try {
      const campaignId = req.query.campaignId ? parseInt(req.query.campaignId as string) : undefined;
      
      if (campaignId !== undefined && isNaN(campaignId)) {
        return res.status(400).json({ error: "Invalid campaignId format" });
      }
      
      let quests;
      
      if (campaignId !== undefined) {
        quests = await db
          .select()
          .from(gameQuests)
          .where(and(
            eq(gameQuests.isActive, true),
            eq(gameQuests.campaignId, campaignId)
          ));
      } else {
        quests = await db
          .select()
          .from(gameQuests)
          .where(eq(gameQuests.isActive, true));
      }
      res.json(quests);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Create quest (CMS)
  app.post("/api/ai-rpg/quests", async (req, res) => {
    try {
      const { objectives, ...questData } = req.body;
      const validatedQuest = insertGameQuestSchema.parse(questData);
      
      // Verify campaign exists
      if (validatedQuest.campaignId) {
        const campaign = await db.query.gameCampaigns.findFirst({
          where: eq(gameCampaigns.id, validatedQuest.campaignId),
        });
        
        if (!campaign) {
          return res.status(404).json({ error: "Campaign not found" });
        }
      }
      
      const [quest] = await db
        .insert(gameQuests)
        .values(validatedQuest)
        .returning();
      
      // Insert objectives if provided
      if (objectives && objectives.length > 0) {
        const validatedObjectives = objectives.map((obj: any, index: number) => 
          insertQuestObjectiveSchema.parse({
            questId: quest.id,
            ...obj,
            orderIndex: obj.orderIndex ?? index,
          })
        );
        
        await db.insert(questObjectives).values(validatedObjectives);
      }
      
      res.json(quest);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Get quest with objectives
  app.get("/api/ai-rpg/quests/:id", async (req, res) => {
    try {
      const questId = parseInt(req.params.id);
      if (isNaN(questId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const quest = await db.query.gameQuests.findFirst({
        where: eq(gameQuests.id, questId),
      });
      
      if (!quest) {
        return res.status(404).json({ error: "Quest not found" });
      }
      
      const objectives = await db
        .select()
        .from(questObjectives)
        .where(eq(questObjectives.questId, questId))
        .orderBy(questObjectives.orderIndex);
      
      res.json({ ...quest, objectives });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Update quest (CMS)
  app.put("/api/ai-rpg/quests/:id", async (req, res) => {
    try {
      const questId = parseInt(req.params.id);
      if (isNaN(questId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      const { objectives, ...questData } = req.body;
      const validatedData = insertGameQuestSchema.partial().parse(questData);
      
      const [updated] = await db
        .update(gameQuests)
        .set(validatedData)
        .where(eq(gameQuests.id, questId))
        .returning();
      
      if (!updated) {
        return res.status(404).json({ error: "Resource not found" });
      }
      
      // Update objectives if provided
      if (objectives) {
        // Delete existing objectives
        await db.delete(questObjectives).where(eq(questObjectives.questId, questId));
        
        // Insert new objectives
        if (objectives.length > 0) {
          const objectiveValues = objectives.map((obj: any, index: number) => ({
            questId,
            ...obj,
            orderIndex: obj.orderIndex ?? index,
          }));
          
          await db.insert(questObjectives).values(objectiveValues);
        }
      }
      
      res.json(updated);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Delete quest (CMS)
  app.delete("/api/ai-rpg/quests/:id", async (req, res) => {
    try {
      const questId = parseInt(req.params.id);
      if (isNaN(questId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const result = await db
        .delete(gameQuests)
        .where(eq(gameQuests.id, questId))
        .returning();
      
      if (result.length === 0) {
        return res.status(404).json({ error: "Resource not found" });
      }
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // ==================== ENCOUNTER ROUTES ====================
  
  // List all encounters
  app.get("/api/ai-rpg/encounters", async (req, res) => {
    try {
      const locationId = req.query.locationId ? parseInt(req.query.locationId as string) : undefined;
      
      if (locationId !== undefined && isNaN(locationId)) {
        return res.status(400).json({ error: "Invalid locationId format" });
      }
      
      let encounters;
      
      if (locationId !== undefined) {
        encounters = await db
          .select()
          .from(gameEncounters)
          .where(and(
            eq(gameEncounters.isActive, true),
            eq(gameEncounters.locationId, locationId)
          ));
      } else {
        encounters = await db
          .select()
          .from(gameEncounters)
          .where(eq(gameEncounters.isActive, true));
      }
      res.json(encounters);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Create encounter (CMS)
  app.post("/api/ai-rpg/encounters", async (req, res) => {
    try {
      const { enemies, ...encounterData } = req.body;
      const validatedEncounter = insertGameEncounterSchema.parse(encounterData);
      
      // Verify location exists
      if (validatedEncounter.locationId) {
        const location = await db.query.gameLocations.findFirst({
          where: eq(gameLocations.id, validatedEncounter.locationId),
        });
        
        if (!location) {
          return res.status(404).json({ error: "Location not found" });
        }
      }
      
      const [encounter] = await db
        .insert(gameEncounters)
        .values(validatedEncounter)
        .returning();
      
      // Insert enemies if provided
      if (enemies && enemies.length > 0) {
        const validatedEnemies = enemies.map((enemy: any) => 
          insertGameEncounterEnemySchema.parse({
            encounterId: encounter.id,
            ...enemy,
          })
        );
        
        await db.insert(gameEncounterEnemies).values(validatedEnemies);
      }
      
      res.json(encounter);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Get encounter with enemies
  app.get("/api/ai-rpg/encounters/:id", async (req, res) => {
    try {
      const encounterId = parseInt(req.params.id);
      if (isNaN(encounterId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const encounter = await db.query.gameEncounters.findFirst({
        where: eq(gameEncounters.id, encounterId),
      });
      
      if (!encounter) {
        return res.status(404).json({ error: "Encounter not found" });
      }
      
      // Get enemies with NPC details
      const enemies = await db
        .select({
          id: gameEncounterEnemies.id,
          encounterId: gameEncounterEnemies.encounterId,
          npcId: gameEncounterEnemies.npcId,
          position: gameEncounterEnemies.position,
          quantity: gameEncounterEnemies.quantity,
          npc: npcs,
        })
        .from(gameEncounterEnemies)
        .leftJoin(npcs, eq(gameEncounterEnemies.npcId, npcs.id))
        .where(eq(gameEncounterEnemies.encounterId, encounterId))
        .orderBy(gameEncounterEnemies.position);
      
      res.json({ ...encounter, enemies });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Update encounter (CMS)
  app.put("/api/ai-rpg/encounters/:id", async (req, res) => {
    try {
      const encounterId = parseInt(req.params.id);
      if (isNaN(encounterId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      const { enemies, ...encounterData } = req.body;
      const validatedData = insertGameEncounterSchema.partial().parse(encounterData);
      
      const [updated] = await db
        .update(gameEncounters)
        .set(validatedData)
        .where(eq(gameEncounters.id, encounterId))
        .returning();
      
      if (!updated) {
        return res.status(404).json({ error: "Resource not found" });
      }
      
      // Update enemies if provided
      if (enemies) {
        // Delete existing enemies
        await db.delete(gameEncounterEnemies).where(eq(gameEncounterEnemies.encounterId, encounterId));
        
        // Insert new enemies
        if (enemies.length > 0) {
          const enemyValues = enemies.map((enemy: any) => ({
            encounterId,
            ...enemy,
          }));
          
          await db.insert(gameEncounterEnemies).values(enemyValues);
        }
      }
      
      res.json(updated);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Delete encounter (CMS)
  app.delete("/api/ai-rpg/encounters/:id", async (req, res) => {
    try {
      const encounterId = parseInt(req.params.id);
      if (isNaN(encounterId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const result = await db
        .delete(gameEncounters)
        .where(eq(gameEncounters.id, encounterId))
        .returning();
      
      if (result.length === 0) {
        return res.status(404).json({ error: "Resource not found" });
      }
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Add enemy to encounter (CMS)
  app.post("/api/ai-rpg/encounters/:encounterId/enemies", async (req, res) => {
    try {
      const encounterId = parseInt(req.params.encounterId);
      if (isNaN(encounterId)) {
        return res.status(400).json({ error: "Invalid encounter ID format" });
      }
      
      const validatedEnemy = insertGameEncounterEnemySchema.parse({
        encounterId,
        ...req.body,
      });
      
      const [enemy] = await db
        .insert(gameEncounterEnemies)
        .values(validatedEnemy)
        .returning();
      
      res.json(enemy);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Remove enemy from encounter (CMS)
  app.delete("/api/ai-rpg/encounters/:encounterId/enemies/:enemyId", async (req, res) => {
    try {
      const enemyId = parseInt(req.params.enemyId);
      if (isNaN(enemyId)) {
        return res.status(400).json({ error: "Invalid enemy ID format" });
      }
      
      const result = await db
        .delete(gameEncounterEnemies)
        .where(eq(gameEncounterEnemies.id, enemyId))
        .returning();
      
      if (result.length === 0) {
        return res.status(404).json({ error: "Enemy not found" });
      }
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // ==================== SAVE/PROGRESS ROUTES ====================
  
  // List player saves
  app.get("/api/ai-rpg/saves", async (req, res) => {
    try {
      const { playerId } = req.query;
      
      if (!playerId) {
        return res.status(400).json({ error: "playerId is required" });
      }
      
      const parsedPlayerId = parseInt(playerId as string);
      
      if (isNaN(parsedPlayerId)) {
        return res.status(400).json({ error: "Invalid playerId format" });
      }
      
      const saves = await db
        .select()
        .from(gameSaves)
        .where(eq(gameSaves.playerId, parsedPlayerId))
        .orderBy(desc(gameSaves.lastSaved));
      
      res.json(saves);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Create save
  app.post("/api/ai-rpg/saves", async (req, res) => {
    try {
      const saveData = insertGameSaveSchema.parse({
        ...req.body,
        lastSaved: Math.floor(Date.now() / 1000), // Unix timestamp
      });
      
      const [save] = await db
        .insert(gameSaves)
        .values(saveData)
        .returning();
      
      res.json(save);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Load save
  app.get("/api/ai-rpg/saves/:id", async (req, res) => {
    try {
      const saveId = parseInt(req.params.id);
      if (isNaN(saveId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const save = await db.query.gameSaves.findFirst({
        where: eq(gameSaves.id, saveId),
      });
      
      if (!save) {
        return res.status(404).json({ error: "Save not found" });
      }
      
      res.json(save);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Delete save
  app.delete("/api/ai-rpg/saves/:id", async (req, res) => {
    try {
      const saveId = parseInt(req.params.id);
      if (isNaN(saveId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const result = await db
        .delete(gameSaves)
        .where(eq(gameSaves.id, saveId))
        .returning();
      
      if (result.length === 0) {
        return res.status(404).json({ error: "Resource not found" });
      }
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Get player progress
  app.get("/api/ai-rpg/progress/:playerId", async (req, res) => {
    try {
      const playerId = parseInt(req.params.playerId);
      if (isNaN(playerId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const progress = await db.query.playerProgress.findFirst({
        where: eq(playerProgress.playerId, playerId),
      });
      
      if (!progress) {
        return res.status(404).json({ error: "Progress not found" });
      }
      
      res.json(progress);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Level up character
  app.post("/api/ai-rpg/progress/:playerId/level-up", async (req, res) => {
    try {
      const playerId = parseInt(req.params.playerId);
      if (isNaN(playerId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      // Get current character and progress
      const character = await db.query.characters.findFirst({
        where: eq(characters.id, playerId),
      });
      
      const progress = await db.query.playerProgress.findFirst({
        where: eq(playerProgress.playerId, playerId),
      });
      
      if (!character || !progress) {
        return res.status(404).json({ error: "Character or progress not found" });
      }
      
      // Calculate XP needed for next level (exponential curve)
      const xpNeeded = Math.floor(100 * Math.pow(1.5, character.level));
      
      if ((progress.currentXp ?? 0) < xpNeeded) {
        return res.status(400).json({ 
          error: "Not enough XP to level up",
          currentXp: progress.currentXp ?? 0,
          xpNeeded,
        });
      }
      
      // Level up
      const newLevel = character.level + 1;
      const remainingXp = (progress.currentXp ?? 0) - xpNeeded;
      
      // Update character level
      await db
        .update(characters)
        .set({ level: newLevel })
        .where(eq(characters.id, playerId));
      
      // Update progress and grant points
      const [updatedProgress] = await db
        .update(playerProgress)
        .set({
          currentXp: remainingXp,
          unspentAbilityPoints: (progress.unspentAbilityPoints ?? 0) + 1,
          unspentStatPoints: (progress.unspentStatPoints ?? 0) + 5,
        })
        .where(eq(playerProgress.playerId, playerId))
        .returning();
      
      res.json({ 
        newLevel, 
        progress: updatedProgress,
        pointsGained: { abilityPoints: 1, statPoints: 5 },
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // ==================== INVENTORY ROUTES ====================
  
  // Get player inventory
  app.get("/api/ai-rpg/inventory/:playerId", async (req, res) => {
    try {
      const playerId = parseInt(req.params.playerId);
      if (isNaN(playerId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const inventory = await db
        .select()
        .from(playerInventory)
        .where(eq(playerInventory.playerId, playerId));
      
      res.json(inventory);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Add item to inventory
  app.post("/api/ai-rpg/inventory/:playerId/add", async (req, res) => {
    try {
      const playerId = parseInt(req.params.playerId);
      if (isNaN(playerId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      // Check if item already exists in inventory
      const existingItem = await db.query.playerInventory.findFirst({
        where: and(
          eq(playerInventory.playerId, playerId),
          eq(playerInventory.itemName, req.body.itemName)
        ),
      });
      
      if (existingItem && req.body.itemType !== 'quest_item') {
        // Increment quantity
        const [updated] = await db
          .update(playerInventory)
          .set({ quantity: existingItem.quantity + (req.body.quantity || 1) })
          .where(eq(playerInventory.id, existingItem.id))
          .returning();
        
        return res.json(updated);
      }
      
      // Add new item
      const itemData = insertPlayerInventorySchema.parse({
        playerId,
        ...req.body,
      });
      const [item] = await db
        .insert(playerInventory)
        .values(itemData)
        .returning();
      
      res.json(item);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Equip item
  app.post("/api/ai-rpg/inventory/:playerId/equip", async (req, res) => {
    try {
      const playerId = parseInt(req.params.playerId);
      if (isNaN(playerId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      const validatedData = z.object({
        itemId: z.number(),
        itemType: z.string(),
      }).parse(req.body);
      const { itemId, itemType } = validatedData;
      
      // Verify item belongs to player
      const item = await db.query.playerInventory.findFirst({
        where: and(
          eq(playerInventory.id, itemId),
          eq(playerInventory.playerId, playerId)
        ),
      });
      
      if (!item) {
        return res.status(404).json({ error: "Item not found or doesn't belong to player" });
      }
      
      if (item.itemType !== itemType) {
        return res.status(400).json({ error: "Item type mismatch" });
      }
      
      // Unequip all items of the same type
      await db
        .update(playerInventory)
        .set({ isEquipped: false })
        .where(and(
          eq(playerInventory.playerId, playerId),
          eq(playerInventory.itemType, itemType)
        ));
      
      // Equip the selected item
      const [equipped] = await db
        .update(playerInventory)
        .set({ isEquipped: true })
        .where(and(
          eq(playerInventory.id, itemId),
          eq(playerInventory.playerId, playerId)
        ))
        .returning();
      
      res.json(equipped);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Remove item
  app.delete("/api/ai-rpg/inventory/:itemId", async (req, res) => {
    try {
      const itemId = parseInt(req.params.itemId);
      if (isNaN(itemId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const result = await db
        .delete(playerInventory)
        .where(eq(playerInventory.id, itemId))
        .returning();
      
      if (result.length === 0) {
        return res.status(404).json({ error: "Resource not found" });
      }
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // ==================== ACHIEVEMENT ROUTES ====================
  
  // List all achievements
  app.get("/api/ai-rpg/achievements", async (req, res) => {
    try {
      const achievements = await db
        .select()
        .from(gameAchievements);
      
      res.json(achievements);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Create achievement (CMS)
  app.post("/api/ai-rpg/achievements", async (req, res) => {
    try {
      const achievementData = insertGameAchievementSchema.parse(req.body);
      const [achievement] = await db
        .insert(gameAchievements)
        .values(achievementData)
        .returning();
      
      res.json(achievement);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Get player achievements
  app.get("/api/ai-rpg/achievements/player/:playerId", async (req, res) => {
    try {
      const playerId = parseInt(req.params.playerId);
      if (isNaN(playerId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const achievements = await db
        .select({
          id: playerAchievements.id,
          achievementId: playerAchievements.achievementId,
          unlockedAt: playerAchievements.unlockedAt,
          achievement: gameAchievements,
        })
        .from(playerAchievements)
        .leftJoin(gameAchievements, eq(playerAchievements.achievementId, gameAchievements.id))
        .where(eq(playerAchievements.playerId, playerId));
      
      res.json(achievements);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Unlock achievement
  app.post("/api/ai-rpg/achievements/unlock", async (req, res) => {
    try {
      const validatedData = insertPlayerAchievementSchema.omit({ id: true, unlockedAt: true }).parse(req.body);
      const { playerId, achievementId } = validatedData;
      
      // Check if already unlocked
      const existing = await db.query.playerAchievements.findFirst({
        where: and(
          eq(playerAchievements.playerId, playerId),
          eq(playerAchievements.achievementId, achievementId)
        ),
      });
      
      if (existing) {
        return res.status(400).json({ error: "Achievement already unlocked" });
      }
      
      // Get achievement details for rewards
      const achievement = await db.query.gameAchievements.findFirst({
        where: eq(gameAchievements.id, achievementId),
      });
      
      if (!achievement) {
        return res.status(404).json({ error: "Achievement not found" });
      }
      
      // Unlock achievement
      const [unlocked] = await db
        .insert(playerAchievements)
        .values({
          playerId,
          achievementId,
          unlockedAt: Math.floor(Date.now() / 1000),
        })
        .returning();
      
      // Grant rewards
      if ((achievement.rewardXp ?? 0) > 0 || (achievement.rewardGold ?? 0) > 0) {
        const progress = await db.query.playerProgress.findFirst({
          where: eq(playerProgress.playerId, playerId),
        });
        
        if (progress) {
          await db
            .update(playerProgress)
            .set({
              currentXp: (progress.currentXp ?? 0) + (achievement.rewardXp ?? 0),
              totalXp: (progress.totalXp ?? 0) + (achievement.rewardXp ?? 0),
            })
            .where(eq(playerProgress.playerId, playerId));
        }
        
        // Add gold to save
        const save = await db.query.gameSaves.findFirst({
          where: eq(gameSaves.playerId, playerId),
          orderBy: desc(gameSaves.lastSaved),
        });
        
        if (save) {
          await db
            .update(gameSaves)
            .set({ gold: (save.gold ?? 0) + (achievement.rewardGold ?? 0) })
            .where(eq(gameSaves.id, save.id));
        }
      }
      
      res.json({ 
        ...unlocked, 
        rewards: { 
          xp: achievement.rewardXp, 
          gold: achievement.rewardGold 
        } 
      });
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Delete achievement (CMS)
  app.delete("/api/ai-rpg/achievements/:id", async (req, res) => {
    try {
      const achievementId = parseInt(req.params.id);
      if (isNaN(achievementId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const result = await db
        .delete(gameAchievements)
        .where(eq(gameAchievements.id, achievementId))
        .returning();
      
      if (result.length === 0) {
        return res.status(404).json({ error: "Resource not found" });
      }
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // ==================== QUEST PROGRESS ROUTES ====================
  
  // Get player quest progress
  app.get("/api/ai-rpg/quest-progress/:playerId", async (req, res) => {
    try {
      const playerId = parseInt(req.params.playerId);
      if (isNaN(playerId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const questProgress = await db
        .select({
          id: playerQuestProgress.id,
          questId: playerQuestProgress.questId,
          status: playerQuestProgress.status,
          objectives: playerQuestProgress.objectives,
          startedAt: playerQuestProgress.startedAt,
          completedAt: playerQuestProgress.completedAt,
          quest: gameQuests,
        })
        .from(playerQuestProgress)
        .leftJoin(gameQuests, eq(playerQuestProgress.questId, gameQuests.id))
        .where(eq(playerQuestProgress.playerId, playerId));
      
      res.json(questProgress);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Start quest
  app.post("/api/ai-rpg/quest-progress/:playerId/start", async (req, res) => {
    try {
      const playerId = parseInt(req.params.playerId);
      if (isNaN(playerId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      const validatedData = insertPlayerQuestProgressSchema.pick({ questId: true }).parse(req.body);
      const { questId } = validatedData;
      
      // Get quest data to check if it's a daily quest
      const quest = await db.query.gameQuests.findFirst({
        where: eq(gameQuests.id, questId),
      });
      
      if (!quest) {
        return res.status(404).json({ error: "Quest not found" });
      }
      
      // Get quest objectives
      const objectives = await db
        .select()
        .from(questObjectives)
        .where(eq(questObjectives.questId, questId))
        .orderBy(questObjectives.orderIndex);
      
      const objectiveProgress = objectives.map(obj => ({
        objectiveId: obj.id,
        currentCount: 0,
        targetCount: obj.targetCount,
        isComplete: false,
      }));
      
      // Check for existing progress
      const existingProgress = await db.query.playerQuestProgress.findFirst({
        where: and(
          eq(playerQuestProgress.playerId, playerId),
          eq(playerQuestProgress.questId, questId)
        ),
      });
      
      // Handle daily quest logic
      if (quest.type === 'daily' && existingProgress) {
        const now = Math.floor(Date.now() / 1000);
        
        // If quest was completed
        if (existingProgress.status === 'completed' && existingProgress.completedAt) {
          // Check if it was completed today
          if (isSameCalendarDay(existingProgress.completedAt, now)) {
            return res.status(409).json({ error: "Daily quest already completed today. Try again tomorrow!" });
          }
          
          // Completed on a previous day - reset it
          const [resetProgress] = await db
            .update(playerQuestProgress)
            .set({
              status: 'active',
              objectives: objectiveProgress,
              startedAt: now,
              completedAt: null,
            })
            .where(and(
              eq(playerQuestProgress.playerId, playerId),
              eq(playerQuestProgress.questId, questId)
            ))
            .returning();
          
          return res.json(resetProgress);
        }
        
        // Quest exists but not completed yet - return existing progress
        return res.json(existingProgress);
      }
      
      // For non-daily quests or first-time daily quests, insert new progress
      const [progress] = await db
        .insert(playerQuestProgress)
        .values({
          playerId,
          questId,
          status: 'active',
          objectives: objectiveProgress,
          startedAt: Math.floor(Date.now() / 1000),
        })
        .returning();
      
      res.json(progress);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Update quest progress
  app.put("/api/ai-rpg/quest-progress/:playerId/:questId", async (req, res) => {
    try {
      const playerId = parseInt(req.params.playerId);
      if (isNaN(playerId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      const questId = parseInt(req.params.questId);
      if (isNaN(questId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      const validatedData = insertPlayerQuestProgressSchema.partial().parse(req.body);
      
      const [updated] = await db
        .update(playerQuestProgress)
        .set(validatedData)
        .where(and(
          eq(playerQuestProgress.playerId, playerId),
          eq(playerQuestProgress.questId, questId)
        ))
        .returning();
      
      if (!updated) {
        return res.status(404).json({ error: "Resource not found" });
      }
      
      res.json(updated);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Complete quest
  app.post("/api/ai-rpg/quest-progress/:playerId/:questId/complete", async (req, res) => {
    try {
      const playerId = parseInt(req.params.playerId);
      if (isNaN(playerId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      const questId = parseInt(req.params.questId);
      if (isNaN(questId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      // Get quest details for rewards
      const quest = await db.query.gameQuests.findFirst({
        where: eq(gameQuests.id, questId),
      });
      
      if (!quest) {
        return res.status(404).json({ error: "Quest not found" });
      }
      
      // Update quest progress
      const [updated] = await db
        .update(playerQuestProgress)
        .set({
          status: 'completed',
          completedAt: Math.floor(Date.now() / 1000),
        })
        .where(and(
          eq(playerQuestProgress.playerId, playerId),
          eq(playerQuestProgress.questId, questId)
        ))
        .returning();
      
      // Grant XP and gold rewards
      const progress = await db.query.playerProgress.findFirst({
        where: eq(playerProgress.playerId, playerId),
      });
      
      if (progress) {
        await db
          .update(playerProgress)
          .set({
            currentXp: (progress.currentXp ?? 0) + quest.xpReward,
            totalXp: (progress.totalXp ?? 0) + quest.xpReward,
            questsCompleted: (progress.questsCompleted ?? 0) + 1,
          })
          .where(eq(playerProgress.playerId, playerId));
      }
      
      // Add gold to latest save
      const save = await db.query.gameSaves.findFirst({
        where: eq(gameSaves.playerId, playerId),
        orderBy: desc(gameSaves.lastSaved),
      });
      
      if (save) {
        await db
          .update(gameSaves)
          .set({ gold: (save.gold ?? 0) + (quest.goldReward ?? 0) })
          .where(eq(gameSaves.id, save.id));
      }
      
      res.json({ 
        ...updated, 
        rewards: { 
          xp: quest.xpReward, 
          gold: quest.goldReward 
        } 
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // ==================== DIALOGUE ROUTES ====================
  
  // Get dialogues for NPC
  app.get("/api/ai-rpg/dialogues/npc/:npcId", async (req, res) => {
    try {
      const npcId = parseInt(req.params.npcId);
      if (isNaN(npcId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const questId = req.query.questId ? parseInt(req.query.questId as string) : undefined;
      
      if (questId !== undefined && isNaN(questId)) {
        return res.status(400).json({ error: "Invalid questId format" });
      }
      
      let dialogues;
      
      if (questId !== undefined) {
        dialogues = await db
          .select()
          .from(gameDialogues)
          .where(and(
            eq(gameDialogues.npcId, npcId),
            eq(gameDialogues.questId, questId)
          ));
      } else {
        dialogues = await db
          .select()
          .from(gameDialogues)
          .where(eq(gameDialogues.npcId, npcId));
      }
      res.json(dialogues);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Create dialogue (CMS)
  app.post("/api/ai-rpg/dialogues", async (req, res) => {
    try {
      const dialogueData = insertGameDialogueSchema.parse(req.body);
      const [dialogue] = await db
        .insert(gameDialogues)
        .values(dialogueData)
        .returning();
      
      res.json(dialogue);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Get dialogue by ID
  app.get("/api/ai-rpg/dialogues/:id", async (req, res) => {
    try {
      const dialogueId = parseInt(req.params.id);
      if (isNaN(dialogueId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const dialogue = await db.query.gameDialogues.findFirst({
        where: eq(gameDialogues.id, dialogueId),
      });
      
      if (!dialogue) {
        return res.status(404).json({ error: "Dialogue not found" });
      }
      
      res.json(dialogue);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // Delete dialogue (CMS)
  app.delete("/api/ai-rpg/dialogues/:id", async (req, res) => {
    try {
      const dialogueId = parseInt(req.params.id);
      if (isNaN(dialogueId)) {
        return res.status(400).json({ error: "Invalid ID format" });
      }
      
      const result = await db
        .delete(gameDialogues)
        .where(eq(gameDialogues.id, dialogueId))
        .returning();
      
      if (result.length === 0) {
        return res.status(404).json({ error: "Resource not found" });
      }
      
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // ==================== UTILITY ROUTES ====================
  
  // Get all available abilities for character creation
  app.get("/api/ai-rpg/available-abilities", async (req, res) => {
    try {
      const { classFilter } = req.query;
      
      let query = db.select().from(abilities);
      
      const allAbilities = await query;
      
      // Filter by class if provided
      let filteredAbilities = allAbilities;
      if (classFilter) {
        filteredAbilities = allAbilities.filter(ability => {
          const allowedClasses = ability.allowedClasses as string[];
          return allowedClasses.includes(classFilter as string) || allowedClasses.length === 0;
        });
      }
      
      // Get effects for each ability
      const abilitiesWithEffects = await Promise.all(
        filteredAbilities.map(async (ability) => {
          const effects = await db
            .select()
            .from(abilityEffects)
            .where(eq(abilityEffects.abilityId, ability.id));
          
          return { ...ability, effects };
        })
      );
      
      res.json(abilitiesWithEffects);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });
  
  // ==================== COMBAT ROUTES ====================
  
  // Start combat encounter
  app.post("/api/ai-rpg/combat/start", async (req, res) => {
    try {
      const validatedData = z.object({
        playerId: z.number(),
        encounterId: z.number(),
      }).parse(req.body);
      
      const { playerId, encounterId } = validatedData;
      
      // Initialize combat using CombatService
      const combatState = await CombatService.initializeCombat(encounterId, playerId);
      
      // Store in cache
      activeCombatStates.set(combatState.id, combatState);
      
      // Log combat start to database
      await db.insert(gameCombatLogs).values({
        playerId,
        encounterId,
        turnNumber: 0,
        action: 'Combat started',
        combatState: combatState as any,
        timestamp: Math.floor(Date.now() / 1000),
      });
      
      res.json({ combatState });
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Execute combat action
  app.post("/api/ai-rpg/combat/action", async (req, res) => {
    try {
      const validatedData = z.object({
        combatStateId: z.string(),
        action: z.object({
          type: z.enum(['ability', 'move', 'pass']),
          abilityId: z.number().optional(),
          targetId: z.string().optional(),
          newPosition: z.number().optional(),
        }),
      }).parse(req.body);
      
      const { combatStateId, action } = validatedData;
      
      // Get combat state from cache
      const combatState = activeCombatStates.get(combatStateId);
      
      if (!combatState) {
        return res.status(404).json({ error: "Combat state not found. Combat may have ended or expired." });
      }
      
      // Execute player action
      let currentState = await CombatService.executeAction(combatState, action);
      
      // Auto-execute enemy turns until it's a player's turn or combat ends
      while (currentState.phase === 'enemy') {
        const enemyAction = await CombatService.makeAIDecision(currentState, currentState.currentActorId);
        currentState = await CombatService.executeAction(currentState, enemyAction);
        
        // Prevent infinite loops
        if (currentState.turn > 1000) {
          break;
        }
      }
      
      // Update cache with final state
      activeCombatStates.set(combatStateId, currentState);
      
      // Log the action to database (use the last log entry)
      const lastLogEntry = currentState.log[currentState.log.length - 1];
      await db.insert(gameCombatLogs).values({
        playerId: currentState.playerFormation.find(c => c !== null)?.entityId,
        encounterId: currentState.encounterId,
        turnNumber: currentState.turn,
        action: lastLogEntry.message,
        combatState: currentState as any,
        timestamp: Math.floor(Date.now() / 1000),
      });
      
      // Check if combat ended
      const combatEnded = currentState.phase === 'victory' || currentState.phase === 'defeat';
      const victory = currentState.phase === 'victory';
      
      res.json({ 
        updatedCombatState: currentState, 
        combatEnded,
        victory: combatEnded ? victory : undefined,
      });
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // End combat (victory/defeat) and award rewards
  app.post("/api/ai-rpg/combat/end", async (req, res) => {
    try {
      const validatedData = z.object({
        combatStateId: z.string(),
        playerId: z.number(),
        victory: z.boolean(),
      }).parse(req.body);
      
      const { combatStateId, playerId, victory } = validatedData;
      
      // Get combat state from cache
      const combatState = activeCombatStates.get(combatStateId);
      
      if (!combatState) {
        return res.status(404).json({ error: "Combat state not found" });
      }
      
      // Get encounter details for rewards
      const encounter = await db.query.gameEncounters.findFirst({
        where: eq(gameEncounters.id, combatState.encounterId),
      });
      
      if (!encounter) {
        return res.status(404).json({ error: "Encounter not found" });
      }
      
      let xpGained = 0;
      let goldGained = 0;
      const itemsGained: any[] = [];
      
      if (victory) {
        // Award XP and gold
        xpGained = encounter.xpReward;
        goldGained = encounter.goldReward ?? 0;
        
        // Get player progress
        const progress = await db.query.playerProgress.findFirst({
          where: eq(playerProgress.playerId, playerId),
        });
        
        if (!progress) {
          return res.status(404).json({ error: "Player progress not found" });
        }
        
        // Get character for level calculation
        const character = await db.query.characters.findFirst({
          where: eq(characters.id, playerId),
        });
        
        if (!character) {
          return res.status(404).json({ error: "Character not found" });
        }
        
        // Calculate new XP
        const newCurrentXp = (progress.currentXp ?? 0) + xpGained;
        const newTotalXp = (progress.totalXp ?? 0) + xpGained;
        
        // Count enemies killed
        const enemiesKilled = combatState.enemyFormation.filter(e => e !== null).length;
        
        // Update player progress
        await db
          .update(playerProgress)
          .set({
            currentXp: newCurrentXp,
            totalXp: newTotalXp,
            killCount: (progress.killCount ?? 0) + enemiesKilled,
          })
          .where(eq(playerProgress.playerId, playerId));
        
        // Update latest save with gold
        const latestSave = await db.query.gameSaves.findFirst({
          where: eq(gameSaves.playerId, playerId),
          orderBy: desc(gameSaves.lastSaved),
        });
        
        if (latestSave) {
          await db
            .update(gameSaves)
            .set({
              gold: (latestSave.gold ?? 0) + goldGained,
              lastSaved: Math.floor(Date.now() / 1000),
            })
            .where(eq(gameSaves.id, latestSave.id));
        }
        
        // Check for level up
        const xpNeeded = Math.floor(100 * Math.pow(1.5, character.level));
        const levelUpReady = newCurrentXp >= xpNeeded;
        
        // Update character HP after combat
        const playerCombatant = combatState.playerFormation.find(c => c !== null);
        if (playerCombatant) {
          await db
            .update(characters)
            .set({ currentHp: playerCombatant.currentHp })
            .where(eq(characters.id, playerId));
        }
        
        // Log combat end
        await db.insert(gameCombatLogs).values({
          playerId,
          encounterId: combatState.encounterId,
          turnNumber: combatState.turn,
          action: `Combat ended - Victory! XP gained: ${xpGained}, Gold gained: ${goldGained}`,
          combatState: combatState as any,
          timestamp: Math.floor(Date.now() / 1000),
        });
        
        // Remove from cache
        activeCombatStates.delete(combatStateId);
        
        res.json({ 
          xpGained, 
          goldGained, 
          itemsGained,
          levelUpReady,
          xpNeeded: levelUpReady ? xpNeeded : undefined,
        });
      } else {
        // Defeat - no rewards, just update HP
        const playerCombatant = combatState.playerFormation.find(c => c !== null);
        if (playerCombatant) {
          await db
            .update(characters)
            .set({ currentHp: Math.max(1, playerCombatant.currentHp) }) // Leave at 1 HP on defeat
            .where(eq(characters.id, playerId));
        }
        
        // Log combat end
        await db.insert(gameCombatLogs).values({
          playerId,
          encounterId: combatState.encounterId,
          turnNumber: combatState.turn,
          action: 'Combat ended - Defeat',
          combatState: combatState as any,
          timestamp: Math.floor(Date.now() / 1000),
        });
        
        // Remove from cache
        activeCombatStates.delete(combatStateId);
        
        res.json({ 
          xpGained: 0, 
          goldGained: 0, 
          itemsGained: [],
          levelUpReady: false,
        });
      }
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
  
  // Resurrect character (restore HP to full)
  app.post("/api/ai-rpg/combat/resurrect", async (req, res) => {
    try {
      const validatedData = z.object({
        playerId: z.number(),
      }).parse(req.body);
      
      const { playerId } = validatedData;
      
      // Get character
      const character = await db.query.characters.findFirst({
        where: eq(characters.id, playerId),
      });
      
      if (!character) {
        return res.status(404).json({ error: "Character not found" });
      }
      
      // Restore HP to full
      await db
        .update(characters)
        .set({ currentHp: character.maxHp })
        .where(eq(characters.id, playerId));
      
      res.json({ success: true, restoredHp: character.maxHp });
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });

  // ==================== CHAT ROUTES ====================

  // Get chat messages for a player
  app.get("/api/ai-rpg/chat/:playerId", async (req, res) => {
    try {
      const playerId = parseInt(req.params.playerId);
      if (isNaN(playerId)) {
        return res.status(400).json({ error: "Invalid player ID" });
      }

      const messages = await db.query.gameChatMessages.findMany({
        where: eq(gameChatMessages.playerId, playerId),
        orderBy: (gameChatMessages, { asc }) => [asc(gameChatMessages.timestamp)],
      });

      res.json(messages);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Save a chat message
  app.post("/api/ai-rpg/chat", async (req, res) => {
    try {
      const messageData = insertGameChatMessageSchema.parse(req.body);

      const [newMessage] = await db
        .insert(gameChatMessages)
        .values(messageData)
        .returning();

      // Enforce 100 message limit per character
      const messageCount = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(gameChatMessages)
        .where(eq(gameChatMessages.playerId, messageData.playerId));

      const count = messageCount[0]?.count || 0;
      
      if (count > 100) {
        // Get IDs of oldest messages to delete (keep only most recent 100)
        const oldestMessages = await db
          .select({ id: gameChatMessages.id })
          .from(gameChatMessages)
          .where(eq(gameChatMessages.playerId, messageData.playerId))
          .orderBy(sql`${gameChatMessages.timestamp} ASC`)
          .limit(count - 100);

        const idsToDelete = oldestMessages.map(m => m.id);
        
        if (idsToDelete.length > 0) {
          await db
            .delete(gameChatMessages)
            .where(sql`${gameChatMessages.id} = ANY(${idsToDelete})`);
        }
      }

      res.json(newMessage);
    } catch (error: any) {
      if (error instanceof ZodError) {
        return res.status(400).json({ error: fromZodError(error).message });
      }
      res.status(500).json({ error: error.message });
    }
  });
}
