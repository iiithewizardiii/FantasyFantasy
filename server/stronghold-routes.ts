import type { Express, Request, Response, NextFunction } from "express";
import { strongholdV2Storage } from "./stronghold-storage";
import { storage } from "./storage";
import { db } from "./db";
import { characters, teamRoster } from "@shared/schema";
import { eq, and, inArray } from "drizzle-orm";
import { z } from "zod";

const assignSchema = z.object({
  characterId: z.number().optional(),
  isVillager: z.boolean().optional(),
  taskType: z.enum(["gather", "build", "defend"]),
  targetBuildingId: z.number().optional(),
  targetResourceTypeId: z.number().optional(),
});

const buildSchema = z.object({
  buildingTypeId: z.number().int().positive(),
});

const defenseSchema = z.object({
  defenseTypeId: z.number().int().positive(),
  position: z.enum(["north", "south", "east", "west"]).optional(),
});

const defenseAssignSchema = z.object({
  characterId: z.number().int().positive().nullable().optional(),
  villagerCount: z.number().int().min(0).optional(),
});

const renameSchema = z.object({
  name: z.string().min(1).max(100),
});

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

export function registerStrongholdV2Routes(app: Express) {

  // ============================================================
  // ADMIN CMS ROUTES
  // ============================================================

  // --- Resource Types ---
  app.get("/api/sh/resource-types", requireAuth, async (_req, res) => {
    try {
      const types = await strongholdV2Storage.getShResourceTypes();
      res.json(types);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });
  app.post("/api/sh/resource-types", requireRole("admin"), async (req, res) => {
    try {
      const t = await strongholdV2Storage.createShResourceType(req.body);
      res.status(201).json(t);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });
  app.patch("/api/sh/resource-types/:id", requireRole("admin"), async (req, res) => {
    try {
      const t = await strongholdV2Storage.updateShResourceType(Number(req.params.id), req.body);
      if (!t) return res.status(404).json({ message: "Not found" });
      res.json(t);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });
  app.delete("/api/sh/resource-types/:id", requireRole("admin"), async (req, res) => {
    try {
      await strongholdV2Storage.deleteShResourceType(Number(req.params.id));
      res.json({ success: true });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // --- Building Types ---
  app.get("/api/sh/building-types", requireAuth, async (_req, res) => {
    try {
      const types = await strongholdV2Storage.getShBuildingTypes();
      res.json(types);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });
  app.post("/api/sh/building-types", requireRole("admin"), async (req, res) => {
    try {
      const t = await strongholdV2Storage.createShBuildingType(req.body);
      res.status(201).json(t);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });
  app.patch("/api/sh/building-types/:id", requireRole("admin"), async (req, res) => {
    try {
      const t = await strongholdV2Storage.updateShBuildingType(Number(req.params.id), req.body);
      if (!t) return res.status(404).json({ message: "Not found" });
      res.json(t);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });
  app.delete("/api/sh/building-types/:id", requireRole("admin"), async (req, res) => {
    try {
      await strongholdV2Storage.deleteShBuildingType(Number(req.params.id));
      res.json({ success: true });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // --- Castle Tiers ---
  app.get("/api/sh/castle-tiers", requireAuth, async (_req, res) => {
    try {
      const tiers = await strongholdV2Storage.getShCastleTiers();
      res.json(tiers);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });
  app.post("/api/sh/castle-tiers", requireRole("admin"), async (req, res) => {
    try {
      const t = await strongholdV2Storage.createShCastleTier(req.body);
      res.status(201).json(t);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });
  app.patch("/api/sh/castle-tiers/:id", requireRole("admin"), async (req, res) => {
    try {
      const t = await strongholdV2Storage.updateShCastleTier(Number(req.params.id), req.body);
      if (!t) return res.status(404).json({ message: "Not found" });
      res.json(t);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });
  app.delete("/api/sh/castle-tiers/:id", requireRole("admin"), async (req, res) => {
    try {
      await strongholdV2Storage.deleteShCastleTier(Number(req.params.id));
      res.json({ success: true });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // --- Enemy Factions ---
  app.get("/api/sh/enemy-factions", requireAuth, async (_req, res) => {
    try {
      const factions = await strongholdV2Storage.getShEnemyFactions();
      res.json(factions);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });
  app.post("/api/sh/enemy-factions", requireRole("admin"), async (req, res) => {
    try {
      const f = await strongholdV2Storage.createShEnemyFaction(req.body);
      res.status(201).json(f);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });
  app.patch("/api/sh/enemy-factions/:id", requireRole("admin"), async (req, res) => {
    try {
      const f = await strongholdV2Storage.updateShEnemyFaction(Number(req.params.id), req.body);
      if (!f) return res.status(404).json({ message: "Not found" });
      res.json(f);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });
  app.delete("/api/sh/enemy-factions/:id", requireRole("admin"), async (req, res) => {
    try {
      await strongholdV2Storage.deleteShEnemyFaction(Number(req.params.id));
      res.json({ success: true });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // --- Defense Types ---
  app.get("/api/sh/defense-types", requireAuth, async (_req, res) => {
    try {
      const types = await strongholdV2Storage.getShDefenseTypes();
      res.json(types);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });
  app.post("/api/sh/defense-types", requireRole("admin"), async (req, res) => {
    try {
      const t = await strongholdV2Storage.createShDefenseType(req.body);
      res.status(201).json(t);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });
  app.patch("/api/sh/defense-types/:id", requireRole("admin"), async (req, res) => {
    try {
      const t = await strongholdV2Storage.updateShDefenseType(Number(req.params.id), req.body);
      if (!t) return res.status(404).json({ message: "Not found" });
      res.json(t);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });
  app.delete("/api/sh/defense-types/:id", requireRole("admin"), async (req, res) => {
    try {
      await strongholdV2Storage.deleteShDefenseType(Number(req.params.id));
      res.json({ success: true });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // --- Global Config ---
  app.get("/api/sh/config", requireRole("admin"), async (_req, res) => {
    try {
      const config = await strongholdV2Storage.ensureShConfig();
      res.json(config);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });
  app.patch("/api/sh/config", requireRole("admin"), async (req, res) => {
    try {
      const config = await strongholdV2Storage.updateShConfig(req.body);
      res.json(config);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // ============================================================
  // PLAYER ROUTES
  // ============================================================

  // --- Get full stronghold state ---
  app.get("/api/sh/state", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const stronghold = await strongholdV2Storage.ensurePlayerStronghold(user.id);
      const resources = await strongholdV2Storage.getPlayerResources(user.id);
      const buildings = await strongholdV2Storage.getPlayerBuildings(user.id);
      const assignments = await strongholdV2Storage.getActiveAssignments(user.id);
      const defenses = await strongholdV2Storage.getPlayerDefenses(user.id);
      const activeSiege = await strongholdV2Storage.getActiveSiege(user.id);
      const events = await strongholdV2Storage.getShEvents(user.id, 20);

      const resourceTypes = await strongholdV2Storage.getShResourceTypes();
      const buildingTypes = await strongholdV2Storage.getShBuildingTypes();
      const castleTiers = await strongholdV2Storage.getShCastleTiers();
      const defenseTypes = await strongholdV2Storage.getShDefenseTypes();

      // For resources with a linked crafting material, use inventory as source of truth
      const linkedRTs = resourceTypes.filter(rt => rt.craftingMaterialId);
      if (linkedRTs.length > 0) {
        const invItems = await storage.getInventoryByUserId(user.id);
        for (const rt of linkedRTs) {
          const invItem = invItems.find(i => i.itemType === 'craftingMaterial' && i.itemId === rt.craftingMaterialId);
          const invQty = invItem ? invItem.quantity : 0;
          const existingIdx = resources.findIndex(r => r.resourceTypeId === rt.id);
          if (existingIdx >= 0) {
            (resources[existingIdx] as any).amount = String(invQty);
          } else {
            resources.push({ id: -(rt.id), userId: user.id, resourceTypeId: rt.id, amount: String(invQty) } as any);
          }
        }
      }

      const now = Math.floor(Date.now() / 1000);
      const completedBuildings: number[] = [];
      for (const b of buildings) {
        if (b.isConstructing && b.constructionEndsAt && b.constructionEndsAt <= now) {
          await strongholdV2Storage.updatePlayerBuilding(b.id, {
            isConstructing: false,
            level: b.level + 1,
            constructionStartedAt: null,
            constructionEndsAt: null,
          });
          completedBuildings.push(b.id);
          const bt = buildingTypes.find(bt => bt.id === b.buildingTypeId);
          if (bt) {
            await strongholdV2Storage.addShEvent(user.id, "build_complete", `${bt.name} construction complete! (Level ${b.level + 1})`);
          }
        }
      }

      const updatedBuildings = completedBuildings.length > 0
        ? await strongholdV2Storage.getPlayerBuildings(user.id)
        : buildings;

      const rosterEntries = await db.select().from(teamRoster).where(eq(teamRoster.userId, user.id));
      const charIds = rosterEntries.map(r => r.characterId).filter(Boolean) as number[];
      let rosterCharacters: any[] = [];
      if (charIds.length > 0) {
        rosterCharacters = await db.select().from(characters).where(inArray(characters.id, charIds));
      }

      const assignedCharIds = assignments.filter(a => a.characterId).map(a => a.characterId!);
      const availableCharacters = rosterCharacters.filter(c => !assignedCharIds.includes(c.id));

      const config = await strongholdV2Storage.ensureShConfig();
      let bannerImageUrl: string | null = null;
      if (config.bannerImageId) {
        const img = await storage.getImage(config.bannerImageId);
        if (img) bannerImageUrl = img.imageData;
      }

      res.json({
        stronghold,
        resources,
        buildings: updatedBuildings,
        assignments,
        defenses,
        activeSiege,
        events,
        resourceTypes: resourceTypes.filter(r => r.active),
        buildingTypes: buildingTypes.filter(b => b.active),
        castleTiers,
        defenseTypes: defenseTypes.filter(d => d.active),
        rosterCharacters,
        availableCharacters,
        bannerImageUrl,
      });
    } catch (e: any) {
      console.error("Error fetching stronghold state:", e);
      res.status(500).json({ message: e.message });
    }
  });

  // --- Assign worker to task ---
  app.post("/api/sh/assign", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const parsed = assignSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid input" });
      const { characterId, isVillager, taskType, targetBuildingId, targetResourceTypeId } = parsed.data;

      const stronghold = await strongholdV2Storage.ensurePlayerStronghold(user.id);

      if (isVillager && stronghold.villagersAvailable <= 0) {
        return res.status(400).json({ message: "No available villagers" });
      }

      if (characterId) {
        const activeAssignments = await strongholdV2Storage.getActiveAssignments(user.id);
        if (activeAssignments.some(a => a.characterId === characterId)) {
          return res.status(400).json({ message: "Character already assigned to a task" });
        }
      }

      const config = await strongholdV2Storage.ensureShConfig();
      let durationSeconds = 300;

      if (taskType === "gather" && targetResourceTypeId) {
        const rt = await strongholdV2Storage.getShResourceType(targetResourceTypeId);
        if (rt) durationSeconds = rt.gatherTimeSeconds;

        if (characterId) {
          const [char] = await db.select().from(characters).where(eq(characters.id, characterId));
          if (char) {
            const bonus = parseFloat(String(config.gatherSpeedBonusPerStr)) * char.strength;
            durationSeconds = Math.max(30, Math.floor(durationSeconds * (1 - bonus)));
          }
        }
      } else if (taskType === "build" && targetBuildingId) {
        const bt = await strongholdV2Storage.getShBuildingTypes();
        const pb = await strongholdV2Storage.getPlayerBuildings(user.id);
        const building = pb.find(b => b.id === targetBuildingId);
        if (building) {
          const bType = bt.find(t => t.id === building.buildingTypeId);
          if (bType) durationSeconds = bType.buildTimeSeconds;
        }

        if (characterId) {
          const [char] = await db.select().from(characters).where(eq(characters.id, characterId));
          if (char) {
            const bonus = parseFloat(String(config.buildSpeedBonusPerInt)) * char.intelligence;
            durationSeconds = Math.max(30, Math.floor(durationSeconds * (1 - bonus)));
          }
        }
      } else if (taskType === "defend") {
        durationSeconds = 3600;
      }

      const now = Math.floor(Date.now() / 1000);
      const assignment = await strongholdV2Storage.createAssignment({
        userId: user.id,
        characterId: characterId || null,
        isVillager: isVillager || false,
        taskType,
        targetBuildingId: targetBuildingId || null,
        targetResourceTypeId: targetResourceTypeId || null,
        startedAt: now,
        collectableAt: now + durationSeconds,
        collected: false,
      });

      if (isVillager) {
        await strongholdV2Storage.updatePlayerStronghold(user.id, {
          villagersAvailable: stronghold.villagersAvailable - 1,
        });
      }

      const charName = characterId
        ? (await db.select().from(characters).where(eq(characters.id, characterId)))[0]?.name || "Character"
        : "A villager";
      await strongholdV2Storage.addShEvent(user.id, "assignment", `${charName} assigned to ${taskType}`);

      res.json(assignment);
    } catch (e: any) {
      console.error("Error creating assignment:", e);
      res.status(500).json({ message: e.message });
    }
  });

  // --- Collect completed assignment ---
  app.post("/api/sh/collect/:assignmentId", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const id = Number(req.params.assignmentId);
      const assignments = await strongholdV2Storage.getActiveAssignments(user.id);
      const assignment = assignments.find(a => a.id === id);

      if (!assignment) return res.status(404).json({ message: "Assignment not found" });

      const now = Math.floor(Date.now() / 1000);
      if (now < assignment.collectableAt) {
        return res.status(400).json({ message: "Not yet collectable" });
      }

      if (assignment.taskType === "gather" && assignment.targetResourceTypeId) {
        const rt = await strongholdV2Storage.getShResourceType(assignment.targetResourceTypeId);
        if (rt) {
          let yield_ = rt.baseYield;
          if (assignment.characterId) {
            const [char] = await db.select().from(characters).where(eq(characters.id, assignment.characterId));
            if (char) {
              const config = await strongholdV2Storage.ensureShConfig();
              const bonus = 1 + parseFloat(String(config.characterStatMultiplier)) * char.strength;
              yield_ = Math.floor(yield_ * bonus);
            }
          }
          if (rt.craftingMaterialId) {
            // Inventory is the single source of truth for linked crafting material resources
            await storage.addInventoryItem(user.id, 'craftingMaterial', rt.craftingMaterialId, yield_);
          } else {
            await strongholdV2Storage.addPlayerResource(user.id, rt.id, yield_);
          }
          await strongholdV2Storage.addShEvent(user.id, "gather", `Collected ${yield_} ${rt.name}`);
        }
      }

      await strongholdV2Storage.collectAssignment(id);

      let restarted = false;
      let newAssignment = null;

      if (assignment.taskType === "gather" && assignment.targetResourceTypeId) {
        const config = await strongholdV2Storage.ensureShConfig();
        const rt = await strongholdV2Storage.getShResourceType(assignment.targetResourceTypeId);
        let durationSeconds = rt ? rt.gatherTimeSeconds : 300;

        if (assignment.characterId) {
          const [char] = await db.select().from(characters).where(eq(characters.id, assignment.characterId));
          if (char) {
            const bonus = parseFloat(String(config.gatherSpeedBonusPerStr)) * char.strength;
            durationSeconds = Math.max(30, Math.floor(durationSeconds * (1 - bonus)));
          }
        }

        const restartNow = Math.floor(Date.now() / 1000);
        newAssignment = await strongholdV2Storage.createAssignment({
          userId: user.id,
          characterId: assignment.characterId,
          isVillager: assignment.isVillager,
          taskType: "gather",
          targetBuildingId: null,
          targetResourceTypeId: assignment.targetResourceTypeId,
          startedAt: restartNow,
          collectableAt: restartNow + durationSeconds,
          collected: false,
        });
        restarted = true;
      } else {
        if (assignment.isVillager) {
          const sh = await strongholdV2Storage.getPlayerStronghold(user.id);
          if (sh) {
            await strongholdV2Storage.updatePlayerStronghold(user.id, {
              villagersAvailable: sh.villagersAvailable + 1,
            });
          }
        }
      }

      res.json({ success: true, restarted, newAssignment });
    } catch (e: any) {
      console.error("Error collecting assignment:", e);
      res.status(500).json({ message: e.message });
    }
  });

  // --- Cancel assignment ---
  app.delete("/api/sh/assign/:assignmentId", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const id = Number(req.params.assignmentId);
      const assignments = await strongholdV2Storage.getActiveAssignments(user.id);
      const assignment = assignments.find(a => a.id === id);
      if (!assignment) return res.status(404).json({ message: "Assignment not found" });

      if (assignment.isVillager) {
        const sh = await strongholdV2Storage.getPlayerStronghold(user.id);
        if (sh) {
          await strongholdV2Storage.updatePlayerStronghold(user.id, {
            villagersAvailable: sh.villagersAvailable + 1,
          });
        }
      }

      await strongholdV2Storage.deleteAssignment(id);
      res.json({ success: true });
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // --- Construct a building ---
  app.post("/api/sh/build", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const parsed = buildSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid input" });
      const { buildingTypeId } = parsed.data;

      const stronghold = await strongholdV2Storage.ensurePlayerStronghold(user.id);
      const bt = await strongholdV2Storage.getShBuildingType(buildingTypeId);
      if (!bt) return res.status(404).json({ message: "Building type not found" });

      if (bt.requiredCastleTier > stronghold.castleTier) {
        return res.status(400).json({ message: `Requires Castle Tier ${bt.requiredCastleTier}` });
      }

      const existing = await strongholdV2Storage.getPlayerBuilding(user.id, buildingTypeId);
      if (existing) {
        if (existing.isConstructing) {
          return res.status(400).json({ message: "Already under construction" });
        }
        if (existing.level >= bt.maxLevel) {
          return res.status(400).json({ message: "Already at max level" });
        }
      }

      const costs = (existing ? bt.upgradeCostsJson : bt.costsJson) as Array<{ resourceSlug: string; amount: number }>;
      if (Array.isArray(costs)) {
        const resourceTypes = await strongholdV2Storage.getShResourceTypes();
        const playerResources = await strongholdV2Storage.getPlayerResources(user.id);
        const invItems = await storage.getInventoryByUserId(user.id);

        for (const cost of costs) {
          const rt = resourceTypes.find(r => r.slug === cost.resourceSlug);
          if (!rt) continue;
          let current: number;
          if (rt.craftingMaterialId) {
            const invItem = invItems.find(i => i.itemType === 'craftingMaterial' && i.itemId === rt.craftingMaterialId);
            current = invItem ? invItem.quantity : 0;
          } else {
            const pr = playerResources.find(r => r.resourceTypeId === rt.id);
            current = pr ? parseFloat(String(pr.amount)) : 0;
          }
          if (current < cost.amount) {
            return res.status(400).json({ message: `Not enough ${rt.name} (need ${cost.amount}, have ${Math.floor(current)})` });
          }
        }

        for (const cost of costs) {
          const rt = resourceTypes.find(r => r.slug === cost.resourceSlug);
          if (!rt) continue;
          if (rt.craftingMaterialId) {
            await storage.removeInventoryItem(user.id, 'craftingMaterial', rt.craftingMaterialId, cost.amount);
          } else {
            await strongholdV2Storage.deductPlayerResource(user.id, rt.id, cost.amount);
          }
        }
      }

      const now = Math.floor(Date.now() / 1000);

      if (existing) {
        await strongholdV2Storage.updatePlayerBuilding(existing.id, {
          isConstructing: true,
          constructionStartedAt: now,
          constructionEndsAt: now + bt.buildTimeSeconds,
        });
      } else {
        await strongholdV2Storage.createPlayerBuilding({
          userId: user.id,
          buildingTypeId,
          isConstructing: true,
          constructionStartedAt: now,
          constructionEndsAt: now + bt.buildTimeSeconds,
        });
      }

      await strongholdV2Storage.addShEvent(user.id, "build_start", `Started ${existing ? 'upgrading' : 'building'} ${bt.name}`);
      res.json({ success: true });
    } catch (e: any) {
      console.error("Error constructing building:", e);
      res.status(500).json({ message: e.message });
    }
  });

  // --- Place / build a defense ---
  app.post("/api/sh/defense", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const parsed = defenseSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid input" });
      const { defenseTypeId, position } = parsed.data;

      const dt = await strongholdV2Storage.getShDefenseType(defenseTypeId);
      if (!dt) return res.status(404).json({ message: "Defense type not found" });

      const stronghold = await strongholdV2Storage.ensurePlayerStronghold(user.id);
      if (dt.requiredCastleTier > stronghold.castleTier) {
        return res.status(400).json({ message: `Requires Castle Tier ${dt.requiredCastleTier}` });
      }

      const costs = dt.costsJson as Array<{ resourceSlug: string; amount: number }>;
      if (Array.isArray(costs)) {
        const resourceTypes = await strongholdV2Storage.getShResourceTypes();
        const playerResources = await strongholdV2Storage.getPlayerResources(user.id);
        const invItems = await storage.getInventoryByUserId(user.id);
        for (const cost of costs) {
          const rt = resourceTypes.find(r => r.slug === cost.resourceSlug);
          if (!rt) continue;
          let current: number;
          if (rt.craftingMaterialId) {
            const invItem = invItems.find(i => i.itemType === 'craftingMaterial' && i.itemId === rt.craftingMaterialId);
            current = invItem ? invItem.quantity : 0;
          } else {
            const pr = playerResources.find(r => r.resourceTypeId === rt.id);
            current = pr ? parseFloat(String(pr.amount)) : 0;
          }
          if (current < cost.amount) {
            return res.status(400).json({ message: `Not enough ${rt.name}` });
          }
        }
        for (const cost of costs) {
          const rt = resourceTypes.find(r => r.slug === cost.resourceSlug);
          if (!rt) continue;
          if (rt.craftingMaterialId) {
            await storage.removeInventoryItem(user.id, 'craftingMaterial', rt.craftingMaterialId, cost.amount);
          } else {
            await strongholdV2Storage.deductPlayerResource(user.id, rt.id, cost.amount);
          }
        }
      }

      const defense = await strongholdV2Storage.createPlayerDefense({
        userId: user.id,
        defenseTypeId,
        position: position || "north",
      });

      await strongholdV2Storage.addShEvent(user.id, "defense", `Built ${dt.name} on ${position || 'north'} wall`);
      res.json(defense);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // --- Assign defender to defense ---
  app.patch("/api/sh/defense/:id/assign", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const id = Number(req.params.id);
      const parsed = defenseAssignSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid input" });
      const { characterId, villagerCount } = parsed.data;

      const defenses = await strongholdV2Storage.getPlayerDefenses(user.id);
      const defense = defenses.find(d => d.id === id);
      if (!defense) return res.status(404).json({ message: "Defense not found" });

      const updates: any = {};
      if (characterId !== undefined) updates.assignedCharacterId = characterId;
      if (villagerCount !== undefined) updates.assignedVillagers = villagerCount;

      const updated = await strongholdV2Storage.updatePlayerDefense(id, updates);
      res.json(updated);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // --- Rename castle ---
  app.patch("/api/sh/rename", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const parsed = renameSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid input" });
      const { name } = parsed.data;
      const updated = await strongholdV2Storage.updatePlayerStronghold(user.id, { castleName: name });
      res.json(updated);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // --- Active siege (lightweight, for dashboard) ---
  app.get("/api/sh/siege/active", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const siege = await strongholdV2Storage.getActiveSiege(user.id);
      res.json(siege || null);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // --- Siege history ---
  app.get("/api/sh/sieges", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const history = await strongholdV2Storage.getSiegeHistory(user.id, 20);
      res.json(history);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // --- List pending/active sieges (admin) ---
  app.get("/api/sh/admin/sieges/pending", requireRole("admin"), async (req, res) => {
    try {
      const sieges = await strongholdV2Storage.getPendingSieges();
      res.json(sieges);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // --- Cancel a siege (admin) ---
  app.post("/api/sh/admin/siege/:id/cancel", requireRole("admin"), async (req, res) => {
    try {
      const siegeId = parseInt(req.params.id);
      const updated = await strongholdV2Storage.updateSiege(siegeId, {
        status: "cancelled",
        resolvedAt: Math.floor(Date.now() / 1000),
        outcome: "cancelled",
      });
      if (!updated) return res.status(404).json({ message: "Siege not found" });
      await strongholdV2Storage.addShEvent(updated.userId, "siege_cancelled", "The approaching siege has been called off.");
      res.json(updated);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // --- List all player strongholds (admin) ---
  app.get("/api/sh/admin/strongholds", requireRole("admin"), async (req, res) => {
    try {
      const strongholds = await strongholdV2Storage.getAllPlayerStrongholds();
      res.json(strongholds);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // --- Trigger siege (admin) ---
  app.post("/api/sh/siege/trigger", requireRole("admin"), async (req, res) => {
    try {
      const { userId } = req.body;
      if (!userId) return res.status(400).json({ message: "userId required" });

      const stronghold = await strongholdV2Storage.ensurePlayerStronghold(userId);
      const factions = await strongholdV2Storage.getShEnemyFactions();
      const eligible = factions.filter(f =>
        f.active && f.minSiegeLevel <= (stronghold.siegeLevel + 1) && f.maxSiegeLevel >= (stronghold.siegeLevel + 1)
      );

      if (eligible.length === 0) {
        return res.status(400).json({ message: "No eligible enemy factions for current siege level" });
      }

      const faction = eligible[Math.floor(Math.random() * eligible.length)];
      const config = await strongholdV2Storage.ensureShConfig();
      const now = Math.floor(Date.now() / 1000);
      const warningSeconds = config.siegeWarningMinutes * 60;

      const siege = await strongholdV2Storage.createSiege({
        userId,
        enemyFactionId: faction.id,
        siegeLevel: stronghold.siegeLevel + 1,
        status: "warning",
        warningStartedAt: now,
        siegeStartsAt: now + warningSeconds,
        resolvedAt: null,
        outcome: null,
        battleReportJson: null,
        rewardsJson: null,
        influenceEarned: 0,
        siegeXpEarned: 0,
      });

      await strongholdV2Storage.addShEvent(userId, "siege_warning", `Scouts report ${faction.name} forces approaching!`);
      res.json(siege);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });

  // --- Resolve siege ---
  app.post("/api/sh/siege/:id/resolve", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const siegeId = Number(req.params.id);
      const siegeHistory = await strongholdV2Storage.getSiegeHistory(user.id, 20);
      const siege = siegeHistory.find(s => s.id === siegeId);

      if (!siege) return res.status(404).json({ message: "Siege not found" });
      if (siege.status === "resolved") return res.status(400).json({ message: "Already resolved" });

      const stronghold = await strongholdV2Storage.ensurePlayerStronghold(user.id);
      const defenses = await strongholdV2Storage.getPlayerDefenses(user.id);
      const defenseTypes = await strongholdV2Storage.getShDefenseTypes();
      const config = await strongholdV2Storage.ensureShConfig();

      let totalDefensePower = 0;
      const defenseLog: any[] = [];

      for (const d of defenses) {
        const dt = defenseTypes.find(t => t.id === d.defenseTypeId);
        if (!dt) continue;
        let power = dt.damage * d.level + dt.hp;

        if (d.assignedCharacterId) {
          const [char] = await db.select().from(characters).where(eq(characters.id, d.assignedCharacterId));
          if (char) {
            const conBonus = parseFloat(String(config.defenseBonusPerCon)) * char.constitution;
            const accBonus = parseFloat(String(config.gatherSpeedBonusPerStr)) * char.accuracy;
            power = Math.floor(power * (1 + conBonus + accBonus));
            defenseLog.push({ defense: dt.name, character: char.name, power, bonus: `+${Math.round((conBonus + accBonus) * 100)}%` });
          }
        } else {
          defenseLog.push({ defense: dt.name, character: null, power });
        }
        totalDefensePower += power;
      }

      const siegeLevel = siege.siegeLevel;
      const attackPower = siegeLevel * 50 + siegeLevel * siegeLevel * 5;

      let outcome: string;
      let influenceEarned = 0;
      let siegeXpEarned = 0;
      const xpPerLevel = config.siegeXpPerLevel;

      if (totalDefensePower >= attackPower * 1.5) {
        outcome = "flawless";
        influenceEarned = siegeLevel * 10;
        siegeXpEarned = xpPerLevel * 2;
      } else if (totalDefensePower >= attackPower) {
        outcome = "victory";
        influenceEarned = siegeLevel * 5;
        siegeXpEarned = xpPerLevel;
      } else if (totalDefensePower >= attackPower * 0.5) {
        outcome = "pyrrhic";
        influenceEarned = siegeLevel * 2;
        siegeXpEarned = Math.floor(xpPerLevel * 0.5);
      } else if (totalDefensePower >= attackPower * 0.25) {
        outcome = "defeat";
        influenceEarned = 0;
        siegeXpEarned = Math.floor(xpPerLevel * 0.2);
      } else {
        outcome = "catastrophic";
        influenceEarned = 0;
        siegeXpEarned = 0;
      }

      const now = Math.floor(Date.now() / 1000);
      const goldReward = outcome === "flawless" ? siegeLevel * 50 : outcome === "victory" ? siegeLevel * 25 : siegeLevel * 5;

      await strongholdV2Storage.updateSiege(siegeId, {
        status: "resolved",
        resolvedAt: now,
        outcome,
        battleReportJson: {
          defenses: defenseLog,
          totalDefensePower,
          attackPower,
          siegeLevel,
          phases: ["Approach", "Assault", "Breach", "Last Stand"].map(phase => ({
            name: phase,
            survived: totalDefensePower >= attackPower * (phase === "Last Stand" ? 0.25 : phase === "Breach" ? 0.5 : phase === "Assault" ? 0.75 : 1.0),
          })),
        },
        rewardsJson: { gold: goldReward, influence: influenceEarned },
        influenceEarned,
        siegeXpEarned,
      });

      const newSiegeXp = stronghold.siegeXp + siegeXpEarned;
      const newSiegeLevel = Math.floor(newSiegeXp / xpPerLevel);
      await strongholdV2Storage.updatePlayerStronghold(user.id, {
        influence: stronghold.influence + influenceEarned,
        siegeXp: newSiegeXp,
        siegeLevel: Math.max(stronghold.siegeLevel, newSiegeLevel),
      });

      if (influenceEarned > 0) {
        const currentUser = await storage.getAuthUser(user.id);
        if (currentUser) {
          await storage.updateAuthUser(user.id, { influence: currentUser.influence + influenceEarned });
        }
      }

      const outcomeLabels: Record<string, string> = {
        flawless: "Flawless Victory!",
        victory: "Victory!",
        pyrrhic: "Pyrrhic Victory",
        defeat: "Defeat",
        catastrophic: "Catastrophic Defeat!",
      };

      await strongholdV2Storage.addShEvent(
        user.id, "siege_result",
        `Siege resolved: ${outcomeLabels[outcome]} (Defense: ${totalDefensePower} vs Attack: ${attackPower}) +${goldReward} gold, +${influenceEarned} influence`
      );

      res.json({
        outcome,
        totalDefensePower,
        attackPower,
        influenceEarned,
        siegeXpEarned,
        goldReward,
        battleReport: {
          defenses: defenseLog,
          totalDefensePower,
          attackPower,
        },
      });
    } catch (e: any) {
      console.error("Error resolving siege:", e);
      res.status(500).json({ message: e.message });
    }
  });

  // --- Event feed ---
  app.get("/api/sh/events", requireAuth, async (req, res) => {
    try {
      const user = req.user!;
      const events = await strongholdV2Storage.getShEvents(user.id, 50);
      res.json(events);
    } catch (e: any) { res.status(500).json({ message: e.message }); }
  });
}
