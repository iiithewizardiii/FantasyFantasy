import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  characterSchema, 
  insertCharacterSchema,
  insertAbilitySchema,
  insertAbilityEffectSchema,
  abilitySchema,
  abilityEffectSchema
} from "@shared/schema";
import { ZodError } from "zod";
import { fromZodError } from "zod-validation-error";

export async function registerRoutes(app: Express): Promise<Server> {
  // Character routes
  
  // Get all characters
  app.get("/api/characters", async (_req: Request, res: Response) => {
    try {
      const characters = await storage.getCharacters();
      res.json(characters);
    } catch (error) {
      console.error("Error fetching characters:", error);
      res.status(500).json({ message: "Failed to fetch characters" });
    }
  });

  // Get character by ID
  app.get("/api/characters/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      const character = await storage.getCharacter(id);
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }
      
      console.log("Retrieved character:", JSON.stringify(character));
      console.log("Character abilities type:", typeof character.abilities);
      console.log("Character abilities:", JSON.stringify(character.abilities));
      
      // Make sure abilities is an array
      if (character.abilities && !Array.isArray(character.abilities)) {
        console.log("Converting abilities to array");
        
        // Try to parse if it's a string
        if (typeof character.abilities === 'string') {
          try {
            character.abilities = JSON.parse(character.abilities);
          } catch (e) {
            console.error("Failed to parse abilities string:", e);
            character.abilities = [];
          }
        } else {
          // Fallback to empty array if we can't convert it
          character.abilities = [];
        }
      }
      
      console.log("Final character abilities:", JSON.stringify(character.abilities));
      
      res.json(character);
    } catch (error) {
      console.error("Error fetching character:", error);
      res.status(500).json({ message: "Failed to fetch character" });
    }
  });

  // Create new character
  app.post("/api/characters", async (req: Request, res: Response) => {
    try {
      const validatedData = insertCharacterSchema.parse(req.body);
      const character = await storage.createCharacter(validatedData);
      res.status(201).json(character);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating character:", error);
      res.status(500).json({ message: "Failed to create character" });
    }
  });

  // Update character
  app.patch("/api/characters/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      // Log the incoming data to debug
      console.log("Character update request body:", JSON.stringify(req.body));
      
      // Make sure abilities is an array if present
      const updates = {
        ...req.body,
        abilities: Array.isArray(req.body.abilities) ? req.body.abilities : []
      };
      
      console.log("Processed character update:", JSON.stringify(updates));
      
      const character = await storage.updateCharacter(id, updates);
      
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }

      res.json(character);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating character:", error);
      res.status(500).json({ message: "Failed to update character" });
    }
  });

  // Delete character
  app.delete("/api/characters/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      const success = await storage.deleteCharacter(id);
      if (!success) {
        return res.status(404).json({ message: "Character not found" });
      }

      res.status(204).end();
    } catch (error) {
      console.error("Error deleting character:", error);
      res.status(500).json({ message: "Failed to delete character" });
    }
  });

  // Search characters
  app.get("/api/characters/search/:query", async (req: Request, res: Response) => {
    try {
      const query = req.params.query || "";
      const characters = await storage.searchCharacters(query);
      res.json(characters);
    } catch (error) {
      console.error("Error searching characters:", error);
      res.status(500).json({ message: "Failed to search characters" });
    }
  });

  // Ability routes
  
  // Get all abilities
  app.get("/api/abilities", async (_req: Request, res: Response) => {
    try {
      const abilities = await storage.getAbilities();
      res.json(abilities);
    } catch (error) {
      console.error("Error fetching abilities:", error);
      res.status(500).json({ message: "Failed to fetch abilities" });
    }
  });

  // Get ability by ID with its effects
  app.get("/api/abilities/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ability ID" });
      }

      const abilityWithEffects = await storage.getAbilityWithEffects(id);
      if (!abilityWithEffects) {
        return res.status(404).json({ message: "Ability not found" });
      }

      res.json(abilityWithEffects);
    } catch (error) {
      console.error("Error fetching ability:", error);
      res.status(500).json({ message: "Failed to fetch ability" });
    }
  });

  // Create new ability
  app.post("/api/abilities", async (req: Request, res: Response) => {
    try {
      const validatedData = insertAbilitySchema.parse(req.body);
      const ability = await storage.createAbility(validatedData);
      res.status(201).json(ability);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating ability:", error);
      res.status(500).json({ message: "Failed to create ability" });
    }
  });

  // Update ability
  app.patch("/api/abilities/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ability ID" });
      }

      const updates = req.body;
      const ability = await storage.updateAbility(id, updates);
      
      if (!ability) {
        return res.status(404).json({ message: "Ability not found" });
      }

      res.json(ability);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating ability:", error);
      res.status(500).json({ message: "Failed to update ability" });
    }
  });

  // Delete ability
  app.delete("/api/abilities/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ability ID" });
      }

      const success = await storage.deleteAbility(id);
      if (!success) {
        return res.status(404).json({ message: "Ability not found" });
      }

      res.status(204).end();
    } catch (error) {
      console.error("Error deleting ability:", error);
      res.status(500).json({ message: "Failed to delete ability" });
    }
  });

  // Search abilities
  app.get("/api/abilities/search/:query", async (req: Request, res: Response) => {
    try {
      const query = req.params.query || "";
      const abilities = await storage.searchAbilities(query);
      res.json(abilities);
    } catch (error) {
      console.error("Error searching abilities:", error);
      res.status(500).json({ message: "Failed to search abilities" });
    }
  });

  // Get abilities by class
  app.get("/api/abilities/class/:className", async (req: Request, res: Response) => {
    try {
      const className = req.params.className;
      
      if (!className || className.trim() === '') {
        return res.status(400).json({ 
          message: "Invalid class name provided",
          success: false
        });
      }
      
      console.log(`API - Fetching abilities for class: ${className}`);
      const abilities = await storage.getAbilitiesByClass(className);
      
      console.log(`API - Found ${abilities.length} abilities for class ${className}`);
      res.json(abilities);
    } catch (error) {
      console.error("Error fetching abilities by class:", error);
      res.status(500).json({ 
        message: "Failed to fetch abilities by class", 
        error: error instanceof Error ? error.message : "Unknown error",
        success: false
      });
    }
  });

  // Ability Effect routes
  
  // Get all effects for an ability
  app.get("/api/abilities/:abilityId/effects", async (req: Request, res: Response) => {
    try {
      const abilityId = parseInt(req.params.abilityId);
      if (isNaN(abilityId)) {
        return res.status(400).json({ message: "Invalid ability ID" });
      }

      const effects = await storage.getAbilityEffects(abilityId);
      res.json(effects);
    } catch (error) {
      console.error("Error fetching ability effects:", error);
      res.status(500).json({ message: "Failed to fetch ability effects" });
    }
  });

  // Create new effect for an ability
  app.post("/api/ability-effects", async (req: Request, res: Response) => {
    try {
      const validatedData = insertAbilityEffectSchema.parse(req.body);
      const effect = await storage.createAbilityEffect(validatedData);
      res.status(201).json(effect);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating ability effect:", error);
      res.status(500).json({ message: "Failed to create ability effect" });
    }
  });

  // Update effect
  app.patch("/api/ability-effects/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid effect ID" });
      }

      const updates = req.body;
      const effect = await storage.updateAbilityEffect(id, updates);
      
      if (!effect) {
        return res.status(404).json({ message: "Effect not found" });
      }

      res.json(effect);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating ability effect:", error);
      res.status(500).json({ message: "Failed to update ability effect" });
    }
  });

  // Delete effect
  app.delete("/api/ability-effects/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid effect ID" });
      }

      const success = await storage.deleteAbilityEffect(id);
      if (!success) {
        return res.status(404).json({ message: "Effect not found" });
      }

      res.status(204).end();
    } catch (error) {
      console.error("Error deleting ability effect:", error);
      res.status(500).json({ message: "Failed to delete ability effect" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
