import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  characterSchema, 
  insertCharacterSchema,
  npcSchema,
  insertNpcSchema,
  insertAbilitySchema,
  insertAbilityEffectSchema,
  abilitySchema,
  abilityEffectSchema,
  insertTraitSchema,
  traitSchema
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
      console.log("Creating ability effect with data:", req.body);
      const validatedData = insertAbilityEffectSchema.parse(req.body);
      console.log("Validated data for effect:", validatedData);
      const effect = await storage.createAbilityEffect(validatedData);
      console.log("Created effect:", effect);
      res.status(201).json(effect);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        console.error("Validation error:", validationError);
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

      console.log("Updating ability effect with ID:", id, "and data:", req.body);
      
      // Ensure target field is explicitly included if present
      const updates = req.body;
      if (updates.target) {
        console.log("Target explicitly set to:", updates.target);
      }
      
      const effect = await storage.updateAbilityEffect(id, updates);
      console.log("Updated effect result:", effect);

      if (!effect) {
        return res.status(404).json({ message: "Effect not found" });
      }

      res.json(effect);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        console.error("Validation error:", validationError);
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

  // Trait routes

  // Get all traits
  app.get("/api/traits", async (_req: Request, res: Response) => {
    try {
      const traits = await storage.getTraits();
      res.json(traits);
    } catch (error) {
      console.error("Error fetching traits:", error);
      res.status(500).json({ message: "Failed to fetch traits" });
    }
  });

  // Get trait by ID
  app.get("/api/traits/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid trait ID" });
      }

      const trait = await storage.getTrait(id);
      if (!trait) {
        return res.status(404).json({ message: "Trait not found" });
      }

      res.json(trait);
    } catch (error) {
      console.error("Error fetching trait:", error);
      res.status(500).json({ message: "Failed to fetch trait" });
    }
  });

  // Create new trait
  app.post("/api/traits", async (req: Request, res: Response) => {
    try {
      const validatedData = insertTraitSchema.parse(req.body);
      const trait = await storage.createTrait(validatedData);
      res.status(201).json(trait);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating trait:", error);
      res.status(500).json({ message: "Failed to create trait" });
    }
  });

  // Update trait
  app.patch("/api/traits/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid trait ID" });
      }

      const updates = req.body;
      const trait = await storage.updateTrait(id, updates);

      if (!trait) {
        return res.status(404).json({ message: "Trait not found" });
      }

      res.json(trait);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating trait:", error);
      res.status(500).json({ message: "Failed to update trait" });
    }
  });

  // Delete trait
  app.delete("/api/traits/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid trait ID" });
      }

      const success = await storage.deleteTrait(id);
      if (!success) {
        return res.status(404).json({ message: "Trait not found" });
      }

      res.status(204).end();
    } catch (error) {
      console.error("Error deleting trait:", error);
      res.status(500).json({ message: "Failed to delete trait" });
    }
  });

  // Search traits
  app.get("/api/traits/search/:query", async (req: Request, res: Response) => {
    try {
      const query = req.params.query || "";
      const traits = await storage.searchTraits(query);
      res.json(traits);
    } catch (error) {
      console.error("Error searching traits:", error);
      res.status(500).json({ message: "Failed to search traits" });
    }
  });

  // NPC routes
  
  // Get all NPCs
  app.get("/api/npcs", async (_req: Request, res: Response) => {
    try {
      // Use the storage to fetch NPCs
      const npcs = await storage.getNpcs();
      console.log(`Retrieved ${npcs.length} NPCs from database:`, JSON.stringify(npcs));
      
      // If no NPCs are found through storage, try a hard-coded test NPC for demonstration
      if (npcs.length === 0) {
        const testNpc = {
          id: 1,
          name: "Test NPC",
          portrait: "",
          race: "Human",
          age: 30,
          sex: "Male",
          class: "Warrior",
          faction: "House Resolve",
          level: 1,
          currentHp: 20,
          maxHp: 20,
          strength: 10,
          intelligence: 10,
          awareness: 10,
          speed: 10,
          charisma: 10,
          accuracy: 10,
          xFactor: 10,
          constitution: 10,
          abilities: [],
          traits: []
        };
        console.log("Adding test NPC for demonstration:", testNpc);
        res.json([testNpc]);
      } else {
        res.json(npcs);
      }
    } catch (error) {
      console.error("Error fetching NPCs:", error);
      res.status(500).json({ message: "Failed to fetch NPCs" });
    }
  });

  // Get NPC by ID
  app.get("/api/npcs/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid NPC ID" });
      }

      const npc = await storage.getNpc(id);
      if (!npc) {
        return res.status(404).json({ message: "NPC not found" });
      }

      console.log("Retrieved NPC:", JSON.stringify(npc));
      res.json(npc);
    } catch (error) {
      console.error("Error fetching NPC:", error);
      res.status(500).json({ message: "Failed to fetch NPC" });
    }
  });

  // Create NPC
  app.post("/api/npcs", async (req: Request, res: Response) => {
    try {
      console.log("Received NPC creation request with data:", JSON.stringify(req.body));
      
      // Prepare data for validation
      const data = {
        ...req.body,
        // Ensure required fields are present
        race: req.body.race || "",
        class: req.body.class || "",
        faction: req.body.faction || "",
        // Ensure abilities and traits are arrays
        abilities: Array.isArray(req.body.abilities) ? req.body.abilities : [],
        traits: Array.isArray(req.body.traits) ? req.body.traits : []
      };
      
      // Validate request body using Zod schema
      const validatedData = insertNpcSchema.parse(data);
      
      console.log("Creating NPC with validated data:", JSON.stringify(validatedData));
      
      const npc = await storage.createNpc(validatedData);
      console.log("NPC created successfully:", JSON.stringify(npc));
      
      res.status(201).json(npc);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        console.error("Validation error creating NPC:", validationError);
        return res.status(400).json({ message: validationError.message });
      }
      
      console.error("Error creating NPC:", error);
      res.status(500).json({ message: "Failed to create NPC" });
    }
  });

  // Update NPC
  app.patch("/api/npcs/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid NPC ID" });
      }

      // Validate request body using Zod schema
      const validatedData = npcSchema.partial().parse(req.body);
      
      // Update the NPC
      const npc = await storage.updateNpc(id, validatedData);
      if (!npc) {
        return res.status(404).json({ message: "NPC not found" });
      }
      
      res.json(npc);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        console.error("Validation error:", validationError);
        return res.status(400).json({ message: validationError.message });
      }
      
      console.error("Error updating NPC:", error);
      res.status(500).json({ message: "Failed to update NPC" });
    }
  });

  // Delete NPC
  app.delete("/api/npcs/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid NPC ID" });
      }
      
      const success = await storage.deleteNpc(id);
      if (!success) {
        return res.status(404).json({ message: "NPC not found" });
      }
      
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting NPC:", error);
      res.status(500).json({ message: "Failed to delete NPC" });
    }
  });

  // Search NPCs by query string
  app.get("/api/npcs/search/:query", async (req: Request, res: Response) => {
    try {
      const query = req.params.query;
      
      if (!query || query.trim() === '') {
        return res.status(400).json({ 
          message: "Invalid search query provided",
          success: false
        });
      }
      
      const npcs = await storage.searchNpcs(query);
      res.json(npcs);
    } catch (error) {
      console.error("Error searching NPCs:", error);
      res.status(500).json({ message: "Failed to search NPCs" });
    }
  });

  // NPC Traits routes
  
  // Get all traits for an NPC
  app.get("/api/npcs/:npcId/traits", async (req: Request, res: Response) => {
    try {
      const npcId = parseInt(req.params.npcId);
      if (isNaN(npcId)) {
        return res.status(400).json({ message: "Invalid NPC ID" });
      }
      
      const traits = await storage.getNpcTraits(npcId);
      res.json(traits);
    } catch (error) {
      console.error("Error fetching NPC traits:", error);
      res.status(500).json({ message: "Failed to fetch NPC traits" });
    }
  });

  // Add trait to NPC
  app.post("/api/npcs/:npcId/traits/:traitId", async (req: Request, res: Response) => {
    try {
      const npcId = parseInt(req.params.npcId);
      const traitId = parseInt(req.params.traitId);
      
      if (isNaN(npcId) || isNaN(traitId)) {
        return res.status(400).json({ message: "Invalid NPC ID or Trait ID" });
      }
      
      const npcTrait = await storage.addTraitToNpc(npcId, traitId);
      res.status(201).json(npcTrait);
    } catch (error) {
      console.error("Error adding trait to NPC:", error);
      res.status(500).json({ message: "Failed to add trait to NPC" });
    }
  });

  // Remove trait from NPC
  app.delete("/api/npcs/:npcId/traits/:traitId", async (req: Request, res: Response) => {
    try {
      const npcId = parseInt(req.params.npcId);
      const traitId = parseInt(req.params.traitId);
      
      if (isNaN(npcId) || isNaN(traitId)) {
        return res.status(400).json({ message: "Invalid NPC ID or Trait ID" });
      }
      
      const success = await storage.removeTraitFromNpc(npcId, traitId);
      if (!success) {
        return res.status(404).json({ message: "NPC trait not found" });
      }
      
      res.status(204).end();
    } catch (error) {
      console.error("Error removing trait from NPC:", error);
      res.status(500).json({ message: "Failed to remove trait from NPC" });
    }
  });

  // Character Traits routes

  // Get all traits for a character
  app.get("/api/characters/:characterId/traits", async (req: Request, res: Response) => {
    try {
      const characterId = parseInt(req.params.characterId);
      if (isNaN(characterId)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      const traits = await storage.getCharacterTraits(characterId);
      res.json(traits);
    } catch (error) {
      console.error("Error fetching character traits:", error);
      res.status(500).json({ message: "Failed to fetch character traits" });
    }
  });

  // Add trait to character
  app.post("/api/characters/:characterId/traits/:traitId", async (req: Request, res: Response) => {
    try {
      const characterId = parseInt(req.params.characterId);
      const traitId = parseInt(req.params.traitId);

      if (isNaN(characterId) || isNaN(traitId)) {
        return res.status(400).json({ message: "Invalid character or trait ID" });
      }

      const result = await storage.addTraitToCharacter(characterId, traitId);
      res.status(201).json(result);
    } catch (error) {
      console.error("Error adding trait to character:", error);
      res.status(500).json({ message: "Failed to add trait to character" });
    }
  });

  // Remove trait from character
  app.delete("/api/characters/:characterId/traits/:traitId", async (req: Request, res: Response) => {
    try {
      const characterId = parseInt(req.params.characterId);
      const traitId = parseInt(req.params.traitId);

      if (isNaN(characterId) || isNaN(traitId)) {
        return res.status(400).json({ message: "Invalid character or trait ID" });
      }

      const success = await storage.removeTraitFromCharacter(characterId, traitId);

      if (!success) {
        return res.status(404).json({ message: "Character trait relationship not found" });
      }

      res.status(204).end();
    } catch (error) {
      console.error("Error removing trait from character:", error);
      res.status(500).json({ message: "Failed to remove trait from character" });
    }
  });

  // Battle data endpoint
  app.get("/api/battle-data/:characterId", async (req, res) => {
    const characterId = parseInt(req.params.characterId);
    const character = await storage.getCharacter(characterId);

    if (!character) {
      return res.status(404).json({ error: "Character not found" });
    }

    // Get character's abilities
    const abilities = await Promise.all(
      character.abilities.map(async (abilityId: string) => {
        const ability = await storage.getAbilityWithEffects(parseInt(abilityId));
        return ability;
      })
    );

    // Get character's traits
    const traits = await storage.getCharacterTraits(characterId);

    res.json({
      character,
      abilities: abilities.filter(Boolean), // Remove any null entries
      traits
    });
  });

  const httpServer = createServer(app);
  return httpServer;
}