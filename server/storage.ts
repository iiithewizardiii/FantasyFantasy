import { 
  authUsers, type AuthUser, type InsertAuthUser,
  characters, type Character, type InsertCharacter,
  npcs, type Npc, type InsertNpc,
  abilities, type Ability, type InsertAbility,
  abilityEffects, type AbilityEffect, type InsertAbilityEffect,
  traits, type Trait, type InsertTrait,
  characterTraits, type CharacterTrait, type InsertCharacterTrait,
  npcTraits, type NpcTrait, type InsertNpcTrait,
  classes, type Class, type InsertClass,
  positions, type Position, type InsertPosition,
  teamRoster, type TeamRoster, type InsertTeamRoster,
  rewards, type Reward, type InsertReward,
  lootTables, type LootTable, type InsertLootTable,
  lootTableRewards, type LootTableReward, type InsertLootTableReward,
  characterAssistants, type CharacterAssistant, type InsertCharacterAssistant,
  factions, type Faction, type InsertFaction,
  images, type Image, type InsertImage,
  mapSettings, type MapSettings, type InsertMapSettings,
  mapRevealSettings, type MapRevealSettings, type InsertMapRevealSettings,
  rpgPageSettings, type RpgPageSettings, type InsertRpgPageSettings,
  forgePageSettings, type ForgePageSettings,
  exploreBranches, type ExploreBranch, type InsertExploreBranch,
  exploreOptions, type ExploreOption, type InsertExploreOption,
  exploreSubOptions, type ExploreSubOption, type InsertExploreSubOption,
  playerProgress, type PlayerProgress, type InsertPlayerProgress,
  tavernGameHistory, type TavernGameHistory, type InsertTavernGameHistory,
  strongholds, type Stronghold, type InsertStronghold,
  strongholdConfig, type StrongholdConfig, type InsertStrongholdConfig,
  strongholdEventFeed, type StrongholdEventFeed, type InsertStrongholdEventFeed,
  rpgBattleState, type RpgBattleState, type InsertRpgBattleState,
  levels, type Level, type InsertLevel,
  gearEffects, type GearEffect, type InsertGearEffect, type UpdateGearEffect,
  eventCategories, type EventCategory, type InsertEventCategory,
  events, type Event, type InsertEvent,
  mapPins, type MapPin, type InsertMapPin,
  locations, type Location, type InsertLocation,
  auditLogs, type AuditLog, type InsertAuditLog,
  craftingMaterials, type CraftingMaterial, type InsertCraftingMaterial,
  treasureSets, type TreasureSet, type InsertTreasureSet,
  treasure, type Treasure, type InsertTreasure,
  recipes, type Recipe, type InsertRecipe,
  playerRecipeBook, type PlayerRecipeBookEntry,
  inventory, type InventoryItem, type InsertInventoryItem,
  gearAnalytics, type GearAnalytics, type InsertGearAnalytics,
  characterEquippedGear, type CharacterEquippedGear, type InsertCharacterEquippedGear,
  dailyRewardsConfig, type DailyRewardsConfig, type InsertDailyRewardsConfig,
  userDailyClaims, type UserDailyClaim, type InsertUserDailyClaim,
  dailyRewardsSettings, type DailyRewardsSettings, type InsertDailyRewardsSettings,
  dailyRewardsPool, type DailyRewardsPool, type InsertDailyRewardsPool,
  battleConfig, type BattleConfig, type UpdateBattleConfig,
  scenarioBattleConfig, type ScenarioBattleConfig, type UpdateScenarioBattleConfig,
  gearDrops, type GearDrop, type InsertGearDrop, type UpdateGearDrop,
  missionConfig, type MissionConfig, type UpdateMissionConfig,
  activeMissions, type ActiveMission, type InsertActiveMission,
  missionEvents, type MissionEvent, type InsertMissionEvent,
  missionLevelLootTables, type MissionLevelLootTable, type InsertMissionLevelLootTable,
  scoringEntries, type ScoringEntry, type InsertScoringEntry,
  scenarios, type Scenario, type InsertScenario,
  scenarioExecutions, type ScenarioExecution, type InsertScenarioExecution,
  // Pool (Fishing Game) imports
  poolConfig, type PoolConfig, type InsertPoolConfig,
  poolRods, type PoolRod, type InsertPoolRod,
  poolBaits, type PoolBait, type InsertPoolBait,
  poolGear, type PoolGear, type InsertPoolGear,
  poolFish, type PoolFish, type InsertPoolFish,
  poolPlayerRods, type PoolPlayerRod, type InsertPoolPlayerRod,
  poolPlayerBaits, type PoolPlayerBait, type InsertPoolPlayerBait,
  poolPlayerGear, type PoolPlayerGear, type InsertPoolPlayerGear,
  poolCatches, type PoolCatch, type InsertPoolCatch,
  poolQuestTemplates, type PoolQuestTemplate, type InsertPoolQuestTemplate,
  poolDailyQuests, type PoolDailyQuest, type InsertPoolDailyQuest,
  poolCatchThumbnails, type PoolCatchThumbnail, type InsertPoolCatchThumbnail,
  poolPlayerFish, type PoolPlayerFish, type InsertPoolPlayerFish,
  // Seasons imports
  seasons, type Season, type InsertSeason,
  seasonPlayerScores, type SeasonPlayerScore, type InsertSeasonPlayerScore,
  seasonCharacterScores, type SeasonCharacterScore, type InsertSeasonCharacterScore,
  seasonFactionScores, type SeasonFactionScore, type InsertSeasonFactionScore,
  seasonScoreEvents, type SeasonScoreEvent, type InsertSeasonScoreEvent,
  // Tavern Games Configuration imports
  embersConfig, type EmbersConfig, type InsertEmbersConfig,
  chaseConfig, type ChaseConfig, type InsertChaseConfig,
  // Achievements System imports
  achievementCategories, type AchievementCategory, type InsertAchievementCategory, type UpdateAchievementCategory,
  achievements, type Achievement, type InsertAchievement, type UpdateAchievement,
  achievementLevels, type AchievementLevel, type InsertAchievementLevel, type UpdateAchievementLevel,
  userAchievements, type UserAchievement, type InsertUserAchievement,
  playerStats, type PlayerStats, type InsertPlayerStats,
  // Tower imports
  towerSettings, type TowerSettings, type InsertTowerSettings,
  towerLevels, type TowerLevel, type InsertTowerLevel,
  towerRuns, type TowerRun, type InsertTowerRun,
  // Gear Percentages Config imports
  gearPercentagesConfig, type GearPercentagesConfig, type InsertGearPercentagesConfig,
  // Chat imports
  chatMessages, type ChatMessage, type InsertChatMessage,
  // Share Config imports
  shareConfigs, type ShareConfig, type InsertShareConfig,
  // AI Chat Config imports
  aiChatConfig, type AiChatConfig, type InsertAiChatConfig,
  characterChatMessages, type CharacterChatMessage, type InsertCharacterChatMessage,
  // Character Conversations imports
  characterConversations, type CharacterConversation, type InsertCharacterConversation,
  // Character Events imports
  characterEvents, type CharacterEvent, type InsertCharacterEvent,
  characterEventSettings, type CharacterEventSettings, type InsertCharacterEventSettings,
  characterEventLogs, type CharacterEventLog, type InsertCharacterEventLog,
  type CharacterLogEntry,
  // Player Gear History imports
  playerGearHistory, type PlayerGearHistory, type InsertPlayerGearHistory,
  // Chat NPC imports
  chatNpcs, type ChatNpc, type InsertChatNpc,
  chatNpcConversations, type ChatNpcConversation, type InsertChatNpcConversation,
  // Site Settings imports
  siteSettings, type SiteSetting, type InsertSiteSetting,
  // Duels imports
  duelConfig, type DuelConfig, type InsertDuelConfig,
  duelQueue, type DuelQueue, type InsertDuelQueue,
  duels, type Duel, type InsertDuel,
  shoppeSettings, type ShoppeSettings, type InsertShoppeSettings,
  shoppeProducts, type ShoppeProduct, type InsertShoppeProduct, type UpdateShoppeProduct,
  notifications, type Notification, type InsertNotification, type UpdateNotification,
  playerNotifications, type PlayerNotification, type InsertPlayerNotification
} from "@shared/schema";
import { db, timedQuery } from "./db";
import { eq, or, like, ilike, desc, asc, sql, and, inArray, notExists, ne, isNotNull, gte, lte } from "drizzle-orm";
import { getGearKey, getGearName, getGearSection } from "@shared/gearUtils";
import { getCached, setCache, clearCache } from "./request-cache";

// modify the interface with any CRUD methods
// you might need
export interface IStorage {
  // Auth User methods (for authentication system)
  getAuthUsers(): Promise<AuthUser[]>;
  getAuthUser(id: number): Promise<AuthUser | undefined>;
  getAuthUserByEmail(email: string): Promise<AuthUser | undefined>;
  getUserStats(): Promise<{ total: number; byRole: Record<string, number> }>;
  createAuthUser(user: Omit<AuthUser, 'id'>): Promise<AuthUser>;
  updateAuthUser(id: number, updates: Partial<AuthUser>): Promise<AuthUser | undefined>;
  deleteAuthUser(id: number): Promise<boolean>;
  updateUserGold(userId: number, amount: number): Promise<AuthUser | undefined>;
  updateUserElement(userId: number, amount: number): Promise<AuthUser | undefined>;
  updateUserInfluence(userId: number, amount: number): Promise<AuthUser | undefined>;
  setActiveFisher(userId: number, characterId: number | null): Promise<void>;
  awardUserXp(userId: number, xpAmount: number): Promise<{ user: AuthUser; leveledUp: boolean; oldLevel: number; newLevel: number }>;
  
  // Character methods
  getCharacters(): Promise<Character[]>;
  getCharactersPaginated(options: { limit?: number; offset?: number; search?: string }): Promise<{ data: Character[]; total: number }>;
  getCharacter(id: number): Promise<Character | undefined>;
  createCharacter(character: InsertCharacter): Promise<Character>;
  updateCharacter(id: number, character: Partial<InsertCharacter>): Promise<Character | undefined>;
  deleteCharacter(id: number): Promise<boolean>;
  searchCharacters(query: string): Promise<Character[]>;
  
  // NPC methods
  getNpcs(): Promise<Npc[]>;
  getNpc(id: number): Promise<Npc | undefined>;
  createNpc(npc: InsertNpc): Promise<Npc>;
  updateNpc(id: number, npc: Partial<InsertNpc>): Promise<Npc | undefined>;
  deleteNpc(id: number): Promise<boolean>;
  searchNpcs(query: string): Promise<Npc[]>;
  
  // Ability methods
  getAbilities(): Promise<Ability[]>;
  getAbility(id: number): Promise<Ability | undefined>;
  getAbilitiesByIds(ids: number[]): Promise<Ability[]>;
  getAbilityWithEffects(id: number): Promise<{ ability: Ability, effects: AbilityEffect[] } | undefined>;
  getAbilitiesWithEffects(ids: number[]): Promise<Array<Ability & { effects: AbilityEffect[] }>>;
  createAbility(ability: InsertAbility): Promise<Ability>;
  updateAbility(id: number, ability: Partial<InsertAbility>): Promise<Ability | undefined>;
  deleteAbility(id: number): Promise<boolean>;
  searchAbilities(query: string): Promise<Ability[]>;
  getAbilitiesByClass(characterClass: string): Promise<Ability[]>;
  
  // Ability Effects methods
  getAbilityEffects(abilityId: number): Promise<AbilityEffect[]>;
  createAbilityEffect(effect: InsertAbilityEffect): Promise<AbilityEffect>;
  updateAbilityEffect(id: number, effect: Partial<InsertAbilityEffect>): Promise<AbilityEffect | undefined>;
  deleteAbilityEffect(id: number): Promise<boolean>;
  
  // Trait methods
  getTraits(): Promise<Trait[]>;
  getTrait(id: number): Promise<Trait | undefined>;
  getTraitsByIds(ids: number[]): Promise<Trait[]>;
  createTrait(trait: InsertTrait): Promise<Trait>;
  updateTrait(id: number, trait: Partial<InsertTrait>): Promise<Trait | undefined>;
  deleteTrait(id: number): Promise<boolean>;
  searchTraits(query: string): Promise<Trait[]>;
  
  // Character Traits methods
  getCharacterTraits(characterId: number): Promise<Trait[]>;
  addTraitToCharacter(characterId: number, traitId: number): Promise<CharacterTrait>;
  removeTraitFromCharacter(characterId: number, traitId: number): Promise<boolean>;
  
  // NPC Traits methods
  getNpcTraits(npcId: number): Promise<Trait[]>;
  addTraitToNpc(npcId: number, traitId: number): Promise<NpcTrait>;
  removeTraitFromNpc(npcId: number, traitId: number): Promise<boolean>;
  
  // Class methods
  getClasses(): Promise<Class[]>;
  getClass(id: number): Promise<Class | undefined>;
  createClass(classData: InsertClass): Promise<Class>;
  updateClass(id: number, classData: Partial<InsertClass>): Promise<Class | undefined>;
  deleteClass(id: number): Promise<boolean>;
  
  // Position methods
  getPositions(): Promise<Position[]>;
  getPosition(id: number): Promise<Position | undefined>;
  createPosition(positionData: InsertPosition): Promise<Position>;
  updatePosition(id: number, positionData: Partial<InsertPosition>): Promise<Position | undefined>;
  deletePosition(id: number): Promise<boolean>;
  
  // Team Roster methods
  getTeamRoster(userId: number): Promise<TeamRoster[]>;
  getTeamRosterByPosition(positionSlug: string): Promise<TeamRoster[]>;
  setTeamRosterSlot(userId: number, positionSlug: string, slotIndex: number, characterId: number | null): Promise<TeamRoster | undefined>;
  clearTeamRoster(userId: number): Promise<boolean>;
  getActiveRosterEntriesForCharacter(characterId: number): Promise<{ userId: number; positionSlug: string }[]>;
  
  // Reward methods
  getRewards(): Promise<Reward[]>;
  getReward(id: number): Promise<Reward | undefined>;
  createReward(reward: InsertReward): Promise<Reward>;
  updateReward(id: number, reward: Partial<InsertReward>): Promise<Reward | undefined>;
  deleteReward(id: number): Promise<boolean>;
  searchRewards(query: string): Promise<Reward[]>;
  getRewardsByType(type: string): Promise<Reward[]>;
  
  // Loot Table methods
  getLootTables(): Promise<LootTable[]>;
  getLootTable(id: number): Promise<LootTable | undefined>;
  createLootTable(lootTable: InsertLootTable): Promise<LootTable>;
  updateLootTable(id: number, lootTable: Partial<InsertLootTable>): Promise<LootTable | undefined>;
  deleteLootTable(id: number): Promise<boolean>;
  duplicateLootTable(id: number): Promise<LootTable | undefined>;
  searchLootTables(query: string): Promise<LootTable[]>;
  getLootTableWithRewards(id: number): Promise<{ lootTable: LootTable, rewards: (LootTableReward & { reward: Reward })[] } | undefined>;
  
  // Loot Table Rewards methods
  getLootTableRewards(tableId: number): Promise<(LootTableReward & { reward: Reward })[]>;
  addRewardToLootTable(data: InsertLootTableReward): Promise<LootTableReward>;
  updateLootTableReward(id: number, data: Partial<InsertLootTableReward>): Promise<LootTableReward | undefined>;
  removeRewardFromLootTable(id: number): Promise<boolean>;
  
  // Character-Assistant methods
  getCharacterAssistants(): Promise<CharacterAssistant[]>;
  getCharacterAssistant(characterId: number): Promise<CharacterAssistant | undefined>;
  setCharacterAssistant(characterId: number, assistantId: string | null): Promise<CharacterAssistant | undefined>;
  
  // Faction methods
  getFactions(): Promise<Faction[]>;
  getFaction(id: number): Promise<Faction | undefined>;
  createFaction(faction: InsertFaction): Promise<Faction>;
  updateFaction(id: number, faction: Partial<InsertFaction>): Promise<Faction | undefined>;
  deleteFaction(id: number): Promise<boolean>;
  searchFactions(query: string): Promise<Faction[]>;
  
  // Image methods
  getImages(): Promise<Image[]>;
  getImagesMetadata(): Promise<Omit<Image, 'imageData'>[]>;
  getImagesMetadataByCategory(category: string): Promise<Omit<Image, 'imageData'>[]>;
  getImage(id: number): Promise<Image | undefined>;
  getImagesByCategory(category: string): Promise<Image[]>;
  createImage(image: InsertImage): Promise<Image>;
  updateImage(id: number, image: Partial<InsertImage>): Promise<Image | undefined>;
  deleteImage(id: number): Promise<boolean>;
  searchImages(query: string): Promise<Image[]>;
  getImageByName(name: string): Promise<Image | undefined>;
  
  // Map Settings methods
  getMapSettings(): Promise<MapSettings | null>;
  updateMapSettings(settings: InsertMapSettings): Promise<MapSettings>;
  
  // Map Reveal Settings methods
  getMapRevealSettings(): Promise<MapRevealSettings | null>;
  updateMapRevealSettings(settings: Partial<InsertMapRevealSettings>): Promise<MapRevealSettings>;
  
  // RPG Page Settings methods
  getRpgPageSettings(): Promise<RpgPageSettings | null>;
  updateRpgPageSettings(settings: InsertRpgPageSettings): Promise<RpgPageSettings>;
  
  // Forge Page Settings methods
  getForgePageSettings(): Promise<{ id: number; imageId: number | null; craftingXpReward: number } | null>;
  updateForgePageSettings(data: { imageId?: number | null; craftingXpReward?: number }): Promise<{ id: number; imageId: number | null; craftingXpReward: number }>;
  
  // Player Recipe Book methods
  getPlayerRecipeBook(userId: number): Promise<PlayerRecipeBookEntry[]>;
  recordRecipeDiscovery(userId: number, recipeId: number): Promise<{ isNew: boolean }>;

  // Explore Branch methods
  getExploreBranches(): Promise<ExploreBranch[]>;
  getExploreBranch(id: number): Promise<ExploreBranch | undefined>;
  createExploreBranch(branch: InsertExploreBranch): Promise<ExploreBranch>;
  updateExploreBranch(id: number, branch: Partial<InsertExploreBranch>): Promise<ExploreBranch | undefined>;
  deleteExploreBranch(id: number): Promise<boolean>;
  getActiveExploreBranches(): Promise<ExploreBranch[]>;
  
  // Explore Option methods
  getExploreOptions(branchId: number): Promise<ExploreOption[]>;
  getExploreOption(id: number): Promise<ExploreOption | undefined>;
  createExploreOption(option: InsertExploreOption): Promise<ExploreOption>;
  updateExploreOption(id: number, option: Partial<InsertExploreOption>): Promise<ExploreOption | undefined>;
  deleteExploreOption(id: number): Promise<boolean>;
  
  // Explore Sub-Option methods
  getExploreSubOptions(optionId: number): Promise<ExploreSubOption[]>;
  getExploreSubOption(id: number): Promise<ExploreSubOption | undefined>;
  createExploreSubOption(subOption: InsertExploreSubOption): Promise<ExploreSubOption>;
  updateExploreSubOption(id: number, subOption: Partial<InsertExploreSubOption>): Promise<ExploreSubOption | undefined>;
  deleteExploreSubOption(id: number): Promise<boolean>;
  
  // Player Progress methods
  getPlayerProgress(characterId: number): Promise<PlayerProgress | undefined>;
  createPlayerProgress(data: InsertPlayerProgress): Promise<PlayerProgress>;
  ensurePlayerProgress(characterId: number): Promise<PlayerProgress>;
  
  // Tavern Game History methods
  createGameHistory(data: {
    userId: number;
    game: 'embers' | 'chase';
    anteBet: number;
    focusBet: number;
    payout: number;
    netProfit: number;
  }): Promise<void>;
  getTavernGameAnalytics(): Promise<{
    totalGoldBet: number;
    avgEmbersInitialBet: number;
    avgChaseInitialBet: number;
    totalWonByHouse: number;
  }>;
  
  // Stronghold methods
  getStronghold(userId: number): Promise<Stronghold | undefined>;
  getAllStrongholds(): Promise<Stronghold[]>;
  createStronghold(data: InsertStronghold): Promise<Stronghold>;
  updateStronghold(userId: number, updates: Partial<Stronghold>): Promise<Stronghold | undefined>;
  ensureStronghold(userId: number): Promise<Stronghold>;
  resetStronghold(userId: number): Promise<Stronghold>;
  
  // Stronghold Config methods
  getStrongholdConfig(): Promise<StrongholdConfig | null>;
  updateStrongholdConfig(config: Partial<StrongholdConfig>): Promise<StrongholdConfig>;
  
  // Stronghold Event Feed methods
  addStrongholdEvent(userId: number, eventType: string, message: string): Promise<StrongholdEventFeed>;
  getStrongholdEvents(userId: number, limit?: number): Promise<StrongholdEventFeed[]>;
  pruneStrongholdEvents(userId: number, maxMessages: number): Promise<void>;
  
  // Levels methods
  getLevels(): Promise<Level[]>;
  getLevel(id: number): Promise<Level | undefined>;
  getLevelByLevelNumber(level: number): Promise<Level | undefined>;
  updateLevel(id: number, xpNeeded: number): Promise<Level | undefined>;
  initializeLevels(): Promise<void>;
  
  // Gear Effects methods
  getGearEffects(section?: string, subsection?: string): Promise<GearEffect[]>;
  getGearEffect(id: number): Promise<GearEffect | undefined>;
  createGearEffect(data: InsertGearEffect): Promise<GearEffect>;
  updateGearEffect(id: number, data: UpdateGearEffect): Promise<GearEffect | undefined>;
  deleteGearEffect(id: number): Promise<void>;
  getGearEffectCounts(): Promise<Record<string, Record<string, number>>>;
  
  // Gear Drops methods
  getGearDrops(): Promise<GearDrop[]>;
  getGearDrop(id: number): Promise<GearDrop | undefined>;
  getGearDropById(id: number): Promise<GearDrop | undefined>;
  createGearDrop(data: InsertGearDrop): Promise<GearDrop>;
  updateGearDrop(id: number, data: UpdateGearDrop): Promise<GearDrop | undefined>;
  deleteGearDrop(id: number): Promise<boolean>;
  executeGearDrop(dropId: number, userId: number): Promise<InventoryItem>;
  
  // Gear Percentages Config methods
  getGearPercentagesConfig(section: string): Promise<GearPercentagesConfig | undefined>;
  getAllGearPercentagesConfigs(): Promise<GearPercentagesConfig[]>;
  saveGearPercentagesConfig(section: string, config: Omit<InsertGearPercentagesConfig, 'section'>): Promise<GearPercentagesConfig>;
  
  // LoreEngine - Event Categories methods
  getEventCategories(): Promise<any[]>;
  getEventCategory(id: number): Promise<any | undefined>;
  createEventCategory(data: any): Promise<any>;
  updateEventCategory(id: number, data: any): Promise<any | undefined>;
  deleteEventCategory(id: number): Promise<boolean>;
  
  // LoreEngine - Events methods
  getEvents(): Promise<any[]>;
  getEvent(id: number): Promise<any | undefined>;
  createEvent(data: any): Promise<any>;
  updateEvent(id: number, data: any): Promise<any | undefined>;
  deleteEvent(id: number): Promise<boolean>;
  getPublishedEventsForFeed(limit: number, offset: number): Promise<{ events: any[]; total: number }>;
  
  // LoreEngine - Map Pins methods
  getMapPins(): Promise<any[]>;
  getMapPin(id: number): Promise<any | undefined>;
  createMapPin(data: any): Promise<any>;
  updateMapPin(id: number, data: any): Promise<any | undefined>;
  deleteMapPin(id: number): Promise<boolean>;
  
  // LoreEngine - Locations methods
  getLocations(): Promise<any[]>;
  getLocation(id: number): Promise<any | undefined>;
  createLocation(data: any): Promise<any>;
  updateLocation(id: number, data: any): Promise<any | undefined>;
  deleteLocation(id: number): Promise<boolean>;
  
  // LoreEngine - Audit Logs methods
  createAuditLog(data: any): Promise<any>;
  getAuditLogs(filters?: { entityType?: string; entityId?: string }): Promise<any[]>;
  
  // Crafting Materials methods
  getAllCraftingMaterials(): Promise<CraftingMaterial[]>;
  getCraftingMaterialById(id: number): Promise<CraftingMaterial | undefined>;
  createCraftingMaterial(data: InsertCraftingMaterial): Promise<CraftingMaterial>;
  updateCraftingMaterial(id: number, data: Partial<InsertCraftingMaterial>): Promise<CraftingMaterial | undefined>;
  deleteCraftingMaterial(id: number): Promise<boolean>;
  getTomes(): Promise<CraftingMaterial[]>;
  
  // Treasure Set methods
  getAllTreasureSets(): Promise<TreasureSet[]>;
  getTreasureSetById(id: number): Promise<TreasureSet | undefined>;
  createTreasureSet(data: InsertTreasureSet): Promise<TreasureSet>;
  updateTreasureSet(id: number, data: Partial<InsertTreasureSet>): Promise<TreasureSet | undefined>;
  deleteTreasureSet(id: number): Promise<boolean>;

  // Treasure methods
  getAllTreasure(): Promise<Treasure[]>;
  getTreasureById(id: number): Promise<Treasure | undefined>;
  createTreasure(data: InsertTreasure): Promise<Treasure>;
  updateTreasure(id: number, data: Partial<InsertTreasure>): Promise<Treasure | undefined>;
  deleteTreasure(id: number): Promise<boolean>;
  getTreasureAnalytics(): Promise<Array<{
    id: number;
    name: string;
    thumbnailId: number | null;
    description: string | null;
    setId: number | null;
    setName: string | null;
    rarity: string;
    totalOwned: number;
  }>>;
  
  // Recipes methods
  getAllRecipes(): Promise<Recipe[]>;
  getRecipeById(id: number): Promise<Recipe | undefined>;
  createRecipe(data: InsertRecipe): Promise<Recipe>;
  updateRecipe(id: number, data: Partial<InsertRecipe>): Promise<Recipe | undefined>;
  deleteRecipe(id: number): Promise<boolean>;
  
  // Inventory methods
  getInventoryByUserId(userId: number): Promise<InventoryItem[]>;
  getInventoryItem(userId: number, itemType: string, itemId: number): Promise<InventoryItem | undefined>;
  getInventoryItemById(inventoryId: number): Promise<InventoryItem | undefined>;
  addInventoryItem(userId: number, itemType: string, itemId: number, quantity: number, gearPayload?: any): Promise<InventoryItem>;
  createInventoryItem(data: { userId: number; itemType: string; gearPayload: any; gearSource?: string; sourceDetails?: { sourceId?: number; sourceName?: string; additionalInfo?: string } }): Promise<InventoryItem>;
  removeInventoryItem(userId: number, itemType: string, itemId: number, quantity: number): Promise<boolean>;
  deleteInventoryItemById(userId: number, inventoryId: number): Promise<boolean>;
  updateInventoryItemQuantity(inventoryId: number, newQuantity: number): Promise<InventoryItem | undefined>;
  updateInventoryGearPayload(inventoryId: number, gearPayload: any): Promise<InventoryItem | undefined>;
  deleteGearByGearKey(gearKey: string): Promise<{ analyticsDeleted: boolean; inventoryDeletedCount: number }>;
  hasInventoryItems(userId: number, items: Array<{ itemType: string; itemId: number; quantity: number }>): Promise<boolean>;
  consumeInventoryItems(userId: number, items: Array<{ itemType: string; itemId: number; quantity: number }>): Promise<boolean>;
  hasInventoryItemsByIds(userId: number, items: Array<{ inventoryId: number; quantity: number }>): Promise<boolean>;
  consumeInventoryItemsByIds(userId: number, items: Array<{ inventoryId: number; quantity: number }>): Promise<boolean>;
  
  // Character Equipped Gear methods
  getCharacterEquippedGear(characterId: number): Promise<CharacterEquippedGear[]>;
  equipGear(characterId: number, slot: 'weapon' | 'armor' | 'item', inventoryId: number, userId: number): Promise<CharacterEquippedGear>;
  unequipGear(characterId: number, slot: 'weapon' | 'armor' | 'item'): Promise<boolean>;
  getAvailableGearForSlot(userId: number, slot: 'weapon' | 'armor' | 'item'): Promise<InventoryItem[]>;
  getCharacterWithGear(characterId: number): Promise<{ character: Character; equippedGear: CharacterEquippedGear[] }>;
  
  // Daily Rewards methods (legacy)
  getDailyRewardsConfig(): Promise<DailyRewardsConfig>;
  updateDailyRewardsConfig(data: Partial<InsertDailyRewardsConfig>): Promise<DailyRewardsConfig>;
  getUserDailyClaim(userId: number): Promise<UserDailyClaim | undefined>;
  createOrUpdateUserDailyClaim(userId: number, rewardSnapshot: any): Promise<UserDailyClaim>;
  
  // Daily Rewards Pool System (new)
  getDailyRewardsSettings(): Promise<DailyRewardsSettings>;
  updateDailyRewardsSettings(data: Partial<InsertDailyRewardsSettings>): Promise<DailyRewardsSettings>;
  getDailyRewardsPool(): Promise<Array<DailyRewardsPool & { reward: Reward | null; lootTable: LootTable | null }>>;
  createDailyRewardsPoolReward(data: InsertDailyRewardsPool): Promise<DailyRewardsPool>;
  updateDailyRewardsPoolReward(id: number, data: Partial<InsertDailyRewardsPool>): Promise<DailyRewardsPool | undefined>;
  deleteDailyRewardsPoolReward(id: number): Promise<boolean>;
  reorderDailyRewardsPool(orderedIds: number[]): Promise<void>;
  getCurrentReward(): Promise<Reward | undefined>;
  rotateToNextReward(): Promise<void>;
  rotateToNextRewardOptimized(currentIndex: number, poolLength: number): Promise<void>;
  
  // Battle Config methods (RPG Battles)
  getBattleConfig(): Promise<BattleConfig>;
  updateBattleConfig(data: Partial<UpdateBattleConfig>, userId?: number): Promise<BattleConfig>;
  
  // Scenario Battle Config methods (Team Battles/Scenarios)
  getScenarioBattleConfig(): Promise<ScenarioBattleConfig>;
  updateScenarioBattleConfig(data: Partial<UpdateScenarioBattleConfig>, userId?: number): Promise<ScenarioBattleConfig>;
  
  // Mission Config methods
  getMissionConfig(): Promise<MissionConfig>;
  updateMissionConfig(data: Partial<UpdateMissionConfig>, userId?: number): Promise<MissionConfig>;
  
  // Active Missions methods
  getActiveMissions(userId: number): Promise<ActiveMission[]>;
  getActiveMission(id: number): Promise<ActiveMission | undefined>;
  getActiveMissionByCharacter(characterId: number): Promise<ActiveMission | undefined>;
  createActiveMission(mission: InsertActiveMission): Promise<ActiveMission>;
  updateActiveMission(id: number, data: Partial<ActiveMission>): Promise<ActiveMission | undefined>;
  updateMissionProgress(id: number, data: { checkCount?: number; successCount?: number; lastCheckAt?: Date; accumulatedRewards?: any; currentHp?: number }): Promise<ActiveMission | undefined>;
  endMission(id: number, status: 'completed' | 'failed'): Promise<ActiveMission | undefined>;
  
  // Mission Events methods
  getMissionEvents(missionId: number, limit?: number): Promise<MissionEvent[]>;
  createMissionEvent(event: InsertMissionEvent): Promise<MissionEvent>;
  
  // Mission Level Loot Tables methods
  getMissionLevelLootTables(): Promise<MissionLevelLootTable[]>;
  getMissionLevelLootTable(level: number): Promise<MissionLevelLootTable | undefined>;
  upsertMissionLevelLootTable(level: number, lootTableId: number | null): Promise<MissionLevelLootTable>;
  initializeMissionLevelLootTables(defaultLootTableId: number | null): Promise<void>;
  
  // Admin Analytics methods
  getAdminAnalytics(): Promise<{
    characters: { admin: number; player: number; total: number };
    gear: { unique: number; possible: number };
    images: { total: number };
    locations: { visible: number };
    events: { published: number };
  }>;
  
  // Scoring Entries methods
  getScoringEntries(): Promise<ScoringEntry[]>;
  getScoringEntry(id: number): Promise<ScoringEntry | undefined>;
  createScoringEntry(entry: InsertScoringEntry): Promise<ScoringEntry>;
  updateScoringEntry(id: number, entry: Partial<InsertScoringEntry>): Promise<ScoringEntry | undefined>;
  deleteScoringEntry(id: number): Promise<boolean>;

  // Scenarios methods
  getScenarios(): Promise<Scenario[]>;
  getScenario(id: number): Promise<Scenario | undefined>;
  createScenario(scenario: InsertScenario): Promise<Scenario>;
  updateScenario(id: number, scenario: Partial<InsertScenario>): Promise<Scenario | undefined>;
  deleteScenario(id: number): Promise<boolean>;
  
  // Scenario Executions methods
  getScenarioExecutions(filters?: { 
    scenarioId?: number; 
    eventId?: number; 
    executionType?: 'test' | 'event';
    limit?: number;
  }): Promise<ScenarioExecution[]>;
  getScenarioExecutionsList(filters?: { 
    scenarioId?: number; 
    eventId?: number; 
    executionType?: 'test' | 'event';
    limit?: number;
    offset?: number;
  }): Promise<{
    id: number;
    scenarioId: number;
    eventId: number | null;
    seasonId: number | null;
    executionType: 'test' | 'event';
    isScored: boolean;
    executedAt: Date;
    executedById: number | null;
    summaryWinner: string | null;
    summaryTotalRounds: number | null;
    summaryMatchCount: number | null;
    summarySide1Points: number | null;
    summarySide2Points: number | null;
  }[]>;
  getScenarioExecution(id: number): Promise<ScenarioExecution | undefined>;
  createScenarioExecution(execution: InsertScenarioExecution): Promise<ScenarioExecution>;
  getScenarioExecutionsByScenario(scenarioId: number): Promise<ScenarioExecution[]>;
  getScenarioExecutionsByEvent(eventId: number): Promise<ScenarioExecution[]>;

  // ============================================
  // THE POOL - Fishing Game Methods
  // ============================================
  
  // Pool Config methods
  getPoolConfig(): Promise<PoolConfig[]>;
  getPoolConfigByKey(key: string): Promise<PoolConfig | undefined>;
  createPoolConfig(config: { key: string; value: string; description: string | null }): Promise<PoolConfig>;
  updatePoolConfig(key: string, value: string): Promise<PoolConfig | undefined>;
  
  // Pool Rods methods (Admin)
  getPoolRods(): Promise<PoolRod[]>;
  getPoolRod(id: number): Promise<PoolRod | undefined>;
  createPoolRod(rod: InsertPoolRod): Promise<PoolRod>;
  updatePoolRod(id: number, rod: Partial<InsertPoolRod>): Promise<PoolRod | undefined>;
  deletePoolRod(id: number): Promise<boolean>;
  
  // Pool Baits methods (Admin)
  getPoolBaits(): Promise<PoolBait[]>;
  getPoolBait(id: number): Promise<PoolBait | undefined>;
  createPoolBait(bait: InsertPoolBait): Promise<PoolBait>;
  updatePoolBait(id: number, bait: Partial<InsertPoolBait>): Promise<PoolBait | undefined>;
  deletePoolBait(id: number): Promise<boolean>;
  
  // Pool Gear methods (Admin)
  getPoolGear(): Promise<PoolGear[]>;
  getPoolGearItem(id: number): Promise<PoolGear | undefined>;
  createPoolGear(gear: InsertPoolGear): Promise<PoolGear>;
  updatePoolGear(id: number, gear: Partial<InsertPoolGear>): Promise<PoolGear | undefined>;
  deletePoolGear(id: number): Promise<boolean>;
  
  // Pool Fish methods (Admin)
  getPoolFish(): Promise<PoolFish[]>;
  getPoolFishItem(id: number): Promise<PoolFish | undefined>;
  createPoolFish(fish: InsertPoolFish): Promise<PoolFish>;
  updatePoolFish(id: number, fish: Partial<InsertPoolFish>): Promise<PoolFish | undefined>;
  deletePoolFish(id: number): Promise<boolean>;
  
  // Pool Quest Templates methods (Admin)
  getPoolQuestTemplates(): Promise<PoolQuestTemplate[]>;
  getPoolQuestTemplate(id: number): Promise<PoolQuestTemplate | undefined>;
  createPoolQuestTemplate(template: InsertPoolQuestTemplate): Promise<PoolQuestTemplate>;
  updatePoolQuestTemplate(id: number, template: Partial<InsertPoolQuestTemplate>): Promise<PoolQuestTemplate | undefined>;
  deletePoolQuestTemplate(id: number): Promise<boolean>;
  
  // Pool Player Rods methods
  getPlayerRods(playerId: number): Promise<PoolPlayerRod[]>;
  getPlayerRod(id: number): Promise<PoolPlayerRod | undefined>;
  addPlayerRod(data: InsertPoolPlayerRod): Promise<PoolPlayerRod>;
  equipPlayerRod(playerId: number, rodId: number): Promise<void>;
  upgradePlayerRod(id: number): Promise<PoolPlayerRod | undefined>;
  
  // Pool Player Baits methods
  getPlayerBaits(playerId: number): Promise<PoolPlayerBait[]>;
  updatePlayerBaitQuantity(playerId: number, baitId: number, delta: number): Promise<void>;
  getPlayerBait(id: number): Promise<PoolPlayerBait | undefined>;
  addPlayerBait(data: InsertPoolPlayerBait): Promise<PoolPlayerBait>;
  equipPlayerBait(playerId: number, baitId: number): Promise<void>;
  upgradePlayerBait(id: number): Promise<PoolPlayerBait | undefined>;
  
  // Pool Player Gear methods
  getPlayerPoolGear(playerId: number): Promise<PoolPlayerGear[]>;
  getPlayerPoolGearItem(id: number): Promise<PoolPlayerGear | undefined>;
  addPlayerPoolGear(data: InsertPoolPlayerGear): Promise<PoolPlayerGear>;
  equipPlayerPoolGear(playerId: number, gearId: number, slot: number): Promise<void>;
  unequipPlayerPoolGear(playerId: number, slot: number): Promise<void>;
  upgradePlayerPoolGear(id: number): Promise<PoolPlayerGear | undefined>;
  
  // Pool Catches methods
  getPoolCatches(playerId: number, limit?: number): Promise<PoolCatch[]>;
  createPoolCatch(data: InsertPoolCatch): Promise<PoolCatch>;
  
  // Pool Daily Quests methods
  getPlayerDailyQuests(playerId: number): Promise<PoolDailyQuest[]>;
  createPlayerDailyQuest(data: InsertPoolDailyQuest): Promise<PoolDailyQuest>;
  updateDailyQuestProgress(id: number, progress: number): Promise<PoolDailyQuest | undefined>;
  claimDailyQuest(id: number): Promise<PoolDailyQuest | undefined>;
  
  // Pool Player Fish Collection methods
  getPlayerFishCollection(playerId: number): Promise<PoolPlayerFish[]>;
  addOrUpdatePlayerFish(playerId: number, fishId: number): Promise<PoolPlayerFish>;
  
  // Pool Reward Distribution method
  grantFishingItemToPlayer(playerId: number, section: 'fish' | 'rods' | 'baits', itemId: number): Promise<void>;
  
  // Pool Leaderboard methods
  getPoolLeaderboard(sortBy: 'xp' | 'gold', limit?: number): Promise<AuthUser[]>;
  
  // Season methods
  getSeasons(): Promise<Season[]>;
  getSeason(id: number): Promise<Season | undefined>;
  getActiveSeason(): Promise<Season | undefined>;
  createSeason(data: InsertSeason): Promise<Season>;
  updateSeason(id: number, data: Partial<InsertSeason>): Promise<Season | undefined>;
  deleteSeason(id: number): Promise<boolean>;
  activateSeason(id: number): Promise<Season | undefined>;
  deactivateSeason(id: number): Promise<Season | undefined>;
  
  // Season Score methods
  getSeasonPlayerScores(seasonId: number): Promise<SeasonPlayerScore[]>;
  getSeasonPlayerScore(seasonId: number, playerId: number): Promise<SeasonPlayerScore | undefined>;
  getSeasonCharacterScores(seasonId: number): Promise<SeasonCharacterScore[]>;
  getSeasonCharacterScore(seasonId: number, characterId: number): Promise<SeasonCharacterScore | undefined>;
  getSeasonFactionScores(seasonId: number): Promise<SeasonFactionScore[]>;
  getSeasonFactionScore(seasonId: number, factionId: number): Promise<SeasonFactionScore | undefined>;
  
  // Season Score Event methods
  getSeasonScoreEvents(seasonId: number): Promise<SeasonScoreEvent[]>;
  getPlayerSeasonScoreEvents(seasonId: number, playerId: number): Promise<SeasonScoreEvent[]>;
  getCharacterScoreEventsAllSeasons(characterIds: number[]): Promise<SeasonScoreEvent[]>;
  createSeasonScoreEvent(data: InsertSeasonScoreEvent): Promise<SeasonScoreEvent>;
  
  // Season Score Update methods
  updateSeasonPlayerScore(seasonId: number, playerId: number, points: number): Promise<SeasonPlayerScore>;
  updateSeasonCharacterScore(seasonId: number, characterId: number, points: number): Promise<SeasonCharacterScore>;
  updateSeasonFactionScore(seasonId: number, factionId: number, points: number): Promise<SeasonFactionScore>;
  resetSeasonScores(seasonId: number): Promise<void>;
  
  // Roster helper for scoring
  getActiveRosterCharacterIds(playerId: number): Promise<number[]>;
  
  // Embers Configuration methods
  getEmbersConfig(): Promise<EmbersConfig | undefined>;
  updateEmbersConfig(data: Partial<InsertEmbersConfig>): Promise<EmbersConfig>;
  
  // Chase Configuration methods
  getChaseConfig(): Promise<ChaseConfig | undefined>;
  updateChaseConfig(data: Partial<InsertChaseConfig>): Promise<ChaseConfig>;
  
  // Achievement Categories methods
  getAchievementCategories(): Promise<AchievementCategory[]>;
  getAchievementCategory(id: number): Promise<AchievementCategory | undefined>;
  createAchievementCategory(data: InsertAchievementCategory): Promise<AchievementCategory>;
  updateAchievementCategory(id: number, data: UpdateAchievementCategory): Promise<AchievementCategory | undefined>;
  deleteAchievementCategory(id: number): Promise<boolean>;
  
  // Achievements methods
  getAchievements(): Promise<Achievement[]>;
  getAchievement(id: number): Promise<Achievement | undefined>;
  createAchievement(data: InsertAchievement): Promise<Achievement>;
  updateAchievement(id: number, data: UpdateAchievement): Promise<Achievement | undefined>;
  deleteAchievement(id: number): Promise<boolean>;
  
  // Achievement Levels methods
  getAchievementLevels(achievementId: number): Promise<AchievementLevel[]>;
  getAchievementLevel(id: number): Promise<AchievementLevel | undefined>;
  createAchievementLevel(data: InsertAchievementLevel): Promise<AchievementLevel>;
  updateAchievementLevel(id: number, data: UpdateAchievementLevel): Promise<AchievementLevel | undefined>;
  deleteAchievementLevel(id: number): Promise<boolean>;
  getAllAchievementLevels(): Promise<AchievementLevel[]>;
  
  // User Achievements methods
  getUserAchievements(userId: number): Promise<UserAchievement[]>;
  getUserAchievementByLevel(userId: number, achievementLevelId: number): Promise<UserAchievement | undefined>;
  awardAchievementLevel(userId: number, achievementLevelId: number): Promise<UserAchievement | undefined>;
  markAchievementRewardsClaimed(userId: number, achievementLevelId: number): Promise<UserAchievement | undefined>;
  getAchievementAnalytics(): Promise<{
    achievementId: number;
    achievementName: string;
    levelNumber: number;
    awardedCount: number;
    lastAwardedAt: Date | null;
    lastPlayerUsername: string | null;
  }[]>;
  
  // Player Stats methods
  getPlayerStats(userId: number): Promise<PlayerStats | undefined>;
  getOrCreatePlayerStats(userId: number): Promise<PlayerStats>;
  incrementPlayerStat(userId: number, statName: string, amount?: number): Promise<PlayerStats>;
  recordUserLogin(userId: number): Promise<{ daysLoggedIn: number; loginStreak: number; isNewDay: boolean }>;
  updatePlayerStats(userId: number, updates: Partial<PlayerStats>): Promise<PlayerStats | undefined>;
  
  // Tower Settings methods
  getTowerSettings(): Promise<TowerSettings | undefined>;
  updateTowerSettings(data: Partial<InsertTowerSettings>): Promise<TowerSettings>;
  
  // Tower Levels methods
  getTowerLevels(): Promise<TowerLevel[]>;
  getTowerLevel(levelNumber: number): Promise<TowerLevel | undefined>;
  getTowerLevelById(id: number): Promise<TowerLevel | undefined>;
  createTowerLevel(data: InsertTowerLevel): Promise<TowerLevel>;
  updateTowerLevel(id: number, data: Partial<InsertTowerLevel>): Promise<TowerLevel | undefined>;
  deleteTowerLevel(id: number): Promise<boolean>;
  
  // Tower Runs methods
  getTowerRuns(userId: number): Promise<TowerRun[]>;
  getActiveTowerRun(userId: number): Promise<TowerRun | undefined>;
  getTowerRun(id: number): Promise<TowerRun | undefined>;
  createTowerRun(data: InsertTowerRun): Promise<TowerRun>;
  updateTowerRun(id: number, data: Partial<InsertTowerRun>): Promise<TowerRun | undefined>;
  endTowerRun(id: number, status: 'death' | 'exit' | 'victory'): Promise<TowerRun | undefined>;

  // Chat methods
  getChatMessages(limit?: number): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  
  // Share Config methods
  getShareConfigs(): Promise<ShareConfig[]>;
  getShareConfigByFeature(feature: string): Promise<ShareConfig | undefined>;
  upsertShareConfig(data: InsertShareConfig): Promise<ShareConfig>;
  
  // AI Chat Config methods
  getAiChatConfig(): Promise<AiChatConfig | undefined>;
  updateAiChatConfig(data: Partial<InsertAiChatConfig>): Promise<AiChatConfig>;
  
  // Character Chat Message methods
  getCharacterChatMessages(characterId: number, userId: number, limit?: number): Promise<CharacterChatMessage[]>;
  createCharacterChatMessage(message: InsertCharacterChatMessage): Promise<CharacterChatMessage>;
  clearCharacterChatMessages(characterId: number, userId: number): Promise<void>;
  
  // Character Conversation methods (OpenAI Conversations API)
  getCharacterConversations(characterId: number, userId: number): Promise<CharacterConversation[]>;
  getCharacterConversation(id: number): Promise<CharacterConversation | undefined>;
  getCharacterConversationByOpenAIId(openaiConversationId: string): Promise<CharacterConversation | undefined>;
  getActiveCharacterConversation(characterId: number, userId: number): Promise<CharacterConversation | undefined>;
  createCharacterConversation(data: InsertCharacterConversation): Promise<CharacterConversation>;
  updateCharacterConversation(id: number, data: Partial<CharacterConversation>): Promise<CharacterConversation | undefined>;
  archiveCharacterConversation(id: number): Promise<CharacterConversation | undefined>;
  deleteCharacterConversation(id: number): Promise<boolean>;
  
  // Character Events methods
  getCharacterEvents(): Promise<CharacterEvent[]>;
  getCharacterEvent(id: number): Promise<CharacterEvent | undefined>;
  getActiveCharacterEvents(): Promise<CharacterEvent[]>;
  createCharacterEvent(event: InsertCharacterEvent): Promise<CharacterEvent>;
  updateCharacterEvent(id: number, event: Partial<InsertCharacterEvent>): Promise<CharacterEvent | undefined>;
  deleteCharacterEvent(id: number): Promise<boolean>;
  
  // Character Event Settings methods
  getCharacterEventSettings(): Promise<CharacterEventSettings | undefined>;
  updateCharacterEventSettings(data: Partial<InsertCharacterEventSettings>): Promise<CharacterEventSettings>;
  
  // Character Event Logs methods
  getCharacterEventLogs(characterId: number, limit?: number): Promise<CharacterEventLog[]>;
  createCharacterEventLog(log: InsertCharacterEventLog): Promise<CharacterEventLog>;
  getAllCharacterEventLogs(limit?: number): Promise<CharacterEventLog[]>;
  getCharacterEventLogsByDateRange(startDate: Date, endDate?: Date): Promise<CharacterEventLog[]>;
  getCharacterScoringLog(characterId: number, seasonId?: number | null): Promise<CharacterLogEntry[]>;
  getCharacterScoringLogPaginated(characterId: number, options: { seasonId?: number | null; limit?: number; offset?: number }): Promise<{ data: CharacterLogEntry[]; total: number }>;
  
  // Player Gear History methods
  createPlayerGearHistory(entry: InsertPlayerGearHistory): Promise<PlayerGearHistory>;
  getPlayerGearHistory(userId: number, limit?: number): Promise<PlayerGearHistory[]>;
  getPlayerGearLeaderboard(): Promise<{ userId: number; username: string; totalGear: number; portrait: string | null }[]>;
  
  // Chat NPC methods (NPCs with custom system prompts for chat)
  getChatNpcs(): Promise<ChatNpc[]>;
  getChatNpc(id: number): Promise<ChatNpc | undefined>;
  getChatNpcByName(name: string): Promise<ChatNpc | undefined>;
  getActiveChatNpcs(): Promise<ChatNpc[]>;
  createChatNpc(npc: InsertChatNpc): Promise<ChatNpc>;
  updateChatNpc(id: number, npc: Partial<InsertChatNpc>): Promise<ChatNpc | undefined>;
  deleteChatNpc(id: number): Promise<boolean>;
  
  // Chat NPC Conversation methods
  getChatNpcConversations(npcId: number, userId: number): Promise<ChatNpcConversation[]>;
  getChatNpcConversation(id: number): Promise<ChatNpcConversation | undefined>;
  getChatNpcConversationByOpenAIId(openaiConversationId: string): Promise<ChatNpcConversation | undefined>;
  getActiveChatNpcConversation(npcId: number, userId: number): Promise<ChatNpcConversation | undefined>;
  createChatNpcConversation(data: InsertChatNpcConversation): Promise<ChatNpcConversation>;
  updateChatNpcConversation(id: number, data: Partial<ChatNpcConversation>): Promise<ChatNpcConversation | undefined>;
  deleteChatNpcConversation(id: number): Promise<boolean>;
  
  // Site Settings methods
  getSiteSetting(key: string): Promise<SiteSetting | undefined>;
  upsertSiteSetting(key: string, value: string | null): Promise<SiteSetting>;
  
  // Duels methods
  getDuelConfig(): Promise<DuelConfig | undefined>;
  updateDuelConfig(config: Partial<InsertDuelConfig>): Promise<DuelConfig>;
  getDuelQueue(): Promise<DuelQueue[]>;
  getDuelQueueEntry(userId: number): Promise<DuelQueue | undefined>;
  getFirstQueuedOpponent(excludeUserId: number): Promise<DuelQueue | undefined>;
  addToQueue(entry: InsertDuelQueue): Promise<DuelQueue>;
  removeFromQueue(userId: number): Promise<boolean>;
  getDuel(id: number): Promise<Duel | undefined>;
  getDuelsForUser(userId: number): Promise<Duel[]>;
  getPendingDuelsForUser(userId: number): Promise<Duel[]>;
  createDuel(duel: InsertDuel): Promise<Duel>;
  updateDuel(id: number, updates: Partial<Duel>): Promise<Duel | undefined>;
  markDuelViewed(duelId: number, playerId: number): Promise<Duel | undefined>;
  
  // Shoppe methods
  getShoppeSettings(): Promise<ShoppeSettings | undefined>;
  updateShoppeSettings(settings: Partial<InsertShoppeSettings>): Promise<ShoppeSettings>;
  
  // Shoppe Products (dynamic) methods
  getShoppeProducts(): Promise<ShoppeProduct[]>;
  getActiveShoppeProducts(): Promise<ShoppeProduct[]>;
  getShoppeProduct(id: number): Promise<ShoppeProduct | undefined>;
  createShoppeProduct(data: InsertShoppeProduct): Promise<ShoppeProduct>;
  updateShoppeProduct(id: number, data: UpdateShoppeProduct): Promise<ShoppeProduct | undefined>;
  deleteShoppeProduct(id: number): Promise<boolean>;
  
  // Notifications methods
  getAllNotifications(): Promise<Notification[]>;
  getNotification(id: number): Promise<Notification | undefined>;
  createNotification(data: InsertNotification): Promise<Notification>;
  updateNotification(id: number, data: UpdateNotification): Promise<Notification | undefined>;
  deleteNotification(id: number): Promise<boolean>;
  getPlayerNotifications(userId: number, options?: { limit?: number; offset?: number; includeDismissed?: boolean }): Promise<(PlayerNotification & { notification: Notification })[]>;
  getPlayerNotificationCount(userId: number): Promise<number>;
  getPlayerNotificationCountAll(userId: number): Promise<number>;
  dismissPlayerNotification(userId: number, notificationId: number): Promise<boolean>;
  markPlayerNotificationRead(userId: number, notificationId: number): Promise<boolean>;
  distributeNotification(notificationId: number): Promise<number>;
  distributeNotificationToUsers(notificationId: number, userIds: number[]): Promise<number>;
}

export class DatabaseStorage implements IStorage {
  // Auth User methods
  async getAuthUsers(): Promise<AuthUser[]> {
    return await db.select().from(authUsers);
  }

  async getUserStats(): Promise<{ total: number; byRole: Record<string, number> }> {
    const users = await db.select({ role: authUsers.role }).from(authUsers);
    const byRole: Record<string, number> = {};
    for (const user of users) {
      byRole[user.role] = (byRole[user.role] || 0) + 1;
    }
    return { total: users.length, byRole };
  }

  async getAuthUser(id: number): Promise<AuthUser | undefined> {
    const [user] = await db.select().from(authUsers).where(eq(authUsers.id, id));
    return user;
  }

  async getAuthUserByEmail(email: string): Promise<AuthUser | undefined> {
    const [user] = await db.select().from(authUsers).where(eq(authUsers.email, email));
    return user;
  }

  async createAuthUser(user: Omit<AuthUser, 'id'>): Promise<AuthUser> {
    const [authUser] = await db
      .insert(authUsers)
      .values(user)
      .returning();
    return authUser;
  }

  async updateAuthUser(id: number, updates: Partial<AuthUser>): Promise<AuthUser | undefined> {
    const [user] = await db
      .update(authUsers)
      .set(updates)
      .where(eq(authUsers.id, id))
      .returning();
    return user;
  }

  async deleteAuthUser(id: number): Promise<boolean> {
    // Anonymize audit logs by setting user_id to NULL before deleting user
    await db
      .update(auditLogs)
      .set({ userId: null })
      .where(eq(auditLogs.userId, id));
    
    const result = await db
      .delete(authUsers)
      .where(eq(authUsers.id, id))
      .returning();
    return result.length > 0;
  }

  async updateUserGold(userId: number, amount: number): Promise<AuthUser | undefined> {
    // Atomic update using SQL increment (1 query instead of 2)
    const [updated] = await db
      .update(authUsers)
      .set({ gold: sql`COALESCE(${authUsers.gold}, 0) + ${amount}` })
      .where(eq(authUsers.id, userId))
      .returning();
    return updated;
  }

  async updateUserElement(userId: number, amount: number): Promise<AuthUser | undefined> {
    // Atomic update using SQL increment (1 query instead of 2)
    const [updated] = await db
      .update(authUsers)
      .set({ element: sql`COALESCE(${authUsers.element}, 0) + ${amount}` })
      .where(eq(authUsers.id, userId))
      .returning();
    return updated;
  }

  async updateUserInfluence(userId: number, amount: number): Promise<AuthUser | undefined> {
    // Atomic update using SQL increment (1 query instead of 2)
    const [updated] = await db
      .update(authUsers)
      .set({ influence: sql`COALESCE(${authUsers.influence}, 0) + ${amount}` })
      .where(eq(authUsers.id, userId))
      .returning();
    return updated;
  }

  async setActiveFisher(userId: number, characterId: number | null): Promise<void> {
    await db
      .update(authUsers)
      .set({ activeFisherCharacterId: characterId })
      .where(eq(authUsers.id, userId));
  }

  async awardUserXp(userId: number, xpAmount: number): Promise<{ user: AuthUser; leveledUp: boolean; oldLevel: number; newLevel: number }> {
    // Get current user
    const currentUser = await this.getAuthUser(userId);
    if (!currentUser) {
      throw new Error(`User ${userId} not found`);
    }

    const oldLevel = currentUser.level;
    const oldXp = currentUser.xp || 0;
    const newXp = oldXp + xpAmount;

    // Calculate new level based on XP
    const { calculateUserLevel } = await import('./levelUtils');
    const newLevel = await calculateUserLevel(newXp);

    // Update user with new XP and level
    const updatedUser = await this.updateAuthUser(userId, {
      xp: newXp,
      level: newLevel,
    });

    if (!updatedUser) {
      throw new Error(`Failed to update user ${userId}`);
    }

    const leveledUp = newLevel > oldLevel;

    return {
      user: updatedUser,
      leveledUp,
      oldLevel,
      newLevel,
    };
  }

  // Character methods
  async getCharacters(): Promise<Character[]> {
    const characterList = await timedQuery(
      () => db.select().from(characters),
      "SELECT * FROM characters"
    );
    
    // Process each character to ensure abilities are arrays
    return characterList.map(character => {
      // Ensure abilities is an array
      if (!Array.isArray(character.abilities)) {
        try {
          if (typeof character.abilities === 'string') {
            character.abilities = JSON.parse(character.abilities);
          } else if (character.abilities === null) {
            character.abilities = [];
          } else if (typeof character.abilities === 'object' && !Array.isArray(character.abilities)) {
            character.abilities = Object.values(character.abilities);
          }
        } catch (e) {
          console.error(`Error processing abilities for character ${character.id}:`, e);
          character.abilities = [];
        }
        
        // Final check
        if (!Array.isArray(character.abilities)) {
          character.abilities = [];
        }
      }
      
      // Same for traits
      if (!Array.isArray(character.traits)) {
        try {
          if (typeof character.traits === 'string') {
            character.traits = JSON.parse(character.traits);
          } else if (character.traits === null) {
            character.traits = [];
          } else if (typeof character.traits === 'object' && !Array.isArray(character.traits)) {
            character.traits = Object.values(character.traits);
          }
        } catch (e) {
          console.error(`Error processing traits for character ${character.id}:`, e);
          character.traits = [];
        }
        
        // Final check
        if (!Array.isArray(character.traits)) {
          character.traits = [];
        }
      }
      
      return character;
    });
  }

  async getCharactersPaginated(options: { limit?: number; offset?: number; search?: string }): Promise<{ data: Character[]; total: number }> {
    const { limit = 50, offset = 0, search } = options;
    
    // Build base query conditions
    const conditions = search 
      ? or(
          ilike(characters.name, `%${search}%`),
          ilike(characters.characterClass, `%${search}%`)
        )
      : undefined;
    
    // Get total count
    const countResult = await db.select({ count: sql<number>`count(*)` })
      .from(characters)
      .where(conditions);
    const total = Number(countResult[0]?.count || 0);
    
    // Get paginated data
    let query = db.select().from(characters);
    if (conditions) {
      query = query.where(conditions) as typeof query;
    }
    const characterList = await query
      .orderBy(characters.id)
      .limit(limit)
      .offset(offset);
    
    // Process each character to ensure abilities are arrays
    const data = characterList.map(character => {
      if (!Array.isArray(character.abilities)) {
        try {
          if (typeof character.abilities === 'string') {
            character.abilities = JSON.parse(character.abilities);
          } else if (character.abilities === null) {
            character.abilities = [];
          } else if (typeof character.abilities === 'object' && !Array.isArray(character.abilities)) {
            character.abilities = Object.values(character.abilities);
          }
        } catch (e) {
          character.abilities = [];
        }
        if (!Array.isArray(character.abilities)) {
          character.abilities = [];
        }
      }
      
      if (!Array.isArray(character.traits)) {
        try {
          if (typeof character.traits === 'string') {
            character.traits = JSON.parse(character.traits);
          } else if (character.traits === null) {
            character.traits = [];
          } else if (typeof character.traits === 'object' && !Array.isArray(character.traits)) {
            character.traits = Object.values(character.traits);
          }
        } catch (e) {
          character.traits = [];
        }
        if (!Array.isArray(character.traits)) {
          character.traits = [];
        }
      }
      
      return character;
    });
    
    return { data, total };
  }

  async getCharacter(id: number): Promise<Character | undefined> {
    const [character] = await db.select().from(characters).where(eq(characters.id, id));
    
    if (character) {
      console.log(`DB retrieved character ${id} with abilities type: ${typeof character.abilities}`);
      console.log(`Raw abilities data:`, character.abilities);
      
      // If it's not an array, try to fix it here
      if (!Array.isArray(character.abilities)) {
        console.log(`Converting abilities from ${typeof character.abilities} to array`);
        
        try {
          // Handle different types that might come from the DB
          if (typeof character.abilities === 'string') {
            // Try to parse it as JSON if it's a string
            character.abilities = JSON.parse(character.abilities);
          } 
          else if (character.abilities === null) {
            character.abilities = [];
          }
          // Handle PostgreSQL JSON object that might not be an array
          else if (typeof character.abilities === 'object') {
            // Convert object keys to array if needed
            if (!Array.isArray(character.abilities)) {
              character.abilities = Object.values(character.abilities);
            }
          }
        } catch (e) {
          console.error("Error processing abilities:", e);
          character.abilities = [];
        }
        
        // Final check to ensure abilities is an array
        if (!Array.isArray(character.abilities)) {
          character.abilities = [];
        }
      }
      
      console.log(`Final character abilities: ${JSON.stringify(character.abilities)}`);
    }
    
    return character;
  }

  async createCharacter(character: InsertCharacter): Promise<Character> {
    const [newCharacter] = await db
      .insert(characters)
      .values(character)
      .returning();
    return newCharacter;
  }

  async updateCharacter(id: number, characterUpdate: Partial<InsertCharacter>): Promise<Character | undefined> {
    // Make sure we handle abilities properly
    const updatedData = {
      ...characterUpdate,
      // Ensure abilities is an array if present
      abilities: characterUpdate.abilities !== undefined
        ? Array.isArray(characterUpdate.abilities) 
          ? characterUpdate.abilities 
          : []
        : undefined, // don't update if not provided
      // Ensure traits is an array if present
      traits: characterUpdate.traits !== undefined
        ? Array.isArray(characterUpdate.traits) 
          ? characterUpdate.traits 
          : []
        : undefined // don't update if not provided
    };
    
    console.log("Updating character with data:", JSON.stringify(updatedData));
    
    const [updatedCharacter] = await db
      .update(characters)
      .set(updatedData)
      .where(eq(characters.id, id))
      .returning();
    
    console.log("Character after update:", JSON.stringify(updatedCharacter));
    
    return updatedCharacter;
  }

  async deleteCharacter(id: number): Promise<boolean> {
    // Delete all related records before deleting the character
    
    // Delete rpg_battle_state records
    await db
      .delete(rpgBattleState)
      .where(eq(rpgBattleState.playerCharacterId, id));
    
    // Get all active missions for this character to delete their events
    const missions = await db
      .select({ id: activeMissions.id })
      .from(activeMissions)
      .where(eq(activeMissions.characterId, id));
    
    // Delete mission_events for each mission
    for (const mission of missions) {
      await db
        .delete(missionEvents)
        .where(eq(missionEvents.missionId, mission.id));
    }
    
    // Delete active_missions records
    await db
      .delete(activeMissions)
      .where(eq(activeMissions.characterId, id));
    
    // Delete team_roster records
    await db
      .delete(teamRoster)
      .where(eq(teamRoster.characterId, id));
    
    // Delete character_conversations records
    await db
      .delete(characterConversations)
      .where(eq(characterConversations.characterId, id));
    
    // Delete character_event_logs records
    await db
      .delete(characterEventLogs)
      .where(eq(characterEventLogs.characterId, id));
    
    // Then delete the character
    const result = await db
      .delete(characters)
      .where(eq(characters.id, id))
      .returning({ id: characters.id });
    
    return result.length > 0;
  }

  async searchCharacters(query: string): Promise<Character[]> {
    if (!query) {
      return await this.getCharacters();
    }
    
    const searchPattern = `%${query.toLowerCase()}%`;
    
    return await db
      .select()
      .from(characters)
      .where(
        or(
          like(characters.name, searchPattern),
          like(characters.race, searchPattern),
          like(characters.class, searchPattern),
          like(characters.faction, searchPattern)
        )
      );
  }
  
  // NPC methods
  async getNpcs(): Promise<Npc[]> {
    const allNpcs = await db.select().from(npcs);
    
    // Process abilities to ensure they're always arrays
    return allNpcs.map(npc => {
      // Ensure abilities is always an array
      if (!Array.isArray(npc.abilities)) {
        try {
          if (typeof npc.abilities === 'string') {
            npc.abilities = JSON.parse(npc.abilities);
          } else if (npc.abilities === null) {
            npc.abilities = [];
          } else if (typeof npc.abilities === 'object') {
            npc.abilities = Object.values(npc.abilities);
          }
        } catch (e) {
          console.error(`Error processing abilities for NPC ${npc.id}:`, e);
          npc.abilities = [];
        }
        
        // Final check
        if (!Array.isArray(npc.abilities)) {
          npc.abilities = [];
        }
      }
      
      // Ensure traits is always an array
      if (!Array.isArray(npc.traits)) {
        try {
          if (typeof npc.traits === 'string') {
            npc.traits = JSON.parse(npc.traits);
          } else if (npc.traits === null) {
            npc.traits = [];
          } else if (typeof npc.traits === 'object') {
            npc.traits = Object.values(npc.traits);
          }
        } catch (e) {
          console.error(`Error processing traits for NPC ${npc.id}:`, e);
          npc.traits = [];
        }
        
        // Final check
        if (!Array.isArray(npc.traits)) {
          npc.traits = [];
        }
      }
      
      return npc;
    });
  }

  async getNpc(id: number): Promise<Npc | undefined> {
    const [npc] = await db.select().from(npcs).where(eq(npcs.id, id));
    
    if (npc) {
      console.log(`DB retrieved NPC ${id} with abilities type: ${typeof npc.abilities}`);
      
      // If it's not an array, try to fix it here
      if (!Array.isArray(npc.abilities)) {
        console.log(`Converting abilities from ${typeof npc.abilities} to array`);
        
        try {
          // Handle different types that might come from the DB
          if (typeof npc.abilities === 'string') {
            // Try to parse it as JSON if it's a string
            npc.abilities = JSON.parse(npc.abilities);
          } 
          else if (npc.abilities === null) {
            npc.abilities = [];
          }
          // Handle PostgreSQL JSON object that might not be an array
          else if (typeof npc.abilities === 'object') {
            // Convert object keys to array if needed
            if (!Array.isArray(npc.abilities)) {
              npc.abilities = Object.values(npc.abilities);
            }
          }
        } catch (e) {
          console.error("Error parsing NPC abilities:", e);
          npc.abilities = [];
        }
        
        // Final check
        if (!Array.isArray(npc.abilities)) {
          console.log("Still not an array after conversion, defaulting to empty array");
          npc.abilities = [];
        }
      }
      
      // Do the same for traits
      if (!Array.isArray(npc.traits)) {
        try {
          if (typeof npc.traits === 'string') {
            npc.traits = JSON.parse(npc.traits);
          } else if (npc.traits === null) {
            npc.traits = [];
          } else if (typeof npc.traits === 'object') {
            npc.traits = Object.values(npc.traits);
          }
        } catch (e) {
          console.error("Error parsing NPC traits:", e);
          npc.traits = [];
        }
        
        if (!Array.isArray(npc.traits)) {
          npc.traits = [];
        }
      }
    }
    
    return npc;
  }

  async createNpc(npc: InsertNpc): Promise<Npc> {
    const [newNpc] = await db
      .insert(npcs)
      .values(npc)
      .returning();
    
    return newNpc;
  }

  async updateNpc(id: number, npcUpdate: Partial<InsertNpc>): Promise<Npc | undefined> {
    // Ensure arrays are properly handled
    const updatedData = {
      ...npcUpdate,
      // Ensure abilities is an array if present
      abilities: npcUpdate.abilities !== undefined
        ? Array.isArray(npcUpdate.abilities) 
          ? npcUpdate.abilities 
          : []
        : undefined, // don't update if not provided
      // Ensure traits is an array if present
      traits: npcUpdate.traits !== undefined
        ? Array.isArray(npcUpdate.traits) 
          ? npcUpdate.traits 
          : []
        : undefined // don't update if not provided
    };
    
    console.log("Updating NPC with data:", JSON.stringify(updatedData));
    
    const [updatedNpc] = await db
      .update(npcs)
      .set(updatedData)
      .where(eq(npcs.id, id))
      .returning();
    
    return updatedNpc;
  }

  async deleteNpc(id: number): Promise<boolean> {
    const result = await db
      .delete(npcs)
      .where(eq(npcs.id, id))
      .returning({ id: npcs.id });
    
    return result.length > 0;
  }

  async searchNpcs(query: string): Promise<Npc[]> {
    if (!query) {
      return await this.getNpcs();
    }
    
    const searchPattern = `%${query.toLowerCase()}%`;
    
    return await db
      .select()
      .from(npcs)
      .where(
        or(
          like(npcs.name, searchPattern),
          like(npcs.race, searchPattern),
          like(npcs.class, searchPattern),
          like(npcs.faction, searchPattern)
        )
      );
  }
  
  // Ability methods
  async getAbilities(): Promise<Ability[]> {
    const cacheKey = 'abilities:all';
    const cached = getCached(cacheKey, 2000); // 2 second TTL for request deduplication
    if (cached) return cached;
    
    const result = await db.select().from(abilities);
    setCache(cacheKey, result);
    return result;
  }

  async getAbility(id: number): Promise<Ability | undefined> {
    const [ability] = await db
      .select()
      .from(abilities)
      .where(eq(abilities.id, id));
    return ability;
  }

  async getAbilitiesByIds(ids: number[]): Promise<Ability[]> {
    if (ids.length === 0) return [];
    return await db
      .select()
      .from(abilities)
      .where(inArray(abilities.id, ids));
  }
  
  async getAbilityWithEffects(id: number): Promise<{ ability: Ability, effects: AbilityEffect[] } | undefined> {
    const ability = await this.getAbility(id);
    if (!ability) return undefined;
    
    const effects = await this.getAbilityEffects(id);
    
    return {
      ability,
      effects
    };
  }
  
  async getAbilitiesWithEffects(ids: number[]): Promise<Array<Ability & { effects: AbilityEffect[] }>> {
    if (ids.length === 0) return [];
    
    const abilitiesList = await this.getAbilitiesByIds(ids);
    
    const abilitiesWithEffects = await Promise.all(
      abilitiesList.map(async (ability) => {
        const effects = await this.getAbilityEffects(ability.id);
        return {
          ...ability,
          effects
        };
      })
    );
    
    return abilitiesWithEffects;
  }
  
  async createAbility(ability: InsertAbility): Promise<Ability> {
    const [newAbility] = await db
      .insert(abilities)
      .values(ability)
      .returning();
    clearCache('abilities:'); // Invalidate abilities cache
    return newAbility;
  }
  
  async updateAbility(id: number, abilityUpdate: Partial<InsertAbility>): Promise<Ability | undefined> {
    const [updatedAbility] = await db
      .update(abilities)
      .set(abilityUpdate)
      .where(eq(abilities.id, id))
      .returning();
    
    clearCache('abilities:'); // Invalidate abilities cache
    return updatedAbility;
  }
  
  async deleteAbility(id: number): Promise<boolean> {
    // This will cascade delete related effects due to the foreign key constraint
    const result = await db
      .delete(abilities)
      .where(eq(abilities.id, id))
      .returning({ id: abilities.id });
    
    clearCache('abilities:'); // Invalidate abilities cache
    return result.length > 0;
  }
  
  async searchAbilities(query: string): Promise<Ability[]> {
    if (!query) {
      return await this.getAbilities();
    }
    
    const searchPattern = `%${query.toLowerCase()}%`;
    
    return await db
      .select()
      .from(abilities)
      .where(
        or(
          like(sql`lower(${abilities.name})`, searchPattern),
          like(sql`lower(${abilities.description})`, searchPattern)
        )
      );
  }
  
  async getAbilitiesByClass(characterClass: string): Promise<Ability[]> {
    // Find abilities that include the given class in their allowedClasses JSON array
    try {
      // Normalize the character class (lowercase for case-insensitive matching)
      const normalizedClass = characterClass.trim().toLowerCase();
      console.log(`Looking for abilities for class: ${normalizedClass}`);
      
      // Use case-insensitive matching by checking if any element in the JSON array
      // matches the class when both are lowercased
      const result = await db
        .select()
        .from(abilities)
        .where(sql`EXISTS (
          SELECT 1 FROM jsonb_array_elements_text(${abilities.allowedClasses}::jsonb) AS elem
          WHERE LOWER(elem) = ${normalizedClass}
        )`);
      
      console.log(`Found ${result.length} abilities for class ${normalizedClass}`);
      return result;
    } catch (error) {
      console.error("Error fetching abilities by class:", error);
      return [];
    }
  }
  
  // Ability Effects methods
  async getAbilityEffects(abilityId: number): Promise<AbilityEffect[]> {
    return await db
      .select()
      .from(abilityEffects)
      .where(eq(abilityEffects.abilityId, abilityId));
  }
  
  async createAbilityEffect(effect: InsertAbilityEffect): Promise<AbilityEffect> {
    const [newEffect] = await db
      .insert(abilityEffects)
      .values(effect)
      .returning();
    return newEffect;
  }
  
  async updateAbilityEffect(id: number, effectUpdate: Partial<InsertAbilityEffect>): Promise<AbilityEffect | undefined> {
    const [updatedEffect] = await db
      .update(abilityEffects)
      .set(effectUpdate)
      .where(eq(abilityEffects.id, id))
      .returning();
    
    return updatedEffect;
  }
  
  async deleteAbilityEffect(id: number): Promise<boolean> {
    const result = await db
      .delete(abilityEffects)
      .where(eq(abilityEffects.id, id))
      .returning({ id: abilityEffects.id });
    
    return result.length > 0;
  }
  
  // Trait methods
  async getTraits(): Promise<Trait[]> {
    const cacheKey = 'traits:all';
    const cached = getCached(cacheKey, 2000); // 2 second TTL for request deduplication
    if (cached) return cached;
    
    const result = await db.select().from(traits);
    setCache(cacheKey, result);
    return result;
  }

  async getTrait(id: number): Promise<Trait | undefined> {
    const [trait] = await db
      .select()
      .from(traits)
      .where(eq(traits.id, id));
    return trait;
  }

  async getTraitsByIds(ids: number[]): Promise<Trait[]> {
    if (ids.length === 0) return [];
    return await db
      .select()
      .from(traits)
      .where(inArray(traits.id, ids));
  }

  async createTrait(trait: InsertTrait): Promise<Trait> {
    const [newTrait] = await db
      .insert(traits)
      .values(trait)
      .returning();
    clearCache('traits:'); // Invalidate traits cache
    return newTrait;
  }

  async updateTrait(id: number, traitUpdate: Partial<InsertTrait>): Promise<Trait | undefined> {
    const [updatedTrait] = await db
      .update(traits)
      .set(traitUpdate)
      .where(eq(traits.id, id))
      .returning();
    
    clearCache('traits:'); // Invalidate traits cache
    return updatedTrait;
  }

  async deleteTrait(id: number): Promise<boolean> {
    const result = await db
      .delete(traits)
      .where(eq(traits.id, id))
      .returning({ id: traits.id });
    
    clearCache('traits:'); // Invalidate traits cache
    return result.length > 0;
  }

  async searchTraits(query: string): Promise<Trait[]> {
    if (!query) {
      return await this.getTraits();
    }
    
    const searchPattern = `%${query.toLowerCase()}%`;
    
    return await db
      .select()
      .from(traits)
      .where(
        or(
          like(sql`lower(${traits.name})`, searchPattern),
          like(sql`lower(${traits.description})`, searchPattern)
        )
      );
  }
  
  // Character Traits methods
  async getCharacterTraits(characterId: number): Promise<Trait[]> {
    const result = await db
      .select({
        trait: traits
      })
      .from(characterTraits)
      .innerJoin(traits, eq(characterTraits.traitId, traits.id))
      .where(eq(characterTraits.characterId, characterId));
    
    return result.map(item => item.trait);
  }

  async addTraitToCharacter(characterId: number, traitId: number): Promise<CharacterTrait> {
    // Check if the trait is already added to the character
    const existingTraits = await db
      .select()
      .from(characterTraits)
      .where(
        and(
          eq(characterTraits.characterId, characterId),
          eq(characterTraits.traitId, traitId)
        )
      );
    
    if (existingTraits.length > 0) {
      return existingTraits[0];
    }
    
    // Add the trait to the character
    const [newCharacterTrait] = await db
      .insert(characterTraits)
      .values({
        characterId,
        traitId
      })
      .returning();
    
    return newCharacterTrait;
  }

  async removeTraitFromCharacter(characterId: number, traitId: number): Promise<boolean> {
    const result = await db
      .delete(characterTraits)
      .where(
        and(
          eq(characterTraits.characterId, characterId),
          eq(characterTraits.traitId, traitId)
        )
      )
      .returning({ id: characterTraits.id });
    
    return result.length > 0;
  }
  
  // NPC Traits methods
  async getNpcTraits(npcId: number): Promise<Trait[]> {
    const result = await db
      .select({
        trait: traits
      })
      .from(npcTraits)
      .innerJoin(traits, eq(npcTraits.traitId, traits.id))
      .where(eq(npcTraits.npcId, npcId));
    
    return result.map(item => item.trait);
  }

  async addTraitToNpc(npcId: number, traitId: number): Promise<NpcTrait> {
    // Check if the trait is already added to the NPC
    const existingTraits = await db
      .select()
      .from(npcTraits)
      .where(
        and(
          eq(npcTraits.npcId, npcId),
          eq(npcTraits.traitId, traitId)
        )
      );
    
    if (existingTraits.length > 0) {
      return existingTraits[0];
    }
    
    // Add the trait to the NPC
    const [newNpcTrait] = await db
      .insert(npcTraits)
      .values({
        npcId,
        traitId
      })
      .returning();
    
    return newNpcTrait;
  }

  async removeTraitFromNpc(npcId: number, traitId: number): Promise<boolean> {
    const result = await db
      .delete(npcTraits)
      .where(
        and(
          eq(npcTraits.npcId, npcId),
          eq(npcTraits.traitId, traitId)
        )
      )
      .returning({ id: npcTraits.id });
    
    return result.length > 0;
  }
  
  // Class methods
  async getClasses(): Promise<Class[]> {
    const cacheKey = 'classes:all';
    const cached = getCached(cacheKey, 2000); // 2 second TTL for request deduplication
    if (cached) return cached;
    
    const result = await db.select().from(classes).orderBy(asc(classes.name));
    setCache(cacheKey, result);
    return result;
  }

  async getClass(id: number): Promise<Class | undefined> {
    const [classData] = await db
      .select()
      .from(classes)
      .where(eq(classes.id, id));
    return classData;
  }

  async createClass(classData: InsertClass): Promise<Class> {
    const [newClass] = await db
      .insert(classes)
      .values(classData)
      .returning();
    clearCache('classes:'); // Invalidate classes cache
    return newClass;
  }

  async updateClass(id: number, classData: Partial<InsertClass>): Promise<Class | undefined> {
    const [updated] = await db
      .update(classes)
      .set(classData)
      .where(eq(classes.id, id))
      .returning();
    clearCache('classes:'); // Invalidate classes cache
    return updated;
  }

  async deleteClass(id: number): Promise<boolean> {
    const result = await db
      .delete(classes)
      .where(eq(classes.id, id))
      .returning({ id: classes.id });
    
    clearCache('classes:'); // Invalidate classes cache
    return result.length > 0;
  }
  
  // Position methods
  async getPositions(): Promise<Position[]> {
    return await db.select().from(positions).orderBy(asc(positions.name));
  }

  async getPosition(id: number): Promise<Position | undefined> {
    const [positionData] = await db
      .select()
      .from(positions)
      .where(eq(positions.id, id));
    return positionData;
  }

  async createPosition(positionData: InsertPosition): Promise<Position> {
    const [newPosition] = await db
      .insert(positions)
      .values(positionData)
      .returning();
    return newPosition;
  }

  async updatePosition(id: number, positionData: Partial<InsertPosition>): Promise<Position | undefined> {
    const [updated] = await db
      .update(positions)
      .set(positionData)
      .where(eq(positions.id, id))
      .returning();
    return updated;
  }

  async deletePosition(id: number): Promise<boolean> {
    const result = await db
      .delete(positions)
      .where(eq(positions.id, id))
      .returning({ id: positions.id });
    
    return result.length > 0;
  }
  
  // Team Roster methods
  async getTeamRoster(userId: number): Promise<TeamRoster[]> {
    return await db
      .select()
      .from(teamRoster)
      .where(eq(teamRoster.userId, userId))
      .orderBy(asc(teamRoster.positionSlug), asc(teamRoster.slotIndex));
  }
  
  async getTeamRosterByPosition(positionSlug: string): Promise<TeamRoster[]> {
    return await db
      .select()
      .from(teamRoster)
      .where(eq(teamRoster.positionSlug, positionSlug));
  }

  async setTeamRosterSlot(userId: number, positionSlug: string, slotIndex: number, characterId: number | null): Promise<TeamRoster | undefined> {
    // If characterId is null, delete the roster entry
    if (characterId === null) {
      await db
        .delete(teamRoster)
        .where(
          and(
            eq(teamRoster.userId, userId),
            eq(teamRoster.positionSlug, positionSlug),
            eq(teamRoster.slotIndex, slotIndex)
          )
        );
      return undefined;
    }

    // Otherwise, upsert the roster entry
    const [roster] = await db
      .insert(teamRoster)
      .values({
        userId,
        positionSlug,
        slotIndex,
        characterId
      })
      .onConflictDoUpdate({
        target: [teamRoster.userId, teamRoster.positionSlug, teamRoster.slotIndex],
        set: { characterId }
      })
      .returning();
    
    return roster;
  }

  async clearTeamRoster(userId: number): Promise<boolean> {
    const result = await db
      .delete(teamRoster)
      .where(eq(teamRoster.userId, userId))
      .returning({ id: teamRoster.id });
    
    return result.length > 0;
  }
  
  async getActiveRosterEntriesForCharacter(characterId: number): Promise<{ userId: number; positionSlug: string }[]> {
    // Get all roster entries where the character is in an ACTIVE position (not 'bench')
    const entries = await db
      .select({
        userId: teamRoster.userId,
        positionSlug: teamRoster.positionSlug
      })
      .from(teamRoster)
      .where(
        and(
          eq(teamRoster.characterId, characterId),
          ne(teamRoster.positionSlug, 'bench') // Exclude bench positions
        )
      );
    
    return entries;
  }
  
  // Reward methods
  async getRewards(): Promise<Reward[]> {
    return await db.select().from(rewards);
  }

  async getReward(id: number): Promise<Reward | undefined> {
    const [reward] = await db
      .select()
      .from(rewards)
      .where(eq(rewards.id, id));
    return reward;
  }

  async createReward(reward: InsertReward): Promise<Reward> {
    const [newReward] = await db
      .insert(rewards)
      .values(reward)
      .returning();
    return newReward;
  }

  async updateReward(id: number, rewardUpdate: Partial<InsertReward>): Promise<Reward | undefined> {
    const [updatedReward] = await db
      .update(rewards)
      .set(rewardUpdate)
      .where(eq(rewards.id, id))
      .returning();
    
    return updatedReward;
  }

  async deleteReward(id: number): Promise<boolean> {
    const result = await db
      .delete(rewards)
      .where(eq(rewards.id, id))
      .returning({ id: rewards.id });
    
    return result.length > 0;
  }

  async searchRewards(query: string): Promise<Reward[]> {
    if (!query) {
      return await this.getRewards();
    }
    
    const searchPattern = `%${query.toLowerCase()}%`;
    
    return await db
      .select()
      .from(rewards)
      .where(
        or(
          like(sql`lower(${rewards.name})`, searchPattern),
          like(sql`lower(${rewards.description})`, searchPattern)
        )
      );
  }

  async getRewardsByType(type: string): Promise<Reward[]> {
    return await db
      .select()
      .from(rewards)
      .where(eq(rewards.type, type));
  }
  
  // Loot Table methods
  async getLootTables(): Promise<LootTable[]> {
    return await db.select().from(lootTables);
  }

  async getLootTable(id: number): Promise<LootTable | undefined> {
    const [lootTable] = await db
      .select()
      .from(lootTables)
      .where(eq(lootTables.id, id));
    return lootTable;
  }

  async createLootTable(lootTable: InsertLootTable): Promise<LootTable> {
    const [newLootTable] = await db
      .insert(lootTables)
      .values(lootTable)
      .returning();
    return newLootTable;
  }

  async updateLootTable(id: number, lootTableUpdate: Partial<InsertLootTable>): Promise<LootTable | undefined> {
    const [updatedLootTable] = await db
      .update(lootTables)
      .set(lootTableUpdate)
      .where(eq(lootTables.id, id))
      .returning();
    
    return updatedLootTable;
  }

  async deleteLootTable(id: number): Promise<boolean> {
    // This will cascade delete related rewards due to the foreign key constraint
    const result = await db
      .delete(lootTables)
      .where(eq(lootTables.id, id))
      .returning({ id: lootTables.id });
    
    return result.length > 0;
  }

  async duplicateLootTable(id: number): Promise<LootTable | undefined> {
    // Get the original loot table with its rewards
    const original = await this.getLootTableWithRewards(id);
    
    if (!original) {
      return undefined;
    }
    
    // Create a new loot table with modified name
    const newLootTable = await this.createLootTable({
      name: `${original.lootTable.name} (Copy)`,
      description: original.lootTable.description,
      isActive: original.lootTable.isActive
    });
    
    // Copy all rewards from the original table
    for (const rewardEntry of original.rewards) {
      await this.addRewardToLootTable({
        lootTableId: newLootTable.id,
        rewardId: rewardEntry.rewardId,
        quantity: rewardEntry.quantity,
        dropChance: rewardEntry.dropChance.toString()
      });
    }
    
    return newLootTable;
  }

  async searchLootTables(query: string): Promise<LootTable[]> {
    if (!query) {
      return await this.getLootTables();
    }
    
    const searchPattern = `%${query.toLowerCase()}%`;
    
    return await db
      .select()
      .from(lootTables)
      .where(
        or(
          like(sql`lower(${lootTables.name})`, searchPattern),
          like(sql`lower(${lootTables.description})`, searchPattern)
        )
      );
  }

  async getLootTableWithRewards(id: number): Promise<{ lootTable: LootTable, rewards: (LootTableReward & { reward: Reward })[] } | undefined> {
    const lootTable = await this.getLootTable(id);
    
    if (!lootTable) {
      return undefined;
    }
    
    const rewardEntries = await db
      .select({
        id: lootTableRewards.id,
        lootTableId: lootTableRewards.lootTableId,
        rewardId: lootTableRewards.rewardId,
        quantity: lootTableRewards.quantity,
        dropChance: lootTableRewards.dropChance,
        reward: rewards
      })
      .from(lootTableRewards)
      .innerJoin(rewards, eq(lootTableRewards.rewardId, rewards.id))
      .where(eq(lootTableRewards.lootTableId, id));
    
    return {
      lootTable,
      rewards: rewardEntries
    };
  }
  
  // Loot Table Rewards methods
  async getLootTableRewards(tableId: number): Promise<(LootTableReward & { reward: Reward })[]> {
    return await db
      .select({
        id: lootTableRewards.id,
        lootTableId: lootTableRewards.lootTableId,
        rewardId: lootTableRewards.rewardId,
        quantity: lootTableRewards.quantity,
        dropChance: lootTableRewards.dropChance,
        reward: rewards
      })
      .from(lootTableRewards)
      .innerJoin(rewards, eq(lootTableRewards.rewardId, rewards.id))
      .where(eq(lootTableRewards.lootTableId, tableId));
  }

  async addRewardToLootTable(data: InsertLootTableReward): Promise<LootTableReward> {
    const [newEntry] = await db
      .insert(lootTableRewards)
      .values(data)
      .returning();
    return newEntry;
  }

  async updateLootTableReward(id: number, data: Partial<InsertLootTableReward>): Promise<LootTableReward | undefined> {
    const [updated] = await db
      .update(lootTableRewards)
      .set(data)
      .where(eq(lootTableRewards.id, id))
      .returning();
    
    return updated;
  }

  async removeRewardFromLootTable(id: number): Promise<boolean> {
    const result = await db
      .delete(lootTableRewards)
      .where(eq(lootTableRewards.id, id))
      .returning({ id: lootTableRewards.id });
    
    return result.length > 0;
  }

  // Faction methods
  async getFactions(): Promise<any[]> {
    const results = await timedQuery(
      () => db
        .select({
          id: factions.id,
          name: factions.name,
          description: factions.description,
          thumbnailId: factions.thumbnailId,
          thumbnailData: images.imageData,
        })
        .from(factions)
        .leftJoin(images, eq(factions.thumbnailId, images.id)),
      "SELECT factions with thumbnails"
    );
    
    return results;
  }

  async getFaction(id: number): Promise<any | undefined> {
    const [result] = await db
      .select({
        id: factions.id,
        name: factions.name,
        description: factions.description,
        thumbnailId: factions.thumbnailId,
        thumbnailData: images.imageData,
      })
      .from(factions)
      .leftJoin(images, eq(factions.thumbnailId, images.id))
      .where(eq(factions.id, id));
    
    return result;
  }

  async createFaction(faction: InsertFaction): Promise<Faction> {
    const [newFaction] = await db
      .insert(factions)
      .values(faction)
      .returning();
    return newFaction;
  }

  async updateFaction(id: number, factionUpdate: Partial<InsertFaction>): Promise<Faction | undefined> {
    const [updatedFaction] = await db
      .update(factions)
      .set(factionUpdate)
      .where(eq(factions.id, id))
      .returning();
    
    return updatedFaction;
  }

  async deleteFaction(id: number): Promise<boolean> {
    const result = await db
      .delete(factions)
      .where(eq(factions.id, id))
      .returning({ id: factions.id });
    
    return result.length > 0;
  }

  async searchFactions(query: string): Promise<any[]> {
    if (!query) {
      return await this.getFactions();
    }
    
    const searchPattern = `%${query.toLowerCase()}%`;
    
    return await db
      .select({
        id: factions.id,
        name: factions.name,
        description: factions.description,
        thumbnailId: factions.thumbnailId,
        thumbnailData: images.imageData,
      })
      .from(factions)
      .leftJoin(images, eq(factions.thumbnailId, images.id))
      .where(
        or(
          like(sql`lower(${factions.name})`, searchPattern),
          like(sql`lower(${factions.description})`, searchPattern)
        )
      );
  }

  // Character-Assistant methods
  async getCharacterAssistants(): Promise<CharacterAssistant[]> {
    return await db.select().from(characterAssistants);
  }

  async getCharacterAssistant(characterId: number): Promise<CharacterAssistant | undefined> {
    const [mapping] = await db
      .select()
      .from(characterAssistants)
      .where(eq(characterAssistants.characterId, characterId));
    return mapping;
  }

  async setCharacterAssistant(characterId: number, assistantId: string | null): Promise<CharacterAssistant | undefined> {
    if (assistantId === null) {
      // Remove the mapping
      await db
        .delete(characterAssistants)
        .where(eq(characterAssistants.characterId, characterId));
      return undefined;
    }

    // Check if mapping exists
    const existing = await this.getCharacterAssistant(characterId);
    
    if (existing) {
      // Update existing mapping
      const [updated] = await db
        .update(characterAssistants)
        .set({ assistantId })
        .where(eq(characterAssistants.characterId, characterId))
        .returning();
      return updated;
    } else {
      // Create new mapping
      const [created] = await db
        .insert(characterAssistants)
        .values({ characterId, assistantId })
        .returning();
      return created;
    }
  }

  // Image methods
  async getImages(): Promise<Image[]> {
    return await timedQuery(
      () => db.select().from(images).orderBy(desc(images.id)),
      "SELECT * FROM images"
    );
  }

  async getImagesMetadata(): Promise<Omit<Image, 'imageData'>[]> {
    return await db
      .select({
        id: images.id,
        name: images.name,
        description: images.description,
        category: images.category,
      })
      .from(images)
      .orderBy(desc(images.id));
  }

  async getImagesMetadataByCategory(category: string): Promise<Omit<Image, 'imageData'>[]> {
    return await db
      .select({
        id: images.id,
        name: images.name,
        description: images.description,
        category: images.category,
      })
      .from(images)
      .where(eq(images.category, category))
      .orderBy(desc(images.id));
  }

  async getImage(id: number): Promise<Image | undefined> {
    const [image] = await db
      .select()
      .from(images)
      .where(eq(images.id, id));
    return image;
  }

  async getImagesByCategory(category: string): Promise<Image[]> {
    return await db
      .select()
      .from(images)
      .where(eq(images.category, category))
      .orderBy(desc(images.id));
  }

  async createImage(image: InsertImage): Promise<Image> {
    const [newImage] = await db
      .insert(images)
      .values(image)
      .returning();
    return newImage;
  }

  async updateImage(id: number, imageUpdate: Partial<InsertImage>): Promise<Image | undefined> {
    const [updatedImage] = await db
      .update(images)
      .set(imageUpdate)
      .where(eq(images.id, id))
      .returning();
    
    return updatedImage;
  }

  async deleteImage(id: number): Promise<boolean> {
    const result = await db
      .delete(images)
      .where(eq(images.id, id))
      .returning({ id: images.id });
    
    return result.length > 0;
  }

  async searchImages(query: string): Promise<Image[]> {
    if (!query) {
      return await this.getImages();
    }
    
    const searchPattern = `%${query.toLowerCase()}%`;
    
    return await db
      .select()
      .from(images)
      .where(
        or(
          like(sql`lower(${images.name})`, searchPattern),
          like(sql`lower(${images.description})`, searchPattern),
          like(sql`lower(${images.category})`, searchPattern)
        )
      )
      .orderBy(desc(images.id));
  }

  async getImageByName(name: string): Promise<Image | undefined> {
    const [image] = await db
      .select()
      .from(images)
      .where(eq(images.name, name))
      .limit(1);
    return image;
  }

  // Map Settings methods
  async getMapSettings(): Promise<MapSettings | null> {
    const [settings] = await db
      .select()
      .from(mapSettings)
      .limit(1);
    return settings || null;
  }

  async updateMapSettings(settingsData: InsertMapSettings): Promise<MapSettings> {
    // Check if settings exist
    const existing = await this.getMapSettings();
    
    if (existing) {
      // Update existing settings
      const [updated] = await db
        .update(mapSettings)
        .set(settingsData)
        .where(eq(mapSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      // Create new settings
      const [created] = await db
        .insert(mapSettings)
        .values(settingsData)
        .returning();
      return created;
    }
  }

  // Map Reveal Settings methods
  async getMapRevealSettings(): Promise<MapRevealSettings | null> {
    const [settings] = await db
      .select()
      .from(mapRevealSettings)
      .limit(1);
    return settings || null;
  }

  async updateMapRevealSettings(settingsData: Partial<InsertMapRevealSettings>): Promise<MapRevealSettings> {
    const existing = await this.getMapRevealSettings();
    
    if (existing) {
      const [updated] = await db
        .update(mapRevealSettings)
        .set({ ...settingsData, updatedAt: new Date() })
        .where(eq(mapRevealSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(mapRevealSettings)
        .values({
          baseImageId: settingsData.baseImageId ?? null,
          topImageId: settingsData.topImageId ?? null,
          baseImageUrl: settingsData.baseImageUrl ?? null,
          topImageUrl: settingsData.topImageUrl ?? null,
          revealRadius: settingsData.revealRadius ?? 150,
          edgeSoftness: settingsData.edgeSoftness ?? 50,
          defaultZoom: settingsData.defaultZoom ?? 1,
        })
        .returning();
      return created;
    }
  }

  // RPG Page Settings methods
  async getRpgPageSettings(): Promise<RpgPageSettings | null> {
    const [settings] = await db
      .select()
      .from(rpgPageSettings)
      .limit(1);
    return settings || null;
  }

  async updateRpgPageSettings(settingsData: InsertRpgPageSettings): Promise<RpgPageSettings> {
    // Check if settings exist
    const existing = await this.getRpgPageSettings();
    
    if (existing) {
      // Update existing settings
      const [updated] = await db
        .update(rpgPageSettings)
        .set(settingsData)
        .where(eq(rpgPageSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      // Create new settings
      const [created] = await db
        .insert(rpgPageSettings)
        .values(settingsData)
        .returning();
      return created;
    }
  }

  // Forge Page Settings methods
  async getForgePageSettings(): Promise<{ id: number; imageId: number | null; craftingXpReward: number } | null> {
    const [settings] = await db
      .select()
      .from(forgePageSettings)
      .limit(1);
    return settings || null;
  }

  async updateForgePageSettings(data: { imageId?: number | null; craftingXpReward?: number }): Promise<{ id: number; imageId: number | null; craftingXpReward: number }> {
    const existing = await this.getForgePageSettings();
    
    if (existing) {
      const [updated] = await db
        .update(forgePageSettings)
        .set(data)
        .where(eq(forgePageSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(forgePageSettings)
        .values({ imageId: data.imageId ?? null, craftingXpReward: data.craftingXpReward ?? 10 })
        .returning();
      return created;
    }
  }

  // Player Recipe Book methods
  async getPlayerRecipeBook(userId: number): Promise<PlayerRecipeBookEntry[]> {
    return await db
      .select()
      .from(playerRecipeBook)
      .where(eq(playerRecipeBook.userId, userId))
      .orderBy(desc(playerRecipeBook.discoveredAt));
  }

  async recordRecipeDiscovery(userId: number, recipeId: number): Promise<{ isNew: boolean }> {
    const [existing] = await db
      .select()
      .from(playerRecipeBook)
      .where(and(eq(playerRecipeBook.userId, userId), eq(playerRecipeBook.recipeId, recipeId)));
    
    if (existing) {
      await db
        .update(playerRecipeBook)
        .set({ timesForged: sql`${playerRecipeBook.timesForged} + 1` })
        .where(eq(playerRecipeBook.id, existing.id));
      return { isNew: false };
    } else {
      try {
        await db
          .insert(playerRecipeBook)
          .values({ userId, recipeId });
        return { isNew: true };
      } catch (err: any) {
        if (err.code === '23505') {
          await db
            .update(playerRecipeBook)
            .set({ timesForged: sql`${playerRecipeBook.timesForged} + 1` })
            .where(and(eq(playerRecipeBook.userId, userId), eq(playerRecipeBook.recipeId, recipeId)));
          return { isNew: false };
        }
        throw err;
      }
    }
  }

  // Explore Branch methods
  async getExploreBranches(): Promise<ExploreBranch[]> {
    return await db.select().from(exploreBranches).orderBy(asc(exploreBranches.name));
  }

  async getExploreBranch(id: number): Promise<ExploreBranch | undefined> {
    const [branch] = await db.select().from(exploreBranches).where(eq(exploreBranches.id, id));
    return branch;
  }

  async createExploreBranch(branch: InsertExploreBranch): Promise<ExploreBranch> {
    const [created] = await db.insert(exploreBranches).values(branch).returning();
    return created;
  }

  async updateExploreBranch(id: number, branch: Partial<InsertExploreBranch>): Promise<ExploreBranch | undefined> {
    const [updated] = await db.update(exploreBranches).set(branch).where(eq(exploreBranches.id, id)).returning();
    return updated;
  }

  async deleteExploreBranch(id: number): Promise<boolean> {
    const result = await db.delete(exploreBranches).where(eq(exploreBranches.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async getActiveExploreBranches(): Promise<ExploreBranch[]> {
    return await db.select().from(exploreBranches).where(eq(exploreBranches.isActive, true));
  }

  // Explore Option methods
  async getExploreOptions(branchId: number): Promise<ExploreOption[]> {
    return await db.select().from(exploreOptions).where(eq(exploreOptions.branchId, branchId)).orderBy(asc(exploreOptions.orderIndex));
  }

  async getExploreOption(id: number): Promise<ExploreOption | undefined> {
    const [option] = await db.select().from(exploreOptions).where(eq(exploreOptions.id, id));
    return option;
  }

  async createExploreOption(option: InsertExploreOption): Promise<ExploreOption> {
    const [created] = await db.insert(exploreOptions).values(option).returning();
    return created;
  }

  async updateExploreOption(id: number, option: Partial<InsertExploreOption>): Promise<ExploreOption | undefined> {
    const [updated] = await db.update(exploreOptions).set(option).where(eq(exploreOptions.id, id)).returning();
    return updated;
  }

  async deleteExploreOption(id: number): Promise<boolean> {
    const result = await db.delete(exploreOptions).where(eq(exploreOptions.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Explore Sub-Option methods
  async getExploreSubOptions(optionId: number): Promise<ExploreSubOption[]> {
    return await db.select().from(exploreSubOptions).where(eq(exploreSubOptions.optionId, optionId)).orderBy(asc(exploreSubOptions.orderIndex));
  }

  async getExploreSubOption(id: number): Promise<ExploreSubOption | undefined> {
    const [subOption] = await db.select().from(exploreSubOptions).where(eq(exploreSubOptions.id, id));
    return subOption;
  }

  async createExploreSubOption(subOption: InsertExploreSubOption): Promise<ExploreSubOption> {
    const [created] = await db.insert(exploreSubOptions).values(subOption).returning();
    return created;
  }

  async updateExploreSubOption(id: number, subOption: Partial<InsertExploreSubOption>): Promise<ExploreSubOption | undefined> {
    const [updated] = await db.update(exploreSubOptions).set(subOption).where(eq(exploreSubOptions.id, id)).returning();
    return updated;
  }

  async deleteExploreSubOption(id: number): Promise<boolean> {
    const result = await db.delete(exploreSubOptions).where(eq(exploreSubOptions.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Player Progress methods
  async getPlayerProgress(characterId: number): Promise<PlayerProgress | undefined> {
    const [progress] = await db
      .select()
      .from(playerProgress)
      .where(eq(playerProgress.playerId, characterId));
    return progress;
  }

  async createPlayerProgress(data: InsertPlayerProgress): Promise<PlayerProgress> {
    const [progress] = await db
      .insert(playerProgress)
      .values(data)
      .returning();
    return progress;
  }

  async ensurePlayerProgress(characterId: number): Promise<PlayerProgress> {
    // Try to get existing progress
    const existing = await this.getPlayerProgress(characterId);
    if (existing) {
      return existing;
    }

    // Create default progress if it doesn't exist
    return await this.createPlayerProgress({
      playerId: characterId,
      currentXp: 0,
      totalXp: 0,
      unspentAbilityPoints: 0,
      unspentStatPoints: 0,
      killCount: 0,
      questsCompleted: 0
    });
  }

  // Tavern Game History methods
  async createGameHistory(data: {
    userId: number;
    game: 'embers' | 'chase';
    anteBet: number;
    focusBet: number;
    payout: number;
    netProfit: number;
  }): Promise<void> {
    await db.insert(tavernGameHistory).values({
      userId: data.userId,
      game: data.game,
      anteBet: data.anteBet,
      focusBet: data.focusBet,
      payout: data.payout,
      netProfit: data.netProfit,
      timestamp: Math.floor(Date.now() / 1000),
    });
  }

  async getTavernGameAnalytics(): Promise<{
    totalGoldBet: number;
    avgEmbersInitialBet: number;
    avgChaseInitialBet: number;
    totalWonByHouse: number;
  }> {
    // Get total gold bet (sum of all ante bets + focus bets)
    const totalBetResult = await db
      .select({
        total: sql<number>`COALESCE(SUM(${tavernGameHistory.anteBet} + ${tavernGameHistory.focusBet}), 0)`,
      })
      .from(tavernGameHistory);

    // Get average initial bet for Embers (only ante bet)
    const embersAvgResult = await db
      .select({
        avg: sql<number>`COALESCE(AVG(${tavernGameHistory.anteBet}), 0)`,
      })
      .from(tavernGameHistory)
      .where(eq(tavernGameHistory.game, 'embers'));

    // Get average initial bet for Chase (only ante bet, not focus bet)
    const chaseAvgResult = await db
      .select({
        avg: sql<number>`COALESCE(AVG(${tavernGameHistory.anteBet}), 0)`,
      })
      .from(tavernGameHistory)
      .where(eq(tavernGameHistory.game, 'chase'));

    // Get total won by house (negative of sum of net profits)
    const houseWinningsResult = await db
      .select({
        total: sql<number>`COALESCE(-SUM(${tavernGameHistory.netProfit}), 0)`,
      })
      .from(tavernGameHistory);

    return {
      totalGoldBet: Math.round(Number(totalBetResult[0]?.total) || 0),
      avgEmbersInitialBet: Math.round(Number(embersAvgResult[0]?.avg) || 0),
      avgChaseInitialBet: Math.round(Number(chaseAvgResult[0]?.avg) || 0),
      totalWonByHouse: Math.round(Number(houseWinningsResult[0]?.total) || 0),
    };
  }
  
  // Stronghold methods
  async getStronghold(userId: number): Promise<Stronghold | undefined> {
    const [stronghold] = await db
      .select()
      .from(strongholds)
      .where(eq(strongholds.userId, userId));
    return stronghold;
  }
  
  async getAllStrongholds(): Promise<Stronghold[]> {
    return await db.select().from(strongholds);
  }
  
  async createStronghold(data: InsertStronghold): Promise<Stronghold> {
    const [stronghold] = await db
      .insert(strongholds)
      .values(data)
      .returning();
    return stronghold;
  }
  
  async updateStronghold(userId: number, updates: Partial<Stronghold>): Promise<Stronghold | undefined> {
    const [stronghold] = await db
      .update(strongholds)
      .set(updates)
      .where(eq(strongholds.userId, userId))
      .returning();
    return stronghold;
  }
  
  async ensureStronghold(userId: number): Promise<Stronghold> {
    let stronghold = await this.getStronghold(userId);
    
    if (!stronghold) {
      const now = Math.floor(Date.now() / 1000);
      stronghold = await this.createStronghold({
        userId,
        level: 1,
        xp: 0,
        powerTotal: 3,
        powerMagic: 1,
        powerMilitary: 1,
        powerMonetary: 1,
        resourcesMagic: "0",
        resourcesMilitary: "0",
        resourcesMonetary: "0",
        currencyElement: 10,
        items: {},
        createdAt: now,
        lastUpdated: now,
      });
    }
    
    return stronghold;
  }
  
  async resetStronghold(userId: number): Promise<Stronghold> {
    const existingStronghold = await this.getStronghold(userId);
    if (existingStronghold) {
      await db.delete(strongholds).where(eq(strongholds.userId, userId));
    }

    const now = Math.floor(Date.now() / 1000);
    const newStronghold = await this.createStronghold({
      userId,
      level: 1,
      xp: 0,
      powerTotal: 3,
      powerMagic: 1,
      powerMilitary: 1,
      powerMonetary: 1,
      resourcesMagic: "0",
      resourcesMilitary: "0",
      resourcesMonetary: "0",
      currencyElement: 0,
      items: {},
      createdAt: now,
      lastUpdated: now,
    });

    return newStronghold;
  }
  
  // Stronghold Config methods
  async getStrongholdConfig(): Promise<StrongholdConfig | null> {
    const [config] = await db
      .select()
      .from(strongholdConfig)
      .limit(1);
    return config || null;
  }
  
  async updateStrongholdConfig(updates: Partial<StrongholdConfig>): Promise<StrongholdConfig> {
    // Get existing config
    const existing = await this.getStrongholdConfig();
    
    if (existing) {
      // Update existing config
      const [config] = await db
        .update(strongholdConfig)
        .set(updates)
        .where(eq(strongholdConfig.id, existing.id))
        .returning();
      return config;
    } else {
      // Create new config with defaults + updates
      const [config] = await db
        .insert(strongholdConfig)
        .values(updates as InsertStrongholdConfig)
        .returning();
      return config;
    }
  }
  
  // Stronghold Event Feed methods
  async addStrongholdEvent(userId: number, eventType: string, message: string): Promise<StrongholdEventFeed> {
    const [event] = await db
      .insert(strongholdEventFeed)
      .values({
        userId,
        eventType,
        message,
        timestamp: Math.floor(Date.now() / 1000),
      })
      .returning();
    return event;
  }
  
  async getStrongholdEvents(userId: number, limit: number = 100): Promise<StrongholdEventFeed[]> {
    const events = await db
      .select()
      .from(strongholdEventFeed)
      .where(eq(strongholdEventFeed.userId, userId))
      .orderBy(desc(strongholdEventFeed.timestamp))
      .limit(limit);
    return events;
  }
  
  async pruneStrongholdEvents(userId: number, maxMessages: number): Promise<void> {
    // Get all events for this user ordered by timestamp descending
    const allEvents = await db
      .select({ id: strongholdEventFeed.id })
      .from(strongholdEventFeed)
      .where(eq(strongholdEventFeed.userId, userId))
      .orderBy(desc(strongholdEventFeed.timestamp));
    
    // If we have more than maxMessages, delete the oldest ones
    if (allEvents.length > maxMessages) {
      const eventsToDelete = allEvents.slice(maxMessages);
      const idsToDelete = eventsToDelete.map(e => e.id);
      
      if (idsToDelete.length > 0) {
        await db
          .delete(strongholdEventFeed)
          .where(inArray(strongholdEventFeed.id, idsToDelete));
      }
    }
  }
  
  // Levels methods
  async getLevels(): Promise<Level[]> {
    return await db.select().from(levels).orderBy(asc(levels.level));
  }
  
  async getLevel(id: number): Promise<Level | undefined> {
    const [level] = await db.select().from(levels).where(eq(levels.id, id));
    return level;
  }
  
  async getLevelByLevelNumber(levelNumber: number): Promise<Level | undefined> {
    const [level] = await db.select().from(levels).where(eq(levels.level, levelNumber));
    return level;
  }
  
  async updateLevel(id: number, xpNeeded: number): Promise<Level | undefined> {
    const [updated] = await db
      .update(levels)
      .set({ xpNeeded })
      .where(eq(levels.id, id))
      .returning();
    return updated;
  }
  
  async initializeLevels(): Promise<void> {
    // Check if levels already exist
    const existing = await db.select().from(levels).limit(1);
    if (existing.length > 0) {
      return; // Already initialized
    }
    
    // Generate 50 levels with formula: XP = 500 * Level * (Level - 1)
    const levelsData: InsertLevel[] = [];
    for (let i = 1; i <= 50; i++) {
      levelsData.push({
        level: i,
        xpNeeded: 500 * i * (i - 1)
      });
    }
    
    await db.insert(levels).values(levelsData);
  }

  // Gear Effects methods
  async getGearEffects(section?: string, subsection?: string): Promise<GearEffect[]> {
    if (section && subsection) {
      return await db
        .select()
        .from(gearEffects)
        .where(and(
          eq(gearEffects.section, section as any),
          eq(gearEffects.subsection, subsection as any)
        ));
    } else if (section) {
      return await db
        .select()
        .from(gearEffects)
        .where(eq(gearEffects.section, section as any));
    } else if (subsection) {
      return await db
        .select()
        .from(gearEffects)
        .where(eq(gearEffects.subsection, subsection as any));
    }
    
    return await db.select().from(gearEffects);
  }
  
  async getGearEffect(id: number): Promise<GearEffect | undefined> {
    const [effect] = await db.select().from(gearEffects).where(eq(gearEffects.id, id));
    return effect;
  }

  async getGearById(id: number): Promise<GearEffect | undefined> {
    return await this.getGearEffect(id);
  }
  
  async createGearEffect(data: InsertGearEffect): Promise<GearEffect> {
    const [effect] = await db.insert(gearEffects).values(data).returning();
    return effect;
  }
  
  async updateGearEffect(id: number, data: UpdateGearEffect): Promise<GearEffect | undefined> {
    const [updated] = await db
      .update(gearEffects)
      .set(data)
      .where(eq(gearEffects.id, id))
      .returning();
    return updated;
  }
  
  async deleteGearEffect(id: number): Promise<void> {
    await db.delete(gearEffects).where(eq(gearEffects.id, id));
  }
  
  async getGearEffectCounts(): Promise<Record<string, Record<string, number>>> {
    const allEffects = await db.select().from(gearEffects);
    
    const counts: Record<string, Record<string, number>> = {};
    
    for (const effect of allEffects) {
      if (!counts[effect.section]) {
        counts[effect.section] = {};
      }
      if (!counts[effect.section][effect.subsection]) {
        counts[effect.section][effect.subsection] = 0;
      }
      counts[effect.section][effect.subsection]++;
    }
    
    return counts;
  }

  // Gear Drops methods
  async getGearDrops(): Promise<GearDrop[]> {
    return await db.select().from(gearDrops).orderBy(desc(gearDrops.createdAt));
  }
  
  async getGearDrop(id: number): Promise<GearDrop | undefined> {
    const [drop] = await db.select().from(gearDrops).where(eq(gearDrops.id, id));
    return drop;
  }
  
  async createGearDrop(data: InsertGearDrop): Promise<GearDrop> {
    const [drop] = await db.insert(gearDrops).values(data).returning();
    return drop;
  }
  
  async updateGearDrop(id: number, data: UpdateGearDrop): Promise<GearDrop | undefined> {
    const [updated] = await db
      .update(gearDrops)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(gearDrops.id, id))
      .returning();
    return updated;
  }
  
  async deleteGearDrop(id: number): Promise<boolean> {
    const result = await db.delete(gearDrops).where(eq(gearDrops.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async getGearDropById(id: number): Promise<GearDrop | undefined> {
    return await this.getGearDrop(id);
  }

  async executeGearDrop(dropId: number, userId: number): Promise<InventoryItem> {
    const drop = await this.getGearDrop(dropId);
    if (!drop) {
      throw new Error(`Gear drop ${dropId} not found`);
    }

    if (drop.dropMode === 'specific' && drop.specificInventoryId) {
      const sourceGear = await this.getInventoryItemById(drop.specificInventoryId);
      if (!sourceGear) {
        throw new Error(`Source gear ${drop.specificInventoryId} not found`);
      }

      const uniquePayload = {
        ...sourceGear.gearPayload as object,
        droppedAt: Date.now(),
        instanceId: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      };

      return await this.createInventoryItem({
        userId,
        itemType: sourceGear.itemType,
        gearPayload: uniquePayload,
        gearSource: 'loot_drop',
        sourceDetails: { sourceId: dropId, sourceName: drop.name || undefined }
      });
    } else {
      const gearGenerators = await import('./gear-generation.js');
      let generatedGear;
      
      // Get allowed rarities from the drop configuration
      const allowedRarities = (drop as any).allowedRarities as string[] | undefined;

      if (drop.dropType === 'random') {
        const types = ['weapon', 'armor', 'item'];
        const randomType = types[Math.floor(Math.random() * types.length)];
        
        if (randomType === 'weapon') {
          generatedGear = await gearGenerators.generateWeapon(this, allowedRarities);
        } else if (randomType === 'armor') {
          generatedGear = await gearGenerators.generateArmor(this, allowedRarities);
        } else {
          generatedGear = await gearGenerators.generateItem(this, allowedRarities);
        }
      } else if (drop.dropType === 'weapon') {
        generatedGear = await gearGenerators.generateWeapon(this, allowedRarities);
      } else if (drop.dropType === 'armor') {
        generatedGear = await gearGenerators.generateArmor(this, allowedRarities);
      } else if (drop.dropType === 'item') {
        generatedGear = await gearGenerators.generateItem(this, allowedRarities);
      } else {
        throw new Error(`Unknown drop type: ${drop.dropType}`);
      }

      const uniqueGeneratedGear = {
        ...generatedGear,
        droppedAt: Date.now(),
        instanceId: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      };

      return await this.createInventoryItem({
        userId,
        itemType: 'gear',
        gearPayload: uniqueGeneratedGear,
        gearSource: 'loot_drop',
        sourceDetails: { sourceId: dropId, sourceName: drop.name || undefined }
      });
    }
  }

  // Gear Percentages Config methods
  async getGearPercentagesConfig(section: string): Promise<GearPercentagesConfig | undefined> {
    const [config] = await db
      .select()
      .from(gearPercentagesConfig)
      .where(eq(gearPercentagesConfig.section, section));
    return config;
  }

  async getAllGearPercentagesConfigs(): Promise<GearPercentagesConfig[]> {
    return await db.select().from(gearPercentagesConfig);
  }

  async saveGearPercentagesConfig(section: string, config: Omit<InsertGearPercentagesConfig, 'section'>): Promise<GearPercentagesConfig> {
    const existing = await this.getGearPercentagesConfig(section);
    
    if (existing) {
      const [updated] = await db
        .update(gearPercentagesConfig)
        .set({ ...config, updatedAt: new Date() })
        .where(eq(gearPercentagesConfig.section, section))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(gearPercentagesConfig)
        .values({ section, ...config })
        .returning();
      return created;
    }
  }

  // LoreEngine - Event Categories methods
  async getEventCategories(): Promise<EventCategory[]> {
    return await db.select().from(eventCategories).orderBy(asc(eventCategories.name));
  }
  
  async getEventCategory(id: number): Promise<EventCategory | undefined> {
    const [category] = await db.select().from(eventCategories).where(eq(eventCategories.id, id));
    return category;
  }
  
  async createEventCategory(data: InsertEventCategory): Promise<EventCategory> {
    const [category] = await db.insert(eventCategories).values(data).returning();
    return category;
  }
  
  async updateEventCategory(id: number, data: Partial<InsertEventCategory>): Promise<EventCategory | undefined> {
    const [updated] = await db
      .update(eventCategories)
      .set(data)
      .where(eq(eventCategories.id, id))
      .returning();
    return updated;
  }
  
  async deleteEventCategory(id: number): Promise<boolean> {
    const result = await db.delete(eventCategories).where(eq(eventCategories.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }
  
  // LoreEngine - Events methods
  async getEvents(): Promise<Event[]> {
    return await db.select().from(events).orderBy(desc(events.year), desc(events.month), desc(events.day));
  }
  
  async getEvent(id: number): Promise<Event | undefined> {
    const [event] = await db.select().from(events).where(eq(events.id, id));
    return event;
  }
  
  async createEvent(data: InsertEvent): Promise<Event> {
    const [event] = await db.insert(events).values(data).returning();
    clearCache('feed:'); // Invalidate feed count cache
    return event;
  }
  
  async updateEvent(id: number, data: Partial<InsertEvent>): Promise<Event | undefined> {
    const [updated] = await db
      .update(events)
      .set(data)
      .where(eq(events.id, id))
      .returning();
    clearCache('feed:'); // Invalidate feed count cache (status changes affect count)
    return updated;
  }
  
  async deleteEvent(id: number): Promise<boolean> {
    // First, nullify any scenario execution references to preserve history
    await db
      .update(scenarioExecutions)
      .set({ eventId: null })
      .where(eq(scenarioExecutions.eventId, id));
    
    // Now delete the event
    const result = await db.delete(events).where(eq(events.id, id));
    clearCache('feed:'); // Invalidate feed count cache
    return result.rowCount !== null && result.rowCount > 0;
  }

  async getPublishedEventsByLocation(locationId: number): Promise<Event[]> {
    return await db
      .select()
      .from(events)
      .where(and(eq(events.locationId, locationId), eq(events.status, 'published')))
      .orderBy(desc(events.year), desc(events.month), desc(events.day));
  }

  async getPublishedEventsForFeed(limit: number, offset: number): Promise<{ events: any[]; total: number }> {
    // Lightweight query: select only essential fields for feed display
    // EXCLUDES: imageUrl (large base64), scenarioResults (large JSON), highlights imageUrl (stripped in route)
    // INCLUDES: hasImage boolean so frontend knows to load /api/events/:id/thumbnail
    // Large fields are fetched lazily via /api/events/:id/image endpoint when user opens event detail
    const feedEvents = await db
      .select({
        id: events.id,
        title: events.title,
        description: events.description,
        categoryId: events.categoryId,
        year: events.year,
        month: events.month,
        day: events.day,
        hour: events.hour,
        minute: events.minute,
        location: events.location,
        locationId: events.locationId,
        effects: events.effects,
        highlights: events.highlights,
        status: events.status,
        scenarioId: events.scenarioId,
        scenarioExecutedAt: events.scenarioExecutedAt,
        scenarioExecutionId: events.scenarioExecutionId,
        scenarioDurationMinutes: events.scenarioDurationMinutes,
        hasImage: sql<boolean>`${events.imageUrl} IS NOT NULL AND ${events.imageUrl} != ''`.as('has_image'),
        imageAltText: events.imageAltText,
      })
      .from(events)
      .where(eq(events.status, 'published'))
      .orderBy(desc(events.year), desc(events.month), desc(events.day))
      .limit(limit)
      .offset(offset);

    // Get total count of published events (no caching for strict fresh data)
    const [countResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(events)
      .where(eq(events.status, 'published'));
    const total = countResult?.count || 0;

    return {
      events: feedEvents,
      total,
    };
  }

  // Slim feed for dashboard - essential fields only (no images, participants, effects, highlights)
  async getPublishedEventsForDashboard(limit: number = 5): Promise<any[]> {
    return await db
      .select({
        id: events.id,
        title: events.title,
        description: events.description,
        categoryId: events.categoryId,
        year: events.year,
        month: events.month,
        day: events.day,
        hour: events.hour,
        minute: events.minute,
        location: events.location,
        scenarioId: events.scenarioId,
        scenarioExecutedAt: events.scenarioExecutedAt,
        scenarioExecutionId: events.scenarioExecutionId,
        scenarioDurationMinutes: events.scenarioDurationMinutes,
        scenarioResults: events.scenarioResults,
      })
      .from(events)
      .where(eq(events.status, 'published'))
      .orderBy(desc(events.year), desc(events.month), desc(events.day))
      .limit(limit);
  }

  // Get the location ID of the most recently published event (by in-game date)
  async getMostRecentEventLocationId(): Promise<number | null> {
    const [result] = await db
      .select({ locationId: events.locationId })
      .from(events)
      .where(and(
        eq(events.status, 'published'),
        isNotNull(events.locationId)
      ))
      .orderBy(desc(events.year), desc(events.month), desc(events.day))
      .limit(1);
    
    return result?.locationId || null;
  }
  
  // LoreEngine - Map Pins methods
  async getMapPins(): Promise<MapPin[]> {
    return await db.select().from(mapPins);
  }
  
  async getMapPin(id: number): Promise<MapPin | undefined> {
    const [pin] = await db.select().from(mapPins).where(eq(mapPins.id, id));
    return pin;
  }
  
  async createMapPin(data: InsertMapPin): Promise<MapPin> {
    const [pin] = await db.insert(mapPins).values(data).returning();
    return pin;
  }
  
  async updateMapPin(id: number, data: Partial<InsertMapPin>): Promise<MapPin | undefined> {
    const [updated] = await db
      .update(mapPins)
      .set(data)
      .where(eq(mapPins.id, id))
      .returning();
    return updated;
  }
  
  async deleteMapPin(id: number): Promise<boolean> {
    const result = await db.delete(mapPins).where(eq(mapPins.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }
  
  // LoreEngine - Locations methods
  async getLocations(): Promise<Location[]> {
    return await db.select().from(locations).orderBy(asc(locations.name));
  }
  
  async getLocation(id: number): Promise<Location | undefined> {
    const [location] = await db.select().from(locations).where(eq(locations.id, id));
    return location;
  }
  
  async createLocation(data: InsertLocation): Promise<Location> {
    const [location] = await db.insert(locations).values(data).returning();
    return location;
  }
  
  async updateLocation(id: number, data: Partial<InsertLocation>): Promise<Location | undefined> {
    const [updated] = await db
      .update(locations)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(locations.id, id))
      .returning();
    return updated;
  }
  
  async deleteLocation(id: number): Promise<boolean> {
    const result = await db.delete(locations).where(eq(locations.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }
  
  // LoreEngine - Audit Logs methods
  async createAuditLog(data: InsertAuditLog): Promise<AuditLog> {
    const [log] = await db.insert(auditLogs).values(data).returning();
    return log;
  }
  
  async getAuditLogs(filters?: { entityType?: string; entityId?: string }): Promise<AuditLog[]> {
    if (!filters || (!filters.entityType && !filters.entityId)) {
      return await db.select().from(auditLogs).orderBy(desc(auditLogs.timestamp));
    }
    
    const conditions = [];
    if (filters.entityType) {
      conditions.push(eq(auditLogs.entityType, filters.entityType));
    }
    if (filters.entityId) {
      conditions.push(eq(auditLogs.entityId, filters.entityId));
    }
    
    return await db
      .select()
      .from(auditLogs)
      .where(and(...conditions))
      .orderBy(desc(auditLogs.timestamp));
  }
  
  // Crafting Materials methods
  async getAllCraftingMaterials(): Promise<CraftingMaterial[]> {
    return await db.select().from(craftingMaterials);
  }
  
  async getCraftingMaterialById(id: number): Promise<CraftingMaterial | undefined> {
    const [material] = await db.select().from(craftingMaterials).where(eq(craftingMaterials.id, id));
    return material;
  }
  
  async createCraftingMaterial(data: InsertCraftingMaterial): Promise<CraftingMaterial> {
    const [material] = await db.insert(craftingMaterials).values(data).returning();
    return material;
  }
  
  async updateCraftingMaterial(id: number, data: Partial<InsertCraftingMaterial>): Promise<CraftingMaterial | undefined> {
    const [updated] = await db
      .update(craftingMaterials)
      .set(data)
      .where(eq(craftingMaterials.id, id))
      .returning();
    return updated;
  }
  
  async deleteCraftingMaterial(id: number): Promise<boolean> {
    const result = await db.delete(craftingMaterials).where(eq(craftingMaterials.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }
  
  async getTomes(): Promise<CraftingMaterial[]> {
    return await db
      .select()
      .from(craftingMaterials)
      .where(sql`${craftingMaterials.recipeId} IS NOT NULL`);
  }
  
  // Treasure Set methods
  async getAllTreasureSets(): Promise<TreasureSet[]> {
    return await db.select().from(treasureSets);
  }
  
  async getTreasureSetById(id: number): Promise<TreasureSet | undefined> {
    const result = await db.select().from(treasureSets).where(eq(treasureSets.id, id));
    return result[0];
  }
  
  async createTreasureSet(data: InsertTreasureSet): Promise<TreasureSet> {
    const [treasureSet] = await db.insert(treasureSets).values(data).returning();
    return treasureSet;
  }
  
  async updateTreasureSet(id: number, data: Partial<InsertTreasureSet>): Promise<TreasureSet | undefined> {
    const updated = await db
      .update(treasureSets)
      .set(data)
      .where(eq(treasureSets.id, id))
      .returning();
    return updated[0];
  }
  
  async deleteTreasureSet(id: number): Promise<boolean> {
    // Use transaction to ensure atomicity
    return await db.transaction(async (tx) => {
      // First, remove the setId from all treasure items in this set
      await tx
        .update(treasure)
        .set({ setId: null })
        .where(eq(treasure.setId, id));
      
      // Then delete the set itself
      const result = await tx.delete(treasureSets).where(eq(treasureSets.id, id));
      return result.rowCount !== null && result.rowCount > 0;
    });
  }

  // Treasure methods
  async getAllTreasure(): Promise<Treasure[]> {
    return await db.select().from(treasure);
  }
  
  async getTreasureById(id: number): Promise<Treasure | undefined> {
    const [item] = await db.select().from(treasure).where(eq(treasure.id, id));
    return item;
  }
  
  async createTreasure(data: InsertTreasure): Promise<Treasure> {
    const [item] = await db.insert(treasure).values(data).returning();
    return item;
  }
  
  async updateTreasure(id: number, data: Partial<InsertTreasure>): Promise<Treasure | undefined> {
    const [updated] = await db
      .update(treasure)
      .set(data)
      .where(eq(treasure.id, id))
      .returning();
    return updated;
  }
  
  async deleteTreasure(id: number): Promise<boolean> {
    // Use transaction to ensure atomicity of cascade deletion
    return await db.transaction(async (tx) => {
      // First delete all inventory entries for this treasure
      await tx.delete(inventory).where(
        and(
          eq(inventory.itemType, 'treasure'),
          eq(inventory.itemId, id)
        )
      );
      
      // Then delete the treasure itself
      const result = await tx.delete(treasure).where(eq(treasure.id, id));
      return result.rowCount !== null && result.rowCount > 0;
    });
  }
  
  async getTreasureAnalytics(): Promise<Array<{
    id: number;
    name: string;
    thumbnailId: number | null;
    description: string | null;
    setId: number | null;
    setName: string | null;
    rarity: string;
    totalOwned: number;
    playerCount: number;
  }>> {
    // Get all treasures with their set names and ownership counts
    const allTreasures = await db
      .select({
        id: treasure.id,
        name: treasure.name,
        thumbnailId: treasure.thumbnailId,
        description: treasure.description,
        setId: treasure.setId,
        setName: treasureSets.name,
        rarity: treasure.rarity,
      })
      .from(treasure)
      .leftJoin(treasureSets, eq(treasure.setId, treasureSets.id));

    // Get ownership counts and unique player counts for each treasure from inventory
    const ownershipCounts = await db
      .select({
        itemId: inventory.itemId,
        totalOwned: sql<number>`COALESCE(SUM(${inventory.quantity}), 0)`.as('total_owned'),
        playerCount: sql<number>`COUNT(DISTINCT ${inventory.userId})`.as('player_count'),
      })
      .from(inventory)
      .where(eq(inventory.itemType, 'treasure'))
      .groupBy(inventory.itemId);

    // Create maps for itemId -> totalOwned and itemId -> playerCount
    const countMap = new Map<number, { totalOwned: number; playerCount: number }>();
    for (const row of ownershipCounts) {
      countMap.set(row.itemId, {
        totalOwned: Number(row.totalOwned),
        playerCount: Number(row.playerCount),
      });
    }

    // Combine treasures with ownership counts
    return allTreasures.map(t => ({
      id: t.id,
      name: t.name,
      thumbnailId: t.thumbnailId,
      description: t.description,
      setId: t.setId,
      setName: t.setName,
      rarity: t.rarity,
      totalOwned: countMap.get(t.id)?.totalOwned || 0,
      playerCount: countMap.get(t.id)?.playerCount || 0,
    }));
  }
  
  // Recipes methods
  async getAllRecipes(): Promise<Recipe[]> {
    return await db.select().from(recipes);
  }
  
  async getRecipeById(id: number): Promise<Recipe | undefined> {
    const [recipe] = await db.select().from(recipes).where(eq(recipes.id, id));
    return recipe;
  }
  
  async createRecipe(data: InsertRecipe): Promise<Recipe> {
    const [recipe] = await db.insert(recipes).values(data).returning();
    return recipe;
  }
  
  async updateRecipe(id: number, data: Partial<InsertRecipe>): Promise<Recipe | undefined> {
    const [updated] = await db
      .update(recipes)
      .set(data)
      .where(eq(recipes.id, id))
      .returning();
    return updated;
  }
  
  async deleteRecipe(id: number): Promise<boolean> {
    const result = await db.delete(recipes).where(eq(recipes.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }
  
  // Inventory methods
  async getInventoryByUserId(userId: number): Promise<InventoryItem[]> {
    return await db.select().from(inventory).where(eq(inventory.userId, userId));
  }
  
  async getInventoryItem(userId: number, itemType: string, itemId: number): Promise<InventoryItem | undefined> {
    const [item] = await db
      .select()
      .from(inventory)
      .where(
        and(
          eq(inventory.userId, userId),
          eq(inventory.itemType, itemType as any),
          eq(inventory.itemId, itemId)
        )
      );
    return item;
  }
  
  async getInventoryItemById(inventoryId: number): Promise<InventoryItem | undefined> {
    const [item] = await db
      .select()
      .from(inventory)
      .where(eq(inventory.id, inventoryId));
    return item;
  }
  
  async addInventoryItem(userId: number, itemType: string, itemId: number, quantity: number, gearPayload?: any): Promise<InventoryItem> {
    // Handle gear items with analytics tracking
    if (itemType === 'gear' && gearPayload) {
      // Compute deterministic gearKey for analytics
      const gearKey = getGearKey(gearPayload);
      const gearName = getGearName(gearPayload);
      const section = getGearSection(gearPayload);
      
      // Generate a unique itemId for gear using a base offset + random component
      // This ensures gear items always have a non-zero unique ID
      // Using smaller values to avoid integer overflow (max safe int is ~2 billion)
      const uniqueGearItemId = 1000000 + Math.floor(Math.random() * 1000000000);
      
      // Use transaction to ensure atomicity between inventory and analytics updates
      return await db.transaction(async (tx) => {
        // Check for existing gear in user's inventory by gearKey
        // Also check for legacy rows with NULL gearKey using JSON comparison
        let existing = await tx
          .select()
          .from(inventory)
          .where(
            and(
              eq(inventory.userId, userId),
              eq(inventory.itemType, 'gear'),
              eq(inventory.gearKey, gearKey)
            )
          )
          .limit(1);
        
        // Fallback: check for legacy rows with NULL gearKey using JSON comparison
        if (existing.length === 0) {
          existing = await tx
            .select()
            .from(inventory)
            .where(
              and(
                eq(inventory.userId, userId),
                eq(inventory.itemType, 'gear'),
                sql`${inventory.gearKey} IS NULL`,
                sql`${inventory.gearPayload} = ${gearPayload}::jsonb`
              )
            )
            .limit(1);
        }
        
        let inventoryItem: InventoryItem;
        
        if (existing.length > 0) {
          // Update existing inventory entry quantity
          // Also set gearKey if it was NULL (backfill legacy rows)
          const [updated] = await tx
            .update(inventory)
            .set({ 
              quantity: existing[0].quantity + quantity,
              gearKey: gearKey,
              updatedAt: new Date()
            })
            .where(eq(inventory.id, existing[0].id))
            .returning();
          inventoryItem = updated;
        } else {
          // Insert new inventory entry with unique itemId
          const [item] = await tx
            .insert(inventory)
            .values({
              userId,
              itemType: itemType as any,
              itemId: uniqueGearItemId,
              quantity,
              gearPayload,
              gearKey
            })
            .returning();
          inventoryItem = item;
        }
        
        // Upsert gear_analytics (track total added and last added date)
        const existingAnalytics = await tx
          .select()
          .from(gearAnalytics)
          .where(eq(gearAnalytics.gearKey, gearKey))
          .limit(1);
        
        if (existingAnalytics.length > 0) {
          // Update existing analytics
          await tx
            .update(gearAnalytics)
            .set({
              totalAdded: existingAnalytics[0].totalAdded + quantity,
              lastAddedAt: new Date()
            })
            .where(eq(gearAnalytics.gearKey, gearKey));
        } else {
          // Create new analytics entry
          await tx
            .insert(gearAnalytics)
            .values({
              gearKey,
              section,
              gearName,
              gearPayload,
              totalAdded: quantity,
              lastAddedAt: new Date()
            });
        }
        
        // Log to player gear history for leaderboard tracking
        await tx.insert(playerGearHistory).values({
          userId,
          gearType: itemType,
          gearName: gearName || 'Unknown Gear',
          gearRarity: gearPayload?.rarity || null,
          source: 'reward',
          sourceDetails: null
        });
        
        return inventoryItem;
      });
    }
    
    // Handle non-gear items with gearPayload (shouldn't happen but handle defensively)
    if (gearPayload) {
      const [item] = await db
        .insert(inventory)
        .values({
          userId,
          itemType: itemType as any,
          itemId,
          quantity,
          gearPayload
        })
        .returning();
      return item;
    }
    
    // Handle regular items (crafting materials, treasure)
    const existingItem = await this.getInventoryItem(userId, itemType, itemId);
    
    if (existingItem) {
      const [updated] = await db
        .update(inventory)
        .set({ 
          quantity: existingItem.quantity + quantity,
          updatedAt: new Date()
        })
        .where(eq(inventory.id, existingItem.id))
        .returning();
      return updated;
    }
    
    const [newItem] = await db
      .insert(inventory)
      .values({
        userId,
        itemType: itemType as any,
        itemId,
        quantity
      })
      .returning();
    return newItem;
  }

  async createInventoryItem(data: { userId: number; itemType: string; gearPayload: any; gearSource?: string; sourceDetails?: { sourceId?: number; sourceName?: string; additionalInfo?: string } }): Promise<InventoryItem> {
    const { userId, itemType, gearPayload, gearSource, sourceDetails } = data;
    const gearKey = getGearKey(gearPayload);
    const gearName = getGearName(gearPayload);
    const section = getGearSection(gearPayload);

    return await db.transaction(async (tx) => {
      const [item] = await tx
        .insert(inventory)
        .values({
          userId,
          itemType: itemType as any,
          itemId: 0,
          quantity: 1,
          gearPayload,
          gearKey
        })
        .returning();

      const existingAnalytics = await tx
        .select()
        .from(gearAnalytics)
        .where(eq(gearAnalytics.gearKey, gearKey))
        .limit(1);

      if (existingAnalytics.length > 0) {
        await tx
          .update(gearAnalytics)
          .set({
            totalAdded: existingAnalytics[0].totalAdded + 1,
            lastAddedAt: new Date()
          })
          .where(eq(gearAnalytics.gearKey, gearKey));
      } else {
        await tx
          .insert(gearAnalytics)
          .values({
            gearKey,
            section,
            gearName,
            gearPayload,
            totalAdded: 1,
            lastAddedAt: new Date()
          });
      }

      // Log to player gear history for leaderboard tracking
      await tx.insert(playerGearHistory).values({
        userId,
        gearType: itemType,
        gearName: gearName || 'Unknown Gear',
        gearRarity: gearPayload?.rarity || null,
        source: (gearSource as any) || 'other',
        sourceDetails: sourceDetails || null
      });

      return item;
    });
  }
  
  async removeInventoryItem(userId: number, itemType: string, itemId: number, quantity: number): Promise<boolean> {
    const existingItem = await this.getInventoryItem(userId, itemType, itemId);
    
    if (!existingItem) {
      return false;
    }
    
    const newQuantity = existingItem.quantity - quantity;
    
    if (newQuantity <= 0) {
      const result = await db.delete(inventory).where(eq(inventory.id, existingItem.id));
      return result.rowCount !== null && result.rowCount > 0;
    }
    
    const [updated] = await db
      .update(inventory)
      .set({ quantity: newQuantity })
      .where(eq(inventory.id, existingItem.id))
      .returning();
    
    return !!updated;
  }
  
  async deleteInventoryItemById(userId: number, inventoryId: number): Promise<boolean> {
    return await db.transaction(async (tx) => {
      const [item] = await tx
        .select()
        .from(inventory)
        .where(and(eq(inventory.id, inventoryId), eq(inventory.userId, userId)))
        .for('update');
      
      if (!item) {
        return false;
      }
      
      await tx
        .delete(characterEquippedGear)
        .where(eq(characterEquippedGear.inventoryId, inventoryId));
      
      const result = await tx
        .delete(inventory)
        .where(eq(inventory.id, inventoryId));
      
      return result.rowCount !== null && result.rowCount > 0;
    });
  }
  
  async updateInventoryItemQuantity(inventoryId: number, newQuantity: number): Promise<InventoryItem | undefined> {
    const [updated] = await db
      .update(inventory)
      .set({ quantity: newQuantity })
      .where(eq(inventory.id, inventoryId))
      .returning();
    return updated;
  }

  async updateInventoryGearPayload(inventoryId: number, gearPayload: any): Promise<InventoryItem | undefined> {
    const [updated] = await db
      .update(inventory)
      .set({ gearPayload, updatedAt: new Date() })
      .where(eq(inventory.id, inventoryId))
      .returning();
    return updated;
  }
  
  async deleteGearByGearKey(gearKey: string): Promise<{ analyticsDeleted: boolean; inventoryDeletedCount: number }> {
    return await db.transaction(async (tx) => {
      const analyticsResult = await tx
        .delete(gearAnalytics)
        .where(eq(gearAnalytics.gearKey, gearKey));
      
      const analyticsDeleted = analyticsResult.rowCount !== null && analyticsResult.rowCount > 0;
      
      const inventoryResult = await tx
        .delete(inventory)
        .where(eq(inventory.gearKey, gearKey));
      
      const inventoryDeletedCount = inventoryResult.rowCount || 0;
      
      return {
        analyticsDeleted,
        inventoryDeletedCount
      };
    });
  }
  
  async hasInventoryItems(userId: number, items: Array<{ itemType: string; itemId: number; quantity: number }>): Promise<boolean> {
    for (const item of items) {
      const inventoryItem = await this.getInventoryItem(userId, item.itemType, item.itemId);
      
      if (!inventoryItem || inventoryItem.quantity < item.quantity) {
        return false;
      }
    }
    
    return true;
  }
  
  async consumeInventoryItems(userId: number, items: Array<{ itemType: string; itemId: number; quantity: number }>): Promise<boolean> {
    const hasItems = await this.hasInventoryItems(userId, items);
    
    if (!hasItems) {
      return false;
    }
    
    for (const item of items) {
      await this.removeInventoryItem(userId, item.itemType, item.itemId, item.quantity);
    }
    
    return true;
  }
  
  async hasInventoryItemsByIds(userId: number, items: Array<{ inventoryId: number; quantity: number }>): Promise<boolean> {
    for (const item of items) {
      const inventoryItem = await this.getInventoryItemById(item.inventoryId);
      
      if (!inventoryItem || inventoryItem.userId !== userId || inventoryItem.quantity < item.quantity) {
        return false;
      }
    }
    
    return true;
  }
  
  async consumeInventoryItemsByIds(userId: number, items: Array<{ inventoryId: number; quantity: number }>): Promise<boolean> {
    const hasItems = await this.hasInventoryItemsByIds(userId, items);
    
    if (!hasItems) {
      return false;
    }
    
    for (const item of items) {
      const inventoryItem = await this.getInventoryItemById(item.inventoryId);
      if (!inventoryItem || inventoryItem.userId !== userId) {
        continue;
      }
      
      const newQuantity = inventoryItem.quantity - item.quantity;
      
      if (newQuantity <= 0) {
        await db.delete(inventory).where(eq(inventory.id, item.inventoryId));
      } else {
        await db
          .update(inventory)
          .set({ quantity: newQuantity })
          .where(eq(inventory.id, item.inventoryId));
      }
    }
    
    return true;
  }
  
  // Character Equipped Gear methods
  async getCharacterEquippedGear(characterId: number): Promise<Array<CharacterEquippedGear & { inventoryItem: InventoryItem }>> {
    const results = await db
      .select({
        id: characterEquippedGear.id,
        characterId: characterEquippedGear.characterId,
        slot: characterEquippedGear.slot,
        inventoryId: characterEquippedGear.inventoryId,
        inventoryItem: inventory
      })
      .from(characterEquippedGear)
      .innerJoin(inventory, eq(characterEquippedGear.inventoryId, inventory.id))
      .where(eq(characterEquippedGear.characterId, characterId));
    
    return results;
  }
  
  async equipGear(characterId: number, slot: 'weapon' | 'armor' | 'item', inventoryId: number, userId: number): Promise<CharacterEquippedGear> {
    return await db.transaction(async (tx) => {
      // Get user role to check admin privileges
      const [user] = await tx.select().from(authUsers).where(eq(authUsers.id, userId));
      if (!user) {
        throw new Error('USER_NOT_FOUND');
      }
      const isAdmin = user.role === 'admin';
      
      // Lock and validate character exists and ownership
      const [character] = await tx.select().from(characters).where(eq(characters.id, characterId)).for('update');
      if (!character) {
        throw new Error('CHARACTER_NOT_FOUND');
      }
      // Non-admins can only equip gear on their own characters
      if (!isAdmin && character.createdBy !== userId) {
        throw new Error('OWNERSHIP_ERROR:character');
      }
      
      // Lock and validate inventory item exists and ownership
      const [inventoryRow] = await tx.select().from(inventory).where(eq(inventory.id, inventoryId)).for('update');
      if (!inventoryRow) {
        throw new Error('INVENTORY_NOT_FOUND');
      }
      if (inventoryRow.userId !== userId) {
        throw new Error('OWNERSHIP_ERROR:inventory');
      }
      if (inventoryRow.quantity <= 0) {
        throw new Error('ZERO_QUANTITY');
      }
      if (inventoryRow.itemType !== 'gear') {
        throw new Error('NOT_GEAR');
      }
      
      // Validate slot compatibility using gear section
      const gearSection = getGearSection(inventoryRow.gearPayload);
      if (gearSection !== slot) {
        throw new Error(`SLOT_MISMATCH:${slot}:${gearSection}`);
      }
      
      // Delete existing equipped gear in this slot OR with this inventory ID (auto-unequip from other characters/slots)
      await tx
        .delete(characterEquippedGear)
        .where(
          or(
            and(
              eq(characterEquippedGear.characterId, characterId),
              eq(characterEquippedGear.slot, slot)
            ),
            eq(characterEquippedGear.inventoryId, inventoryId)
          )
        );
      
      // Re-validate ownership after delete (defensive check - technically redundant since SELECT FOR UPDATE
      // locks prevent ownership changes, but adds extra safety with minimal performance cost)
      const [revalidatedChar] = await tx.select().from(characters).where(eq(characters.id, characterId));
      const [revalidatedInv] = await tx.select().from(inventory).where(eq(inventory.id, inventoryId));
      
      // Non-admins must still own the character after delete
      if (!revalidatedChar || (!isAdmin && revalidatedChar.createdBy !== userId)) {
        throw new Error('OWNERSHIP_ERROR:character_changed');
      }
      if (!revalidatedInv || revalidatedInv.userId !== userId) {
        throw new Error('OWNERSHIP_ERROR:inventory_changed');
      }
      
      // Insert new equipped gear
      try {
        const [equipped] = await tx
          .insert(characterEquippedGear)
          .values({
            characterId,
            slot,
            inventoryId,
          })
          .returning();
        
        return equipped;
      } catch (dbError: any) {
        // Handle unique constraint violations
        if (dbError.code === '23505') {
          throw new Error('CONFLICT:already_equipped');
        }
        throw dbError;
      }
    });
  }
  
  async unequipGear(characterId: number, slot: 'weapon' | 'armor' | 'item'): Promise<boolean> {
    const result = await db
      .delete(characterEquippedGear)
      .where(
        and(
          eq(characterEquippedGear.characterId, characterId),
          eq(characterEquippedGear.slot, slot)
        )
      );
    
    return result.rowCount !== null && result.rowCount > 0;
  }
  
  async getAvailableGearForSlot(userId: number, slot: 'weapon' | 'armor' | 'item'): Promise<InventoryItem[]> {
    // Get all gear in user's inventory for this slot that isn't currently equipped
    const items = await db
      .select()
      .from(inventory)
      .where(
        and(
          eq(inventory.userId, userId),
          eq(inventory.itemType, 'gear'),
          notExists(
            db
              .select()
              .from(characterEquippedGear)
              .where(eq(characterEquippedGear.inventoryId, inventory.id))
          )
        )
      );
    
    // Filter by gear section matching slot (JSONB auto-parses to objects via Drizzle)
    return items.filter(item => {
      if (!item.gearPayload) return false;
      const gearSection = getGearSection(item.gearPayload);
      return gearSection === slot;
    });
  }
  
  async getCharacterWithGear(characterId: number): Promise<{ character: Character; equippedGear: CharacterEquippedGear[] }> {
    const [character] = await db.select().from(characters).where(eq(characters.id, characterId));
    
    if (!character) {
      throw new Error('Character not found');
    }
    
    const equippedGear = await this.getCharacterEquippedGear(characterId);
    
    return { character, equippedGear };
  }
  
  // Daily Rewards methods
  async getDailyRewardsConfig(): Promise<DailyRewardsConfig> {
    const [config] = await db.select().from(dailyRewardsConfig).limit(1);
    
    // If no config exists, create default
    if (!config) {
      const [newConfig] = await db
        .insert(dailyRewardsConfig)
        .values({
          rewardType: 'gold',
          minAmount: 50,
          maxAmount: 100,
          cooldownHours: 24,
          isActive: true,
        })
        .returning();
      return newConfig;
    }
    
    return config;
  }
  
  async updateDailyRewardsConfig(data: Partial<InsertDailyRewardsConfig>): Promise<DailyRewardsConfig> {
    // Get or create config first
    const existingConfig = await this.getDailyRewardsConfig();
    
    const [updated] = await db
      .update(dailyRewardsConfig)
      .set(data)
      .where(eq(dailyRewardsConfig.id, existingConfig.id))
      .returning();
    
    return updated;
  }
  
  async getUserDailyClaim(userId: number): Promise<UserDailyClaim | undefined> {
    const [claim] = await db
      .select()
      .from(userDailyClaims)
      .where(eq(userDailyClaims.userId, userId))
      .limit(1);
    
    return claim;
  }
  
  async createOrUpdateUserDailyClaim(userId: number, rewardSnapshot: any): Promise<UserDailyClaim> {
    // Atomic upsert using ON CONFLICT (1 query instead of 2)
    const [result] = await db
      .insert(userDailyClaims)
      .values({
        userId,
        lastClaimAt: new Date(),
        lastRewardSnapshot: rewardSnapshot,
      })
      .onConflictDoUpdate({
        target: userDailyClaims.userId,
        set: {
          lastClaimAt: new Date(),
          lastRewardSnapshot: rewardSnapshot,
        },
      })
      .returning();
    
    return result;
  }
  
  // Daily Rewards Pool System methods
  async getDailyRewardsSettings(): Promise<DailyRewardsSettings> {
    const [settings] = await db.select().from(dailyRewardsSettings).limit(1);
    
    // If no settings exist, create default
    if (!settings) {
      const [newSettings] = await db
        .insert(dailyRewardsSettings)
        .values({
          isActive: true,
          cooldownMinutes: 1440, // 24 hours
          currentRewardIndex: 0,
        })
        .returning();
      return newSettings;
    }
    
    return settings;
  }
  
  async updateDailyRewardsSettings(data: Partial<InsertDailyRewardsSettings>): Promise<DailyRewardsSettings> {
    const existingSettings = await this.getDailyRewardsSettings();
    
    const [updated] = await db
      .update(dailyRewardsSettings)
      .set(data)
      .where(eq(dailyRewardsSettings.id, existingSettings.id))
      .returning();
    
    return updated;
  }
  
  async getDailyRewardsPool(): Promise<Array<DailyRewardsPool & { reward: Reward | null; lootTable: LootTable | null }>> {
    const results = await db
      .select({
        id: dailyRewardsPool.id,
        rewardId: dailyRewardsPool.rewardId,
        lootTableId: dailyRewardsPool.lootTableId,
        position: dailyRewardsPool.position,
        thumbnailImageId: dailyRewardsPool.thumbnailImageId,
        reward: rewards,
        lootTable: lootTables,
      })
      .from(dailyRewardsPool)
      .leftJoin(rewards, eq(dailyRewardsPool.rewardId, rewards.id))
      .leftJoin(lootTables, eq(dailyRewardsPool.lootTableId, lootTables.id))
      .orderBy(asc(dailyRewardsPool.position));
    
    return results;
  }
  
  async createDailyRewardsPoolReward(data: InsertDailyRewardsPool): Promise<DailyRewardsPool> {
    const [reward] = await db
      .insert(dailyRewardsPool)
      .values(data)
      .returning();
    
    return reward;
  }
  
  async updateDailyRewardsPoolReward(id: number, data: Partial<InsertDailyRewardsPool>): Promise<DailyRewardsPool | undefined> {
    const [updated] = await db
      .update(dailyRewardsPool)
      .set(data)
      .where(eq(dailyRewardsPool.id, id))
      .returning();
    
    return updated;
  }
  
  async deleteDailyRewardsPoolReward(id: number): Promise<boolean> {
    // Get the reward being deleted and current settings before deletion
    const [rewardToDelete] = await db.select().from(dailyRewardsPool).where(eq(dailyRewardsPool.id, id));
    if (!rewardToDelete) {
      console.log(`[deleteDailyRewardsPoolReward] Reward ${id} not found`);
      return false;
    }
    
    const settings = await this.getDailyRewardsSettings();
    const poolBeforeDeletion = await this.getDailyRewardsPool();
    const currentIndexBeforeDeletion = settings.currentRewardIndex;
    
    console.log(`[deleteDailyRewardsPoolReward] BEFORE deletion:`, {
      deletingRewardId: id,
      deletingRewardPosition: rewardToDelete.position,
      deletingRewardName: rewardToDelete.rewardName,
      currentRewardIndex: currentIndexBeforeDeletion,
      poolLength: poolBeforeDeletion.length,
      currentReward: poolBeforeDeletion[currentIndexBeforeDeletion % poolBeforeDeletion.length]?.rewardName
    });
    
    // Delete the reward
    const result = await db.delete(dailyRewardsPool).where(eq(dailyRewardsPool.id, id));
    const deleted = result.rowCount !== null && result.rowCount > 0;
    
    if (!deleted) {
      console.log(`[deleteDailyRewardsPoolReward] Failed to delete reward ${id}`);
      return false;
    }
    
    // Get updated pool after deletion
    const poolAfterDeletion = await this.getDailyRewardsPool();
    
    console.log(`[deleteDailyRewardsPoolReward] AFTER deletion, pool length: ${poolAfterDeletion.length}`);
    
    // Adjust currentRewardIndex if needed
    let newIndex = currentIndexBeforeDeletion;
    
    if (poolAfterDeletion.length === 0) {
      // Pool is empty, reset to 0
      newIndex = 0;
      console.log(`[deleteDailyRewardsPoolReward] Pool is empty, setting index to 0`);
    } else {
      // Find what position in the array the deleted reward was at
      const deletedArrayIndex = poolBeforeDeletion.findIndex(r => r.id === id);
      const currentArrayIndex = currentIndexBeforeDeletion % poolBeforeDeletion.length;
      
      console.log(`[deleteDailyRewardsPoolReward] Deleted reward was at array index ${deletedArrayIndex}, current was at ${currentArrayIndex}`);
      
      if (deletedArrayIndex < currentArrayIndex) {
        // Deleted reward was before current, decrement index
        newIndex = Math.max(0, currentIndexBeforeDeletion - 1);
        console.log(`[deleteDailyRewardsPoolReward] Deleted reward before current, decrementing index to ${newIndex}`);
      } else if (deletedArrayIndex === currentArrayIndex) {
        // Deleted the current reward, keep index but ensure it's within bounds
        newIndex = Math.min(currentIndexBeforeDeletion, poolAfterDeletion.length - 1);
        console.log(`[deleteDailyRewardsPoolReward] Deleted current reward, adjusting index to ${newIndex}`);
      } else {
        // Deleted reward was after current, no adjustment needed
        console.log(`[deleteDailyRewardsPoolReward] Deleted reward after current, keeping index ${newIndex}`);
      }
      
      // Ensure index is within bounds
      if (newIndex >= poolAfterDeletion.length) {
        newIndex = poolAfterDeletion.length - 1;
        console.log(`[deleteDailyRewardsPoolReward] Index out of bounds, adjusting to ${newIndex}`);
      }
    }
    
    // Update settings if index changed
    if (newIndex !== currentIndexBeforeDeletion) {
      await this.updateDailyRewardsSettings({ currentRewardIndex: newIndex });
      console.log(`[deleteDailyRewardsPoolReward] Updated currentRewardIndex from ${currentIndexBeforeDeletion} to ${newIndex}`);
    }
    
    return true;
  }
  
  async reorderDailyRewardsPool(orderedIds: number[]): Promise<void> {
    for (let i = 0; i < orderedIds.length; i++) {
      await db.update(dailyRewardsPool)
        .set({ position: i })
        .where(eq(dailyRewardsPool.id, orderedIds[i]));
    }
  }
  
  async getCurrentReward(): Promise<Reward | undefined> {
    const settings = await this.getDailyRewardsSettings();
    const pool = await this.getDailyRewardsPool();
    
    console.log(`[getCurrentReward] Settings currentRewardIndex: ${settings.currentRewardIndex}, Pool length: ${pool.length}`);
    
    if (pool.length === 0) {
      console.log(`[getCurrentReward] Pool is empty, returning undefined`);
      return undefined;
    }
    
    // Use modulo to wrap around if index is out of bounds
    const currentIndex = settings.currentRewardIndex % pool.length;
    const currentPoolItem = pool[currentIndex];
    
    const label = currentPoolItem?.reward?.name ?? currentPoolItem?.lootTable?.name ?? 'unknown';
    console.log(`[getCurrentReward] Calculated index: ${currentIndex}, Item: ${label} (ID: ${currentPoolItem?.id}, Position: ${currentPoolItem?.position})`);
    console.log(`[getCurrentReward] Full pool:`, pool.map(r => `${r.reward?.name ?? r.lootTable?.name ?? 'unknown'}(pos:${r.position},id:${r.id})`).join(', '));
    
    return currentPoolItem?.reward ?? undefined;
  }
  
  async rotateToNextReward(): Promise<void> {
    const settings = await this.getDailyRewardsSettings();
    const pool = await this.getDailyRewardsPool();
    
    const oldIndex = settings.currentRewardIndex;
    
    console.log(`[rotateToNextReward] BEFORE rotation - Old index: ${oldIndex}, Pool length: ${pool.length}`);
    
    if (pool.length === 0) {
      console.log(`[rotateToNextReward] Pool is empty, cannot rotate`);
      return;
    }
    
    // Calculate next index (wrap to 0 if at end)
    const nextIndex = (settings.currentRewardIndex + 1) % pool.length;
    
    console.log(`[rotateToNextReward] AFTER rotation - New index: ${nextIndex}`);
    const nextLabel = pool[nextIndex]?.reward?.name ?? pool[nextIndex]?.lootTable?.name ?? 'unknown';
    console.log(`[rotateToNextReward] Next reward will be: ${nextLabel} (ID: ${pool[nextIndex]?.id}, Position: ${pool[nextIndex]?.position})`);
    
    await this.updateDailyRewardsSettings({ currentRewardIndex: nextIndex });
  }
  
  async rotateToNextRewardOptimized(currentIndex: number, poolLength: number): Promise<void> {
    if (poolLength === 0) {
      return;
    }
    const nextIndex = (currentIndex + 1) % poolLength;
    await this.updateDailyRewardsSettings({ currentRewardIndex: nextIndex });
  }
  
  // Battle Config methods
  async getBattleConfig(): Promise<BattleConfig> {
    const [config] = await db.select().from(battleConfig).limit(1);
    
    // If no config exists, return default (should have been seeded)
    if (!config) {
      throw new Error("Battle configuration not found. Please seed the database.");
    }
    
    return config;
  }
  
  async updateBattleConfig(data: Partial<UpdateBattleConfig>, userId?: number): Promise<BattleConfig> {
    const existingConfig = await this.getBattleConfig();
    
    const updateData: any = { ...data };
    if (userId) {
      updateData.updatedBy = userId;
      updateData.updatedAt = new Date();
    }
    
    const [updated] = await db
      .update(battleConfig)
      .set(updateData)
      .where(eq(battleConfig.id, existingConfig.id))
      .returning();
    
    return updated;
  }
  
  // Scenario Battle Config methods (Team Battles/Scenarios)
  async getScenarioBattleConfig(): Promise<ScenarioBattleConfig> {
    const [config] = await db.select().from(scenarioBattleConfig).limit(1);
    
    // If no config exists, create default
    if (!config) {
      const [newConfig] = await db.insert(scenarioBattleConfig).values({}).returning();
      return newConfig;
    }
    
    return config;
  }
  
  async updateScenarioBattleConfig(data: Partial<UpdateScenarioBattleConfig>, userId?: number): Promise<ScenarioBattleConfig> {
    const existingConfig = await this.getScenarioBattleConfig();
    
    const updateData: any = { ...data };
    if (userId) {
      updateData.updatedBy = userId;
      updateData.updatedAt = new Date();
    }
    
    const [updated] = await db
      .update(scenarioBattleConfig)
      .set(updateData)
      .where(eq(scenarioBattleConfig.id, existingConfig.id))
      .returning();
    
    return updated;
  }
  
  // Mission Config methods
  async getMissionConfig(): Promise<MissionConfig> {
    const [config] = await db.select().from(missionConfig).limit(1);
    
    // If no config exists, return default (should have been seeded)
    if (!config) {
      throw new Error("Mission configuration not found. Please seed the database.");
    }
    
    return config;
  }
  
  async updateMissionConfig(data: Partial<UpdateMissionConfig>, userId?: number): Promise<MissionConfig> {
    const existingConfig = await this.getMissionConfig();
    
    const updateData: any = { ...data };
    if (userId) {
      updateData.updatedBy = userId;
      updateData.updatedAt = new Date();
    }
    
    const [updated] = await db
      .update(missionConfig)
      .set(updateData)
      .where(eq(missionConfig.id, existingConfig.id))
      .returning();
    
    return updated;
  }
  
  // Active Missions methods
  async getActiveMissions(userId: number): Promise<ActiveMission[]> {
    // Return both active and failed missions (failed missions need Accept Defeat)
    return await db.select().from(activeMissions)
      .where(and(
        eq(activeMissions.userId, userId),
        or(
          eq(activeMissions.status, 'active'),
          eq(activeMissions.status, 'failed')
        )
      ))
      .orderBy(desc(activeMissions.startedAt));
  }
  
  async getActiveMission(id: number): Promise<ActiveMission | undefined> {
    const [mission] = await db.select().from(activeMissions)
      .where(eq(activeMissions.id, id))
      .limit(1);
    return mission;
  }
  
  async getActiveMissionByCharacter(characterId: number): Promise<ActiveMission | undefined> {
    const [mission] = await db.select().from(activeMissions)
      .where(and(
        eq(activeMissions.characterId, characterId),
        eq(activeMissions.status, 'active')
      ))
      .limit(1);
    return mission;
  }
  
  async createActiveMission(mission: InsertActiveMission): Promise<ActiveMission> {
    const [created] = await db.insert(activeMissions).values({
      ...mission,
      accumulatedRewards: { gold: 0, element: 0, xp: 0, items: [] },
    }).returning();
    return created;
  }
  
  async updateActiveMission(id: number, data: Partial<ActiveMission>): Promise<ActiveMission | undefined> {
    const [updated] = await db
      .update(activeMissions)
      .set(data)
      .where(eq(activeMissions.id, id))
      .returning();
    return updated;
  }
  
  async updateMissionProgress(id: number, data: { checkCount?: number; successCount?: number; lastCheckAt?: Date; accumulatedRewards?: any; currentHp?: number }): Promise<ActiveMission | undefined> {
    return await this.updateActiveMission(id, data);
  }
  
  async endMission(id: number, status: 'completed' | 'failed'): Promise<ActiveMission | undefined> {
    return await this.updateActiveMission(id, { status });
  }
  
  // Mission Events methods
  async getMissionEvents(missionId: number, limit: number = 50): Promise<MissionEvent[]> {
    return await db.select().from(missionEvents)
      .where(eq(missionEvents.missionId, missionId))
      .orderBy(desc(missionEvents.createdAt))
      .limit(limit);
  }
  
  async createMissionEvent(event: InsertMissionEvent): Promise<MissionEvent> {
    const [created] = await db.insert(missionEvents).values(event).returning();
    return created;
  }

  // Mission Level Loot Tables methods
  async getMissionLevelLootTables(): Promise<MissionLevelLootTable[]> {
    return await db.select().from(missionLevelLootTables).orderBy(asc(missionLevelLootTables.level));
  }

  async getMissionLevelLootTable(level: number): Promise<MissionLevelLootTable | undefined> {
    const [result] = await db.select().from(missionLevelLootTables)
      .where(eq(missionLevelLootTables.level, level));
    return result;
  }

  async upsertMissionLevelLootTable(level: number, lootTableId: number | null): Promise<MissionLevelLootTable> {
    const existing = await this.getMissionLevelLootTable(level);
    if (existing) {
      const [updated] = await db.update(missionLevelLootTables)
        .set({ lootTableId })
        .where(eq(missionLevelLootTables.level, level))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(missionLevelLootTables)
        .values({ level, lootTableId })
        .returning();
      return created;
    }
  }

  async initializeMissionLevelLootTables(defaultLootTableId: number | null): Promise<void> {
    const existing = await this.getMissionLevelLootTables();
    if (existing.length === 0) {
      const levels = Array.from({ length: 20 }, (_, i) => ({
        level: i + 1,
        lootTableId: defaultLootTableId
      }));
      await db.insert(missionLevelLootTables).values(levels);
    }
  }

  // Admin Analytics methods
  async getAdminAnalytics() {
    // Get character counts
    const allCharacters = await db.select().from(characters);
    const adminCharacters = allCharacters.filter(c => c.characterType === 'admin');
    const playerCharacters = allCharacters.filter(c => c.characterType === 'player');

    // Get unique gear count from gear analytics (gear that has been found/generated)
    const uniqueGear = await db.select().from(gearAnalytics);
    
    // Calculate total possible gear combinations (same formula as /api/gear/combinations)
    const counts = await this.getGearEffectCounts();
    
    const calculateSectionCombinations = (sectionCounts: Record<string, number>) => {
      const modifiers = sectionCounts.modifier || 0;
      const prefixes = sectionCounts.prefix || 0;
      const items = sectionCounts.item || 0;
      const suffixes = sectionCounts.suffix || 0;
      const legendaries = sectionCounts.legendary || 0;
      const radiants = sectionCounts.radiant || 0;

      const affix1 = items;
      const affix2 = items * (modifiers + prefixes + suffixes);
      const affix3 = items * (
        (modifiers > 0 && prefixes > 0 ? modifiers * prefixes : 0) +
        (modifiers > 0 && suffixes > 0 ? modifiers * suffixes : 0) +
        (prefixes > 0 && suffixes > 0 ? prefixes * suffixes : 0)
      );
      const affix4 = items * modifiers * prefixes * suffixes;
      const legendary = legendaries;
      const radiantLegendary = legendaries * radiants;

      return affix1 + affix2 + affix3 + affix4 + legendary + radiantLegendary;
    };

    let totalPossibleGear = 0;
    for (const sectionCounts of Object.values(counts)) {
      totalPossibleGear += calculateSectionCombinations(sectionCounts);
    }

    // Get image count
    const allImages = await db.select().from(images);

    // Get visible location count
    const visibleLocations = await db.select().from(locations).where(eq(locations.visible, true));

    // Get published event count
    const publishedEvents = await db.select().from(events).where(eq(events.status, 'published'));

    return {
      characters: {
        admin: adminCharacters.length,
        player: playerCharacters.length,
        total: allCharacters.length,
      },
      gear: {
        unique: uniqueGear.length,
        possible: totalPossibleGear,
      },
      images: {
        total: allImages.length,
      },
      locations: {
        visible: visibleLocations.length,
      },
      events: {
        published: publishedEvents.length,
      },
    };
  }

  // Scoring Entries methods
  async getScoringEntries(): Promise<ScoringEntry[]> {
    return await db.select().from(scoringEntries).orderBy(asc(scoringEntries.name));
  }

  async getScoringEntry(id: number): Promise<ScoringEntry | undefined> {
    const [entry] = await db.select().from(scoringEntries).where(eq(scoringEntries.id, id));
    return entry;
  }

  async createScoringEntry(entry: InsertScoringEntry): Promise<ScoringEntry> {
    const [newEntry] = await db.insert(scoringEntries).values(entry).returning();
    return newEntry;
  }

  async updateScoringEntry(id: number, entry: Partial<InsertScoringEntry>): Promise<ScoringEntry | undefined> {
    const [updated] = await db
      .update(scoringEntries)
      .set({ ...entry, updatedAt: new Date() })
      .where(eq(scoringEntries.id, id))
      .returning();
    return updated;
  }

  async deleteScoringEntry(id: number): Promise<boolean> {
    const result = await db.delete(scoringEntries).where(eq(scoringEntries.id, id)).returning();
    return result.length > 0;
  }

  // Scenarios methods
  async getScenarios(): Promise<Scenario[]> {
    return await db.select().from(scenarios).orderBy(asc(scenarios.name));
  }

  async getScenario(id: number): Promise<Scenario | undefined> {
    const [scenario] = await db.select().from(scenarios).where(eq(scenarios.id, id));
    return scenario;
  }

  async createScenario(scenario: InsertScenario): Promise<Scenario> {
    const [newScenario] = await db.insert(scenarios).values(scenario).returning();
    return newScenario;
  }

  async updateScenario(id: number, scenario: Partial<InsertScenario>): Promise<Scenario | undefined> {
    const [updated] = await db
      .update(scenarios)
      .set({ ...scenario, updatedAt: new Date() })
      .where(eq(scenarios.id, id))
      .returning();
    return updated;
  }

  async deleteScenario(id: number): Promise<boolean> {
    const result = await db.delete(scenarios).where(eq(scenarios.id, id)).returning();
    return result.length > 0;
  }

  // Scenario Executions methods
  async getScenarioExecutions(filters?: { 
    scenarioId?: number; 
    eventId?: number; 
    executionType?: 'test' | 'event';
    limit?: number;
  }): Promise<ScenarioExecution[]> {
    let query = db.select().from(scenarioExecutions);
    
    const conditions = [];
    if (filters?.scenarioId) {
      conditions.push(eq(scenarioExecutions.scenarioId, filters.scenarioId));
    }
    if (filters?.eventId) {
      conditions.push(eq(scenarioExecutions.eventId, filters.eventId));
    }
    if (filters?.executionType) {
      conditions.push(eq(scenarioExecutions.executionType, filters.executionType));
    }
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    
    query = query.orderBy(desc(scenarioExecutions.executedAt)) as any;
    
    if (filters?.limit) {
      query = query.limit(filters.limit) as any;
    }
    
    return await query;
  }

  async getScenarioExecution(id: number): Promise<ScenarioExecution | undefined> {
    const [execution] = await db.select().from(scenarioExecutions).where(eq(scenarioExecutions.id, id));
    return execution;
  }

  async createScenarioExecution(execution: InsertScenarioExecution): Promise<ScenarioExecution> {
    const [newExecution] = await db.insert(scenarioExecutions).values(execution).returning();
    return newExecution;
  }

  async getScenarioExecutionsByScenario(scenarioId: number): Promise<ScenarioExecution[]> {
    return await db
      .select()
      .from(scenarioExecutions)
      .where(eq(scenarioExecutions.scenarioId, scenarioId))
      .orderBy(desc(scenarioExecutions.executedAt));
  }

  async getScenarioExecutionsByEvent(eventId: number): Promise<ScenarioExecution[]> {
    return await db
      .select()
      .from(scenarioExecutions)
      .where(eq(scenarioExecutions.eventId, eventId))
      .orderBy(desc(scenarioExecutions.executedAt));
  }

  async getScenarioExecutionsList(filters?: { 
    scenarioId?: number; 
    eventId?: number; 
    executionType?: 'test' | 'event';
    limit?: number;
    offset?: number;
  }): Promise<{
    id: number;
    scenarioId: number;
    eventId: number | null;
    seasonId: number | null;
    executionType: 'test' | 'event';
    isScored: boolean;
    executedAt: Date;
    executedById: number | null;
    summaryWinner: string | null;
    summaryTotalRounds: number | null;
    summaryMatchCount: number | null;
    summarySide1Points: number | null;
    summarySide2Points: number | null;
  }[]> {
    const conditions = [];
    if (filters?.scenarioId) {
      conditions.push(eq(scenarioExecutions.scenarioId, filters.scenarioId));
    }
    if (filters?.eventId) {
      conditions.push(eq(scenarioExecutions.eventId, filters.eventId));
    }
    if (filters?.executionType) {
      conditions.push(eq(scenarioExecutions.executionType, filters.executionType));
    }
    
    let query = db.select({
      id: scenarioExecutions.id,
      scenarioId: scenarioExecutions.scenarioId,
      eventId: scenarioExecutions.eventId,
      seasonId: scenarioExecutions.seasonId,
      executionType: scenarioExecutions.executionType,
      isScored: scenarioExecutions.isScored,
      executedAt: scenarioExecutions.executedAt,
      executedById: scenarioExecutions.executedById,
      summaryWinner: scenarioExecutions.summaryWinner,
      summaryTotalRounds: scenarioExecutions.summaryTotalRounds,
      summaryMatchCount: scenarioExecutions.summaryMatchCount,
      summarySide1Points: scenarioExecutions.summarySide1Points,
      summarySide2Points: scenarioExecutions.summarySide2Points,
    }).from(scenarioExecutions);
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    
    query = query.orderBy(desc(scenarioExecutions.executedAt)) as any;
    
    const limit = filters?.limit || 25;
    query = query.limit(limit) as any;
    
    if (filters?.offset) {
      query = query.offset(filters.offset) as any;
    }
    
    return await query;
  }

  // ============================================
  // THE POOL - Fishing Game Methods
  // ============================================
  
  // Pool Config methods
  async getPoolConfig(): Promise<PoolConfig[]> {
    return await db.select().from(poolConfig);
  }

  async getPoolConfigByKey(key: string): Promise<PoolConfig | undefined> {
    const [config] = await db.select().from(poolConfig).where(eq(poolConfig.key, key));
    return config;
  }

  async createPoolConfig(config: { key: string; value: string; description: string | null }): Promise<PoolConfig> {
    const [newConfig] = await db.insert(poolConfig).values(config).returning();
    return newConfig;
  }

  async updatePoolConfig(key: string, value: string): Promise<PoolConfig | undefined> {
    const [updated] = await db
      .update(poolConfig)
      .set({ value, updatedAt: new Date() })
      .where(eq(poolConfig.key, key))
      .returning();
    return updated;
  }

  // Pool Rods methods (Admin)
  async getPoolRods(): Promise<PoolRod[]> {
    return await db.select().from(poolRods).orderBy(asc(poolRods.rarity), asc(poolRods.name));
  }

  async getPoolRod(id: number): Promise<PoolRod | undefined> {
    const [rod] = await db.select().from(poolRods).where(eq(poolRods.id, id));
    return rod;
  }

  async createPoolRod(rod: InsertPoolRod): Promise<PoolRod> {
    const [newRod] = await db.insert(poolRods).values(rod).returning();
    return newRod;
  }

  async updatePoolRod(id: number, rod: Partial<InsertPoolRod>): Promise<PoolRod | undefined> {
    const [updated] = await db.update(poolRods).set(rod).where(eq(poolRods.id, id)).returning();
    return updated;
  }

  async deletePoolRod(id: number): Promise<boolean> {
    const result = await db.delete(poolRods).where(eq(poolRods.id, id)).returning();
    return result.length > 0;
  }

  // Pool Baits methods (Admin)
  async getPoolBaits(): Promise<PoolBait[]> {
    return await db.select().from(poolBaits).orderBy(asc(poolBaits.rarity), asc(poolBaits.name));
  }

  async getPoolBait(id: number): Promise<PoolBait | undefined> {
    const [bait] = await db.select().from(poolBaits).where(eq(poolBaits.id, id));
    return bait;
  }

  async createPoolBait(bait: InsertPoolBait): Promise<PoolBait> {
    const [newBait] = await db.insert(poolBaits).values(bait).returning();
    return newBait;
  }

  async updatePoolBait(id: number, bait: Partial<InsertPoolBait>): Promise<PoolBait | undefined> {
    const [updated] = await db.update(poolBaits).set(bait).where(eq(poolBaits.id, id)).returning();
    return updated;
  }

  async deletePoolBait(id: number): Promise<boolean> {
    const result = await db.delete(poolBaits).where(eq(poolBaits.id, id)).returning();
    return result.length > 0;
  }

  // Pool Gear methods (Admin)
  async getPoolGear(): Promise<PoolGear[]> {
    return await db.select().from(poolGear).orderBy(asc(poolGear.rarity), asc(poolGear.name));
  }

  async getPoolGearItem(id: number): Promise<PoolGear | undefined> {
    const [gear] = await db.select().from(poolGear).where(eq(poolGear.id, id));
    return gear;
  }

  async createPoolGear(gear: InsertPoolGear): Promise<PoolGear> {
    const [newGear] = await db.insert(poolGear).values(gear).returning();
    return newGear;
  }

  async updatePoolGear(id: number, gear: Partial<InsertPoolGear>): Promise<PoolGear | undefined> {
    const [updated] = await db.update(poolGear).set(gear).where(eq(poolGear.id, id)).returning();
    return updated;
  }

  async deletePoolGear(id: number): Promise<boolean> {
    const result = await db.delete(poolGear).where(eq(poolGear.id, id)).returning();
    return result.length > 0;
  }

  // Pool Fish methods (Admin)
  async getPoolFish(): Promise<PoolFish[]> {
    return await db.select().from(poolFish).orderBy(asc(poolFish.rarity), asc(poolFish.name));
  }

  async getPoolFishItem(id: number): Promise<PoolFish | undefined> {
    const [fish] = await db.select().from(poolFish).where(eq(poolFish.id, id));
    return fish;
  }

  async createPoolFish(fish: InsertPoolFish): Promise<PoolFish> {
    const [newFish] = await db.insert(poolFish).values(fish).returning();
    return newFish;
  }

  async updatePoolFish(id: number, fish: Partial<InsertPoolFish>): Promise<PoolFish | undefined> {
    const [updated] = await db.update(poolFish).set(fish).where(eq(poolFish.id, id)).returning();
    return updated;
  }

  async deletePoolFish(id: number): Promise<boolean> {
    const result = await db.delete(poolFish).where(eq(poolFish.id, id)).returning();
    return result.length > 0;
  }

  // Pool Quest Templates methods (Admin)
  async getPoolQuestTemplates(): Promise<PoolQuestTemplate[]> {
    return await db.select().from(poolQuestTemplates).orderBy(asc(poolQuestTemplates.questType));
  }

  async getPoolQuestTemplate(id: number): Promise<PoolQuestTemplate | undefined> {
    const [template] = await db.select().from(poolQuestTemplates).where(eq(poolQuestTemplates.id, id));
    return template;
  }

  async createPoolQuestTemplate(template: InsertPoolQuestTemplate): Promise<PoolQuestTemplate> {
    const [newTemplate] = await db.insert(poolQuestTemplates).values(template).returning();
    return newTemplate;
  }

  async updatePoolQuestTemplate(id: number, template: Partial<InsertPoolQuestTemplate>): Promise<PoolQuestTemplate | undefined> {
    const [updated] = await db.update(poolQuestTemplates).set(template).where(eq(poolQuestTemplates.id, id)).returning();
    return updated;
  }

  async deletePoolQuestTemplate(id: number): Promise<boolean> {
    const result = await db.delete(poolQuestTemplates).where(eq(poolQuestTemplates.id, id)).returning();
    return result.length > 0;
  }

  // Pool Player Rods methods
  async getPlayerRods(playerId: number): Promise<PoolPlayerRod[]> {
    return await db.select().from(poolPlayerRods).where(eq(poolPlayerRods.playerId, playerId));
  }

  async getPlayerRod(id: number): Promise<PoolPlayerRod | undefined> {
    const [rod] = await db.select().from(poolPlayerRods).where(eq(poolPlayerRods.id, id));
    return rod;
  }

  async addPlayerRod(data: InsertPoolPlayerRod): Promise<PoolPlayerRod> {
    const [rod] = await db.insert(poolPlayerRods).values(data).returning();
    return rod;
  }

  async equipPlayerRod(playerId: number, rodId: number): Promise<void> {
    await db.update(poolPlayerRods)
      .set({ isEquipped: false })
      .where(eq(poolPlayerRods.playerId, playerId));
    await db.update(poolPlayerRods)
      .set({ isEquipped: true })
      .where(and(eq(poolPlayerRods.playerId, playerId), eq(poolPlayerRods.rodId, rodId)));
  }

  async upgradePlayerRod(id: number): Promise<PoolPlayerRod | undefined> {
    const rod = await this.getPlayerRod(id);
    if (!rod) return undefined;
    const [updated] = await db.update(poolPlayerRods)
      .set({ upgradeLevel: rod.upgradeLevel + 1 })
      .where(eq(poolPlayerRods.id, id))
      .returning();
    return updated;
  }

  // Pool Player Baits methods
  async getPlayerBaits(playerId: number): Promise<PoolPlayerBait[]> {
    return await db.select().from(poolPlayerBaits).where(eq(poolPlayerBaits.playerId, playerId));
  }

  async updatePlayerBaitQuantity(playerId: number, baitId: number, delta: number): Promise<void> {
    await db.update(poolPlayerBaits)
      .set({ quantity: sql`quantity + ${delta}` })
      .where(and(eq(poolPlayerBaits.playerId, playerId), eq(poolPlayerBaits.baitId, baitId)));
  }

  async getPlayerBait(id: number): Promise<PoolPlayerBait | undefined> {
    const [bait] = await db.select().from(poolPlayerBaits).where(eq(poolPlayerBaits.id, id));
    return bait;
  }

  async addPlayerBait(data: InsertPoolPlayerBait): Promise<PoolPlayerBait> {
    const [bait] = await db.insert(poolPlayerBaits).values(data).returning();
    return bait;
  }

  async equipPlayerBait(playerId: number, baitId: number): Promise<void> {
    await db.update(poolPlayerBaits)
      .set({ isEquipped: false })
      .where(eq(poolPlayerBaits.playerId, playerId));
    await db.update(poolPlayerBaits)
      .set({ isEquipped: true })
      .where(and(eq(poolPlayerBaits.playerId, playerId), eq(poolPlayerBaits.baitId, baitId)));
  }

  async upgradePlayerBait(id: number): Promise<PoolPlayerBait | undefined> {
    const bait = await this.getPlayerBait(id);
    if (!bait) return undefined;
    const [updated] = await db.update(poolPlayerBaits)
      .set({ upgradeLevel: bait.upgradeLevel + 1 })
      .where(eq(poolPlayerBaits.id, id))
      .returning();
    return updated;
  }

  // Pool Player Gear methods
  async getPlayerPoolGear(playerId: number): Promise<PoolPlayerGear[]> {
    return await db.select().from(poolPlayerGear).where(eq(poolPlayerGear.playerId, playerId));
  }

  async getPlayerPoolGearItem(id: number): Promise<PoolPlayerGear | undefined> {
    const [gear] = await db.select().from(poolPlayerGear).where(eq(poolPlayerGear.id, id));
    return gear;
  }

  async addPlayerPoolGear(data: InsertPoolPlayerGear): Promise<PoolPlayerGear> {
    const [gear] = await db.insert(poolPlayerGear).values(data).returning();
    return gear;
  }

  async equipPlayerPoolGear(playerId: number, gearId: number, slot: number): Promise<void> {
    await db.update(poolPlayerGear)
      .set({ isEquipped: false, equipSlot: null })
      .where(and(eq(poolPlayerGear.playerId, playerId), eq(poolPlayerGear.equipSlot, slot)));
    await db.update(poolPlayerGear)
      .set({ isEquipped: true, equipSlot: slot })
      .where(and(eq(poolPlayerGear.playerId, playerId), eq(poolPlayerGear.gearId, gearId)));
  }

  async unequipPlayerPoolGear(playerId: number, slot: number): Promise<void> {
    await db.update(poolPlayerGear)
      .set({ isEquipped: false, equipSlot: null })
      .where(and(eq(poolPlayerGear.playerId, playerId), eq(poolPlayerGear.equipSlot, slot)));
  }

  async upgradePlayerPoolGear(id: number): Promise<PoolPlayerGear | undefined> {
    const gear = await this.getPlayerPoolGearItem(id);
    if (!gear) return undefined;
    const [updated] = await db.update(poolPlayerGear)
      .set({ upgradeLevel: gear.upgradeLevel + 1 })
      .where(eq(poolPlayerGear.id, id))
      .returning();
    return updated;
  }

  // Pool Catches methods
  async getPoolCatches(playerId: number, limit: number = 20): Promise<PoolCatch[]> {
    return await db.select()
      .from(poolCatches)
      .where(eq(poolCatches.playerId, playerId))
      .orderBy(desc(poolCatches.createdAt))
      .limit(limit);
  }

  async createPoolCatch(data: InsertPoolCatch): Promise<PoolCatch> {
    const [capture] = await db.insert(poolCatches).values(data).returning();
    return capture;
  }

  // Pool Daily Quests methods
  async getPlayerDailyQuests(playerId: number): Promise<PoolDailyQuest[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return await db.select()
      .from(poolDailyQuests)
      .where(and(
        eq(poolDailyQuests.playerId, playerId),
        sql`${poolDailyQuests.questDate} >= ${today}`
      ));
  }

  async createPlayerDailyQuest(data: InsertPoolDailyQuest): Promise<PoolDailyQuest> {
    const [quest] = await db.insert(poolDailyQuests).values(data).returning();
    return quest;
  }

  async updateDailyQuestProgress(id: number, progress: number): Promise<PoolDailyQuest | undefined> {
    const quest = await db.select().from(poolDailyQuests).where(eq(poolDailyQuests.id, id));
    if (!quest.length) return undefined;
    
    const template = await this.getPoolQuestTemplate(quest[0].templateId);
    const isCompleted = progress >= (template?.targetAmount || 0);
    
    const [updated] = await db.update(poolDailyQuests)
      .set({ currentProgress: progress, isCompleted })
      .where(eq(poolDailyQuests.id, id))
      .returning();
    return updated;
  }

  async claimDailyQuest(id: number): Promise<PoolDailyQuest | undefined> {
    const [updated] = await db.update(poolDailyQuests)
      .set({ isClaimed: true })
      .where(eq(poolDailyQuests.id, id))
      .returning();
    return updated;
  }

  // Pool Player Fish Collection methods
  async getPlayerFishCollection(playerId: number): Promise<PoolPlayerFish[]> {
    return await db.select().from(poolPlayerFish).where(eq(poolPlayerFish.playerId, playerId));
  }

  async addOrUpdatePlayerFish(playerId: number, fishId: number): Promise<PoolPlayerFish> {
    const existing = await db.select()
      .from(poolPlayerFish)
      .where(and(eq(poolPlayerFish.playerId, playerId), eq(poolPlayerFish.fishId, fishId)));
    
    if (existing.length > 0) {
      const [updated] = await db.update(poolPlayerFish)
        .set({ timesCaught: existing[0].timesCaught + 1 })
        .where(eq(poolPlayerFish.id, existing[0].id))
        .returning();
      return updated;
    } else {
      const [newEntry] = await db.insert(poolPlayerFish)
        .values({ playerId, fishId, timesCaught: 1 })
        .returning();
      return newEntry;
    }
  }

  // Pool Leaderboard methods
  async getPoolLeaderboard(sortBy: 'xp' | 'gold', limit: number = 10): Promise<AuthUser[]> {
    const orderColumn = sortBy === 'xp' ? authUsers.totalXpEarned : authUsers.totalGoldEarned;
    return await db.select()
      .from(authUsers)
      .orderBy(desc(orderColumn))
      .limit(limit);
  }

  // Pool Reward Distribution method - grants fishing items to players
  async grantFishingItemToPlayer(playerId: number, section: 'fish' | 'rods' | 'baits', itemId: number): Promise<void> {
    switch (section) {
      case 'fish':
        // Add to player's fish collection
        await this.addOrUpdatePlayerFish(playerId, itemId);
        break;
      case 'rods':
        // Check if player already has this rod
        const existingRods = await this.getPlayerRods(playerId);
        const hasRod = existingRods.some(r => r.rodId === itemId);
        if (!hasRod) {
          await this.addPlayerRod({ playerId, rodId: itemId, isEquipped: false, upgradeLevel: 0 });
        }
        break;
      case 'baits':
        // Check if player already has this bait
        const existingBaits = await this.getPlayerBaits(playerId);
        const hasBait = existingBaits.some(b => b.baitId === itemId);
        if (!hasBait) {
          await this.addPlayerBait({ playerId, baitId: itemId, isEquipped: false, upgradeLevel: 0 });
        }
        break;
    }
  }

  // =============================================================================
  // SEASON METHODS
  // =============================================================================

  async getSeasons(): Promise<Season[]> {
    return await db.select().from(seasons).orderBy(desc(seasons.createdAt));
  }

  async getSeason(id: number): Promise<Season | undefined> {
    const [season] = await db.select().from(seasons).where(eq(seasons.id, id));
    return season;
  }

  async getActiveSeason(): Promise<Season | undefined> {
    const [season] = await db.select().from(seasons).where(eq(seasons.isActive, true));
    return season;
  }

  async createSeason(data: InsertSeason): Promise<Season> {
    const [season] = await db.insert(seasons).values(data).returning();
    return season;
  }

  async updateSeason(id: number, data: Partial<InsertSeason>): Promise<Season | undefined> {
    const [season] = await db.update(seasons)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(seasons.id, id))
      .returning();
    return season;
  }

  async deleteSeason(id: number): Promise<boolean> {
    const result = await db.delete(seasons).where(eq(seasons.id, id)).returning();
    return result.length > 0;
  }

  async activateSeason(id: number): Promise<Season | undefined> {
    // First deactivate all other seasons
    await db.update(seasons).set({ isActive: false, updatedAt: new Date() });
    
    // Get the current season to check if startDateTime is already set
    const currentSeason = await this.getSeason(id);
    
    // Then activate the specified season, setting startDateTime if not already set
    const now = new Date();
    const [season] = await db.update(seasons)
      .set({ 
        isActive: true, 
        updatedAt: now,
        // Only set startDateTime if it wasn't already set (first activation)
        startDateTime: currentSeason?.startDateTime ?? now,
      })
      .where(eq(seasons.id, id))
      .returning();
    
    // Reset all scores for this season
    if (season) {
      await this.resetSeasonScores(id);
    }
    
    return season;
  }

  async deactivateSeason(id: number): Promise<Season | undefined> {
    const now = new Date();
    const [season] = await db.update(seasons)
      .set({ 
        isActive: false, 
        updatedAt: now,
        // Record the deactivation time as the end date
        endDateTime: now,
      })
      .where(eq(seasons.id, id))
      .returning();
    return season;
  }

  // =============================================================================
  // SEASON SCORE METHODS
  // =============================================================================

  async getSeasonPlayerScores(seasonId: number): Promise<SeasonPlayerScore[]> {
    return await db.select().from(seasonPlayerScores)
      .where(eq(seasonPlayerScores.seasonId, seasonId))
      .orderBy(desc(seasonPlayerScores.totalPoints));
  }

  async getSeasonPlayerScore(seasonId: number, playerId: number): Promise<SeasonPlayerScore | undefined> {
    const [score] = await db.select().from(seasonPlayerScores)
      .where(and(
        eq(seasonPlayerScores.seasonId, seasonId),
        eq(seasonPlayerScores.playerId, playerId)
      ));
    return score;
  }

  async getSeasonCharacterScores(seasonId: number): Promise<SeasonCharacterScore[]> {
    return await db.select().from(seasonCharacterScores)
      .where(eq(seasonCharacterScores.seasonId, seasonId))
      .orderBy(desc(seasonCharacterScores.totalPoints));
  }

  async getSeasonCharacterScore(seasonId: number, characterId: number): Promise<SeasonCharacterScore | undefined> {
    const [score] = await db.select().from(seasonCharacterScores)
      .where(and(
        eq(seasonCharacterScores.seasonId, seasonId),
        eq(seasonCharacterScores.characterId, characterId)
      ));
    return score;
  }

  async getSeasonFactionScores(seasonId: number): Promise<SeasonFactionScore[]> {
    return await db.select().from(seasonFactionScores)
      .where(eq(seasonFactionScores.seasonId, seasonId))
      .orderBy(desc(seasonFactionScores.totalPoints));
  }

  async getSeasonFactionScore(seasonId: number, factionId: number): Promise<SeasonFactionScore | undefined> {
    const [score] = await db.select().from(seasonFactionScores)
      .where(and(
        eq(seasonFactionScores.seasonId, seasonId),
        eq(seasonFactionScores.factionId, factionId)
      ));
    return score;
  }

  // =============================================================================
  // SEASON SCORE EVENT METHODS
  // =============================================================================

  async getSeasonScoreEvents(seasonId: number): Promise<SeasonScoreEvent[]> {
    return await db.select().from(seasonScoreEvents)
      .where(eq(seasonScoreEvents.seasonId, seasonId))
      .orderBy(desc(seasonScoreEvents.createdAt));
  }

  async getPlayerSeasonScoreEvents(seasonId: number, playerId: number): Promise<SeasonScoreEvent[]> {
    return await db.select().from(seasonScoreEvents)
      .where(and(
        eq(seasonScoreEvents.seasonId, seasonId),
        eq(seasonScoreEvents.playerId, playerId)
      ))
      .orderBy(desc(seasonScoreEvents.createdAt));
  }

  async getCharacterScoreEventsAllSeasons(characterIds: number[]): Promise<SeasonScoreEvent[]> {
    if (characterIds.length === 0) return [];
    return await db.select().from(seasonScoreEvents)
      .where(inArray(seasonScoreEvents.characterId, characterIds));
  }

  async createSeasonScoreEvent(data: InsertSeasonScoreEvent): Promise<SeasonScoreEvent> {
    const [event] = await db.insert(seasonScoreEvents).values(data).returning();
    return event;
  }

  // =============================================================================
  // SEASON SCORE UPDATE METHODS
  // =============================================================================

  async updateSeasonPlayerScore(seasonId: number, playerId: number, points: number): Promise<SeasonPlayerScore> {
    // Try to update existing score
    const existing = await this.getSeasonPlayerScore(seasonId, playerId);
    
    if (existing) {
      const [updated] = await db.update(seasonPlayerScores)
        .set({ 
          totalPoints: existing.totalPoints + points,
          lastUpdatedAt: new Date()
        })
        .where(and(
          eq(seasonPlayerScores.seasonId, seasonId),
          eq(seasonPlayerScores.playerId, playerId)
        ))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(seasonPlayerScores)
        .values({ seasonId, playerId, totalPoints: points })
        .returning();
      return created;
    }
  }

  async updateSeasonCharacterScore(seasonId: number, characterId: number, points: number): Promise<SeasonCharacterScore> {
    const existing = await this.getSeasonCharacterScore(seasonId, characterId);
    
    if (existing) {
      const [updated] = await db.update(seasonCharacterScores)
        .set({ 
          totalPoints: existing.totalPoints + points,
          lastUpdatedAt: new Date()
        })
        .where(and(
          eq(seasonCharacterScores.seasonId, seasonId),
          eq(seasonCharacterScores.characterId, characterId)
        ))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(seasonCharacterScores)
        .values({ seasonId, characterId, totalPoints: points })
        .returning();
      return created;
    }
  }

  async updateSeasonFactionScore(seasonId: number, factionId: number, points: number): Promise<SeasonFactionScore> {
    const existing = await this.getSeasonFactionScore(seasonId, factionId);
    
    if (existing) {
      const [updated] = await db.update(seasonFactionScores)
        .set({ 
          totalPoints: existing.totalPoints + points,
          lastUpdatedAt: new Date()
        })
        .where(and(
          eq(seasonFactionScores.seasonId, seasonId),
          eq(seasonFactionScores.factionId, factionId)
        ))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(seasonFactionScores)
        .values({ seasonId, factionId, totalPoints: points })
        .returning();
      return created;
    }
  }

  async resetSeasonScores(seasonId: number): Promise<void> {
    // Delete all existing scores for this season (they start fresh)
    await db.delete(seasonPlayerScores).where(eq(seasonPlayerScores.seasonId, seasonId));
    await db.delete(seasonCharacterScores).where(eq(seasonCharacterScores.seasonId, seasonId));
    await db.delete(seasonFactionScores).where(eq(seasonFactionScores.seasonId, seasonId));
    await db.delete(seasonScoreEvents).where(eq(seasonScoreEvents.seasonId, seasonId));
  }

  // =============================================================================
  // ROSTER HELPER FOR SCORING
  // =============================================================================

  async getActiveRosterCharacterIds(playerId: number): Promise<number[]> {
    // Get all roster entries for this player that have a character assigned
    // Only slot 0 (primary slot) counts as "active" - slot 1 would be "bench"
    const rosterEntries = await db.select()
      .from(teamRoster)
      .where(and(
        eq(teamRoster.userId, playerId),
        eq(teamRoster.slotIndex, 0) // Only primary slots, not benched
      ));
    
    return rosterEntries
      .filter(entry => entry.characterId !== null)
      .map(entry => entry.characterId as number);
  }

  // =============================================================================
  // EMBERS CONFIGURATION
  // =============================================================================

  async getEmbersConfig(): Promise<EmbersConfig | undefined> {
    const [config] = await db.select().from(embersConfig).limit(1);
    return config;
  }

  async updateEmbersConfig(data: Partial<InsertEmbersConfig>): Promise<EmbersConfig> {
    const existing = await this.getEmbersConfig();
    
    if (existing) {
      const [updated] = await db.update(embersConfig)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(embersConfig.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(embersConfig)
        .values({ ...data })
        .returning();
      return created;
    }
  }

  // =============================================================================
  // CHASE CONFIGURATION
  // =============================================================================

  async getChaseConfig(): Promise<ChaseConfig | undefined> {
    const [config] = await db.select().from(chaseConfig).limit(1);
    return config;
  }

  async updateChaseConfig(data: Partial<InsertChaseConfig>): Promise<ChaseConfig> {
    const existing = await this.getChaseConfig();
    
    if (existing) {
      const [updated] = await db.update(chaseConfig)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(chaseConfig.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(chaseConfig)
        .values({ ...data })
        .returning();
      return created;
    }
  }

  // =============================================================================
  // ACHIEVEMENT CATEGORIES
  // =============================================================================

  async getAchievementCategories(): Promise<AchievementCategory[]> {
    return await db.select().from(achievementCategories).orderBy(asc(achievementCategories.sortOrder), asc(achievementCategories.name));
  }

  async getAchievementCategory(id: number): Promise<AchievementCategory | undefined> {
    const [category] = await db.select().from(achievementCategories).where(eq(achievementCategories.id, id));
    return category;
  }

  async createAchievementCategory(data: InsertAchievementCategory): Promise<AchievementCategory> {
    const [category] = await db.insert(achievementCategories).values(data).returning();
    return category;
  }

  async updateAchievementCategory(id: number, data: UpdateAchievementCategory): Promise<AchievementCategory | undefined> {
    const [category] = await db.update(achievementCategories)
      .set(data)
      .where(eq(achievementCategories.id, id))
      .returning();
    return category;
  }

  async deleteAchievementCategory(id: number): Promise<boolean> {
    const result = await db.delete(achievementCategories).where(eq(achievementCategories.id, id)).returning();
    return result.length > 0;
  }

  // =============================================================================
  // ACHIEVEMENTS
  // =============================================================================

  async getAchievements(): Promise<Achievement[]> {
    return await db.select().from(achievements).orderBy(asc(achievements.name));
  }

  async getAchievement(id: number): Promise<Achievement | undefined> {
    const [achievement] = await db.select().from(achievements).where(eq(achievements.id, id));
    return achievement;
  }

  async createAchievement(data: InsertAchievement): Promise<Achievement> {
    const [achievement] = await db.insert(achievements).values(data).returning();
    return achievement;
  }

  async updateAchievement(id: number, data: UpdateAchievement): Promise<Achievement | undefined> {
    const [achievement] = await db.update(achievements)
      .set(data)
      .where(eq(achievements.id, id))
      .returning();
    return achievement;
  }

  async deleteAchievement(id: number): Promise<boolean> {
    const result = await db.delete(achievements).where(eq(achievements.id, id)).returning();
    return result.length > 0;
  }

  // =============================================================================
  // ACHIEVEMENT LEVELS
  // =============================================================================

  async getAchievementLevels(achievementId: number): Promise<AchievementLevel[]> {
    return await db.select().from(achievementLevels)
      .where(eq(achievementLevels.achievementId, achievementId))
      .orderBy(asc(achievementLevels.levelNumber));
  }

  async getAchievementLevel(id: number): Promise<AchievementLevel | undefined> {
    const [level] = await db.select().from(achievementLevels).where(eq(achievementLevels.id, id));
    return level;
  }

  async createAchievementLevel(data: InsertAchievementLevel): Promise<AchievementLevel> {
    const [level] = await db.insert(achievementLevels).values(data).returning();
    return level;
  }

  async updateAchievementLevel(id: number, data: UpdateAchievementLevel): Promise<AchievementLevel | undefined> {
    const [level] = await db.update(achievementLevels)
      .set(data)
      .where(eq(achievementLevels.id, id))
      .returning();
    return level;
  }

  async deleteAchievementLevel(id: number): Promise<boolean> {
    const result = await db.delete(achievementLevels).where(eq(achievementLevels.id, id)).returning();
    return result.length > 0;
  }

  async getAllAchievementLevels(): Promise<AchievementLevel[]> {
    return await db.select().from(achievementLevels).orderBy(asc(achievementLevels.achievementId), asc(achievementLevels.levelNumber));
  }

  // =============================================================================
  // USER ACHIEVEMENTS
  // =============================================================================

  async getUserAchievements(userId: number): Promise<UserAchievement[]> {
    return await db.select().from(userAchievements)
      .where(eq(userAchievements.userId, userId))
      .orderBy(desc(userAchievements.earnedAt));
  }

  async getUserAchievementByLevel(userId: number, achievementLevelId: number): Promise<UserAchievement | undefined> {
    const [userAchievement] = await db.select().from(userAchievements)
      .where(and(
        eq(userAchievements.userId, userId),
        eq(userAchievements.achievementLevelId, achievementLevelId)
      ));
    return userAchievement;
  }

  async awardAchievementLevel(userId: number, achievementLevelId: number): Promise<UserAchievement | undefined> {
    // Check if user already has this achievement level
    const existing = await this.getUserAchievementByLevel(userId, achievementLevelId);
    if (existing) return existing;

    // Check if achievement level exists
    const level = await this.getAchievementLevel(achievementLevelId);
    if (!level) return undefined;

    // Check if user already has ANY level of this achievement (unique constraint on user_id, achievement_id)
    const existingAchievement = await db.select()
      .from(userAchievements)
      .where(and(
        eq(userAchievements.userId, userId),
        eq(userAchievements.achievementId, level.achievementId)
      ))
      .limit(1);
    
    if (existingAchievement.length > 0) {
      // Update existing record to the new level instead of inserting
      const [updated] = await db.update(userAchievements)
        .set({ achievementLevelId, awardedAt: new Date(), rewardsClaimed: false })
        .where(and(
          eq(userAchievements.userId, userId),
          eq(userAchievements.achievementId, level.achievementId)
        ))
        .returning();
      return updated;
    }

    const [userAchievement] = await db.insert(userAchievements)
      .values({ userId, achievementId: level.achievementId, achievementLevelId })
      .returning();
    return userAchievement;
  }

  async markAchievementRewardsClaimed(userId: number, achievementLevelId: number): Promise<UserAchievement | undefined> {
    const [userAchievement] = await db.update(userAchievements)
      .set({ rewardsClaimed: true })
      .where(and(
        eq(userAchievements.userId, userId),
        eq(userAchievements.achievementLevelId, achievementLevelId)
      ))
      .returning();
    return userAchievement;
  }

  async getAchievementAnalytics(): Promise<{
    achievementId: number;
    achievementName: string;
    levelNumber: number;
    awardedCount: number;
    lastAwardedAt: Date | null;
    lastPlayerUsername: string | null;
  }[]> {
    const allAchievements = await this.getAchievements();
    const allLevels = await this.getAllAchievementLevels();
    
    const results = await Promise.all(allLevels.map(async (level) => {
      const achievement = allAchievements.find(a => a.id === level.achievementId);
      if (!achievement) return null;

      const awards = await db.select({
        earnedAt: userAchievements.earnedAt,
        userId: userAchievements.userId,
      })
        .from(userAchievements)
        .where(eq(userAchievements.achievementLevelId, level.id))
        .orderBy(desc(userAchievements.earnedAt));

      const awardedCount = awards.length;
      let lastAwardedAt: Date | null = null;
      let lastPlayerUsername: string | null = null;

      if (awards.length > 0) {
        lastAwardedAt = awards[0].earnedAt;
        const lastUser = await db.select({ username: authUsers.username })
          .from(authUsers)
          .where(eq(authUsers.id, awards[0].userId));
        if (lastUser.length > 0) {
          lastPlayerUsername = lastUser[0].username;
        }
      }

      return {
        achievementId: achievement.id,
        achievementName: achievement.name,
        levelNumber: level.levelNumber,
        awardedCount,
        lastAwardedAt,
        lastPlayerUsername,
      };
    }));

    return results.filter((r): r is NonNullable<typeof r> => r !== null);
  }

  // =============================================================================
  // PLAYER STATS
  // =============================================================================

  async getPlayerStats(userId: number): Promise<PlayerStats | undefined> {
    const [stats] = await db.select().from(playerStats)
      .where(eq(playerStats.userId, userId));
    return stats;
  }

  async getOrCreatePlayerStats(userId: number): Promise<PlayerStats> {
    let stats = await this.getPlayerStats(userId);
    if (!stats) {
      const [newStats] = await db.insert(playerStats)
        .values({ userId })
        .returning();
      stats = newStats;
    }
    return stats;
  }

  async incrementPlayerStat(userId: number, statName: string, amount: number = 1): Promise<PlayerStats> {
    await this.getOrCreatePlayerStats(userId);
    
    // Map stat name to column name using snake_case to camelCase conversion
    const columnMap: Record<string, keyof typeof playerStats.$inferSelect> = {
      'battles_won': 'battlesWon',
      'battles_lost': 'battlesLost',
      'total_damage_dealt': 'totalDamageDealt',
      'enemies_defeated': 'enemiesDefeated',
      'gear_collected': 'gearCollected',
      'treasures_found': 'treasuresFound',
      'crafting_materials_gathered': 'craftingMaterialsGathered',
      'recipes_unlocked': 'recipesUnlocked',
      'gold_earned': 'goldEarned',
      'gold_spent': 'goldSpent',
      'missions_completed': 'missionsCompleted',
      'items_crafted': 'itemsCrafted',
      'nodes_explored': 'nodesExplored',
      'quests_completed': 'questsCompleted',
      'embers_games_played': 'embersGamesPlayed',
      'embers_games_won': 'embersGamesWon',
      'chase_games_played': 'chaseGamesPlayed',
      'chase_games_won': 'chaseGamesWon',
      'buildings_built': 'buildingsBuilt',
      'buildings_upgraded': 'buildingsUpgraded',
      'characters_created': 'charactersCreated',
      'levels_gained': 'levelsGained',
      'days_logged_in': 'daysLoggedIn',
      'login_streak': 'loginStreak',
      'tower_runs': 'towerRuns',
      'tower_wins': 'towerWins',
      'tower_deaths': 'towerDeaths',
      'daily_claims': 'dailyClaims',
      'duels_played': 'duelsPlayed',
      'duels_won': 'duelsWon',
      'duels_lost': 'duelsLost',
    };

    const columnName = columnMap[statName];
    if (!columnName) {
      throw new Error(`Unknown stat: ${statName}`);
    }

    const [stats] = await db.update(playerStats)
      .set({ 
        [columnName]: sql`${playerStats[columnName]} + ${amount}`,
        updatedAt: new Date()
      })
      .where(eq(playerStats.userId, userId))
      .returning();
    
    return stats;
  }

  async updatePlayerStats(userId: number, updates: Partial<PlayerStats>): Promise<PlayerStats | undefined> {
    const [stats] = await db.update(playerStats)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(playerStats.userId, userId))
      .returning();
    return stats;
  }

  async recordUserLogin(userId: number): Promise<{ daysLoggedIn: number; loginStreak: number; isNewDay: boolean }> {
    const stats = await this.getOrCreatePlayerStats(userId);
    const now = new Date();
    
    // Get UTC date strings for comparison (YYYY-MM-DD format)
    const todayUTC = now.toISOString().split('T')[0];
    const lastLoginUTC = stats.lastLoginDate 
      ? new Date(stats.lastLoginDate).toISOString().split('T')[0] 
      : null;
    
    // If already logged in today, don't increment
    if (lastLoginUTC === todayUTC) {
      return { 
        daysLoggedIn: stats.daysLoggedIn, 
        loginStreak: stats.loginStreak, 
        isNewDay: false 
      };
    }
    
    // Calculate new values
    let newDaysLoggedIn = stats.daysLoggedIn + 1;
    let newLoginStreak = 1; // Default to 1 (new streak)
    
    if (lastLoginUTC) {
      // Check if yesterday (consecutive day)
      const lastDate = new Date(lastLoginUTC);
      const yesterday = new Date(todayUTC);
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayUTC = yesterday.toISOString().split('T')[0];
      
      if (lastLoginUTC === yesterdayUTC) {
        // Consecutive day - increment streak
        newLoginStreak = stats.loginStreak + 1;
      }
      // Otherwise streak resets to 1 (already set above)
    }
    
    // Update stats
    await db.update(playerStats)
      .set({ 
        daysLoggedIn: newDaysLoggedIn,
        loginStreak: newLoginStreak,
        lastLoginDate: now,
        updatedAt: now
      })
      .where(eq(playerStats.userId, userId));
    
    return { 
      daysLoggedIn: newDaysLoggedIn, 
      loginStreak: newLoginStreak, 
      isNewDay: true 
    };
  }

  // =============================================================================
  // THE TOWER - ROGUELIKE GAME MODE
  // =============================================================================

  async getTowerSettings(): Promise<TowerSettings | undefined> {
    const [settings] = await db.select().from(towerSettings).limit(1);
    return settings;
  }

  async updateTowerSettings(data: Partial<InsertTowerSettings>): Promise<TowerSettings> {
    const existing = await this.getTowerSettings();
    if (existing) {
      const [updated] = await db.update(towerSettings)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(towerSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(towerSettings)
        .values({ ...data } as InsertTowerSettings)
        .returning();
      return created;
    }
  }

  async getTowerLevels(): Promise<TowerLevel[]> {
    return await db.select().from(towerLevels).orderBy(asc(towerLevels.levelNumber));
  }

  async getTowerLevel(levelNumber: number): Promise<TowerLevel | undefined> {
    const [level] = await db.select().from(towerLevels)
      .where(eq(towerLevels.levelNumber, levelNumber));
    return level;
  }

  async getTowerLevelById(id: number): Promise<TowerLevel | undefined> {
    const [level] = await db.select().from(towerLevels)
      .where(eq(towerLevels.id, id));
    return level;
  }

  async createTowerLevel(data: InsertTowerLevel): Promise<TowerLevel> {
    const [level] = await db.insert(towerLevels).values(data).returning();
    return level;
  }

  async updateTowerLevel(id: number, data: Partial<InsertTowerLevel>): Promise<TowerLevel | undefined> {
    const [level] = await db.update(towerLevels)
      .set(data)
      .where(eq(towerLevels.id, id))
      .returning();
    return level;
  }

  async deleteTowerLevel(id: number): Promise<boolean> {
    const result = await db.delete(towerLevels)
      .where(eq(towerLevels.id, id))
      .returning();
    return result.length > 0;
  }

  async getTowerRuns(userId: number): Promise<TowerRun[]> {
    return await db.select().from(towerRuns)
      .where(eq(towerRuns.userId, userId))
      .orderBy(desc(towerRuns.startedAt));
  }

  async getActiveTowerRun(userId: number): Promise<TowerRun | undefined> {
    const [run] = await db.select().from(towerRuns)
      .where(and(
        eq(towerRuns.userId, userId),
        eq(towerRuns.status, 'active')
      ));
    return run;
  }

  async getTowerRun(id: number): Promise<TowerRun | undefined> {
    const [run] = await db.select().from(towerRuns)
      .where(eq(towerRuns.id, id));
    return run;
  }

  async createTowerRun(data: InsertTowerRun): Promise<TowerRun> {
    const [run] = await db.insert(towerRuns).values(data).returning();
    return run;
  }

  async updateTowerRun(id: number, data: Partial<InsertTowerRun>): Promise<TowerRun | undefined> {
    const [run] = await db.update(towerRuns)
      .set(data)
      .where(eq(towerRuns.id, id))
      .returning();
    return run;
  }

  async endTowerRun(id: number, status: 'death' | 'exit' | 'victory'): Promise<TowerRun | undefined> {
    const [run] = await db.update(towerRuns)
      .set({ status, endedAt: new Date() })
      .where(eq(towerRuns.id, id))
      .returning();
    return run;
  }

  // Chat methods
  async getChatMessages(limit: number = 100): Promise<ChatMessage[]> {
    return await db.select().from(chatMessages)
      .orderBy(desc(chatMessages.createdAt))
      .limit(limit);
  }

  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const [newMessage] = await db.insert(chatMessages).values(message).returning();
    return newMessage;
  }
  
  // Share Config methods
  async getShareConfigs(): Promise<ShareConfig[]> {
    return await db.select().from(shareConfigs);
  }

  async getShareConfigByFeature(feature: string): Promise<ShareConfig | undefined> {
    const [config] = await db.select().from(shareConfigs).where(eq(shareConfigs.feature, feature));
    return config;
  }

  async upsertShareConfig(data: InsertShareConfig): Promise<ShareConfig> {
    const existing = await this.getShareConfigByFeature(data.feature);
    if (existing) {
      const [updated] = await db
        .update(shareConfigs)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(shareConfigs.feature, data.feature))
        .returning();
      return updated;
    }
    const [created] = await db.insert(shareConfigs).values(data).returning();
    return created;
  }
  
  // AI Chat Config methods
  async getAiChatConfig(): Promise<AiChatConfig | undefined> {
    const [config] = await db.select().from(aiChatConfig).limit(1);
    return config;
  }

  async updateAiChatConfig(data: Partial<InsertAiChatConfig>): Promise<AiChatConfig> {
    const existing = await this.getAiChatConfig();
    if (existing) {
      const [updated] = await db
        .update(aiChatConfig)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(aiChatConfig.id, existing.id))
        .returning();
      return updated;
    }
    // Create new if doesn't exist
    const [created] = await db.insert(aiChatConfig).values({
      systemPromptTemplate: data.systemPromptTemplate || 'You are {{character_name}}.',
      model: data.model || 'gpt-4o',
      maxTokens: data.maxTokens || 1000,
      temperature: data.temperature || 0.8,
      includeBattleHistory: data.includeBattleHistory ?? true,
      includeEquippedGear: data.includeEquippedGear ?? true,
      includeInventory: data.includeInventory ?? false,
      maxHistoryMessages: data.maxHistoryMessages || 10,
      useConversationsApi: data.useConversationsApi ?? false,
      voiceProvider: data.voiceProvider || 'openai',
      grokVoice: data.grokVoice || 'sage',
      grokEnableWebSearch: data.grokEnableWebSearch ?? false,
      grokEnableXSearch: data.grokEnableXSearch ?? false,
    }).returning();
    return created;
  }

  // Character Chat Message methods
  async getCharacterChatMessages(characterId: number, userId: number, limit: number = 20): Promise<CharacterChatMessage[]> {
    return await db.select()
      .from(characterChatMessages)
      .where(and(
        eq(characterChatMessages.characterId, characterId),
        eq(characterChatMessages.userId, userId)
      ))
      .orderBy(asc(characterChatMessages.createdAt))
      .limit(limit);
  }

  async createCharacterChatMessage(message: InsertCharacterChatMessage): Promise<CharacterChatMessage> {
    const [newMessage] = await db.insert(characterChatMessages).values(message).returning();
    return newMessage;
  }

  async clearCharacterChatMessages(characterId: number, userId: number): Promise<void> {
    await db.delete(characterChatMessages).where(and(
      eq(characterChatMessages.characterId, characterId),
      eq(characterChatMessages.userId, userId)
    ));
  }

  // Character Conversation methods (OpenAI Conversations API)
  async getCharacterConversations(characterId: number, userId: number): Promise<CharacterConversation[]> {
    return await db.select()
      .from(characterConversations)
      .where(and(
        eq(characterConversations.characterId, characterId),
        eq(characterConversations.userId, userId)
      ))
      .orderBy(desc(characterConversations.lastMessageAt));
  }

  async getCharacterConversation(id: number): Promise<CharacterConversation | undefined> {
    const [conversation] = await db.select()
      .from(characterConversations)
      .where(eq(characterConversations.id, id));
    return conversation;
  }

  async getCharacterConversationByOpenAIId(openaiConversationId: string): Promise<CharacterConversation | undefined> {
    const [conversation] = await db.select()
      .from(characterConversations)
      .where(eq(characterConversations.openaiConversationId, openaiConversationId));
    return conversation;
  }

  async getActiveCharacterConversation(characterId: number, userId: number): Promise<CharacterConversation | undefined> {
    const [conversation] = await db.select()
      .from(characterConversations)
      .where(and(
        eq(characterConversations.characterId, characterId),
        eq(characterConversations.userId, userId),
        eq(characterConversations.status, 'active')
      ))
      .orderBy(desc(characterConversations.lastMessageAt))
      .limit(1);
    return conversation;
  }

  async createCharacterConversation(data: InsertCharacterConversation): Promise<CharacterConversation> {
    const [conversation] = await db.insert(characterConversations)
      .values(data)
      .returning();
    return conversation;
  }

  async updateCharacterConversation(id: number, data: Partial<CharacterConversation>): Promise<CharacterConversation | undefined> {
    const [updated] = await db.update(characterConversations)
      .set(data)
      .where(eq(characterConversations.id, id))
      .returning();
    return updated;
  }

  async archiveCharacterConversation(id: number): Promise<CharacterConversation | undefined> {
    const [archived] = await db.update(characterConversations)
      .set({ status: 'archived' })
      .where(eq(characterConversations.id, id))
      .returning();
    return archived;
  }

  async deleteCharacterConversation(id: number): Promise<boolean> {
    const result = await db.delete(characterConversations)
      .where(eq(characterConversations.id, id))
      .returning();
    return result.length > 0;
  }

  // Character Events methods
  async getCharacterEvents(): Promise<CharacterEvent[]> {
    return await db.select().from(characterEvents).orderBy(desc(characterEvents.createdAt));
  }

  async getCharacterEvent(id: number): Promise<CharacterEvent | undefined> {
    const [event] = await db.select().from(characterEvents).where(eq(characterEvents.id, id));
    return event;
  }

  async getActiveCharacterEvents(): Promise<CharacterEvent[]> {
    return await db.select().from(characterEvents).where(eq(characterEvents.isActive, true));
  }

  async createCharacterEvent(event: InsertCharacterEvent): Promise<CharacterEvent> {
    const [created] = await db.insert(characterEvents).values(event).returning();
    return created;
  }

  async updateCharacterEvent(id: number, event: Partial<InsertCharacterEvent>): Promise<CharacterEvent | undefined> {
    const [updated] = await db.update(characterEvents)
      .set({ ...event, updatedAt: new Date() })
      .where(eq(characterEvents.id, id))
      .returning();
    return updated;
  }

  async deleteCharacterEvent(id: number): Promise<boolean> {
    const result = await db.delete(characterEvents).where(eq(characterEvents.id, id)).returning();
    return result.length > 0;
  }

  // Character Event Settings methods
  async getCharacterEventSettings(): Promise<CharacterEventSettings | undefined> {
    const [settings] = await db.select().from(characterEventSettings).limit(1);
    return settings;
  }

  async updateCharacterEventSettings(data: Partial<InsertCharacterEventSettings>): Promise<CharacterEventSettings> {
    const existing = await this.getCharacterEventSettings();
    if (existing) {
      const [updated] = await db.update(characterEventSettings)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(characterEventSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(characterEventSettings)
        .values({ frequencyMinutes: 60, isEnabled: true, ...data })
        .returning();
      return created;
    }
  }

  // Character Event Logs methods
  async getCharacterEventLogs(characterId: number, limit: number = 50): Promise<CharacterEventLog[]> {
    return await db.select().from(characterEventLogs)
      .where(eq(characterEventLogs.characterId, characterId))
      .orderBy(desc(characterEventLogs.createdAt))
      .limit(limit);
  }

  async createCharacterEventLog(log: InsertCharacterEventLog): Promise<CharacterEventLog> {
    const [created] = await db.insert(characterEventLogs).values(log).returning();
    return created;
  }

  async getAllCharacterEventLogs(limit: number = 100): Promise<CharacterEventLog[]> {
    return await db.select().from(characterEventLogs)
      .orderBy(desc(characterEventLogs.createdAt))
      .limit(limit);
  }

  async getCharacterEventLogsByDateRange(startDate: Date, endDate?: Date): Promise<CharacterEventLog[]> {
    const conditions = [gte(characterEventLogs.createdAt, startDate)];
    if (endDate) {
      conditions.push(lte(characterEventLogs.createdAt, endDate));
    }
    return await db.select().from(characterEventLogs)
      .where(and(...conditions))
      .orderBy(desc(characterEventLogs.createdAt));
  }

  async getCharacterScoringLog(characterId: number, seasonId?: number | null): Promise<CharacterLogEntry[]> {
    const logs: CharacterLogEntry[] = [];
    
    // Get all seasons for name lookup
    const allSeasons = await db.select().from(seasons);
    const seasonMap = new Map(allSeasons.map(s => [s.id, s.name]));
    
    // Get active season
    const activeSeason = await this.getActiveSeason();
    const activeSeasonId = activeSeason?.id;
    
    // 1. Get character event logs (Moments)
    const momentLogs = await db.select().from(characterEventLogs)
      .where(eq(characterEventLogs.characterId, characterId))
      .orderBy(desc(characterEventLogs.createdAt));
    
    for (const log of momentLogs) {
      // For Moments, we don't have seasonId stored directly, so we need to check if there was an active season at that time
      // For now, we'll attribute to active season at time of creation if exists
      // This is a simplification - ideally we'd store seasonId in characterEventLogs
      const logSeasonId = activeSeasonId; // Simplified: assume current active season
      const logSeasonName = logSeasonId ? seasonMap.get(logSeasonId) || null : null;
      
      // Filter by season if specified
      if (seasonId !== undefined && seasonId !== null && logSeasonId !== seasonId) {
        continue;
      }
      
      logs.push({
        id: log.id,
        type: 'moment',
        date: log.createdAt.toISOString(),
        eventName: log.eventName,
        won: log.success,
        points: log.pointsChange,
        seasonId: logSeasonId || null,
        seasonName: logSeasonName,
        checkDetails: log.checkDetails as CharacterLogEntry['checkDetails'],
      });
    }
    
    // 2. Get scenario score events (Battles)
    const battleConditions = [eq(seasonScoreEvents.characterId, characterId)];
    if (seasonId !== undefined && seasonId !== null) {
      battleConditions.push(eq(seasonScoreEvents.seasonId, seasonId));
    }
    
    const battleLogs = await db.select({
      scoreEvent: seasonScoreEvents,
      execution: scenarioExecutions,
      event: events,
      season: seasons,
    })
      .from(seasonScoreEvents)
      .leftJoin(scenarioExecutions, eq(seasonScoreEvents.scenarioExecutionId, scenarioExecutions.id))
      .leftJoin(events, eq(scenarioExecutions.eventId, events.id))
      .leftJoin(seasons, eq(seasonScoreEvents.seasonId, seasons.id))
      .where(and(...battleConditions))
      .orderBy(desc(seasonScoreEvents.createdAt));
    
    for (const row of battleLogs) {
      // Determine if this was a win for this character
      // Check metadata or execution results to determine win/loss
      const metadata = row.scoreEvent.metadata as Record<string, any> | null;
      const won = metadata?.isWinner === true || row.scoreEvent.points > 0;
      
      logs.push({
        id: row.scoreEvent.id,
        type: 'battle',
        date: row.scoreEvent.createdAt.toISOString(),
        eventName: row.event?.title || 'Battle',
        won: won,
        points: row.scoreEvent.points,
        seasonId: row.scoreEvent.seasonId,
        seasonName: row.season?.name || null,
        metadata: metadata || undefined,
      });
    }
    
    // Sort combined logs by date descending
    logs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    return logs;
  }

  async getCharacterScoringLogPaginated(characterId: number, options: { seasonId?: number | null; limit?: number; offset?: number }): Promise<{ data: CharacterLogEntry[]; total: number }> {
    const { seasonId, limit = 50, offset = 0 } = options;
    
    // Get all logs first (we need to combine two sources)
    const allLogs = await this.getCharacterScoringLog(characterId, seasonId);
    const total = allLogs.length;
    
    // Apply pagination
    const data = allLogs.slice(offset, offset + limit);
    
    return { data, total };
  }

  // Player Gear History methods
  async createPlayerGearHistory(entry: InsertPlayerGearHistory): Promise<PlayerGearHistory> {
    const [created] = await db.insert(playerGearHistory).values(entry).returning();
    return created;
  }

  async getPlayerGearHistory(userId: number, limit: number = 100): Promise<PlayerGearHistory[]> {
    return await db.select().from(playerGearHistory)
      .where(eq(playerGearHistory.userId, userId))
      .orderBy(desc(playerGearHistory.createdAt))
      .limit(limit);
  }

  async getPlayerGearLeaderboard(): Promise<{ userId: number; username: string; totalGear: number; portrait: string | null }[]> {
    const results = await db
      .select({
        userId: playerGearHistory.userId,
        username: authUsers.username,
        portrait: authUsers.portrait,
        totalGear: sql<number>`count(*)::int`.as('totalGear')
      })
      .from(playerGearHistory)
      .innerJoin(authUsers, eq(playerGearHistory.userId, authUsers.id))
      .groupBy(playerGearHistory.userId, authUsers.username, authUsers.portrait)
      .orderBy(desc(sql`count(*)`));
    
    return results;
  }

  // Chat NPC methods
  async getChatNpcs(): Promise<ChatNpc[]> {
    return await db.select().from(chatNpcs).orderBy(chatNpcs.name);
  }

  async getChatNpc(id: number): Promise<ChatNpc | undefined> {
    const [npc] = await db.select().from(chatNpcs).where(eq(chatNpcs.id, id));
    return npc;
  }

  async getChatNpcByName(name: string): Promise<ChatNpc | undefined> {
    const [npc] = await db.select().from(chatNpcs).where(eq(chatNpcs.name, name));
    return npc;
  }

  async getActiveChatNpcs(): Promise<ChatNpc[]> {
    return await db.select().from(chatNpcs).where(eq(chatNpcs.isActive, true)).orderBy(chatNpcs.name);
  }

  async createChatNpc(npc: InsertChatNpc): Promise<ChatNpc> {
    const [created] = await db.insert(chatNpcs).values(npc).returning();
    return created;
  }

  async updateChatNpc(id: number, npc: Partial<InsertChatNpc>): Promise<ChatNpc | undefined> {
    const [updated] = await db
      .update(chatNpcs)
      .set({ ...npc, updatedAt: new Date() })
      .where(eq(chatNpcs.id, id))
      .returning();
    return updated;
  }

  async deleteChatNpc(id: number): Promise<boolean> {
    const result = await db.delete(chatNpcs).where(eq(chatNpcs.id, id)).returning();
    return result.length > 0;
  }

  // Chat NPC Conversation methods
  async getChatNpcConversations(npcId: number, userId: number): Promise<ChatNpcConversation[]> {
    return await db.select().from(chatNpcConversations)
      .where(and(
        eq(chatNpcConversations.npcId, npcId),
        eq(chatNpcConversations.userId, userId)
      ))
      .orderBy(desc(chatNpcConversations.createdAt));
  }

  async getChatNpcConversation(id: number): Promise<ChatNpcConversation | undefined> {
    const [conversation] = await db.select().from(chatNpcConversations)
      .where(eq(chatNpcConversations.id, id));
    return conversation;
  }

  async getChatNpcConversationByOpenAIId(openaiConversationId: string): Promise<ChatNpcConversation | undefined> {
    const [conversation] = await db.select().from(chatNpcConversations)
      .where(eq(chatNpcConversations.openaiConversationId, openaiConversationId));
    return conversation;
  }

  async getActiveChatNpcConversation(npcId: number, userId: number): Promise<ChatNpcConversation | undefined> {
    const [conversation] = await db.select().from(chatNpcConversations)
      .where(and(
        eq(chatNpcConversations.npcId, npcId),
        eq(chatNpcConversations.userId, userId),
        eq(chatNpcConversations.status, 'active')
      ))
      .orderBy(desc(chatNpcConversations.createdAt));
    return conversation;
  }

  async createChatNpcConversation(data: InsertChatNpcConversation): Promise<ChatNpcConversation> {
    const [created] = await db.insert(chatNpcConversations).values(data).returning();
    return created;
  }

  async updateChatNpcConversation(id: number, data: Partial<ChatNpcConversation>): Promise<ChatNpcConversation | undefined> {
    const [updated] = await db
      .update(chatNpcConversations)
      .set(data)
      .where(eq(chatNpcConversations.id, id))
      .returning();
    return updated;
  }

  async deleteChatNpcConversation(id: number): Promise<boolean> {
    const result = await db.delete(chatNpcConversations).where(eq(chatNpcConversations.id, id)).returning();
    return result.length > 0;
  }

  // Site Settings methods
  async getSiteSetting(key: string): Promise<SiteSetting | undefined> {
    const [setting] = await db.select().from(siteSettings).where(eq(siteSettings.key, key));
    return setting;
  }

  async upsertSiteSetting(key: string, value: string | null): Promise<SiteSetting> {
    const [result] = await db.insert(siteSettings)
      .values({ key, value })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: { value, updatedAt: new Date() }
      })
      .returning();
    return result;
  }
  
  // Duels methods
  async getDuelConfig(): Promise<DuelConfig | undefined> {
    const [config] = await db.select().from(duelConfig).limit(1);
    return config;
  }

  async updateDuelConfig(config: Partial<InsertDuelConfig>): Promise<DuelConfig> {
    const existing = await this.getDuelConfig();
    if (existing) {
      const [result] = await db.update(duelConfig)
        .set({ ...config, updatedAt: new Date() })
        .where(eq(duelConfig.id, existing.id))
        .returning();
      return result;
    } else {
      const [result] = await db.insert(duelConfig)
        .values({
          winnerInfluence: config.winnerInfluence ?? 0,
          loserInfluence: config.loserInfluence ?? 0,
          winnerLootTableId: config.winnerLootTableId ?? null,
          loserLootTableId: config.loserLootTableId ?? null,
          isEnabled: config.isEnabled ?? true,
        })
        .returning();
      return result;
    }
  }

  async getDuelQueue(): Promise<DuelQueue[]> {
    return await db.select().from(duelQueue).orderBy(asc(duelQueue.queuedAt));
  }

  async getDuelQueueEntry(userId: number): Promise<DuelQueue | undefined> {
    const [entry] = await db.select().from(duelQueue).where(eq(duelQueue.userId, userId));
    return entry;
  }

  async getFirstQueuedOpponent(excludeUserId: number): Promise<DuelQueue | undefined> {
    const [entry] = await db.select()
      .from(duelQueue)
      .where(ne(duelQueue.userId, excludeUserId))
      .orderBy(asc(duelQueue.queuedAt))
      .limit(1);
    return entry;
  }

  async addToQueue(entry: InsertDuelQueue): Promise<DuelQueue> {
    const [result] = await db.insert(duelQueue).values(entry).returning();
    return result;
  }

  async removeFromQueue(userId: number): Promise<boolean> {
    const result = await db.delete(duelQueue).where(eq(duelQueue.userId, userId));
    return (result.rowCount ?? 0) > 0;
  }

  async getDuel(id: number): Promise<Duel | undefined> {
    const [duelRecord] = await db.select().from(duels).where(eq(duels.id, id));
    return duelRecord;
  }

  async getDuelsForUser(userId: number): Promise<Duel[]> {
    return await db.select()
      .from(duels)
      .where(or(eq(duels.player1Id, userId), eq(duels.player2Id, userId)))
      .orderBy(desc(duels.createdAt));
  }

  async getPendingDuelsForUser(userId: number): Promise<Duel[]> {
    return await db.select()
      .from(duels)
      .where(
        and(
          or(eq(duels.player1Id, userId), eq(duels.player2Id, userId)),
          eq(duels.status, 'completed'),
          or(
            and(eq(duels.player1Id, userId), sql`${duels.player1ViewedAt} IS NULL`),
            and(eq(duels.player2Id, userId), sql`${duels.player2ViewedAt} IS NULL`)
          )
        )
      )
      .orderBy(desc(duels.createdAt));
  }

  async createDuel(duel: InsertDuel): Promise<Duel> {
    const [result] = await db.insert(duels).values(duel).returning();
    return result;
  }

  async updateDuel(id: number, updates: Partial<Duel>): Promise<Duel | undefined> {
    const [result] = await db.update(duels)
      .set(updates)
      .where(eq(duels.id, id))
      .returning();
    return result;
  }

  async markDuelViewed(duelId: number, playerId: number): Promise<Duel | undefined> {
    const duel = await this.getDuel(duelId);
    if (!duel) return undefined;
    
    const updates: Partial<Duel> = {};
    if (duel.player1Id === playerId && !duel.player1ViewedAt) {
      updates.player1ViewedAt = new Date();
    } else if (duel.player2Id === playerId && !duel.player2ViewedAt) {
      updates.player2ViewedAt = new Date();
    }
    
    if (Object.keys(updates).length > 0) {
      return this.updateDuel(duelId, updates);
    }
    return duel;
  }
  
  // Shoppe Settings methods
  async getShoppeSettings(): Promise<ShoppeSettings | undefined> {
    const [settings] = await db.select().from(shoppeSettings).limit(1);
    return settings;
  }

  async updateShoppeSettings(settings: Partial<InsertShoppeSettings>): Promise<ShoppeSettings> {
    const existing = await this.getShoppeSettings();
    if (existing) {
      const [result] = await db.update(shoppeSettings)
        .set({ ...settings, updatedAt: new Date() })
        .where(eq(shoppeSettings.id, existing.id))
        .returning();
      return result;
    } else {
      const [result] = await db.insert(shoppeSettings)
        .values(settings as InsertShoppeSettings)
        .returning();
      return result;
    }
  }

  // Shoppe Products (dynamic) methods
  async getShoppeProducts(): Promise<ShoppeProduct[]> {
    return await db.select().from(shoppeProducts).orderBy(shoppeProducts.sortOrder, shoppeProducts.id);
  }

  async getActiveShoppeProducts(): Promise<ShoppeProduct[]> {
    return await db.select().from(shoppeProducts)
      .where(eq(shoppeProducts.isActive, true))
      .orderBy(shoppeProducts.sortOrder, shoppeProducts.id);
  }

  async getShoppeProduct(id: number): Promise<ShoppeProduct | undefined> {
    const [product] = await db.select().from(shoppeProducts).where(eq(shoppeProducts.id, id));
    return product;
  }

  async createShoppeProduct(data: InsertShoppeProduct): Promise<ShoppeProduct> {
    const [product] = await db.insert(shoppeProducts).values(data).returning();
    return product;
  }

  async updateShoppeProduct(id: number, data: UpdateShoppeProduct): Promise<ShoppeProduct | undefined> {
    const [updated] = await db.update(shoppeProducts)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(shoppeProducts.id, id))
      .returning();
    return updated;
  }

  async deleteShoppeProduct(id: number): Promise<boolean> {
    const result = await db.delete(shoppeProducts).where(eq(shoppeProducts.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Notifications methods
  async getAllNotifications(): Promise<Notification[]> {
    return await db.select().from(notifications).orderBy(desc(notifications.createdAt));
  }

  async getNotification(id: number): Promise<Notification | undefined> {
    const [notification] = await db.select().from(notifications).where(eq(notifications.id, id));
    return notification;
  }

  async createNotification(data: InsertNotification): Promise<Notification> {
    const [notification] = await db.insert(notifications).values(data).returning();
    return notification;
  }

  async updateNotification(id: number, data: UpdateNotification): Promise<Notification | undefined> {
    const [updated] = await db
      .update(notifications)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(notifications.id, id))
      .returning();
    return updated;
  }

  async deleteNotification(id: number): Promise<boolean> {
    const result = await db.delete(notifications).where(eq(notifications.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getPlayerNotifications(
    userId: number, 
    options?: { limit?: number; offset?: number; includeDismissed?: boolean }
  ): Promise<(PlayerNotification & { notification: Notification })[]> {
    const { limit = 50, offset = 0, includeDismissed = false } = options || {};
    
    let query = db
      .select({
        id: playerNotifications.id,
        userId: playerNotifications.userId,
        notificationId: playerNotifications.notificationId,
        dismissed: playerNotifications.dismissed,
        readAt: playerNotifications.readAt,
        dismissedAt: playerNotifications.dismissedAt,
        createdAt: playerNotifications.createdAt,
        notification: notifications,
      })
      .from(playerNotifications)
      .innerJoin(notifications, eq(playerNotifications.notificationId, notifications.id))
      .where(
        includeDismissed 
          ? eq(playerNotifications.userId, userId)
          : and(eq(playerNotifications.userId, userId), eq(playerNotifications.dismissed, false))
      )
      .orderBy(desc(playerNotifications.createdAt))
      .limit(limit)
      .offset(offset);
    
    return await query;
  }

  async getPlayerNotificationCount(userId: number): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(playerNotifications)
      .where(and(
        eq(playerNotifications.userId, userId),
        eq(playerNotifications.dismissed, false)
      ));
    return result[0]?.count ?? 0;
  }

  async getPlayerNotificationCountAll(userId: number): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(playerNotifications)
      .where(eq(playerNotifications.userId, userId));
    return result[0]?.count ?? 0;
  }

  async dismissPlayerNotification(userId: number, notificationId: number): Promise<boolean> {
    const result = await db
      .update(playerNotifications)
      .set({ dismissed: true, dismissedAt: new Date() })
      .where(and(
        eq(playerNotifications.userId, userId),
        eq(playerNotifications.notificationId, notificationId)
      ));
    return (result.rowCount ?? 0) > 0;
  }

  async markPlayerNotificationRead(userId: number, notificationId: number): Promise<boolean> {
    const result = await db
      .update(playerNotifications)
      .set({ readAt: new Date() })
      .where(and(
        eq(playerNotifications.userId, userId),
        eq(playerNotifications.notificationId, notificationId),
        sql`${playerNotifications.readAt} IS NULL`
      ));
    return (result.rowCount ?? 0) > 0;
  }

  async distributeNotification(notificationId: number): Promise<number> {
    const notification = await this.getNotification(notificationId);
    if (!notification || !notification.active) {
      return 0;
    }

    // For system notifications, send to all users
    if (notification.type === 'system') {
      const users = await db.select({ id: authUsers.id }).from(authUsers);
      const insertData = users.map(user => ({
        userId: user.id,
        notificationId: notification.id,
      }));
      
      if (insertData.length > 0) {
        await db.insert(playerNotifications)
          .values(insertData)
          .onConflictDoNothing();
      }
      return insertData.length;
    }
    
    // For player notifications with criteria other than manual, handle later
    return 0;
  }

  async distributeNotificationToUsers(notificationId: number, userIds: number[]): Promise<number> {
    if (userIds.length === 0) return 0;

    const insertData = userIds.map(userId => ({
      userId,
      notificationId,
    }));

    await db.insert(playerNotifications)
      .values(insertData)
      .onConflictDoNothing();

    return insertData.length;
  }
}

export const storage = new DatabaseStorage();
