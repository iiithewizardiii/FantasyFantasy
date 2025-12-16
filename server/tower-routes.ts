import type { Express, Request, Response, NextFunction } from "express";
import { storage } from "./storage";
import { insertTowerLevelSchema, insertTowerRunSchema } from "@shared/schema";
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

export function registerTowerRoutes(app: Express) {
  // =========================================================================
  // TOWER SETTINGS (Admin only)
  // =========================================================================
  
  app.get("/api/tower/settings", async (req, res) => {
    try {
      const settings = await storage.getTowerSettings();
      res.json(settings || { defaultAf: 10, defaultDf: 5 });
    } catch (error) {
      console.error("Error fetching tower settings:", error);
      res.status(500).json({ message: "Failed to fetch tower settings" });
    }
  });

  app.put("/api/tower/settings", requireRole("admin"), async (req, res) => {
    try {
      const settings = await storage.updateTowerSettings(req.body);
      res.json(settings);
    } catch (error) {
      console.error("Error updating tower settings:", error);
      res.status(500).json({ message: "Failed to update tower settings" });
    }
  });

  // =========================================================================
  // TOWER LEVELS (Admin CRUD)
  // =========================================================================

  app.get("/api/tower/levels", async (req, res) => {
    try {
      const levels = await storage.getTowerLevels();
      res.json(levels);
    } catch (error) {
      console.error("Error fetching tower levels:", error);
      res.status(500).json({ message: "Failed to fetch tower levels" });
    }
  });

  app.get("/api/tower/levels/:levelNumber", async (req, res) => {
    try {
      const levelNumber = parseInt(req.params.levelNumber);
      const level = await storage.getTowerLevel(levelNumber);
      if (!level) {
        return res.status(404).json({ message: "Level not found" });
      }
      res.json(level);
    } catch (error) {
      console.error("Error fetching tower level:", error);
      res.status(500).json({ message: "Failed to fetch tower level" });
    }
  });

  app.post("/api/tower/levels", requireRole("admin"), async (req, res) => {
    try {
      const data = insertTowerLevelSchema.parse(req.body);
      const level = await storage.createTowerLevel(data);
      res.status(201).json(level);
    } catch (error) {
      console.error("Error creating tower level:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create tower level" });
    }
  });

  app.put("/api/tower/levels/:id", requireRole("admin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const level = await storage.updateTowerLevel(id, req.body);
      if (!level) {
        return res.status(404).json({ message: "Level not found" });
      }
      res.json(level);
    } catch (error) {
      console.error("Error updating tower level:", error);
      res.status(500).json({ message: "Failed to update tower level" });
    }
  });

  app.delete("/api/tower/levels/:id", requireRole("admin"), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteTowerLevel(id);
      if (!deleted) {
        return res.status(404).json({ message: "Level not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting tower level:", error);
      res.status(500).json({ message: "Failed to delete tower level" });
    }
  });

  // Bulk create levels (for generating all 100)
  app.post("/api/tower/levels/bulk", requireRole("admin"), async (req, res) => {
    try {
      const { startLevel, endLevel, template } = req.body;
      const created = [];
      
      for (let i = startLevel; i <= endLevel; i++) {
        const existing = await storage.getTowerLevel(i);
        if (!existing) {
          const level = await storage.createTowerLevel({
            levelNumber: i,
            ...template,
          });
          created.push(level);
        }
      }
      
      res.status(201).json({ created: created.length, levels: created });
    } catch (error) {
      console.error("Error bulk creating tower levels:", error);
      res.status(500).json({ message: "Failed to bulk create tower levels" });
    }
  });

  // =========================================================================
  // TOWER RUNS (Player gameplay)
  // =========================================================================

  app.get("/api/tower/runs", requireAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const runs = await storage.getTowerRuns(userId);
      res.json(runs);
    } catch (error) {
      console.error("Error fetching tower runs:", error);
      res.status(500).json({ message: "Failed to fetch tower runs" });
    }
  });

  app.get("/api/tower/runs/active", requireAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const run = await storage.getActiveTowerRun(userId);
      
      if (!run) {
        return res.json(null);
      }
      
      // Fetch equipped gear info if any
      const { getGearName } = await import('@shared/gearUtils');
      let equippedWeaponThumbnail: string | null = null;
      let equippedArmorThumbnail: string | null = null;
      let equippedWeaponName: string | null = null;
      let equippedArmorName: string | null = null;
      let equippedWeaponPayload: any = null;
      let equippedArmorPayload: any = null;
      
      if (run.equippedWeaponId) {
        const weaponItem = await storage.getInventoryItemById(run.equippedWeaponId);
        if (weaponItem && weaponItem.gearPayload) {
          const payload = weaponItem.gearPayload as any;
          equippedWeaponThumbnail = payload.thumbnail || null;
          equippedWeaponName = getGearName(payload);
          equippedWeaponPayload = payload;
        }
      }
      
      if (run.equippedArmorId) {
        const armorItem = await storage.getInventoryItemById(run.equippedArmorId);
        if (armorItem && armorItem.gearPayload) {
          const payload = armorItem.gearPayload as any;
          equippedArmorThumbnail = payload.thumbnail || null;
          equippedArmorName = getGearName(payload);
          equippedArmorPayload = payload;
        }
      }
      
      res.json({
        ...run,
        equippedWeaponThumbnail,
        equippedArmorThumbnail,
        equippedWeaponName,
        equippedArmorName,
        equippedWeaponPayload,
        equippedArmorPayload,
      });
    } catch (error) {
      console.error("Error fetching active tower run:", error);
      res.status(500).json({ message: "Failed to fetch active tower run" });
    }
  });

  app.get("/api/tower/runs/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const run = await storage.getTowerRun(id);
      if (!run || run.userId !== req.user!.id) {
        return res.status(404).json({ message: "Run not found" });
      }
      res.json(run);
    } catch (error) {
      console.error("Error fetching tower run:", error);
      res.status(500).json({ message: "Failed to fetch tower run" });
    }
  });

  app.post("/api/tower/runs", requireAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      
      // Check for existing active run
      const activeRun = await storage.getActiveTowerRun(userId);
      if (activeRun) {
        return res.status(400).json({ message: "You already have an active tower run" });
      }
      
      // Get tower settings for default AF/DF
      const settings = await storage.getTowerSettings();
      const defaultAf = settings?.defaultAf || 10;
      const defaultDf = settings?.defaultDf || 5;
      
      const data = insertTowerRunSchema.parse({
        ...req.body,
        userId,
        af: defaultAf,
        df: defaultDf,
        status: 'active',
        mathLog: [],
      });
      
      const run = await storage.createTowerRun(data);
      res.status(201).json(run);
    } catch (error) {
      console.error("Error creating tower run:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create tower run" });
    }
  });

  app.put("/api/tower/runs/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const existingRun = await storage.getTowerRun(id);
      
      if (!existingRun || existingRun.userId !== req.user!.id) {
        return res.status(404).json({ message: "Run not found" });
      }
      
      if (existingRun.status !== 'active') {
        return res.status(400).json({ message: "Cannot update completed run" });
      }
      
      const run = await storage.updateTowerRun(id, req.body);
      res.json(run);
    } catch (error) {
      console.error("Error updating tower run:", error);
      res.status(500).json({ message: "Failed to update tower run" });
    }
  });

  app.post("/api/tower/runs/:id/end", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status } = req.body;
      
      if (!['death', 'exit', 'victory'].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
      
      const existingRun = await storage.getTowerRun(id);
      if (!existingRun || existingRun.userId !== req.user!.id) {
        return res.status(404).json({ message: "Run not found" });
      }
      
      if (existingRun.status !== 'active') {
        return res.status(400).json({ message: "Run is already completed" });
      }
      
      const run = await storage.endTowerRun(id, status);
      
      // Apply loot table based on end status
      const settings = await storage.getTowerSettings();
      let lootTableId: number | null = null;
      
      if (status === 'death' && settings?.deathLootTableId) {
        lootTableId = settings.deathLootTableId;
      } else if (status === 'exit' && settings?.exitLootTableId) {
        lootTableId = settings.exitLootTableId;
      } else if (status === 'victory' && settings?.victoryLootTableId) {
        lootTableId = settings.victoryLootTableId;
      }
      
      // Award treasures on exit or victory (forfeited on death)
      let awardedTreasures: any[] = [];
      if ((status === 'exit' || status === 'victory') && existingRun.foundTreasureIds) {
        const foundTreasureIds = existingRun.foundTreasureIds as number[];
        
        for (const treasureId of foundTreasureIds) {
          try {
            // Add treasure to player's inventory/collection
            const newInventoryItem = await storage.addInventoryItem(
              req.user!.id,
              'treasure',
              treasureId,
              1
            );
            
            const treasureItem = await storage.getTreasureById(treasureId);
            if (treasureItem) {
              awardedTreasures.push({
                id: treasureId,
                name: treasureItem.name,
                inventoryId: newInventoryItem.id,
              });
            }
          } catch (err) {
            console.error(`Error awarding treasure ${treasureId}:`, err);
          }
        }
      }
      
      // TODO: Apply loot table rewards here
      
      // Track tower stats for achievements
      try {
        // Always increment tower_runs when a run ends (regardless of outcome)
        await storage.incrementPlayerStat(req.user!.id, 'tower_runs');
        
        // Track specific outcome
        if (status === 'victory') {
          await storage.incrementPlayerStat(req.user!.id, 'tower_wins');
        } else if (status === 'death') {
          await storage.incrementPlayerStat(req.user!.id, 'tower_deaths');
        }
      } catch (err) {
        console.error('Error tracking tower stats:', err);
      }
      
      res.json({ 
        run, 
        lootTableId,
        treasuresAwarded: awardedTreasures,
        treasuresForfeited: status === 'death' ? (existingRun.foundTreasureIds as number[])?.length || 0 : 0,
      });
    } catch (error) {
      console.error("Error ending tower run:", error);
      res.status(500).json({ message: "Failed to end tower run" });
    }
  });

  // =========================================================================
  // TOWER GAME ACTIONS
  // =========================================================================

  // Explore action - randomly get stat boost, treasure, or trap
  app.post("/api/tower/runs/:id/explore", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const run = await storage.getTowerRun(id);
      
      if (!run || run.userId !== req.user!.id) {
        return res.status(404).json({ message: "Run not found" });
      }
      
      if (run.status !== 'active') {
        return res.status(400).json({ message: "Run is not active" });
      }
      
      // Get current level config
      const level = await storage.getTowerLevel(run.currentLevel);
      const boostMin = level?.boostMin || 1;
      const boostMax = level?.boostMax || 5;
      const trapDamage = level?.trapDamage || 10;
      
      // Get tower settings for trap image
      const settings = await storage.getTowerSettings();
      
      // Random outcome: stat_boost, treasure, or trap
      const outcomes = ['stat_boost', 'treasure', 'trap'] as const;
      const outcome = outcomes[Math.floor(Math.random() * outcomes.length)];
      
      let updates: any = { moves: (run.moves || 0) + 1 };
      let resultData: any = { type: outcome };
      
      if (outcome === 'stat_boost') {
        // Original stat boost logic
        const boostAmount = Math.floor(Math.random() * (boostMax - boostMin + 1)) + boostMin;
        const stats = ['af', 'df', 'hp'] as const;
        const statToBoost = stats[Math.floor(Math.random() * stats.length)];
        
        const logEntry = {
          timestamp: Date.now(),
          action: 'Explore',
          details: `Found +${boostAmount} ${statToBoost.toUpperCase()}`,
        };
        
        updates.mathLog = [...(run.mathLog as any[] || []), logEntry];
        
        if (statToBoost === 'af') {
          updates.af = run.af + boostAmount;
        } else if (statToBoost === 'df') {
          updates.df = run.df + boostAmount;
        } else {
          updates.currentHp = Math.min(run.currentHp + boostAmount, run.maxHp + boostAmount);
          updates.maxHp = run.maxHp + boostAmount;
        }
        
        resultData = {
          type: 'stat_boost',
          stat: statToBoost,
          amount: boostAmount,
        };
      } else if (outcome === 'treasure') {
        // Pick random treasure from the 3 assigned to this level
        const treasureIds = [level?.treasure1Id, level?.treasure2Id, level?.treasure3Id].filter(Boolean) as number[];
        
        if (treasureIds.length === 0) {
          // No treasures configured for this level - fall back to stat boost
          const boostAmount = Math.floor(Math.random() * (boostMax - boostMin + 1)) + boostMin;
          const stats = ['af', 'df', 'hp'] as const;
          const statToBoost = stats[Math.floor(Math.random() * stats.length)];
          
          const logEntry = {
            timestamp: Date.now(),
            action: 'Explore',
            details: `Found +${boostAmount} ${statToBoost.toUpperCase()} (no treasure available)`,
          };
          
          updates.mathLog = [...(run.mathLog as any[] || []), logEntry];
          
          if (statToBoost === 'af') {
            updates.af = run.af + boostAmount;
          } else if (statToBoost === 'df') {
            updates.df = run.df + boostAmount;
          } else {
            updates.currentHp = Math.min(run.currentHp + boostAmount, run.maxHp + boostAmount);
            updates.maxHp = run.maxHp + boostAmount;
          }
          
          resultData = {
            type: 'stat_boost',
            stat: statToBoost,
            amount: boostAmount,
          };
        } else {
          const randomTreasureId = treasureIds[Math.floor(Math.random() * treasureIds.length)];
          const treasureItem = await storage.getTreasureById(randomTreasureId);
          
          if (treasureItem) {
            // Get treasure thumbnail
            let thumbnailData = null;
            if (treasureItem.thumbnailId) {
              const thumbnailImage = await storage.getImage(treasureItem.thumbnailId);
              thumbnailData = thumbnailImage?.imageData || null;
            }
            
            // Add to found treasures (not awarded yet - held until end of run)
            const currentFoundTreasures = (run.foundTreasureIds as number[]) || [];
            const newFoundTreasures = [...currentFoundTreasures, randomTreasureId];
            
            const logEntry = {
              timestamp: Date.now(),
              action: 'Treasure',
              details: `Found treasure: ${treasureItem.name}`,
            };
            
            updates.mathLog = [...(run.mathLog as any[] || []), logEntry];
            updates.treasuresFound = (run.treasuresFound || 0) + 1;
            updates.foundTreasureIds = newFoundTreasures;
            
            resultData = {
              type: 'treasure',
              treasureId: randomTreasureId,
              treasureName: treasureItem.name,
              treasureRarity: treasureItem.rarity,
              thumbnailData: thumbnailData,
            };
          } else {
            // Treasure not found - fall back to stat boost
            const boostAmount = Math.floor(Math.random() * (boostMax - boostMin + 1)) + boostMin;
            updates.af = run.af + boostAmount;
            
            const logEntry = {
              timestamp: Date.now(),
              action: 'Explore',
              details: `Found +${boostAmount} AF`,
            };
            
            updates.mathLog = [...(run.mathLog as any[] || []), logEntry];
            
            resultData = {
              type: 'stat_boost',
              stat: 'af',
              amount: boostAmount,
            };
          }
        }
      } else if (outcome === 'trap') {
        // Character sprung a trap - take damage
        const newHp = run.currentHp - trapDamage;
        
        // Get trap image from settings
        let trapImageData = null;
        if (settings?.trapImageId) {
          const trapImage = await storage.getImage(settings.trapImageId);
          trapImageData = trapImage?.imageData || null;
        }
        
        const logEntry = {
          timestamp: Date.now(),
          action: 'Trap',
          details: `Sprung a trap! Took ${trapDamage} damage.`,
        };
        
        updates.mathLog = [...(run.mathLog as any[] || []), logEntry];
        updates.currentHp = newHp;
        
        resultData = {
          type: 'trap',
          damage: trapDamage,
          trapImageData: trapImageData,
        };
        
        // Check if character died
        if (newHp <= 0) {
          updates.currentHp = 0;
          updates.status = 'death';
          updates.endedAt = new Date();
          resultData.died = true;
          resultData.runEnded = true;
        }
      }
      
      const updatedRun = await storage.updateTowerRun(id, updates);
      
      res.json({
        run: updatedRun,
        result: resultData,
      });
    } catch (error) {
      console.error("Error exploring:", error);
      res.status(500).json({ message: "Failed to explore" });
    }
  });

  // Ascend action - move to next level
  app.post("/api/tower/runs/:id/ascend", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const run = await storage.getTowerRun(id);
      
      if (!run || run.userId !== req.user!.id) {
        return res.status(404).json({ message: "Run not found" });
      }
      
      if (run.status !== 'active') {
        return res.status(400).json({ message: "Run is not active" });
      }
      
      if (run.currentLevel >= 100) {
        // Victory!
        const endedRun = await storage.endTowerRun(id, 'victory');
        return res.json({ run: endedRun, victory: true });
      }
      
      const logEntry = {
        timestamp: Date.now(),
        action: 'ascend',
        details: `Ascended from level ${run.currentLevel} to level ${run.currentLevel + 1}`,
      };
      
      const updatedRun = await storage.updateTowerRun(id, {
        currentLevel: run.currentLevel + 1,
        moves: (run.moves || 0) + 1,
        mathLog: [...(run.mathLog as any[] || []), logEntry],
      });
      
      res.json({ run: updatedRun });
    } catch (error) {
      console.error("Error ascending:", error);
      res.status(500).json({ message: "Failed to ascend" });
    }
  });

  // Battle action - fight NPC on current level
  app.post("/api/tower/runs/:id/battle", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const run = await storage.getTowerRun(id);
      
      if (!run || run.userId !== req.user!.id) {
        return res.status(404).json({ message: "Run not found" });
      }
      
      if (run.status !== 'active') {
        return res.status(400).json({ message: "Run is not active" });
      }
      
      // Get level config
      const level = await storage.getTowerLevel(run.currentLevel);
      if (!level || !level.npcId) {
        return res.status(400).json({ message: "No NPC on this level" });
      }
      
      // Get NPC
      const npc = await storage.getNpc(level.npcId);
      if (!npc) {
        return res.status(400).json({ message: "NPC not found" });
      }
      
      // Get tower settings for battle math configuration
      const settings = await storage.getTowerSettings();
      const baseHitThreshold = settings?.baseHitThreshold ?? 80;
      const maxBattleTurns = settings?.maxBattleTurns ?? 20;
      const damageMultiplier = (settings?.damageMultiplier ?? 100) / 100;
      
      // Calculate weapon AF bonus from equipped gear rarity
      let weaponAfBonus = 0;
      if (run.equippedWeaponId) {
        const weaponItem = await storage.getInventoryItemById(run.equippedWeaponId);
        if (weaponItem?.gearPayload) {
          const affixes = (weaponItem.gearPayload as any)?.affixes || [];
          const affixCount = Array.isArray(affixes) ? affixes.length : 0;
          if (affixCount >= 6) weaponAfBonus = settings?.weaponAfRadiant ?? 100;
          else if (affixCount === 5) weaponAfBonus = settings?.weaponAfLegendary ?? 50;
          else if (affixCount === 4) weaponAfBonus = settings?.weaponAfEpic ?? 25;
          else if (affixCount === 3) weaponAfBonus = settings?.weaponAfRare ?? 15;
          else if (affixCount === 2) weaponAfBonus = settings?.weaponAfUncommon ?? 7;
          else weaponAfBonus = settings?.weaponAfCommon ?? 3;
        }
      }
      
      // Calculate armor DF bonus from equipped gear rarity
      let armorDfBonus = 0;
      if (run.equippedArmorId) {
        const armorItem = await storage.getInventoryItemById(run.equippedArmorId);
        if (armorItem?.gearPayload) {
          const affixes = (armorItem.gearPayload as any)?.affixes || [];
          const affixCount = Array.isArray(affixes) ? affixes.length : 0;
          if (affixCount >= 6) armorDfBonus = settings?.armorDfRadiant ?? 100;
          else if (affixCount === 5) armorDfBonus = settings?.armorDfLegendary ?? 50;
          else if (affixCount === 4) armorDfBonus = settings?.armorDfEpic ?? 25;
          else if (affixCount === 3) armorDfBonus = settings?.armorDfRare ?? 15;
          else if (affixCount === 2) armorDfBonus = settings?.armorDfUncommon ?? 7;
          else armorDfBonus = settings?.armorDfCommon ?? 3;
        }
      }
      
      const battleLog: string[] = [];
      let playerHp = run.currentHp;
      let npcHp = npc.currentHp;
      const playerAf = run.af + weaponAfBonus;
      const playerDf = run.df + armorDfBonus;
      const npcAf = level.npcAf || 10;
      const npcDf = level.npcDf || 5;
      
      // Simple turn-based battle
      let turn = 1;
      while (playerHp > 0 && npcHp > 0 && turn <= maxBattleTurns) {
        // Player attacks
        // Hit formula: roll 1-100, hit if roll > (BaseThreshold - (AttackerAF - DefenderDF))
        const playerRoll = Math.floor(Math.random() * 100) + 1;
        const playerHitThreshold = baseHitThreshold - (playerAf - npcDf);
        const playerHit = playerRoll > playerHitThreshold;
        
        if (playerHit) {
          // Damage formula: AttackerAF * (DamageMultiplier / 100)
          const damage = Math.floor(playerAf * damageMultiplier);
          npcHp -= damage;
          battleLog.push(`Turn ${turn}: Player hit for ${damage} damage (roll: ${playerRoll} > ${playerHitThreshold})`);
        } else {
          battleLog.push(`Turn ${turn}: Player missed (roll: ${playerRoll} <= ${playerHitThreshold})`);
        }
        
        if (npcHp <= 0) break;
        
        // NPC attacks
        const npcRoll = Math.floor(Math.random() * 100) + 1;
        const npcHitThreshold = baseHitThreshold - (npcAf - playerDf);
        const npcHit = npcRoll > npcHitThreshold;
        
        if (npcHit) {
          const damage = Math.floor(npcAf * damageMultiplier);
          playerHp -= damage;
          battleLog.push(`Turn ${turn}: ${npc.name} hit for ${damage} damage (roll: ${npcRoll} > ${npcHitThreshold})`);
        } else {
          battleLog.push(`Turn ${turn}: ${npc.name} missed (roll: ${npcRoll} <= ${npcHitThreshold})`);
        }
        
        turn++;
      }
      
      const playerWon = npcHp <= 0;
      const mathLogEntries = battleLog.map((log, idx) => ({
        timestamp: Date.now() + idx,
        action: 'battle',
        details: log,
      }));
      
      if (playerWon) {
        // Apply heal
        const healAmount = Math.floor(Math.random() * ((level.healMax || 15) - (level.healMin || 5) + 1)) + (level.healMin || 5);
        playerHp = playerHp + healAmount;
        
        // If healed HP exceeds max HP, increase max HP to match
        let newMaxHp = run.maxHp;
        if (playerHp > newMaxHp) {
          newMaxHp = playerHp;
        }
        
        mathLogEntries.push({
          timestamp: Date.now() + battleLog.length,
          action: 'heal',
          details: `Victory! Healed ${healAmount} HP${playerHp > run.maxHp ? ` (Max HP increased to ${newMaxHp})` : ''}`,
        });
        
        // Add influence
        const influenceGain = Math.floor(Math.random() * 5) + 1;
        
        // Execute gear drop if level has one configured
        let droppedGear: any = null;
        if (level.gearDropId) {
          try {
            const { getGearName, getGearSection } = await import('@shared/gearUtils');
            const inventoryItem = await storage.executeGearDrop(level.gearDropId, req.user!.id);
            
            if (inventoryItem && inventoryItem.gearPayload) {
              const gearPayload = inventoryItem.gearPayload as any;
              const gearName = getGearName(gearPayload);
              const gearSection = getGearSection(gearPayload);
              
              // Get thumbnail from first affix with thumbnailId
              let thumbnailData = null;
              if (gearPayload.affixes) {
                for (const affix of gearPayload.affixes) {
                  if (affix.thumbnailId) {
                    const thumbnailImage = await storage.getImage(affix.thumbnailId);
                    if (thumbnailImage?.imageData) {
                      thumbnailData = thumbnailImage.imageData;
                      break;
                    }
                  }
                }
              }
              
              droppedGear = {
                inventoryId: inventoryItem.id,
                name: gearName,
                section: gearSection, // 'weapon' or 'armor' or 'item'
                thumbnail: thumbnailData,
                gearPayload: gearPayload,
              };
              
              mathLogEntries.push({
                timestamp: Date.now() + battleLog.length + 1,
                action: 'gear',
                details: `Found gear: ${gearName}`,
              });
            }
          } catch (err) {
            console.error('Error executing gear drop:', err);
          }
        }
        
        const updatedRun = await storage.updateTowerRun(id, {
          currentHp: Math.max(0, playerHp),
          maxHp: newMaxHp,
          influence: run.influence + influenceGain,
          moves: (run.moves || 0) + 1,
          mathLog: [...(run.mathLog as any[] || []), ...mathLogEntries],
        });
        
        res.json({
          run: updatedRun,
          result: {
            victory: true,
            battleLog,
            healAmount,
            influenceGain,
            droppedGear,
          },
        });
      } else {
        // Player died
        mathLogEntries.push({
          timestamp: Date.now() + battleLog.length,
          action: 'death',
          details: `Defeated by ${npc.name}!`,
        });
        
        await storage.updateTowerRun(id, {
          currentHp: 0,
          moves: (run.moves || 0) + 1,
          mathLog: [...(run.mathLog as any[] || []), ...mathLogEntries],
        });
        
        const endedRun = await storage.endTowerRun(id, 'death');
        
        res.json({
          run: endedRun,
          result: {
            victory: false,
            battleLog,
          },
        });
      }
    } catch (error) {
      console.error("Error in battle:", error);
      res.status(500).json({ message: "Failed to battle" });
    }
  });

  // Equip gear during tower run
  app.post("/api/tower/runs/:id/equip-gear", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { inventoryId, slot } = req.body;
      
      if (!inventoryId || !slot || !['weapon', 'armor'].includes(slot)) {
        return res.status(400).json({ message: "Invalid request: inventoryId and slot (weapon/armor) required" });
      }
      
      const run = await storage.getTowerRun(id);
      
      if (!run || run.userId !== req.user!.id) {
        return res.status(404).json({ message: "Run not found" });
      }
      
      if (run.status !== 'active') {
        return res.status(400).json({ message: "Run is not active" });
      }
      
      // Update the tower run with equipped gear
      const updateData: any = {};
      if (slot === 'weapon') {
        updateData.equippedWeaponId = inventoryId;
      } else if (slot === 'armor') {
        updateData.equippedArmorId = inventoryId;
      }
      
      const updatedRun = await storage.updateTowerRun(id, updateData);
      
      res.json({ run: updatedRun });
    } catch (error) {
      console.error("Error equipping gear:", error);
      res.status(500).json({ message: "Failed to equip gear" });
    }
  });
}
