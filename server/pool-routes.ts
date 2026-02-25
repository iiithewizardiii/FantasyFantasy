import type { Express, Request, Response, NextFunction } from "express";
import { storage } from "./storage";
import {
  insertPoolRodSchema,
  insertPoolBaitSchema,
  insertPoolGearSchema,
  insertPoolFishSchema,
  insertPoolQuestTemplateSchema,
  type PoolRod,
  type PoolBait,
  type PoolGear,
  type PoolFish,
} from "@shared/schema";
import { RewardDistributionService } from "./reward-distribution-service";

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
}

function requireRole(role: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    if (req.user?.role !== role) {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    next();
  };
}

export function registerPoolRoutes(app: Express) {
  // ============================================
  // ADMIN ROUTES - Pool Config
  // ============================================
  
  app.get("/api/pool/config", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const configRows = await storage.getPoolConfig();
      // Transform key-value rows into an object for frontend consumption
      const config: Record<string, any> = {};
      for (const row of configRows) {
        // Convert snake_case to camelCase and parse values
        const camelKey = row.key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
        // Parse numbers and booleans
        let value: any = row.value;
        if (value === 'true') value = true;
        else if (value === 'false') value = false;
        else if (!isNaN(Number(value)) && value !== '') value = Number(value);
        config[camelKey] = value;
      }
      res.json(config);
    } catch (error) {
      console.error("Error fetching pool config:", error);
      res.status(500).json({ message: "Failed to fetch pool config" });
    }
  });

  app.patch("/api/pool/config/:key", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { key } = req.params;
      const { value } = req.body;
      const updated = await storage.updatePoolConfig(key, value);
      if (!updated) {
        return res.status(404).json({ message: "Config key not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating pool config:", error);
      res.status(500).json({ message: "Failed to update pool config" });
    }
  });

  app.put("/api/pool/config", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const updates = req.body;
      for (const [key, value] of Object.entries(updates)) {
        if (key !== 'id' && value !== undefined && value !== null) {
          // Convert camelCase to snake_case for database storage
          const snakeKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
          // Handle creating new config keys that don't exist yet
          const existingConfig = await storage.getPoolConfigByKey(snakeKey);
          if (existingConfig) {
            await storage.updatePoolConfig(snakeKey, String(value));
          } else {
            // If key doesn't exist, create it
            await storage.createPoolConfig({ key: snakeKey, value: String(value), description: null });
          }
        }
      }
      // Return transformed config object
      const updatedRows = await storage.getPoolConfig();
      const config: Record<string, any> = {};
      for (const row of updatedRows) {
        const camelKey = row.key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
        let val: any = row.value;
        if (val === 'true') val = true;
        else if (val === 'false') val = false;
        else if (!isNaN(Number(val)) && val !== '') val = Number(val);
        config[camelKey] = val;
      }
      res.json(config);
    } catch (error) {
      console.error("Error updating pool config:", error);
      res.status(500).json({ message: "Failed to update pool config" });
    }
  });

  // ============================================
  // DISPLAY CONFIG - For Players (authenticated)
  // ============================================
  
  app.get("/api/pool/display-config", requireAuth, async (req: Request, res: Response) => {
    try {
      const backgroundConfig = await storage.getPoolConfigByKey("pool_background_url");
      let poolBackgroundUrl = backgroundConfig?.value || null;
      
      // Check if the value is an image reference (format: "imageref:123")
      // This allows using the optimized /api/images/:id/file endpoint instead of inline data URLs
      if (poolBackgroundUrl && poolBackgroundUrl.startsWith("imageref:")) {
        const imageId = poolBackgroundUrl.replace("imageref:", "");
        poolBackgroundUrl = `/api/images/${imageId}/file`;
      }
      
      res.json({
        poolBackgroundUrl
      });
    } catch (error) {
      console.error("Error fetching pool display config:", error);
      res.status(500).json({ message: "Failed to fetch pool display config" });
    }
  });

  // ============================================
  // SHOP DATA ROUTES - Rods (Require Authentication)
  // ============================================
  
  app.get("/api/pool/rods", requireAuth, async (req: Request, res: Response) => {
    try {
      const rods = await storage.getPoolRods();
      res.json(rods.filter(r => r.isActive));
    } catch (error) {
      console.error("Error fetching pool rods:", error);
      res.status(500).json({ message: "Failed to fetch pool rods" });
    }
  });

  app.get("/api/pool/rods/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const rod = await storage.getPoolRod(id);
      if (!rod || !rod.isActive) {
        return res.status(404).json({ message: "Rod not found" });
      }
      res.json(rod);
    } catch (error) {
      console.error("Error fetching pool rod:", error);
      res.status(500).json({ message: "Failed to fetch pool rod" });
    }
  });
  
  // Admin-only rod management endpoints
  app.get("/api/pool/admin/rods", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const rods = await storage.getPoolRods();
      res.json(rods);
    } catch (error) {
      console.error("Error fetching pool rods:", error);
      res.status(500).json({ message: "Failed to fetch pool rods" });
    }
  });

  app.post("/api/pool/rods", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const data = insertPoolRodSchema.parse(req.body);
      const rod = await storage.createPoolRod(data);
      res.status(201).json(rod);
    } catch (error) {
      console.error("Error creating pool rod:", error);
      res.status(500).json({ message: "Failed to create pool rod" });
    }
  });

  app.patch("/api/pool/rods/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updatePoolRod(id, req.body);
      if (!updated) {
        return res.status(404).json({ message: "Rod not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating pool rod:", error);
      res.status(500).json({ message: "Failed to update pool rod" });
    }
  });

  app.delete("/api/pool/rods/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deletePoolRod(id);
      if (!deleted) {
        return res.status(404).json({ message: "Rod not found" });
      }
      res.json({ message: "Rod deleted successfully" });
    } catch (error) {
      console.error("Error deleting pool rod:", error);
      res.status(500).json({ message: "Failed to delete pool rod" });
    }
  });

  // ============================================
  // SHOP DATA ROUTES - Baits (Require Authentication)
  // ============================================
  
  app.get("/api/pool/baits", requireAuth, async (req: Request, res: Response) => {
    try {
      const baits = await storage.getPoolBaits();
      res.json(baits.filter(b => b.isActive));
    } catch (error) {
      console.error("Error fetching pool baits:", error);
      res.status(500).json({ message: "Failed to fetch pool baits" });
    }
  });

  app.get("/api/pool/baits/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const bait = await storage.getPoolBait(id);
      if (!bait || !bait.isActive) {
        return res.status(404).json({ message: "Bait not found" });
      }
      res.json(bait);
    } catch (error) {
      console.error("Error fetching pool bait:", error);
      res.status(500).json({ message: "Failed to fetch pool bait" });
    }
  });
  
  // Admin-only bait management endpoints
  app.get("/api/pool/admin/baits", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const baits = await storage.getPoolBaits();
      res.json(baits);
    } catch (error) {
      console.error("Error fetching pool baits:", error);
      res.status(500).json({ message: "Failed to fetch pool baits" });
    }
  });

  app.post("/api/pool/baits", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const data = insertPoolBaitSchema.parse(req.body);
      const bait = await storage.createPoolBait(data);
      res.status(201).json(bait);
    } catch (error) {
      console.error("Error creating pool bait:", error);
      res.status(500).json({ message: "Failed to create pool bait" });
    }
  });

  app.patch("/api/pool/baits/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updatePoolBait(id, req.body);
      if (!updated) {
        return res.status(404).json({ message: "Bait not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating pool bait:", error);
      res.status(500).json({ message: "Failed to update pool bait" });
    }
  });

  app.delete("/api/pool/baits/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deletePoolBait(id);
      if (!deleted) {
        return res.status(404).json({ message: "Bait not found" });
      }
      res.json({ message: "Bait deleted successfully" });
    } catch (error) {
      console.error("Error deleting pool bait:", error);
      res.status(500).json({ message: "Failed to delete pool bait" });
    }
  });

  // ============================================
  // SHOP DATA ROUTES - Gear (Require Authentication)
  // ============================================
  
  app.get("/api/pool/gear", requireAuth, async (req: Request, res: Response) => {
    try {
      const gear = await storage.getPoolGear();
      res.json(gear.filter(g => g.isActive));
    } catch (error) {
      console.error("Error fetching pool gear:", error);
      res.status(500).json({ message: "Failed to fetch pool gear" });
    }
  });

  app.get("/api/pool/gear/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const gear = await storage.getPoolGearItem(id);
      if (!gear || !gear.isActive) {
        return res.status(404).json({ message: "Gear not found" });
      }
      res.json(gear);
    } catch (error) {
      console.error("Error fetching pool gear:", error);
      res.status(500).json({ message: "Failed to fetch pool gear" });
    }
  });
  
  // Admin-only gear management endpoints
  app.get("/api/pool/admin/gear", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const gear = await storage.getPoolGear();
      res.json(gear);
    } catch (error) {
      console.error("Error fetching pool gear:", error);
      res.status(500).json({ message: "Failed to fetch pool gear" });
    }
  });

  app.post("/api/pool/gear", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const data = insertPoolGearSchema.parse(req.body);
      const gear = await storage.createPoolGear(data);
      res.status(201).json(gear);
    } catch (error) {
      console.error("Error creating pool gear:", error);
      res.status(500).json({ message: "Failed to create pool gear" });
    }
  });

  app.patch("/api/pool/gear/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updatePoolGear(id, req.body);
      if (!updated) {
        return res.status(404).json({ message: "Gear not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating pool gear:", error);
      res.status(500).json({ message: "Failed to update pool gear" });
    }
  });

  app.delete("/api/pool/gear/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deletePoolGear(id);
      if (!deleted) {
        return res.status(404).json({ message: "Gear not found" });
      }
      res.json({ message: "Gear deleted successfully" });
    } catch (error) {
      console.error("Error deleting pool gear:", error);
      res.status(500).json({ message: "Failed to delete pool gear" });
    }
  });

  // ============================================
  // FISH DATA ROUTES - Fish (Require Authentication)
  // ============================================
  
  app.get("/api/pool/fish", requireAuth, async (req: Request, res: Response) => {
    try {
      const fish = await storage.getPoolFish();
      res.json(fish.filter(f => f.isActive));
    } catch (error) {
      console.error("Error fetching pool fish:", error);
      res.status(500).json({ message: "Failed to fetch pool fish" });
    }
  });

  app.get("/api/pool/fish/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const fish = await storage.getPoolFishItem(id);
      if (!fish || !fish.isActive) {
        return res.status(404).json({ message: "Fish not found" });
      }
      res.json(fish);
    } catch (error) {
      console.error("Error fetching pool fish:", error);
      res.status(500).json({ message: "Failed to fetch pool fish" });
    }
  });
  
  // Admin-only fish management endpoints
  app.get("/api/pool/admin/fish", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const fish = await storage.getPoolFish();
      res.json(fish);
    } catch (error) {
      console.error("Error fetching pool fish:", error);
      res.status(500).json({ message: "Failed to fetch pool fish" });
    }
  });

  app.post("/api/pool/fish", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const data = insertPoolFishSchema.parse(req.body);
      const fish = await storage.createPoolFish(data);
      res.status(201).json(fish);
    } catch (error) {
      console.error("Error creating pool fish:", error);
      res.status(500).json({ message: "Failed to create pool fish" });
    }
  });

  app.patch("/api/pool/fish/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updatePoolFish(id, req.body);
      if (!updated) {
        return res.status(404).json({ message: "Fish not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating pool fish:", error);
      res.status(500).json({ message: "Failed to update pool fish" });
    }
  });

  app.delete("/api/pool/fish/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deletePoolFish(id);
      if (!deleted) {
        return res.status(404).json({ message: "Fish not found" });
      }
      res.json({ message: "Fish deleted successfully" });
    } catch (error) {
      console.error("Error deleting pool fish:", error);
      res.status(500).json({ message: "Failed to delete pool fish" });
    }
  });

  // ============================================
  // ADMIN ROUTES - Quest Templates CRUD
  // ============================================
  
  app.get("/api/pool/quest-templates", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const templates = await storage.getPoolQuestTemplates();
      res.json(templates);
    } catch (error) {
      console.error("Error fetching pool quest templates:", error);
      res.status(500).json({ message: "Failed to fetch pool quest templates" });
    }
  });

  app.get("/api/pool/quest-templates/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const template = await storage.getPoolQuestTemplate(id);
      if (!template) {
        return res.status(404).json({ message: "Quest template not found" });
      }
      res.json(template);
    } catch (error) {
      console.error("Error fetching pool quest template:", error);
      res.status(500).json({ message: "Failed to fetch pool quest template" });
    }
  });

  app.post("/api/pool/quest-templates", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const data = insertPoolQuestTemplateSchema.parse(req.body);
      const template = await storage.createPoolQuestTemplate(data);
      res.status(201).json(template);
    } catch (error) {
      console.error("Error creating pool quest template:", error);
      res.status(500).json({ message: "Failed to create pool quest template" });
    }
  });

  app.patch("/api/pool/quest-templates/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const updated = await storage.updatePoolQuestTemplate(id, req.body);
      if (!updated) {
        return res.status(404).json({ message: "Quest template not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating pool quest template:", error);
      res.status(500).json({ message: "Failed to update pool quest template" });
    }
  });

  app.delete("/api/pool/quest-templates/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deletePoolQuestTemplate(id);
      if (!deleted) {
        return res.status(404).json({ message: "Quest template not found" });
      }
      res.json({ message: "Quest template deleted successfully" });
    } catch (error) {
      console.error("Error deleting pool quest template:", error);
      res.status(500).json({ message: "Failed to delete pool quest template" });
    }
  });

  // ============================================
  // PLAYER ROUTES - Game State
  // ============================================
  
  app.get("/api/pool/player", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const [user, playerRods, playerBaits, playerGear, recentCatches, fishCollection, roster] = await Promise.all([
        storage.getAuthUser(userId),
        storage.getPlayerRods(userId),
        storage.getPlayerBaits(userId),
        storage.getPlayerPoolGear(userId),
        storage.getPoolCatches(userId, 10),
        storage.getPlayerFishCollection(userId),
        storage.getTeamRoster(userId),
      ]);

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Gather character IDs from roster (non-null slots)
      const rosterCharacterIds = roster.map(r => r.characterId).filter((id): id is number => id !== null);

      // Fetch character details for roster members
      const rosterCharacters: Array<{ characterId: number; name: string; className: string; portrait: string | null }> = [];
      for (const charId of rosterCharacterIds) {
        const char = await storage.getCharacter(charId);
        if (char) {
          rosterCharacters.push({
            characterId: char.id,
            name: char.name,
            className: char.class || 'Unknown',
            portrait: char.portrait || null,
          });
        }
      }

      // Resolve active fisher character details
      let activeFisher: { characterId: number; name: string; className: string; portrait: string | null } | null = null;
      if (user.activeFisherCharacterId) {
        const onRoster = rosterCharacters.find(c => c.characterId === user.activeFisherCharacterId);
        if (onRoster) {
          activeFisher = onRoster;
        } else {
          // Character was removed from roster — clear it silently
          await storage.setActiveFisher(userId, null);
        }
      }

      // Bait is now per-type — show the equipped bait's quantity
      const equippedBaitEntry = playerBaits.find(b => b.isEquipped);
      const baitCount = equippedBaitEntry?.quantity ?? 0;

      res.json({
        player: {
          id: user.id,
          username: user.username,
          level: user.level,
          xp: user.xp,
          gold: user.gold,
          bait: baitCount,
          upgradePoints: user.upgradePoints,
          pityCounter: user.pityCounter,
          totalGoldEarned: user.totalGoldEarned,
          totalXpEarned: user.totalXpEarned,
          totalCasts: user.totalCasts,
          activeFisherCharacterId: user.activeFisherCharacterId ?? null,
        },
        equipment: {
          rods: playerRods,
          baits: playerBaits,
          gear: playerGear,
        },
        recentCatches,
        fishCollection,
        activeFisher,
        rosterCharacters,
      });
    } catch (error) {
      console.error("Error fetching player state:", error);
      res.status(500).json({ message: "Failed to fetch player state" });
    }
  });

  // GET /api/pool/fisher - Get the active fisher for the current user (lightweight)
  app.get("/api/pool/fisher", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const user = await storage.getAuthUser(userId);
      if (!user || !user.activeFisherCharacterId) {
        return res.json({ activeFisher: null });
      }
      const char = await storage.getCharacter(user.activeFisherCharacterId);
      if (!char) {
        return res.json({ activeFisher: null });
      }
      res.json({
        activeFisher: {
          characterId: char.id,
          name: char.name,
          className: char.class || 'Unknown',
          portrait: char.portrait || null,
        }
      });
    } catch (error) {
      console.error("Error fetching active fisher:", error);
      res.status(500).json({ message: "Failed to fetch active fisher" });
    }
  });

  // POST /api/pool/fisher - Set or clear the active fisher character
  app.post("/api/pool/fisher", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const { characterId } = req.body as { characterId: number | null };

      if (characterId === null || characterId === undefined) {
        await storage.setActiveFisher(userId, null);
        return res.json({ activeFisher: null });
      }

      if (typeof characterId !== 'number' || !Number.isInteger(characterId)) {
        return res.status(400).json({ message: "Invalid characterId" });
      }

      // Validate character is on the user's roster
      const roster = await storage.getTeamRoster(userId);
      const onRoster = roster.some(r => r.characterId === characterId);
      if (!onRoster) {
        return res.status(400).json({ message: "Character is not on your roster" });
      }

      await storage.setActiveFisher(userId, characterId);

      const char = await storage.getCharacter(characterId);
      const activeFisher = char ? {
        characterId: char.id,
        name: char.name,
        className: char.class || 'Unknown',
        portrait: char.portrait || null,
      } : null;

      res.json({ activeFisher });
    } catch (error) {
      console.error("Error setting active fisher:", error);
      res.status(500).json({ message: "Failed to set active fisher" });
    }
  });

  // ============================================
  // PLAYER ROUTES - Fishing (Cast)
  // ============================================
  
  app.post("/api/pool/cast", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const user = await storage.getAuthUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Check equipped bait quantity (per-type inventory)
      const playerBaitsForCast = await storage.getPlayerBaits(userId);
      const equippedBaitForCast = playerBaitsForCast.find(b => b.isEquipped);
      if (!equippedBaitForCast || equippedBaitForCast.quantity < 1) {
        return res.status(400).json({ message: "No bait remaining" });
      }

      // Get config values
      const configValues = await storage.getPoolConfig();
      const getConfigValue = (key: string, defaultVal: number) => {
        const config = configValues.find(c => c.key === key);
        return config ? parseFloat(config.value) : defaultVal;
      };
      
      const baseFishChance = getConfigValue('base_fish_chance', 30);
      const baseGoldChance = getConfigValue('base_gold_chance', 25);
      const baseXpChance = getConfigValue('base_xp_chance', 25);
      const baseGearChance = getConfigValue('base_gear_chance', 20);
      const pityThreshold = getConfigValue('pity_threshold', 10);
      const pityBonusPerCast = getConfigValue('pity_bonus_per_cast', 5);
      const baseXpPerCast = getConfigValue('base_xp_per_cast', 2);
      const xpPerLevelBonus = getConfigValue('xp_per_level_bonus', 0.3);
      
      const getConfigString = (key: string): string | null => {
        const config = configValues.find(c => c.key === key);
        return config ? config.value : null;
      };
      const fishLootTableId = getConfigString('fish_loot_table_id') ? parseInt(getConfigString('fish_loot_table_id')!) : null;
      const gearLootTableId = getConfigString('gear_loot_table_id') ? parseInt(getConfigString('gear_loot_table_id')!) : null;
      
      // Get equipped items and calculate bonuses (reuse playerBaitsForCast already fetched above)
      const playerRods = await storage.getPlayerRods(userId);
      const playerGear = await storage.getPlayerPoolGear(userId);
      
      const equippedRod = playerRods.find(r => r.isEquipped);
      const equippedBait = equippedBaitForCast; // already fetched, has quantity check
      const equippedGearItems = playerGear.filter(g => g.isEquipped);
      
      let fishBonus = 0, goldBonus = 0, xpBonus = 0, gearBonus = 0;
      
      // Get rod bonuses
      if (equippedRod) {
        const rod = await storage.getPoolRod(equippedRod.rodId);
        if (rod) {
          fishBonus += rod.fishBonus + (equippedRod.upgradeLevel * 2);
          goldBonus += rod.goldBonus + (equippedRod.upgradeLevel * 2);
          xpBonus += rod.xpBonus + (equippedRod.upgradeLevel * 2);
          gearBonus += rod.gearBonus + (equippedRod.upgradeLevel * 1);
        }
      }
      
      // Get bait bonuses
      if (equippedBait) {
        const bait = await storage.getPoolBait(equippedBait.baitId);
        if (bait) {
          fishBonus += bait.fishBonus + (equippedBait.upgradeLevel * 2);
          goldBonus += bait.goldBonus + (equippedBait.upgradeLevel * 2);
          xpBonus += bait.xpBonus + (equippedBait.upgradeLevel * 2);
          gearBonus += bait.gearBonus + (equippedBait.upgradeLevel * 1);
        }
      }
      
      // Get gear bonuses
      for (const pg of equippedGearItems) {
        const gear = await storage.getPoolGearItem(pg.gearId);
        if (gear) {
          fishBonus += gear.fishBonus + (pg.upgradeLevel * 2);
          goldBonus += gear.goldBonus + (pg.upgradeLevel * 2);
          xpBonus += gear.xpBonus + (pg.upgradeLevel * 2);
          gearBonus += gear.gearBonus + (pg.upgradeLevel * 1);
        }
      }
      
      // Apply pity bonus
      const pityBonus = user.pityCounter >= pityThreshold 
        ? (user.pityCounter - pityThreshold + 1) * pityBonusPerCast 
        : 0;
      
      // Calculate final probabilities
      const fishChance = baseFishChance + fishBonus;
      const goldChance = baseGoldChance + goldBonus;
      const xpChance = baseXpChance + xpBonus;
      const gearChance = baseGearChance + gearBonus + pityBonus;
      
      const total = fishChance + goldChance + xpChance + gearChance;
      const roll = Math.random() * total;
      
      let catchType: 'fish' | 'gold' | 'xp' | 'gear';
      let catchResult: any = {};
      let newPityCounter = user.pityCounter;
      
      if (roll < gearChance) {
        catchType = 'gear';
        newPityCounter = 0;
        
        let usedLootTable = false;
        if (gearLootTableId && gearLootTableId > 0) {
          const lootTableData = await storage.getLootTableWithRewards(gearLootTableId);
          if (lootTableData && lootTableData.rewards && lootTableData.rewards.length > 0) {
            const totalWeight = lootTableData.rewards.reduce((sum: number, entry: any) => sum + (parseFloat(entry.dropChance) || 1), 0);
            let random = Math.random() * totalWeight;
            for (const entry of lootTableData.rewards) {
              random -= parseFloat(entry.dropChance as any) || 1;
              if (random <= 0) {
                const reward = entry.reward;
                if (reward) {
                  const rewardService = new RewardDistributionService(storage);
                  const result = await rewardService.distributeReward(userId, reward, entry.quantity || 1);
                  catchResult = { 
                    lootTableReward: true,
                    rewardDescription: result.rewardDescription,
                    rewardType: reward.type,
                    rewardName: reward.name,
                    rewardId: reward.id,
                    quantity: entry.quantity || 1,
                  };
                  usedLootTable = true;
                }
                break;
              }
            }
          }
        }
        if (!usedLootTable) {
          const activeGear = await storage.getPoolGear();
          const gearItems = activeGear.filter(g => g.isActive);
          if (gearItems.length > 0) {
            const randomGear = gearItems[Math.floor(Math.random() * gearItems.length)];
            await storage.addPlayerPoolGear({
              playerId: userId,
              gearId: randomGear.id,
              isEquipped: false,
              upgradeLevel: 0,
            });
            catchResult = { gear: randomGear };
          }
        }
      } else if (roll < gearChance + fishChance) {
        catchType = 'fish';
        newPityCounter++;
        
        let usedFishLootTable = false;
        if (fishLootTableId && fishLootTableId > 0) {
          const lootTableData = await storage.getLootTableWithRewards(fishLootTableId);
          if (lootTableData && lootTableData.rewards && lootTableData.rewards.length > 0) {
            const totalWeight = lootTableData.rewards.reduce((sum: number, entry: any) => sum + (parseFloat(entry.dropChance) || 1), 0);
            let random = Math.random() * totalWeight;
            for (const entry of lootTableData.rewards) {
              random -= parseFloat(entry.dropChance as any) || 1;
              if (random <= 0) {
                const reward = entry.reward;
                if (reward) {
                  const rewardService = new RewardDistributionService(storage);
                  const result = await rewardService.distributeReward(userId, reward, entry.quantity || 1);
                  catchResult = { 
                    lootTableReward: true,
                    rewardDescription: result.rewardDescription,
                    rewardType: reward.type,
                    rewardName: reward.name,
                    rewardId: reward.id,
                    quantity: entry.quantity || 1,
                  };
                  usedFishLootTable = true;
                }
                break;
              }
            }
          }
        }
        if (!usedFishLootTable) {
          const activeFish = await storage.getPoolFish();
          const fishItems = activeFish.filter(f => f.isActive);
          if (fishItems.length > 0) {
            const rarityWeights: Record<string, number> = {
              common: 100, uncommon: 50, rare: 25, epic: 10, legendary: 3, radiant: 1
            };
            const weightedFish = fishItems.flatMap(f => 
              Array(rarityWeights[f.rarity] || 1).fill(f)
            );
            const randomFish = weightedFish[Math.floor(Math.random() * weightedFish.length)];
            
            await storage.addOrUpdatePlayerFish(userId, randomFish.id);
            await storage.updateUserGold(userId, randomFish.goldValue);
            
            catchResult = { fish: randomFish, goldEarned: randomFish.goldValue };
          }
        }
      } else if (roll < gearChance + fishChance + goldChance) {
        catchType = 'gold';
        newPityCounter++;
        
        const goldAmount = Math.floor(5 + Math.random() * 20 + (user.level * 2));
        await storage.updateUserGold(userId, goldAmount);
        catchResult = { goldAmount };
      } else {
        catchType = 'xp';
        newPityCounter++;
        
        const xpAmount = Math.floor(10 + Math.random() * 30 + (user.level * 3));
        await storage.awardUserXp(userId, xpAmount);
        catchResult = { xpAmount };
      }
      
      // Calculate base XP earned from casting
      const castXp = Math.floor(baseXpPerCast + (user.level * xpPerLevelBonus));
      const xpResult = await storage.awardUserXp(userId, castXp);
      
      // Deduct 1 from the equipped bait's per-type quantity
      await storage.updatePlayerBaitQuantity(userId, equippedBaitForCast.baitId, -1);

      // Update player stats
      await storage.updateAuthUser(userId, {
        pityCounter: newPityCounter,
        totalCasts: user.totalCasts + 1,
        totalGoldEarned: catchType === 'gold' 
          ? user.totalGoldEarned + (catchResult.goldAmount || 0) 
          : catchType === 'fish' 
            ? user.totalGoldEarned + (catchResult.goldEarned || 0)
            : user.totalGoldEarned,
        totalXpEarned: user.totalXpEarned + castXp + (catchType === 'xp' ? catchResult.xpAmount || 0 : 0),
      });
      
      // Record catch
      await storage.createPoolCatch({
        playerId: userId,
        catchType,
        itemId: catchResult.lootTableReward ? (catchResult.rewardId || null) : (catchResult.fish?.id || catchResult.gear?.id || null),
        amount: catchResult.lootTableReward ? (catchResult.quantity || 1) : (catchResult.goldAmount || catchResult.xpAmount || 1),
      });
      
      const updatedUser = await storage.getAuthUser(userId);
      
      res.json({
        catchType,
        result: catchResult,
        castXp,
        leveledUp: xpResult.leveledUp,
        newLevel: xpResult.newLevel,
        player: {
          bait: updatedUser!.bait,
          gold: updatedUser!.gold,
          xp: updatedUser!.xp,
          level: updatedUser!.level,
          pityCounter: newPityCounter,
          totalCasts: updatedUser!.totalCasts,
        },
        probabilities: {
          fish: fishChance,
          gold: goldChance,
          xp: xpChance,
          gear: gearChance,
        },
      });
    } catch (error) {
      console.error("Error casting:", error);
      res.status(500).json({ message: "Failed to cast" });
    }
  });

  // ============================================
  // PLAYER ROUTES - Equipment Management
  // ============================================
  
  app.post("/api/pool/equip/rod/:rodId", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const rodId = parseInt(req.params.rodId);
      await storage.equipPlayerRod(userId, rodId);
      res.json({ message: "Rod equipped" });
    } catch (error) {
      console.error("Error equipping rod:", error);
      res.status(500).json({ message: "Failed to equip rod" });
    }
  });

  app.post("/api/pool/equip/bait/:baitId", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const baitId = parseInt(req.params.baitId);
      await storage.equipPlayerBait(userId, baitId);
      res.json({ message: "Bait equipped" });
    } catch (error) {
      console.error("Error equipping bait:", error);
      res.status(500).json({ message: "Failed to equip bait" });
    }
  });

  app.post("/api/pool/equip/gear/:gearId/:slot", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const gearId = parseInt(req.params.gearId);
      const slot = parseInt(req.params.slot);
      if (slot < 0 || slot > 2) {
        return res.status(400).json({ message: "Invalid slot (must be 0-2)" });
      }
      await storage.equipPlayerPoolGear(userId, gearId, slot);
      res.json({ message: "Gear equipped" });
    } catch (error) {
      console.error("Error equipping gear:", error);
      res.status(500).json({ message: "Failed to equip gear" });
    }
  });

  app.post("/api/pool/unequip/gear/:slot", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const slot = parseInt(req.params.slot);
      await storage.unequipPlayerPoolGear(userId, slot);
      res.json({ message: "Gear unequipped" });
    } catch (error) {
      console.error("Error unequipping gear:", error);
      res.status(500).json({ message: "Failed to unequip gear" });
    }
  });

  // ============================================
  // PLAYER ROUTES - Shop
  // ============================================
  
  app.post("/api/pool/shop/buy/rod/:rodId", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const rodId = parseInt(req.params.rodId);
      
      const user = await storage.getAuthUser(userId);
      const rod = await storage.getPoolRod(rodId);
      
      if (!rod || !rod.isActive) {
        return res.status(404).json({ message: "Rod not found or not available" });
      }
      
      if (user!.gold < rod.price) {
        return res.status(400).json({ message: "Not enough gold" });
      }
      
      // Check if player already owns this rod
      const playerRods = await storage.getPlayerRods(userId);
      if (playerRods.some(pr => pr.rodId === rodId)) {
        return res.status(400).json({ message: "You already own this rod" });
      }
      
      await storage.updateUserGold(userId, -rod.price);
      await storage.addPlayerRod({
        playerId: userId,
        rodId,
        isEquipped: false,
        upgradeLevel: 0,
      });
      
      const updatedUser = await storage.getAuthUser(userId);
      res.json({ 
        message: "Rod purchased", 
        rod,
        gold: updatedUser!.gold,
      });
    } catch (error) {
      console.error("Error buying rod:", error);
      res.status(500).json({ message: "Failed to buy rod" });
    }
  });

  app.post("/api/pool/shop/buy/bait/:baitId", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const baitId = parseInt(req.params.baitId);
      const quantity = parseInt(req.body.quantity) || 1;
      
      const user = await storage.getAuthUser(userId);
      const bait = await storage.getPoolBait(baitId);
      
      if (!bait || !bait.isActive) {
        return res.status(404).json({ message: "Bait not found or not available" });
      }
      
      const totalCost = bait.price * quantity;
      if (user!.gold < totalCost) {
        return res.status(400).json({ message: "Not enough gold" });
      }
      
      await storage.updateUserGold(userId, -totalCost);

      // Check if player already has this bait type; if not, add it first
      const playerBaits = await storage.getPlayerBaits(userId);
      const existingEntry = playerBaits.find(pb => pb.baitId === baitId);
      if (!existingEntry) {
        await storage.addPlayerBait({
          playerId: userId,
          baitId,
          isEquipped: false,
          upgradeLevel: 0,
          quantity,
        });
      } else {
        // Increment the per-type quantity
        await storage.updatePlayerBaitQuantity(userId, baitId, quantity);
      }

      // Fetch updated bait entry to return quantity
      const updatedBaits = await storage.getPlayerBaits(userId);
      const updatedEntry = updatedBaits.find(pb => pb.baitId === baitId);
      const updatedUser = await storage.getAuthUser(userId);
      res.json({ 
        message: "Bait purchased", 
        bait,
        quantity,
        gold: updatedUser!.gold,
        baitQuantity: updatedEntry?.quantity ?? quantity,
      });
    } catch (error) {
      console.error("Error buying bait:", error);
      res.status(500).json({ message: "Failed to buy bait" });
    }
  });

  // ============================================
  // PLAYER ROUTES - Leaderboard
  // ============================================
  
  app.get("/api/pool/leaderboard", async (req: Request, res: Response) => {
    try {
      const sortBy = (req.query.sortBy as 'xp' | 'gold') || 'xp';
      const limit = parseInt(req.query.limit as string) || 10;
      
      const leaderboard = await storage.getPoolLeaderboard(sortBy, limit);
      res.json(leaderboard.map(u => ({
        id: u.id,
        username: u.username,
        level: u.level,
        totalXpEarned: u.totalXpEarned,
        totalGoldEarned: u.totalGoldEarned,
        totalCasts: u.totalCasts,
      })));
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch leaderboard" });
    }
  });

  // ============================================
  // PLAYER ROUTES - Daily Quests
  // ============================================
  
  app.get("/api/pool/quests", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const quests = await storage.getPlayerDailyQuests(userId);
      
      // Enrich with template data
      const enrichedQuests = await Promise.all(quests.map(async q => {
        const template = await storage.getPoolQuestTemplate(q.templateId);
        return { ...q, template };
      }));
      
      res.json(enrichedQuests);
    } catch (error) {
      console.error("Error fetching daily quests:", error);
      res.status(500).json({ message: "Failed to fetch daily quests" });
    }
  });

  app.post("/api/pool/quests/claim/:questId", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const questId = parseInt(req.params.questId);
      
      const quests = await storage.getPlayerDailyQuests(userId);
      const quest = quests.find(q => q.id === questId);
      
      if (!quest) {
        return res.status(404).json({ message: "Quest not found" });
      }
      
      if (!quest.isCompleted) {
        return res.status(400).json({ message: "Quest not completed" });
      }
      
      if (quest.isClaimed) {
        return res.status(400).json({ message: "Quest already claimed" });
      }
      
      const template = await storage.getPoolQuestTemplate(quest.templateId);
      if (!template) {
        return res.status(404).json({ message: "Quest template not found" });
      }
      
      // Award reward
      switch (template.rewardType) {
        case 'gold':
          await storage.updateUserGold(userId, template.rewardAmount);
          break;
        case 'bait':
          const user = await storage.getAuthUser(userId);
          await storage.updateAuthUser(userId, { bait: user!.bait + template.rewardAmount });
          break;
        case 'xp':
          await storage.awardUserXp(userId, template.rewardAmount);
          break;
      }
      
      await storage.claimDailyQuest(questId);
      
      const updatedUser = await storage.getAuthUser(userId);
      res.json({
        message: "Quest reward claimed",
        rewardType: template.rewardType,
        rewardAmount: template.rewardAmount,
        player: {
          gold: updatedUser!.gold,
          bait: updatedUser!.bait,
          xp: updatedUser!.xp,
          level: updatedUser!.level,
        },
      });
    } catch (error) {
      console.error("Error claiming quest:", error);
      res.status(500).json({ message: "Failed to claim quest" });
    }
  });

  // ============================================
  // PLAYER ROUTES - Current Probabilities
  // ============================================
  
  app.get("/api/pool/probabilities", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const user = await storage.getAuthUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const configValues = await storage.getPoolConfig();
      const getConfigValue = (key: string, defaultVal: number) => {
        const config = configValues.find(c => c.key === key);
        return config ? parseFloat(config.value) : defaultVal;
      };
      
      const baseFishChance = getConfigValue('base_fish_chance', 30);
      const baseGoldChance = getConfigValue('base_gold_chance', 25);
      const baseXpChance = getConfigValue('base_xp_chance', 25);
      const baseGearChance = getConfigValue('base_gear_chance', 20);
      const pityThreshold = getConfigValue('pity_threshold', 10);
      const pityBonusPerCast = getConfigValue('pity_bonus_per_cast', 5);
      
      const playerRods = await storage.getPlayerRods(userId);
      const playerBaits = await storage.getPlayerBaits(userId);
      const playerGear = await storage.getPlayerPoolGear(userId);
      
      const equippedRod = playerRods.find(r => r.isEquipped);
      const equippedBait = playerBaits.find(b => b.isEquipped);
      const equippedGearItems = playerGear.filter(g => g.isEquipped);
      
      let fishBonus = 0, goldBonus = 0, xpBonus = 0, gearBonus = 0;
      
      if (equippedRod) {
        const rod = await storage.getPoolRod(equippedRod.rodId);
        if (rod) {
          fishBonus += rod.fishBonus + (equippedRod.upgradeLevel * 2);
          goldBonus += rod.goldBonus + (equippedRod.upgradeLevel * 2);
          xpBonus += rod.xpBonus + (equippedRod.upgradeLevel * 2);
          gearBonus += rod.gearBonus + (equippedRod.upgradeLevel * 1);
        }
      }
      
      if (equippedBait) {
        const bait = await storage.getPoolBait(equippedBait.baitId);
        if (bait) {
          fishBonus += bait.fishBonus + (equippedBait.upgradeLevel * 2);
          goldBonus += bait.goldBonus + (equippedBait.upgradeLevel * 2);
          xpBonus += bait.xpBonus + (equippedBait.upgradeLevel * 2);
          gearBonus += bait.gearBonus + (equippedBait.upgradeLevel * 1);
        }
      }
      
      for (const pg of equippedGearItems) {
        const gear = await storage.getPoolGearItem(pg.gearId);
        if (gear) {
          fishBonus += gear.fishBonus + (pg.upgradeLevel * 2);
          goldBonus += gear.goldBonus + (pg.upgradeLevel * 2);
          xpBonus += gear.xpBonus + (pg.upgradeLevel * 2);
          gearBonus += gear.gearBonus + (pg.upgradeLevel * 1);
        }
      }
      
      const pityBonus = user.pityCounter >= pityThreshold 
        ? (user.pityCounter - pityThreshold + 1) * pityBonusPerCast 
        : 0;
      
      const fishChance = baseFishChance + fishBonus;
      const goldChance = baseGoldChance + goldBonus;
      const xpChance = baseXpChance + xpBonus;
      const gearChance = baseGearChance + gearBonus + pityBonus;
      const total = fishChance + goldChance + xpChance + gearChance;
      
      res.json({
        base: {
          fish: baseFishChance,
          gold: baseGoldChance,
          xp: baseXpChance,
          gear: baseGearChance,
        },
        bonuses: {
          fish: fishBonus,
          gold: goldBonus,
          xp: xpBonus,
          gear: gearBonus,
          pity: pityBonus,
        },
        final: {
          fish: fishChance,
          gold: goldChance,
          xp: xpChance,
          gear: gearChance,
        },
        percentages: {
          fish: Math.round((fishChance / total) * 100),
          gold: Math.round((goldChance / total) * 100),
          xp: Math.round((xpChance / total) * 100),
          gear: Math.round((gearChance / total) * 100),
        },
        pityCounter: user.pityCounter,
        pityThreshold,
      });
    } catch (error) {
      console.error("Error fetching probabilities:", error);
      res.status(500).json({ message: "Failed to fetch probabilities" });
    }
  });
}
