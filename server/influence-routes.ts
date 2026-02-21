import type { Express, Request, Response, NextFunction } from "express";
import { db } from "./db";
import { 
  influenceSystemConfig, 
  influenceAllocations, 
  influenceDarkVeilContributions, 
  influenceBoonDaily,
  authUsers,
  characters
} from "@shared/schema";
import { eq, sql, and, desc } from "drizzle-orm";
import { z } from "zod";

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

function getInfluenceDayKey(resetHour: number, resetMinute: number): string {
  const now = new Date();
  const centralOffset = -6;
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const centralTime = new Date(utcMs + centralOffset * 3600000);
  
  const centralHour = centralTime.getHours();
  const centralMinute = centralTime.getMinutes();
  
  if (centralHour < resetHour || (centralHour === resetHour && centralMinute < resetMinute)) {
    centralTime.setDate(centralTime.getDate() - 1);
  }
  
  const y = centralTime.getFullYear();
  const m = String(centralTime.getMonth() + 1).padStart(2, '0');
  const d = String(centralTime.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPreviousDayKey(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - 1);
  const py = date.getFullYear();
  const pm = String(date.getMonth() + 1).padStart(2, '0');
  const pd = String(date.getDate()).padStart(2, '0');
  return `${py}-${pm}-${pd}`;
}

function getNextResetTimestamp(resetHour: number, resetMinute: number): number {
  const now = new Date();
  const centralOffset = -6;
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const centralTime = new Date(utcMs + centralOffset * 3600000);
  
  const resetToday = new Date(centralTime);
  resetToday.setHours(resetHour, resetMinute, 0, 0);
  
  let nextReset: Date;
  if (centralTime >= resetToday) {
    nextReset = new Date(resetToday);
    nextReset.setDate(nextReset.getDate() + 1);
  } else {
    nextReset = resetToday;
  }
  
  const diffMs = nextReset.getTime() - centralTime.getTime();
  return Date.now() + diffMs;
}

async function getOrCreateConfig() {
  const [config] = await db.select().from(influenceSystemConfig).limit(1);
  if (config) return config;
  const [created] = await db.insert(influenceSystemConfig).values({}).returning();
  return created;
}

export function registerInfluenceRoutes(app: Express) {

  app.get("/api/influence/state", requireAuth, async (req, res) => {
    try {
      const config = await getOrCreateConfig();
      const userId = req.user!.id;
      const userInfluence = req.user!.influence || 0;
      const dayKey = getInfluenceDayKey(config.resetHour, config.resetMinute);
      const previousDayKey = getPreviousDayKey(dayKey);

      const todayAllocations = await db.select({
        total: sql<number>`COALESCE(SUM(${influenceAllocations.amount}), 0)`
      }).from(influenceAllocations)
        .where(and(
          eq(influenceAllocations.userId, userId),
          eq(influenceAllocations.dayKey, dayKey)
        ));

      const usedToday = Number(todayAllocations[0]?.total || 0);
      const remaining = Math.max(0, userInfluence - usedToday);

      const boonToday = await db.select({
        characterId: influenceBoonDaily.characterId,
        totalInfluence: influenceBoonDaily.totalInfluence,
      }).from(influenceBoonDaily)
        .where(eq(influenceBoonDaily.dayKey, dayKey))
        .orderBy(desc(influenceBoonDaily.totalInfluence));

      const yesterdayBoons = await db.select({
        characterId: influenceBoonDaily.characterId,
        totalInfluence: influenceBoonDaily.totalInfluence,
      }).from(influenceBoonDaily)
        .where(eq(influenceBoonDaily.dayKey, previousDayKey))
        .orderBy(desc(influenceBoonDaily.totalInfluence))
        .limit(1);

      let yesterdayWinner = null;
      if (yesterdayBoons.length > 0) {
        const [charData] = await db.select({
          id: characters.id,
          name: characters.name,
        }).from(characters)
          .where(eq(characters.id, yesterdayBoons[0].characterId))
          .limit(1);
        
        if (charData) {
          yesterdayWinner = {
            characterId: charData.id,
            characterName: charData.name,
            totalInfluence: yesterdayBoons[0].totalInfluence,
          };
        }
      }

      const nextReset = getNextResetTimestamp(config.resetHour, config.resetMinute);

      res.json({
        maxInfluence: userInfluence,
        usedToday,
        remaining,
        nextResetTimestamp: nextReset,
        darkVeil: {
          target: config.darkVeilTarget,
          current: config.darkVeilCurrent,
          isOpen: config.darkVeilOpen,
        },
        lore: {
          choice1: config.loreChoice1,
          choice2: config.loreChoice2,
          choice3: config.loreChoice3,
          influence1: config.loreInfluence1,
          influence2: config.loreInfluence2,
          influence3: config.loreInfluence3,
        },
        boons: {
          today: boonToday,
          yesterdayWinner,
        },
      });
    } catch (error) {
      console.error("Error fetching influence state:", error);
      res.status(500).json({ message: "Failed to fetch influence state" });
    }
  });

  const allocateSchema = z.object({
    type: z.enum(["dark_veil", "lore", "boon"]),
    targetId: z.number().int().optional(),
    amount: z.number().int().min(1),
  });

  app.post("/api/influence/allocate", requireAuth, async (req, res) => {
    try {
      const parsed = allocateSchema.parse(req.body);
      const userId = req.user!.id;
      const userInfluence = req.user!.influence || 0;
      const config = await getOrCreateConfig();
      const dayKey = getInfluenceDayKey(config.resetHour, config.resetMinute);

      const todayAllocations = await db.select({
        total: sql<number>`COALESCE(SUM(${influenceAllocations.amount}), 0)`
      }).from(influenceAllocations)
        .where(and(
          eq(influenceAllocations.userId, userId),
          eq(influenceAllocations.dayKey, dayKey)
        ));

      const usedToday = Number(todayAllocations[0]?.total || 0);
      const remaining = Math.max(0, userInfluence - usedToday);

      if (parsed.amount > remaining) {
        return res.status(400).json({ message: `Not enough Influence remaining. You have ${remaining} left today.` });
      }

      if (parsed.type === "dark_veil") {
        if (config.darkVeilOpen) {
          return res.status(400).json({ message: "The Dark Veil is already open." });
        }

        const actualAmount = Math.min(parsed.amount, config.darkVeilCurrent);
        if (actualAmount <= 0) {
          return res.status(400).json({ message: "The Dark Veil is already at zero." });
        }

        await db.insert(influenceAllocations).values({
          userId,
          dayKey,
          allocationType: "dark_veil",
          amount: actualAmount,
        });

        const newCurrent = config.darkVeilCurrent - actualAmount;
        const isNowOpen = newCurrent <= 0;

        await db.update(influenceSystemConfig)
          .set({ 
            darkVeilCurrent: Math.max(0, newCurrent), 
            darkVeilOpen: isNowOpen,
            updatedAt: new Date(),
          })
          .where(eq(influenceSystemConfig.id, config.id));

        const existing = await db.select().from(influenceDarkVeilContributions)
          .where(eq(influenceDarkVeilContributions.userId, userId))
          .limit(1);

        if (existing.length > 0) {
          await db.update(influenceDarkVeilContributions)
            .set({ totalContributed: sql`${influenceDarkVeilContributions.totalContributed} + ${actualAmount}` })
            .where(eq(influenceDarkVeilContributions.userId, userId));
        } else {
          await db.insert(influenceDarkVeilContributions).values({
            userId,
            totalContributed: actualAmount,
          });
        }

      } else if (parsed.type === "lore") {
        if (!parsed.targetId || parsed.targetId < 1 || parsed.targetId > 3) {
          return res.status(400).json({ message: "Invalid lore choice. Must be 1, 2, or 3." });
        }

        await db.insert(influenceAllocations).values({
          userId,
          dayKey,
          allocationType: "lore",
          targetId: parsed.targetId,
          amount: parsed.amount,
        });

        const loreField = parsed.targetId === 1 ? 'loreInfluence1' 
          : parsed.targetId === 2 ? 'loreInfluence2' 
          : 'loreInfluence3';

        const col = parsed.targetId === 1 ? influenceSystemConfig.loreInfluence1
          : parsed.targetId === 2 ? influenceSystemConfig.loreInfluence2
          : influenceSystemConfig.loreInfluence3;

        await db.update(influenceSystemConfig)
          .set({ [loreField]: sql`${col} + ${parsed.amount}`, updatedAt: new Date() })
          .where(eq(influenceSystemConfig.id, config.id));

      } else if (parsed.type === "boon") {
        if (!parsed.targetId) {
          return res.status(400).json({ message: "Character ID is required for Boon allocation." });
        }

        const [char] = await db.select({ id: characters.id }).from(characters)
          .where(eq(characters.id, parsed.targetId)).limit(1);
        if (!char) {
          return res.status(404).json({ message: "Character not found." });
        }

        await db.insert(influenceAllocations).values({
          userId,
          dayKey,
          allocationType: "boon",
          targetId: parsed.targetId,
          amount: parsed.amount,
        });

        const existingBoon = await db.select().from(influenceBoonDaily)
          .where(and(
            eq(influenceBoonDaily.dayKey, dayKey),
            eq(influenceBoonDaily.characterId, parsed.targetId)
          )).limit(1);

        if (existingBoon.length > 0) {
          await db.update(influenceBoonDaily)
            .set({ totalInfluence: sql`${influenceBoonDaily.totalInfluence} + ${parsed.amount}` })
            .where(eq(influenceBoonDaily.id, existingBoon[0].id));
        } else {
          await db.insert(influenceBoonDaily).values({
            dayKey,
            characterId: parsed.targetId,
            totalInfluence: parsed.amount,
          });
        }
      }

      const newUsed = usedToday + parsed.amount;
      const newRemaining = Math.max(0, userInfluence - newUsed);

      res.json({ 
        success: true, 
        usedToday: newUsed, 
        remaining: newRemaining,
      });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0]?.message || "Invalid input" });
      }
      console.error("Error allocating influence:", error);
      res.status(500).json({ message: "Failed to allocate influence" });
    }
  });

  // =========================================================================
  // ADMIN ROUTES
  // =========================================================================

  app.get("/api/influence/admin/config", requireRole("admin"), async (req, res) => {
    try {
      const config = await getOrCreateConfig();
      res.json(config);
    } catch (error) {
      console.error("Error fetching influence config:", error);
      res.status(500).json({ message: "Failed to fetch influence config" });
    }
  });

  app.put("/api/influence/admin/config", requireRole("admin"), async (req, res) => {
    try {
      const config = await getOrCreateConfig();
      const updateData: any = { updatedAt: new Date() };
      
      if (req.body.resetHour !== undefined) updateData.resetHour = req.body.resetHour;
      if (req.body.resetMinute !== undefined) updateData.resetMinute = req.body.resetMinute;
      if (req.body.darkVeilTarget !== undefined) {
        updateData.darkVeilTarget = req.body.darkVeilTarget;
        const spent = config.darkVeilTarget - config.darkVeilCurrent;
        updateData.darkVeilCurrent = Math.max(0, req.body.darkVeilTarget - spent);
      }
      if (req.body.loreChoice1 !== undefined) updateData.loreChoice1 = req.body.loreChoice1;
      if (req.body.loreChoice2 !== undefined) updateData.loreChoice2 = req.body.loreChoice2;
      if (req.body.loreChoice3 !== undefined) updateData.loreChoice3 = req.body.loreChoice3;

      const [updated] = await db.update(influenceSystemConfig)
        .set(updateData)
        .where(eq(influenceSystemConfig.id, config.id))
        .returning();

      res.json(updated);
    } catch (error) {
      console.error("Error updating influence config:", error);
      res.status(500).json({ message: "Failed to update influence config" });
    }
  });

  app.post("/api/influence/admin/reset-allocations", requireRole("admin"), async (req, res) => {
    try {
      const config = await getOrCreateConfig();
      const dayKey = getInfluenceDayKey(config.resetHour, config.resetMinute);
      await db.delete(influenceAllocations).where(eq(influenceAllocations.dayKey, dayKey));
      res.json({ success: true, message: "All player allocations for today have been reset." });
    } catch (error) {
      console.error("Error resetting allocations:", error);
      res.status(500).json({ message: "Failed to reset allocations" });
    }
  });

  app.post("/api/influence/admin/reset-dark-veil", requireRole("admin"), async (req, res) => {
    try {
      const config = await getOrCreateConfig();
      await db.update(influenceSystemConfig)
        .set({ 
          darkVeilCurrent: config.darkVeilTarget, 
          darkVeilOpen: false,
          updatedAt: new Date(),
        })
        .where(eq(influenceSystemConfig.id, config.id));
      
      await db.delete(influenceDarkVeilContributions);

      res.json({ success: true, message: "Dark Veil has been reset." });
    } catch (error) {
      console.error("Error resetting dark veil:", error);
      res.status(500).json({ message: "Failed to reset dark veil" });
    }
  });

  app.post("/api/influence/admin/reset-boons", requireRole("admin"), async (req, res) => {
    try {
      const config = await getOrCreateConfig();
      const dayKey = getInfluenceDayKey(config.resetHour, config.resetMinute);
      await db.delete(influenceBoonDaily).where(eq(influenceBoonDaily.dayKey, dayKey));
      await db.delete(influenceAllocations).where(
        and(eq(influenceAllocations.dayKey, dayKey), eq(influenceAllocations.allocationType, "boon"))
      );
      res.json({ success: true, message: "Boon allocations for today have been reset." });
    } catch (error) {
      console.error("Error resetting boons:", error);
      res.status(500).json({ message: "Failed to reset boons" });
    }
  });

  app.post("/api/influence/admin/reset-lore", requireRole("admin"), async (req, res) => {
    try {
      const config = await getOrCreateConfig();
      await db.update(influenceSystemConfig)
        .set({ 
          loreInfluence1: 0, 
          loreInfluence2: 0, 
          loreInfluence3: 0,
          updatedAt: new Date(),
        })
        .where(eq(influenceSystemConfig.id, config.id));
      
      res.json({ success: true, message: "Lore influence has been reset." });
    } catch (error) {
      console.error("Error resetting lore:", error);
      res.status(500).json({ message: "Failed to reset lore" });
    }
  });

  app.get("/api/influence/admin/stats", requireRole("admin"), async (req, res) => {
    try {
      const config = await getOrCreateConfig();
      const dayKey = getInfluenceDayKey(config.resetHour, config.resetMinute);

      const [todayStats] = await db.select({
        totalInfluence: sql<number>`COALESCE(SUM(${influenceAllocations.amount}), 0)`,
        uniquePlayers: sql<number>`COUNT(DISTINCT ${influenceAllocations.userId})`,
      }).from(influenceAllocations)
        .where(eq(influenceAllocations.dayKey, dayKey));

      const [allTimeStats] = await db.select({
        totalInfluence: sql<number>`COALESCE(SUM(${influenceAllocations.amount}), 0)`,
        uniquePlayers: sql<number>`COUNT(DISTINCT ${influenceAllocations.userId})`,
      }).from(influenceAllocations);

      const [darkVeilStats] = await db.select({
        contributors: sql<number>`COUNT(*)`,
      }).from(influenceDarkVeilContributions);

      const darkVeilLeaderboard = await db.select({
        userId: influenceDarkVeilContributions.userId,
        totalContributed: influenceDarkVeilContributions.totalContributed,
        username: authUsers.username,
      }).from(influenceDarkVeilContributions)
        .innerJoin(authUsers, eq(influenceDarkVeilContributions.userId, authUsers.id))
        .orderBy(desc(influenceDarkVeilContributions.totalContributed))
        .limit(10);

      const boonsTodayRaw = await db.select({
        characterId: influenceBoonDaily.characterId,
        totalInfluence: influenceBoonDaily.totalInfluence,
      }).from(influenceBoonDaily)
        .where(eq(influenceBoonDaily.dayKey, dayKey))
        .orderBy(desc(influenceBoonDaily.totalInfluence));

      const boonCharIds = boonsTodayRaw.map(b => b.characterId);
      let boonCharMap: Record<number, string> = {};
      if (boonCharIds.length > 0) {
        const chars = await db.select({ id: characters.id, name: characters.name })
          .from(characters)
          .where(sql`${characters.id} IN ${boonCharIds}`);
        for (const c of chars) {
          boonCharMap[c.id] = c.name;
        }
      }

      const boonsToday = boonsTodayRaw.map(b => ({
        characterId: b.characterId,
        characterName: boonCharMap[b.characterId] || `Character #${b.characterId}`,
        totalInfluence: b.totalInfluence,
      }));

      res.json({
        today: {
          totalInfluence: Number(todayStats.totalInfluence),
          uniquePlayers: Number(todayStats.uniquePlayers),
        },
        allTime: {
          totalInfluence: Number(allTimeStats.totalInfluence),
          uniquePlayers: Number(allTimeStats.uniquePlayers),
        },
        darkVeil: {
          current: config.darkVeilCurrent,
          target: config.darkVeilTarget,
          isOpen: config.darkVeilOpen,
          contributors: Number(darkVeilStats.contributors),
          leaderboard: darkVeilLeaderboard,
        },
        lore: {
          choice1: config.loreChoice1,
          choice2: config.loreChoice2,
          choice3: config.loreChoice3,
          influence1: config.loreInfluence1,
          influence2: config.loreInfluence2,
          influence3: config.loreInfluence3,
        },
        boonsToday,
      });
    } catch (error) {
      console.error("Error fetching influence stats:", error);
      res.status(500).json({ message: "Failed to fetch influence stats" });
    }
  });
}
