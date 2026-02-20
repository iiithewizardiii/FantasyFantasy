import { db } from "./db";
import { eq, and, desc, asc, sql } from "drizzle-orm";
import {
  shResourceTypes, type ShResourceType, type InsertShResourceType,
  shBuildingTypes, type ShBuildingType, type InsertShBuildingType,
  shCastleTiers, type ShCastleTier, type InsertShCastleTier,
  shEnemyFactions, type ShEnemyFaction, type InsertShEnemyFaction,
  shDefenseTypes, type ShDefenseType, type InsertShDefenseType,
  shConfig, type ShConfig,
  playerStrongholds, type PlayerStronghold,
  shPlayerResources, type ShPlayerResource,
  shPlayerBuildings, type ShPlayerBuilding,
  shAssignments, type ShAssignment, type InsertShAssignment,
  shPlayerDefenses, type ShPlayerDefense,
  shSieges, type ShSiege, type InsertShSiege,
  shEventFeed,
} from "@shared/schema";

export const strongholdV2Storage = {

  // ====== CMS: Resource Types ======
  async getShResourceTypes(): Promise<ShResourceType[]> {
    return db.select().from(shResourceTypes).orderBy(asc(shResourceTypes.sortOrder), asc(shResourceTypes.tier));
  },
  async getShResourceType(id: number): Promise<ShResourceType | undefined> {
    const [r] = await db.select().from(shResourceTypes).where(eq(shResourceTypes.id, id));
    return r;
  },
  async createShResourceType(data: InsertShResourceType): Promise<ShResourceType> {
    const [r] = await db.insert(shResourceTypes).values(data).returning();
    return r;
  },
  async updateShResourceType(id: number, data: Partial<InsertShResourceType>): Promise<ShResourceType | undefined> {
    const [r] = await db.update(shResourceTypes).set(data).where(eq(shResourceTypes.id, id)).returning();
    return r;
  },
  async deleteShResourceType(id: number): Promise<void> {
    await db.delete(shResourceTypes).where(eq(shResourceTypes.id, id));
  },

  // ====== CMS: Building Types ======
  async getShBuildingTypes(): Promise<ShBuildingType[]> {
    return db.select().from(shBuildingTypes).orderBy(asc(shBuildingTypes.sortOrder), asc(shBuildingTypes.tier));
  },
  async getShBuildingType(id: number): Promise<ShBuildingType | undefined> {
    const [r] = await db.select().from(shBuildingTypes).where(eq(shBuildingTypes.id, id));
    return r;
  },
  async createShBuildingType(data: InsertShBuildingType): Promise<ShBuildingType> {
    const [r] = await db.insert(shBuildingTypes).values(data).returning();
    return r;
  },
  async updateShBuildingType(id: number, data: Partial<InsertShBuildingType>): Promise<ShBuildingType | undefined> {
    const [r] = await db.update(shBuildingTypes).set(data).where(eq(shBuildingTypes.id, id)).returning();
    return r;
  },
  async deleteShBuildingType(id: number): Promise<void> {
    await db.delete(shBuildingTypes).where(eq(shBuildingTypes.id, id));
  },

  // ====== CMS: Castle Tiers ======
  async getShCastleTiers(): Promise<ShCastleTier[]> {
    return db.select().from(shCastleTiers).orderBy(asc(shCastleTiers.tier));
  },
  async getShCastleTier(id: number): Promise<ShCastleTier | undefined> {
    const [r] = await db.select().from(shCastleTiers).where(eq(shCastleTiers.id, id));
    return r;
  },
  async createShCastleTier(data: InsertShCastleTier): Promise<ShCastleTier> {
    const [r] = await db.insert(shCastleTiers).values(data).returning();
    return r;
  },
  async updateShCastleTier(id: number, data: Partial<InsertShCastleTier>): Promise<ShCastleTier | undefined> {
    const [r] = await db.update(shCastleTiers).set(data).where(eq(shCastleTiers.id, id)).returning();
    return r;
  },
  async deleteShCastleTier(id: number): Promise<void> {
    await db.delete(shCastleTiers).where(eq(shCastleTiers.id, id));
  },

  // ====== CMS: Enemy Factions ======
  async getShEnemyFactions(): Promise<ShEnemyFaction[]> {
    return db.select().from(shEnemyFactions).orderBy(asc(shEnemyFactions.minSiegeLevel));
  },
  async getShEnemyFaction(id: number): Promise<ShEnemyFaction | undefined> {
    const [r] = await db.select().from(shEnemyFactions).where(eq(shEnemyFactions.id, id));
    return r;
  },
  async createShEnemyFaction(data: InsertShEnemyFaction): Promise<ShEnemyFaction> {
    const [r] = await db.insert(shEnemyFactions).values(data).returning();
    return r;
  },
  async updateShEnemyFaction(id: number, data: Partial<InsertShEnemyFaction>): Promise<ShEnemyFaction | undefined> {
    const [r] = await db.update(shEnemyFactions).set(data).where(eq(shEnemyFactions.id, id)).returning();
    return r;
  },
  async deleteShEnemyFaction(id: number): Promise<void> {
    await db.delete(shEnemyFactions).where(eq(shEnemyFactions.id, id));
  },

  // ====== CMS: Defense Types ======
  async getShDefenseTypes(): Promise<ShDefenseType[]> {
    return db.select().from(shDefenseTypes).orderBy(asc(shDefenseTypes.tier));
  },
  async getShDefenseType(id: number): Promise<ShDefenseType | undefined> {
    const [r] = await db.select().from(shDefenseTypes).where(eq(shDefenseTypes.id, id));
    return r;
  },
  async createShDefenseType(data: InsertShDefenseType): Promise<ShDefenseType> {
    const [r] = await db.insert(shDefenseTypes).values(data).returning();
    return r;
  },
  async updateShDefenseType(id: number, data: Partial<InsertShDefenseType>): Promise<ShDefenseType | undefined> {
    const [r] = await db.update(shDefenseTypes).set(data).where(eq(shDefenseTypes.id, id)).returning();
    return r;
  },
  async deleteShDefenseType(id: number): Promise<void> {
    await db.delete(shDefenseTypes).where(eq(shDefenseTypes.id, id));
  },

  // ====== CMS: Global Config ======
  async getShConfig(): Promise<ShConfig | null> {
    const [c] = await db.select().from(shConfig).limit(1);
    return c || null;
  },
  async ensureShConfig(): Promise<ShConfig> {
    let [c] = await db.select().from(shConfig).limit(1);
    if (!c) {
      [c] = await db.insert(shConfig).values({}).returning();
    }
    return c;
  },
  async updateShConfig(data: Partial<ShConfig>): Promise<ShConfig> {
    const existing = await this.ensureShConfig();
    const { id, ...updateData } = data as any;
    const [c] = await db.update(shConfig).set(updateData).where(eq(shConfig.id, existing.id)).returning();
    return c;
  },

  // ====== Player: Stronghold State ======
  async getAllPlayerStrongholds(): Promise<PlayerStronghold[]> {
    return db.select().from(playerStrongholds);
  },
  async getPlayerStronghold(userId: number): Promise<PlayerStronghold | undefined> {
    const [s] = await db.select().from(playerStrongholds).where(eq(playerStrongholds.userId, userId));
    return s;
  },
  async ensurePlayerStronghold(userId: number): Promise<PlayerStronghold> {
    let s = await this.getPlayerStronghold(userId);
    if (!s) {
      const now = Math.floor(Date.now() / 1000);
      [s] = await db.insert(playerStrongholds).values({
        userId,
        lastCollectedAt: now,
        createdAt: now,
      }).returning();
      const resourceTypes = await this.getShResourceTypes();
      for (const rt of resourceTypes) {
        if (rt.active && rt.tier === 1) {
          await db.insert(shPlayerResources).values({
            userId,
            resourceTypeId: rt.id,
            amount: "0",
          }).onConflictDoNothing();
        }
      }
    }
    return s;
  },
  async updatePlayerStronghold(userId: number, data: Partial<PlayerStronghold>): Promise<PlayerStronghold | undefined> {
    const { id, ...updateData } = data as any;
    const [s] = await db.update(playerStrongholds).set(updateData).where(eq(playerStrongholds.userId, userId)).returning();
    return s;
  },

  // ====== Player: Resources ======
  async getPlayerResources(userId: number): Promise<ShPlayerResource[]> {
    return db.select().from(shPlayerResources).where(eq(shPlayerResources.userId, userId));
  },
  async addPlayerResource(userId: number, resourceTypeId: number, amount: number): Promise<void> {
    const [existing] = await db.select().from(shPlayerResources)
      .where(and(eq(shPlayerResources.userId, userId), eq(shPlayerResources.resourceTypeId, resourceTypeId)));
    if (existing) {
      const newAmt = parseFloat(String(existing.amount)) + amount;
      await db.update(shPlayerResources)
        .set({ amount: String(Math.max(0, newAmt)) })
        .where(eq(shPlayerResources.id, existing.id));
    } else {
      await db.insert(shPlayerResources).values({
        userId,
        resourceTypeId,
        amount: String(Math.max(0, amount)),
      });
    }
  },
  async deductPlayerResource(userId: number, resourceTypeId: number, amount: number): Promise<boolean> {
    const [existing] = await db.select().from(shPlayerResources)
      .where(and(eq(shPlayerResources.userId, userId), eq(shPlayerResources.resourceTypeId, resourceTypeId)));
    if (!existing) return false;
    const current = parseFloat(String(existing.amount));
    if (current < amount) return false;
    await db.update(shPlayerResources)
      .set({ amount: String(current - amount) })
      .where(eq(shPlayerResources.id, existing.id));
    return true;
  },

  // ====== Player: Buildings ======
  async getPlayerBuildings(userId: number): Promise<ShPlayerBuilding[]> {
    return db.select().from(shPlayerBuildings).where(eq(shPlayerBuildings.userId, userId));
  },
  async getPlayerBuilding(userId: number, buildingTypeId: number): Promise<ShPlayerBuilding | undefined> {
    const [b] = await db.select().from(shPlayerBuildings)
      .where(and(eq(shPlayerBuildings.userId, userId), eq(shPlayerBuildings.buildingTypeId, buildingTypeId)));
    return b;
  },
  async createPlayerBuilding(data: { userId: number; buildingTypeId: number; isConstructing: boolean; constructionStartedAt: number; constructionEndsAt: number }): Promise<ShPlayerBuilding> {
    const [b] = await db.insert(shPlayerBuildings).values({
      userId: data.userId,
      buildingTypeId: data.buildingTypeId,
      level: 0,
      isConstructing: data.isConstructing,
      constructionStartedAt: data.constructionStartedAt,
      constructionEndsAt: data.constructionEndsAt,
    }).returning();
    return b;
  },
  async updatePlayerBuilding(id: number, data: Partial<ShPlayerBuilding>): Promise<ShPlayerBuilding | undefined> {
    const cleanData = { ...data };
    delete (cleanData as any).id;
    const [b] = await db.update(shPlayerBuildings).set(cleanData).where(eq(shPlayerBuildings.id, id)).returning();
    return b;
  },

  // ====== Player: Assignments ======
  async getAssignments(userId: number): Promise<ShAssignment[]> {
    return db.select().from(shAssignments).where(eq(shAssignments.userId, userId));
  },
  async getActiveAssignments(userId: number): Promise<ShAssignment[]> {
    return db.select().from(shAssignments)
      .where(and(eq(shAssignments.userId, userId), eq(shAssignments.collected, false)));
  },
  async createAssignment(data: InsertShAssignment): Promise<ShAssignment> {
    const [a] = await db.insert(shAssignments).values(data).returning();
    return a;
  },
  async collectAssignment(id: number): Promise<ShAssignment | undefined> {
    const [a] = await db.update(shAssignments).set({ collected: true }).where(eq(shAssignments.id, id)).returning();
    return a;
  },
  async deleteAssignment(id: number): Promise<void> {
    await db.delete(shAssignments).where(eq(shAssignments.id, id));
  },
  async clearCollectedAssignments(userId: number): Promise<void> {
    await db.delete(shAssignments).where(and(eq(shAssignments.userId, userId), eq(shAssignments.collected, true)));
  },

  // ====== Player: Defenses ======
  async getPlayerDefenses(userId: number): Promise<ShPlayerDefense[]> {
    return db.select().from(shPlayerDefenses).where(eq(shPlayerDefenses.userId, userId));
  },
  async createPlayerDefense(data: { userId: number; defenseTypeId: number; position: string }): Promise<ShPlayerDefense> {
    const [d] = await db.insert(shPlayerDefenses).values(data).returning();
    return d;
  },
  async updatePlayerDefense(id: number, data: Partial<ShPlayerDefense>): Promise<ShPlayerDefense | undefined> {
    const cleanData = { ...data };
    delete (cleanData as any).id;
    const [d] = await db.update(shPlayerDefenses).set(cleanData).where(eq(shPlayerDefenses.id, id)).returning();
    return d;
  },
  async deletePlayerDefense(id: number): Promise<void> {
    await db.delete(shPlayerDefenses).where(eq(shPlayerDefenses.id, id));
  },

  // ====== Sieges ======
  async getPendingSieges(): Promise<ShSiege[]> {
    return db.select().from(shSieges)
      .where(sql`${shSieges.status} IN ('warning', 'active')`)
      .orderBy(desc(shSieges.id));
  },
  async getActiveSiege(userId: number): Promise<ShSiege | undefined> {
    const [s] = await db.select().from(shSieges)
      .where(and(eq(shSieges.userId, userId), sql`${shSieges.status} IN ('warning', 'active')`))
      .orderBy(desc(shSieges.id))
      .limit(1);
    return s;
  },
  async getSiegeHistory(userId: number, limit = 10): Promise<ShSiege[]> {
    return db.select().from(shSieges)
      .where(eq(shSieges.userId, userId))
      .orderBy(desc(shSieges.id))
      .limit(limit);
  },
  async createSiege(data: InsertShSiege): Promise<ShSiege> {
    const [s] = await db.insert(shSieges).values(data).returning();
    return s;
  },
  async updateSiege(id: number, data: Partial<ShSiege>): Promise<ShSiege | undefined> {
    const cleanData = { ...data };
    delete (cleanData as any).id;
    const [s] = await db.update(shSieges).set(cleanData).where(eq(shSieges.id, id)).returning();
    return s;
  },

  // ====== Event Feed ======
  async addShEvent(userId: number, eventType: string, message: string): Promise<void> {
    await db.insert(shEventFeed).values({
      userId,
      eventType,
      message,
      timestamp: Math.floor(Date.now() / 1000),
    });
  },
  async getShEvents(userId: number, limit = 50): Promise<any[]> {
    return db.select().from(shEventFeed)
      .where(eq(shEventFeed.userId, userId))
      .orderBy(desc(shEventFeed.timestamp))
      .limit(limit);
  },
};
