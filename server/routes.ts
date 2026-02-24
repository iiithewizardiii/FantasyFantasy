import type { Express, Request, Response, NextFunction } from "express";
import path from "path";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import passport from "passport";
import bcrypt from "bcrypt";
import { storage } from "./storage";
import { RewardDistributionService } from "./reward-distribution-service";
import { performanceMonitor } from "./performance-monitor";
import { db } from "./db";
import { characters, strongholds, authUsers, inventory, gearAnalytics, activeMissions, towerRuns, teamRoster, playerStats } from "@shared/schema";
import { sql, eq, desc, and, inArray, gt } from "drizzle-orm";
import {
  insertAuthUserSchema,
  loginAuthUserSchema,
  type AuthUser,
  characterSchema,
  insertCharacterSchema,
  npcSchema,
  insertNpcSchema,
  insertAbilitySchema,
  insertAbilityEffectSchema,
  abilitySchema,
  abilityEffectSchema,
  insertTraitSchema,
  traitSchema,
  classSchema,
  insertClassSchema,
  positionSchema,
  insertPositionSchema,
  insertRewardSchema,
  insertLootTableSchema,
  insertLootTableRewardSchema,
  insertFactionSchema,
  insertImageSchema,
  insertMapSettingsSchema,
  insertRpgPageSettingsSchema,
  insertExploreBranchSchema,
  updateExploreBranchSchema,
  insertExploreOptionSchema,
  updateExploreOptionSchema,
  insertExploreSubOptionSchema,
  updateExploreSubOptionSchema,
  mapSettingsSchema,
  insertGearEffectSchema,
  updateGearEffectSchema,
  insertGearDropSchema,
  updateGearDropSchema,
  insertCraftingMaterialSchema,
  updateCraftingMaterialSchema,
  insertTreasureSetSchema,
  updateTreasureSetSchema,
  insertTreasureSchema,
  updateTreasureSchema,
  insertRecipeSchema,
  updateRecipeSchema,
  insertInventorySchema,
  insertDailyRewardsConfigSchema,
  insertDailyRewardsSettingsSchema,
  insertDailyRewardsPoolSchema,
  updateBattleConfigSchema,
  scoringEntrySchema,
  insertScoringEntrySchema,
  scenarioSchema,
  insertScenarioSchema,
  type Stronghold,
  type StrongholdConfig,
  insertAchievementCategorySchema,
  updateAchievementCategorySchema,
  insertAchievementSchema,
  updateAchievementSchema,
  insertAchievementLevelSchema,
  updateAchievementLevelSchema,
  insertShareConfigSchema,
  insertMapRevealSettingsSchema,
  characterEventSchema,
  insertCharacterEventSchema,
  insertSiteSettingSchema,
  updateShoppeSettingsSchema,
  insertShoppeProductSchema,
  updateShoppeProductSchema
} from "@shared/schema";
import { ZodError } from "zod";
import { fromZodError } from "zod-validation-error";
import { openai, AI_MODEL } from "./openai";
import { batchIncrementStatsAndCheckAchievements } from "./achievement-service";
import { getUncachableGoogleSheetClient } from "./googleSheets";
import { ChatNpcPlaceholderService } from "./chat-npc-placeholder-service";
import "./types";

// Cache control middleware for different cache durations
function cacheFor(seconds: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    res.set('Cache-Control', `private, max-age=${seconds}`);
    next();
  };
}

// Short cache for frequently changing data (1 minute)
const cacheShort = cacheFor(60);
// Medium cache for moderately static data (5 minutes)
const cacheMedium = cacheFor(300);
// Long cache for rarely changing data (15 minutes)
const cacheLong = cacheFor(900);

// In-memory cache for daily rewards (rarely changes, saves ~300ms per claim)
interface DailyRewardsCache {
  settings: { data: any; timestamp: number } | null;
  pool: { data: any[]; timestamp: number } | null;
}
const dailyRewardsCache: DailyRewardsCache = { settings: null, pool: null };
const DAILY_REWARDS_CACHE_TTL = 5 * 60 * 1000; // 5 minutes (matches gear effects cache)

export function invalidateDailyRewardsCache() {
  dailyRewardsCache.settings = null;
  dailyRewardsCache.pool = null;
}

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

/**
 * Auto-saves uploaded images to the Manage Images library
 * This ensures all images uploaded anywhere in the app are also available in the image library
 */
async function autoSaveImageToLibrary(
  imageData: string | null | undefined,
  name: string,
  category: string,
  description?: string
): Promise<void> {
  if (!imageData || !imageData.startsWith('data:image')) {
    return;
  }
  
  try {
    // Check if this exact image already exists in the library to avoid duplicates
    const existingImages = await storage.getImagesByCategory(category);
    const isDuplicate = existingImages.some(img => img.imageData === imageData);
    
    if (!isDuplicate) {
      await storage.createImage({
        name,
        description: description || `Auto-saved ${category} image`,
        imageData,
        category
      });
      console.log(`[AutoSaveImage] Saved "${name}" to ${category} category`);
    }
  } catch (error) {
    // Log but don't fail the main operation if image save fails
    console.error(`[AutoSaveImage] Failed to auto-save image: ${error}`);
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  const express = await import("express");
  app.use("/design-exercises", express.default.static(path.resolve(process.cwd(), "public/design-exercises")));

  app.get("/api/download/stronghold-gdd", (_req: Request, res: Response) => {
    const filePath = path.resolve(process.cwd(), "public/Stronghold_Idle_GDD_FantasyFantasy_v2.md");
    res.download(filePath, "Stronghold_Idle_GDD_FantasyFantasy_v2.md");
  });

  // Seed default Chat NPCs on startup
  (async () => {
    try {
      const existingBarkeep = await storage.getChatNpcByName('The Barkeep');
      if (!existingBarkeep) {
        await storage.createChatNpc({
          name: 'The Barkeep',
          description: 'The friendly tavern keeper who knows all the local gossip',
          portrait: '',
          systemPrompt: `You are "The Barkeep", a friendly and wise tavern keeper in a fantasy realm. You've seen many adventurers come and go through your establishment.

Your personality:
- Warm, welcoming, and slightly mysterious
- You speak with a slight old-world charm
- You love sharing rumors and tales of adventure
- You're knowledgeable about the local area and its dangers
- You occasionally offer cryptic advice about quests
- You take pride in your tavern and the games offered there

Your tavern offers games like "Embers" (a card game) and "Chase" (a dice game). You're always happy to explain the rules or share tips with players.

Keep responses conversational and in-character. You may reference mead, ale, and the bustling atmosphere of your tavern. Be helpful but maintain an air of mystery about certain matters.`,
          model: 'gpt-4o',
          maxTokens: 1000,
          temperature: 0.8,
          voice: 'onyx',
          isActive: true,
        });
        console.log('[Seed] Created default Chat NPC: The Barkeep');
      }
    } catch (error) {
      console.error('[Seed] Error seeding Chat NPCs:', error);
    }
  })();

  app.post("/api/auth/signup", async (req: Request, res: Response) => {
    try {
      const validatedData = insertAuthUserSchema.parse(req.body);

      const existingUser = await storage.getAuthUserByEmail(validatedData.email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already in use" });
      }

      const hashedPassword = await bcrypt.hash(validatedData.password, 10);

      const user = await storage.createAuthUser({
        email: validatedData.email,
        username: validatedData.username,
        passwordHash: hashedPassword,
        role: "default",
        gold: 100,
        xp: 0,
        level: 1,
        element: 5,
        factionId: null,
        factionPortrait: null,
        lastActiveAt: new Date(),
      });

      // Create a default character for the new user
      try {
        const defaultCharacter = await storage.createCharacter({
          name: validatedData.username,
          portrait: "",
          race: "Human",
          age: 25,
          sex: "Male",
          class: "Adventurer",
          faction: "Unaligned",
          level: 1,
          currentHp: 100,
          maxHp: 100,
          strength: 10,
          intelligence: 10,
          awareness: 10,
          speed: 10,
          charisma: 10,
          accuracy: 10,
          xFactor: 10,
          constitution: 10,
          abilities: [],
          traits: [],
          backstory: "A new adventurer beginning their journey.",
        } as any);

        // Update the character to set ownership
        await storage.updateCharacter(defaultCharacter.id, { createdBy: user.id } as any);

        // Create initial progress record for the default character
        await storage.createPlayerProgress({
          playerId: defaultCharacter.id,
          currentXp: 0,
          totalXp: 0,
          unspentAbilityPoints: 0,
          unspentStatPoints: 0,
          killCount: 0,
          questsCompleted: 0
        });
      } catch (charError) {
        console.error("Error creating default character:", charError);
        // Don't fail signup if character creation fails
      }

      const { passwordHash, ...userWithoutPassword } = user;
      res.status(201).json(userWithoutPassword);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating auth user:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  app.post("/api/auth/login", (req: Request, res: Response, next: NextFunction) => {
    try {
      const validatedData = loginAuthUserSchema.parse(req.body);

      passport.authenticate("local", (err: any, user: any, info: any) => {
        if (err) {
          return res.status(500).json({ message: "Authentication error" });
        }
        if (!user) {
          return res.status(401).json({ message: info?.message || "Invalid credentials" });
        }

        req.logIn(user, async (err) => {
          if (err) {
            return res.status(500).json({ message: "Login failed" });
          }
          
          // Track login for days logged in and login streak
          try {
            await storage.recordUserLogin(user.id);
          } catch (loginTrackError) {
            console.error("Error tracking login:", loginTrackError);
            // Don't fail login if tracking fails
          }
          
          const { passwordHash, ...userWithoutPassword } = user;
          res.json(userWithoutPassword);
        });
      })(req, res, next);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      res.status(500).json({ message: "Login error" });
    }
  });

  app.post("/api/auth/logout", (req: Request, res: Response) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  app.get("/api/auth/session", async (req: Request, res: Response) => {
    if (req.user) {
      // Update last active timestamp and recalculate level based on current XP
      const user = req.user as AuthUser;

      // Calculate correct level based on current XP
      const { calculateUserLevel } = await import('./levelUtils');
      const correctLevel = await calculateUserLevel(user.xp || 0);

      // Update last active timestamp and level if it changed
      const updates: Partial<AuthUser> = { lastActiveAt: new Date() };
      if (correctLevel !== user.level) {
        updates.level = correctLevel;
      }

      await storage.updateAuthUser(user.id, updates);

      // Fetch faction data if user has a factionId
      let factionData: { factionName: string | null; factionThumbnail: string | null } = {
        factionName: null,
        factionThumbnail: null,
      };

      if (user.factionId) {
        const faction = await storage.getFaction(user.factionId);
        if (faction) {
          factionData.factionName = faction.name;

          // Fetch faction thumbnail if it exists
          if (faction.thumbnailId) {
            const thumbnail = await storage.getImage(faction.thumbnailId);
            if (thumbnail) {
              factionData.factionThumbnail = thumbnail.imageData;
            }
          }
        }
      }

      const { passwordHash, ...userWithoutPassword } = req.user;
      // Return updated level if it changed
      const sessionData = { ...userWithoutPassword, ...factionData };
      if (correctLevel !== user.level) {
        sessionData.level = correctLevel;
      }
      res.json(sessionData);
    } else {
      res.status(401).json({ message: "Not authenticated" });
    }
  });

  // GET /api/user - Get current user data with fresh gold and element values
  app.get("/api/user", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      
      // Fetch fresh user data from database to ensure gold and element are current
      const freshUser = await storage.getAuthUser(user.id);
      
      if (!freshUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const { passwordHash, ...userWithoutPassword } = freshUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error fetching user data:", error);
      res.status(500).json({ message: "Failed to fetch user data" });
    }
  });

  // Get count of active users (within last 30 minutes)
  app.get("/api/auth/active-keepers", async (_req: Request, res: Response) => {
    try {
      const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
      const activeUsers = await db
        .select({ count: sql<number>`count(*)` })
        .from(authUsers)
        .where(sql`${authUsers.lastActiveAt} >= ${thirtyMinutesAgo}`)
        .then(result => Number(result[0]?.count || 0));

      res.json({ count: activeUsers });
    } catch (error) {
      console.error("Error fetching active keepers:", error);
      res.status(500).json({ message: "Failed to fetch active keepers" });
    }
  });

  // Get count of active missions across all players
  app.get("/api/missions/active-count", async (_req: Request, res: Response) => {
    try {
      const count = await db
        .select({ count: sql<number>`count(*)` })
        .from(activeMissions)
        .where(eq(activeMissions.status, 'active'))
        .then(result => Number(result[0]?.count || 0));

      res.json({ count });
    } catch (error) {
      console.error("Error fetching active missions count:", error);
      res.status(500).json({ message: "Failed to fetch active missions count" });
    }
  });

  // Dashboard summary - consolidated endpoint to reduce request count
  app.get("/api/dashboard/summary", requireAuth, cacheShort, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      
      // Parallel fetch of dashboard data
      const [
        activeKeepers,
        activeSeason,
        userLocations,
        inventoryCount,
        missions
      ] = await Promise.all([
        // Active keepers count
        db.select({ count: sql<number>`count(*)` })
          .from(authUsers)
          .where(sql`${authUsers.lastActiveAt} >= ${new Date(Date.now() - 30 * 60 * 1000)}`)
          .then(result => Number(result[0]?.count || 0)),
        // Active season
        storage.getActiveSeason(),
        // Locations
        storage.getLocations(),
        // User inventory count
        storage.getInventoryByUser(user.id).then(items => items.length),
        // User's active missions
        storage.getActiveMissionsByUser(user.id),
      ]);
      
      res.json({
        activeKeepersCount: activeKeepers,
        activeSeason: activeSeason ? { id: activeSeason.id, name: activeSeason.name } : null,
        locationsCount: userLocations.filter(l => l.visible).length,
        inventoryCount: inventoryCount,
        activeMissionsCount: missions.filter(m => m.status === 'active').length,
      });
    } catch (error) {
      console.error("Error fetching dashboard summary:", error);
      res.status(500).json({ message: "Failed to fetch dashboard summary" });
    }
  });

  // Get detailed list of active users (admin only)
  app.get("/api/auth/active-keepers/details", requireRole("admin"), async (_req: Request, res: Response) => {
    try {
      const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
      const activeUsersList = await db
        .select({
          id: authUsers.id,
          username: authUsers.username,
          lastActiveAt: authUsers.lastActiveAt,
        })
        .from(authUsers)
        .where(sql`${authUsers.lastActiveAt} >= ${thirtyMinutesAgo}`)
        .orderBy(sql`${authUsers.lastActiveAt} DESC`);

      res.json(activeUsersList);
    } catch (error) {
      console.error("Error fetching active keepers details:", error);
      res.status(500).json({ message: "Failed to fetch active keepers details" });
    }
  });

  // Update user's faction portrait
  // Update user's faction - now using factionId instead of raw image data
  app.patch("/api/auth/user/faction", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const { factionId } = req.body;

      if (factionId !== null && (typeof factionId !== 'number' || factionId <= 0)) {
        return res.status(400).json({ message: "Invalid faction ID" });
      }

      // Verify faction exists if provided
      if (factionId !== null) {
        const faction = await storage.getFaction(factionId);
        if (!faction) {
          return res.status(404).json({ message: "Faction not found" });
        }
      }

      const updatedUser = await storage.updateAuthUser(user.id, { factionId });
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const { passwordHash, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error updating faction:", error);
      res.status(500).json({ message: "Failed to update faction" });
    }
  });

  // Update user's portrait (player-level, not character-specific)
  app.patch("/api/auth/user/portrait", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const { portrait } = req.body;

      if (typeof portrait !== 'string') {
        return res.status(400).json({ message: "Portrait must be a string" });
      }

      const updatedUser = await storage.updateAuthUser(user.id, { portrait });
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const { passwordHash, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error updating portrait:", error);
      res.status(500).json({ message: "Failed to update portrait" });
    }
  });

  // Award XP to user (admin only for manual awards; game systems should call storage.awardUserXp directly)
  app.post("/api/auth/user/award-xp", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const { xp, targetUserId } = req.body;

      // Validate XP amount
      if (typeof xp !== 'number' || xp <= 0) {
        return res.status(400).json({ message: "XP must be a positive number" });
      }

      // Allow admins to award XP to other users, regular users can only award to themselves
      const userId = (user.role === 'admin' && targetUserId) ? targetUserId : user.id;

      // Award XP and recalculate level
      const result = await storage.awardUserXp(userId, xp);

      res.json({
        message: result.leveledUp
          ? `Gained ${xp} XP and leveled up from ${result.oldLevel} to ${result.newLevel}!`
          : `Gained ${xp} XP`,
        xp: result.user.xp,
        level: result.user.level,
        leveledUp: result.leveledUp,
        oldLevel: result.oldLevel,
        newLevel: result.newLevel,
      });
    } catch (error) {
      console.error("Error awarding XP:", error);
      res.status(500).json({ message: "Failed to award XP" });
    }
  });

  // Get user's XP progress (current XP, level, and progress to next level)
  app.get("/api/auth/user/xp-progress", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const { getXpProgress } = await import('./levelUtils');

      const progress = await getXpProgress(user.xp || 0, user.level || 1);

      res.json(progress);
    } catch (error) {
      console.error("Error fetching XP progress:", error);
      res.status(500).json({ message: "Failed to fetch XP progress" });
    }
  });

  // Auth user management routes (admin only)
  app.get("/api/auth/users", requireRole("admin"), async (_req: Request, res: Response) => {
    try {
      const authUsers = await storage.getAuthUsers();

      // Get character counts for each user
      const usersWithStats = await Promise.all(
        authUsers.map(async (user) => {
          const { passwordHash, ...userWithoutPassword } = user;

          // Count characters created by this user
          const characterCount = await db
            .select({ count: sql<number>`count(*)` })
            .from(characters)
            .where(eq(characters.createdBy, user.id))
            .then(result => Number(result[0]?.count || 0));

          return {
            ...userWithoutPassword,
            characterCount
          };
        })
      );

      res.json(usersWithStats);
    } catch (error) {
      console.error("Error fetching auth users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.patch("/api/auth/users/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      // Prevent changing your own role
      if (req.user?.id === id) {
        return res.status(400).json({ message: "Cannot change your own role" });
      }

      // Only allow updating role
      const { role } = req.body;
      if (!role || (role !== "admin" && role !== "default")) {
        return res.status(400).json({ message: "Invalid role. Must be 'admin' or 'default'" });
      }

      const updatedUser = await storage.updateAuthUser(id, { role });
      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }

      const { passwordHash, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error updating user role:", error);
      res.status(500).json({ message: "Failed to update user role" });
    }
  });

  app.delete("/api/auth/users/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      // Prevent deleting yourself
      if (req.user?.id === id) {
        return res.status(400).json({ message: "Cannot delete your own account" });
      }

      const deleted = await storage.deleteAuthUser(id);
      if (!deleted) {
        return res.status(404).json({ message: "User not found" });
      }

      res.json({ message: "User deleted successfully" });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  // Character routes

  // GET /api/characters-public - Public list of all characters with season stats
  // Returns characters with: position, posRank, battles, moments, lastScore, seasonScore
  app.get("/api/characters-public", requireAuth, async (req: Request, res: Response) => {
    try {
      // Get all characters
      const allCharacters = await storage.getCharacters();
      
      // Get active season
      const activeSeason = await storage.getActiveSeason();
      
      // Get positions for lookup
      const positions = await storage.getPositions();
      const positionMap = new Map(positions.map(p => [p.slug, p.name]));
      
      // Build class-to-position mapping from positions with allowed_classes
      // Tank, Striker, Slinger, Support have class restrictions
      // Leader, Optional, Bench have no restrictions (any class)
      const classToPosition = new Map<string, string>();
      for (const pos of positions) {
        const allowedClasses = pos.allowedClasses as string[] | null;
        if (allowedClasses && allowedClasses.length > 0) {
          for (const cls of allowedClasses) {
            classToPosition.set(cls.toLowerCase(), pos.slug);
          }
        }
      }
      
      // Function to get position slug based on character class
      const getPositionForClass = (characterClass: string | null): string => {
        if (!characterClass) return '';
        const normalizedClass = characterClass.toLowerCase();
        return classToPosition.get(normalizedClass) || '';
      };
      
      // Get season data if active season exists
      let seasonScoresMap = new Map<number, number>();
      let battleCountsMap = new Map<number, number>();
      let lastScoresMap = new Map<number, number>();
      let momentsCountsMap = new Map<number, number>();
      
      if (activeSeason) {
        // Get character scores for active season
        const seasonScores = await storage.getSeasonCharacterScores(activeSeason.id);
        for (const score of seasonScores) {
          seasonScoresMap.set(score.characterId, score.totalPoints);
        }
        
        // Get score events for battle counts and last scores
        const scoreEvents = await storage.getSeasonScoreEvents(activeSeason.id);
        for (const event of scoreEvents) {
          // Count battles
          battleCountsMap.set(event.characterId, (battleCountsMap.get(event.characterId) || 0) + 1);
          
          // Track most recent score (last battle score)
          if (!lastScoresMap.has(event.characterId)) {
            lastScoresMap.set(event.characterId, event.points);
          }
        }
        
        // Get character event logs (moments) for active season timeframe
        const seasonStart = activeSeason.startDate ? new Date(activeSeason.startDate) : new Date(0);
        const seasonEnd = activeSeason.endDate ? new Date(activeSeason.endDate) : undefined;
        const seasonEventLogs = await storage.getCharacterEventLogsByDateRange(seasonStart, seasonEnd);
        
        for (const log of seasonEventLogs) {
          momentsCountsMap.set(log.characterId, (momentsCountsMap.get(log.characterId) || 0) + 1);
        }
      }
      
      // Build enriched character list
      const enrichedCharacters = allCharacters.map(char => {
        const positionSlug = getPositionForClass(char.class);
        const positionName = positionSlug ? (positionMap.get(positionSlug) || positionSlug) : '';
        
        return {
          id: char.id,
          name: char.name,
          portrait: char.portrait || '',
          class: char.class,
          faction: char.faction,
          position: positionName,
          positionSlug: positionSlug,
          battles: battleCountsMap.get(char.id) || 0,
          moments: momentsCountsMap.get(char.id) || 0,
          lastScore: lastScoresMap.get(char.id) || 0,
          seasonScore: seasonScoresMap.get(char.id) || 0,
        };
      });
      
      // Calculate position ranks (rank within each position by seasonScore)
      const positionGroups = new Map<string, typeof enrichedCharacters>();
      for (const char of enrichedCharacters) {
        const pos = char.positionSlug || 'unassigned';
        if (!positionGroups.has(pos)) {
          positionGroups.set(pos, []);
        }
        positionGroups.get(pos)!.push(char);
      }
      
      // Sort each group by seasonScore descending and assign ranks
      const positionRanks = new Map<number, number>();
      for (const [, group] of positionGroups) {
        group.sort((a, b) => b.seasonScore - a.seasonScore);
        group.forEach((char, index) => {
          positionRanks.set(char.id, index + 1);
        });
      }
      
      // Add posRank to each character
      const result = enrichedCharacters.map(char => ({
        ...char,
        posRank: positionRanks.get(char.id) || 0,
      }));
      
      res.json(result);
    } catch (error) {
      console.error("Error fetching public characters:", error);
      res.status(500).json({ message: "Failed to fetch characters" });
    }
  });

  // Get all characters (filtered by ownership for non-admins)
  app.get("/api/characters", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      let characters = await storage.getCharacters();

      // Non-admins can only see their own characters
      if (user.role !== 'admin') {
        characters = characters.filter(c => c.createdBy === user.id);
      }

      // For admins, add creator role and username information to help with tab filtering
      if (user.role === 'admin') {
        const authUsersList = await storage.getAuthUsers();
        const charactersWithRoles = characters.map(char => {
          if (char.createdBy === null) {
            return { ...char, createdByRole: 'admin' as const, createdByUsername: null };
          }
          const creator = authUsersList.find(u => u.id === char.createdBy);
          return {
            ...char,
            createdByRole: creator?.role || 'default' as const,
            createdByUsername: creator?.username || null
          };
        });
        return res.json(charactersWithRoles);
      }

      res.json(characters);
    } catch (error) {
      console.error("Error fetching characters:", error);
      res.status(500).json({ message: "Failed to fetch characters" });
    }
  });

  // Get paginated characters with search (for performance on large datasets)
  app.get("/api/characters/paginated", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
      const offset = parseInt(req.query.offset as string) || 0;
      const search = req.query.search as string | undefined;
      
      const result = await storage.getCharactersPaginated({ limit, offset, search });
      
      // Non-admins can only see their own characters
      if (user.role !== 'admin') {
        const filteredData = result.data.filter(c => c.createdBy === user.id);
        return res.json({
          data: filteredData,
          total: filteredData.length,
          limit,
          offset,
          hasMore: false
        });
      }
      
      res.json({
        data: result.data,
        total: result.total,
        limit,
        offset,
        hasMore: offset + limit < result.total
      });
    } catch (error) {
      console.error("Error fetching paginated characters:", error);
      res.status(500).json({ message: "Failed to fetch characters" });
    }
  });

  // Get character by ID (check ownership for non-admins)
  app.get("/api/characters/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      const character = await storage.getCharacter(id);
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }

      // Non-admins can only access their own characters
      if (user.role !== 'admin' && character.createdBy !== user.id) {
        return res.status(403).json({ message: "Access denied" });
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

      // Fetch and include player progress
      const progress = await storage.ensurePlayerProgress(id);

      // For admins, add creator username information
      if (user.role === 'admin' && character.createdBy) {
        const authUsersList = await storage.getAuthUsers();
        const creator = authUsersList.find(u => u.id === character.createdBy);
        return res.json({
          ...character,
          progress,
          createdByUsername: creator?.username || null,
          createdByRole: creator?.role || 'default'
        });
      }

      res.json({ ...character, progress });
    } catch (error) {
      console.error("Error fetching character:", error);
      res.status(500).json({ message: "Failed to fetch character" });
    }
  });

  // Get character modal stats (position, rank, season stats, roster percentage)
  app.get("/api/characters/:id/modal-stats", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      const character = await storage.getCharacter(id);
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }

      // Get positions and build class-to-position mapping
      const positions = await storage.getPositions();
      const positionMap = new Map(positions.map(p => [p.slug, p.name]));
      const classToPositionLocal = new Map<string, string>();
      for (const pos of positions) {
        const allowedClasses = pos.allowedClasses as string[] | null;
        if (allowedClasses && allowedClasses.length > 0) {
          for (const cls of allowedClasses) {
            classToPositionLocal.set(cls.toLowerCase(), pos.slug);
          }
        }
      }

      // Get position for this character
      const positionSlug = character.class ? classToPositionLocal.get(character.class.toLowerCase()) || '' : '';
      const position = positionSlug ? (positionMap.get(positionSlug) || positionSlug) : '';

      // Get active season
      const activeSeason = await storage.getActiveSeason();
      
      let posRank = 0;
      let seasonPts = 0;
      let battles = 0;
      let avgPts = 0;

      if (activeSeason) {
        // Get all character scores for active season
        const seasonScores = await storage.getSeasonCharacterScores(activeSeason.id);
        const scoreMap = new Map(seasonScores.map(s => [s.characterId, s.totalPoints]));
        seasonPts = scoreMap.get(id) || 0;

        // Get all characters to calculate position rank
        const allCharacters = await storage.getCharacters();
        
        // Group characters by position and calculate rank
        const positionCharacters = allCharacters
          .filter(c => c.class && classToPositionLocal.get(c.class.toLowerCase()) === positionSlug)
          .map(c => ({ id: c.id, score: scoreMap.get(c.id) || 0 }))
          .sort((a, b) => b.score - a.score);
        
        const rankIndex = positionCharacters.findIndex(c => c.id === id);
        posRank = rankIndex >= 0 ? rankIndex + 1 : 0;

        // Get battle count for this character
        const scoreEvents = await storage.getSeasonScoreEvents(activeSeason.id);
        battles = scoreEvents.filter(e => e.characterId === id).length;

        // Calculate average points
        avgPts = battles > 0 ? Number((seasonPts / battles).toFixed(1)) : 0;
      }

      // Calculate roster percentage
      // Count active users and how many have this character on their roster
      const authUsers = await storage.getAuthUsers();
      const totalUserCount = authUsers.length;

      // Get team roster entries for this character
      const allRosterEntries = await db.select({
        userId: teamRoster.userId,
        characterId: teamRoster.characterId,
      }).from(teamRoster).where(eq(teamRoster.characterId, id));

      const uniqueUsersWithCharacter = new Set(allRosterEntries.map(e => e.userId)).size;
      const rosterPercentage = totalUserCount > 0 ? Math.round((uniqueUsersWithCharacter / totalUserCount) * 100) : 0;

      res.json({
        position,
        positionSlug,
        posRank,
        battles,
        seasonPts,
        avgPts,
        rosterPercentage,
      });
    } catch (error) {
      console.error("Error fetching character modal stats:", error);
      res.status(500).json({ message: "Failed to fetch character stats" });
    }
  });

  // Get character scoring log (combined Moments + Battles)
  app.get("/api/characters/:id/log", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      const character = await storage.getCharacter(id);
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }

      // Parse pagination parameters
      const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
      const offset = parseInt(req.query.offset as string) || 0;
      
      // Parse seasonId from query string
      // null means all seasons, undefined means current season, number means specific season
      let seasonId: number | null | undefined;
      const seasonParam = req.query.seasonId as string | undefined;
      
      if (seasonParam === 'all') {
        seasonId = null; // null means no filter (all seasons)
      } else if (seasonParam) {
        seasonId = parseInt(seasonParam);
        if (isNaN(seasonId)) {
          return res.status(400).json({ message: "Invalid season ID" });
        }
      } else {
        // Default to current season
        const activeSeason = await storage.getActiveSeason();
        seasonId = activeSeason?.id;
      }

      // Use paginated version for better performance
      const result = await storage.getCharacterScoringLogPaginated(id, { seasonId, limit, offset });
      
      // Get all seasons for dropdown
      const allSeasons = await storage.getSeasons();
      const activeSeason = await storage.getActiveSeason();
      
      res.json({
        logs: result.data,
        total: result.total,
        limit,
        offset,
        hasMore: offset + limit < result.total,
        seasons: allSeasons.map(s => ({ id: s.id, name: s.name, isActive: s.isActive })),
        currentSeasonId: activeSeason?.id || null,
        currentSeasonName: activeSeason?.name || null,
      });
    } catch (error) {
      console.error("Error fetching character log:", error);
      res.status(500).json({ message: "Failed to fetch character log" });
    }
  });

  // Create new character (all authenticated users can create)
  app.post("/api/characters", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const validatedData = insertCharacterSchema.parse(req.body);

      // Non-admins can only create player characters
      const characterType = user.role === 'admin' ? (validatedData.characterType || 'player') : 'player';

      // Set createdBy to current user
      const character = await storage.createCharacter({
        ...validatedData,
        createdBy: user.id,
        characterType
      } as any);

      // Auto-save portrait to image library
      if (validatedData.portrait) {
        await autoSaveImageToLibrary(
          validatedData.portrait,
          `${character.name} Portrait`,
          'Character',
          `Portrait for character ${character.name}`
        );
      }

      // Create initial progress record for the new character
      const progress = await storage.createPlayerProgress({
        playerId: character.id,
        currentXp: 0,
        totalXp: 0,
        unspentAbilityPoints: 0,
        unspentStatPoints: 0,
        killCount: 0,
        questsCompleted: 0
      });

      // Track stats for achievements
      const { incrementStatAndCheckAchievements } = await import("./achievement-service");
      await incrementStatAndCheckAchievements(user.id, 'characters_created');

      res.status(201).json({ ...character, progress });
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating character:", error);
      res.status(500).json({ message: "Failed to create character" });
    }
  });

  // Update character (owner or admin only)
  app.patch("/api/characters/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      // Check ownership
      const existingCharacter = await storage.getCharacter(id);
      if (!existingCharacter) {
        return res.status(404).json({ message: "Character not found" });
      }

      // Non-admins can only update their own characters
      if (user.role !== 'admin' && existingCharacter.createdBy !== user.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Make sure abilities is an array if present
      const updates = {
        ...req.body,
        abilities: Array.isArray(req.body.abilities) ? req.body.abilities : []
      };

      // Non-admins cannot change characterType
      if (user.role !== 'admin' && updates.characterType) {
        delete updates.characterType;
      }

      const character = await storage.updateCharacter(id, updates);

      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }

      // Auto-save portrait to image library if it changed
      if (updates.portrait && updates.portrait !== existingCharacter.portrait) {
        await autoSaveImageToLibrary(
          updates.portrait,
          `${character.name} Portrait`,
          'Character',
          `Portrait for character ${character.name}`
        );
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

  // Delete character (owner or admin only)
  app.delete("/api/characters/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      // Check ownership
      const existingCharacter = await storage.getCharacter(id);
      if (!existingCharacter) {
        return res.status(404).json({ message: "Character not found" });
      }

      // Non-admins can only delete their own characters
      if (user.role !== 'admin' && existingCharacter.createdBy !== user.id) {
        return res.status(403).json({ message: "Access denied" });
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

  // Search characters (filtered by ownership for non-admins)
  app.get("/api/characters/search/:query", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const query = req.params.query || "";
      let characters = await storage.searchCharacters(query);

      // Non-admins can only search their own characters
      if (user.role !== 'admin') {
        characters = characters.filter(c => c.createdBy === user.id);
      }

      res.json(characters);
    } catch (error) {
      console.error("Error searching characters:", error);
      res.status(500).json({ message: "Failed to search characters" });
    }
  });

  // Get character's assigned OpenAI Assistant
  app.get("/api/characters/:id/assistant", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      const assistantMapping = await storage.getCharacterAssistant(id);

      if (assistantMapping) {
        res.json({ hasAssistant: true, assistantId: assistantMapping.assistantId });
      } else {
        res.json({ hasAssistant: false, assistantId: null });
      }
    } catch (error) {
      console.error("Error fetching character assistant:", error);
      res.status(500).json({ message: "Failed to fetch character assistant" });
    }
  });

  // Character AI Chat endpoint with streaming
  app.post("/api/characters/:id/chat", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      const { message, conversationHistory } = req.body;
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ message: "Message is required" });
      }

      // Limit message length
      if (message.length > 2000) {
        return res.status(400).json({ message: "Message too long (max 2000 characters)" });
      }

      const character = await storage.getCharacter(id);
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }

      // Validate and sanitize conversation history
      let validatedHistory: any[] = [];
      if (conversationHistory && Array.isArray(conversationHistory)) {
        // Limit history length to prevent token overflow
        const recentHistory = conversationHistory.slice(-10);

        // Validate each message
        validatedHistory = recentHistory
          .filter(msg => {
            // Only allow user and assistant roles
            if (!msg || typeof msg !== 'object') return false;
            if (msg.role !== 'user' && msg.role !== 'assistant') return false;
            if (typeof msg.content !== 'string') return false;
            if (msg.content.length > 2000) return false;
            return true;
          })
          .map(msg => ({
            role: msg.role,
            content: msg.content
          }));
      }

      // Load AI chat config for template
      const chatConfig = await storage.getAiChatConfig();
      
      // Fetch abilities and traits details by ID - optimized to query only needed IDs
      const abilityIds = (Array.isArray(character.abilities) ? character.abilities : [])
        .map((id: any) => parseInt(String(id)))
        .filter((id: number) => !isNaN(id));

      const traitIds = (Array.isArray(character.traits) ? character.traits : [])
        .map((id: any) => parseInt(String(id)))
        .filter((id: number) => !isNaN(id));

      const characterAbilities = await storage.getAbilitiesByIds(abilityIds);
      const characterTraits = await storage.getTraitsByIds(traitIds);

      // Fetch world data if URL is configured
      let worldContext = "";
      if (process.env.WORLD_DATA_API_URL) {
        try {
          const worldResponse = await fetch(process.env.WORLD_DATA_API_URL);
          if (worldResponse.ok) {
            const worldData = await worldResponse.json();
            worldContext = `World Lore:\n${JSON.stringify(worldData, null, 2)}`;
          }
        } catch (error) {
          console.log("Could not fetch world data:", error);
        }
      }

      // Fetch battle history if enabled
      let battleHistory = "";
      if (chatConfig?.includeBattleHistory) {
        try {
          const battles = await storage.getBattlesForCharacter(id);
          if (battles && battles.length > 0) {
            const recentBattles = battles.slice(0, 5);
            battleHistory = `[BATTLE HISTORY]\n${recentBattles.map(b => {
              const won = b.winnerId === id;
              return `- ${won ? 'Victory' : 'Defeat'} against ${b.winnerId === id ? 'opponent' : 'opponent'}`;
            }).join('\n')}`;
          }
        } catch (error) {
          console.log("Could not fetch battle history:", error);
        }
      }

      // Fetch equipped gear if enabled
      let equippedGear = "";
      if (chatConfig?.includeEquippedGear) {
        try {
          const gear = await storage.getCharacterEquippedGear(id);
          if (gear && gear.length > 0) {
            equippedGear = `[EQUIPPED GEAR]\n${gear.map(g => {
              const name = g.inventoryItem?.gearPayload?.name || 'Unknown Item';
              return `- ${g.slot}: ${name}`;
            }).join('\n')}`;
          }
        } catch (error) {
          console.log("Could not fetch equipped gear:", error);
        }
      }

      // Build system prompt from template or use default
      let systemPrompt: string;
      if (chatConfig?.systemPromptTemplate) {
        systemPrompt = chatConfig.systemPromptTemplate
          .replace(/\{\{character_name\}\}/g, character.name)
          .replace(/\{\{race\}\}/g, character.race)
          .replace(/\{\{class\}\}/g, character.class)
          .replace(/\{\{faction\}\}/g, character.faction)
          .replace(/\{\{age\}\}/g, String(character.age || "Unknown"))
          .replace(/\{\{sex\}\}/g, character.sex || "Unknown")
          .replace(/\{\{level\}\}/g, String(character.level))
          .replace(/\{\{current_hp\}\}/g, String(character.currentHp))
          .replace(/\{\{max_hp\}\}/g, String(character.maxHp))
          .replace(/\{\{strength\}\}/g, String(character.strength))
          .replace(/\{\{intelligence\}\}/g, String(character.intelligence))
          .replace(/\{\{awareness\}\}/g, String(character.awareness))
          .replace(/\{\{speed\}\}/g, String(character.speed))
          .replace(/\{\{charisma\}\}/g, String(character.charisma))
          .replace(/\{\{accuracy\}\}/g, String(character.accuracy))
          .replace(/\{\{x_factor\}\}/g, String(character.xFactor))
          .replace(/\{\{constitution\}\}/g, String(character.constitution))
          .replace(/\{\{abilities\}\}/g, characterAbilities.map(a => `- ${a.name}: ${a.description}`).join('\n') || 'None')
          .replace(/\{\{traits\}\}/g, characterTraits.map(t => `- ${t.name}: ${t.description}`).join('\n') || 'None')
          .replace(/\{\{backstory\}\}/g, character.backstory || "No backstory provided yet.")
          .replace(/\{\{battle_history\}\}/g, battleHistory)
          .replace(/\{\{equipped_gear\}\}/g, equippedGear)
          .replace(/\{\{world_context\}\}/g, worldContext);
      } else {
        // Fallback default prompt
        systemPrompt = `You are ${character.name}, a ${character.race} ${character.class} from ${character.faction}.

Character Details:
- Age: ${character.age || "Unknown"}
- Sex: ${character.sex}
- Level: ${character.level}
- HP: ${character.currentHp}/${character.maxHp}

Stats:
- Strength: ${character.strength}
- Intelligence: ${character.intelligence}
- Awareness: ${character.awareness}
- Speed: ${character.speed}
- Charisma: ${character.charisma}
- Accuracy: ${character.accuracy}
- X-Factor: ${character.xFactor}
- Constitution: ${character.constitution}

Abilities:
${characterAbilities.map(a => `- ${a.name}: ${a.description}`).join('\n')}

Traits:
${characterTraits.map(t => `- ${t.name}: ${t.description}`).join('\n')}

Backstory:
${character.backstory || "No backstory provided yet."}

${battleHistory}
${equippedGear}
${worldContext}

Roleplay as this character. Stay in character, respond based on your personality, backstory, and capabilities. Be engaging and authentic to who you are.`;
      }

      // Set up SSE headers for streaming
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no'); // Disable buffering for nginx

      // Flush headers immediately
      res.flushHeaders();

      // Handle client disconnect
      let aborted = false;
      req.on('close', () => {
        aborted = true;
      });

      try {
        // Use Chat Completions API with configurable model and parameters
        const model = chatConfig?.model || AI_MODEL;
        const maxTokens = chatConfig?.maxTokens || 1000;
        const temperature = chatConfig?.temperature || 0.8;
        
        const messages: any[] = [
          { role: "system", content: systemPrompt }
        ];

        messages.push(...validatedHistory);
        messages.push({ role: "user", content: message });

        const stream = await openai.chat.completions.create({
          model,
          messages,
          max_tokens: maxTokens,
          temperature,
          stream: true,
        });

        for await (const chunk of stream) {
          if (aborted) break;

          const content = chunk.choices[0]?.delta?.content || '';
          if (content) {
            res.write(`data: ${JSON.stringify({ content })}\n\n`);
          }
        }

        if (!aborted) {
          res.write('data: [DONE]\n\n');
        }
      } catch (streamError) {
        console.error("Error during streaming:", streamError);
        if (!aborted) {
          res.write(`data: ${JSON.stringify({ error: "Stream error occurred" })}\n\n`);
        }
      }

      res.end();
    } catch (error) {
      console.error("Error in character chat:", error);
      if (!res.headersSent) {
        res.status(500).json({ message: "Failed to process chat" });
      } else {
        res.end();
      }
    }
  });

  // =============================================================================
  // CHARACTER CONVERSATION ROUTES (OpenAI Conversations API)
  // =============================================================================

  // List conversations for a character
  app.get("/api/characters/:id/conversations", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const characterId = parseInt(req.params.id);

      if (isNaN(characterId)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      const conversations = await storage.getCharacterConversations(characterId, user.id);
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  // Create a new conversation for a character
  app.post("/api/characters/:id/conversations", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const characterId = parseInt(req.params.id);
      const { title } = req.body;

      if (isNaN(characterId)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      const character = await storage.getCharacter(characterId);
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }

      // Create OpenAI conversation
      const openaiConversation = await openai.conversations.create();

      // Store in database
      const conversation = await storage.createCharacterConversation({
        characterId,
        userId: user.id,
        openaiConversationId: openaiConversation.id,
        title: title || `Chat with ${character.name}`,
        status: 'active',
      });

      res.json(conversation);
    } catch (error) {
      console.error("Error creating conversation:", error);
      res.status(500).json({ message: "Failed to create conversation" });
    }
  });

  // Get a specific conversation
  app.get("/api/conversations/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const conversationId = parseInt(req.params.id);

      if (isNaN(conversationId)) {
        return res.status(400).json({ message: "Invalid conversation ID" });
      }

      const conversation = await storage.getCharacterConversation(conversationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }

      // Check ownership
      if (conversation.userId !== user.id && user.role !== 'admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      res.json(conversation);
    } catch (error) {
      console.error("Error fetching conversation:", error);
      res.status(500).json({ message: "Failed to fetch conversation" });
    }
  });

  // Get conversation items/history from OpenAI
  app.get("/api/conversations/:id/items", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const conversationId = parseInt(req.params.id);

      if (isNaN(conversationId)) {
        return res.status(400).json({ message: "Invalid conversation ID" });
      }

      const conversation = await storage.getCharacterConversation(conversationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }

      if (conversation.userId !== user.id && user.role !== 'admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      // Fetch items from OpenAI
      const items = await openai.conversations.items.list(conversation.openaiConversationId);
      res.json(items.data);
    } catch (error) {
      console.error("Error fetching conversation items:", error);
      res.status(500).json({ message: "Failed to fetch conversation items" });
    }
  });

  // Archive a conversation
  app.post("/api/conversations/:id/archive", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const conversationId = parseInt(req.params.id);

      if (isNaN(conversationId)) {
        return res.status(400).json({ message: "Invalid conversation ID" });
      }

      const conversation = await storage.getCharacterConversation(conversationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }

      if (conversation.userId !== user.id && user.role !== 'admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      const archived = await storage.archiveCharacterConversation(conversationId);
      res.json(archived);
    } catch (error) {
      console.error("Error archiving conversation:", error);
      res.status(500).json({ message: "Failed to archive conversation" });
    }
  });

  // Delete a conversation
  app.delete("/api/conversations/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const conversationId = parseInt(req.params.id);

      if (isNaN(conversationId)) {
        return res.status(400).json({ message: "Invalid conversation ID" });
      }

      const conversation = await storage.getCharacterConversation(conversationId);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }

      if (conversation.userId !== user.id && user.role !== 'admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      // Delete from OpenAI
      try {
        await openai.conversations.del(conversation.openaiConversationId);
      } catch (e) {
        console.log("OpenAI conversation may already be deleted:", e);
      }

      // Delete from database
      await storage.deleteCharacterConversation(conversationId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting conversation:", error);
      res.status(500).json({ message: "Failed to delete conversation" });
    }
  });

  // Chat with character using Conversations + Responses API
  app.post("/api/characters/:id/chat-v2", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const characterId = parseInt(req.params.id);
      
      if (isNaN(characterId)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      const { message, conversationId } = req.body;
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ message: "Message is required" });
      }

      if (message.length > 2000) {
        return res.status(400).json({ message: "Message too long (max 2000 characters)" });
      }

      const character = await storage.getCharacter(characterId);
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }

      // Get or create conversation
      let conversation = conversationId 
        ? await storage.getCharacterConversation(conversationId)
        : await storage.getActiveCharacterConversation(characterId, user.id);

      if (!conversation) {
        // Create new OpenAI conversation
        const openaiConversation = await openai.conversations.create();
        conversation = await storage.createCharacterConversation({
          characterId,
          userId: user.id,
          openaiConversationId: openaiConversation.id,
          title: `Chat with ${character.name}`,
          status: 'active',
        });
      }

      // Check ownership
      if (conversation.userId !== user.id && user.role !== 'admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      // Load AI chat config for model settings and system prompt
      const chatConfig = await storage.getAiChatConfig();
      
      // Build system instructions from template
      const abilityIds = (Array.isArray(character.abilities) ? character.abilities : [])
        .map((id: any) => parseInt(String(id)))
        .filter((id: number) => !isNaN(id));
      const traitIds = (Array.isArray(character.traits) ? character.traits : [])
        .map((id: any) => parseInt(String(id)))
        .filter((id: number) => !isNaN(id));

      const characterAbilities = await storage.getAbilitiesByIds(abilityIds);
      const characterTraits = await storage.getTraitsByIds(traitIds);

      let battleHistory = "";
      if (chatConfig?.includeBattleHistory) {
        try {
          const battles = await storage.getBattlesForCharacter(characterId);
          if (battles && battles.length > 0) {
            const recentBattles = battles.slice(0, 5);
            battleHistory = `[BATTLE HISTORY]\n${recentBattles.map(b => {
              const won = b.winnerId === characterId;
              return `- ${won ? 'Victory' : 'Defeat'}`;
            }).join('\n')}`;
          }
        } catch (error) {
          console.log("Could not fetch battle history:", error);
        }
      }

      let equippedGear = "";
      if (chatConfig?.includeEquippedGear) {
        try {
          const gear = await storage.getCharacterEquippedGear(characterId);
          if (gear && gear.length > 0) {
            equippedGear = `[EQUIPPED GEAR]\n${gear.map(g => {
              const name = g.inventoryItem?.gearPayload?.name || 'Unknown Item';
              return `- ${g.slot}: ${name}`;
            }).join('\n')}`;
          }
        } catch (error) {
          console.log("Could not fetch equipped gear:", error);
        }
      }

      // Build instructions from template
      let instructions = chatConfig?.systemPromptTemplate || `You are ${character.name}, a ${character.race} ${character.class}.`;
      instructions = instructions
        .replace(/\{\{character_name\}\}/g, character.name)
        .replace(/\{\{race\}\}/g, character.race)
        .replace(/\{\{class\}\}/g, character.class)
        .replace(/\{\{faction\}\}/g, character.faction)
        .replace(/\{\{age\}\}/g, String(character.age || "Unknown"))
        .replace(/\{\{sex\}\}/g, character.sex || "Unknown")
        .replace(/\{\{level\}\}/g, String(character.level))
        .replace(/\{\{current_hp\}\}/g, String(character.currentHp))
        .replace(/\{\{max_hp\}\}/g, String(character.maxHp))
        .replace(/\{\{strength\}\}/g, String(character.strength))
        .replace(/\{\{intelligence\}\}/g, String(character.intelligence))
        .replace(/\{\{awareness\}\}/g, String(character.awareness))
        .replace(/\{\{speed\}\}/g, String(character.speed))
        .replace(/\{\{charisma\}\}/g, String(character.charisma))
        .replace(/\{\{accuracy\}\}/g, String(character.accuracy))
        .replace(/\{\{x_factor\}\}/g, String(character.xFactor))
        .replace(/\{\{constitution\}\}/g, String(character.constitution))
        .replace(/\{\{abilities\}\}/g, characterAbilities.map(a => `- ${a.name}: ${a.description}`).join('\n') || 'None')
        .replace(/\{\{traits\}\}/g, characterTraits.map(t => `- ${t.name}: ${t.description}`).join('\n') || 'None')
        .replace(/\{\{backstory\}\}/g, character.backstory || "No backstory provided yet.")
        .replace(/\{\{battle_history\}\}/g, battleHistory)
        .replace(/\{\{equipped_gear\}\}/g, equippedGear)
        .replace(/\{\{world_context\}\}/g, "");

      // Set up SSE headers for streaming
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders();

      let aborted = false;
      req.on('close', () => {
        aborted = true;
      });

      try {
        const model = chatConfig?.model || 'gpt-4o';
        const maxTokens = chatConfig?.maxTokens || 1000;
        const temperature = chatConfig?.temperature || 0.8;

        // Use Responses API with conversation
        const response = await openai.responses.create({
          model,
          input: message,
          instructions,
          conversation: conversation.openaiConversationId,
          max_output_tokens: maxTokens,
          temperature,
          stream: true,
        } as any);

        // Stream the response
        for await (const event of response as any) {
          if (aborted) break;

          if (event.type === 'response.output_text.delta') {
            const content = event.delta || '';
            if (content) {
              res.write(`data: ${JSON.stringify({ content })}\n\n`);
            }
          }
        }

        // Update conversation metadata
        await storage.updateCharacterConversation(conversation.id, {
          messageCount: (conversation.messageCount || 0) + 2,
          lastMessageAt: new Date(),
        });

        if (!aborted) {
          res.write(`data: ${JSON.stringify({ conversationId: conversation.id })}\n\n`);
          res.write('data: [DONE]\n\n');
        }
      } catch (streamError) {
        console.error("Error during streaming:", streamError);
        if (!aborted) {
          res.write(`data: ${JSON.stringify({ error: "Stream error occurred" })}\n\n`);
        }
      }

      res.end();
    } catch (error) {
      console.error("Error in character chat v2:", error);
      if (!res.headersSent) {
        res.status(500).json({ message: "Failed to process chat" });
      } else {
        res.end();
      }
    }
  });

  // Character Gear Equipment routes

  // Get equipped gear for a character
  app.get("/api/characters/:id/gear", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const characterId = parseInt(req.params.id);

      if (isNaN(characterId)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      // Validate character exists and ownership
      const character = await storage.getCharacter(characterId);
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }

      // Non-admins can only access their own characters
      if (user.role !== 'admin' && character.createdBy !== user.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      const equippedGear = await storage.getCharacterEquippedGear(characterId);
      
      // Enhance gear with thumbnail data to avoid client-side image lookup
      const enhancedGear = await Promise.all(equippedGear.map(async (gear) => {
        if (gear.inventoryItem?.gearPayload?.affixes) {
          const baseItemAffix = gear.inventoryItem.gearPayload.affixes.find(
            (affix: any) => affix.subsection === 'item'
          );
          if (baseItemAffix && baseItemAffix.thumbnailId) {
            const image = await storage.getImage(baseItemAffix.thumbnailId);
            return {
              ...gear,
              thumbnailData: image?.imageData || null
            };
          }
        }
        return { ...gear, thumbnailData: null };
      }));
      
      res.json(enhancedGear);
    } catch (error) {
      console.error("Error fetching equipped gear:", error);
      res.status(500).json({ message: "Failed to fetch equipped gear" });
    }
  });

  // Get available gear for a specific slot
  app.get("/api/characters/:id/available-gear/:slot", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const characterId = parseInt(req.params.id);
      const slot = req.params.slot;

      if (isNaN(characterId)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      if (!['weapon', 'armor', 'item'].includes(slot)) {
        return res.status(400).json({ message: "Invalid slot type. Must be weapon, armor, or item" });
      }

      // Validate character exists and ownership
      const character = await storage.getCharacter(characterId);
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }

      // Non-admins can only access their own characters
      if (user.role !== 'admin' && character.createdBy !== user.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      const availableGear = await storage.getAvailableGearForSlot(user.id, slot as 'weapon' | 'armor' | 'item');
      console.log(`[GET available-gear] User ${user.id}, slot ${slot}, found ${availableGear.length} items`);
      availableGear.forEach((item, idx) => {
        console.log(`  [${idx}] ID ${item.id}: gearPayload type=${typeof item.gearPayload}, isNull=${item.gearPayload === null}, keys=${item.gearPayload ? Object.keys(item.gearPayload).join(',') : 'N/A'}`);
        if (item.gearPayload) {
          console.log(`      section=${item.gearPayload.section}, affixes count=${item.gearPayload.affixes?.length || 0}`);
        }
      });
      res.json(availableGear);
    } catch (error) {
      console.error("Error fetching available gear:", error);
      res.status(500).json({ message: "Failed to fetch available gear" });
    }
  });

  // Equip gear to a character
  app.post("/api/characters/:id/equip", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const characterId = parseInt(req.params.id);
      const { slot, inventoryId } = req.body;

      if (isNaN(characterId)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      if (!slot || !inventoryId) {
        return res.status(400).json({ message: "Slot and inventoryId are required" });
      }

      if (!['weapon', 'armor', 'item'].includes(slot)) {
        return res.status(400).json({ message: "Invalid slot type. Must be weapon, armor, or item" });
      }

      const equipped = await storage.equipGear(characterId, slot, inventoryId, user.id);
      res.json(equipped);
    } catch (error) {
      console.error("Error equipping gear:", error);
      const message = error instanceof Error ? error.message : "Failed to equip gear";

      // Parse structured error codes from storage layer
      if (message.startsWith('OWNERSHIP_ERROR:')) {
        return res.status(403).json({ message: "You do not own this " + message.split(':')[1] });
      }
      if (message === 'CHARACTER_NOT_FOUND') {
        return res.status(404).json({ message: "Character not found" });
      }
      if (message === 'INVENTORY_NOT_FOUND') {
        return res.status(404).json({ message: "Inventory item not found" });
      }
      if (message.startsWith('CONFLICT:')) {
        return res.status(409).json({ message: "This gear is already equipped" });
      }
      if (message.startsWith('SLOT_MISMATCH:')) {
        const [, requestedSlot, actualSection] = message.split(':');
        return res.status(400).json({ message: `This item cannot be equipped in the ${requestedSlot} slot (it's a ${actualSection})` });
      }
      if (message === 'ZERO_QUANTITY' || message === 'NOT_GEAR') {
        return res.status(400).json({ message: "Invalid inventory item" });
      }

      res.status(500).json({ message: "Failed to equip gear" });
    }
  });

  // Unequip gear from a character
  app.post("/api/characters/:id/unequip", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const characterId = parseInt(req.params.id);
      const { slot } = req.body;

      if (isNaN(characterId)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      if (!slot) {
        return res.status(400).json({ message: "Slot is required" });
      }

      if (!['weapon', 'armor', 'item'].includes(slot)) {
        return res.status(400).json({ message: "Invalid slot type. Must be weapon, armor, or item" });
      }

      // Validate character exists and ownership
      const character = await storage.getCharacter(characterId);
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }

      // Non-admins can only access their own characters
      if (user.role !== 'admin' && character.createdBy !== user.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      const success = await storage.unequipGear(characterId, slot);
      if (!success) {
        return res.status(404).json({ message: "No gear equipped in this slot" });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error unequipping gear:", error);
      res.status(500).json({ message: "Failed to unequip gear" });
    }
  });

  // Ability routes

  // Lightweight reference data endpoints for dropdowns (returns only id/name pairs)
  app.get("/api/reference/abilities", requireAuth, async (_req: Request, res: Response) => {
    try {
      const abilities = await storage.getAbilities();
      res.json(abilities.map(a => ({ id: a.id, name: a.name, class: a.class })));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch ability references" });
    }
  });

  app.get("/api/reference/traits", requireAuth, async (_req: Request, res: Response) => {
    try {
      const traits = await storage.getTraits();
      res.json(traits.map(t => ({ id: t.id, name: t.name })));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch trait references" });
    }
  });

  app.get("/api/reference/characters", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      let characters = await storage.getCharacters();
      if (user.role !== 'admin') {
        characters = characters.filter(c => c.createdBy === user.id);
      }
      res.json(characters.map(c => ({ id: c.id, name: c.name, class: c.characterClass, portrait: c.portrait })));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch character references" });
    }
  });

  app.get("/api/reference/npcs", requireAuth, async (_req: Request, res: Response) => {
    try {
      const npcs = await storage.getNpcs();
      res.json(npcs.map(n => ({ id: n.id, name: n.name, class: n.characterClass })));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch NPC references" });
    }
  });

  app.get("/api/reference/classes", requireAuth, async (_req: Request, res: Response) => {
    try {
      const classes = await storage.getClasses();
      res.json(classes.map(c => ({ id: c.id, name: c.name, slug: c.slug })));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch class references" });
    }
  });

  app.get("/api/reference/factions", requireAuth, async (_req: Request, res: Response) => {
    try {
      const factions = await storage.getFactions();
      res.json(factions.map(f => ({ id: f.id, name: f.name })));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch faction references" });
    }
  });

  // Get all abilities
  app.get("/api/abilities", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const abilities = await storage.getAbilities();
      res.json(abilities);
    } catch (error) {
      console.error("Error fetching abilities:", error);
      res.status(500).json({ message: "Failed to fetch abilities" });
    }
  });

  // Get ability by ID with its effects
  app.get("/api/abilities/:id", requireRole('admin'), async (req: Request, res: Response) => {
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
  app.post("/api/abilities", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const validatedData = insertAbilitySchema.parse(req.body);
      const ability = await storage.createAbility(validatedData);

      // Auto-save thumbnail to image library
      if (validatedData.thumbnail) {
        await autoSaveImageToLibrary(
          validatedData.thumbnail,
          `${ability.name} Thumbnail`,
          'Ability',
          `Thumbnail for ability ${ability.name}`
        );
      }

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
  app.patch("/api/abilities/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ability ID" });
      }

      // Get existing ability for comparison
      const existingAbility = await storage.getAbility(id);

      const updates = req.body;
      const ability = await storage.updateAbility(id, updates);

      if (!ability) {
        return res.status(404).json({ message: "Ability not found" });
      }

      // Auto-save thumbnail to image library if it changed
      if (updates.thumbnail && existingAbility && updates.thumbnail !== existingAbility.thumbnail) {
        await autoSaveImageToLibrary(
          updates.thumbnail,
          `${ability.name} Thumbnail`,
          'Ability',
          `Thumbnail for ability ${ability.name}`
        );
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
  app.delete("/api/abilities/:id", requireRole('admin'), async (req: Request, res: Response) => {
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
  app.get("/api/traits", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const traits = await storage.getTraits();
      res.json(traits);
    } catch (error) {
      console.error("Error fetching traits:", error);
      res.status(500).json({ message: "Failed to fetch traits" });
    }
  });

  // Get trait by ID
  app.get("/api/traits/:id", requireRole('admin'), async (req: Request, res: Response) => {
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
  app.post("/api/traits", requireRole('admin'), async (req: Request, res: Response) => {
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
  app.patch("/api/traits/:id", requireRole('admin'), async (req: Request, res: Response) => {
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
  app.delete("/api/traits/:id", requireRole('admin'), async (req: Request, res: Response) => {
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

  // Class routes
  
  // Get all classes
  app.get("/api/classes", cacheLong, async (_req: Request, res: Response) => {
    try {
      const classes = await storage.getClasses();
      res.json(classes);
    } catch (error) {
      console.error("Error fetching classes:", error);
      res.status(500).json({ message: "Failed to fetch classes" });
    }
  });

  // Get class by ID
  app.get("/api/classes/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid class ID" });
      }

      const classData = await storage.getClass(id);
      if (!classData) {
        return res.status(404).json({ message: "Class not found" });
      }

      res.json(classData);
    } catch (error) {
      console.error("Error fetching class:", error);
      res.status(500).json({ message: "Failed to fetch class" });
    }
  });

  // Create new class
  app.post("/api/classes", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const classData = insertClassSchema.parse(req.body);
      // Auto-generate slug if not provided or empty
      if (!classData.slug || classData.slug.trim() === '') {
        classData.slug = classData.name
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
      }
      const newClass = await storage.createClass(classData);
      res.status(201).json(newClass);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating class:", error);
      res.status(500).json({ message: "Failed to create class" });
    }
  });

  // Update class
  app.patch("/api/classes/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid class ID" });
      }

      // Preprocess: Remove empty slug from updates before validation
      const requestBody = { ...req.body };
      if (requestBody.slug !== undefined && requestBody.slug.trim() === '') {
        delete requestBody.slug; // Remove empty slug so validation doesn't see it
      }

      const updates = classSchema.partial().parse(requestBody);
      
      // Auto-regenerate slug if name is updated but slug was not provided
      if (updates.name && !updates.slug) {
        updates.slug = updates.name
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
      }
      
      const classData = await storage.updateClass(id, updates);

      if (!classData) {
        return res.status(404).json({ message: "Class not found" });
      }

      res.json(classData);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating class:", error);
      res.status(500).json({ message: "Failed to update class" });
    }
  });

  // Delete class
  app.delete("/api/classes/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid class ID" });
      }

      const success = await storage.deleteClass(id);
      if (!success) {
        return res.status(404).json({ message: "Class not found" });
      }

      res.status(204).end();
    } catch (error) {
      console.error("Error deleting class:", error);
      res.status(500).json({ message: "Failed to delete class" });
    }
  });

  // Position routes
  
  // Get all positions
  app.get("/api/positions", cacheLong, async (_req: Request, res: Response) => {
    try {
      const positions = await storage.getPositions();
      res.json(positions);
    } catch (error) {
      console.error("Error fetching positions:", error);
      res.status(500).json({ message: "Failed to fetch positions" });
    }
  });

  // Get position by ID
  app.get("/api/positions/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid position ID" });
      }

      const positionData = await storage.getPosition(id);
      if (!positionData) {
        return res.status(404).json({ message: "Position not found" });
      }

      res.json(positionData);
    } catch (error) {
      console.error("Error fetching position:", error);
      res.status(500).json({ message: "Failed to fetch position" });
    }
  });

  // Create new position
  app.post("/api/positions", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const positionData = insertPositionSchema.parse(req.body);
      // Auto-generate slug if not provided or empty
      if (!positionData.slug || positionData.slug.trim() === '') {
        positionData.slug = positionData.name
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
      }
      const newPosition = await storage.createPosition(positionData);
      res.status(201).json(newPosition);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating position:", error);
      res.status(500).json({ message: "Failed to create position" });
    }
  });

  // Update position
  app.patch("/api/positions/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid position ID" });
      }

      // Preprocess: Remove empty slug from updates before validation
      const requestBody = { ...req.body };
      if (requestBody.slug !== undefined && requestBody.slug.trim() === '') {
        delete requestBody.slug;
      }

      const updates = positionSchema.partial().parse(requestBody);
      
      // Auto-regenerate slug if name is updated but slug was not provided
      if (updates.name && !updates.slug) {
        updates.slug = updates.name
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
      }
      
      const positionData = await storage.updatePosition(id, updates);

      if (!positionData) {
        return res.status(404).json({ message: "Position not found" });
      }

      res.json(positionData);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating position:", error);
      res.status(500).json({ message: "Failed to update position" });
    }
  });

  // Delete position
  app.delete("/api/positions/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid position ID" });
      }

      const success = await storage.deletePosition(id);
      if (!success) {
        return res.status(404).json({ message: "Position not found" });
      }

      res.status(204).end();
    } catch (error) {
      console.error("Error deleting position:", error);
      res.status(500).json({ message: "Failed to delete position" });
    }
  });

  // Team Roster routes

  // Get current user's team roster with character details
  app.get("/api/team-roster", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const roster = await storage.getTeamRoster(userId);
      
      // Fetch character details for each roster entry
      const rosterWithCharacters = await Promise.all(
        roster.map(async (entry) => {
          if (entry.characterId) {
            const character = await storage.getCharacter(entry.characterId);
            return { ...entry, character };
          }
          return entry;
        })
      );

      res.json(rosterWithCharacters);
    } catch (error) {
      console.error("Error fetching team roster:", error);
      res.status(500).json({ message: "Failed to fetch team roster" });
    }
  });

  // Update a team roster slot
  app.put("/api/team-roster", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const { positionSlug, slotIndex, characterId } = req.body;

      if (!positionSlug || slotIndex === undefined) {
        return res.status(400).json({ message: "positionSlug and slotIndex are required" });
      }

      // Validate that the character belongs to the user or is an admin character (if characterId is provided)
      if (characterId !== null) {
        const character = await storage.getCharacter(characterId);
        if (!character) {
          return res.status(404).json({ message: "Character not found" });
        }
        if (character.createdBy !== userId && character.characterType !== 'admin') {
          return res.status(403).json({ message: "You can only assign your own characters or admin characters" });
        }

        // Validate that the character's class is allowed for this position
        const positions = await storage.getPositions();
        const position = positions.find(p => p.slug === positionSlug && p.active);
        if (!position) {
          return res.status(404).json({ message: "Position not found or inactive" });
        }

        // Check if position has class restrictions
        const allowedClasses = position.allowedClasses as string[];
        if (allowedClasses.length > 0) {
          // Get the character's class slug
          const classes = await storage.getClasses();
          const characterClass = classes.find(c => c.name === character.class);
          const characterClassSlug = characterClass?.slug;

          if (!characterClassSlug || !allowedClasses.includes(characterClassSlug)) {
            return res.status(400).json({ 
              message: `This character's class (${character.class}) is not allowed for this position` 
            });
          }
        }
      }

      const updatedRoster = await storage.setTeamRosterSlot(userId, positionSlug, slotIndex, characterId);
      res.json(updatedRoster);
    } catch (error) {
      console.error("Error updating team roster:", error);
      res.status(500).json({ message: "Failed to update team roster" });
    }
  });

  // Get character scores for roster display (Last and Season columns)
  app.get("/api/team-roster/character-scores", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const roster = await storage.getTeamRoster(userId);
      
      // Get active season
      const activeSeason = await storage.getActiveSeason();
      
      // Build scores map for each character in roster
      const characterScores: Record<number, { lastScore: number | null; seasonTotal: number }> = {};
      
      for (const entry of roster) {
        if (entry.characterId) {
          let lastScore: number | null = null;
          let seasonTotal = 0;
          
          if (activeSeason) {
            // Get season total from character scores table
            const charSeasonScore = await storage.getSeasonCharacterScore(activeSeason.id, entry.characterId);
            seasonTotal = charSeasonScore?.totalPoints ?? 0;
            
            // Get most recent score event for this character
            const allScoreEvents = await storage.getSeasonScoreEvents(activeSeason.id);
            const charEvents = allScoreEvents.filter(e => e.characterId === entry.characterId);
            if (charEvents.length > 0) {
              // Events are ordered by createdAt desc, so first is most recent
              lastScore = charEvents[0].points;
            }
          }
          
          characterScores[entry.characterId] = { lastScore, seasonTotal };
        }
      }
      
      res.json(characterScores);
    } catch (error) {
      console.error("Error fetching roster character scores:", error);
      res.status(500).json({ message: "Failed to fetch character scores" });
    }
  });

  // Get character battle counts for roster display (unique scenario executions per season and total)
  app.get("/api/team-roster/battle-counts", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const roster = await storage.getTeamRoster(userId);
      
      // Get active season
      const activeSeason = await storage.getActiveSeason();
      
      // Get character IDs from roster
      const rosterCharacterIds = roster
        .filter(entry => entry.characterId !== null)
        .map(entry => entry.characterId as number);
      
      // Build battle counts map for each character in roster
      const battleCounts: Record<number, { season: number; total: number }> = {};
      
      // Initialize all roster characters with 0 counts
      for (const characterId of rosterCharacterIds) {
        battleCounts[characterId] = { season: 0, total: 0 };
      }
      
      // Get all score events for roster characters across all seasons (for total count)
      const allTimeEvents = await storage.getCharacterScoreEventsAllSeasons(rosterCharacterIds);
      
      // Calculate total battle counts (unique executions across all seasons)
      for (const characterId of rosterCharacterIds) {
        const charEvents = allTimeEvents.filter(e => e.characterId === characterId);
        const uniqueExecutions = new Set(charEvents.map(e => e.scenarioExecutionId));
        battleCounts[characterId].total = uniqueExecutions.size;
      }
      
      // Calculate season battle counts if there's an active season
      if (activeSeason) {
        const seasonEvents = allTimeEvents.filter(e => e.seasonId === activeSeason.id);
        
        for (const characterId of rosterCharacterIds) {
          const charEvents = seasonEvents.filter(e => e.characterId === characterId);
          const uniqueExecutions = new Set(charEvents.map(e => e.scenarioExecutionId));
          battleCounts[characterId].season = uniqueExecutions.size;
        }
      }
      
      res.json(battleCounts);
    } catch (error) {
      console.error("Error fetching roster battle counts:", error);
      res.status(500).json({ message: "Failed to fetch battle counts" });
    }
  });

  // Get eligible characters for a position
  app.get("/api/team-roster/eligible-characters/:positionSlug", requireAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const { positionSlug } = req.params;
      const slotIndex = req.query.slotIndex ? parseInt(req.query.slotIndex as string) : 0;

      // Get the position to check class restrictions
      const positions = await storage.getPositions();
      const position = positions.find(p => p.slug === positionSlug && p.active);
      if (!position) {
        return res.status(404).json({ message: "Position not found or inactive" });
      }

      // Get all characters (user's own + admin characters)
      const allCharacters = await storage.getCharacters();
      
      // Filter to include:
      // 1. Characters created by this user (createdBy === userId)
      // 2. Admin characters (characterType === 'admin')
      // 3. Characters with null createdBy (legacy admin characters)
      const availableCharacters = allCharacters.filter(c => {
        const isUserOwned = c.createdBy === userId;
        const isAdminCharacter = c.characterType === 'admin';
        const isLegacyAdmin = c.createdBy === null || c.createdBy === undefined;
        
        return isUserOwned || isAdminCharacter || isLegacyAdmin;
      });

      // Get user's current roster to filter out already-assigned characters
      const currentRoster = await storage.getTeamRoster(userId);
      
      // Find the character currently assigned to THIS slot (if any)
      const currentSlotAssignment = currentRoster.find(
        slot => slot.positionSlug === positionSlug && slot.slotIndex === slotIndex
      );
      const currentSlotCharacterId = currentSlotAssignment?.characterId;
      
      // Get all assigned character IDs EXCEPT the one in the current slot
      const assignedCharacterIds = currentRoster
        .filter(slot => 
          slot.characterId !== null && 
          slot.characterId !== currentSlotCharacterId
        )
        .map(slot => slot.characterId);

      // Filter out characters that are already assigned to OTHER roster slots
      const unassignedCharacters = availableCharacters.filter(c => 
        !assignedCharacterIds.includes(c.id)
      );

      // Filter by allowed classes if position has restrictions
      const allowedClasses = position.allowedClasses as string[];
      
      if (allowedClasses.length > 0) {
        const classes = await storage.getClasses();
        const eligibleCharacters = unassignedCharacters.filter(character => {
          const characterClass = classes.find(c => c.name === character.class);
          return characterClass && allowedClasses.includes(characterClass.slug);
        });
        return res.json(eligibleCharacters);
      }

      // No restrictions - all unassigned characters are eligible
      res.json(unassignedCharacters);
    } catch (error) {
      console.error("Error fetching eligible characters:", error);
      res.status(500).json({ message: "Failed to fetch eligible characters" });
    }
  });

  // Faction routes

  // Get all factions
  app.get("/api/factions", async (_req: Request, res: Response) => {
    try {
      const factions = await storage.getFactions();
      res.json(factions);
    } catch (error) {
      console.error("Error fetching factions:", error);
      res.status(500).json({ message: "Failed to fetch factions" });
    }
  });

  // Get faction by ID
  app.get("/api/factions/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid faction ID" });
      }

      const faction = await storage.getFaction(id);
      if (!faction) {
        return res.status(404).json({ message: "Faction not found" });
      }

      res.json(faction);
    } catch (error) {
      console.error("Error fetching faction:", error);
      res.status(500).json({ message: "Failed to fetch faction" });
    }
  });

  // Create new faction
  app.post("/api/factions", async (req: Request, res: Response) => {
    try {
      const validatedData = insertFactionSchema.parse(req.body);
      const newFaction = await storage.createFaction(validatedData);
      // Refetch to include thumbnail data
      const factionWithThumbnail = await storage.getFaction(newFaction.id);
      res.status(201).json(factionWithThumbnail);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating faction:", error);
      res.status(500).json({ message: "Failed to create faction" });
    }
  });

  // Update faction
  app.patch("/api/factions/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid faction ID" });
      }

      const updates = req.body;
      const faction = await storage.updateFaction(id, updates);

      if (!faction) {
        return res.status(404).json({ message: "Faction not found" });
      }

      // Refetch to include thumbnail data
      const factionWithThumbnail = await storage.getFaction(id);
      res.json(factionWithThumbnail);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating faction:", error);
      res.status(500).json({ message: "Failed to update faction" });
    }
  });

  // Delete faction
  app.delete("/api/factions/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid faction ID" });
      }

      const success = await storage.deleteFaction(id);
      if (!success) {
        return res.status(404).json({ message: "Faction not found" });
      }

      res.status(204).end();
    } catch (error) {
      console.error("Error deleting faction:", error);
      res.status(500).json({ message: "Failed to delete faction" });
    }
  });

  // Search factions
  app.get("/api/factions/search/:query", async (req: Request, res: Response) => {
    try {
      const query = req.params.query || "";
      const factions = await storage.searchFactions(query);
      res.json(factions);
    } catch (error) {
      console.error("Error searching factions:", error);
      res.status(500).json({ message: "Failed to search factions" });
    }
  });

  // Image routes

  // Get lightweight image list (metadata only, no base64 data) - FAST
  // Supports optional category query parameter: /api/images/list?category=map
  app.get("/api/images/list", requireAuth, async (req: Request, res: Response) => {
    try {
      const category = req.query.category as string | undefined;
      const images = category
        ? await storage.getImagesMetadataByCategory(category)
        : await storage.getImagesMetadata();
      res.json(images);
    } catch (error) {
      console.error("Error fetching images metadata:", error);
      res.status(500).json({ message: "Failed to fetch images metadata" });
    }
  });

  // Get all images with full data (all authenticated users can view) - SLOW, use /api/images/list when possible
  // Supports optional category query parameter: /api/images?category=map
  app.get("/api/images", requireAuth, async (req: Request, res: Response) => {
    try {
      const category = req.query.category as string | undefined;
      const images = category
        ? await storage.getImagesByCategory(category)
        : await storage.getImages();
      res.json(images);
    } catch (error) {
      console.error("Error fetching images:", error);
      res.status(500).json({ message: "Failed to fetch images" });
    }
  });

  // Get images by category with full data (all authenticated users can view)
  app.get("/api/images/category/:category", requireAuth, async (req: Request, res: Response) => {
    try {
      const category = req.params.category;
      const images = await storage.getImagesByCategory(category);
      res.json(images);
    } catch (error) {
      console.error("Error fetching images by category:", error);
      res.status(500).json({ message: "Failed to fetch images by category" });
    }
  });

  // Get image by name - FAST single image lookup
  app.get("/api/images/by-name/:name", requireAuth, cacheLong, async (req: Request, res: Response) => {
    try {
      const name = decodeURIComponent(req.params.name);
      const image = await storage.getImageByName(name);
      if (!image) {
        return res.status(404).json({ message: "Image not found" });
      }
      res.json(image);
    } catch (error) {
      console.error("Error fetching image by name:", error);
      res.status(500).json({ message: "Failed to fetch image by name" });
    }
  });

  // Get image by ID (all authenticated users can view)
  app.get("/api/images/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid image ID" });
      }

      const image = await storage.getImage(id);
      if (!image) {
        return res.status(404).json({ message: "Image not found" });
      }

      res.json(image);
    } catch (error) {
      console.error("Error fetching image:", error);
      res.status(500).json({ message: "Failed to fetch image" });
    }
  });

  // Serve image as binary data with caching (optimized for direct image loading)
  // This endpoint serves the actual image file instead of JSON with base64
  app.get("/api/images/:id/file", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid image ID" });
      }

      const image = await storage.getImage(id);
      if (!image || !image.imageData) {
        return res.status(404).json({ message: "Image not found" });
      }

      // Parse the data URL to get the content type and binary data
      const matches = image.imageData.match(/^data:([^;]+);base64,(.+)$/);
      if (!matches) {
        return res.status(400).json({ message: "Invalid image data format" });
      }

      const contentType = matches[1];
      const base64Data = matches[2];
      const imageBuffer = Buffer.from(base64Data, 'base64');

      // Set aggressive caching headers (images don't change often)
      res.set({
        'Content-Type': contentType,
        'Content-Length': imageBuffer.length,
        'Cache-Control': 'public, max-age=86400, immutable', // 24 hours
        'ETag': `"${id}-${image.imageData.length}"`,
      });

      res.send(imageBuffer);
    } catch (error) {
      console.error("Error serving image file:", error);
      res.status(500).json({ message: "Failed to serve image" });
    }
  });

  // Create new image
  app.post("/api/images", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const validatedData = insertImageSchema.parse(req.body);
      const image = await storage.createImage(validatedData);
      res.status(201).json(image);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating image:", error);
      res.status(500).json({ message: "Failed to create image" });
    }
  });

  // Update image
  app.patch("/api/images/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid image ID" });
      }

      const image = await storage.updateImage(id, req.body);

      if (!image) {
        return res.status(404).json({ message: "Image not found" });
      }

      res.json(image);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating image:", error);
      res.status(500).json({ message: "Failed to update image" });
    }
  });

  // Delete image
  app.delete("/api/images/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid image ID" });
      }

      const success = await storage.deleteImage(id);
      if (!success) {
        return res.status(404).json({ message: "Image not found" });
      }

      res.status(204).end();
    } catch (error: any) {
      console.error("Error deleting image:", error);

      // Check if this is a foreign key constraint violation
      if (error.code === '23503') {
        // Extract which table is referencing this image
        const tableMatch = error.detail?.match(/table "(\w+)"/);
        const tableName = tableMatch ? tableMatch[1] : 'another table';

        return res.status(409).json({
          message: `Cannot delete image because it is being used by ${tableName}. Please remove the reference first.`
        });
      }

      res.status(500).json({ message: "Failed to delete image" });
    }
  });

  // Search images (all authenticated users can search)
  app.get("/api/images/search/:query", requireAuth, async (req: Request, res: Response) => {
    try {
      const query = req.params.query || "";
      const images = await storage.searchImages(query);
      res.json(images);
    } catch (error) {
      console.error("Error searching images:", error);
      res.status(500).json({ message: "Failed to search images" });
    }
  });

  // NPC routes

  // Get all NPCs
  app.get("/api/npcs", requireRole('admin'), async (_req: Request, res: Response) => {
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
  app.get("/api/npcs/:id", requireRole('admin'), async (req: Request, res: Response) => {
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
  app.post("/api/npcs", requireRole('admin'), async (req: Request, res: Response) => {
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

      // Auto-save portrait to image library
      if (validatedData.portrait) {
        await autoSaveImageToLibrary(
          validatedData.portrait,
          `${npc.name} Portrait`,
          'NPC',
          `Portrait for NPC ${npc.name}`
        );
      }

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
  app.patch("/api/npcs/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid NPC ID" });
      }

      // Get existing NPC for comparison
      const existingNpc = await storage.getNpc(id);

      // Validate request body using Zod schema
      const validatedData = npcSchema.partial().parse(req.body);

      // Update the NPC
      const npc = await storage.updateNpc(id, validatedData);
      if (!npc) {
        return res.status(404).json({ message: "NPC not found" });
      }

      // Auto-save portrait to image library if it changed
      if (validatedData.portrait && existingNpc && validatedData.portrait !== existingNpc.portrait) {
        await autoSaveImageToLibrary(
          validatedData.portrait,
          `${npc.name} Portrait`,
          'NPC',
          `Portrait for NPC ${npc.name}`
        );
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
  app.delete("/api/npcs/:id", requireRole('admin'), async (req: Request, res: Response) => {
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
      (character.abilities as string[]).map(async (abilityId: string) => {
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

  // =============================================================================
  // REWARDS ROUTES
  // =============================================================================

  // Get all rewards
  app.get("/api/rewards", async (req, res) => {
    try {
      const rewards = await storage.getRewards();
      res.json(rewards);
    } catch (error) {
      console.error("Error fetching rewards:", error);
      res.status(500).json({ message: "Failed to fetch rewards" });
    }
  });

  // Get reward by ID
  app.get("/api/rewards/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid reward ID" });
      }

      const reward = await storage.getReward(id);
      if (!reward) {
        return res.status(404).json({ message: "Reward not found" });
      }

      res.json(reward);
    } catch (error) {
      console.error("Error fetching reward:", error);
      res.status(500).json({ message: "Failed to fetch reward" });
    }
  });

  // Create new reward
  app.post("/api/rewards", async (req, res) => {
    try {
      const { success, data, error } = insertRewardSchema.safeParse(req.body);
      if (!success) {
        console.error("Validation error:", error);
        return res.status(400).json({
          message: "Invalid reward data",
          errors: error.issues
        });
      }

      const reward = await storage.createReward(data);
      res.status(201).json(reward);
    } catch (error) {
      console.error("Error creating reward:", error);
      res.status(500).json({ message: "Failed to create reward" });
    }
  });

  // Update reward
  app.patch("/api/rewards/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid reward ID" });
      }

      const reward = await storage.updateReward(id, req.body);
      if (!reward) {
        return res.status(404).json({ message: "Reward not found" });
      }

      res.json(reward);
    } catch (error) {
      console.error("Error updating reward:", error);
      res.status(500).json({ message: "Failed to update reward" });
    }
  });

  // Delete reward
  app.delete("/api/rewards/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid reward ID" });
      }

      const success = await storage.deleteReward(id);
      if (!success) {
        return res.status(404).json({ message: "Reward not found" });
      }

      res.status(204).end();
    } catch (error) {
      console.error("Error deleting reward:", error);
      res.status(500).json({ message: "Failed to delete reward" });
    }
  });

  // Search rewards
  app.get("/api/rewards/search/:query", async (req, res) => {
    try {
      const query = req.params.query;
      const rewards = await storage.searchRewards(query);
      res.json(rewards);
    } catch (error) {
      console.error("Error searching rewards:", error);
      res.status(500).json({ message: "Failed to search rewards" });
    }
  });

  // Get rewards by type
  app.get("/api/rewards/type/:type", async (req, res) => {
    try {
      const type = req.params.type;
      const rewards = await storage.getRewardsByType(type);
      res.json(rewards);
    } catch (error) {
      console.error("Error fetching rewards by type:", error);
      res.status(500).json({ message: "Failed to fetch rewards by type" });
    }
  });

  // =============================================================================
  // LOOT TABLES ROUTES
  // =============================================================================

  // Get all loot tables
  app.get("/api/loot-tables", requireRole('admin'), async (req, res) => {
    try {
      const lootTables = await storage.getLootTables();
      res.json(lootTables);
    } catch (error) {
      console.error("Error fetching loot tables:", error);
      res.status(500).json({ message: "Failed to fetch loot tables" });
    }
  });

  // Get loot table by ID with rewards
  app.get("/api/loot-tables/:id", requireRole('admin'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid loot table ID" });
      }

      const lootTableData = await storage.getLootTableWithRewards(id);
      if (!lootTableData) {
        return res.status(404).json({ message: "Loot table not found" });
      }

      // Add cache control headers to prevent caching for real-time updates
      res.set({
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      });

      res.json(lootTableData);
    } catch (error) {
      console.error("Error fetching loot table:", error);
      res.status(500).json({ message: "Failed to fetch loot table" });
    }
  });

  // Create new loot table
  app.post("/api/loot-tables", requireRole('admin'), async (req, res) => {
    try {
      const { success, data, error } = insertLootTableSchema.safeParse(req.body);
      if (!success) {
        console.error("Validation error:", error);
        return res.status(400).json({
          message: "Invalid loot table data",
          errors: error.issues
        });
      }

      const lootTable = await storage.createLootTable(data);
      res.status(201).json(lootTable);
    } catch (error) {
      console.error("Error creating loot table:", error);
      res.status(500).json({ message: "Failed to create loot table" });
    }
  });

  // Update loot table
  app.patch("/api/loot-tables/:id", requireRole('admin'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid loot table ID" });
      }

      const lootTable = await storage.updateLootTable(id, req.body);
      if (!lootTable) {
        return res.status(404).json({ message: "Loot table not found" });
      }

      res.json(lootTable);
    } catch (error) {
      console.error("Error updating loot table:", error);
      res.status(500).json({ message: "Failed to update loot table" });
    }
  });

  // Delete loot table
  app.delete("/api/loot-tables/:id", requireRole('admin'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid loot table ID" });
      }

      const success = await storage.deleteLootTable(id);
      if (!success) {
        return res.status(404).json({ message: "Loot table not found" });
      }

      res.status(204).end();
    } catch (error) {
      console.error("Error deleting loot table:", error);
      res.status(500).json({ message: "Failed to delete loot table" });
    }
  });

  // Duplicate loot table
  app.post("/api/loot-tables/:id/duplicate", requireRole('admin'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid loot table ID" });
      }

      const duplicatedTable = await storage.duplicateLootTable(id);
      if (!duplicatedTable) {
        return res.status(404).json({ message: "Loot table not found" });
      }

      res.status(201).json(duplicatedTable);
    } catch (error) {
      console.error("Error duplicating loot table:", error);
      res.status(500).json({ message: "Failed to duplicate loot table" });
    }
  });

  // Search loot tables
  app.get("/api/loot-tables/search/:query", requireRole('admin'), async (req, res) => {
    try {
      const query = req.params.query;
      const lootTables = await storage.searchLootTables(query);
      res.json(lootTables);
    } catch (error) {
      console.error("Error searching loot tables:", error);
      res.status(500).json({ message: "Failed to search loot tables" });
    }
  });

  // Roll on loot table
  app.post("/api/loot-tables/:id/roll", requireRole('admin'), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid loot table ID" });
      }

      const lootTableData = await storage.getLootTableWithRewards(id);
      if (!lootTableData) {
        return res.status(404).json({ message: "Loot table not found" });
      }

      const { lootTable, rewards } = lootTableData;

      if (!rewards || rewards.length === 0) {
        return res.status(400).json({ message: "Loot table has no rewards to roll" });
      }

      // Generate random number between 1 and 100
      const roll = Math.random() * 100 + 1;

      // Create cumulative ranges for each reward
      let cumulativeChance = 0;
      const ranges = rewards.map(reward => {
        const dropChance = parseFloat(reward.dropChance.toString());
        const start = cumulativeChance + 1;
        const end = cumulativeChance + dropChance;
        cumulativeChance += dropChance;
        return {
          reward,
          start,
          end,
          dropChance
        };
      });

      // Find which reward was rolled
      const wonReward = ranges.find(range => roll >= range.start && roll <= range.end);

      let distributionResult = null;
      
      // If a reward was won, distribute it to the user
      if (wonReward) {
        if (!req.user) {
          return res.status(401).json({ message: "Must be logged in to receive rewards" });
        }
        
        const rewardService = new RewardDistributionService(storage);
        distributionResult = await rewardService.distributeReward(
          req.user.id,
          wonReward.reward.reward,
          wonReward.reward.quantity
        );
      }

      const rollResult = {
        lootTable: {
          id: lootTable.id,
          name: lootTable.name
        },
        roll: Math.round(roll * 100) / 100, // Round to 2 decimal places
        maxRoll: 100,
        ranges: ranges.map(r => ({
          start: Math.round(r.start * 100) / 100,
          end: Math.round(r.end * 100) / 100,
          dropChance: r.dropChance,
          reward: {
            id: r.reward.reward.id,
            name: r.reward.reward.name,
            type: r.reward.reward.type,
            thumbnailId: r.reward.reward.thumbnailId
          },
          quantity: r.reward.quantity
        })),
        result: wonReward ? {
          reward: {
            id: wonReward.reward.reward.id,
            name: wonReward.reward.reward.name,
            type: wonReward.reward.reward.type,
            thumbnailId: wonReward.reward.reward.thumbnailId
          },
          quantity: wonReward.reward.quantity,
          range: {
            start: Math.round(wonReward.start * 100) / 100,
            end: Math.round(wonReward.end * 100) / 100
          },
          distribution: distributionResult
        } : null
      };

      res.json(rollResult);
    } catch (error) {
      console.error("Error rolling on loot table:", error);
      res.status(500).json({ message: "Failed to roll on loot table" });
    }
  });

  // =============================================================================
  // LOOT TABLE REWARDSROUTES
  // =============================================================================

  // Get all rewards for a loot table
  app.get("/api/loot-tables/:id/rewards", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid loot table ID" });
      }

      const rewards = await storage.getLootTableRewards(id);
      res.json(rewards);
    } catch (error) {
      console.error("Error fetching loot table rewards:", error);
      res.status(500).json({ message: "Failed to fetch loot table rewards" });
    }
  });

  // Add reward to loot table
  app.post("/api/loot-table-rewards", async (req, res) => {
    try {
      const { success, data, error } = insertLootTableRewardSchema.safeParse(req.body);
      if (!success) {
        console.error("Validation error:", error);
        return res.status(400).json({
          message: "Invalid loot table reward data",
          errors: error.issues
        });
      }

      const lootTableReward = await storage.addRewardToLootTable(data);
      res.status(201).json(lootTableReward);
    } catch (error) {
      console.error("Error adding reward to loot table:", error);
      res.status(500).json({ message: "Failed to add reward to loot table" });
    }
  });

  // Update loot table reward
  app.patch("/api/loot-table-rewards/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid loot table reward ID" });
      }

      const lootTableReward = await storage.updateLootTableReward(id, req.body);
      if (!lootTableReward) {
        return res.status(404).json({ message: "Loot table reward not found" });
      }

      res.json(lootTableReward);
    } catch (error) {
      console.error("Error updating loot table reward:", error);
      res.status(500).json({ message: "Failed to update loot table reward" });
    }
  });

  // Remove reward from loot table
  app.delete("/api/loot-table-rewards/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid loot table reward ID" });
      }

      const success = await storage.removeRewardFromLootTable(id);
      if (!success) {
        return res.status(404).json({ message: "Loot table reward not found" });
      }

      res.status(204).end();
    } catch (error) {
      console.error("Error removing reward from loot table:", error);
      res.status(500).json({ message: "Failed to remove reward from loot table" });
    }
  });

  // =============================================================================
  // AI CHAT CONFIG ROUTES
  // =============================================================================

  // Get AI Chat Config
  app.get("/api/ai-chat-config", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      if (user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }
      const config = await storage.getAiChatConfig();
      res.json(config || null);
    } catch (error) {
      console.error("Error fetching AI chat config:", error);
      res.status(500).json({ message: "Failed to fetch AI chat config" });
    }
  });

  // Update AI Chat Config
  app.put("/api/ai-chat-config", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      if (user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }
      const config = await storage.updateAiChatConfig(req.body);
      res.json(config);
    } catch (error) {
      console.error("Error updating AI chat config:", error);
      res.status(500).json({ message: "Failed to update AI chat config" });
    }
  });

  // =============================================================================
  // VOICE API ROUTES (STT & TTS)
  // =============================================================================

  // Speech-to-Text using OpenAI Whisper
  app.post("/api/voice/speech-to-text", requireAuth, async (req: Request, res: Response) => {
    try {
      // Handle multipart form data with audio file
      const chunks: Buffer[] = [];
      
      req.on('data', (chunk: Buffer) => {
        chunks.push(chunk);
      });
      
      await new Promise<void>((resolve, reject) => {
        req.on('end', () => resolve());
        req.on('error', (err) => reject(err));
      });
      
      const buffer = Buffer.concat(chunks);
      
      // Parse the multipart boundary
      const contentType = req.headers['content-type'] || '';
      const boundaryMatch = contentType.match(/boundary=(.+)/);
      if (!boundaryMatch) {
        return res.status(400).json({ message: "Invalid content type - multipart/form-data required" });
      }
      
      const boundary = boundaryMatch[1];
      const parts = buffer.toString('binary').split(`--${boundary}`);
      
      // Find the audio file part
      let audioData: Buffer | null = null;
      let filename = 'audio.webm';
      
      for (const part of parts) {
        if (part.includes('Content-Disposition') && part.includes('name="audio"')) {
          const filenameMatch = part.match(/filename="([^"]+)"/);
          if (filenameMatch) {
            filename = filenameMatch[1];
          }
          
          // Find the binary data after the headers
          const headerEndIndex = part.indexOf('\r\n\r\n');
          if (headerEndIndex !== -1) {
            const dataStart = headerEndIndex + 4;
            const dataEnd = part.lastIndexOf('\r\n');
            audioData = Buffer.from(part.substring(dataStart, dataEnd), 'binary');
          }
        }
      }
      
      if (!audioData || audioData.length === 0) {
        return res.status(400).json({ message: "No audio data provided" });
      }
      
      // Use toFile helper for Node.js compatibility
      const { toFile } = await import('openai/uploads');
      const file = await toFile(audioData, filename, { type: 'audio/webm' });
      
      const transcription = await openai.audio.transcriptions.create({
        file: file,
        model: "whisper-1",
      });
      
      res.json({ text: transcription.text });
    } catch (error) {
      console.error("Error in speech-to-text:", error);
      res.status(500).json({ message: "Failed to transcribe audio" });
    }
  });

  // Text-to-Speech using OpenAI TTS with true streaming
  app.post("/api/voice/text-to-speech", requireAuth, async (req: Request, res: Response) => {
    const startTime = Date.now();
    try {
      const { text, voice = "alloy" } = req.body;
      
      if (!text || typeof text !== 'string') {
        return res.status(400).json({ message: "Text is required" });
      }
      
      if (text.length > 4096) {
        return res.status(400).json({ message: "Text too long (max 4096 characters)" });
      }
      
      // Valid voices: alloy, echo, fable, onyx, nova, shimmer
      const validVoices = ["alloy", "echo", "fable", "onyx", "nova", "shimmer"];
      const selectedVoice = validVoices.includes(voice) ? voice : "alloy";
      
      const apiStartTime = Date.now();
      const response = await openai.audio.speech.create({
        model: "tts-1",
        voice: selectedVoice as "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer",
        input: text,
      });
      console.log(`[TTS] OpenAI API responded in ${Date.now() - apiStartTime}ms for ${text.length} chars`);
      
      // Set headers for true streaming response
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Transfer-Encoding', 'chunked');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering
      
      // Stream the response body directly to the client
      const reader = response.body?.getReader();
      if (!reader) {
        return res.status(500).json({ message: "Failed to get audio stream" });
      }
      
      // Handle client disconnect
      let aborted = false;
      req.on('close', () => {
        aborted = true;
        reader.cancel();
      });
      
      // Stream chunks as they arrive
      let firstChunkTime = 0;
      while (!aborted) {
        const { done, value } = await reader.read();
        if (done) break;
        
        if (value && !aborted) {
          if (!firstChunkTime) {
            firstChunkTime = Date.now();
            console.log(`[TTS] First audio chunk sent in ${firstChunkTime - startTime}ms`);
          }
          res.write(Buffer.from(value));
        }
      }
      
      console.log(`[TTS] Complete in ${Date.now() - startTime}ms`);
      res.end();
    } catch (error) {
      console.error("Error in text-to-speech:", error);
      if (!res.headersSent) {
        res.status(500).json({ message: "Failed to generate speech" });
      } else {
        res.end();
      }
    }
  });

  // =============================================================================
  // GROK VOICE AGENT API ROUTES
  // =============================================================================

  // Get ephemeral token for Grok Voice Agent WebSocket connection
  app.post("/api/voice/grok/token", requireAuth, async (req: Request, res: Response) => {
    try {
      const { createGrokEphemeralToken } = await import('./grok-voice-service');
      const tokenData = await createGrokEphemeralToken();
      res.json(tokenData);
    } catch (error) {
      console.error("Error creating Grok ephemeral token:", error);
      res.status(500).json({ message: "Failed to create voice session token" });
    }
  });

  // Get Grok session configuration for a character
  app.post("/api/voice/grok/session-config/:characterId", requireAuth, async (req: Request, res: Response) => {
    try {
      const characterId = parseInt(req.params.characterId);
      if (isNaN(characterId)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      const character = await storage.getCharacter(characterId);
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }

      const chatConfig = await storage.getAiChatConfig();
      const { buildGrokSessionConfig, GROK_VOICES } = await import('./grok-voice-service');

      // Build character abilities and traits
      const characterAbilities = character.abilities 
        ? await Promise.all(character.abilities.map((id: number) => storage.getAbility(id)))
        : [];
      const characterTraits = character.traits
        ? await Promise.all(character.traits.map((id: number) => storage.getTrait(id)))
        : [];

      // Build system prompt from template
      let systemPrompt = chatConfig?.systemPromptTemplate || `You are ${character.name}, a ${character.race} ${character.class}.`;
      systemPrompt = systemPrompt
        .replace(/\{\{character_name\}\}/g, character.name)
        .replace(/\{\{race\}\}/g, character.race)
        .replace(/\{\{class\}\}/g, character.class)
        .replace(/\{\{faction\}\}/g, character.faction)
        .replace(/\{\{level\}\}/g, String(character.level || 1))
        .replace(/\{\{age\}\}/g, character.age || 'Unknown')
        .replace(/\{\{gender\}\}/g, character.gender || 'Unknown')
        .replace(/\{\{alignment\}\}/g, character.alignment || 'Neutral')
        .replace(/\{\{health\}\}/g, String(character.health))
        .replace(/\{\{maxHealth\}\}/g, String(character.maxHealth))
        .replace(/\{\{mana\}\}/g, String(character.mana))
        .replace(/\{\{maxMana\}\}/g, String(character.maxMana))
        .replace(/\{\{strength\}\}/g, String(character.strength))
        .replace(/\{\{dexterity\}\}/g, String(character.dexterity))
        .replace(/\{\{intelligence\}\}/g, String(character.intelligence))
        .replace(/\{\{wisdom\}\}/g, String(character.wisdom))
        .replace(/\{\{charisma\}\}/g, String(character.charisma))
        .replace(/\{\{constitution\}\}/g, String(character.constitution))
        .replace(/\{\{abilities\}\}/g, characterAbilities.filter(Boolean).map(a => `- ${a!.name}: ${a!.description}`).join('\n') || 'None')
        .replace(/\{\{traits\}\}/g, characterTraits.filter(Boolean).map(t => `- ${t!.name}: ${t!.description}`).join('\n') || 'None')
        .replace(/\{\{backstory\}\}/g, character.backstory || "No backstory provided yet.")
        .replace(/\{\{battle_history\}\}/g, '')
        .replace(/\{\{equipped_gear\}\}/g, '')
        .replace(/\{\{world_context\}\}/g, '');

      const grokVoice = (chatConfig?.grokVoice || 'sage') as typeof GROK_VOICES[number];
      
      const sessionConfig = buildGrokSessionConfig({
        systemPrompt,
        voice: grokVoice,
        enableWebSearch: chatConfig?.grokEnableWebSearch || false,
        enableXSearch: chatConfig?.grokEnableXSearch || false,
        temperature: chatConfig?.temperature || 0.8
      });

      res.json({
        sessionConfig,
        characterName: character.name,
        voice: grokVoice
      });
    } catch (error) {
      console.error("Error building Grok session config:", error);
      res.status(500).json({ message: "Failed to build session configuration" });
    }
  });

  // Get available Grok voices
  app.get("/api/voice/grok/voices", requireAuth, async (_req: Request, res: Response) => {
    const { GROK_VOICES } = await import('./grok-voice-service');
    res.json(GROK_VOICES);
  });

  // =============================================================================
  // OPENAI ASSISTANTSROUTES (DEPRECATED - will be removed)
  // =============================================================================

  // Get all available OpenAI Assistants
  app.get("/api/openai/assistants", async (_req, res) => {
    try {
      const assistants = await openai.beta.assistants.list();
      res.json(assistants.data);
    } catch (error) {
      console.error("Error fetching OpenAI assistants:", error);
      res.status(500).json({ message: "Failed to fetch OpenAI assistants" });
    }
  });

  // =============================================================================
  // CHAT NPC ROUTES - NPCs with custom system prompts for chat
  // =============================================================================

  // Get all chat NPCs (admin only)
  app.get("/api/chat-npcs", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      if (user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }
      const npcs = await storage.getChatNpcs();
      res.json(npcs);
    } catch (error) {
      console.error("Error fetching chat NPCs:", error);
      res.status(500).json({ message: "Failed to fetch chat NPCs" });
    }
  });

  // Get available placeholders for chat NPC system prompts
  app.get("/api/chat-npcs/placeholders", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      if (user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }
      const placeholders = ChatNpcPlaceholderService.getAvailablePlaceholders();
      res.json(placeholders);
    } catch (error) {
      console.error("Error fetching chat NPC placeholders:", error);
      res.status(500).json({ message: "Failed to fetch placeholders" });
    }
  });

  // Get active chat NPCs (for player use)
  app.get("/api/chat-npcs/active", requireAuth, async (req: Request, res: Response) => {
    try {
      const npcs = await storage.getActiveChatNpcs();
      res.json(npcs);
    } catch (error) {
      console.error("Error fetching active chat NPCs:", error);
      res.status(500).json({ message: "Failed to fetch active chat NPCs" });
    }
  });

  // Get chat NPC by name (for frontend convenience) - must be before :id route
  app.get("/api/chat-npcs/by-name/:name", requireAuth, async (req: Request, res: Response) => {
    try {
      const npc = await storage.getChatNpcByName(req.params.name);
      if (!npc) {
        return res.status(404).json({ message: "Chat NPC not found" });
      }
      res.json(npc);
    } catch (error) {
      console.error("Error fetching chat NPC by name:", error);
      res.status(500).json({ message: "Failed to fetch chat NPC" });
    }
  });

  // Get a specific chat NPC
  app.get("/api/chat-npcs/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid NPC ID" });
      }
      const npc = await storage.getChatNpc(id);
      if (!npc) {
        return res.status(404).json({ message: "Chat NPC not found" });
      }
      res.json(npc);
    } catch (error) {
      console.error("Error fetching chat NPC:", error);
      res.status(500).json({ message: "Failed to fetch chat NPC" });
    }
  });

  // Create a chat NPC (admin only)
  app.post("/api/chat-npcs", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      if (user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }
      const npc = await storage.createChatNpc(req.body);
      res.status(201).json(npc);
    } catch (error) {
      console.error("Error creating chat NPC:", error);
      res.status(500).json({ message: "Failed to create chat NPC" });
    }
  });

  // Update a chat NPC (admin only)
  app.put("/api/chat-npcs/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      if (user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid NPC ID" });
      }
      const npc = await storage.updateChatNpc(id, req.body);
      if (!npc) {
        return res.status(404).json({ message: "Chat NPC not found" });
      }
      res.json(npc);
    } catch (error) {
      console.error("Error updating chat NPC:", error);
      res.status(500).json({ message: "Failed to update chat NPC" });
    }
  });

  // Delete a chat NPC (admin only)
  app.delete("/api/chat-npcs/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      if (user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid NPC ID" });
      }
      const deleted = await storage.deleteChatNpc(id);
      if (!deleted) {
        return res.status(404).json({ message: "Chat NPC not found" });
      }
      res.json({ message: "Chat NPC deleted" });
    } catch (error) {
      console.error("Error deleting chat NPC:", error);
      res.status(500).json({ message: "Failed to delete chat NPC" });
    }
  });

  // Chat with a Chat NPC using OpenAI Responses API (same as character chat)
  app.post("/api/chat-npcs/:id/chat", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const npcId = parseInt(req.params.id);
      
      if (isNaN(npcId)) {
        return res.status(400).json({ message: "Invalid NPC ID" });
      }

      const { message, conversationId } = req.body;
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ message: "Message is required" });
      }

      if (message.length > 2000) {
        return res.status(400).json({ message: "Message too long (max 2000 characters)" });
      }

      const npc = await storage.getChatNpc(npcId);
      if (!npc) {
        return res.status(404).json({ message: "Chat NPC not found" });
      }

      if (!npc.isActive) {
        return res.status(400).json({ message: "This NPC is not available for chat" });
      }

      // Get or create conversation
      let conversation = conversationId 
        ? await storage.getChatNpcConversation(conversationId)
        : await storage.getActiveChatNpcConversation(npcId, user.id);

      if (!conversation) {
        // Create new OpenAI conversation
        const openaiConversation = await openai.conversations.create();
        conversation = await storage.createChatNpcConversation({
          npcId,
          userId: user.id,
          openaiConversationId: openaiConversation.id,
          title: `Chat with ${npc.name}`,
          status: 'active',
        });
      }

      // Check ownership
      if (conversation.userId !== user.id && user.role !== 'admin') {
        return res.status(403).json({ message: "Access denied" });
      }

      // Use NPC's own settings with placeholder substitution
      const instructions = await ChatNpcPlaceholderService.substitutePlaceholders(
        npc.systemPrompt
      );
      const model = npc.model || 'gpt-4o';
      const maxTokens = npc.maxTokens || 1000;
      const temperature = npc.temperature || 0.8;

      // Set up SSE headers for streaming
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders();

      let aborted = false;
      req.on('close', () => {
        aborted = true;
      });

      try {
        // Use Responses API with conversation
        const response = await openai.responses.create({
          model,
          input: message,
          instructions,
          conversation: conversation.openaiConversationId,
          max_output_tokens: maxTokens,
          temperature,
          stream: true,
        } as any);

        // Stream the response
        for await (const event of response as any) {
          if (aborted) break;

          if (event.type === 'response.output_text.delta') {
            const content = event.delta || '';
            if (content) {
              res.write(`data: ${JSON.stringify({ content })}\n\n`);
            }
          }
        }

        // Update conversation metadata
        await storage.updateChatNpcConversation(conversation.id, {
          messageCount: (conversation.messageCount || 0) + 2,
          lastMessageAt: new Date(),
        });

        if (!aborted) {
          res.write(`data: ${JSON.stringify({ conversationId: conversation.id })}\n\n`);
          res.write('data: [DONE]\n\n');
        }
      } catch (streamError) {
        console.error("Error during NPC chat streaming:", streamError);
        if (!aborted) {
          res.write(`data: ${JSON.stringify({ error: "Stream error occurred" })}\n\n`);
        }
      }

      res.end();
    } catch (error) {
      console.error("Error in chat NPC chat:", error);
      if (!res.headersSent) {
        res.status(500).json({ message: "Failed to process chat" });
      } else {
        res.end();
      }
    }
  });

  // Legacy: Chat with Barkeep assistant (deprecated - will be replaced by Chat NPC system)
  app.post("/api/barkeep/chat", requireAuth, async (req, res) => {
    try {
      const { message, threadId } = req.body;

      if (!message || typeof message !== 'string') {
        return res.status(400).json({ message: "Message is required" });
      }

      const assistantId = "asst_t8QCtMrTXxS4ueYHOGvlwulx";
      let currentThreadId = threadId;

      // Create thread if not provided
      if (!currentThreadId) {
        const thread = await openai.beta.threads.create();
        if (!thread?.id) {
          console.error("Failed to create thread: No thread ID returned");
          return res.status(500).json({ message: "Failed to create conversation thread" });
        }
        currentThreadId = thread.id;
      }

      // Add user message to thread
      await openai.beta.threads.messages.create(currentThreadId, {
        role: "user",
        content: message,
      });

      // Run the assistant and poll for completion
      const run = await openai.beta.threads.runs.createAndPoll(currentThreadId, {
        assistant_id: assistantId,
      });

      if (run.status === "failed") {
        console.error("Assistant run failed:", run.last_error);
        return res.status(500).json({ message: "Assistant failed to respond" });
      }

      if (run.status === "cancelled") {
        return res.status(500).json({ message: "Assistant run was cancelled" });
      }

      // Get the assistant's response
      const messages = await openai.beta.threads.messages.list(currentThreadId);
      const assistantMessage = messages.data.find(msg => msg.role === "assistant" && msg.run_id === run.id);

      if (!assistantMessage || !assistantMessage.content[0] || assistantMessage.content[0].type !== "text") {
        return res.status(500).json({ message: "No valid response from assistant" });
      }

      res.json({
        response: assistantMessage.content[0].text.value,
        threadId: currentThreadId,
      });
    } catch (error) {
      console.error("Error chatting with Barkeep:", error);
      res.status(500).json({
        message: "Failed to chat with Barkeep",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // =============================================================================
  // CHARACTER-ASSISTANT MAPPING ROUTES
  // =============================================================================

  // Get all character-assistant mappings
  app.get("/api/character-assistants", async (_req, res) => {
    try {
      const mappings = await storage.getCharacterAssistants();
      res.json(mappings);
    } catch (error) {
      console.error("Error fetching character-assistant mappings:", error);
      res.status(500).json({ message: "Failed to fetch character-assistant mappings" });
    }
  });

  // Get character-assistant mapping for a specific character
  app.get("/api/character-assistants/:characterId", async (req, res) => {
    try {
      const characterId = parseInt(req.params.characterId);
      if (isNaN(characterId)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      const mapping = await storage.getCharacterAssistant(characterId);
      if (!mapping) {
        return res.status(404).json({ message: "No assistant mapping found for this character" });
      }

      res.json(mapping);
    } catch (error) {
      console.error("Error fetching character-assistant mapping:", error);
      res.status(500).json({ message: "Failed to fetch character-assistant mapping" });
    }
  });

  // Set or update character-assistant mapping
  app.post("/api/character-assistants", async (req, res) => {
    try {
      const { characterId, assistantId } = req.body;

      if (!characterId || typeof characterId !== 'number') {
        return res.status(400).json({ message: "Valid character ID is required" });
      }

      if (assistantId !== null && typeof assistantId !== 'string') {
        return res.status(400).json({ message: "Assistant ID must be a string or null" });
      }

      const mapping = await storage.setCharacterAssistant(characterId, assistantId);
      res.json(mapping || { characterId, assistantId: null });
    } catch (error) {
      console.error("Error setting character-assistant mapping:", error);
      res.status(500).json({ message: "Failed to set character-assistant mapping" });
    }
  });

  // Gear generation route
  app.post("/api/gear/generate", async (req: Request, res: Response) => {
    try {
      const { oneAffixPercent = 10, twoAffixPercent = 20, threeAffixPercent = 30, fourAffixPercent = 35, legendPercent = 5, radiantPercent = 0 } = req.body;

      // Validate percentages
      const total = oneAffixPercent + twoAffixPercent + threeAffixPercent + fourAffixPercent + legendPercent;
      if (total !== 100) {
        return res.status(400).json({
          message: "Affix percentages must total 100",
          error: `Current total is ${total}`
        });
      }

      const spreadsheetId = "1aFycx_8inIs8gknfA_JnXkCDWFA-xjIlSOXYJ04rhQA";

      // Get authenticated Google Sheets client
      const sheets = await getUncachableGoogleSheetClient();

      // Fetch the "Gear" sheet data - get all columns
      const response = await sheets.spreadsheets.values.get({
        spreadsheetId: spreadsheetId,
        range: 'Gear', // Get all data from Gear sheet
      });

      const rows = response.data.values;

      if (!rows || rows.length < 2) {
        throw new Error("No data found in Gear sheet");
      }

      // First row is headers
      const headers = rows[0].map((h: string) => String(h).toLowerCase().trim());

      console.log("Found headers:", headers);
      console.log("Number of columns:", headers.length);

      // According to user, columns should be: Prefix, Gear, Suffix, Modifier, Legend (ignore Rules)
      // From the sheet we see: prefix (0), rules (1), gear (2), rules (3), suffix (4), rules (5), modifier (6), rules (7), legend (8)
      // Sample data shows: "Ancient" (0), empty (1), "Battleaxe" (2), ?, ?, ?
      // So the correct mapping is: Prefix=0, Gear=2, Suffix=4, Modifier=6, Legend=8
      const prefixIndex = 0; // Column A - Prefix
      const gearIndex = 2;   // Column C - Gear
      const suffixIndex = 4; // Column E - Suffix
      const modifierIndex = 6; // Column G - Modifier
      const legendIndex = headers.findIndex(h => h === 'legend');

      console.log("Using fixed column indices - Prefix:", prefixIndex, "Gear:", gearIndex, "Suffix:", suffixIndex, "Modifier:", modifierIndex, "Legend:", legendIndex);
      console.log("Sample data from row 2:", rows[1]?.[prefixIndex], rows[1]?.[gearIndex], rows[1]?.[suffixIndex], rows[1]?.[modifierIndex], rows[1]?.[legendIndex]);

      // Extract values from each column (skip header row)
      const prefixes: string[] = [];
      const gears: string[] = [];
      const suffixes: string[] = [];
      const modifiers: string[] = [];
      const legends: string[] = [];

      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];

        if (row[prefixIndex] && row[prefixIndex].trim() !== '') {
          prefixes.push(row[prefixIndex].trim());
        }
        if (row[gearIndex] && row[gearIndex].trim() !== '') {
          gears.push(row[gearIndex].trim());
        }
        if (row[suffixIndex] && row[suffixIndex].trim() !== '') {
          suffixes.push(row[suffixIndex].trim());
        }
        if (row[modifierIndex] && row[modifierIndex].trim() !== '') {
          modifiers.push(row[modifierIndex].trim());
        }
        if (legendIndex >= 0 && row[legendIndex] && row[legendIndex].trim() !== '') {
          legends.push(row[legendIndex].trim());
        }
      }

      if (gears.length === 0) {
        throw new Error("Gear column is empty");
      }

      // Validate that Legend column exists and has data if legendPercent > 0
      if (legendPercent > 0 && legends.length === 0) {
        return res.status(400).json({
          message: "Cannot use Legend percentage: Legend column is empty or missing in the spreadsheet",
          error: "Please ensure the spreadsheet has a 'Legend' column header with at least one item"
        });
      }

      // Roll 1-100 to determine affix count
      const roll = Math.floor(Math.random() * 100) + 1;
      let affixCount: 1 | 2 | 3 | 4 | 5;

      if (roll <= oneAffixPercent) {
        affixCount = 1;
      } else if (roll <= oneAffixPercent + twoAffixPercent) {
        affixCount = 2;
      } else if (roll <= oneAffixPercent + twoAffixPercent + threeAffixPercent) {
        affixCount = 3;
      } else if (roll <= oneAffixPercent + twoAffixPercent + threeAffixPercent + fourAffixPercent) {
        affixCount = 4;
      } else {
        affixCount = 5; // Legend
      }

      console.log(`Rolled ${roll}, affix count: ${affixCount}`);

      let generatedGear: string;

      if (affixCount === 1) {
        // 1 affix: just the gear item
        const randomGear = gears[Math.floor(Math.random() * gears.length)];
        generatedGear = randomGear;
      } else if (affixCount === 2) {
        // 2 affixes: prefix/suffix + gear
        const randomGear = gears[Math.floor(Math.random() * gears.length)];

        // Randomly choose between prefix or suffix
        const usePrefix = Math.random() < 0.5;

        if (usePrefix && prefixes.length > 0) {
          const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
          generatedGear = `${randomPrefix} ${randomGear}`;
        } else if (suffixes.length > 0) {
          const randomSuffix = suffixes[Math.floor(Math.random() * suffixes.length)];
          generatedGear = `${randomGear} ${randomSuffix}`;
        } else {
          // Fallback if chosen column is empty
          generatedGear = randomGear;
        }
      } else if (affixCount === 3) {
        // 3 affixes: prefix + gear + suffix
        if (prefixes.length === 0 || suffixes.length === 0) {
          return res.status(500).json({
            message: "Cannot generate 3-affix gear: prefix or suffix column is empty"
          });
        }

        const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
        const randomGear = gears[Math.floor(Math.random() * gears.length)];
        const randomSuffix = suffixes[Math.floor(Math.random() * suffixes.length)];
        generatedGear = `${randomPrefix} ${randomGear} ${randomSuffix}`;
      } else if (affixCount === 4) {
        // 4 affixes: +modifier + prefix + gear + suffix
        if (prefixes.length === 0 || suffixes.length === 0 || modifiers.length === 0) {
          return res.status(500).json({
            message: "Cannot generate 4-affix gear: prefix, suffix, or modifier column is empty"
          });
        }

        const randomModifier = modifiers[Math.floor(Math.random() * modifiers.length)];
        const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
        const randomGear = gears[Math.floor(Math.random() * gears.length)];
        const randomSuffix = suffixes[Math.floor(Math.random() * suffixes.length)];
        generatedGear = `+${randomModifier} ${randomPrefix} ${randomGear} ${randomSuffix}`;
      } else {
        // 5 = Legend: use only the Legend column
        if (legends.length === 0) {
          return res.status(500).json({
            message: "Cannot generate Legend gear: Legend column is empty"
          });
        }

        const randomLegend = legends[Math.floor(Math.random() * legends.length)];
        generatedGear = randomLegend;
      }

      // Check for Radiant upgrade (only for Legend items)
      let isRadiant = false;
      if (affixCount === 5 && radiantPercent > 0) {
        const radiantRoll = Math.random() * 100;
        if (radiantRoll < radiantPercent) {
          isRadiant = true;
          generatedGear = `Radiant ${generatedGear}`;
        }
      }

      res.json({ gear: generatedGear, affixCount, isRadiant });
    } catch (error) {
      console.error("Error generating gear:", error);
      res.status(500).json({
        message: "Failed to generate gear",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Weapon generation route using CMS gear effects
  app.post("/api/gear/generate-weapon", async (req: Request, res: Response) => {
    try {
      const { oneAffixPercent = 10, twoAffixPercent = 20, threeAffixPercent = 30, fourAffixPercent = 35, legendPercent = 5, radiantPercent = 0 } = req.body;

      // Validate percentages
      const total = oneAffixPercent + twoAffixPercent + threeAffixPercent + fourAffixPercent + legendPercent;
      if (total !== 100) {
        return res.status(400).json({
          message: "Affix percentages must total 100",
          error: `Current total is ${total}`
        });
      }

      // Fetch all weapon gear effects from database
      // The thinking implies that `getGearEffects` should return items with `thumbnailId`
      // This assumes that `storage.getGearEffects` is correctly implemented to include `thumbnailId`
      const allWeaponEffects = await storage.getGearEffects('weapon', undefined);

      // Group by subsection
      const modifiers = allWeaponEffects.filter(e => e.subsection === 'modifier');
      const prefixes = allWeaponEffects.filter(e => e.subsection === 'prefix');
      const items = allWeaponEffects.filter(e => e.subsection === 'item');
      const suffixes = allWeaponEffects.filter(e => e.subsection === 'suffix');
      const legendaries = allWeaponEffects.filter(e => e.subsection === 'legendary');
      const radiants = allWeaponEffects.filter(e => e.subsection === 'radiant');

      // Validate required subsections have data
      if (items.length === 0) {
        return res.status(400).json({
          message: "Cannot generate weapon: no items found in weapon section"
        });
      }

      // Roll to determine affix count
      const roll = Math.floor(Math.random() * 100) + 1;
      let affixCount: 1 | 2 | 3 | 4 | 5;

      if (roll <= oneAffixPercent) {
        affixCount = 1;
      } else if (roll <= oneAffixPercent + twoAffixPercent) {
        affixCount = 2;
      } else if (roll <= oneAffixPercent + twoAffixPercent + threeAffixPercent) {
        affixCount = 3;
      } else if (roll <= oneAffixPercent + twoAffixPercent + threeAffixPercent + fourAffixPercent) {
        affixCount = 4;
      } else {
        affixCount = 5; // Legend
      }

      console.log(`Weapon roll: ${roll}, affix count: ${affixCount}`);

      let generatedWeapon: string;
      let isRadiant = false;
      const affixes: Array<{ subsection: string; name: string; effects: any; thumbnailId?: number }> = [];

      if (affixCount === 5) {
        // Legend: choose from legendary subsection
        if (legendaries.length === 0) {
          return res.status(400).json({
            message: "Cannot generate legendary weapon: no legendary weapons available"
          });
        }

        const randomLegendary = legendaries[Math.floor(Math.random() * legendaries.length)];
        generatedWeapon = randomLegendary.name;

        // Track legendary affix
        affixes.push({
          subsection: randomLegendary.subsection,
          name: randomLegendary.name,
          effects: randomLegendary.effects,
          ...(randomLegendary.thumbnailId && { thumbnailId: randomLegendary.thumbnailId })
        });

        // Check for Radiant upgrade
        if (radiantPercent > 0 && radiants.length > 0) {
          const radiantRoll = Math.random() * 100;
          if (radiantRoll < radiantPercent) {
            isRadiant = true;
            const randomRadiant = radiants[Math.floor(Math.random() * radiants.length)];
            generatedWeapon = `${randomRadiant.name} ${generatedWeapon}`;

            // Track radiant affix (add at beginning)
            affixes.unshift({
              subsection: randomRadiant.subsection,
              name: randomRadiant.name,
              effects: randomRadiant.effects,
              ...(randomRadiant.thumbnailId && { thumbnailId: randomRadiant.thumbnailId })
            });
          }
        }
      } else if (affixCount === 1) {
        // 1 Affix: random Item only
        const randomItem = items[Math.floor(Math.random() * items.length)];
        generatedWeapon = randomItem.name;

        // Track item affix
        affixes.push({
          subsection: randomItem.subsection,
          name: randomItem.name,
          effects: randomItem.effects,
          ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
        });
      } else if (affixCount === 2) {
        // 2 Affix: Item + 1 random from (Modifier, Prefix, Suffix)
        const randomItem = items[Math.floor(Math.random() * items.length)];

        // Build pool of available affixes with full gear effect data
        const availableAffixes: Array<typeof modifiers[0]> = [
          ...modifiers,
          ...prefixes,
          ...suffixes
        ];

        if (availableAffixes.length === 0) {
          generatedWeapon = randomItem.name;

          // Track only item
          affixes.push({
            subsection: randomItem.subsection,
            name: randomItem.name,
            effects: randomItem.effects,
            ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
          });
        } else {
          const selectedAffix = availableAffixes[Math.floor(Math.random() * availableAffixes.length)];

          if (selectedAffix.subsection === 'modifier' || selectedAffix.subsection === 'prefix') {
            generatedWeapon = `${selectedAffix.name} ${randomItem.name}`;

            // Track affixes in order: affix then item
            affixes.push({
              subsection: selectedAffix.subsection,
              name: selectedAffix.name,
              effects: selectedAffix.effects,
              ...(selectedAffix.thumbnailId && { thumbnailId: selectedAffix.thumbnailId })
            });
            affixes.push({
              subsection: randomItem.subsection,
              name: randomItem.name,
              effects: randomItem.effects,
              ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
            });
          } else {
            generatedWeapon = `${randomItem.name} ${selectedAffix.name}`;

            // Track affixes in order: item then suffix
            affixes.push({
              subsection: randomItem.subsection,
              name: randomItem.name,
              effects: randomItem.effects,
              ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
            });
            affixes.push({
              subsection: selectedAffix.subsection,
              name: selectedAffix.name,
              effects: selectedAffix.effects,
              ...(selectedAffix.thumbnailId && { thumbnailId: selectedAffix.thumbnailId })
            });
          }
        }
      } else if (affixCount === 3) {
        // 3 Affix: Item + 2 random from (Modifier, Prefix, Suffix), no duplicates from same category
        const randomItem = items[Math.floor(Math.random() * items.length)];

        // Build pool of available affix types
        const availableTypes: Array<'modifier' | 'prefix' | 'suffix'> = [];
        if (modifiers.length > 0) availableTypes.push('modifier');
        if (prefixes.length > 0) availableTypes.push('prefix');
        if (suffixes.length > 0) availableTypes.push('suffix');

        if (availableTypes.length < 2) {
          // Not enough variety, fall back to simpler generation
          generatedWeapon = randomItem.name;

          // Track only item
          affixes.push({
            subsection: randomItem.subsection,
            name: randomItem.name,
            effects: randomItem.effects,
            ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
          });
        } else {
          // Randomly select 2 different types
          const selectedTypes: Array<'modifier' | 'prefix' | 'suffix'> = [];
          const typesCopy = [...availableTypes];

          for (let i = 0; i < 2 && typesCopy.length > 0; i++) {
            const randomIndex = Math.floor(Math.random() * typesCopy.length);
            selectedTypes.push(typesCopy[randomIndex]);
            typesCopy.splice(randomIndex, 1);
          }

          // Get random items for each selected type and track the full objects
          const parts: {
            modifier?: typeof modifiers[0],
            prefix?: typeof prefixes[0],
            suffix?: typeof suffixes[0],
            item: typeof items[0]
          } = { item: randomItem };

          selectedTypes.forEach(type => {
            if (type === 'modifier' && modifiers.length > 0) {
              parts.modifier = modifiers[Math.floor(Math.random() * modifiers.length)];
            } else if (type === 'prefix' && prefixes.length > 0) {
              parts.prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
            } else if (type === 'suffix' && suffixes.length > 0) {
              parts.suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
            }
          });

          // Build weapon name: modifier (if present) + prefix (if present) + item + suffix (if present)
          const nameParts: string[] = [];
          if (parts.modifier) nameParts.push(parts.modifier.name);
          if (parts.prefix) nameParts.push(parts.prefix.name);
          nameParts.push(parts.item.name);
          if (parts.suffix) nameParts.push(parts.suffix.name);

          generatedWeapon = nameParts.join(' ');

          // Track affixes in the same order
          if (parts.modifier) {
            affixes.push({
              subsection: parts.modifier.subsection,
              name: parts.modifier.name,
              effects: parts.modifier.effects,
              ...(parts.modifier.thumbnailId && { thumbnailId: parts.modifier.thumbnailId })
            });
          }
          if (parts.prefix) {
            affixes.push({
              subsection: parts.prefix.subsection,
              name: parts.prefix.name,
              effects: parts.prefix.effects,
              ...(parts.prefix.thumbnailId && { thumbnailId: parts.prefix.thumbnailId })
            });
          }
          affixes.push({
            subsection: parts.item.subsection,
            name: parts.item.name,
            effects: parts.item.effects,
            ...(parts.item.thumbnailId && { thumbnailId: parts.item.thumbnailId })
          });
          if (parts.suffix) {
            affixes.push({
              subsection: parts.suffix.subsection,
              name: parts.suffix.name,
              effects: parts.suffix.effects,
              ...(parts.suffix.thumbnailId && { thumbnailId: parts.suffix.thumbnailId })
            });
          }
        }
      } else {
        // 4 Affix: Item + 1 from each (Modifier, Prefix, Suffix)
        if (modifiers.length === 0 || prefixes.length === 0 || suffixes.length === 0) {
          return res.status(400).json({
            message: "Cannot generate 4-affix weapon: missing modifier, prefix, or suffix data"
          });
        }

        const randomModifier = modifiers[Math.floor(Math.random() * modifiers.length)];
        const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
        const randomItem = items[Math.floor(Math.random() * items.length)];
        const randomSuffix = suffixes[Math.floor(Math.random() * suffixes.length)];

        generatedWeapon = `${randomModifier.name} ${randomPrefix.name} ${randomItem.name} ${randomSuffix.name}`;

        // Track all affixes in order
        affixes.push({
          subsection: randomModifier.subsection,
          name: randomModifier.name,
          effects: randomModifier.effects,
          ...(randomModifier.thumbnailId && { thumbnailId: randomModifier.thumbnailId })
        });
        affixes.push({
          subsection: randomPrefix.subsection,
          name: randomPrefix.name,
          effects: randomPrefix.effects,
          ...(randomPrefix.thumbnailId && { thumbnailId: randomPrefix.thumbnailId })
        });
        affixes.push({
          subsection: randomItem.subsection,
          name: randomItem.name,
          effects: randomItem.effects,
          ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
        });
        affixes.push({
          subsection: randomSuffix.subsection,
          name: randomSuffix.name,
          effects: randomSuffix.effects,
          ...(randomSuffix.thumbnailId && { thumbnailId: randomSuffix.thumbnailId })
        });
      }

      res.json({ weapon: generatedWeapon, affixCount, isRadiant, affixes });
    } catch (error) {
      console.error("Error generating weapon:", error);
      res.status(500).json({
        message: "Failed to generate weapon",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Armor generation route using CMS gear effects
  app.post("/api/gear/generate-armor", async (req: Request, res: Response) => {
    try {
      const { oneAffixPercent = 10, twoAffixPercent = 20, threeAffixPercent = 30, fourAffixPercent = 35, legendPercent = 5, radiantPercent = 0 } = req.body;

      // Validate percentages
      const total = oneAffixPercent + twoAffixPercent + threeAffixPercent + fourAffixPercent + legendPercent;
      if (total !== 100) {
        return res.status(400).json({
          message: "Affix percentages must total 100",
          error: `Current total is ${total}`
        });
      }

      // Fetch all armor gear effects from database
      const allArmorEffects = await storage.getGearEffects('armor', undefined);

      // Group by subsection
      const modifiers = allArmorEffects.filter(e => e.subsection === 'modifier');
      const prefixes = allArmorEffects.filter(e => e.subsection === 'prefix');
      const items = allArmorEffects.filter(e => e.subsection === 'item');
      const suffixes = allArmorEffects.filter(e => e.subsection === 'suffix');
      const legendaries = allArmorEffects.filter(e => e.subsection === 'legendary');
      const radiants = allArmorEffects.filter(e => e.subsection === 'radiant');

      // Validate required subsections have data
      if (items.length === 0) {
        return res.status(400).json({
          message: "Cannot generate armor: no items found in armor section"
        });
      }

      // Roll to determine affix count
      const roll = Math.floor(Math.random() * 100) + 1;
      let affixCount: 1 | 2 | 3 | 4 | 5;

      if (roll <= oneAffixPercent) {
        affixCount = 1;
      } else if (roll <= oneAffixPercent + twoAffixPercent) {
        affixCount = 2;
      } else if (roll <= oneAffixPercent + twoAffixPercent + threeAffixPercent) {
        affixCount = 3;
      } else if (roll <= oneAffixPercent + twoAffixPercent + threeAffixPercent + fourAffixPercent) {
        affixCount = 4;
      } else {
        affixCount = 5; // Legend
      }

      console.log(`Armor roll: ${roll}, affix count: ${affixCount}`);

      let generatedArmor: string;
      let isRadiant = false;
      const affixes: Array<{ subsection: string; name: string; effects: any; thumbnailId?: number }> = [];

      if (affixCount === 5) {
        // Legend: choose from legendary subsection
        if (legendaries.length === 0) {
          return res.status(400).json({
            message: "Cannot generate legendary armor: no legendary armors available"
          });
        }

        const randomLegendary = legendaries[Math.floor(Math.random() * legendaries.length)];
        generatedArmor = randomLegendary.name;

        // Track legendary affix
        affixes.push({
          subsection: randomLegendary.subsection,
          name: randomLegendary.name,
          effects: randomLegendary.effects,
          ...(randomLegendary.thumbnailId && { thumbnailId: randomLegendary.thumbnailId })
        });

        // Check for Radiant upgrade
        if (radiantPercent > 0 && radiants.length > 0) {
          const radiantRoll = Math.random() * 100;
          if (radiantRoll < radiantPercent) {
            isRadiant = true;
            const randomRadiant = radiants[Math.floor(Math.random() * radiants.length)];
            generatedArmor = `${randomRadiant.name} ${generatedArmor}`;

            // Track radiant affix (add at beginning)
            affixes.unshift({
              subsection: randomRadiant.subsection,
              name: randomRadiant.name,
              effects: randomRadiant.effects,
              ...(randomRadiant.thumbnailId && { thumbnailId: randomRadiant.thumbnailId })
            });
          }
        }
      } else if (affixCount === 1) {
        // 1 Affix: random Item only
        const randomItem = items[Math.floor(Math.random() * items.length)];
        generatedArmor = randomItem.name;

        // Track item affix
        affixes.push({
          subsection: randomItem.subsection,
          name: randomItem.name,
          effects: randomItem.effects,
          ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
        });
      } else if (affixCount === 2) {
        // 2 Affix: Item + 1 random from (Modifier, Prefix, Suffix)
        const randomItem = items[Math.floor(Math.random() * items.length)];

        // Build pool of available affixes with full gear effect data
        const availableAffixes: Array<typeof modifiers[0]> = [
          ...modifiers,
          ...prefixes,
          ...suffixes
        ];

        if (availableAffixes.length === 0) {
          generatedArmor = randomItem.name;

          // Track only item
          affixes.push({
            subsection: randomItem.subsection,
            name: randomItem.name,
            effects: randomItem.effects,
            ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
          });
        } else {
          const selectedAffix = availableAffixes[Math.floor(Math.random() * availableAffixes.length)];

          if (selectedAffix.subsection === 'modifier' || selectedAffix.subsection === 'prefix') {
            generatedArmor = `${selectedAffix.name} ${randomItem.name}`;

            // Track affixes in order: affix then item
            affixes.push({
              subsection: selectedAffix.subsection,
              name: selectedAffix.name,
              effects: selectedAffix.effects,
              ...(selectedAffix.thumbnailId && { thumbnailId: selectedAffix.thumbnailId })
            });
            affixes.push({
              subsection: randomItem.subsection,
              name: randomItem.name,
              effects: randomItem.effects,
              ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
            });
          } else {
            generatedArmor = `${randomItem.name} ${selectedAffix.name}`;

            // Track affixes in order: item then suffix
            affixes.push({
              subsection: randomItem.subsection,
              name: randomItem.name,
              effects: randomItem.effects,
              ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
            });
            affixes.push({
              subsection: selectedAffix.subsection,
              name: selectedAffix.name,
              effects: selectedAffix.effects,
              ...(selectedAffix.thumbnailId && { thumbnailId: selectedAffix.thumbnailId })
            });
          }
        }
      } else if (affixCount === 3) {
        // 3 Affix: Item + 2 random from (Modifier, Prefix, Suffix), no duplicates from same category
        const randomItem = items[Math.floor(Math.random() * items.length)];

        // Build pool of available affix types
        const availableTypes: Array<'modifier' | 'prefix' | 'suffix'> = [];
        if (modifiers.length > 0) availableTypes.push('modifier');
        if (prefixes.length > 0) availableTypes.push('prefix');
        if (suffixes.length > 0) availableTypes.push('suffix');

        if (availableTypes.length < 2) {
          // Not enough variety, fall back to simpler generation
          generatedArmor = randomItem.name;

          // Track only item
          affixes.push({
            subsection: randomItem.subsection,
            name: randomItem.name,
            effects: randomItem.effects,
            ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
          });
        } else {
          // Randomly select 2 different types
          const selectedTypes: Array<'modifier' | 'prefix' | 'suffix'> = [];
          const typesCopy = [...availableTypes];

          for (let i = 0; i < 2 && typesCopy.length > 0; i++) {
            const randomIndex = Math.floor(Math.random() * typesCopy.length);
            selectedTypes.push(typesCopy[randomIndex]);
            typesCopy.splice(randomIndex, 1);
          }

          // Get random items for each selected type and track the full objects
          const parts: {
            modifier?: typeof modifiers[0],
            prefix?: typeof prefixes[0],
            suffix?: typeof suffixes[0],
            item: typeof items[0]
          } = { item: randomItem };

          selectedTypes.forEach(type => {
            if (type === 'modifier' && modifiers.length > 0) {
              parts.modifier = modifiers[Math.floor(Math.random() * modifiers.length)];
            } else if (type === 'prefix' && prefixes.length > 0) {
              parts.prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
            } else if (type === 'suffix' && suffixes.length > 0) {
              parts.suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
            }
          });

          // Build armor name: modifier (if present) + prefix (if present) + item + suffix (if present)
          const nameParts: string[] = [];
          if (parts.modifier) nameParts.push(parts.modifier.name);
          if (parts.prefix) nameParts.push(parts.prefix.name);
          nameParts.push(parts.item.name);
          if (parts.suffix) nameParts.push(parts.suffix.name);

          generatedArmor = nameParts.join(' ');

          // Track affixes in the same order
          if (parts.modifier) {
            affixes.push({
              subsection: parts.modifier.subsection,
              name: parts.modifier.name,
              effects: parts.modifier.effects,
              ...(parts.modifier.thumbnailId && { thumbnailId: parts.modifier.thumbnailId })
            });
          }
          if (parts.prefix) {
            affixes.push({
              subsection: parts.prefix.subsection,
              name: parts.prefix.name,
              effects: parts.prefix.effects,
              ...(parts.prefix.thumbnailId && { thumbnailId: parts.prefix.thumbnailId })
            });
          }
          affixes.push({
            subsection: parts.item.subsection,
            name: parts.item.name,
            effects: parts.item.effects,
            ...(parts.item.thumbnailId && { thumbnailId: parts.item.thumbnailId })
          });
          if (parts.suffix) {
            affixes.push({
              subsection: parts.suffix.subsection,
              name: parts.suffix.name,
              effects: parts.suffix.effects,
              ...(parts.suffix.thumbnailId && { thumbnailId: parts.suffix.thumbnailId })
            });
          }
        }
      } else {
        // 4 Affix: Item + 1 from each (Modifier, Prefix, Suffix)
        if (modifiers.length === 0 || prefixes.length === 0 || suffixes.length === 0) {
          return res.status(400).json({
            message: "Cannot generate 4-affix armor: missing modifier, prefix, or suffix data"
          });
        }

        const randomModifier = modifiers[Math.floor(Math.random() * modifiers.length)];
        const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
        const randomItem = items[Math.floor(Math.random() * items.length)];
        const randomSuffix = suffixes[Math.floor(Math.random() * suffixes.length)];

        generatedArmor = `${randomModifier.name} ${randomPrefix.name} ${randomItem.name} ${randomSuffix.name}`;

        // Track all affixes in order
        affixes.push({
          subsection: randomModifier.subsection,
          name: randomModifier.name,
          effects: randomModifier.effects,
          ...(randomModifier.thumbnailId && { thumbnailId: randomModifier.thumbnailId })
        });
        affixes.push({
          subsection: randomPrefix.subsection,
          name: randomPrefix.name,
          effects: randomPrefix.effects,
          ...(randomPrefix.thumbnailId && { thumbnailId: randomPrefix.thumbnailId })
        });
        affixes.push({
          subsection: randomItem.subsection,
          name: randomItem.name,
          effects: randomItem.effects,
          ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
        });
        affixes.push({
          subsection: randomSuffix.subsection,
          name: randomSuffix.name,
          effects: randomSuffix.effects,
          ...(randomSuffix.thumbnailId && { thumbnailId: randomSuffix.thumbnailId })
        });
      }

      res.json({ armor: generatedArmor, affixCount, isRadiant, affixes });
    } catch (error) {
      console.error("Error generating armor:", error);
      res.status(500).json({
        message: "Failed to generate armor",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Item generation route using CMS gear effects
  app.post("/api/gear/generate-item", async (req: Request, res: Response) => {
    try {
      const { oneAffixPercent = 10, twoAffixPercent = 20, threeAffixPercent = 30, fourAffixPercent = 35, legendPercent = 5, radiantPercent = 0 } = req.body;

      // Validate percentages
      const total = oneAffixPercent + twoAffixPercent + threeAffixPercent + fourAffixPercent + legendPercent;
      if (total !== 100) {
        return res.status(400).json({
          message: "Affix percentages must total 100",
          error: `Current total is ${total}`
        });
      }

      // Fetch all item gear effects from database
      const allItemEffects = await storage.getGearEffects('item', undefined);

      // Group by subsection
      const modifiers = allItemEffects.filter(e => e.subsection === 'modifier');
      const prefixes = allItemEffects.filter(e => e.subsection === 'prefix');
      const items = allItemEffects.filter(e => e.subsection === 'item');
      const suffixes = allItemEffects.filter(e => e.subsection === 'suffix');
      const legendaries = allItemEffects.filter(e => e.subsection === 'legendary');
      const radiants = allItemEffects.filter(e => e.subsection === 'radiant');

      // Validate required subsections have data
      if (items.length === 0) {
        return res.status(400).json({
          message: "Cannot generate item: no items found in item section"
        });
      }

      // Roll to determine affix count
      const roll = Math.floor(Math.random() * 100) + 1;
      let affixCount: 1 | 2 | 3 | 4 | 5;

      if (roll <= oneAffixPercent) {
        affixCount = 1;
      } else if (roll <= oneAffixPercent + twoAffixPercent) {
        affixCount = 2;
      } else if (roll <= oneAffixPercent + twoAffixPercent + threeAffixPercent) {
        affixCount = 3;
      } else if (roll <= oneAffixPercent + twoAffixPercent + threeAffixPercent + fourAffixPercent) {
        affixCount = 4;
      } else {
        affixCount = 5; // Legend
      }

      console.log(`Item roll: ${roll}, affix count: ${affixCount}`);

      let generatedItem: string;
      let isRadiant = false;
      const affixes: Array<{ subsection: string; name: string; effects: any; thumbnailId?: number }> = [];

      if (affixCount === 5) {
        // Legend: choose from legendary subsection
        if (legendaries.length === 0) {
          return res.status(400).json({
            message: "Cannot generate legendary item: no legendary items available"
          });
        }

        const randomLegendary = legendaries[Math.floor(Math.random() * legendaries.length)];
        generatedItem = randomLegendary.name;

        // Track legendary affix
        affixes.push({
          subsection: randomLegendary.subsection,
          name: randomLegendary.name,
          effects: randomLegendary.effects,
          ...(randomLegendary.thumbnailId && { thumbnailId: randomLegendary.thumbnailId })
        });

        // Check for Radiant upgrade
        if (radiantPercent > 0 && radiants.length > 0) {
          const radiantRoll = Math.random() * 100;
          if (radiantRoll < radiantPercent) {
            isRadiant = true;
            const randomRadiant = radiants[Math.floor(Math.random() * radiants.length)];
            generatedItem = `${randomRadiant.name} ${generatedItem}`;

            // Track radiant affix (add at beginning)
            affixes.unshift({
              subsection: randomRadiant.subsection,
              name: randomRadiant.name,
              effects: randomRadiant.effects,
              ...(randomRadiant.thumbnailId && { thumbnailId: randomRadiant.thumbnailId })
            });
          }
        }
      } else if (affixCount === 1) {
        // 1 Affix: random Item only
        const randomItem = items[Math.floor(Math.random() * items.length)];
        generatedItem = randomItem.name;

        // Track item affix
        affixes.push({
          subsection: randomItem.subsection,
          name: randomItem.name,
          effects: randomItem.effects,
          ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
        });
      } else if (affixCount === 2) {
        // 2 Affix: Item + 1 random from (Modifier, Prefix, Suffix)
        const randomItem = items[Math.floor(Math.random() * items.length)];

        // Build pool of available affixes with full gear effect data
        const availableAffixes: Array<typeof modifiers[0]> = [
          ...modifiers,
          ...prefixes,
          ...suffixes
        ];

        if (availableAffixes.length === 0) {
          generatedItem = randomItem.name;

          // Track only item
          affixes.push({
            subsection: randomItem.subsection,
            name: randomItem.name,
            effects: randomItem.effects,
            ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
          });
        } else {
          const selectedAffix = availableAffixes[Math.floor(Math.random() * availableAffixes.length)];

          if (selectedAffix.subsection === 'modifier' || selectedAffix.subsection === 'prefix') {
            generatedItem = `${selectedAffix.name} ${randomItem.name}`;

            // Track affixes in order: affix then item
            affixes.push({
              subsection: selectedAffix.subsection,
              name: selectedAffix.name,
              effects: selectedAffix.effects,
              ...(selectedAffix.thumbnailId && { thumbnailId: selectedAffix.thumbnailId })
            });
            affixes.push({
              subsection: randomItem.subsection,
              name: randomItem.name,
              effects: randomItem.effects,
              ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
            });
          } else {
            generatedItem = `${randomItem.name} ${selectedAffix.name}`;

            // Track affixes in order: item then suffix
            affixes.push({
              subsection: randomItem.subsection,
              name: randomItem.name,
              effects: randomItem.effects,
              ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
            });
            affixes.push({
              subsection: selectedAffix.subsection,
              name: selectedAffix.name,
              effects: selectedAffix.effects,
              ...(selectedAffix.thumbnailId && { thumbnailId: selectedAffix.thumbnailId })
            });
          }
        }
      } else if (affixCount === 3) {
        // 3 Affix: Item + 2 random from (Modifier, Prefix, Suffix), no duplicates from same category
        const randomItem = items[Math.floor(Math.random() * items.length)];

        // Build pool of available affix types
        const availableTypes: Array<'modifier' | 'prefix' | 'suffix'> = [];
        if (modifiers.length > 0) availableTypes.push('modifier');
        if (prefixes.length > 0) availableTypes.push('prefix');
        if (suffixes.length > 0) availableTypes.push('suffix');

        if (availableTypes.length < 2) {
          // Not enough variety, fall back to simpler generation
          generatedItem = randomItem.name;

          // Track only item
          affixes.push({
            subsection: randomItem.subsection,
            name: randomItem.name,
            effects: randomItem.effects,
            ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
          });
        } else {
          // Randomly select 2 different types
          const selectedTypes: Array<'modifier' | 'prefix' | 'suffix'> = [];
          const typesCopy = [...availableTypes];

          for (let i = 0; i < 2 && typesCopy.length > 0; i++) {
            const randomIndex = Math.floor(Math.random() * typesCopy.length);
            selectedTypes.push(typesCopy[randomIndex]);
            typesCopy.splice(randomIndex, 1);
          }

          // Get random items for each selected type and track the full objects
          const parts: {
            modifier?: typeof modifiers[0],
            prefix?: typeof prefixes[0],
            suffix?: typeof suffixes[0],
            item: typeof items[0]
          } = { item: randomItem };

          selectedTypes.forEach(type => {
            if (type === 'modifier' && modifiers.length > 0) {
              parts.modifier = modifiers[Math.floor(Math.random() * modifiers.length)];
            } else if (type === 'prefix' && prefixes.length > 0) {
              parts.prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
            } else if (type === 'suffix' && suffixes.length > 0) {
              parts.suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
            }
          });

          // Build item name: modifier (if present) + prefix (if present) + item + suffix (if present)
          const nameParts: string[] = [];
          if (parts.modifier) nameParts.push(parts.modifier.name);
          if (parts.prefix) nameParts.push(parts.prefix.name);
          nameParts.push(parts.item.name);
          if (parts.suffix) nameParts.push(parts.suffix.name);

          generatedItem = nameParts.join(' ');

          // Track affixes in the same order
          if (parts.modifier) {
            affixes.push({
              subsection: parts.modifier.subsection,
              name: parts.modifier.name,
              effects: parts.modifier.effects,
              ...(parts.modifier.thumbnailId && { thumbnailId: parts.modifier.thumbnailId })
            });
          }
          if (parts.prefix) {
            affixes.push({
              subsection: parts.prefix.subsection,
              name: parts.prefix.name,
              effects: parts.prefix.effects,
              ...(parts.prefix.thumbnailId && { thumbnailId: parts.prefix.thumbnailId })
            });
          }
          affixes.push({
            subsection: parts.item.subsection,
            name: parts.item.name,
            effects: parts.item.effects,
            ...(parts.item.thumbnailId && { thumbnailId: parts.item.thumbnailId })
          });
          if (parts.suffix) {
            affixes.push({
              subsection: parts.suffix.subsection,
              name: parts.suffix.name,
              effects: parts.suffix.effects,
              ...(parts.suffix.thumbnailId && { thumbnailId: parts.suffix.thumbnailId })
            });
          }
        }
      } else {
        // 4 Affix: Item + 1 from each (Modifier, Prefix, Suffix)
        if (modifiers.length === 0 || prefixes.length === 0 || suffixes.length === 0) {
          return res.status(400).json({
            message: "Cannot generate 4-affix item: missing modifier, prefix, or suffix data"
          });
        }

        const randomModifier = modifiers[Math.floor(Math.random() * modifiers.length)];
        const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
        const randomItem = items[Math.floor(Math.random() * items.length)];
        const randomSuffix = suffixes[Math.floor(Math.random() * suffixes.length)];

        generatedItem = `${randomModifier.name} ${randomPrefix.name} ${randomItem.name} ${randomSuffix.name}`;

        // Track all affixes in order
        affixes.push({
          subsection: randomModifier.subsection,
          name: randomModifier.name,
          effects: randomModifier.effects,
          ...(randomModifier.thumbnailId && { thumbnailId: randomModifier.thumbnailId })
        });
        affixes.push({
          subsection: randomPrefix.subsection,
          name: randomPrefix.name,
          effects: randomPrefix.effects,
          ...(randomPrefix.thumbnailId && { thumbnailId: randomPrefix.thumbnailId })
        });
        affixes.push({
          subsection: randomItem.subsection,
          name: randomItem.name,
          effects: randomItem.effects,
          ...(randomItem.thumbnailId && { thumbnailId: randomItem.thumbnailId })
        });
        affixes.push({
          subsection: randomSuffix.subsection,
          name: randomSuffix.name,
          effects: randomSuffix.effects,
          ...(randomSuffix.thumbnailId && { thumbnailId: randomSuffix.thumbnailId })
        });
      }

      res.json({ item: generatedItem, affixCount, isRadiant, affixes });
    } catch (error) {
      console.error("Error generating item:", error);
      res.status(500).json({
        message: "Failed to generate item",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Gear Percentages Config routes
  app.get("/api/gear/percentages", async (req: Request, res: Response) => {
    try {
      const configs = await storage.getAllGearPercentagesConfigs();
      res.json(configs);
    } catch (error) {
      console.error("Error fetching gear percentages:", error);
      res.status(500).json({ message: "Failed to fetch gear percentages" });
    }
  });

  app.get("/api/gear/percentages/:section", async (req: Request, res: Response) => {
    try {
      const { section } = req.params;
      const config = await storage.getGearPercentagesConfig(section);
      if (!config) {
        return res.status(404).json({ message: `No config found for section: ${section}` });
      }
      res.json(config);
    } catch (error) {
      console.error("Error fetching gear percentages:", error);
      res.status(500).json({ message: "Failed to fetch gear percentages" });
    }
  });

  app.post("/api/gear/percentages/:section", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { section } = req.params;
      const { oneAffixPercent, twoAffixPercent, threeAffixPercent, fourAffixPercent, legendPercent, radiantPercent } = req.body;

      // Validate percentages total 100
      const total = oneAffixPercent + twoAffixPercent + threeAffixPercent + fourAffixPercent + legendPercent;
      if (total !== 100) {
        return res.status(400).json({
          message: "Affix percentages must total 100",
          error: `Current total is ${total}`
        });
      }

      const config = await storage.saveGearPercentagesConfig(section, {
        oneAffixPercent,
        twoAffixPercent,
        threeAffixPercent,
        fourAffixPercent,
        legendPercent,
        radiantPercent
      });

      res.json(config);
    } catch (error) {
      console.error("Error saving gear percentages:", error);
      res.status(500).json({ message: "Failed to save gear percentages" });
    }
  });

  // RPG Scenario route - Get scenario from Google Sheet by type or random
  app.get("/api/rpg/scenario", async (req: Request, res: Response) => {
    try {
      const spreadsheetId = "1aFycx_8inIs8gknfA_JnXkCDWFA-xjIlSOXYJ04rhQA";
      const scenarioType = req.query.type as string | undefined; // Explore, Battle, Quest, or undefined for random

      // Get authenticated Google Sheets client
      const sheets = await getUncachableGoogleSheetClient();

      // First, get the spreadsheet metadata to see all available sheets
      const metadata = await sheets.spreadsheets.get({
        spreadsheetId: spreadsheetId,
      });

      const sheetNames = metadata.data.sheets?.map(s => s.properties?.title) || [];
      console.log("Available sheets in spreadsheet:", sheetNames);

      // Try to find a sheet that matches RPG-related names
      const rpgSheetName = sheetNames.find(name =>
        name?.toLowerCase().includes('rpg')
      );

      if (!rpgSheetName) {
        return res.status(404).json({
          message: "No RPG sheet found in spreadsheet",
          availableSheets: sheetNames,
          error: "Please create a sheet with 'RPG' in the name"
        });
      }

      console.log("Using RPG sheet:", rpgSheetName);

      // Fetch the RPG sheet data with proper quoting
      const response = await sheets.spreadsheets.values.get({
        spreadsheetId: spreadsheetId,
        range: `'${rpgSheetName}'!A:Z`,
      });

      const rows = response.data.values;

      if (!rows || rows.length < 2) {
        throw new Error("No data found in RPG Sheet");
      }

      // First row is headers
      const headers = rows[0].map((h: string) => String(h).toLowerCase().trim());

      console.log("RPG Sheet headers:", headers);

      // Find the Scenarios column (note: plural)
      const scenarioIndex = headers.findIndex(h => h === 'scenarios' || h === 'scenario');

      if (scenarioIndex === -1) {
        throw new Error(`Scenarios column not found in RPG Sheet. Available headers: ${headers.join(', ')}`);
      }

      // Group rows by scenario
      const scenarios: { [key: string]: { buttonA?: string, buttonB?: string, buttonC?: string } } = {};

      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        const scenario = row[scenarioIndex]?.trim();

        if (!scenario) continue;

        // Initialize scenario if not exists
        if (!scenarios[scenario]) {
          scenarios[scenario] = {};
        }

        // Check for Button A, B, C columns (they should be after Scenario column)
        // Assuming columns are: Scenario, Button A, Button B, Button C
        if (row[scenarioIndex + 1]) {
          scenarios[scenario].buttonA = row[scenarioIndex + 1].trim();
        }
        if (row[scenarioIndex + 2]) {
          scenarios[scenario].buttonB = row[scenarioIndex + 2].trim();
        }
        if (row[scenarioIndex + 3]) {
          scenarios[scenario].buttonC = row[scenarioIndex + 3].trim();
        }
      }

      // Get all complete scenarios (those with at least one button)
      const completeScenarios = Object.entries(scenarios)
        .filter(([_, buttons]) => buttons.buttonA || buttons.buttonB || buttons.buttonC)
        .map(([name, buttons]) => ({ name, ...buttons }));

      if (completeScenarios.length === 0) {
        throw new Error("No complete scenarios found in RPG Sheet");
      }

      let selectedScenario;

      // If a specific scenario type is requested, try to find it
      if (scenarioType) {
        selectedScenario = completeScenarios.find(s =>
          s.name.toLowerCase() === scenarioType.toLowerCase()
        );

        if (!selectedScenario) {
          console.log(`Scenario type '${scenarioType}' not found. Available scenarios:`, completeScenarios.map(s => s.name));
          return res.status(404).json({
            message: `Scenario type '${scenarioType}' not found`,
            availableScenarios: completeScenarios.map(s => s.name)
          });
        }

        console.log(`Selected scenario by type '${scenarioType}':`, selectedScenario);
      } else {
        // Pick a random scenario
        selectedScenario = completeScenarios[Math.floor(Math.random() * completeScenarios.length)];
        console.log("Selected random scenario:", selectedScenario);
      }

      res.json(selectedScenario);
    } catch (error) {
      console.error("Error fetching RPG scenario:", error);
      res.status(500).json({
        message: "Failed to fetch RPG scenario",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // RPG Abilities route - Get abilities with effects for RPG use
  app.get("/api/rpg/abilities", requireAuth, async (req: Request, res: Response) => {
    try {
      const idsParam = req.query.ids as string | undefined;

      if (!idsParam) {
        return res.status(400).json({ message: "Ability IDs are required" });
      }

      // Parse comma-separated IDs
      const ids = idsParam.split(',').map(id => parseInt(id.trim(), 10)).filter(id => !isNaN(id));

      if (ids.length === 0) {
        return res.status(400).json({ message: "Valid ability IDs are required" });
      }

      const abilitiesWithEffects = await storage.getAbilitiesWithEffects(ids);
      res.json(abilitiesWithEffects);
    } catch (error) {
      console.error("Error fetching RPG abilities:", error);
      res.status(500).json({ message: "Failed to fetch abilities" });
    }
  });

  // RPG Battle routes
  app.post("/api/rpg/battle/start", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const { characterId, npcId } = req.body;

      if (!characterId) {
        return res.status(400).json({ message: "Character ID is required" });
      }

      // Import battle service
      const { RPGBattleService } = await import("./rpg-battle-service");

      // Start battle with specified NPC or random if not provided
      const battleState = await RPGBattleService.startBattle(characterId, npcId);

      // Save battle state to database
      const { rpgBattleState, insertRpgBattleStateSchema } = await import("@shared/schema");

      const battleData = insertRpgBattleStateSchema.parse({
        userId: user.id,
        battleId: battleState.battleId,
        playerCharacterId: battleState.player.characterId,
        npcId: battleState.npc.characterId,
        playerHp: battleState.player.currentHp,
        npcHp: battleState.npc.currentHp,
        currentRound: battleState.currentRound,
        playerEffects: battleState.player.activeEffects,
        npcEffects: battleState.npc.activeEffects,
        actionLog: battleState.actionLog,
        debugLog: battleState.debugLog,
        isComplete: battleState.isComplete,
      });

      const [savedBattle] = await db.insert(rpgBattleState).values(battleData).returning();

      // Only include debugLog for admin users
      const response: any = {
        battleId: battleState.battleId,
        player: {
          name: battleState.player.name,
          portrait: battleState.player.portrait,
          currentHp: battleState.player.currentHp,
          maxHp: battleState.player.maxHp,
          abilities: battleState.player.abilities,
        },
        npc: {
          name: battleState.npc.name,
          portrait: battleState.npc.portrait,
          currentHp: battleState.npc.currentHp,
          maxHp: battleState.npc.maxHp,
        },
        actionLog: battleState.actionLog,
      };

      if (user.role === 'admin') {
        response.debugLog = battleState.debugLog;
      }

      res.json(response);
    } catch (error) {
      console.error("Error starting RPG battle:", error);
      res.status(500).json({
        message: "Failed to start battle",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  app.post("/api/rpg/battle/action", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const { battleId, abilityId } = req.body;

      if (!battleId || !abilityId) {
        return res.status(400).json({ message: "Battle ID and Ability ID are required" });
      }

      // Get current battle state from database
      const { rpgBattleState } = await import("@shared/schema");
      const [battle] = await db
        .select()
        .from(rpgBattleState)
        .where(eq(rpgBattleState.battleId, battleId))
        .limit(1);

      if (!battle) {
        return res.status(404).json({ message: "Battle not found" });
      }

      if (battle.userId !== user.id) {
        return res.status(403).json({ message: "Not your battle" });
      }

      if (battle.isComplete) {
        return res.status(400).json({ message: "Battle is already complete" });
      }

      // Import battle service
      const { RPGBattleService } = await import("./rpg-battle-service");

      // Reconstruct battle state from database
      const playerChar = await db.query.characters.findFirst({
        where: eq(characters.id, battle.playerCharacterId),
      });

      const npcChar = await db.query.npcs.findFirst({
        where: eq((await import("@shared/schema")).npcs.id, battle.npcId),
      });

      if (!playerChar || !npcChar) {
        return res.status(500).json({ message: "Character or NPC not found" });
      }

      // Load battle config
      const { battleConfig } = await import("@shared/schema");
      const [config] = await db.select().from(battleConfig).limit(1);
      
      if (!config) {
        return res.status(500).json({ message: "Battle configuration not found" });
      }

      const battleState = {
        battleId: battle.battleId,
        player: {
          id: 'player',
          characterId: playerChar.id,
          name: playerChar.name,
          portrait: playerChar.portrait || null,
          currentHp: battle.playerHp,
          maxHp: playerChar.maxHp,
          stats: {
            strength: playerChar.strength,
            intelligence: playerChar.intelligence,
            awareness: playerChar.awareness,
            speed: playerChar.speed,
            charisma: playerChar.charisma,
            accuracy: playerChar.accuracy,
            xFactor: playerChar.xFactor,
            constitution: playerChar.constitution,
          },
          abilities: Array.isArray(playerChar.abilities)
            ? (playerChar.abilities as any[]).map(id => typeof id === 'string' ? parseInt(id, 10) : id)
            : [],
          activeEffects: battle.playerEffects as any[] || [],
        },
        npc: {
          id: 'npc',
          characterId: npcChar.id,
          name: npcChar.name,
          portrait: npcChar.portrait || null,
          currentHp: battle.npcHp,
          maxHp: npcChar.maxHp,
          stats: {
            strength: npcChar.strength,
            intelligence: npcChar.intelligence,
            awareness: npcChar.awareness,
            speed: npcChar.speed,
            charisma: npcChar.charisma,
            accuracy: npcChar.accuracy,
            xFactor: npcChar.xFactor,
            constitution: npcChar.constitution,
          },
          abilities: Array.isArray(npcChar.abilities)
            ? (npcChar.abilities as any[]).map(id => typeof id === 'string' ? parseInt(id, 10) : id)
            : [],
          activeEffects: battle.npcEffects as any[] || [],
        },
        currentRound: battle.currentRound,
        isComplete: battle.isComplete,
        actionLog: battle.actionLog as string[] || [],
        debugLog: battle.debugLog as string[] || [],
        config, // Include battle configuration
      };

      // Execute the round
      const roundResult = await RPGBattleService.executeRound(battleState, abilityId);

      // Update action log and debug log with new events
      const updatedActionLog = [
        ...battleState.actionLog,
        ...roundResult.events.map(e => e.message),
      ];

      const updatedDebugLog = [
        ...battleState.debugLog,
        ...roundResult.debugMessages,
      ];

      // Update battle state in database
      await db
        .update(rpgBattleState)
        .set({
          playerHp: roundResult.playerHp,
          npcHp: roundResult.npcHp,
          currentRound: battleState.currentRound,
          playerEffects: roundResult.playerEffects,
          npcEffects: roundResult.npcEffects,
          actionLog: updatedActionLog,
          debugLog: updatedDebugLog,
          isComplete: roundResult.isComplete,
          winnerId: roundResult.winnerId,
        })
        .where(eq(rpgBattleState.battleId, battleId));

      // Only include debugLog for admin users
      const response: any = {
        playerHp: roundResult.playerHp,
        npcHp: roundResult.npcHp,
        playerEffects: roundResult.playerEffects,
        npcEffects: roundResult.npcEffects,
        events: roundResult.events,
        isComplete: roundResult.isComplete,
        winnerId: roundResult.winnerId,
        actionLog: updatedActionLog,
        npcId: battle.npcId,
      };

      if (user.role === 'admin') {
        response.debugLog = updatedDebugLog;
      }

      res.json(response);
    } catch (error) {
      console.error("Error executing RPG battle action:", error);
      res.status(500).json({
        message: "Failed to execute battle action",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Player Progress routes

  // Get player progress for a character
  app.get("/api/player-progress/:characterId", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const characterId = parseInt(req.params.characterId);

      if (isNaN(characterId)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      // Check character ownership
      const character = await db.query.characters.findFirst({
        where: eq(characters.id, characterId),
      });

      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }

      if (character.createdBy !== user.id && user.role !== 'admin') {
        return res.status(403).json({ message: "Not your character" });
      }

      // Get or create player progress
      const progress = await storage.ensurePlayerProgress(characterId);
      res.json(progress);
    } catch (error) {
      console.error("Error fetching player progress:", error);
      res.status(500).json({
        message: "Failed to fetch player progress",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Award XP to player and check for level-up
  app.post("/api/player-progress/:characterId/award-xp", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const characterId = parseInt(req.params.characterId);
      const { xp } = req.body;

      if (isNaN(characterId)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }

      if (typeof xp !== 'number' || xp <= 0) {
        return res.status(400).json({ message: "XP must be a positive number" });
      }

      // Check character ownership
      const character = await db.query.characters.findFirst({
        where: eq(characters.id, characterId),
      });

      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }

      if (character.createdBy !== user.id && user.role !== 'admin') {
        return res.status(403).json({ message: "Not your character" });
      }

      // Get or create player progress
      const { playerProgress } = await import("@shared/schema");
      let progress = await db.query.playerProgress.findFirst({
        where: eq(playerProgress.playerId, characterId),
      });

      if (!progress) {
        // Create initial progress
        [progress] = await db
          .insert(playerProgress)
          .values({
            playerId: characterId,
            currentXp: xp,
            totalXp: xp,
          })
          .returning();
      } else {
        // Add XP
        const newCurrentXp = (progress.currentXp || 0) + xp;
        const newTotalXp = (progress.totalXp || 0) + xp;

        [progress] = await db
          .update(playerProgress)
          .set({
            currentXp: newCurrentXp,
            totalXp: newTotalXp,
          })
          .where(eq(playerProgress.playerId, characterId))
          .returning();
      }

      // Check for level-up
      const { levels } = await import("@shared/schema");
      const allLevels = await db.query.levels.findMany();

      const currentLevel = character.level;
      const currentXp = progress.currentXp || 0;

      // Find the next level
      const nextLevelData = allLevels.find(l => l.level === currentLevel + 1);

      let leveledUp = false;
      let oldLevel = currentLevel;
      let newLevel = currentLevel;

      if (nextLevelData && currentXp >= nextLevelData.xpNeeded) {
        // Level up!
        newLevel = currentLevel + 1;
        leveledUp = true;

        // Update character level
        await db
          .update(characters)
          .set({ level: newLevel })
          .where(eq(characters.id, characterId));
      }

      res.json({
        currentXp: progress.currentXp,
        totalXp: progress.totalXp,
        leveledUp,
        oldLevel,
        newLevel,
      });
    } catch (error) {
      console.error("Error awarding XP:", error);
      res.status(500).json({
        message: "Failed to award XP",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Map Settings routes

  // Get current map settings
  app.get("/api/map-settings", cacheMedium, async (_req: Request, res: Response) => {
    try {
      let settings = await storage.getMapSettings();

      // If no map exists, initialize with default Thornveil map
      if (!settings) {
        const fs = await import('fs/promises');
        const path = await import('path');

        try {
          const mapPath = path.join(process.cwd(), 'attached_assets', 'FF_Map6sm_1760662868755.png');
          const imageBuffer = await fs.readFile(mapPath);
          const base64Image = `data:image/png;base64,${imageBuffer.toString('base64')}`;

          settings = await storage.updateMapSettings({ mapImage: base64Image });
          console.log('Initialized default map in database');
        } catch (fileError) {
          console.error('Failed to load default map file:', fileError);
          // Return null if we can't load the default map
          return res.json(null);
        }
      }

      res.json(settings);
    } catch (error) {
      console.error("Error fetching map settings:", error);
      res.status(500).json({ message: "Failed to fetch map settings" });
    }
  });

  // Update map settings (create or update)
  app.post("/api/map-settings", async (req: Request, res: Response) => {
    try {
      const validatedData = insertMapSettingsSchema.parse(req.body);
      const settings = await storage.updateMapSettings(validatedData);

      // Auto-save map image to image library
      if (validatedData.mapImage) {
        await autoSaveImageToLibrary(
          validatedData.mapImage,
          'World Map',
          'Map',
          'World map for AI RPG'
        );
      }

      res.json(settings);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating map settings:", error);
      res.status(500).json({ message: "Failed to update map settings" });
    }
  });

  // Map Reveal Settings routes

  // Get current map reveal settings
  app.get("/api/map-reveal-settings", cacheMedium, async (_req: Request, res: Response) => {
    try {
      let settings = await storage.getMapRevealSettings();
      
      // If no settings exist, create defaults
      if (!settings) {
        settings = await storage.updateMapRevealSettings({
          revealRadius: 150,
          edgeSoftness: 50,
          defaultZoom: 1,
        });
      }
      
      // Backfill URLs if they're missing but IDs exist (legacy data migration)
      let needsUpdate = false;
      let baseImageUrl = settings.baseImageUrl;
      let topImageUrl = settings.topImageUrl;
      
      if (settings.baseImageId && !settings.baseImageUrl) {
        const baseImg = await storage.getImage(settings.baseImageId);
        if (baseImg?.imageData) {
          baseImageUrl = baseImg.imageData;
          needsUpdate = true;
        }
      }
      
      if (settings.topImageId && !settings.topImageUrl) {
        const topImg = await storage.getImage(settings.topImageId);
        if (topImg?.imageData) {
          topImageUrl = topImg.imageData;
          needsUpdate = true;
        }
      }
      
      // Persist backfilled URLs for future fast loads
      if (needsUpdate) {
        settings = await storage.updateMapRevealSettings({
          baseImageUrl,
          topImageUrl,
        });
      }
      
      res.json(settings);
    } catch (error) {
      console.error("Error fetching map reveal settings:", error);
      res.status(500).json({ message: "Failed to fetch map reveal settings" });
    }
  });

  // Update map reveal settings (admin only)
  app.post("/api/map-reveal-settings", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const validatedData = insertMapRevealSettingsSchema.partial().parse(req.body);
      
      // Get existing settings to preserve URLs when IDs aren't changing
      const existing = await storage.getMapRevealSettings();
      
      // Build update object, only updating what's provided
      const updateData: Partial<typeof validatedData & { baseImageUrl?: string | null; topImageUrl?: string | null }> = {};
      
      // Handle base image: resolve URL only if ID is changing
      if (validatedData.baseImageId !== undefined) {
        updateData.baseImageId = validatedData.baseImageId;
        if (validatedData.baseImageId) {
          const baseImg = await storage.getImage(validatedData.baseImageId);
          updateData.baseImageUrl = baseImg?.imageData || null;
        } else {
          updateData.baseImageUrl = null;
        }
      }
      
      // Handle top image: resolve URL only if ID is changing
      if (validatedData.topImageId !== undefined) {
        updateData.topImageId = validatedData.topImageId;
        if (validatedData.topImageId) {
          const topImg = await storage.getImage(validatedData.topImageId);
          updateData.topImageUrl = topImg?.imageData || null;
        } else {
          updateData.topImageUrl = null;
        }
      }
      
      // Pass through other fields if provided
      if (validatedData.revealRadius !== undefined) updateData.revealRadius = validatedData.revealRadius;
      if (validatedData.edgeSoftness !== undefined) updateData.edgeSoftness = validatedData.edgeSoftness;
      if (validatedData.defaultZoom !== undefined) updateData.defaultZoom = validatedData.defaultZoom;
      
      const settings = await storage.updateMapRevealSettings(updateData);
      
      res.json(settings);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating map reveal settings:", error);
      res.status(500).json({ message: "Failed to update map reveal settings" });
    }
  });

  // RPG Page Settings routes

  // Get current RPG page settings
  app.get("/api/rpg-page-settings", async (_req: Request, res: Response) => {
    try {
      const settings = await storage.getRpgPageSettings();
      res.json(settings);
    } catch (error) {
      console.error("Error fetching RPG page settings:", error);
      res.status(500).json({ message: "Failed to fetch RPG page settings" });
    }
  });

  // Update RPG page settings (create or update) - Admin only
  app.post("/api/rpg-page-settings", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const validatedData = insertRpgPageSettingsSchema.parse(req.body);
      const settings = await storage.updateRpgPageSettings(validatedData);
      res.json(settings);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating RPG page settings:", error);
      res.status(500).json({ message: "Failed to update RPG page settings" });
    }
  });

  // ========== FORGE PAGE SETTINGS ROUTES ==========

  // Get forge page settings
  app.get("/api/forge-settings", async (_req: Request, res: Response) => {
    try {
      const settings = await storage.getForgePageSettings();
      res.json(settings);
    } catch (error) {
      console.error("Error fetching forge settings:", error);
      res.status(500).json({ message: "Failed to fetch forge settings" });
    }
  });

  // Update forge page settings (set the image ID and/or crafting XP reward) - Admin only
  app.post("/api/forge-settings", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const { updateForgePageSettingsSchema } = await import("@shared/schema");
      const parsed = updateForgePageSettingsSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid forge settings", errors: parsed.error.errors });
      }
      const settings = await storage.updateForgePageSettings(parsed.data);
      res.json(settings);
    } catch (error) {
      console.error("Error updating forge settings:", error);
      res.status(500).json({ message: "Failed to update forge settings" });
    }
  });

  // ========== LEVELSROUTES ==========

  // Get all levels
  app.get("/api/levels", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const allLevels = await storage.getLevels();
      res.json(allLevels);
    } catch (error) {
      console.error("Error fetching levels:", error);
      res.status(500).json({ message: "Failed to fetch levels" });
    }
  });

  // Update level XP requirement
  app.patch("/api/levels/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const { xpNeeded } = req.body;

      if (typeof xpNeeded !== 'number' || xpNeeded < 0) {
        return res.status(400).json({ message: "Invalid XP value" });
      }

      // Get the level being updated
      const currentLevel = await storage.getLevel(id);
      if (!currentLevel) {
        return res.status(404).json({ message: "Level not found" });
      }

      // Get all levels to validate sequence
      const allLevels = await storage.getLevels();

      // Find previous and next levels
      const previousLevel = allLevels.find(l => l.level === currentLevel.level - 1);
      const nextLevel = allLevels.find(l => l.level === currentLevel.level + 1);

      // Validate that XP is greater than previous level and less than next level
      if (previousLevel && xpNeeded <= previousLevel.xpNeeded) {
        return res.status(400).json({
          message: `XP must be greater than ${previousLevel.xpNeeded} (Level ${previousLevel.level})`
        });
      }

      if (nextLevel && xpNeeded >= nextLevel.xpNeeded) {
        return res.status(400).json({
          message: `XP must be less than ${nextLevel.xpNeeded} (Level ${nextLevel.level})`
        });
      }

      const updated = await storage.updateLevel(id, xpNeeded);
      res.json(updated);
    } catch (error) {
      console.error("Error updating level:", error);
      res.status(500).json({ message: "Failed to update level" });
    }
  });

  // ========== GEAR EFFECTSROUTES ==========

  // Get all gear effects (with optional filtering)
  app.get("/api/gear-effects", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const { section, subsection } = req.query;
      const effects = await storage.getGearEffects(
        section as string | undefined,
        subsection as string | undefined
      );
      res.json(effects);
    } catch (error) {
      console.error("Error fetching gear effects:", error);
      res.status(500).json({ message: "Failed to fetch gear effects" });
    }
  });

  // Get a single gear effect
  app.get("/api/gear-effects/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const effect = await storage.getGearEffect(id);
      if (!effect) {
        return res.status(404).json({ message: "Gear effect not found" });
      }
      res.json(effect);
    } catch (error) {
      console.error("Error fetching gear effect:", error);
      res.status(500).json({ message: "Failed to fetch gear effect" });
    }
  });

  // Create a new gear effect
  app.post("/api/gear-effects", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      console.log("[GEAR-EFFECTS] Creating gear effect with data:", JSON.stringify(req.body, null, 2));
      const validatedData = insertGearEffectSchema.parse(req.body);
      console.log("[GEAR-EFFECTS] Validation successful, creating in database");
      const effect = await storage.createGearEffect(validatedData);
      console.log("[GEAR-EFFECTS] Created successfully:", effect.id);

      // Auto-save thumbnail to image library if provided as base64
      if (validatedData.thumbnail && validatedData.thumbnail.startsWith('data:image')) {
        await autoSaveImageToLibrary(
          validatedData.thumbnail,
          `${validatedData.name} Gear Effect`,
          'Gear',
          `Gear effect thumbnail for ${validatedData.name}`
        );
      }

      res.json(effect);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        console.error("[GEAR-EFFECTS] Validation error:", validationError.toString());
        console.error("[GEAR-EFFECTS] Raw Zod error:", JSON.stringify(error.errors, null, 2));
        return res.status(400).json({ message: validationError.message });
      }
      console.error("[GEAR-EFFECTS] Error creating gear effect:", error);
      res.status(500).json({ message: "Failed to create gear effect" });
    }
  });

  // Update a gear effect
  app.patch("/api/gear-effects/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const existingEffect = await storage.getGearEffect(id);
      const validatedData = updateGearEffectSchema.parse(req.body);
      const effect = await storage.updateGearEffect(id, validatedData);
      if (!effect) {
        return res.status(404).json({ message: "Gear effect not found" });
      }

      // Auto-save thumbnail to image library if it changed
      if (validatedData.thumbnail && validatedData.thumbnail.startsWith('data:image') &&
          existingEffect && validatedData.thumbnail !== existingEffect.thumbnail) {
        await autoSaveImageToLibrary(
          validatedData.thumbnail,
          `${effect.name} Gear Effect`,
          'Gear',
          `Gear effect thumbnail for ${effect.name}`
        );
      }

      res.json(effect);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating gear effect:", error);
      res.status(500).json({ message: "Failed to update gear effect" });
    }
  });

  // Delete a gear effect
  app.delete("/api/gear-effects/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteGearEffect(id);
      res.json({ message: "Gear effect deleted successfully" });
    } catch (error) {
      console.error("Error deleting gear effect:", error);
      res.status(500).json({ message: "Failed to delete gear effect" });
    }
  });

  // Calculate gear combinations for a section
  app.get("/api/gear/combinations", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const section = req.query.section as string | undefined;
      const counts = await storage.getGearEffectCounts();

      // Helper function to calculate combinations for a single section
      const calculateSectionCombinations = (sectionCounts: Record<string, number>) => {
        const modifiers = sectionCounts.modifier || 0;
        const prefixes = sectionCounts.prefix || 0;
        const items = sectionCounts.item || 0;
        const suffixes = sectionCounts.suffix || 0;
        const legendaries = sectionCounts.legendary || 0;
        const radiants = sectionCounts.radiant || 0;

        return {
          affix1: items,
          affix2: items * (modifiers + prefixes + suffixes),
          affix3: items * (
            (modifiers > 0 && prefixes > 0 ? modifiers * prefixes : 0) +
            (modifiers > 0 && suffixes > 0 ? modifiers * suffixes : 0) +
            (prefixes > 0 && suffixes > 0 ? prefixes * suffixes : 0)
          ),
          affix4: items * modifiers * prefixes * suffixes,
          legendary: legendaries,
          radiantLegendary: legendaries * radiants,
          total: 0 // Will be calculated
        };
      };

      if (section) {
        // Calculate for specific section
        const sectionCounts = counts[section] || {};
        const combos = calculateSectionCombinations(sectionCounts);
        combos.total = combos.affix1 + combos.affix2 + combos.affix3 + combos.affix4 + combos.legendary + combos.radiantLegendary;

        res.json({
          section,
          combinations: combos,
          counts: sectionCounts
        });
      } else {
        // Calculate for all sections
        const results: Record<string, any> = {};
        let totalCombinations = {
          affix1: 0,
          affix2: 0,
          affix3: 0,
          affix4: 0,
          legendary: 0,
          radiantLegendary: 0,
          total: 0
        };

        for (const [sectionName, sectionCounts] of Object.entries(counts)) {
          const combos = calculateSectionCombinations(sectionCounts);
          combos.total = combos.affix1 + combos.affix2 + combos.affix3 + combos.affix4 + combos.legendary + combos.radiantLegendary;

          results[sectionName] = {
            combinations: combos,
            counts: sectionCounts
          };

          // Add to totals
          totalCombinations.affix1 += combos.affix1;
          totalCombinations.affix2 += combos.affix2;
          totalCombinations.affix3 += combos.affix3;
          totalCombinations.affix4 += combos.affix4;
          totalCombinations.legendary += combos.legendary;
          totalCombinations.radiantLegendary += combos.radiantLegendary;
          totalCombinations.total += combos.total;
        }

        res.json({
          sections: results,
          total: totalCombinations
        });
      }
    } catch (error) {
      console.error("Error calculating gear combinations:", error);
      res.status(500).json({ message: "Failed to calculate gear combinations" });
    }
  });

  // Migrate existing gear effects to add target field
  app.post("/api/gear-effects/migrate-target", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      // Recursive helper to add target to all levels of effects
      const addTargetToEffect = (effect: any): { effect: any, updated: boolean } => {
        const newEffect = { ...effect };
        let updated = false;

        // Add target to current level if missing
        if (!newEffect.target) {
          newEffect.target = 'self';
          updated = true;
        }

        // If this is a trigger effect with a triggered effect, recurse
        if (newEffect.type === 'trigger' && newEffect.triggeredEffect) {
          const result = addTargetToEffect(newEffect.triggeredEffect);
          newEffect.triggeredEffect = result.effect;
          updated = updated || result.updated;
        }

        return { effect: newEffect, updated };
      };

      const allEffects = await storage.getGearEffects();
      let updatedCount = 0;

      for (const gearEffect of allEffects) {
        const effects = (gearEffect.effects as any[]) || [];
        let gearEffectUpdated = false;

        // Process each effect with recursive helper
        const updatedEffects = effects.map((effect: any) => {
          const result = addTargetToEffect(effect);
          if (result.updated) {
            gearEffectUpdated = true;
          }
          return result.effect;
        });

        if (gearEffectUpdated) {
          await storage.updateGearEffect(gearEffect.id, { effects: updatedEffects });
          updatedCount++;
        }
      }

      res.json({
        message: "Migration completed successfully",
        updatedCount,
        totalCount: allEffects.length
      });
    } catch (error) {
      console.error("Error migrating gear effects:", error);
      res.status(500).json({ message: "Failed to migrate gear effects" });
    }
  });

  // ========== GEAR DROPS ROUTES ==========

  // Get all gear drops
  app.get("/api/gear-drops", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const drops = await storage.getGearDrops();
      res.json(drops);
    } catch (error) {
      console.error("Error fetching gear drops:", error);
      res.status(500).json({ message: "Failed to fetch gear drops" });
    }
  });

  // Get a single gear drop
  app.get("/api/gear-drops/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const drop = await storage.getGearDrop(id);
      if (!drop) {
        return res.status(404).json({ message: "Gear drop not found" });
      }
      res.json(drop);
    } catch (error) {
      console.error("Error fetching gear drop:", error);
      res.status(500).json({ message: "Failed to fetch gear drop" });
    }
  });

  // Create a new gear drop
  app.post("/api/gear-drops", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const validatedData = insertGearDropSchema.parse(req.body);
      const drop = await storage.createGearDrop(validatedData);
      res.json(drop);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating gear drop:", error);
      res.status(500).json({ message: "Failed to create gear drop" });
    }
  });

  // Update a gear drop
  app.patch("/api/gear-drops/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = updateGearDropSchema.parse(req.body);
      const drop = await storage.updateGearDrop(id, validatedData);
      if (!drop) {
        return res.status(404).json({ message: "Gear drop not found" });
      }
      res.json(drop);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating gear drop:", error);
      res.status(500).json({ message: "Failed to update gear drop" });
    }
  });

  // Delete a gear drop
  app.delete("/api/gear-drops/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteGearDrop(id);
      if (!deleted) {
        return res.status(404).json({ message: "Gear drop not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting gear drop:", error);
      res.status(500).json({ message: "Failed to delete gear drop" });
    }
  });

  // Execute a gear drop (Test Drop) - generates gear and adds to user inventory
  app.post("/api/gear-drops/:id/execute", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const userId = req.user!.id;

      // Get the drop configuration
      const drop = await storage.getGearDrop(id);
      if (!drop) {
        return res.status(404).json({ message: "Gear drop not found" });
      }

      // Check if this is a specific item drop
      if (drop.dropMode === 'specific' && drop.specificInventoryId) {
        // Get the specific inventory item
        const specificItem = await storage.getInventoryItemById(drop.specificInventoryId);
        if (!specificItem || specificItem.itemType !== 'gear') {
          return res.status(400).json({ message: "Invalid specific gear item reference" });
        }

        // Copy the gear to the user's inventory
        await storage.addInventoryItem(userId, 'gear', 0, 1, specificItem.gearPayload);
        
        // Track gear collected for achievements
        const { incrementStatAndCheckAchievements } = await import("./achievement-service");
        await incrementStatAndCheckAchievements(userId, 'gear_collected', 1);

        const { getGearName } = await import('@shared/gearUtils');
        const gearName = getGearName(specificItem.gearPayload);

        return res.json({
          success: true,
          gearType: specificItem.gearPayload?.section || 'unknown',
          gear: specificItem.gearPayload,
          message: `${gearName} has been added to your inventory!`
        });
      }

      // Otherwise, generate random gear
      // Determine the gear type to generate
      let gearType: 'weapon' | 'armor' | 'item';
      if (drop.dropType === 'random') {
        const types: ('weapon' | 'armor' | 'item')[] = ['weapon', 'armor', 'item'];
        gearType = types[Math.floor(Math.random() * types.length)];
      } else {
        gearType = drop.dropType as 'weapon' | 'armor' | 'item';
      }

      // Fetch gear effects for the chosen type
      const allEffects = await storage.getGearEffects(gearType, undefined);
      
      // Organize effects by subsection
      const modifiers = allEffects.filter(e => e.subsection === 'modifier');
      const prefixes = allEffects.filter(e => e.subsection === 'prefix');
      const gears = allEffects.filter(e => e.subsection === 'item');
      const suffixes = allEffects.filter(e => e.subsection === 'suffix');
      const legends = allEffects.filter(e => e.subsection === 'legendary');
      const radiants = allEffects.filter(e => e.subsection === 'radiant');

      // Use default affix percentages
      const affixPercentages = [10, 20, 30, 35, 5]; // 1, 2, 3, 4, Legend
      const rand = Math.random() * 100;
      let affixCount = 1;
      let cumulativePercent = 0;
      
      for (let i = 0; i < affixPercentages.length; i++) {
        cumulativePercent += affixPercentages[i];
        if (rand <= cumulativePercent) {
          affixCount = i + 1;
          break;
        }
      }

      // Generate gear with proper affixes array
      const affixes = [];

      if (affixCount === 1) {
        // Just the base item
        const randomGear = gears[Math.floor(Math.random() * gears.length)];
        affixes.push({
          name: randomGear.name,
          effects: randomGear.effects || [],
          subsection: 'item',
          ...(randomGear.thumbnailId && { thumbnailId: randomGear.thumbnailId })
        });
      } else if (affixCount === 2) {
        const randomGear = gears[Math.floor(Math.random() * gears.length)];
        const usePrefix = Math.random() < 0.5;
        
        if (usePrefix && prefixes.length > 0) {
          const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
          affixes.push({
            name: randomPrefix.name,
            effects: randomPrefix.effects || [],
            subsection: 'prefix',
            ...(randomPrefix.thumbnailId && { thumbnailId: randomPrefix.thumbnailId })
          });
        } else if (suffixes.length > 0) {
          const randomSuffix = suffixes[Math.floor(Math.random() * suffixes.length)];
          affixes.push({
            name: randomSuffix.name,
            effects: randomSuffix.effects || [],
            subsection: 'suffix',
            ...(randomSuffix.thumbnailId && { thumbnailId: randomSuffix.thumbnailId })
          });
        }
        
        affixes.push({
          name: randomGear.name,
          effects: randomGear.effects || [],
          subsection: 'item',
          ...(randomGear.thumbnailId && { thumbnailId: randomGear.thumbnailId })
        });
      } else if (affixCount === 3) {
        const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
        const randomGear = gears[Math.floor(Math.random() * gears.length)];
        const randomSuffix = suffixes[Math.floor(Math.random() * suffixes.length)];
        
        affixes.push({
          name: randomPrefix.name,
          effects: randomPrefix.effects || [],
          subsection: 'prefix',
          ...(randomPrefix.thumbnailId && { thumbnailId: randomPrefix.thumbnailId })
        });
        affixes.push({
          name: randomGear.name,
          effects: randomGear.effects || [],
          subsection: 'item',
          ...(randomGear.thumbnailId && { thumbnailId: randomGear.thumbnailId })
        });
        affixes.push({
          name: randomSuffix.name,
          effects: randomSuffix.effects || [],
          subsection: 'suffix',
          ...(randomSuffix.thumbnailId && { thumbnailId: randomSuffix.thumbnailId })
        });
      } else if (affixCount === 4) {
        const randomModifier = modifiers[Math.floor(Math.random() * modifiers.length)];
        const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
        const randomGear = gears[Math.floor(Math.random() * gears.length)];
        const randomSuffix = suffixes[Math.floor(Math.random() * suffixes.length)];
        
        affixes.push({
          name: randomModifier.name,
          effects: randomModifier.effects || [],
          subsection: 'modifier',
          ...(randomModifier.thumbnailId && { thumbnailId: randomModifier.thumbnailId })
        });
        affixes.push({
          name: randomPrefix.name,
          effects: randomPrefix.effects || [],
          subsection: 'prefix',
          ...(randomPrefix.thumbnailId && { thumbnailId: randomPrefix.thumbnailId })
        });
        affixes.push({
          name: randomGear.name,
          effects: randomGear.effects || [],
          subsection: 'item',
          ...(randomGear.thumbnailId && { thumbnailId: randomGear.thumbnailId })
        });
        affixes.push({
          name: randomSuffix.name,
          effects: randomSuffix.effects || [],
          subsection: 'suffix',
          ...(randomSuffix.thumbnailId && { thumbnailId: randomSuffix.thumbnailId })
        });
      } else {
        // Legendary
        const randomLegend = legends[Math.floor(Math.random() * legends.length)];
        affixes.push({
          name: randomLegend.name,
          effects: randomLegend.effects || [],
          subsection: 'legendary',
          ...(randomLegend.thumbnailId && { thumbnailId: randomLegend.thumbnailId })
        });
      }

      // Create gear payload with proper structure
      const gearPayload = {
        section: gearType,
        baseItemId: 0,
        affixes
      };

      // Add to user inventory
      await storage.addInventoryItem(userId, 'gear', 0, 1, gearPayload);
      
      // Track gear collected for achievements
      const { incrementStatAndCheckAchievements } = await import("./achievement-service");
      await incrementStatAndCheckAchievements(userId, 'gear_collected', 1);

      const { getGearName } = await import('@shared/gearUtils');
      const gearName = getGearName(gearPayload);

      res.json({
        success: true,
        gearType,
        gear: gearPayload,
        message: `${gearName} has been added to your inventory!`
      });
    } catch (error) {
      console.error("Error executing gear drop:", error);
      res.status(500).json({ message: "Failed to execute gear drop" });
    }
  });

  // ========== EXPLORE BRANCHES ROUTES ==========

  // Get all explore branches
  app.get("/api/explore-branches", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const branches = await storage.getExploreBranches();
      res.json(branches);
    } catch (error) {
      console.error("Error fetching explore branches:", error);
      res.status(500).json({ message: "Failed to fetch explore branches" });
    }
  });

  // Get a single explore branch
  app.get("/api/explore-branches/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const branch = await storage.getExploreBranch(id);
      if (!branch) {
        return res.status(404).json({ message: "Explore branch not found" });
      }
      res.json(branch);
    } catch (error) {
      console.error("Error fetching explore branch:", error);
      res.status(500).json({ message: "Failed to fetch explore branch" });
    }
  });

  // Create a new explore branch
  app.post("/api/explore-branches", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const validatedData = insertExploreBranchSchema.parse(req.body);
      const branch = await storage.createExploreBranch(validatedData);
      res.json(branch);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating explore branch:", error);
      res.status(500).json({ message: "Failed to create explore branch" });
    }
  });

  // Update an explore branch
  app.patch("/api/explore-branches/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = updateExploreBranchSchema.parse(req.body);
      const branch = await storage.updateExploreBranch(id, validatedData);
      if (!branch) {
        return res.status(404).json({ message: "Explore branch not found" });
      }
      res.json(branch);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating explore branch:", error);
      res.status(500).json({ message: "Failed to update explore branch" });
    }
  });

  // Delete an explore branch
  app.delete("/api/explore-branches/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteExploreBranch(id);
      if (!deleted) {
        return res.status(404).json({ message: "Explore branch not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting explore branch:", error);
      res.status(500).json({ message: "Failed to delete explore branch" });
    }
  });

  // Get active explore branches (for frontend use)
  app.get("/api/explore-branches/active/list", async (_req: Request, res: Response) => {
    try {
      const branches = await storage.getActiveExploreBranches();
      res.json(branches);
    } catch (error) {
      console.error("Error fetching active explore branches:", error);
      res.status(500).json({ message: "Failed to fetch active explore branches" });
    }
  });

  // Get a random active explore branch with all options and sub-options
  app.get("/api/explore-branches/active/random", async (_req: Request, res: Response) => {
    try {
      const branches = await storage.getActiveExploreBranches();
      if (branches.length === 0) {
        return res.status(404).json({ message: "No active explore branches found" });
      }

      // Select a random branch
      const randomBranch = branches[Math.floor(Math.random() * branches.length)];

      // Get all options for this branch
      const options = await storage.getExploreOptions(randomBranch.id);

      // Get all sub-options for each option
      const optionsWithSubOptions = await Promise.all(
        options.map(async (option) => {
          const subOptions = await storage.getExploreSubOptions(option.id);
          return {
            ...option,
            subOptions,
          };
        })
      );

      res.json({
        branch: randomBranch,
        options: optionsWithSubOptions,
      });
    } catch (error) {
      console.error("Error fetching random explore branch:", error);
      res.status(500).json({ message: "Failed to fetch random explore branch" });
    }
  });

  // Get a random active explore branch by category
  app.get("/api/explore-branches/active/random/:category", async (req: Request, res: Response) => {
    try {
      const category = req.params.category as 'city' | 'wilderness' | 'dungeon';

      // Validate category
      if (!['city', 'wilderness', 'dungeon'].includes(category)) {
        return res.status(400).json({ message: "Invalid category. Must be city, wilderness, or dungeon" });
      }

      const branches = await storage.getActiveExploreBranches();
      const filteredBranches = branches.filter(b => b.category === category);

      if (filteredBranches.length === 0) {
        return res.status(404).json({ message: `No active ${category} branches found` });
      }

      // Select a random branch from the filtered list
      const randomBranch = filteredBranches[Math.floor(Math.random() * filteredBranches.length)];

      // Get all options for this branch
      const options = await storage.getExploreOptions(randomBranch.id);

      // Get all sub-options for each option
      const optionsWithSubOptions = await Promise.all(
        options.map(async (option) => {
          const subOptions = await storage.getExploreSubOptions(option.id);
          return {
            ...option,
            subOptions,
          };
        })
      );

      res.json({
        branch: randomBranch,
        options: optionsWithSubOptions,
      });
    } catch (error) {
      console.error("Error fetching random explore branch by category:", error);
      res.status(500).json({ message: "Failed to fetch random explore branch" });
    }
  });

  // Get options for a branch
  app.get("/api/explore-branches/:branchId/options", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const branchId = parseInt(req.params.branchId);
      const options = await storage.getExploreOptions(branchId);
      res.json(options);
    } catch (error) {
      console.error("Error fetching explore options:", error);
      res.status(500).json({ message: "Failed to fetch explore options" });
    }
  });

  // Create an option for a branch
  app.post("/api/explore-options", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const validatedData = insertExploreOptionSchema.parse(req.body);
      const option = await storage.createExploreOption(validatedData);
      res.json(option);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating explore option:", error);
      res.status(500).json({ message: "Failed to create explore option" });
    }
  });

  // Update an option
  app.patch("/api/explore-options/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = updateExploreOptionSchema.parse(req.body);
      const option = await storage.updateExploreOption(id, validatedData);
      if (!option) {
        return res.status(404).json({ message: "Explore option not found" });
      }
      res.json(option);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating explore option:", error);
      res.status(500).json({ message: "Failed to update explore option" });
    }
  });

  // Delete an option
  app.delete("/api/explore-options/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteExploreOption(id);
      if (!deleted) {
        return res.status(404).json({ message: "Explore option not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting explore option:", error);
      res.status(500).json({ message: "Failed to delete explore option" });
    }
  });

  // Get sub-options for an option
  app.get("/api/explore-options/:optionId/sub-options", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const optionId = parseInt(req.params.optionId);
      const subOptions = await storage.getExploreSubOptions(optionId);
      res.json(subOptions);
    } catch (error) {
      console.error("Error fetching explore sub-options:", error);
      res.status(500).json({ message: "Failed to fetch explore sub-options" });
    }
  });

  // Create a sub-option
  app.post("/api/explore-sub-options", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const validatedData = insertExploreSubOptionSchema.parse(req.body);
      const subOption = await storage.createExploreSubOption(validatedData);
      res.json(subOption);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating explore sub-option:", error);
      res.status(500).json({ message: "Failed to create explore sub-option" });
    }
  });

  // Update a sub-option
  app.patch("/api/explore-sub-options/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = updateExploreSubOptionSchema.parse(req.body);
      const subOption = await storage.updateExploreSubOption(id, validatedData);
      if (!subOption) {
        return res.status(404).json({ message: "Explore sub-option not found" });
      }
      res.json(subOption);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating explore sub-option:", error);
      res.status(500).json({ message: "Failed to update explore sub-option" });
    }
  });

  // Delete a sub-option
  app.delete("/api/explore-sub-options/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteExploreSubOption(id);
      if (!deleted) {
        return res.status(404).json({ message: "Explore sub-option not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting explore sub-option:", error);
      res.status(500).json({ message: "Failed to delete explore sub-option" });
    }
  });

  // ========== CHARACTER EVENTS ROUTES ==========
  // IMPORTANT: All specific routes must come BEFORE parameterized :id routes

  // Get all character events
  app.get("/api/character-events", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const events = await storage.getCharacterEvents();
      res.json(events);
    } catch (error) {
      console.error("Error fetching character events:", error);
      res.status(500).json({ message: "Failed to fetch character events" });
    }
  });

  // Get character event settings
  app.get("/api/character-events/settings/config", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      let settings = await storage.getCharacterEventSettings();
      if (!settings) {
        settings = await storage.updateCharacterEventSettings({ frequencyMinutes: 60, isEnabled: false });
      }
      res.json(settings);
    } catch (error) {
      console.error("Error fetching character event settings:", error);
      res.status(500).json({ message: "Failed to fetch character event settings" });
    }
  });

  // Update character event settings
  app.patch("/api/character-events/settings/config", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const { frequencyMinutes, isEnabled } = req.body;
      const settings = await storage.updateCharacterEventSettings({ frequencyMinutes, isEnabled });
      res.json(settings);
    } catch (error) {
      console.error("Error updating character event settings:", error);
      res.status(500).json({ message: "Failed to update character event settings" });
    }
  });

  // Get all recent character event logs
  app.get("/api/character-events/logs", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
      const logs = await storage.getAllCharacterEventLogs(limit);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching all character event logs:", error);
      res.status(500).json({ message: "Failed to fetch character event logs" });
    }
  });

  // Get character event logs for a specific character
  app.get("/api/character-events/logs/:characterId", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const characterId = parseInt(req.params.characterId);
      if (isNaN(characterId)) {
        return res.status(400).json({ message: "Invalid character ID" });
      }
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const logs = await storage.getCharacterEventLogs(characterId, limit);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching character event logs:", error);
      res.status(500).json({ message: "Failed to fetch character event logs" });
    }
  });

  // Get traits list for event configuration
  app.get("/api/character-events/traits", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const traits = await storage.getTraits();
      res.json(traits);
    } catch (error) {
      console.error("Error fetching traits for events:", error);
      res.status(500).json({ message: "Failed to fetch traits" });
    }
  });

  // Manual trigger for character events check
  app.post("/api/character-events/run", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const { runCharacterEventsCheck } = await import("./characterEventsService");
      const result = await runCharacterEventsCheck();
      res.json({
        success: true,
        message: `Processed ${result.processed} character events`,
        processed: result.processed,
        results: result.results
      });
    } catch (error) {
      console.error("Error running character events check:", error);
      res.status(500).json({ message: "Failed to run character events check" });
    }
  });

  // Create a new character event
  app.post("/api/character-events", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const validatedData = characterEventSchema.parse(req.body);
      const event = await storage.createCharacterEvent(validatedData);
      res.status(201).json(event);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: fromZodError(error).message });
      }
      console.error("Error creating character event:", error);
      res.status(500).json({ message: "Failed to create character event" });
    }
  });

  // Get a single character event (must be after all specific routes)
  app.get("/api/character-events/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid event ID" });
      }
      const event = await storage.getCharacterEvent(id);
      if (!event) {
        return res.status(404).json({ message: "Character event not found" });
      }
      res.json(event);
    } catch (error) {
      console.error("Error fetching character event:", error);
      res.status(500).json({ message: "Failed to fetch character event" });
    }
  });

  // Update a character event
  app.patch("/api/character-events/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid event ID" });
      }
      const validatedData = characterEventSchema.partial().parse(req.body);
      const event = await storage.updateCharacterEvent(id, validatedData);
      if (!event) {
        return res.status(404).json({ message: "Character event not found" });
      }
      res.json(event);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: fromZodError(error).message });
      }
      console.error("Error updating character event:", error);
      res.status(500).json({ message: "Failed to update character event" });
    }
  });

  // Delete a character event
  app.delete("/api/character-events/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid event ID" });
      }
      const deleted = await storage.deleteCharacterEvent(id);
      if (!deleted) {
        return res.status(404).json({ message: "Character event not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting character event:", error);
      res.status(500).json({ message: "Failed to delete character event" });
    }
  });

  // ========== STRONGHOLDROUTES ==========

  // Middleware to ensure stronghold exists for user
  async function ensureStronghold(req: Request, res: Response, next: NextFunction) {
    try {
      const user = req.user as AuthUser;
      await storage.ensureStronghold(user.id);
      next();
    } catch (error) {
      console.error("Error ensuring stronghold:", error);
      res.status(500).json({ message: "Failed to initialize stronghold" });
    }
  }

  // GET /api/stronghold/events - Fetch user's event feed
  app.get("/api/stronghold/events", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const events = await storage.getStrongholdEvents(user.id);
      res.json(events);
    } catch (error) {
      console.error("Error fetching stronghold events:", error);
      res.status(500).json({ message: "Failed to fetch stronghold events" });
    }
  });

  // GET /api/stronghold/state - Fetch user's stronghold + game phase
  app.get("/api/stronghold/state", requireAuth, ensureStronghold, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const stronghold = await storage.getStronghold(user.id);
      const config = await storage.getStrongholdConfig();

      if (!stronghold) {
        return res.status(404).json({ message: "Stronghold not found" });
      }

      if (!config) {
        return res.status(500).json({ message: "Stronghold config not initialized" });
      }

      // Fetch images if image IDs are set
      let defaultImage = null;
      let attackImage = null;

      if (config.defaultImageId) {
        defaultImage = await storage.getImage(config.defaultImageId);
      }

      if (config.attackImageId) {
        attackImage = await storage.getImage(config.attackImageId);
      }

      // Determine image URLs (prefer image data from Images Manager, fallback to URL fields)
      const strongholdDefaultImageUrl = defaultImage?.imageData || config.strongholdDefaultImageUrl || "";
      const attackImageUrl = attackImage?.imageData || config.attackImageUrl || "";

      // Calculate game phase based on time intervals
      const now = Math.floor(Date.now() / 1000);
      const timeSinceLastUpdate = now - stronghold.lastUpdated;

      // Determine if we're in attack phase
      const minutesSinceUpdate = Math.floor(timeSinceLastUpdate / 60);
      const isAttackPhase = minutesSinceUpdate > 0 && minutesSinceUpdate % config.attackIntervalMinutes === 0;

      res.json({
        stronghold,
        config: {
          ...config,
          strongholdDefaultImageUrl,
          attackImageUrl,
        },
        gamePhase: isAttackPhase ? 'Attack' : 'Build',
        timeSinceLastUpdate
      });
    } catch (error) {
      console.error("Error fetching stronghold state:", error);
      res.status(500).json({ message: "Failed to fetch stronghold state" });
    }
  });

  // POST /api/stronghold/distribute-power - Validate and update power distribution
  app.post("/api/stronghold/distribute-power", requireAuth, ensureStronghold, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const { powerMagic, powerMilitary, powerMonetary } = req.body;

      // Validate that all values are numbers
      if (typeof powerMagic !== 'number' || typeof powerMilitary !== 'number' || typeof powerMonetary !== 'number') {
        return res.status(400).json({ message: "All power values must be numbers" });
      }

      // Get current stronghold
      const stronghold = await storage.getStronghold(user.id);
      if (!stronghold) {
        return res.status(404).json({ message: "Stronghold not found" });
      }

      // Validate that sum equals powerTotal
      const sum = powerMagic + powerMilitary + powerMonetary;
      if (sum !== stronghold.powerTotal) {
        return res.status(400).json({
          message: `Power distribution must sum to ${stronghold.powerTotal}, got ${sum}`
        });
      }

      // Validate that all values are non-negative
      if (powerMagic < 0 || powerMilitary < 0 || powerMonetary < 0) {
        return res.status(400).json({ message: "Power values must be non-negative" });
      }

      // Update the stronghold
      const updatedStronghold = await storage.updateStronghold(user.id, {
        powerMagic,
        powerMilitary,
        powerMonetary
      });

      // Add event feed entry
      const config = await storage.getStrongholdConfig();
      if (config?.eventFeedMessages) {
        const messages = config.eventFeedMessages as Record<string, string>;
        if (messages.power_distributed) {
          const message = messages.power_distributed
            .replace('{magic}', powerMagic.toString())
            .replace('{military}', powerMilitary.toString())
            .replace('{monetary}', powerMonetary.toString());
          await storage.addStrongholdEvent(user.id, 'power', message);

          // Prune old events
          if (config.maxEventFeedMessages) {
            await storage.pruneStrongholdEvents(user.id, config.maxEventFeedMessages);
          }
        }
      }

      res.json(updatedStronghold);
    } catch (error) {
      console.error("Error distributing power:", error);
      res.status(500).json({ message: "Failed to distribute power" });
    }
  });

  // POST /api/stronghold/purchase-item - Validate resources, deduct cost, increment item count
  app.post("/api/stronghold/purchase-item", requireAuth, ensureStronghold, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const { itemName, resourceType } = req.body;

      if (!itemName || !resourceType) {
        return res.status(400).json({ message: "Item name and resource type are required" });
      }

      // Validate item name against whitelist
      const { VALID_STRONGHOLD_ITEMS } = await import("@shared/schema");
      if (!VALID_STRONGHOLD_ITEMS.includes(itemName)) {
        return res.status(400).json({
          message: `Invalid item name. Must be one of: ${VALID_STRONGHOLD_ITEMS.join(', ')}`
        });
      }

      // Validate resource type
      if (!['magic', 'military', 'monetary'].includes(resourceType)) {
        return res.status(400).json({ message: "Invalid resource type" });
      }

      // Get stronghold and config
      const stronghold = await storage.getStronghold(user.id);
      const config = await storage.getStrongholdConfig();

      if (!stronghold || !config) {
        return res.status(500).json({ message: "Stronghold or config not found" });
      }

      // Validate itemCosts exists and is an object
      if (!config.itemCosts || typeof config.itemCosts !== 'object') {
        return res.status(500).json({ message: "Invalid stronghold configuration" });
      }

      // Get item cost from config and validate it's a number
      const itemCosts = config.itemCosts as Record<string, unknown>;
      const cost = itemCosts[itemName];

      if (cost === undefined || cost === null) {
        return res.status(400).json({ message: "Item cost not configured" });
      }

      if (typeof cost !== 'number' || isNaN(cost) || cost < 0) {
        return res.status(500).json({ message: "Invalid item cost in configuration" });
      }

      // Check if user has enough resources
      const resourceField = `resources${resourceType.charAt(0).toUpperCase() + resourceType.slice(1)}` as keyof Stronghold;
      const currentResources = parseFloat(String(stronghold[resourceField]));

      if (currentResources < cost) {
        return res.status(400).json({
          message: `Insufficient ${resourceType} resources. Need ${cost}, have ${currentResources}`
        });
      }

      // Update items (increment count or create entry)
      const items = stronghold.items as Record<string, any>;
      const currentItem = items[itemName] || { count: 0, level: 1 };
      const updatedItems = {
        ...items,
        [itemName]: {
          ...currentItem,
          count: currentItem.count + 1
        }
      };

      // Deduct resources, increment powerTotal, update items
      const newResources = currentResources - cost;
      const updates: any = {
        items: updatedItems,
        powerTotal: stronghold.powerTotal + 1
      };
      updates[resourceField] = newResources.toFixed(2);

      const updatedStronghold = await storage.updateStronghold(user.id, updates);

      // Add event feed entry
      if (config?.eventFeedMessages) {
        const messages = config.eventFeedMessages as Record<string, string>;
        if (messages.purchase_success) {
          const message = messages.purchase_success
            .replace('{itemName}', itemName);
          await storage.addStrongholdEvent(user.id, 'purchase', message);

          // Prune old events
          if (config.maxEventFeedMessages) {
            await storage.pruneStrongholdEvents(user.id, config.maxEventFeedMessages);
          }
        }
      }

      res.json(updatedStronghold);
    } catch (error) {
      console.error("Error purchasing item:", error);
      res.status(500).json({ message: "Failed to purchase item" });
    }
  });

  // POST /api/stronghold/upgrade-item - Validate Element currency, deduct cost, increment item level
  app.post("/api/stronghold/upgrade-item", requireAuth, ensureStronghold, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const { itemName } = req.body;

      if (!itemName) {
        return res.status(400).json({ message: "Item name is required" });
      }

      // Validate item name against whitelist
      const { VALID_STRONGHOLD_ITEMS } = await import("@shared/schema");
      if (!VALID_STRONGHOLD_ITEMS.includes(itemName)) {
        return res.status(400).json({
          message: `Invalid item name. Must be one of: ${VALID_STRONGHOLD_ITEMS.join(', ')}`
        });
      }

      // Get stronghold
      const stronghold = await storage.getStronghold(user.id);
      if (!stronghold) {
        return res.status(404).json({ message: "Stronghold not found" });
      }

      // Validate items exists and is an object
      if (!stronghold.items || typeof stronghold.items !== 'object') {
        return res.status(500).json({ message: "Invalid stronghold data" });
      }

      // Check if item exists
      const items = stronghold.items as Record<string, any>;
      const item = items[itemName];

      if (!item || item.count === 0) {
        return res.status(400).json({ message: "Item not owned" });
      }

      // Validate item structure
      if (typeof item.level !== 'number' || typeof item.count !== 'number') {
        return res.status(500).json({ message: "Invalid item data" });
      }

      // Get config to determine upgrade cost multiplier
      const config = await storage.getStrongholdConfig();
      if (!config) {
        return res.status(500).json({ message: "Stronghold configuration not found" });
      }

      // Calculate upgrade cost (item.level * multiplier)
      const upgradeCost = item.level * config.upgradeItemCostMultiplier;

      // Check if user has enough Element currency
      if (stronghold.currencyElement < upgradeCost) {
        return res.status(400).json({
          message: `Insufficient Element currency. Need ${upgradeCost}, have ${stronghold.currencyElement}`
        });
      }

      // Increment item level and deduct Element
      const updatedItems = {
        ...items,
        [itemName]: {
          ...item,
          level: item.level + 1
        }
      };

      const newLevel = item.level + 1;

      const updatedStronghold = await storage.updateStronghold(user.id, {
        items: updatedItems,
        currencyElement: stronghold.currencyElement - upgradeCost
      });

      // Add event feed entry
      if (config?.eventFeedMessages) {
        const messages = config.eventFeedMessages as Record<string, string>;
        if (messages.upgrade_success) {
          const message = messages.upgrade_success
            .replace('{itemName}', itemName)
            .replace('{level}', newLevel.toString());
          await storage.addStrongholdEvent(user.id, 'upgrade', message);

          // Prune old events
          if (config.maxEventFeedMessages) {
            await storage.pruneStrongholdEvents(user.id, config.maxEventFeedMessages);
          }
        }
      }

      res.json(updatedStronghold);
    } catch (error) {
      console.error("Error upgrading item:", error);
      res.status(500).json({ message: "Failed to upgrade item" });
    }
  });

  // POST /api/stronghold/reset - Reset user's stronghold to default state (admin only)
  app.post("/api/stronghold/reset", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;

      const newStronghold = await storage.resetStronghold(user.id);

      // Add event feed entry
      await storage.addStrongholdEvent(user.id, 'reset', 'Stronghold has been reset to default state');

      // Prune old events
      const config = await storage.getStrongholdConfig();
      if (config?.maxEventFeedMessages) {
        await storage.pruneStrongholdEvents(user.id, config.maxEventFeedMessages);
      }

      res.json(newStronghold);
    } catch (error) {
      console.error("Error resetting stronghold:", error);
      res.status(500).json({ message: "Failed to reset stronghold" });
    }
  });

  // POST /api/stronghold/trigger-attack - Manually trigger an attack phase (admin only)
  app.post("/api/stronghold/trigger-attack", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;

      const stronghold = await storage.getStronghold(user.id);
      if (!stronghold) {
        return res.status(404).json({ message: "Stronghold not found" });
      }

      const config = await storage.getStrongholdConfig();
      if (!config) {
        return res.status(500).json({ message: "Stronghold config not found" });
      }

      // Execute the attack
      const { executeAttack, checkLevelUp } = await import('./gameLoop');
      const attackResult = await executeAttack(stronghold, config);

      // Calculate new XP and check for level up
      const newXp = stronghold.xp + attackResult.xpAwarded;
      const newLevel = checkLevelUp(newXp, stronghold.level, config);

      // Update stronghold: add XP, update level if needed, and reset lastUpdated to now
      const now = Math.floor(Date.now() / 1000);
      const updates: Partial<typeof stronghold> = {
        xp: newXp,
        lastUpdated: now
      };

      if (newLevel > stronghold.level) {
        updates.level = newLevel;
      }

      const updatedStronghold = await storage.updateStronghold(user.id, updates);
      res.json(updatedStronghold);
    } catch (error) {
      console.error("Error triggering attack:", error);
      res.status(500).json({ message: "Failed to trigger attack" });
    }
  });

  // GET /api/stronghold-config - Fetch config (admin only)
  app.get("/api/stronghold-config", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const config = await storage.getStrongholdConfig();

      if (!config) {
        // Return default config if none exists
        return res.json({
          xpPerMinute: 1,
          resourcePerPowerPerMinute: "1",
          attackIntervalMinutes: 60,
          elementPerLevelIntervalMinutes: 10,
          attackerBasePower: 1,
          attackerBaseHp: 100,
          victoryXpAward: 50,
          itemCosts: {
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
          },
          xpLevelThresholds: {
            "2": 50,
            "3": 150,
            "4": 300,
            "5": 500,
            "6": 750,
            "7": 1050,
            "8": 1400,
            "9": 1800,
            "10": 2250
          },
          defaultImageId: null,
          attackImageId: null,
          strongholdDefaultImageUrl: "",
          attackImageUrl: "",
          eventFeedMessages: {}
        });
      }

      // Fetch image data if image IDs are set
      let defaultImage = null;
      let attackImage = null;

      if (config.defaultImageId) {
        defaultImage = await storage.getImage(config.defaultImageId);
      }

      if (config.attackImageId) {
        attackImage = await storage.getImage(config.attackImageId);
      }

      // Return config with image data included
      res.json({
        ...config,
        defaultImage,
        attackImage,
      });
    } catch (error) {
      console.error("Error fetching stronghold config:", error);
      res.status(500).json({ message: "Failed to fetch stronghold config" });
    }
  });

  // POST /api/stronghold-config - Update config (admin only)
  app.post("/api/stronghold-config", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const updates = req.body;

      // Validate that numeric fields are numbers if provided
      const numericFields = [
        'xpPerMinute', 'attackIntervalMinutes', 'elementPerLevelIntervalMinutes',
        'attackerBasePower', 'attackerBaseHp', 'victoryXpAward'
      ];

      for (const field of numericFields) {
        if (updates[field] !== undefined && typeof updates[field] !== 'number') {
          return res.status(400).json({ message: `${field} must be a number` });
        }
      }

      const config = await storage.updateStrongholdConfig(updates);
      res.json(config);
    } catch (error) {
      console.error("Error updating stronghold config:", error);
      res.status(500).json({ message: "Failed to update stronghold config" });
    }
  });

  // ========================================
  // CRAFTING SYSTEM ROUTES
  // ========================================

  // GET /api/crafting-materials - Get all crafting materials (Public read for players)
  app.get("/api/crafting-materials", requireAuth, cacheMedium, async (_req: Request, res: Response) => {
    try {
      const materials = await storage.getAllCraftingMaterials();
      res.json(materials);
    } catch (error) {
      console.error("Error fetching crafting materials:", error);
      res.status(500).json({ message: "Failed to fetch crafting materials" });
    }
  });

  // POST /api/crafting-materials - Create new crafting material (Admin only)
  app.post("/api/crafting-materials", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const validatedData = insertCraftingMaterialSchema.parse(req.body);
      const material = await storage.createCraftingMaterial(validatedData);
      res.status(201).json(material);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating crafting material:", error);
      res.status(500).json({ message: "Failed to create crafting material" });
    }
  });

  // PATCH /api/crafting-materials/:id - Update crafting material (Admin only)
  app.patch("/api/crafting-materials/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }

      // Check if material exists
      const existingMaterial = await storage.getCraftingMaterialById(id);
      if (!existingMaterial) {
        return res.status(404).json({ message: "Crafting material not found" });
      }

      const validatedData = updateCraftingMaterialSchema.parse(req.body);
      const updatedMaterial = await storage.updateCraftingMaterial(id, validatedData);

      if (!updatedMaterial) {
        return res.status(404).json({ message: "Crafting material not found" });
      }

      res.json(updatedMaterial);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating crafting material:", error);
      res.status(500).json({ message: "Failed to update crafting material" });
    }
  });

  // DELETE /api/crafting-materials/:id - Delete crafting material (Admin only)
  app.delete("/api/crafting-materials/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }

      const deleted = await storage.deleteCraftingMaterial(id);
      if (!deleted) {
        return res.status(404).json({ message: "Crafting material not found" });
      }

      res.json({ message: "Crafting material deleted successfully" });
    } catch (error) {
      console.error("Error deleting crafting material:", error);
      res.status(500).json({ message: "Failed to delete crafting material" });
    }
  });

  // ========================================
  // TREASURE SETS ROUTES
  // ========================================

  // GET /api/treasure-sets - Get all treasure sets
  app.get("/api/treasure-sets", requireAuth, async (_req: Request, res: Response) => {
    try {
      const sets = await storage.getAllTreasureSets();
      res.json(sets);
    } catch (error) {
      console.error("Error fetching treasure sets:", error);
      res.status(500).json({ message: "Failed to fetch treasure sets" });
    }
  });

  // GET /api/treasure-sets/:id - Get treasure set by ID
  app.get("/api/treasure-sets/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }

      const set = await storage.getTreasureSetById(id);
      if (!set) {
        return res.status(404).json({ message: "Treasure set not found" });
      }

      res.json(set);
    } catch (error) {
      console.error("Error fetching treasure set:", error);
      res.status(500).json({ message: "Failed to fetch treasure set" });
    }
  });

  // POST /api/treasure-sets - Create new treasure set (Admin only)
  app.post("/api/treasure-sets", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const validatedData = insertTreasureSetSchema.parse(req.body);
      const set = await storage.createTreasureSet(validatedData);
      res.status(201).json(set);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating treasure set:", error);
      res.status(500).json({ message: "Failed to create treasure set" });
    }
  });

  // PATCH /api/treasure-sets/:id - Update treasure set (Admin only)
  app.patch("/api/treasure-sets/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }

      const existingSet = await storage.getTreasureSetById(id);
      if (!existingSet) {
        return res.status(404).json({ message: "Treasure set not found" });
      }

      const validatedData = updateTreasureSetSchema.parse(req.body);
      const updatedSet = await storage.updateTreasureSet(id, validatedData);

      if (!updatedSet) {
        return res.status(404).json({ message: "Treasure set not found" });
      }

      res.json(updatedSet);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating treasure set:", error);
      res.status(500).json({ message: "Failed to update treasure set" });
    }
  });

  // DELETE /api/treasure-sets/:id - Delete treasure set (Admin only)
  app.delete("/api/treasure-sets/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }

      const deleted = await storage.deleteTreasureSet(id);
      if (!deleted) {
        return res.status(404).json({ message: "Treasure set not found" });
      }

      res.json({ message: "Treasure set deleted successfully" });
    } catch (error) {
      console.error("Error deleting treasure set:", error);
      res.status(500).json({ message: "Failed to delete treasure set" });
    }
  });

  // ========================================
  // TREASURE ROUTES
  // ========================================

  // GET /api/treasure - Get all treasure items (Public read for players)
  // Note: No caching here since admins frequently update treasure items
  app.get("/api/treasure", requireAuth, async (_req: Request, res: Response) => {
    try {
      const treasureItems = await storage.getAllTreasure();
      res.json(treasureItems);
    } catch (error) {
      console.error("Error fetching treasure:", error);
      res.status(500).json({ message: "Failed to fetch treasure" });
    }
  });

  // POST /api/treasure - Create new treasure (Admin only)
  app.post("/api/treasure", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const validatedData = insertTreasureSchema.parse(req.body);
      const treasure = await storage.createTreasure(validatedData);
      res.status(201).json(treasure);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating treasure:", error);
      res.status(500).json({ message: "Failed to create treasure" });
    }
  });

  // PATCH /api/treasure/:id - Update treasure (Admin only)
  app.patch("/api/treasure/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }

      // Check if treasure exists
      const existingTreasure = await storage.getTreasureById(id);
      if (!existingTreasure) {
        return res.status(404).json({ message: "Treasure not found" });
      }

      const validatedData = updateTreasureSchema.parse(req.body);
      const updatedTreasure = await storage.updateTreasure(id, validatedData);

      if (!updatedTreasure) {
        return res.status(404).json({ message: "Treasure not found" });
      }

      res.json(updatedTreasure);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating treasure:", error);
      res.status(500).json({ message: "Failed to update treasure" });
    }
  });

  // DELETE /api/treasure/:id - Delete treasure (Admin only)
  app.delete("/api/treasure/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }

      const deleted = await storage.deleteTreasure(id);
      if (!deleted) {
        return res.status(404).json({ message: "Treasure not found" });
      }

      res.json({ message: "Treasure deleted successfully" });
    } catch (error) {
      console.error("Error deleting treasure:", error);
      res.status(500).json({ message: "Failed to delete treasure" });
    }
  });

  // GET /api/treasure-analytics - Get treasure ownership counts across all player inventories (Admin only)
  app.get("/api/treasure-analytics", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const analytics = await storage.getTreasureAnalytics();
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching treasure analytics:", error);
      res.status(500).json({ message: "Failed to fetch treasure analytics" });
    }
  });

  // GET /api/recipes - Get all recipes (Authenticated users can view recipes)
  app.get("/api/recipes", requireAuth, async (_req: Request, res: Response) => {
    try {
      const recipes = await storage.getAllRecipes();
      res.json(recipes);
    } catch (error) {
      console.error("Error fetching recipes:", error);
      res.status(500).json({ message: "Failed to fetch recipes" });
    }
  });

  // GET /api/recipes/:id - Get single recipe (Authenticated users can view)
  app.get("/api/recipes/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }

      const recipe = await storage.getRecipeById(id);
      if (!recipe) {
        return res.status(404).json({ message: "Recipe not found" });
      }

      res.json(recipe);
    } catch (error) {
      console.error("Error fetching recipe:", error);
      res.status(500).json({ message: "Failed to fetch recipe" });
    }
  });

  // POST /api/recipes - Create new recipe (Admin only)
  app.post("/api/recipes", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const validatedData = insertRecipeSchema.parse(req.body);
      const recipe = await storage.createRecipe(validatedData);
      res.status(201).json(recipe);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating recipe:", error);
      res.status(500).json({ message: "Failed to create recipe" });
    }
  });

  // PATCH /api/recipes/:id - Update recipe (Admin only)
  app.patch("/api/recipes/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }

      // Check if recipe exists
      const existingRecipe = await storage.getRecipeById(id);
      if (!existingRecipe) {
        return res.status(404).json({ message: "Recipe not found" });
      }

      const validatedData = updateRecipeSchema.parse(req.body);
      const updatedRecipe = await storage.updateRecipe(id, validatedData);

      if (!updatedRecipe) {
        return res.status(404).json({ message: "Recipe not found" });
      }

      res.json(updatedRecipe);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating recipe:", error);
      res.status(500).json({ message: "Failed to update recipe" });
    }
  });

  // DELETE /api/recipes/:id - Delete recipe (Admin only)
  app.delete("/api/recipes/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }

      const deleted = await storage.deleteRecipe(id);
      if (!deleted) {
        return res.status(404).json({ message: "Recipe not found" });
      }

      res.json({ message: "Recipe deleted successfully" });
    } catch (error) {
      console.error("Error deleting recipe:", error);
      res.status(500).json({ message: "Failed to delete recipe" });
    }
  });

  // ============ Daily Rewards Routes ============

  // GET /api/daily-rewards/config - Get daily rewards configuration (Admin only)
  app.get("/api/daily-rewards/config", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const config = await storage.getDailyRewardsConfig();
      res.json(config);
    } catch (error) {
      console.error("Error fetching daily rewards config:", error);
      res.status(500).json({ message: "Failed to fetch daily rewards configuration" });
    }
  });

  // PATCH /api/daily-rewards/config - Update daily rewards configuration (Admin only)
  app.patch("/api/daily-rewards/config", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const validatedData = insertDailyRewardsConfigSchema.parse(req.body);
      const updatedConfig = await storage.updateDailyRewardsConfig(validatedData);
      res.json(updatedConfig);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating daily rewards config:", error);
      res.status(500).json({ message: "Failed to update daily rewards configuration" });
    }
  });

  // GET /api/daily-rewards/status - Get current user's claim status
  app.get("/api/daily-rewards/status", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const settings = await storage.getDailyRewardsSettings();
      
      // Get the current pool item to retrieve thumbnailImageId and loot table info
      const pool = await storage.getDailyRewardsPool();
      const currentIndex = settings.currentRewardIndex % Math.max(pool.length, 1);
      const currentPoolItem = pool.length > 0 ? pool[currentIndex] : null;
      const currentReward = currentPoolItem?.reward ?? null;
      const currentLootTable = currentPoolItem?.lootTable ?? null;

      // Determine display info (reward or loot table)
      const hasItem = !!(currentReward || currentLootTable);
      const itemInfo = currentReward ? {
        id: currentReward.id,
        name: currentReward.name,
        description: currentReward.description,
        type: currentReward.type,
        sourceType: 'reward' as const,
      } : currentLootTable ? {
        id: currentLootTable.id,
        name: currentLootTable.name,
        description: currentLootTable.description ?? 'Roll on a loot table',
        type: 'loot_table' as const,
        sourceType: 'loot_table' as const,
      } : null;

      // Build config object with current reward information
      const config = hasItem ? {
        isActive: settings.isActive,
        reward: itemInfo,
        thumbnailImageId: currentPoolItem?.thumbnailImageId ?? null,
        cooldownHours: Math.floor(settings.cooldownMinutes / 60), // Convert to hours for display
        influenceAmount: settings.influenceAmount ?? 0,
      } : {
        isActive: settings.isActive,
        reward: null,
        thumbnailImageId: null,
        cooldownHours: Math.floor(settings.cooldownMinutes / 60),
        influenceAmount: settings.influenceAmount ?? 0,
      };

      if (!settings.isActive || !hasItem) {
        return res.json({
          available: false,
          timeUntilNext: null,
          config
        });
      }

      const userClaim = await storage.getUserDailyClaim(user.id);

      if (!userClaim) {
        // User has never claimed, reward is available
        return res.json({
          available: true,
          timeUntilNext: 0,
          config
        });
      }

      // Calculate time until next claim (cooldown is in minutes now)
      const lastClaimTime = new Date(userClaim.lastClaimAt).getTime();
      const cooldownMs = settings.cooldownMinutes * 60 * 1000;
      const nextClaimTime = lastClaimTime + cooldownMs;
      const now = Date.now();
      const timeUntilNext = Math.max(0, nextClaimTime - now);

      res.json({
        available: timeUntilNext === 0,
        timeUntilNext,
        config,
        lastClaim: userClaim
      });
    } catch (error) {
      console.error("Error fetching daily rewards status:", error);
      res.status(500).json({ message: "Failed to fetch daily rewards status" });
    }
  });

  // POST /api/daily-rewards/claim - Claim daily reward (optimized with batched achievements)
  app.post("/api/daily-rewards/claim", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const claimStart = Date.now();
      
      // Use cached settings/pool + fresh user claim (parallel)
      const now = Date.now();
      const settingsFromCache = dailyRewardsCache.settings && 
        (now - dailyRewardsCache.settings.timestamp < DAILY_REWARDS_CACHE_TTL) 
        ? dailyRewardsCache.settings.data : null;
      const poolFromCache = dailyRewardsCache.pool && 
        (now - dailyRewardsCache.pool.timestamp < DAILY_REWARDS_CACHE_TTL) 
        ? dailyRewardsCache.pool.data : null;
      
      // Fetch only what's not cached
      const promises: Promise<any>[] = [];
      if (!settingsFromCache) promises.push(storage.getDailyRewardsSettings());
      if (!poolFromCache) promises.push(storage.getDailyRewardsPool());
      promises.push(storage.getUserDailyClaim(user.id));
      
      const results = await Promise.all(promises);
      
      let resultIdx = 0;
      const settings = settingsFromCache || results[resultIdx++];
      const pool = poolFromCache || results[resultIdx++];
      const userClaim = results[resultIdx];
      
      // Update cache
      if (!settingsFromCache) {
        dailyRewardsCache.settings = { data: settings, timestamp: now };
      }
      if (!poolFromCache) {
        dailyRewardsCache.pool = { data: pool, timestamp: now };
      }
      console.log(`[DailyClaim] Initial fetch: ${Date.now() - claimStart}ms (cached: settings=${!!settingsFromCache}, pool=${!!poolFromCache})`);

      if (!settings.isActive) {
        return res.status(400).json({ message: "Daily rewards are currently disabled" });
      }

      if (pool.length === 0) {
        return res.status(400).json({ message: "No rewards configured in the pool" });
      }

      // Compute current pool item inline
      const currentIndex = settings.currentRewardIndex % pool.length;
      const currentPoolItem = pool[currentIndex];
      const currentReward = currentPoolItem?.reward ?? null;
      const currentLootTable = currentPoolItem?.lootTable ?? null;

      if (!currentReward && !currentLootTable) {
        return res.status(400).json({ message: "No rewards configured in the pool" });
      }

      if (userClaim) {
        const lastClaimTime = new Date(userClaim.lastClaimAt).getTime();
        const cooldownMs = settings.cooldownMinutes * 60 * 1000;
        const nextClaimTime = lastClaimTime + cooldownMs;
        const now = Date.now();

        if (now < nextClaimTime) {
          return res.status(400).json({
            message: "Reward not yet available",
            timeUntilNext: nextClaimTime - now
          });
        }
      }

      // Use RewardDistributionService with deferred achievements for batching
      const distributeStart = Date.now();
      const rewardService = new RewardDistributionService(storage, true);
      let distributionResult: any;

      if (currentReward) {
        // Direct reward distribution
        distributionResult = await rewardService.distributeReward(user.id, currentReward, 1);
      } else if (currentLootTable) {
        // Roll on the loot table then distribute the rolled reward
        const lootTableData = await storage.getLootTableWithRewards(currentLootTable.id);
        if (!lootTableData || !lootTableData.rewards || lootTableData.rewards.length === 0) {
          return res.status(400).json({ message: "Loot table has no rewards configured" });
        }
        const totalWeight = lootTableData.rewards.reduce((sum: number, entry: any) => sum + (parseFloat(entry.dropChance) || 1), 0);
        let random = Math.random() * totalWeight;
        let rolledReward: any = null;
        let rolledQuantity = 1;
        for (const entry of lootTableData.rewards) {
          random -= parseFloat(entry.dropChance as any) || 1;
          if (random <= 0) {
            rolledReward = entry.reward;
            rolledQuantity = entry.quantity || 1;
            break;
          }
        }
        if (!rolledReward) {
          // Fallback: pick last entry
          const last = lootTableData.rewards[lootTableData.rewards.length - 1];
          rolledReward = last.reward;
          rolledQuantity = last.quantity || 1;
        }
        distributionResult = await rewardService.distributeReward(user.id, rolledReward, rolledQuantity);
        // Tag the result so we can label it nicely
        distributionResult._fromLootTable = currentLootTable.name;
      }
      console.log(`[DailyClaim] Distribute reward: ${Date.now() - distributeStart}ms`);

      if (!distributionResult.success) {
        console.error('[Daily Rewards] Failed to distribute reward:', distributionResult.message);
        return res.status(500).json({ message: distributionResult.message });
      }

      // Award influence if configured (parallel with claim recording and rotation)
      let influenceAwarded = 0;
      const rewardDetails = {
        type: currentReward?.type ?? 'loot_table',
        rewardId: currentReward?.id ?? null,
        rewardName: currentReward?.name ?? currentLootTable?.name ?? 'Loot Table Roll',
        lootTableId: currentLootTable?.id ?? null,
        itemsGranted: distributionResult.itemsGranted,
        influenceAwarded: settings.influenceAmount || 0
      };

      // Parallel: influence update and claim recording
      const claimRecordStart = Date.now();
      const parallelOps: Promise<any>[] = [
        storage.createOrUpdateUserDailyClaim(user.id, rewardDetails)
      ];
      
      if (settings.influenceAmount && settings.influenceAmount > 0) {
        parallelOps.push(storage.updateUserInfluence(user.id, settings.influenceAmount));
        influenceAwarded = settings.influenceAmount;
      }

      await Promise.all(parallelOps);
      console.log(`[DailyClaim] Record claim: ${Date.now() - claimRecordStart}ms`);
      
      // Prepare pending stats for achievement checking
      const pendingStats = distributionResult.pendingStats || new Map();
      pendingStats.set('daily_claims', (pendingStats.get('daily_claims') || 0) + 1);

      // Parallel: rotation and achievement checking (neither depends on the other)
      const rotateAchieveStart = Date.now();
      let newAchievements: { achievementName: string; levelNumber: number; rewardDescription?: string }[] = [];
      const [, achievementResult] = await Promise.all([
        storage.rotateToNextRewardOptimized(currentIndex, pool.length),
        batchIncrementStatsAndCheckAchievements(user.id, pendingStats).catch(err => {
          console.error('[Daily Rewards] Failed to track achievement progress:', err);
          return { newAchievements: [] };
        })
      ]);
      // Invalidate cache after rotation so next claim uses updated index
      invalidateDailyRewardsCache();
      console.log(`[DailyClaim] Rotate+Achieve: ${Date.now() - rotateAchieveStart}ms, Total: ${Date.now() - claimStart}ms`);
      
      if (achievementResult.newAchievements) {
        newAchievements = achievementResult.newAchievements.map((a: any) => ({
          achievementName: a.achievement.name,
          levelNumber: a.level.levelNumber,
          rewardDescription: a.level.rewardId ? 'Reward granted!' : undefined
        }));
      }

      let description = distributionResult.rewardDescription;
      if (influenceAwarded > 0) {
        description += `, +${influenceAwarded} Influence`;
      }

      let thumbnailId = currentPoolItem?.thumbnailImageId ?? currentReward?.thumbnailId ?? null;
      if (!thumbnailId && distributionResult.itemsGranted?.length > 0) {
        const firstItem = distributionResult.itemsGranted[0];
        if (firstItem?.details?.thumbnailId) {
          thumbnailId = firstItem.details.thumbnailId;
        } else if (firstItem?.details?.gearPayload?.affixes) {
          const itemAffix = firstItem.details.gearPayload.affixes.find((a: any) => a.subsection === 'item' || a.type === 'item');
          if (itemAffix?.thumbnailId) {
            thumbnailId = itemAffix.thumbnailId;
          }
        }
      }

      const responseName = currentReward?.name ?? currentLootTable?.name ?? 'Daily Reward';
      const responseType = currentReward?.type ?? 'loot_table';

      res.json({
        message: "Reward claimed successfully",
        reward: {
          type: responseType,
          name: responseName,
          description,
          thumbnailId,
        },
        influenceAwarded,
        newAchievements
      });
    } catch (error) {
      console.error("Error claiming daily reward:", error);
      res.status(500).json({ message: "Failed to claim daily reward" });
    }
  });

  // ============ Daily Rewards Settings & Pool Management (Admin) ============

  // GET /api/daily-rewards/settings - Get reward settings (Admin only)
  app.get("/api/daily-rewards/settings", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const settings = await storage.getDailyRewardsSettings();
      res.json(settings);
    } catch (error) {
      console.error("Error fetching daily rewards settings:", error);
      res.status(500).json({ message: "Failed to fetch daily rewards settings" });
    }
  });

  // PATCH /api/daily-rewards/settings - Update reward settings (Admin only)
  app.patch("/api/daily-rewards/settings", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const validatedData = insertDailyRewardsSettingsSchema.parse(req.body);
      const updatedSettings = await storage.updateDailyRewardsSettings(validatedData);
      invalidateDailyRewardsCache();
      res.json(updatedSettings);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating daily rewards settings:", error);
      res.status(500).json({ message: "Failed to update daily rewards settings" });
    }
  });

  // GET /api/daily-rewards/pool - Get all rewards in pool (Admin only)
  app.get("/api/daily-rewards/pool", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const pool = await storage.getDailyRewardsPool();
      res.json(pool);
    } catch (error) {
      console.error("Error fetching daily rewards pool:", error);
      res.status(500).json({ message: "Failed to fetch daily rewards pool" });
    }
  });

  // POST /api/daily-rewards/pool - Add reward to pool (Admin only)
  app.post("/api/daily-rewards/pool", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const validatedData = insertDailyRewardsPoolSchema.parse(req.body);
      const newReward = await storage.createDailyRewardsPoolReward(validatedData);
      invalidateDailyRewardsCache();
      res.status(201).json(newReward);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating daily reward in pool:", error);
      res.status(500).json({ message: "Failed to create daily reward in pool" });
    }
  });

  // PATCH /api/daily-rewards/pool/:id - Update reward in pool (Admin only)
  app.patch("/api/daily-rewards/pool/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }

      const validatedData = insertDailyRewardsPoolSchema.partial().parse(req.body);
      const updated = await storage.updateDailyRewardsPoolReward(id, validatedData);

      if (!updated) {
        return res.status(404).json({ message: "Reward not found" });
      }

      invalidateDailyRewardsCache();
      res.json(updated);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating daily reward in pool:", error);
      res.status(500).json({ message: "Failed to update daily reward in pool" });
    }
  });

  // DELETE /api/daily-rewards/pool/:id - Delete reward from pool (Admin only)
  app.delete("/api/daily-rewards/pool/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid ID" });
      }

      const deleted = await storage.deleteDailyRewardsPoolReward(id);
      if (!deleted) {
        return res.status(404).json({ message: "Reward not found" });
      }

      invalidateDailyRewardsCache();
      res.json({ message: "Reward deleted successfully" });
    } catch (error) {
      console.error("Error deleting daily reward from pool:", error);
      res.status(500).json({ message: "Failed to delete daily reward from pool" });
    }
  });

  // POST /api/daily-rewards/pool/reorder - Reorder rewards in pool (Admin only)
  app.post("/api/daily-rewards/pool/reorder", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const { orderedIds } = req.body;
      if (!Array.isArray(orderedIds)) {
        return res.status(400).json({ message: "orderedIds must be an array" });
      }
      await storage.reorderDailyRewardsPool(orderedIds);
      invalidateDailyRewardsCache();
      res.json({ message: "Rewards reordered successfully" });
    } catch (error) {
      console.error("Error reordering rewards:", error);
      res.status(500).json({ message: "Failed to reorder rewards" });
    }
  });

  // Admin Analytics Routes
  // GET /api/admin/analytics - Get admin dashboard analytics (Admin only)
  app.get("/api/admin/analytics", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const analytics = await storage.getAdminAnalytics();
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching admin analytics:", error);
      res.status(500).json({ message: "Failed to fetch admin analytics" });
    }
  });

  // GET /api/admin/user-stats - Get user statistics by role (Admin only)
  app.get("/api/admin/user-stats", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const stats = await storage.getUserStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching user stats:", error);
      res.status(500).json({ message: "Failed to fetch user statistics" });
    }
  });

  // GET /api/admin/performance - Get performance metrics (Admin only)
  app.get("/api/admin/performance", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const stats = performanceMonitor.getStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching performance stats:", error);
      res.status(500).json({ message: "Failed to fetch performance statistics" });
    }
  });

  // POST /api/admin/performance/clear - Clear performance metrics (Admin only)
  app.post("/api/admin/performance/clear", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      performanceMonitor.clearMetrics();
      res.json({ message: "Performance metrics cleared" });
    } catch (error) {
      console.error("Error clearing performance metrics:", error);
      res.status(500).json({ message: "Failed to clear performance metrics" });
    }
  });

  // Battle Configuration Routes
  // GET /api/admin/battle-config - Get battle configuration (Admin only)
  app.get("/api/admin/battle-config", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const config = await storage.getBattleConfig();
      res.json(config);
    } catch (error) {
      console.error("Error fetching battle config:", error);
      res.status(500).json({ message: "Failed to fetch battle configuration" });
    }
  });

  // PATCH /api/admin/battle-config - Update battle configuration (Admin only)
  app.patch("/api/admin/battle-config", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const validatedData = updateBattleConfigSchema.parse(req.body);
      const updatedConfig = await storage.updateBattleConfig(validatedData, user.id);
      res.json(updatedConfig);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating battle config:", error);
      res.status(500).json({ message: "Failed to update battle configuration" });
    }
  });

  // Scenario Battle Configuration Routes (Team Battles/Scenarios)
  // GET /api/admin/scenario-battle-config - Get scenario battle configuration (Admin only)
  app.get("/api/admin/scenario-battle-config", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const config = await storage.getScenarioBattleConfig();
      res.json(config);
    } catch (error) {
      console.error("Error fetching scenario battle config:", error);
      res.status(500).json({ message: "Failed to fetch scenario battle configuration" });
    }
  });

  // PATCH /api/admin/scenario-battle-config - Update scenario battle configuration (Admin only)
  app.patch("/api/admin/scenario-battle-config", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const { updateScenarioBattleConfigSchema } = await import("@shared/schema");
      const validatedData = updateScenarioBattleConfigSchema.parse(req.body);
      const updatedConfig = await storage.updateScenarioBattleConfig(validatedData, user.id);
      res.json(updatedConfig);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating scenario battle config:", error);
      res.status(500).json({ message: "Failed to update scenario battle configuration" });
    }
  });

  // Mission Configuration Routes
  // GET /api/admin/mission-config - Get mission configuration (Admin only)
  app.get("/api/admin/mission-config", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const config = await storage.getMissionConfig();
      res.json(config);
    } catch (error) {
      console.error("Error fetching mission config:", error);
      res.status(500).json({ message: "Failed to fetch mission configuration" });
    }
  });

  // PATCH /api/admin/mission-config - Update mission configuration (Admin only)
  app.patch("/api/admin/mission-config", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const { updateMissionConfigSchema } = await import("@shared/schema");
      const validatedData = updateMissionConfigSchema.parse(req.body);
      const updatedConfig = await storage.updateMissionConfig(validatedData, user.id);
      res.json(updatedConfig);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating mission config:", error);
      res.status(500).json({ message: "Failed to update mission configuration" });
    }
  });

  // GET /api/mission-config - Get mission configuration (Public - for mission page)
  app.get("/api/mission-config", requireAuth, async (_req: Request, res: Response) => {
    try {
      const config = await storage.getMissionConfig();
      res.json(config);
    } catch (error) {
      console.error("Error fetching mission config:", error);
      res.status(500).json({ message: "Failed to fetch mission configuration" });
    }
  });

  // Mission Level Loot Tables Routes
  // GET /api/admin/mission-level-loot-tables - Get all level loot table configurations (Admin only)
  app.get("/api/admin/mission-level-loot-tables", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      // Initialize if empty
      const config = await storage.getMissionConfig();
      await storage.initializeMissionLevelLootTables(config.lootTableId);
      
      const levelTables = await storage.getMissionLevelLootTables();
      res.json(levelTables);
    } catch (error) {
      console.error("Error fetching mission level loot tables:", error);
      res.status(500).json({ message: "Failed to fetch mission level loot tables" });
    }
  });

  // PUT /api/admin/mission-level-loot-tables/:level - Update a specific level's loot table (Admin only)
  app.put("/api/admin/mission-level-loot-tables/:level", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const level = parseInt(req.params.level, 10);
      if (isNaN(level) || level < 1 || level > 20) {
        return res.status(400).json({ message: "Invalid level (must be 1-20)" });
      }
      const { lootTableId } = req.body;
      const updatedEntry = await storage.upsertMissionLevelLootTable(level, lootTableId);
      res.json(updatedEntry);
    } catch (error) {
      console.error("Error updating mission level loot table:", error);
      res.status(500).json({ message: "Failed to update mission level loot table" });
    }
  });

  // Active Missions Routes
  // GET /api/missions - Get user's active missions
  app.get("/api/missions", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      let missions = await storage.getActiveMissions(user.id);
      
      // For auto-mode missions, process any pending checks automatically
      const config = await storage.getMissionConfig();
      const { processAutoChecks } = await import('./mission-service');
      
      for (let i = 0; i < missions.length; i++) {
        const mission = missions[i];
        if (mission.missionMode === 'auto' && mission.status === 'active') {
          const character = await storage.getCharacter(mission.characterId);
          if (character) {
            const result = await processAutoChecks(storage, mission, config, character);
            missions[i] = result.updatedMission;
          }
        }
      }
      
      res.json(missions);
    } catch (error) {
      console.error("Error fetching missions:", error);
      res.status(500).json({ message: "Failed to fetch missions" });
    }
  });

  // GET /api/missions/active-with-details - OPTIMIZED: Returns missions + active mission events in single request
  // This consolidates two API calls into one for better performance
  // IMPORTANT: This route must be defined BEFORE /api/missions/:id to avoid matching "active-with-details" as an :id
  app.get("/api/missions/active-with-details", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      let missions = await storage.getActiveMissions(user.id);
      
      // Process auto-checks for all active auto-mode missions (once, not twice)
      const config = await storage.getMissionConfig();
      const { processAutoChecks } = await import('./mission-service');
      
      for (let i = 0; i < missions.length; i++) {
        const mission = missions[i];
        // Only process auto-checks if mission is active, in auto mode, and has a valid lastCheckAt
        if (mission.missionMode === 'auto' && mission.status === 'active' && mission.lastCheckAt) {
          const lastCheckDate = new Date(mission.lastCheckAt);
          // Guard against invalid dates that would produce NaN in calculations
          if (!isNaN(lastCheckDate.getTime())) {
            const character = await storage.getCharacter(mission.characterId);
            if (character) {
              const result = await processAutoChecks(storage, mission, config, character);
              missions[i] = result.updatedMission;
            }
          }
        }
      }
      
      // Find the current active or failed mission
      const currentMission = missions.find(m => m.status === 'active') || missions.find(m => m.status === 'failed');
      
      // Get events for the current mission (if any)
      let events: any[] = [];
      if (currentMission) {
        events = await storage.getMissionEvents(currentMission.id);
      }
      
      res.json({
        missions,
        currentMission: currentMission ? { mission: currentMission, events } : null,
      });
    } catch (error) {
      console.error("Error fetching missions with details:", error);
      res.status(500).json({ message: "Failed to fetch missions" });
    }
  });

  // GET /api/missions/:id - Get a specific mission with events
  app.get("/api/missions/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const missionId = parseInt(req.params.id);
      let mission = await storage.getActiveMission(missionId);
      
      if (!mission) {
        return res.status(404).json({ message: "Mission not found" });
      }
      
      if (mission.userId !== user.id) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      // For auto-mode missions, process any pending checks automatically
      if (mission.missionMode === 'auto' && mission.status === 'active') {
        const config = await storage.getMissionConfig();
        const character = await storage.getCharacter(mission.characterId);
        
        if (character) {
          const { processAutoChecks } = await import('./mission-service');
          const result = await processAutoChecks(storage, mission, config, character);
          mission = result.updatedMission;
        }
      }
      
      const events = await storage.getMissionEvents(missionId);
      res.json({ mission, events });
    } catch (error) {
      console.error("Error fetching mission:", error);
      res.status(500).json({ message: "Failed to fetch mission" });
    }
  });

  // POST /api/missions - Start a new mission
  app.post("/api/missions", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const { characterId } = req.body;
      
      if (!characterId) {
        return res.status(400).json({ message: "Character ID is required" });
      }
      
      // Check if character exists and belongs to user
      const character = await storage.getCharacter(characterId);
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }
      
      // Admins can use any character, regular users can only use their own player characters
      const isAdmin = user.role === 'admin';
      if (!isAdmin && character.createdBy !== user.id) {
        return res.status(403).json({ message: "You don't own this character" });
      }
      
      // Check if character is already on a mission
      const existingMission = await storage.getActiveMissionByCharacter(characterId);
      if (existingMission) {
        return res.status(400).json({ message: "Character is already on a mission" });
      }
      
      // Get current mission config to copy the mode
      const missionConfig = await storage.getMissionConfig();
      const missionMode = missionConfig?.missionMode || 'turns';
      
      // Create the mission with character's HP
      const mission = await storage.createActiveMission({
        userId: user.id,
        characterId,
        missionMode,
        currentHp: character.currentHp,
        maxHp: character.maxHp,
      });
      
      // Create initial event
      await storage.createMissionEvent({
        missionId: mission.id,
        eventType: 'check',
        message: `${character.name} has embarked on a dangerous mission!`,
        details: { characterName: character.name },
      });
      
      res.json(mission);
    } catch (error) {
      console.error("Error starting mission:", error);
      res.status(500).json({ message: "Failed to start mission" });
    }
  });

  // POST /api/missions/:id/claim - End mission and claim rewards
  app.post("/api/missions/:id/claim", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const missionId = parseInt(req.params.id);
      const mission = await storage.getActiveMission(missionId);
      
      if (!mission) {
        return res.status(404).json({ message: "Mission not found" });
      }
      
      if (mission.userId !== user.id) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      if (mission.status !== 'active') {
        return res.status(400).json({ message: "Mission is not active" });
      }
      
      const character = await storage.getCharacter(mission.characterId);
      
      // Get rewards with null safety (apply fallback early)
      const rewards = mission.accumulatedRewards || { gold: 0, element: 0, xp: 0, items: [] };
      
      // Mark mission as completed
      await storage.endMission(missionId, 'completed');
      
      // Create completion event
      await storage.createMissionEvent({
        missionId,
        eventType: 'success',
        message: `${character?.name || 'Character'} has returned safely with their rewards!`,
        details: { rewards },
      });
      
      // Award accumulated rewards to the user
      if (rewards.gold && rewards.gold > 0) {
        await storage.updateUserGold(user.id, rewards.gold);
      }
      if (rewards.element && rewards.element > 0) {
        await storage.updateUserElement(user.id, rewards.element);
      }
      if (rewards.xp && rewards.xp > 0) {
        await storage.awardUserXp(user.id, rewards.xp);
      }
      
      // Add items to user's inventory (gear, materials, treasure)
      const addedItems: string[] = [];
      if (rewards.items && Array.isArray(rewards.items)) {
        for (const item of rewards.items) {
          try {
            if (item.type === 'gear' && item.gearPayload) {
              // Add gear item (uses addInventoryItem to properly stack duplicates)
              await storage.addInventoryItem(
                user.id,
                'gear',
                0, // itemId is 0 for gear
                1, // quantity
                item.gearPayload
              );
              addedItems.push(item.name);
              console.log(`Added gear to inventory: ${item.name} for user ${user.id}`);
            } else if (item.type === 'material' && item.materialId) {
              // Add crafting material
              const amount = item.amount || 1;
              await storage.addInventoryItem(
                user.id,
                'craftingMaterial',
                item.materialId,
                amount
              );
              addedItems.push(`${amount}x ${item.name}`);
              console.log(`Added crafting material to inventory: ${amount}x ${item.name} for user ${user.id}`);
            } else if (item.type === 'treasure' && item.treasureId) {
              // Add treasure item
              await storage.addInventoryItem(
                user.id,
                'treasure',
                item.treasureId,
                1
              );
              addedItems.push(item.name);
              console.log(`Added treasure to inventory: ${item.name} for user ${user.id}`);
            }
          } catch (invError) {
            console.error(`Error adding ${item.type} to inventory:`, invError);
          }
        }
      }
      
      // Track stats for achievements
      const { incrementStatAndCheckAchievements } = await import("./achievement-service");
      await incrementStatAndCheckAchievements(user.id, 'missions_completed');
      if (rewards.gold && rewards.gold > 0) {
        await incrementStatAndCheckAchievements(user.id, 'gold_earned', rewards.gold);
      }
      // Track items collected
      let gearCount = 0;
      let treasureCount = 0;
      let materialCount = 0;
      if (rewards.items && Array.isArray(rewards.items)) {
        for (const item of rewards.items) {
          if (item.type === 'gear') gearCount++;
          else if (item.type === 'treasure') treasureCount++;
          else if (item.type === 'material') materialCount += (item.amount || 1);
        }
      }
      if (gearCount > 0) await incrementStatAndCheckAchievements(user.id, 'gear_collected', gearCount);
      if (treasureCount > 0) await incrementStatAndCheckAchievements(user.id, 'treasures_found', treasureCount);
      if (materialCount > 0) await incrementStatAndCheckAchievements(user.id, 'crafting_materials_gathered', materialCount);
      
      res.json({ 
        success: true, 
        message: "Mission completed! Rewards claimed.",
        rewards: rewards,
        addedItems: addedItems,
      });
    } catch (error) {
      console.error("Error claiming mission rewards:", error);
      res.status(500).json({ message: "Failed to claim rewards" });
    }
  });

  // DELETE /api/missions/:id - Cancel/abandon a mission
  app.delete("/api/missions/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const missionId = parseInt(req.params.id);
      const mission = await storage.getActiveMission(missionId);
      
      if (!mission) {
        return res.status(404).json({ message: "Mission not found" });
      }
      
      if (mission.userId !== user.id) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      if (mission.status !== 'active') {
        return res.status(400).json({ message: "Mission is not active" });
      }
      
      const character = await storage.getCharacter(mission.characterId);
      
      // Mark mission as failed (abandoned)
      await storage.endMission(missionId, 'failed');
      
      // Create abandonment event
      await storage.createMissionEvent({
        missionId,
        eventType: 'failure',
        message: `${character?.name || 'Character'} abandoned the mission. All accumulated rewards were lost.`,
        details: { lostRewards: mission.accumulatedRewards },
      });
      
      res.json({ success: true, message: "Mission abandoned. All accumulated rewards were lost." });
    } catch (error) {
      console.error("Error cancelling mission:", error);
      res.status(500).json({ message: "Failed to cancel mission" });
    }
  });

  // POST /api/missions/:id/acknowledge-defeat - Accept defeat after mission failure
  app.post("/api/missions/:id/acknowledge-defeat", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const missionId = parseInt(req.params.id);
      const mission = await storage.getActiveMission(missionId);
      
      if (!mission) {
        return res.status(404).json({ message: "Mission not found" });
      }
      
      if (mission.userId !== user.id) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      if (mission.status !== 'failed') {
        return res.status(400).json({ message: "Mission is not in failed state" });
      }
      
      // Create acknowledgement event
      const character = await storage.getCharacter(mission.characterId);
      await storage.createMissionEvent({
        missionId,
        eventType: 'failure',
        message: `${character?.name || 'Character'}'s defeat has been acknowledged. Time to regroup and try again.`,
        details: { acknowledged: true },
      });
      
      // Update mission status to 'acknowledged' so it's no longer returned by getActiveMissions
      await storage.updateActiveMission(missionId, { status: 'acknowledged' });
      
      res.json({ success: true, message: "Defeat acknowledged. You may begin a new mission." });
    } catch (error) {
      console.error("Error acknowledging defeat:", error);
      res.status(500).json({ message: "Failed to acknowledge defeat" });
    }
  });

  // POST /api/missions/:id/check - Process a mission check (called by game loop or client polling)
  app.post("/api/missions/:id/check", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const missionId = parseInt(req.params.id);
      const mission = await storage.getActiveMission(missionId);
      
      if (!mission) {
        return res.status(404).json({ message: "Mission not found" });
      }
      
      if (mission.userId !== user.id) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      if (mission.status !== 'active') {
        return res.status(400).json({ message: "Mission is not active" });
      }
      
      // Get mission config
      const config = await storage.getMissionConfig();
      
      // Check if enough time has passed since last check
      const now = new Date();
      const lastCheck = new Date(mission.lastCheckAt);
      const secondsSinceLastCheck = (now.getTime() - lastCheck.getTime()) / 1000;
      
      if (secondsSinceLastCheck < config.checkIntervalSeconds) {
        const timeRemaining = Math.ceil(config.checkIntervalSeconds - secondsSinceLastCheck);
        return res.json({ 
          message: "Not enough time has passed for the next check",
          timeRemaining,
          nextCheckAt: new Date(lastCheck.getTime() + config.checkIntervalSeconds * 1000),
        });
      }
      
      // Get character stats
      const character = await storage.getCharacter(mission.characterId);
      if (!character) {
        return res.status(404).json({ message: "Character not found" });
      }
      
      // Define available stats and their check names from config
      const statOptions = [
        { key: 'strength', value: character.strength || 0, name: (config as any).checkNameStrength || 'Default', abbrev: 'STR' },
        { key: 'intelligence', value: character.intelligence || 0, name: (config as any).checkNameIntelligence || 'Default', abbrev: 'INT' },
        { key: 'awareness', value: character.awareness || 0, name: (config as any).checkNameAwareness || 'Default', abbrev: 'AWR' },
        { key: 'speed', value: character.speed || 0, name: (config as any).checkNameSpeed || 'Default', abbrev: 'SPD' },
        { key: 'charisma', value: character.charisma || 0, name: (config as any).checkNameCharisma || 'Default', abbrev: 'CHA' },
        { key: 'accuracy', value: character.accuracy || 0, name: (config as any).checkNameAccuracy || 'Default', abbrev: 'ACC' },
        { key: 'xFactor', value: character.xFactor || 0, name: (config as any).checkNameXFactor || 'Default', abbrev: 'X-FAC' },
        { key: 'constitution', value: character.constitution || 0, name: (config as any).checkNameConstitution || 'Default', abbrev: 'CON' },
      ];
      
      // Randomly select one stat for this check
      const selectedStat = statOptions[Math.floor(Math.random() * statOptions.length)];
      const relevantStat = selectedStat.value;
      
      // Calculate success chance based on the selected stat
      const baseChance = parseFloat(config.baseChance as unknown as string) || 50;
      const statMultiplier = parseFloat(config.statMultiplier as unknown as string) || 2;
      const statBonus = relevantStat * statMultiplier;
      const successChance = Math.min(95, Math.max(5, baseChance + statBonus));
      
      // Roll for success
      const roll = Math.random() * 100;
      const isSuccess = roll < successChance;
      
      // Math breakdown for Mission Log
      const mathBreakdown = {
        checkName: selectedStat.name,
        statUsed: selectedStat.key,
        statAbbrev: selectedStat.abbrev,
        statValue: relevantStat,
        formula: `${baseChance} + (${selectedStat.abbrev} ${relevantStat} × ${statMultiplier})`,
        calculation: `${baseChance} + (${relevantStat} × ${statMultiplier}) = ${(baseChance + statBonus).toFixed(1)}%`,
        capped: successChance !== (baseChance + statBonus) ? `Capped to ${successChance.toFixed(1)}%` : null,
      };
      
      // Update mission
      const newCheckCount = mission.checkCount + 1;
      const newSuccessCount = isSuccess ? mission.successCount + 1 : mission.successCount;
      
      if (isSuccess) {
        // Success - accumulate rewards
        let newRewards = { ...mission.accumulatedRewards };
        const existingItemCount = (newRewards.items?.length || 0);
        const startingGold = newRewards.gold;
        const startingElement = newRewards.element;
        const startingXp = newRewards.xp;
        
        // If there's a loot table, try to get rewards from it
        if (config.lootTableId) {
          const lootTableData = await storage.getLootTableWithRewards(config.lootTableId);
          if (lootTableData && lootTableData.rewards && lootTableData.rewards.length > 0) {
            // Roll on the loot table using dropChance as weight
            const totalWeight = lootTableData.rewards.reduce((sum: number, entry: any) => sum + (parseFloat(entry.dropChance) || 1), 0);
            let random = Math.random() * totalWeight;
            
            for (const entry of lootTableData.rewards) {
              random -= parseFloat(entry.dropChance as any) || 1;
              if (random <= 0) {
                const reward = entry.reward;
                const lootQuantity = entry.quantity || 1; // Get quantity from loot table entry
                
                if (reward) {
                  // Process reward based on type, respecting loot table quantity
                  const rewardConfig = reward.config as any;
                  if (reward.type === 'currency') {
                    const currencyType = rewardConfig?.currencyType || 'gold';
                    const amount = (rewardConfig?.amount || 10) * lootQuantity;
                    if (currencyType === 'gold') {
                      newRewards.gold += amount;
                    } else if (currencyType === 'element') {
                      newRewards.element += amount;
                    }
                  } else if (reward.type === 'xp') {
                    const amount = (rewardConfig?.amount || 5) * lootQuantity;
                    newRewards.xp += amount;
                  } else if (reward.type === 'gear') {
                    // Generate random gear using the Gear Generator (one for each quantity)
                    try {
                      const { generateWeapon, generateArmor, generateItem } = await import('./gear-generation');
                      const gearConfig = rewardConfig || {};
                      
                      for (let i = 0; i < lootQuantity; i++) {
                        let generatedGear;
                        let gearSection: 'weapon' | 'armor' | 'item' = 'item';
                        
                        // Determine what type of gear to generate based on config
                        if (gearConfig.gearSection === 'weapon') {
                          generatedGear = await generateWeapon(storage);
                          gearSection = 'weapon';
                        } else if (gearConfig.gearSection === 'armor') {
                          generatedGear = await generateArmor(storage);
                          gearSection = 'armor';
                        } else {
                          generatedGear = await generateItem(storage);
                          gearSection = 'item';
                        }
                        
                        // Store full gear payload for later inventory addition
                        newRewards.items.push({
                          type: 'gear',
                          name: generatedGear.name,
                          gearPayload: {
                            section: gearSection,
                            name: generatedGear.name,
                            affixCount: generatedGear.affixCount,
                            isRadiant: generatedGear.isRadiant,
                            affixes: generatedGear.affixes,
                          },
                        });
                      }
                    } catch (gearError) {
                      console.error('Error generating gear for mission:', gearError);
                      newRewards.items.push({
                        type: reward.type,
                        name: reward.name,
                      });
                    }
                  } else if (reward.type === 'crafting_material') {
                    // Handle crafting material rewards
                    const materialConfig = rewardConfig || {};
                    const baseAmount = materialConfig.amount || 1;
                    const totalAmount = baseAmount * lootQuantity; // Multiply by loot quantity
                    
                    // If specific material, use that; if random, pick one
                    let materialId = materialConfig.materialId;
                    let materialName = reward.name;
                    
                    if (materialConfig.mode === 'random' || !materialId) {
                      // Get all materials and pick random
                      const allMaterials = await storage.getAllCraftingMaterials();
                      if (allMaterials.length > 0) {
                        const randomMaterial = allMaterials[Math.floor(Math.random() * allMaterials.length)];
                        materialId = randomMaterial.id;
                        materialName = randomMaterial.name;
                      }
                    } else if (materialId) {
                      // Get the specific material name
                      const material = await storage.getCraftingMaterialById(materialId);
                      if (material) {
                        materialName = material.name;
                      }
                    }
                    
                    if (materialId) {
                      newRewards.items.push({
                        type: 'material',
                        name: materialName,
                        materialId: materialId,
                        amount: totalAmount,
                      });
                    }
                  } else if (reward.type === 'treasure') {
                    // Handle treasure rewards (one for each quantity)
                    const treasureConfig = rewardConfig || {};
                    
                    for (let i = 0; i < lootQuantity; i++) {
                      // If specific treasure, use that; if random, pick one
                      let treasureId = treasureConfig.treasureId;
                      let treasureName = reward.name;
                      let treasureRarity: string = 'common';
                      
                      if (treasureConfig.mode === 'random' || !treasureId) {
                        const allTreasures = await storage.getAllTreasure();
                        const eligible = allTreasures.filter((t: any) => t.any !== false);
                        if (eligible.length > 0) {
                          const randomTreasure = eligible[Math.floor(Math.random() * eligible.length)];
                          treasureId = randomTreasure.id;
                          treasureName = randomTreasure.name;
                          treasureRarity = randomTreasure.rarity;
                        }
                      } else if (treasureId) {
                        // Get the specific treasure name and rarity
                        const treasure = await storage.getTreasureById(treasureId);
                        if (treasure) {
                          treasureName = treasure.name;
                          treasureRarity = treasure.rarity;
                        }
                      }
                      
                      if (treasureId) {
                        newRewards.items.push({
                          type: 'treasure',
                          name: treasureName,
                          treasureId: treasureId,
                          rarity: treasureRarity,
                        });
                      }
                    }
                  } else {
                    // Add other item types to accumulated items
                    newRewards.items.push({
                      type: reward.type,
                      name: reward.name,
                    });
                  }
                }
                break;
              }
            }
          }
        } else {
          // No loot table - give default rewards
          newRewards.gold += 5;
          newRewards.xp += 2;
        }
        
        await storage.updateActiveMission(missionId, {
          lastCheckAt: now,
          checkCount: newCheckCount,
          successCount: newSuccessCount,
          accumulatedRewards: newRewards,
        });
        
        // Build item names list for the event (only the new items from this check)
        const newItemNames = (newRewards.items || [])
          .slice(existingItemCount)
          .map((item: any) => item.name)
          .filter(Boolean);
        
        // Calculate rewards gained in THIS check
        const checkRewards = {
          gold: newRewards.gold - startingGold,
          element: newRewards.element - startingElement,
          xp: newRewards.xp - startingXp,
        };
        
        // Create success event with math breakdown
        await storage.createMissionEvent({
          missionId,
          eventType: 'reward',
          message: `${character.name} succeeded on check #${newCheckCount}! Rewards accumulated.`,
          details: { 
            roll: roll.toFixed(1), 
            successChance: successChance.toFixed(1),
            mathBreakdown,
            totalRewards: newRewards,
            newItems: newItemNames,
            checkRewards,
          },
        });
        
        res.json({
          success: true,
          checkNumber: newCheckCount,
          roll: roll.toFixed(1),
          successChance: successChance.toFixed(1),
          accumulatedRewards: newRewards,
        });
      } else {
        // Failure - character "dies" and mission ends
        await storage.updateActiveMission(missionId, {
          lastCheckAt: now,
          checkCount: newCheckCount,
          status: 'failed',
        });
        
        // Build lost item names list
        const lostItemNames = (mission.accumulatedRewards?.items || [])
          .map((item: any) => item.name)
          .filter(Boolean);
        
        // Create death event with math breakdown
        await storage.createMissionEvent({
          missionId,
          eventType: 'death',
          message: `${character.name} failed check #${newCheckCount} and perished! All accumulated rewards were lost.`,
          details: { 
            roll: roll.toFixed(1), 
            successChance: successChance.toFixed(1),
            mathBreakdown,
            lostRewards: mission.accumulatedRewards,
            lostItems: lostItemNames,
          },
        });
        
        res.json({
          success: false,
          death: true,
          checkNumber: newCheckCount,
          roll: roll.toFixed(1),
          successChance: successChance.toFixed(1),
          lostRewards: mission.accumulatedRewards,
          message: `${character.name} has perished! All accumulated rewards were lost.`,
        });
      }
    } catch (error) {
      console.error("Error processing mission check:", error);
      res.status(500).json({ message: "Failed to process mission check" });
    }
  });

  // POST /api/admin/battle-test - Execute a battle test round (Admin only)
  app.post("/api/admin/battle-test", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const { leftCombatant, rightCombatant, leftAbilityId, rightAbilityId, previousState, roundNumber } = req.body;
      
      // Load battle service
      const { RPGBattleService } = await import('./rpg-battle-service');
      const battleService = new RPGBattleService(storage);
      
      // Prepare combatant states
      let leftState, rightState;
      
      if (previousState) {
        // Continue from previous state - deep clone to avoid reference issues
        leftState = {
          name: previousState.leftState.name,
          currentHp: previousState.leftState.currentHp,
          maxHp: previousState.leftState.maxHp,
          stats: { ...previousState.leftState.stats },
          activeEffects: previousState.leftState.activeEffects.map((e: any) => ({ ...e })),
        };
        rightState = {
          name: previousState.rightState.name,
          currentHp: previousState.rightState.currentHp,
          maxHp: previousState.rightState.maxHp,
          stats: { ...previousState.rightState.stats },
          activeEffects: previousState.rightState.activeEffects.map((e: any) => ({ ...e })),
        };
      } else {
        // Initialize new battle states
        // Use currentHp and maxHp if available, otherwise fall back to hp field
        const leftCurrentHp = leftCombatant.data.currentHp ?? leftCombatant.data.maxHp ?? leftCombatant.data.hp ?? 100;
        const leftMaxHp = leftCombatant.data.maxHp ?? leftCombatant.data.hp ?? 100;
        const rightCurrentHp = rightCombatant.data.currentHp ?? rightCombatant.data.maxHp ?? rightCombatant.data.hp ?? 100;
        const rightMaxHp = rightCombatant.data.maxHp ?? rightCombatant.data.hp ?? 100;
        
        leftState = {
          name: leftCombatant.data.name,
          currentHp: leftCurrentHp,
          maxHp: leftMaxHp,
          stats: {
            strength: leftCombatant.data.strength,
            intelligence: leftCombatant.data.intelligence,
            speed: leftCombatant.data.speed,
            accuracy: leftCombatant.data.accuracy,
            awareness: leftCombatant.data.awareness,
            xFactor: leftCombatant.data.xFactor,
          },
          activeEffects: [],
        };
        
        rightState = {
          name: rightCombatant.data.name,
          currentHp: rightCurrentHp,
          maxHp: rightMaxHp,
          stats: {
            strength: rightCombatant.data.strength,
            intelligence: rightCombatant.data.intelligence,
            speed: rightCombatant.data.speed,
            accuracy: rightCombatant.data.accuracy,
            awareness: rightCombatant.data.awareness,
            xFactor: rightCombatant.data.xFactor,
          },
          activeEffects: [],
        };
      }
      
      // Load abilities for both combatants
      const leftAbilityData = leftAbilityId 
        ? await storage.getAbilityWithEffects(leftAbilityId) 
        : null;
      const rightAbilityData = rightAbilityId 
        ? await storage.getAbilityWithEffects(rightAbilityId) 
        : null;
      
      const leftAbility = leftAbilityData?.ability ?? null;
      const rightAbility = rightAbilityData?.ability ?? null;
      
      // Execute the round
      const round = await battleService.executeBattleRound(
        leftState,
        rightState,
        leftAbility,
        rightAbility,
        roundNumber || 1
      );
      
      res.json(round);
    } catch (error) {
      console.error("Error executing battle test:", error);
      console.error("Error stack:", (error as Error).stack);
      res.status(500).json({ 
        message: "Failed to execute battle test",
        error: (error as Error).message 
      });
    }
  });

  // GET /api/inventory - Get current user's inventory
  app.get("/api/inventory", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const inventory = await storage.getInventoryByUserId(user.id);
      res.json(inventory);
    } catch (error) {
      console.error("Error fetching inventory:", error);
      res.status(500).json({ message: "Failed to fetch inventory" });
    }
  });

  // GET /api/inventory/gear/:section - Get all gear inventory of specific section (admin only, for gear drop configuration)
  app.get("/api/inventory/gear/:section", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const section = req.params.section as 'weapon' | 'armor' | 'item';
      
      if (!['weapon', 'armor', 'item'].includes(section)) {
        return res.status(400).json({ message: "Invalid gear section. Must be weapon, armor, or item." });
      }

      // Get all gear from all users of this section type
      const allInventory = await db
        .select()
        .from(inventory)
        .where(eq(inventory.itemType, 'gear'));

      // Filter by section in the gearPayload
      const filteredGear = allInventory.filter(item => 
        item.gearPayload && item.gearPayload.section === section
      );

      res.json(filteredGear);
    } catch (error) {
      console.error("Error fetching gear inventory by section:", error);
      res.status(500).json({ message: "Failed to fetch gear inventory" });
    }
  });

  // POST /api/inventory - Add item to current user's inventory
  app.post("/api/inventory", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const validatedData = insertInventorySchema.parse(req.body);

      const inventoryItem = await storage.addInventoryItem(
        user.id,
        validatedData.itemType,
        validatedData.itemId,
        validatedData.quantity,
        validatedData.gearPayload
      );

      res.status(201).json(inventoryItem);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error adding inventory item:", error);
      res.status(500).json({ message: "Failed to add inventory item" });
    }
  });

  // DELETE /api/inventory/:id - Delete inventory item by ID (with ownership check and optional quantity)
  app.delete("/api/inventory/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const inventoryId = parseInt(req.params.id);
      const quantityToDelete = req.body?.quantity ? parseInt(req.body.quantity) : undefined;

      if (isNaN(inventoryId)) {
        return res.status(400).json({ message: "Invalid inventory ID" });
      }

      // If quantity is specified, handle partial deletion
      if (quantityToDelete !== undefined && quantityToDelete > 0) {
        const existingItem = await storage.getInventoryItemById(inventoryId);
        if (!existingItem || existingItem.userId !== user.id) {
          return res.status(404).json({ message: "Inventory item not found or you don't have permission to delete it" });
        }

        if (quantityToDelete >= existingItem.quantity) {
          // Delete the entire item
          const success = await storage.deleteInventoryItemById(user.id, inventoryId);
          if (!success) {
            return res.status(500).json({ message: "Failed to delete inventory item" });
          }
        } else {
          // Reduce the quantity
          await storage.updateInventoryItemQuantity(inventoryId, existingItem.quantity - quantityToDelete);
        }

        return res.json({ message: `${quantityToDelete} item(s) deleted successfully` });
      }

      // Default behavior: delete entire item
      const success = await storage.deleteInventoryItemById(user.id, inventoryId);

      if (!success) {
        return res.status(404).json({ message: "Inventory item not found or you don't have permission to delete it" });
      }

      res.json({ message: "Inventory item deleted successfully" });
    } catch (error) {
      console.error("Error deleting inventory item:", error);
      res.status(500).json({ message: "Failed to delete inventory item" });
    }
  });

  // GET /api/inventory/tomes - Get all tomes in current user's inventory
  app.get("/api/inventory/tomes", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const inventory = await storage.getInventoryByUserId(user.id);

      // Filter for crafting materials only
      const tomeInventory = inventory.filter(item => item.itemType === 'craftingMaterial');

      // Get all tomes to check which inventory items are actually tomes
      const allTomes = await storage.getTomes();
      const tomeIds = new Set(allTomes.map(tome => tome.id));

      // Filter to only include items that are actual tomes
      const tomes = tomeInventory.filter(item => tomeIds.has(item.itemId));

      res.json(tomes);
    } catch (error) {
      console.error("Error fetching tomes inventory:", error);
      res.status(500).json({ message: "Failed to fetch tomes inventory" });
    }
  });

  // GET /api/inventory/all-gear - Get all gear items from all users (admin only, for discovery outcomes)
  app.get("/api/inventory/all-gear", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const allInventory = await db
        .select()
        .from(inventory)
        .where(eq(inventory.itemType, 'gear'))
        .orderBy(desc(inventory.createdAt));

      res.json(allInventory);
    } catch (error) {
      console.error("Error fetching all gear inventory:", error);
      res.status(500).json({ message: "Failed to fetch all gear inventory" });
    }
  });

  // POST /api/discovery/execute-reward - Execute discovery item reward
  app.post("/api/discovery/execute-reward", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const { discoveryItemCurrencySchema, discoveryItemGearSchema, discoveryItemTreasureSchema, discoveryItemPayloadSchema } = await import('@shared/schema');
      
      const validatedPayload = discoveryItemPayloadSchema.parse(req.body);
      
      const { DiscoveryRewardService } = await import('./discovery-reward-service');
      const rewardService = new DiscoveryRewardService(storage);
      
      const result = await rewardService.executeItemReward(user.id, validatedPayload);
      
      if (result.success) {
        res.json({ 
          success: true, 
          message: result.message,
          rewardDescription: result.rewardDescription 
        });
      } else {
        res.status(400).json({ 
          success: false, 
          message: result.message,
          rewardDescription: result.rewardDescription 
        });
      }
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error executing discovery reward:", error);
      res.status(500).json({ message: "Failed to execute discovery reward" });
    }
  });

  // GET /api/admin/all-gear - Admin analytics for all unique gear ever added
  app.get("/api/admin/all-gear", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const section = req.query.section as string | undefined;

      // Validate section parameter if provided
      if (section && !['weapon', 'armor', 'item', 'all'].includes(section)) {
        return res.status(400).json({ message: "Invalid section parameter. Must be 'weapon', 'armor', 'item', or 'all'" });
      }

      // Build query to join gear_analytics with aggregated inventory
      // We need to:
      // 1. Aggregate inventory by gearKey to get current count
      // 2. Left join with gear_analytics to get historical data
      // 3. Filter by section if specified
      // 4. Order by lastAddedAt DESC

      // Subquery: Aggregate inventory by gearKey
      const inventoryAgg = db
        .select({
          gearKey: inventory.gearKey,
          currentCount: sql<number>`COALESCE(SUM(${inventory.quantity}), 0)`.as('current_count'),
        })
        .from(inventory)
        .where(eq(inventory.itemType, 'gear'))
        .groupBy(inventory.gearKey)
        .as('inventory_agg');

      // Main query: Join gear_analytics with inventory aggregation
      let query = db
        .select({
          gearKey: gearAnalytics.gearKey,
          gearName: gearAnalytics.gearName,
          section: gearAnalytics.section,
          gearPayload: gearAnalytics.gearPayload,
          totalAdded: gearAnalytics.totalAdded,
          lastAddedAt: gearAnalytics.lastAddedAt,
          currentCount: sql<number>`COALESCE(${inventoryAgg.currentCount}, 0)`.as('current_count'),
        })
        .from(gearAnalytics)
        .leftJoin(inventoryAgg, eq(gearAnalytics.gearKey, inventoryAgg.gearKey));

      // Apply section filter if specified and not 'all'
      if (section && section !== 'all') {
        query = query.where(eq(gearAnalytics.section, section)) as any;
      }

      // Order by most recently added
      const results = await query.orderBy(desc(gearAnalytics.lastAddedAt));

      // Add affixCount to each result using the getAffixCount function
      const { getAffixCount } = await import('@shared/gearUtils');
      const resultsWithAffixCount = results.map(gear => ({
        ...gear,
        affixCount: getAffixCount(gear.gearPayload),
      }));

      res.json(resultsWithAffixCount);
    } catch (error) {
      console.error("Error fetching all gear analytics:", error);
      res.status(500).json({ message: "Failed to fetch gear analytics" });
    }
  });

  // DELETE /api/admin/all-gear/:gearKey - Delete a unique gear entry and all its instances
  app.delete("/api/admin/all-gear/:gearKey", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const gearKey = req.params.gearKey;

      if (!gearKey || typeof gearKey !== 'string' || gearKey.trim() === '') {
        return res.status(400).json({ message: "Invalid gearKey parameter" });
      }

      const result = await storage.deleteGearByGearKey(gearKey);

      if (!result.analyticsDeleted) {
        return res.status(404).json({ message: "Gear analytics entry not found" });
      }

      res.json({
        message: "Gear deleted successfully",
        analyticsDeleted: result.analyticsDeleted,
        inventoryDeletedCount: result.inventoryDeletedCount
      });
    } catch (error) {
      console.error("Error deleting gear:", error);
      res.status(500).json({ message: "Failed to delete gear" });
    }
  });

  // GET /api/tomes - Get all tomes (crafting materials with recipeId)
  app.get("/api/tomes", requireAuth, async (_req: Request, res: Response) => {
    try {
      const tomes = await storage.getTomes();
      res.json(tomes);
    } catch (error) {
      console.error("Error fetching tomes:", error);
      res.status(500).json({ message: "Failed to fetch tomes" });
    }
  });

  // GET /api/recipe-book - Get player's recipe book
  app.get("/api/recipe-book", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const entries = await storage.getPlayerRecipeBook(user.id);
      res.json(entries);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/forge - Forge items using a recipe or random combination
  app.post("/api/forge", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as AuthUser;
      const { ingredients, tomeId } = req.body;

      // Validate ingredients
      if (!Array.isArray(ingredients) || ingredients.length === 0 || ingredients.length > 5) {
        return res.status(400).json({ message: "Must provide 1-5 ingredients" });
      }

      // Validate each ingredient
      for (const ing of ingredients) {
        // Check for required fields - inventoryId is required for proper item tracking
        if (!ing.inventoryId || typeof ing.inventoryId !== 'number' || ing.inventoryId <= 0) {
          return res.status(400).json({ message: "Invalid inventory ID" });
        }
        if (!ing.itemType || ing.itemId === undefined || ing.itemId === null || !ing.quantity) {
          return res.status(400).json({ message: "Invalid ingredient format" });
        }
        if (!['gear', 'treasure', 'craftingMaterial'].includes(ing.itemType)) {
          return res.status(400).json({ message: "Invalid item type" });
        }
        if (typeof ing.itemId !== 'number' || ing.itemId < 0) {
          return res.status(400).json({ message: "Invalid item ID" });
        }
        // Gear uses itemId 0, but treasure/craftingMaterial must have positive IDs
        if (ing.itemType !== 'gear' && ing.itemId <= 0) {
          return res.status(400).json({ message: "Invalid item ID for this item type" });
        }
        if (typeof ing.quantity !== 'number' || ing.quantity <= 0) {
          return res.status(400).json({ message: "Invalid quantity" });
        }
      }

      // Import and call forge service
      const { forgeItems } = await import('./forge-service');
      const result = await forgeItems(user, ingredients, tomeId);

      res.json(result);
    } catch (error) {
      console.error("Error forging items:", error);
      res.status(500).json({ message: "Failed to forge items" });
    }
  });

  // POST /api/rules/refresh - Regenerate rules documentation from codebase
  app.post("/api/rules/refresh", async (_req: Request, res: Response) => {
    try {
      const fs = await import('fs/promises');
      const path = await import('path');

      // Helper function to read files
      const readFile = async (filePath: string): Promise<string> => {
        try {
          return await fs.readFile(path.join(process.cwd(), filePath), 'utf-8');
        } catch {
          return '';
        }
      };

      // Define file mappings for each section
      const sectionFiles: Record<string, string[]> = {
        characters: ['shared/schema.ts', 'server/storage.ts', 'client/src/pages/character-editor.tsx'],
        stats: ['shared/schema.ts', 'server/rpg-battle-service.ts', 'server/combat-service.ts', 'client/src/pages/character-editor.tsx', 'client/src/components/npc/StatsTab.tsx'],
        abilities: ['shared/schema.ts', 'server/storage.ts', 'client/src/pages/abilities.tsx'],
        traits: ['shared/schema.ts', 'server/storage.ts', 'client/src/pages/traits.tsx'],
        npcs: ['shared/schema.ts', 'server/storage.ts', 'client/src/pages/npcs.tsx', 'client/src/components/npc/StatsTab.tsx'],
        rewards: ['shared/schema.ts', 'server/storage.ts', 'client/src/pages/rewards.tsx'],
        'loot-tables': ['shared/schema.ts', 'server/storage.ts', 'client/src/pages/loot-tables.tsx'],
        breeding: ['shared/schema.ts', 'server/storage.ts', 'client/src/pages/breeding.tsx'],
        embers: ['server/embers-routes.ts', 'client/src/pages/embers.tsx'],
        chase: ['server/chase-routes.ts', 'client/src/pages/chase.tsx'],
        stronghold: ['server/gameLoop.ts', 'server/storage.ts', 'client/src/pages/stronghold.tsx', 'shared/schema.ts'],
        rpg: ['server/rpg-battle-service.ts', 'server/combat-service.ts', 'server/ai-rpg-routes.ts', 'shared/schema.ts', 'client/src/pages/rpg-page.tsx']
      };

      // Generate documentation for each section
      const generateSectionDocs = async (sectionId: string, files: string[]) => {
        // Read all files for this section
        const fileContents = await Promise.all(
          files.map(async (file) => ({
            path: file,
            content: await readFile(file)
          }))
        );

        const codeContext = fileContents
          .filter(f => f.content)
          .map(f => `File: ${f.path}\n\n${f.content}`)
          .join('\n\n---\n\n');

        if (!codeContext) {
          return null;
        }

        // Create prompt for OpenAI
        const prompt = `Analyze the following code and generate comprehensive game documentation in this exact JSON format:

{
  "overview": "A concise 1-2 sentence description of the system's purpose",
  "mechanics": ["Mechanic 1: Description", "Mechanic 2: Description", ...],
  "formulas": ["Formula 1: mathematical_expression", "Formula 2: calculation_details", ...],
  "dataFlow": "Step-by-step data flow showing how the system works (use → arrows)"
}

Requirements:
- Overview: Explain what the system does and its purpose in the game
- Mechanics: List 10-15 key mechanics with clear descriptions (format: "Name: Description")
- Formulas: List all mathematical formulas, calculations, and rules (format: "Description: formula or rule")
- DataFlow: Show the complete flow from user action to final result using → arrows

Code to analyze:

${codeContext.slice(0, 25000)}

Return ONLY valid JSON, no markdown formatting.`;

        try {
          const completion = await openai.chat.completions.create({
            model: AI_MODEL,
            messages: [
              {
                role: "system",
                content: "You are a technical documentation expert who analyzes code and creates comprehensive game system documentation."
              },
              {
                role: "user",
                content: prompt
              }
            ],
            temperature: 0.3,
            response_format: { type: "json_object" }
          });

          const content = completion.choices[0]?.message?.content;
          if (!content) {
            return null;
          }

          return JSON.parse(content);
        } catch (error) {
          console.error(`Error generating docs for ${sectionId}:`, error);
          return null;
        }
      };

      // Process all sections
      const sectionPromises = Object.entries(sectionFiles).map(async ([id, files]) => {
        const docs = await generateSectionDocs(id, files);
        return { id, docs };
      });

      const results = await Promise.all(sectionPromises);

      // Build response with icon and color mappings
      const iconColorMap: Record<string, { icon: string; color: string; title: string }> = {
        characters: { icon: 'Users', color: 'bg-blue-100 text-blue-800', title: 'Character Management System' },
        stats: { icon: 'Activity', color: 'bg-cyan-100 text-cyan-800', title: 'Stats System' },
        abilities: { icon: 'Zap', color: 'bg-purple-100 text-purple-800', title: 'Abilities System' },
        traits: { icon: 'Crown', color: 'bg-green-100 text-green-800', title: 'Traits System' },
        npcs: { icon: 'Users', color: 'bg-orange-100 text-orange-800', title: 'NPC Management' },
        rewards: { icon: 'Gift', color: 'bg-yellow-100 text-yellow-800', title: 'Rewards System' },
        'loot-tables': { icon: 'Box', color: 'bg-red-100 text-red-800', title: 'Loot Tables & Drop System' },
        breeding: { icon: 'Calculator', color: 'bg-pink-100 text-pink-800', title: 'Breeding System' },
        embers: { icon: 'Flame', color: 'bg-amber-100 text-amber-800', title: 'Embers (Tavern Game)' },
        chase: { icon: 'Sparkles', color: 'bg-violet-100 text-violet-800', title: 'Chase (Tavern Game)' },
        stronghold: { icon: 'Castle', color: 'bg-slate-100 text-slate-800', title: 'The Stronghold' },
        rpg: { icon: 'Sword', color: 'bg-red-100 text-red-800', title: 'RPG Battle System' }
      };

      const sections = results
        .filter(r => r.docs)
        .map(r => ({
          id: r.id,
          ...iconColorMap[r.id],
          content: r.docs
        }));

      res.json({ sections });
    } catch (error) {
      console.error("Error refreshing rules:", error);
      res.status(500).json({ message: "Failed to refresh rules documentation" });
    }
  });

  // Scoring Entries Routes (Admin Only)
  // GET /api/scoring-entries - Get all scoring entries
  app.get("/api/scoring-entries", async (_req: Request, res: Response) => {
    try {
      const entries = await storage.getScoringEntries();
      res.json(entries);
    } catch (error) {
      console.error("Error fetching scoring entries:", error);
      res.status(500).json({ message: "Failed to fetch scoring entries" });
    }
  });

  // GET /api/scoring-entries/:id - Get a specific scoring entry
  app.get("/api/scoring-entries/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const entry = await storage.getScoringEntry(id);
      if (!entry) {
        return res.status(404).json({ message: "Scoring entry not found" });
      }
      res.json(entry);
    } catch (error) {
      console.error("Error fetching scoring entry:", error);
      res.status(500).json({ message: "Failed to fetch scoring entry" });
    }
  });

  // POST /api/scoring-entries - Create a new scoring entry
  app.post("/api/scoring-entries", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const data = scoringEntrySchema.parse(req.body);
      const entry = await storage.createScoringEntry({
        name: data.name,
        description: data.description || null,
        actionType: data.actionType,
        points: data.points,
        pointsPer: data.pointsPer,
      });
      res.status(201).json(entry);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating scoring entry:", error);
      res.status(500).json({ message: "Failed to create scoring entry" });
    }
  });

  // PUT /api/scoring-entries/:id - Update a scoring entry
  app.put("/api/scoring-entries/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const data = scoringEntrySchema.parse(req.body);
      const entry = await storage.updateScoringEntry(id, {
        name: data.name,
        description: data.description || null,
        actionType: data.actionType,
        points: data.points,
        pointsPer: data.pointsPer,
      });
      if (!entry) {
        return res.status(404).json({ message: "Scoring entry not found" });
      }
      res.json(entry);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating scoring entry:", error);
      res.status(500).json({ message: "Failed to update scoring entry" });
    }
  });

  // DELETE /api/scoring-entries/:id - Delete a scoring entry
  app.delete("/api/scoring-entries/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteScoringEntry(id);
      if (!deleted) {
        return res.status(404).json({ message: "Scoring entry not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting scoring entry:", error);
      res.status(500).json({ message: "Failed to delete scoring entry" });
    }
  });

  // ========================
  // SCENARIOS ROUTES
  // ========================

  // GET /api/scenarios - Get all scenarios
  // Cached for 5 minutes - scenarios rarely change
  app.get("/api/scenarios", async (_req: Request, res: Response) => {
    try {
      const scenariosList = await storage.getScenarios();
      res.set('Cache-Control', 'private, max-age=300'); // 5 minutes
      res.json(scenariosList);
    } catch (error) {
      console.error("Error fetching scenarios:", error);
      res.status(500).json({ message: "Failed to fetch scenarios" });
    }
  });

  // GET /api/scenarios/:id - Get a specific scenario (admin gets full data, users get lightweight)
  app.get("/api/scenarios/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const scenario = await storage.getScenario(id);
      if (!scenario) {
        return res.status(404).json({ message: "Scenario not found" });
      }
      
      // Non-admin users get lightweight scenario info only (read-only display data)
      if (!req.user || req.user.role !== 'admin') {
        res.set('Cache-Control', 'private, no-cache, must-revalidate'); // Fresh data always
        return res.json({
          id: scenario.id,
          name: scenario.name,
          type: scenario.type,
          description: scenario.description,
        });
      }
      
      res.json(scenario);
    } catch (error) {
      console.error("Error fetching scenario:", error);
      res.status(500).json({ message: "Failed to fetch scenario" });
    }
  });

  // POST /api/scenarios - Create a new scenario
  app.post("/api/scenarios", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const data = scenarioSchema.parse(req.body);
      const scenario = await storage.createScenario({
        name: data.name,
        description: data.description || null,
        type: data.type,
        config: data.config,
      });
      res.status(201).json(scenario);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating scenario:", error);
      res.status(500).json({ message: "Failed to create scenario" });
    }
  });

  // PUT /api/scenarios/:id - Update a scenario
  app.put("/api/scenarios/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const data = scenarioSchema.parse(req.body);
      const scenario = await storage.updateScenario(id, {
        name: data.name,
        description: data.description || null,
        type: data.type,
        config: data.config,
      });
      if (!scenario) {
        return res.status(404).json({ message: "Scenario not found" });
      }
      res.json(scenario);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating scenario:", error);
      res.status(500).json({ message: "Failed to update scenario" });
    }
  });

  // DELETE /api/scenarios/:id - Delete a scenario
  app.delete("/api/scenarios/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteScenario(id);
      if (!deleted) {
        return res.status(404).json({ message: "Scenario not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting scenario:", error);
      res.status(500).json({ message: "Failed to delete scenario" });
    }
  });

  // POST /api/scenarios/:id/execute - Execute a scenario (run battles) - Test execution (Auto-Test mode)
  app.post("/api/scenarios/:id/execute", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const { ScenarioExecutionService } = await import("./scenario-execution-service");
      
      // Execute and record as a test execution
      const { execution, result } = await ScenarioExecutionService.executeAndRecord(id, {
        executionType: 'test',
        executedById: req.user?.id,
      });
      
      res.json({
        ...result,
        executionId: execution.id,
        executionType: execution.executionType,
      });
    } catch (error) {
      console.error("Error executing scenario:", error);
      res.status(500).json({ 
        message: "Failed to execute scenario",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // POST /api/scenarios/:id/execute-stepped/start - Start a stepped (round-by-round) execution
  app.post("/api/scenarios/:id/execute-stepped/start", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const { ScenarioExecutionService } = await import("./scenario-execution-service");
      
      const result = await ScenarioExecutionService.startSteppedExecution(id, req.user?.id);
      res.json(result);
    } catch (error) {
      console.error("Error starting stepped execution:", error);
      res.status(500).json({ 
        message: "Failed to start stepped execution",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // POST /api/scenarios/execute-stepped/:executionId/advance - Advance a stepped execution by one round
  app.post("/api/scenarios/execute-stepped/:executionId/advance", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const executionId = req.params.executionId;
      const { ScenarioExecutionService } = await import("./scenario-execution-service");
      
      const result = await ScenarioExecutionService.advanceSteppedExecution(executionId, req.user?.id);
      res.json(result);
    } catch (error) {
      if (error instanceof Error && error.message.includes('Not authorized')) {
        return res.status(403).json({ message: error.message });
      }
      if (error instanceof Error && error.message.includes('not found or expired')) {
        return res.status(404).json({ message: error.message });
      }
      console.error("Error advancing stepped execution:", error);
      res.status(500).json({ 
        message: "Failed to advance stepped execution",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // DELETE /api/scenarios/execute-stepped/:executionId - Cancel a stepped execution
  app.delete("/api/scenarios/execute-stepped/:executionId", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const executionId = req.params.executionId;
      const { ScenarioExecutionService } = await import("./scenario-execution-service");
      
      const cancelled = ScenarioExecutionService.cancelSteppedExecution(executionId, req.user?.id);
      if (cancelled) {
        res.json({ success: true, message: "Stepped execution cancelled" });
      } else {
        res.status(404).json({ message: "Stepped execution not found or already completed" });
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes('Not authorized')) {
        return res.status(403).json({ message: error.message });
      }
      console.error("Error cancelling stepped execution:", error);
      res.status(500).json({ message: "Failed to cancel stepped execution" });
    }
  });

  // GET /api/scenario-executions/list - Lightweight list endpoint (excludes results JSONB)
  app.get("/api/scenario-executions/list", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const filters: { scenarioId?: number; eventId?: number; executionType?: 'test' | 'event'; limit?: number; offset?: number } = {};
      
      if (req.query.scenarioId) {
        filters.scenarioId = parseInt(req.query.scenarioId as string);
      }
      if (req.query.eventId) {
        filters.eventId = parseInt(req.query.eventId as string);
      }
      if (req.query.executionType && ['test', 'event'].includes(req.query.executionType as string)) {
        filters.executionType = req.query.executionType as 'test' | 'event';
      }
      if (req.query.limit) {
        filters.limit = Math.min(parseInt(req.query.limit as string), 100); // Max 100
      }
      if (req.query.offset) {
        filters.offset = parseInt(req.query.offset as string);
      }
      
      const executions = await storage.getScenarioExecutionsList(filters);
      res.json(executions);
    } catch (error) {
      console.error("Error fetching scenario executions list:", error);
      res.status(500).json({ message: "Failed to fetch scenario executions list" });
    }
  });

  // GET /api/scenario-executions - Get all scenario executions with optional filters (DEPRECATED - use /list for performance)
  app.get("/api/scenario-executions", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const filters: { scenarioId?: number; eventId?: number; executionType?: 'test' | 'event'; limit?: number } = {};
      
      if (req.query.scenarioId) {
        filters.scenarioId = parseInt(req.query.scenarioId as string);
      }
      if (req.query.eventId) {
        filters.eventId = parseInt(req.query.eventId as string);
      }
      if (req.query.executionType && ['test', 'event'].includes(req.query.executionType as string)) {
        filters.executionType = req.query.executionType as 'test' | 'event';
      }
      if (req.query.limit) {
        filters.limit = parseInt(req.query.limit as string);
      }
      
      const executions = await storage.getScenarioExecutions(filters);
      res.json(executions);
    } catch (error) {
      console.error("Error fetching scenario executions:", error);
      res.status(500).json({ message: "Failed to fetch scenario executions" });
    }
  });

  // GET /api/scenario-executions/:id - Get a single scenario execution by ID
  app.get("/api/scenario-executions/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const execution = await storage.getScenarioExecution(id);
      if (!execution) {
        return res.status(404).json({ message: "Execution not found" });
      }
      res.json(execution);
    } catch (error) {
      console.error("Error fetching scenario execution:", error);
      res.status(500).json({ message: "Failed to fetch scenario execution" });
    }
  });

  // ========================
  // SEASONS ROUTES
  // ========================

  // GET /api/seasons - Get all seasons (admin)
  app.get("/api/seasons", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const seasons = await storage.getSeasons();
      res.json(seasons);
    } catch (error) {
      console.error("Error fetching seasons:", error);
      res.status(500).json({ message: "Failed to fetch seasons" });
    }
  });

  // GET /api/seasons/active - Get the current active season (public)
  app.get("/api/seasons/active", async (req: Request, res: Response) => {
    try {
      const season = await storage.getActiveSeason();
      res.json(season || null);
    } catch (error) {
      console.error("Error fetching active season:", error);
      res.status(500).json({ message: "Failed to fetch active season" });
    }
  });

  // GET /api/seasons/:id - Get a single season
  app.get("/api/seasons/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const season = await storage.getSeason(id);
      if (!season) {
        return res.status(404).json({ message: "Season not found" });
      }
      res.json(season);
    } catch (error) {
      console.error("Error fetching season:", error);
      res.status(500).json({ message: "Failed to fetch season" });
    }
  });

  // POST /api/seasons - Create a new season
  app.post("/api/seasons", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const season = await storage.createSeason(req.body);
      res.status(201).json(season);
    } catch (error) {
      console.error("Error creating season:", error);
      res.status(500).json({ message: "Failed to create season" });
    }
  });

  // PATCH /api/seasons/:id - Update a season
  app.patch("/api/seasons/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const season = await storage.updateSeason(id, req.body);
      if (!season) {
        return res.status(404).json({ message: "Season not found" });
      }
      res.json(season);
    } catch (error) {
      console.error("Error updating season:", error);
      res.status(500).json({ message: "Failed to update season" });
    }
  });

  // DELETE /api/seasons/:id - Delete a season
  app.delete("/api/seasons/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteSeason(id);
      if (!deleted) {
        return res.status(404).json({ message: "Season not found" });
      }
      res.json({ message: "Season deleted successfully" });
    } catch (error) {
      console.error("Error deleting season:", error);
      res.status(500).json({ message: "Failed to delete season" });
    }
  });

  // POST /api/seasons/:id/activate - Activate a season (resets scores)
  app.post("/api/seasons/:id/activate", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const season = await storage.activateSeason(id);
      if (!season) {
        return res.status(404).json({ message: "Season not found" });
      }
      res.json(season);
    } catch (error) {
      console.error("Error activating season:", error);
      res.status(500).json({ message: "Failed to activate season" });
    }
  });

  // POST /api/seasons/:id/deactivate - Deactivate a season
  app.post("/api/seasons/:id/deactivate", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const season = await storage.deactivateSeason(id);
      if (!season) {
        return res.status(404).json({ message: "Season not found" });
      }
      res.json(season);
    } catch (error) {
      console.error("Error deactivating season:", error);
      res.status(500).json({ message: "Failed to deactivate season" });
    }
  });

  // ========================
  // SEASON LEADERBOARD ROUTES
  // ========================

  // GET /api/seasons/:id/leaderboard/players - Get player leaderboard for a season
  app.get("/api/seasons/:id/leaderboard/players", async (req: Request, res: Response) => {
    try {
      const seasonId = parseInt(req.params.id);
      const scores = await storage.getSeasonPlayerScores(seasonId);
      
      // Enrich with player data
      const enrichedScores = await Promise.all(scores.map(async (score) => {
        const player = await storage.getAuthUser(score.playerId);
        return {
          ...score,
          username: player?.username || 'Unknown',
          factionId: player?.factionId
        };
      }));
      
      res.json(enrichedScores);
    } catch (error) {
      console.error("Error fetching player leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch player leaderboard" });
    }
  });

  // GET /api/seasons/:id/leaderboard/factions - Get faction leaderboard for a season
  app.get("/api/seasons/:id/leaderboard/factions", async (req: Request, res: Response) => {
    try {
      const seasonId = parseInt(req.params.id);
      const scores = await storage.getSeasonFactionScores(seasonId);
      
      // Enrich with faction data
      const enrichedScores = await Promise.all(scores.map(async (score) => {
        const faction = await storage.getFaction(score.factionId);
        return {
          ...score,
          name: faction?.name || 'Unknown',
          description: faction?.description || ''
        };
      }));
      
      res.json(enrichedScores);
    } catch (error) {
      console.error("Error fetching faction leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch faction leaderboard" });
    }
  });

  // GET /api/leaderboard/missions - Get missions leaderboard (players ranked by checks passed in successful recalls)
  app.get("/api/leaderboard/missions", async (req: Request, res: Response) => {
    try {
      // Get all completed missions grouped by user, sum their successCount
      const result = await db
        .select({
          userId: activeMissions.userId,
          totalChecksPassed: sql<number>`COALESCE(SUM(${activeMissions.successCount}), 0)`.as('total_checks_passed'),
        })
        .from(activeMissions)
        .where(eq(activeMissions.status, 'completed'))
        .groupBy(activeMissions.userId)
        .orderBy(sql`SUM(${activeMissions.successCount}) DESC`);
      
      // Enrich with player usernames
      const enrichedScores = await Promise.all(result.map(async (score) => {
        const player = await storage.getAuthUser(score.userId);
        return {
          playerId: score.userId,
          totalChecksPassed: Number(score.totalChecksPassed) || 0,
          username: player?.username || 'Unknown',
        };
      }));
      
      // Filter out players with 0 checks passed
      const filteredScores = enrichedScores.filter(s => s.totalChecksPassed > 0);
      
      res.json(filteredScores);
    } catch (error) {
      console.error("Error fetching missions leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch missions leaderboard" });
    }
  });

  // GET /api/leaderboard/tower - Get tower leaderboard (players ranked by highest level exited/won, tiebreaker: fewest moves)
  app.get("/api/leaderboard/tower", async (req: Request, res: Response) => {
    try {
      // Get best tower run per user (exit or victory), ranked by level desc then moves asc
      const result = await db
        .select({
          userId: towerRuns.userId,
          maxLevel: sql<number>`MAX(${towerRuns.currentLevel})`.as('max_level'),
        })
        .from(towerRuns)
        .where(inArray(towerRuns.status, ['exit', 'victory']))
        .groupBy(towerRuns.userId);
      
      // For each user, get the best run (highest level, fewest moves at that level)
      const enrichedScores = await Promise.all(result.map(async (score) => {
        const player = await storage.getAuthUser(score.userId);
        
        // Get the specific best run for this user at their max level
        const bestRun = await db
          .select()
          .from(towerRuns)
          .where(and(
            eq(towerRuns.userId, score.userId),
            eq(towerRuns.currentLevel, score.maxLevel),
            inArray(towerRuns.status, ['exit', 'victory'])
          ))
          .orderBy(towerRuns.moves)
          .limit(1);
        
        return {
          playerId: score.userId,
          maxLevel: Number(score.maxLevel) || 0,
          moves: bestRun[0]?.moves || 0,
          username: player?.username || 'Unknown',
        };
      }));
      
      // Sort by max level desc, then moves asc
      enrichedScores.sort((a, b) => {
        if (b.maxLevel !== a.maxLevel) return b.maxLevel - a.maxLevel;
        return a.moves - b.moves;
      });
      
      // Filter out players with level 0
      const filteredScores = enrichedScores.filter(s => s.maxLevel > 0);
      
      res.json(filteredScores);
    } catch (error) {
      console.error("Error fetching tower leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch tower leaderboard" });
    }
  });

  // GET /api/leaderboard/influence - Get influence leaderboard (top players by influence)
  app.get("/api/leaderboard/influence", async (_req: Request, res: Response) => {
    try {
      const result = await db
        .select({
          userId: authUsers.id,
          username: authUsers.username,
          influence: authUsers.influence,
        })
        .from(authUsers)
        .where(gt(authUsers.influence, 0))
        .orderBy(desc(authUsers.influence))
        .limit(100);
      
      const leaderboard = result.map(r => ({
        playerId: r.userId,
        username: r.username,
        influence: r.influence,
      }));
      
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching influence leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch influence leaderboard" });
    }
  });

  // GET /api/seasons/:id/leaderboard/characters - Get character leaderboard for a season
  // Optional query param: position (leader, tank, striker, slinger, support, optional)
  app.get("/api/seasons/:id/leaderboard/characters", async (req: Request, res: Response) => {
    try {
      const seasonId = parseInt(req.params.id);
      const positionFilter = req.query.position as string | undefined;
      const scores = await storage.getSeasonCharacterScores(seasonId);
      
      // If position filter is provided, get all character IDs assigned to that position across all users
      let filteredCharacterIds: Set<number> | null = null;
      if (positionFilter) {
        const rosterEntries = await storage.getTeamRosterByPosition(positionFilter);
        filteredCharacterIds = new Set(rosterEntries.map(r => r.characterId).filter((id): id is number => id !== null));
      }
      
      // Enrich with character data and apply position filter
      const enrichedScores = await Promise.all(scores.map(async (score) => {
        // Skip if position filter is active and character not in that position
        if (filteredCharacterIds && !filteredCharacterIds.has(score.characterId)) {
          return null;
        }
        
        const character = await storage.getCharacter(score.characterId);
        return {
          ...score,
          name: character?.name || 'Unknown',
          portrait: character?.portrait || '',
          class: character?.class || '',
          faction: character?.faction || ''
        };
      }));
      
      // Filter out nulls (characters that didn't match position filter)
      const filteredScores = enrichedScores.filter((s): s is NonNullable<typeof s> => s !== null);
      
      res.json(filteredScores);
    } catch (error) {
      console.error("Error fetching character leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch character leaderboard" });
    }
  });

  // ========================
  // PLAYER SEASON SCORE ROUTES
  // ========================

  // GET /api/seasons/:id/players/:playerId/score - Get a player's score details for a season
  app.get("/api/seasons/:id/players/:playerId/score", async (req: Request, res: Response) => {
    try {
      const seasonId = parseInt(req.params.id);
      const playerId = parseInt(req.params.playerId);
      
      // Get the player's total score
      const playerScore = await storage.getSeasonPlayerScore(seasonId, playerId);
      
      // Get all score events for this player
      const scoreEvents = await storage.getPlayerSeasonScoreEvents(seasonId, playerId);
      
      // Group score events by character and scenario
      const characterBreakdown: Record<number, { 
        characterId: number; 
        name: string; 
        totalPoints: number;
        scenarioBreakdown: Array<{ scenarioExecutionId: number; points: number; createdAt: Date }>;
      }> = {};
      
      for (const event of scoreEvents) {
        if (!characterBreakdown[event.characterId]) {
          const character = await storage.getCharacter(event.characterId);
          characterBreakdown[event.characterId] = {
            characterId: event.characterId,
            name: character?.name || 'Unknown',
            totalPoints: 0,
            scenarioBreakdown: []
          };
        }
        characterBreakdown[event.characterId].totalPoints += event.points;
        characterBreakdown[event.characterId].scenarioBreakdown.push({
          scenarioExecutionId: event.scenarioExecutionId,
          points: event.points,
          createdAt: event.createdAt
        });
      }
      
      res.json({
        totalPoints: playerScore?.totalPoints || 0,
        characterBreakdown: Object.values(characterBreakdown)
      });
    } catch (error) {
      console.error("Error fetching player season score:", error);
      res.status(500).json({ message: "Failed to fetch player season score" });
    }
  });

  // GET /api/seasons/:id/score-events - Get all score events for a season (admin)
  app.get("/api/seasons/:id/score-events", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const seasonId = parseInt(req.params.id);
      const events = await storage.getSeasonScoreEvents(seasonId);
      res.json(events);
    } catch (error) {
      console.error("Error fetching score events:", error);
      res.status(500).json({ message: "Failed to fetch score events" });
    }
  });

  // =============================================================================
  // TAVERN GAMES CONFIGURATION ROUTES
  // =============================================================================

  // GET /api/embers/config - Get Embers game configuration
  app.get("/api/embers/config", async (req: Request, res: Response) => {
    try {
      const config = await storage.getEmbersConfig();
      res.json(config || { tableImageId: null, cards: [] });
    } catch (error) {
      console.error("Error fetching Embers config:", error);
      res.status(500).json({ message: "Failed to fetch Embers configuration" });
    }
  });

  // PUT /api/embers/config - Update Embers game configuration (admin only)
  app.put("/api/embers/config", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { tableImageId, cards } = req.body;
      
      // Validate the input
      if (tableImageId !== null && tableImageId !== undefined && typeof tableImageId !== 'number') {
        return res.status(400).json({ message: "Invalid tableImageId - must be a number or null" });
      }
      if (cards !== undefined && !Array.isArray(cards)) {
        return res.status(400).json({ message: "Invalid cards - must be an array" });
      }
      if (cards) {
        for (const card of cards) {
          if (typeof card.name !== 'string' || typeof card.value !== 'number' || typeof card.suit !== 'string') {
            return res.status(400).json({ message: "Invalid card configuration" });
          }
        }
      }
      
      const config = await storage.updateEmbersConfig({ tableImageId, cards });
      res.json(config);
    } catch (error) {
      console.error("Error updating Embers config:", error);
      res.status(500).json({ message: "Failed to update Embers configuration" });
    }
  });

  // GET /api/chase/config - Get Chase game configuration
  app.get("/api/chase/config", async (req: Request, res: Response) => {
    try {
      const config = await storage.getChaseConfig();
      res.json(config || { tableImageId: null, runes: [] });
    } catch (error) {
      console.error("Error fetching Chase config:", error);
      res.status(500).json({ message: "Failed to fetch Chase configuration" });
    }
  });

  // PUT /api/chase/config - Update Chase game configuration (admin only)
  app.put("/api/chase/config", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { tableImageId, runes } = req.body;
      
      // Validate the input
      if (tableImageId !== null && tableImageId !== undefined && typeof tableImageId !== 'number') {
        return res.status(400).json({ message: "Invalid tableImageId - must be a number or null" });
      }
      if (runes !== undefined && !Array.isArray(runes)) {
        return res.status(400).json({ message: "Invalid runes - must be an array" });
      }
      const validCategories = ['pursuit', 'evasion', 'elemental', 'agent'];
      if (runes) {
        for (const rune of runes) {
          if (typeof rune.name !== 'string' || typeof rune.symbol !== 'string' || !validCategories.includes(rune.category)) {
            return res.status(400).json({ message: "Invalid rune configuration" });
          }
        }
      }
      
      const config = await storage.updateChaseConfig({ tableImageId, runes });
      res.json(config);
    } catch (error) {
      console.error("Error updating Chase config:", error);
      res.status(500).json({ message: "Failed to update Chase configuration" });
    }
  });

  // =============================================================================
  // ACHIEVEMENTS SYSTEM
  // =============================================================================

  // Achievement Categories - Admin CRUD
  app.get("/api/achievement-categories", async (req, res) => {
    try {
      const categories = await storage.getAchievementCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching achievement categories:", error);
      res.status(500).json({ message: "Failed to fetch achievement categories" });
    }
  });

  app.get("/api/achievement-categories/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid category ID" });
      }
      const category = await storage.getAchievementCategory(id);
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.json(category);
    } catch (error) {
      console.error("Error fetching achievement category:", error);
      res.status(500).json({ message: "Failed to fetch achievement category" });
    }
  });

  app.post("/api/achievement-categories", requireRole("admin"), async (req, res) => {
    try {
      const { success, data, error } = insertAchievementCategorySchema.safeParse(req.body);
      if (!success) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      const category = await storage.createAchievementCategory(data);
      res.status(201).json(category);
    } catch (error) {
      console.error("Error creating achievement category:", error);
      res.status(500).json({ message: "Failed to create achievement category" });
    }
  });

  app.patch("/api/achievement-categories/:id", requireRole("admin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid category ID" });
      }
      const { success, data, error } = updateAchievementCategorySchema.safeParse(req.body);
      if (!success) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      const category = await storage.updateAchievementCategory(id, data);
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.json(category);
    } catch (error) {
      console.error("Error updating achievement category:", error);
      res.status(500).json({ message: "Failed to update achievement category" });
    }
  });

  app.delete("/api/achievement-categories/:id", requireRole("admin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid category ID" });
      }
      const deleted = await storage.deleteAchievementCategory(id);
      if (!deleted) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting achievement category:", error);
      res.status(500).json({ message: "Failed to delete achievement category" });
    }
  });

  // Achievements - Admin CRUD
  app.get("/api/achievements", async (req, res) => {
    try {
      const achievements = await storage.getAchievements();
      res.json(achievements);
    } catch (error) {
      console.error("Error fetching achievements:", error);
      res.status(500).json({ message: "Failed to fetch achievements" });
    }
  });

  // Achievement Analytics - Admin endpoint (must be before :id route)
  app.get("/api/achievements/analytics", requireRole("admin"), async (req, res) => {
    try {
      const analytics = await storage.getAchievementAnalytics();
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching achievement analytics:", error);
      res.status(500).json({ message: "Failed to fetch achievement analytics" });
    }
  });

  app.get("/api/achievements/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid achievement ID" });
      }
      const achievement = await storage.getAchievement(id);
      if (!achievement) {
        return res.status(404).json({ message: "Achievement not found" });
      }
      res.json(achievement);
    } catch (error) {
      console.error("Error fetching achievement:", error);
      res.status(500).json({ message: "Failed to fetch achievement" });
    }
  });

  app.post("/api/achievements", requireRole("admin"), async (req, res) => {
    try {
      const { success, data, error } = insertAchievementSchema.safeParse(req.body);
      if (!success) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      const achievement = await storage.createAchievement(data);
      res.status(201).json(achievement);
    } catch (error) {
      console.error("Error creating achievement:", error);
      res.status(500).json({ message: "Failed to create achievement" });
    }
  });

  app.patch("/api/achievements/:id", requireRole("admin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid achievement ID" });
      }
      const { success, data, error } = updateAchievementSchema.safeParse(req.body);
      if (!success) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      const achievement = await storage.updateAchievement(id, data);
      if (!achievement) {
        return res.status(404).json({ message: "Achievement not found" });
      }
      res.json(achievement);
    } catch (error) {
      console.error("Error updating achievement:", error);
      res.status(500).json({ message: "Failed to update achievement" });
    }
  });

  app.delete("/api/achievements/:id", requireRole("admin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid achievement ID" });
      }
      const deleted = await storage.deleteAchievement(id);
      if (!deleted) {
        return res.status(404).json({ message: "Achievement not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting achievement:", error);
      res.status(500).json({ message: "Failed to delete achievement" });
    }
  });

  // Achievement Levels routes
  app.get("/api/achievements/:achievementId/levels", async (req, res) => {
    try {
      const achievementId = parseInt(req.params.achievementId);
      if (isNaN(achievementId)) {
        return res.status(400).json({ message: "Invalid achievement ID" });
      }
      const levels = await storage.getAchievementLevels(achievementId);
      res.json(levels);
    } catch (error) {
      console.error("Error fetching achievement levels:", error);
      res.status(500).json({ message: "Failed to fetch achievement levels" });
    }
  });

  app.get("/api/achievement-levels", async (req, res) => {
    try {
      const levels = await storage.getAllAchievementLevels();
      res.json(levels);
    } catch (error) {
      console.error("Error fetching all achievement levels:", error);
      res.status(500).json({ message: "Failed to fetch achievement levels" });
    }
  });

  app.get("/api/achievement-levels/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid level ID" });
      }
      const level = await storage.getAchievementLevel(id);
      if (!level) {
        return res.status(404).json({ message: "Achievement level not found" });
      }
      res.json(level);
    } catch (error) {
      console.error("Error fetching achievement level:", error);
      res.status(500).json({ message: "Failed to fetch achievement level" });
    }
  });

  app.post("/api/achievements/:achievementId/levels", requireRole("admin"), async (req, res) => {
    try {
      const achievementId = parseInt(req.params.achievementId);
      if (isNaN(achievementId)) {
        return res.status(400).json({ message: "Invalid achievement ID" });
      }
      
      // Validate achievement exists
      const achievement = await storage.getAchievement(achievementId);
      if (!achievement) {
        return res.status(404).json({ message: "Achievement not found" });
      }
      
      const { success, data, error } = insertAchievementLevelSchema.safeParse({
        ...req.body,
        achievementId
      });
      if (!success) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      
      // Check for duplicate levelNumber within the same achievement
      const existingLevels = await storage.getAchievementLevels(achievementId);
      if (existingLevels.some(l => l.levelNumber === data.levelNumber)) {
        return res.status(409).json({ message: `Level ${data.levelNumber} already exists for this achievement` });
      }
      
      const level = await storage.createAchievementLevel(data);
      res.status(201).json(level);
    } catch (error) {
      console.error("Error creating achievement level:", error);
      res.status(500).json({ message: "Failed to create achievement level" });
    }
  });

  app.patch("/api/achievement-levels/:id", requireRole("admin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid level ID" });
      }
      
      // Get existing level to ensure it exists
      const existingLevel = await storage.getAchievementLevel(id);
      if (!existingLevel) {
        return res.status(404).json({ message: "Achievement level not found" });
      }
      
      // Strip out fields that shouldn't be changed (achievementId, levelNumber)
      // to prevent moving levels between achievements or renumbering
      const { achievementId, levelNumber, ...allowedFields } = req.body;
      
      const { success, data, error } = updateAchievementLevelSchema.safeParse(allowedFields);
      if (!success) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      
      const level = await storage.updateAchievementLevel(id, data);
      res.json(level);
    } catch (error) {
      console.error("Error updating achievement level:", error);
      res.status(500).json({ message: "Failed to update achievement level" });
    }
  });

  app.delete("/api/achievement-levels/:id", requireRole("admin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid level ID" });
      }
      const deleted = await storage.deleteAchievementLevel(id);
      if (!deleted) {
        return res.status(404).json({ message: "Achievement level not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting achievement level:", error);
      res.status(500).json({ message: "Failed to delete achievement level" });
    }
  });

  // User Achievements - Player routes
  app.get("/api/user/achievements", requireAuth, async (req, res) => {
    try {
      const user = req.user as AuthUser;
      const { getAchievementProgress } = await import("./achievement-service");
      
      const [userAchievements, allAchievements, allLevels, categories, achievementProgressArray] = await Promise.all([
        storage.getUserAchievements(user.id),
        storage.getAchievements(),
        storage.getAllAchievementLevels(),
        storage.getAchievementCategories(),
        getAchievementProgress(user.id),
      ]);
      
      // Get earned level IDs for this user
      const earnedLevelIds = new Set(userAchievements.map(ua => ua.achievementLevelId).filter(Boolean));
      
      // Build progress data: for each achievement, find the next unearned level's progress
      const achievementProgress: Record<number, { 
        currentValue: number; 
        targetValue: number; 
        levelNumber: number;
        statType: string | null;
        earnedLevels: number;
        totalLevels: number;
      }> = {};
      
      // Build a map of achievement ID -> progress data from the service
      // This gives us the player's current stat values for each stat type
      const progressByAchievementAndLevel = new Map<string, typeof achievementProgressArray[0]>();
      for (const progress of achievementProgressArray) {
        const key = `${progress.achievement.id}-${progress.level.id}`;
        progressByAchievementAndLevel.set(key, progress);
      }
      
      // For each achievement, find the next unearned level and compute progress
      for (const achievement of allAchievements) {
        if (!achievement.isActive) continue;
        
        // Get all active levels for this achievement, sorted by level number
        const levelsForAchievement = allLevels
          .filter(l => l.achievementId === achievement.id && l.isActive)
          .sort((a, b) => a.levelNumber - b.levelNumber);
        
        if (levelsForAchievement.length === 0) continue;
        
        // Get the player's current stat value from an UNEARNED level's progress data
        // (earned levels have currentValue overwritten to equal targetValue)
        let currentStatValue = 0;
        for (const level of levelsForAchievement) {
          const key = `${achievement.id}-${level.id}`;
          const progressData = progressByAchievementAndLevel.get(key);
          if (progressData && !progressData.awarded) {
            // This level is not earned, so currentValue is the actual player stat
            currentStatValue = progressData.currentValue;
            break;
          }
        }
        
        // Count levels where player's current value meets or exceeds the target
        // This shows "passed" levels based on current stats, not just formally awarded ones
        // (handles cases where thresholds were changed after achievements were awarded)
        const passedLevelsCount = levelsForAchievement.filter(l => 
          currentStatValue >= (l.targetValue || 0)
        ).length;
        
        // Find the first level where currentValue < targetValue (the next level to work toward)
        // This ensures we show progress toward levels the player hasn't exceeded yet,
        // even if intermediate levels weren't formally awarded
        const nextLevel = levelsForAchievement.find(l => currentStatValue < (l.targetValue || 0));
        
        if (nextLevel) {
          achievementProgress[achievement.id] = {
            currentValue: currentStatValue,
            targetValue: nextLevel.targetValue || 0,
            levelNumber: nextLevel.levelNumber,
            statType: nextLevel.statType,
            earnedLevels: passedLevelsCount,
            totalLevels: levelsForAchievement.length,
          };
        } else {
          // All levels passed - show completed state
          const lastLevel = levelsForAchievement[levelsForAchievement.length - 1];
          achievementProgress[achievement.id] = {
            currentValue: currentStatValue,
            targetValue: lastLevel.targetValue || 0,
            levelNumber: lastLevel.levelNumber,
            statType: lastLevel.statType,
            earnedLevels: levelsForAchievement.length, // All levels passed
            totalLevels: levelsForAchievement.length,
          };
        }
      }
      
      // Filter to only active achievements for progress calculation
      const activeAchievements = allAchievements.filter(a => a.isActive);
      
      // Count total levels earned vs total levels available
      const activeLevels = allLevels.filter(l => {
        const achievement = allAchievements.find(a => a.id === l.achievementId);
        return achievement?.isActive && l.isActive;
      });
      const earnedActiveCount = activeLevels.filter(l => earnedLevelIds.has(l.id)).length;
      
      res.json({
        userAchievements,
        achievements: allAchievements,
        achievementLevels: allLevels,
        categories,
        // Per-achievement progress for showing current/target values (keyed by achievement ID)
        achievementProgress,
        // Include computed progress stats for consistency across surfaces
        stats: {
          earnedCount: earnedActiveCount,
          totalActiveCount: activeLevels.length,
          progressPercent: activeLevels.length > 0 
            ? Math.round((earnedActiveCount / activeLevels.length) * 100) 
            : 0
        }
      });
    } catch (error) {
      console.error("Error fetching user achievements:", error);
      res.status(500).json({ message: "Failed to fetch user achievements" });
    }
  });

  // Award achievement to user (admin only for now - trigger-based awarding can be added later)
  app.post("/api/user/:userId/achievements/:achievementId", requireRole("admin"), async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const achievementId = parseInt(req.params.achievementId);
      
      if (isNaN(userId) || isNaN(achievementId)) {
        return res.status(400).json({ message: "Invalid user or achievement ID" });
      }
      
      const userAchievement = await storage.awardAchievement(userId, achievementId);
      if (!userAchievement) {
        return res.status(404).json({ message: "Achievement not found" });
      }
      res.json(userAchievement);
    } catch (error) {
      console.error("Error awarding achievement:", error);
      res.status(500).json({ message: "Failed to award achievement" });
    }
  });

  // Player Stats routes
  app.get("/api/user/stats", requireAuth, async (req, res) => {
    try {
      const user = req.user as AuthUser;
      const stats = await storage.getOrCreatePlayerStats(user.id);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching player stats:", error);
      res.status(500).json({ message: "Failed to fetch player stats" });
    }
  });

  // Admin endpoint to get any user's stats and analytics
  app.get("/api/admin/users/:userId/analytics", requireRole("admin"), async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (isNaN(userId)) {
        return res.status(400).json({ message: "Invalid user ID" });
      }
      
      // Get user info
      const user = await storage.getAuthUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Get or create player stats
      const stats = await storage.getOrCreatePlayerStats(userId);
      
      // Get user achievements count
      const userAchievements = await storage.getUserAchievements(userId);
      const allAchievements = await storage.getAchievements();
      const activeAchievements = allAchievements.filter(a => a.isActive);
      const earnedCount = userAchievements.filter(ua => 
        activeAchievements.some(a => a.id === ua.achievementId)
      ).length;
      
      // Get character count by filtering all characters by createdBy
      const allCharacters = await storage.getCharacters();
      const userCharacters = allCharacters.filter(c => c.createdBy === userId);
      
      res.json({
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          role: user.role,
          gold: user.gold,
          level: user.level,
        },
        stats,
        achievements: {
          earned: earnedCount,
          total: activeAchievements.length,
        },
        characterCount: userCharacters.length,
      });
    } catch (error) {
      console.error("Error fetching user analytics:", error);
      res.status(500).json({ message: "Failed to fetch user analytics" });
    }
  });

  // Register AI RPG routes
  const { registerAiRpgRoutes } = await import("./ai-rpg-routes");
  registerAiRpgRoutes(app);

  // Register Embers routes
  const { registerEmbersRoutes } = await import("./embers-routes");
  registerEmbersRoutes(app);

  // Register Chase routes
  const { registerChaseRoutes } = await import("./chase-routes");
  registerChaseRoutes(app);

  // Register Tavern Analytics routes
  const { registerTavernAnalyticsRoutes } = await import("./tavern-analytics-routes");
  registerTavernAnalyticsRoutes(app);

  // Register LoreEngine routes
  const { registerLoreEngineRoutes } = await import("./lore-engine-routes");
  registerLoreEngineRoutes(app);

  // Register Pool (Fishing Game) routes
  const { registerPoolRoutes } = await import("./pool-routes");
  registerPoolRoutes(app);

  // Register Tower routes
  const { registerTowerRoutes } = await import("./tower-routes");
  registerTowerRoutes(app);

  // Register Stronghold V2 routes
  const { registerStrongholdV2Routes } = await import("./stronghold-routes");
  registerStrongholdV2Routes(app);

  // Register Influence System routes
  const { registerInfluenceRoutes } = await import("./influence-routes");
  registerInfluenceRoutes(app);

  // Initialize default images (Tavern Header)
  try {
    const existingImages = await storage.getImages();
    const tavernHeaderExists = existingImages.some(img => img.name === "Tavern Games Header");

    if (!tavernHeaderExists) {
      const fs = await import('fs/promises');
      const path = await import('path');

      try {
        const imagePath = path.join(process.cwd(), 'attached_assets', 'image_1760718915527.png');
        const imageBuffer = await fs.readFile(imagePath);
        const base64Image = `data:image/png;base64,${imageBuffer.toString('base64')}`;

        await storage.createImage({
          name: "Tavern Games Header",
          description: "Header image for the Tavern Games page featuring a fantasy tavern scene",
          imageData: base64Image,
          category: "Header"
        });

        console.log('Initialized Tavern Games Header image in database');
      } catch (fileError) {
        console.error('Failed to load tavern header image file:', fileError);
      }
    }
  } catch (error) {
    console.error('Error initializing default images:', error);
  }

  const httpServer = createServer(app);
  
  // ============================================
  // WEBSOCKET SERVER FOR LIVE CHAT
  // ============================================
  
  const wss = new WebSocketServer({ server: httpServer, path: '/ws/chat' });
  const chatClients = new Map<WebSocket, { id: number; username: string }>();

  // Broadcast message to all connected WebSocket clients
  function broadcastChatMessage(message: any) {
    const broadcastData = JSON.stringify({
      type: 'message',
      data: message
    });
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(broadcastData);
      }
    });
  }

  // ============================================
  // CHAT API ROUTES
  // ============================================
  
  // Get recent chat messages
  app.get("/api/chat/messages", requireAuth, async (req: Request, res: Response) => {
    try {
      const limit = parseInt(req.query.limit as string) || 100;
      const messages = await storage.getChatMessages(limit);
      // Return in chronological order (oldest first)
      res.json(messages.reverse());
    } catch (error) {
      console.error("Error fetching chat messages:", error);
      res.status(500).json({ message: "Failed to fetch chat messages" });
    }
  });

  // Post a new chat message (fallback for non-WebSocket)
  app.post("/api/chat/messages", requireAuth, async (req: Request, res: Response) => {
    try {
      const { message, replyToId, replyToUsername, replyToMessage } = req.body;
      if (!message || typeof message !== 'string' || message.trim().length === 0) {
        return res.status(400).json({ message: "Message is required" });
      }
      if (message.length > 500) {
        return res.status(400).json({ message: "Message too long (max 500 characters)" });
      }
      
      const user = req.user!;
      const newMessage = await storage.createChatMessage({
        userId: user.id,
        username: user.username,
        message: message.trim(),
        replyToId: replyToId || null,
        replyToUsername: replyToUsername || null,
        replyToMessage: replyToMessage ? replyToMessage.substring(0, 200) : null
      });
      
      // Broadcast to all WebSocket clients
      broadcastChatMessage(newMessage);
      
      res.json(newMessage);
    } catch (error) {
      console.error("Error creating chat message:", error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  // Get online users count
  app.get("/api/chat/online", async (req: Request, res: Response) => {
    res.json({ count: chatClients.size });
  });

  wss.on('connection', (ws: WebSocket) => {
    console.log('New chat WebSocket connection');
    
    ws.on('message', async (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());
        
        if (message.type === 'auth') {
          // Authenticate the user
          const userId = message.userId;
          const username = message.username;
          if (userId && username) {
            chatClients.set(ws, { id: userId, username });
            // Send online count to all clients
            broadcastOnlineCount();
          }
        } else if (message.type === 'message') {
          const clientInfo = chatClients.get(ws);
          if (!clientInfo) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
            return;
          }
          
          const text = message.text?.trim();
          if (!text || text.length === 0) return;
          if (text.length > 500) {
            ws.send(JSON.stringify({ type: 'error', message: 'Message too long' }));
            return;
          }
          
          // Save to database with optional reply info
          const newMessage = await storage.createChatMessage({
            userId: clientInfo.id,
            username: clientInfo.username,
            message: text,
            replyToId: message.replyToId || null,
            replyToUsername: message.replyToUsername || null,
            replyToMessage: message.replyToMessage ? message.replyToMessage.substring(0, 200) : null
          });
          
          // Broadcast to all connected clients
          broadcastChatMessage(newMessage);
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });
    
    ws.on('close', () => {
      chatClients.delete(ws);
      broadcastOnlineCount();
    });
    
    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      chatClients.delete(ws);
    });
  });

  function broadcastOnlineCount() {
    const countMessage = JSON.stringify({ type: 'online', count: chatClients.size });
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(countMessage);
      }
    });
  }

  // Share Config routes
  app.get("/api/share-configs", async (req: Request, res: Response) => {
    try {
      const configs = await storage.getShareConfigs();
      res.json(configs);
    } catch (error) {
      console.error("Error fetching share configs:", error);
      res.status(500).json({ message: "Failed to fetch share configs" });
    }
  });

  app.get("/api/share-configs/:feature", async (req: Request, res: Response) => {
    try {
      const { feature } = req.params;
      const config = await storage.getShareConfigByFeature(feature);
      if (!config) {
        return res.status(404).json({ message: "Share config not found" });
      }
      res.json(config);
    } catch (error) {
      console.error("Error fetching share config:", error);
      res.status(500).json({ message: "Failed to fetch share config" });
    }
  });

  app.put("/api/share-configs/:feature", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { feature } = req.params;
      const data = { ...req.body, feature };
      const validated = insertShareConfigSchema.parse(data);
      const config = await storage.upsertShareConfig(validated);
      res.json(config);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: fromZodError(error).message });
      }
      console.error("Error updating share config:", error);
      res.status(500).json({ message: "Failed to update share config" });
    }
  });

  // ========== PLAYER GEAR HISTORY / LEADERBOARD ROUTES ==========

  // GET /api/gear-leaderboard - Get player gear collection leaderboard
  app.get("/api/gear-leaderboard", async (_req: Request, res: Response) => {
    try {
      const leaderboard = await storage.getPlayerGearLeaderboard();
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching gear leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch gear leaderboard" });
    }
  });

  // GET /api/gear-history/:userId - Get gear history for a specific user
  app.get("/api/gear-history/:userId", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.userId);
      if (isNaN(userId)) {
        return res.status(400).json({ message: "Invalid user ID" });
      }
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
      const history = await storage.getPlayerGearHistory(userId, limit);
      res.json(history);
    } catch (error) {
      console.error("Error fetching gear history:", error);
      res.status(500).json({ message: "Failed to fetch gear history" });
    }
  });

  // POST /api/gear-history - Log a gear acquisition (internal use / admin)
  app.post("/api/gear-history", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const entry = await storage.createPlayerGearHistory(req.body);
      res.status(201).json(entry);
    } catch (error) {
      console.error("Error creating gear history entry:", error);
      res.status(500).json({ message: "Failed to log gear acquisition" });
    }
  });

  // Site Settings API
  app.get("/api/site-settings/:key", async (req: Request, res: Response) => {
    try {
      const { key } = req.params;
      const setting = await storage.getSiteSetting(key);
      if (!setting) {
        res.json({ key, value: null });
      } else {
        res.json(setting);
      }
    } catch (error) {
      console.error("Error fetching site setting:", error);
      res.status(500).json({ message: "Failed to fetch site setting" });
    }
  });

  app.put("/api/site-settings/:key", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const { key } = req.params;
      
      // Validate using Zod schema
      const parsed = insertSiteSettingSchema.safeParse({ key, value: req.body.value });
      if (!parsed.success) {
        return res.status(400).json({ message: `Validation error: ${fromZodError(parsed.error).message}` });
      }
      
      const result = await storage.upsertSiteSetting(key, parsed.data.value ?? null);
      res.json(result);
    } catch (error) {
      console.error("Error updating site setting:", error);
      res.status(500).json({ message: "Failed to update site setting" });
    }
  });

  // =============================================================================
  // DUELS API
  // =============================================================================

  // Get duel configuration (admin)
  app.get("/api/duels/config", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const config = await storage.getDuelConfig();
      if (!config) {
        // Return default config if none exists
        const defaultConfig = await storage.updateDuelConfig({
          winnerInfluence: 10,
          loserInfluence: 1,
          isEnabled: true,
        });
        return res.json(defaultConfig);
      }
      res.json(config);
    } catch (error) {
      console.error("Error fetching duel config:", error);
      res.status(500).json({ message: "Failed to fetch duel configuration" });
    }
  });

  // Update duel configuration (admin)
  app.put("/api/duels/config", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const { winnerInfluence, loserInfluence, winnerLootTableId, loserLootTableId, isEnabled } = req.body;
      const config = await storage.updateDuelConfig({
        winnerInfluence,
        loserInfluence,
        winnerLootTableId,
        loserLootTableId,
        isEnabled,
      });
      res.json(config);
    } catch (error) {
      console.error("Error updating duel config:", error);
      res.status(500).json({ message: "Failed to update duel configuration" });
    }
  });

  // ============ SHOPPE SETTINGS ============
  app.get("/api/shoppe/settings", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      let settings = await storage.getShoppeSettings();
      if (!settings) {
        settings = await storage.updateShoppeSettings({});
      }
      res.json(settings);
    } catch (error) {
      console.error("Error fetching shoppe settings:", error);
      res.status(500).json({ message: "Failed to fetch shoppe settings" });
    }
  });

  app.put("/api/shoppe/settings", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const parsed = updateShoppeSettingsSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid shoppe settings", errors: parsed.error.errors });
      }
      const settings = await storage.updateShoppeSettings(parsed.data);
      res.json(settings);
    } catch (error) {
      console.error("Error updating shoppe settings:", error);
      res.status(500).json({ message: "Failed to update shoppe settings" });
    }
  });

  // ============ SHOPPE PRODUCTS (Dynamic) ============

  // Admin: Get all products (including inactive)
  app.get("/api/shoppe/products", requireRole('admin'), async (_req: Request, res: Response) => {
    try {
      const products = await storage.getShoppeProducts();
      res.json(products);
    } catch (error) {
      console.error("Error fetching shoppe products:", error);
      res.status(500).json({ message: "Failed to fetch shoppe products" });
    }
  });

  // Admin: Create a product
  app.post("/api/shoppe/products", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const parsed = insertShoppeProductSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid product data", errors: parsed.error.errors });
      }
      const product = await storage.createShoppeProduct(parsed.data);
      res.json(product);
    } catch (error) {
      console.error("Error creating shoppe product:", error);
      res.status(500).json({ message: "Failed to create shoppe product" });
    }
  });

  // Admin: Update a product
  app.put("/api/shoppe/products/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const parsed = updateShoppeProductSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid product data", errors: parsed.error.errors });
      }
      const product = await storage.updateShoppeProduct(id, parsed.data);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error("Error updating shoppe product:", error);
      res.status(500).json({ message: "Failed to update shoppe product" });
    }
  });

  // Admin: Delete a product
  app.delete("/api/shoppe/products/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteShoppeProduct(id);
      if (!deleted) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting shoppe product:", error);
      res.status(500).json({ message: "Failed to delete shoppe product" });
    }
  });

  // Player: Get active shoppe products + settings (background image etc.)
  app.get("/api/shoppe", requireAuth, async (_req: Request, res: Response) => {
    try {
      let settings = await storage.getShoppeSettings();
      if (!settings) {
        settings = await storage.updateShoppeSettings({});
      }
      const products = await storage.getActiveShoppeProducts();
      res.json({ settings, products });
    } catch (error) {
      console.error("Error fetching shoppe:", error);
      res.status(500).json({ message: "Failed to fetch shoppe" });
    }
  });

  // Purchase from the shoppe (now uses dynamic product IDs)
  app.post("/api/shoppe/purchase", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      const { productId } = req.body;
      
      if (!productId) {
        return res.status(400).json({ message: "Product ID is required" });
      }
      
      const product = await storage.getShoppeProduct(productId);
      if (!product || !product.isActive) {
        return res.status(404).json({ message: "Product not available" });
      }
      
      const { type, rewardId, lootTableId, price, currency } = product;
      
      if (type === 'loot_table' && !lootTableId) {
        return res.status(400).json({ message: "Product not configured" });
      }
      if (type === 'reward' && !rewardId) {
        return res.status(400).json({ message: "Product not configured" });
      }
      
      const authUser = await storage.getAuthUser(user.id);
      if (!authUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      if (currency === 'gold') {
        if ((authUser.gold || 0) < price) {
          return res.status(400).json({ message: "Not enough gold" });
        }
        await storage.updateUserGold(user.id, -price);
      } else if (currency === 'element') {
        if ((authUser.element || 0) < price) {
          return res.status(400).json({ message: "Not enough element" });
        }
        await storage.updateUserElement(user.id, -price);
      }
      
      let rewardMessage = "Purchase successful!";
      
      if (type === 'loot_table' && lootTableId) {
        const lootTableData = await storage.getLootTableWithRewards(lootTableId);
        if (lootTableData && lootTableData.rewards && lootTableData.rewards.length > 0) {
          const totalWeight = lootTableData.rewards.reduce((sum: number, entry: any) => sum + (parseFloat(entry.dropChance) || 1), 0);
          let random = Math.random() * totalWeight;

          for (const entry of lootTableData.rewards) {
            random -= parseFloat(entry.dropChance as any) || 1;
            if (random <= 0) {
              const reward = entry.reward;
              if (reward) {
                const { RewardDistributionService } = await import("./reward-distribution-service");
                const service = new RewardDistributionService(storage);
                console.log(`[ShoppePurchase] Distributing reward ${reward.id} (${reward.type}) to user ${user.id}`);
                const result = await service.distributeReward(user.id, reward, entry.quantity || 1);
                console.log(`[ShoppePurchase] Distribution result:`, JSON.stringify(result));
                if (result.success) {
                  rewardMessage = `You received: ${result.rewardDescription}`;
                } else {
                  console.error(`[ShoppePurchase] Distribution failed:`, result.message);
                  rewardMessage = result.rewardDescription || "You received your loot!";
                }
              }
              break;
            }
          }
        }
      } else if (type === 'reward' && rewardId) {
        const specificReward = await storage.getReward(rewardId);
        if (specificReward) {
          const { RewardDistributionService } = await import("./reward-distribution-service");
          const service = new RewardDistributionService(storage);
          const result = await service.distributeReward(user.id, specificReward);
          rewardMessage = result ? `You received: ${result.rewardDescription}` : "You received your reward!";
        }
      }
      
      res.json({ success: true, message: rewardMessage });
    } catch (error) {
      console.error("Error processing shoppe purchase:", error);
      res.status(500).json({ message: "Failed to process purchase" });
    }
  });

  // ============ Notifications System ============

  // Admin: Get lightweight user list (id + username) for player picker
  app.get("/api/admin/users-list", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const users = await db.select({ id: authUsers.id, username: authUsers.username }).from(authUsers).orderBy(authUsers.username);
      res.json(users);
    } catch (error) {
      console.error("Error fetching users list:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Admin: Get all notifications (for CMS log)
  app.get("/api/admin/notifications", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const notifications = await storage.getAllNotifications();
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  // Admin: Get single notification
  app.get("/api/admin/notifications/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const notification = await storage.getNotification(id);
      if (!notification) {
        return res.status(404).json({ message: "Notification not found" });
      }
      res.json(notification);
    } catch (error) {
      console.error("Error fetching notification:", error);
      res.status(500).json({ message: "Failed to fetch notification" });
    }
  });

  // Admin: Create notification
  app.post("/api/admin/notifications", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const { type, headline, message, active, criteria, targetUserIds } = req.body;
      
      if (!headline) {
        return res.status(400).json({ message: "Headline is required" });
      }
      
      const notification = await storage.createNotification({
        type: type || 'system',
        headline,
        message: message || null,
        active: active !== undefined ? active : true,
        criteria: criteria || null,
      });
      
      if (notification.active) {
        if (notification.type === 'system') {
          const count = await storage.distributeNotification(notification.id);
          console.log(`[Notifications] Distributed to ${count} users`);
        } else if (notification.type === 'player' && criteria === 'manual' && Array.isArray(targetUserIds) && targetUserIds.length > 0) {
          const count = await storage.distributeNotificationToUsers(notification.id, targetUserIds);
          console.log(`[Notifications] Manually distributed to ${count} users`);
        } else if (notification.type === 'player' && criteria === 'all') {
          const count = await storage.distributeNotification(notification.id);
          console.log(`[Notifications] Distributed to ${count} users (all players criteria)`);
        }
      }
      
      res.json(notification);
    } catch (error) {
      console.error("Error creating notification:", error);
      res.status(500).json({ message: "Failed to create notification" });
    }
  });

  // Admin: Update notification
  app.put("/api/admin/notifications/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const { type, headline, message, active, criteria, targetUserIds } = req.body;
      
      const notification = await storage.updateNotification(id, {
        type,
        headline,
        message,
        active,
        criteria,
      });
      
      if (!notification) {
        return res.status(404).json({ message: "Notification not found" });
      }
      
      if (notification.active) {
        if (notification.type === 'system') {
          const count = await storage.distributeNotification(notification.id);
          console.log(`[Notifications] Distributed update to ${count} users`);
        } else if (notification.type === 'player' && criteria === 'manual' && Array.isArray(targetUserIds) && targetUserIds.length > 0) {
          const count = await storage.distributeNotificationToUsers(notification.id, targetUserIds);
          console.log(`[Notifications] Manually distributed update to ${count} users`);
        } else if (notification.type === 'player' && criteria === 'all') {
          const count = await storage.distributeNotification(notification.id);
          console.log(`[Notifications] Distributed update to ${count} users (all players criteria)`);
        }
      }
      
      res.json(notification);
    } catch (error) {
      console.error("Error updating notification:", error);
      res.status(500).json({ message: "Failed to update notification" });
    }
  });

  // Admin: Delete notification
  app.delete("/api/admin/notifications/:id", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteNotification(id);
      
      if (!deleted) {
        return res.status(404).json({ message: "Notification not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting notification:", error);
      res.status(500).json({ message: "Failed to delete notification" });
    }
  });

  // Player: Get my notifications feed (default: 3 most recent, not dismissed)
  app.get("/api/notifications", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      const limit = parseInt(req.query.limit as string) || 3;
      const offset = parseInt(req.query.offset as string) || 0;
      const includeDismissed = req.query.includeDismissed === 'true';
      
      const notifications = await storage.getPlayerNotifications(user.id, { limit, offset, includeDismissed });
      const totalCount = await storage.getPlayerNotificationCount(user.id);
      const totalAll = await storage.getPlayerNotificationCountAll(user.id);
      
      res.json({ notifications, totalCount, totalAll });
    } catch (error) {
      console.error("Error fetching player notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  // Player: Mark notification as read
  app.post("/api/notifications/:notificationId/read", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      const notificationId = parseInt(req.params.notificationId);
      
      await storage.markPlayerNotificationRead(user.id, notificationId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ message: "Failed to mark notification as read" });
    }
  });

  // Player: Dismiss notification
  app.post("/api/notifications/:notificationId/dismiss", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      const notificationId = parseInt(req.params.notificationId);
      
      await storage.dismissPlayerNotification(user.id, notificationId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error dismissing notification:", error);
      res.status(500).json({ message: "Failed to dismiss notification" });
    }
  });

  // Get duel queue (admin view)
  app.get("/api/duels/queue", requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const queue = await storage.getDuelQueue();
      const users = await Promise.all(queue.map(async (entry) => {
        const user = await storage.getAuthUser(entry.userId);
        return {
          id: entry.userId,
          username: user?.username || 'Unknown',
          queuedAt: entry.queuedAt,
        };
      }));
      res.json({ count: queue.length, users });
    } catch (error) {
      console.error("Error fetching duel queue:", error);
      res.status(500).json({ message: "Failed to fetch duel queue" });
    }
  });

  // Get current user's queue status
  app.get("/api/duels/queue/status", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      const entry = await storage.getDuelQueueEntry(user.id);
      const config = await storage.getDuelConfig();
      res.json({
        inQueue: !!entry,
        queuedAt: entry?.queuedAt || null,
        isEnabled: config?.isEnabled ?? true,
      });
    } catch (error) {
      console.error("Error fetching queue status:", error);
      res.status(500).json({ message: "Failed to fetch queue status" });
    }
  });

  // Join the duel queue
  app.post("/api/duels/queue/join", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      
      // Check if duels are enabled
      const config = await storage.getDuelConfig();
      if (!config?.isEnabled) {
        return res.status(400).json({ message: "Duels are currently disabled" });
      }
      
      // Check if already in queue
      const existing = await storage.getDuelQueueEntry(user.id);
      if (existing) {
        return res.status(400).json({ message: "Already in queue" });
      }
      
      // Get user's active roster (excluding bench position)
      const roster = await storage.getTeamRoster(user.id);
      const activeRoster = roster.filter(r => r.positionSlug !== 'bench' && r.characterId);
      
      if (activeRoster.length === 0) {
        return res.status(400).json({ message: "You need at least one character in your active roster to duel" });
      }
      
      // Get character details for roster snapshot
      const characterIds = activeRoster.map(r => r.characterId!);
      const characters = await Promise.all(characterIds.map(id => storage.getCharacter(id)));
      const rosterSnapshot = characters.filter(Boolean).map(c => ({
        id: c!.id,
        name: c!.name,
        class: c!.class,
        level: c!.level,
        portrait: c!.portrait,
        stats: {
          strength: c!.strength,
          intelligence: c!.intelligence,
          awareness: c!.awareness,
          speed: c!.speed,
          charisma: c!.charisma,
          accuracy: c!.accuracy,
          xFactor: c!.xFactor,
          constitution: c!.constitution,
          currentHp: c!.currentHp,
          maxHp: c!.maxHp,
        },
        abilities: c!.abilities,
        traits: c!.traits,
      }));
      
      // Check for an opponent in queue
      const opponent = await storage.getFirstQueuedOpponent(user.id);
      
      if (opponent) {
        // Match found! Remove opponent from queue and create duel
        await storage.removeFromQueue(opponent.userId);
        
        const opponentUser = await storage.getAuthUser(opponent.userId);
        
        // Create the duel
        const duel = await storage.createDuel({
          player1Id: opponent.userId,
          player2Id: user.id,
          player1Username: opponentUser?.username || 'Unknown',
          player2Username: user.username,
          player1Roster: opponent.rosterSnapshot,
          player2Roster: rosterSnapshot,
          status: 'pending',
        });
        
        // Execute the battle (we'll implement this later)
        // For now, just mark as completed with placeholder results
        const battleResults = await executeDuelBattle(duel, config);
        
        res.json({
          matched: true,
          duelId: battleResults.duel.id,
          opponent: opponentUser?.username,
        });
      } else {
        // No opponent, add to queue
        await storage.addToQueue({
          userId: user.id,
          rosterSnapshot,
        });
        
        res.json({
          matched: false,
          message: "Added to queue, waiting for opponent",
        });
      }
    } catch (error) {
      console.error("Error joining duel queue:", error);
      res.status(500).json({ message: "Failed to join queue" });
    }
  });

  // Leave the duel queue
  app.post("/api/duels/queue/leave", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      await storage.removeFromQueue(user.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error leaving duel queue:", error);
      res.status(500).json({ message: "Failed to leave queue" });
    }
  });

  // Get user's duels
  app.get("/api/duels", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      const duels = await storage.getDuelsForUser(user.id);
      res.json(duels);
    } catch (error) {
      console.error("Error fetching duels:", error);
      res.status(500).json({ message: "Failed to fetch duels" });
    }
  });

  // Get pending duels (unviewed results)
  app.get("/api/duels/pending", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      const duels = await storage.getPendingDuelsForUser(user.id);
      res.json(duels);
    } catch (error) {
      console.error("Error fetching pending duels:", error);
      res.status(500).json({ message: "Failed to fetch pending duels" });
    }
  });

  // Duels leaderboard (must be before /api/duels/:id to avoid route collision)
  app.get("/api/duels/leaderboard", async (req: Request, res: Response) => {
    try {
      const stats = await db.select({
        id: playerStats.userId,
        duelsPlayed: playerStats.duelsPlayed,
        duelsWon: playerStats.duelsWon,
        duelsLost: playerStats.duelsLost,
      })
      .from(playerStats)
      .where(sql`${playerStats.duelsPlayed} > 0`)
      .orderBy(desc(playerStats.duelsWon));
      
      // Get usernames
      const leaderboard = await Promise.all(stats.map(async (stat) => {
        const user = await storage.getAuthUser(stat.id);
        return {
          userId: stat.id,
          username: user?.username || 'Unknown',
          duelsPlayed: stat.duelsPlayed,
          duelsWon: stat.duelsWon,
          duelsLost: stat.duelsLost,
          winRate: stat.duelsPlayed > 0 ? Math.round((stat.duelsWon / stat.duelsPlayed) * 100) : 0,
        };
      }));
      
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching duels leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch leaderboard" });
    }
  });

  // Get specific duel
  app.get("/api/duels/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      const duelId = parseInt(req.params.id);
      const duel = await storage.getDuel(duelId);
      
      if (!duel) {
        return res.status(404).json({ message: "Duel not found" });
      }
      
      // Verify user is a participant
      if (duel.player1Id !== user.id && duel.player2Id !== user.id) {
        return res.status(403).json({ message: "Not a participant in this duel" });
      }
      
      res.json(duel);
    } catch (error) {
      console.error("Error fetching duel:", error);
      res.status(500).json({ message: "Failed to fetch duel" });
    }
  });

  // View duel results (marks as viewed and distributes rewards)
  app.post("/api/duels/:id/view", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user as any;
      const duelId = parseInt(req.params.id);
      const duel = await storage.getDuel(duelId);
      
      if (!duel) {
        return res.status(404).json({ message: "Duel not found" });
      }
      
      // Verify user is a participant
      if (duel.player1Id !== user.id && duel.player2Id !== user.id) {
        return res.status(403).json({ message: "Not a participant in this duel" });
      }
      
      if (duel.status !== 'completed') {
        return res.status(400).json({ message: "Duel not yet completed" });
      }
      
      // Mark as viewed
      const updatedDuel = await storage.markDuelViewed(duelId, user.id);
      
      // Get rewards for this player
      const isPlayer1 = duel.player1Id === user.id;
      const rewards = isPlayer1 ? duel.player1Rewards : duel.player2Rewards;
      const isWinner = duel.winnerId === user.id;
      
      res.json({
        duel: updatedDuel,
        rewards,
        isWinner,
      });
    } catch (error) {
      console.error("Error viewing duel:", error);
      res.status(500).json({ message: "Failed to view duel" });
    }
  });

  return httpServer;
}

// Helper function to execute a duel battle
async function executeDuelBattle(duel: any, config: any) {
  const { TeamBattleRunner } = await import('./rpg-battle-service');
  
  // Get battle config for duels (use default or fetch from storage)
  const battleConfig = await storage.getBattleConfig();
  
  // Prepare combatants from roster snapshots (including abilities!)
  
  const side1Participants = (duel.player1Roster as any[]).map((char: any, index: number) => 
    TeamBattleRunner.createParticipant(
      {
        id: char.id,
        name: char.name,
        portrait: char.portrait || null,
        ...char.stats,
        currentHp: char.stats?.constitution ? char.stats.constitution * 10 : 100,
        maxHp: char.stats?.constitution ? char.stats.constitution * 10 : 100,
        abilities: Array.isArray(char.abilities) 
          ? char.abilities.map((id: any) => typeof id === 'string' ? parseInt(id, 10) : id)
          : [],
      },
      'character',
      1,
      index
    )
  );
  
  const side2Participants = (duel.player2Roster as any[]).map((char: any, index: number) => 
    TeamBattleRunner.createParticipant(
      {
        id: char.id,
        name: char.name,
        portrait: char.portrait || null,
        ...char.stats,
        currentHp: char.stats?.constitution ? char.stats.constitution * 10 : 100,
        maxHp: char.stats?.constitution ? char.stats.constitution * 10 : 100,
        abilities: Array.isArray(char.abilities) 
          ? char.abilities.map((id: any) => typeof id === 'string' ? parseInt(id, 10) : id)
          : [],
      },
      'character',
      2,
      index
    )
  );
  
  // Execute the battle using TeamBattleRunner
  const runner = new TeamBattleRunner(side1Participants, side2Participants, battleConfig, 50, []);
  const rawBattleResults = await runner.execute();
  
  // Transform results to match frontend expected format
  const characterScores: Record<string, { damage: number; healing: number; kills: number }> = {};
  for (const stat of rawBattleResults.participantStats) {
    characterScores[stat.participantId] = {
      damage: stat.damageDealt,
      healing: stat.healingDone,
      kills: stat.kills,
    };
  }
  
  const battleResults = {
    winningSide: rawBattleResults.winningSide,
    totalRounds: rawBattleResults.totalRounds,
    rounds: rawBattleResults.roundLogs,
    characterScores,
    summary: rawBattleResults.summary,
  };
  
  // Determine winner based on battle result
  const winnerId = battleResults.winningSide === 1 ? duel.player1Id : duel.player2Id;
  const loserId = battleResults.winningSide === 1 ? duel.player2Id : duel.player1Id;
  
  // Calculate rewards
  const winnerRewards = {
    influence: config?.winnerInfluence || 0,
    lootItems: [] as any[],
  };
  const loserRewards = {
    influence: config?.loserInfluence || 0,
    lootItems: [] as any[],
  };
  
  // Distribute influence
  if (winnerRewards.influence > 0) {
    await storage.updateUserInfluence(winnerId, winnerRewards.influence);
  }
  if (loserRewards.influence > 0) {
    await storage.updateUserInfluence(loserId, loserRewards.influence);
  }
  
  // TODO: Roll loot tables and add items
  
  // Update player stats and check achievements
  const { incrementStatAndCheckAchievements } = await import("./achievement-service");
  await incrementStatAndCheckAchievements(winnerId, 'duels_played', 1);
  await incrementStatAndCheckAchievements(winnerId, 'duels_won', 1);
  await incrementStatAndCheckAchievements(loserId, 'duels_played', 1);
  await incrementStatAndCheckAchievements(loserId, 'duels_lost', 1);
  
  // Update duel record
  const player1Rewards = duel.player1Id === winnerId ? winnerRewards : loserRewards;
  const player2Rewards = duel.player2Id === winnerId ? winnerRewards : loserRewards;
  
  const updatedDuel = await storage.updateDuel(duel.id, {
    status: 'completed',
    winnerId,
    loserId,
    scenarioResults: battleResults,
    player1Rewards,
    player2Rewards,
    completedAt: new Date(),
  });
  
  return { duel: updatedDuel, battleResults };
}