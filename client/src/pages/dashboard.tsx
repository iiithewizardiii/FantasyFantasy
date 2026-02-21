import { useAuth } from "@/lib/auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChatPanel } from "@/components/chat/ChatPanel";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { WorldMapViewer } from "@/components/WorldMapViewer";
import { MapRevealCanvas } from "@/components/MapRevealCanvas";
import { MapLocationLayer } from "@/components/MapLocationLayer";
import { Feed } from "@/components/Feed";
import { TeamRosterManager } from "@/components/TeamRosterManager";
import { 
  Castle, 
  Swords, 
  Beer, 
  Waves, 
  Package, 
  Hammer,
  User,
  Shield,
  Check,
  Gift,
  Clock,
  Target,
  Trophy,
  Crown,
  Users,
  ShoppingBag,
  Coins,
  Sparkles,
  Bell,
  X,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { type Image, type Location, type Character, type Faction, type ActiveMission, type InventoryItem, type Treasure, type CraftingMaterial, type Season, type AchievementCategory, type Achievement, type UserAchievement, type MissionConfig, type ShoppeSettings, type LootTable, type Reward, type AuthUser, type Notification, type PlayerNotification } from "@shared/schema";
import { useState, useEffect, useCallback } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { getGearName, getGearColorClass } from "@shared/gearUtils";
import CharacterPreviewModal from "@/components/character/CharacterPreviewModal";

interface ShoppeTabProps {
  user: AuthUser | null;
}

function ShoppeTab({ user }: ShoppeTabProps) {
  const { toast } = useToast();
  
  const { data: shoppeSettings, isLoading: settingsLoading } = useQuery<ShoppeSettings>({
    queryKey: ["/api/shoppe"],
  });
  
  const { data: lootTables } = useQuery<LootTable[]>({
    queryKey: ["/api/loot-tables"],
  });
  
  const { data: rewards } = useQuery<Reward[]>({
    queryKey: ["/api/rewards"],
  });
  
  const { data: backgroundImage } = useQuery<Image | null>({
    queryKey: ["/api/images", shoppeSettings?.shoppeImageId],
    enabled: !!shoppeSettings?.shoppeImageId,
    queryFn: async () => {
      if (!shoppeSettings?.shoppeImageId) return null;
      const res = await fetch(`/api/images/${shoppeSettings.shoppeImageId}`);
      if (!res.ok) return null;
      return res.json();
    },
  });

  const purchaseMutation = useMutation({
    mutationFn: async (productIndex: number) => {
      const res = await apiRequest("POST", "/api/shoppe/purchase", { productIndex });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/session"] });
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      toast({
        title: "Purchase Complete!",
        description: data.message || "You received your item.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Purchase Failed",
        description: error.message || "Could not complete the purchase.",
        variant: "destructive",
      });
    },
  });

  if (settingsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const products = [
    { type: shoppeSettings?.product1Type, rewardId: shoppeSettings?.product1RewardId, lootTableId: shoppeSettings?.product1LootTableId, price: shoppeSettings?.product1Price || 10, currency: shoppeSettings?.product1Currency || 'gold', label: shoppeSettings?.product1Label || 'Product 1' },
    { type: shoppeSettings?.product2Type, rewardId: shoppeSettings?.product2RewardId, lootTableId: shoppeSettings?.product2LootTableId, price: shoppeSettings?.product2Price || 10, currency: shoppeSettings?.product2Currency || 'gold', label: shoppeSettings?.product2Label || 'Product 2' },
    { type: shoppeSettings?.product3Type, rewardId: shoppeSettings?.product3RewardId, lootTableId: shoppeSettings?.product3LootTableId, price: shoppeSettings?.product3Price || 10, currency: shoppeSettings?.product3Currency || 'gold', label: shoppeSettings?.product3Label || 'Product 3' },
    { type: shoppeSettings?.product4Type, rewardId: shoppeSettings?.product4RewardId, lootTableId: shoppeSettings?.product4LootTableId, price: shoppeSettings?.product4Price || 10, currency: shoppeSettings?.product4Currency || 'gold', label: shoppeSettings?.product4Label || 'Product 4' },
    { type: shoppeSettings?.product5Type, rewardId: shoppeSettings?.product5RewardId, lootTableId: shoppeSettings?.product5LootTableId, price: shoppeSettings?.product5Price || 10, currency: shoppeSettings?.product5Currency || 'gold', label: shoppeSettings?.product5Label || 'Product 5' },
  ];

  const getProductDescription = (product: typeof products[0]) => {
    if (product.type === 'loot_table' && product.lootTableId) {
      const lootTable = lootTables?.find(lt => lt.id === product.lootTableId);
      return lootTable?.name || 'Random Loot';
    }
    if (product.type === 'reward' && product.rewardId) {
      const reward = rewards?.find(r => r.id === product.rewardId);
      return reward?.name || 'Specific Reward';
    }
    return 'Coming Soon';
  };

  const canAfford = (product: typeof products[0]) => {
    if (!user) return false;
    if (product.currency === 'gold') return (user.gold || 0) >= product.price;
    if (product.currency === 'element') return (user.element || 0) >= product.price;
    return false;
  };

  const hasProduct = (product: typeof products[0]) => {
    return product.type === 'loot_table' ? !!product.lootTableId : !!product.rewardId;
  };

  return (
    <Card className="relative overflow-hidden">
      {backgroundImage?.imageData && (
        <div 
          className="absolute inset-0 opacity-20 bg-cover bg-center pointer-events-none"
          style={{ backgroundImage: `url(${backgroundImage.imageData})` }}
        />
      )}
      <CardHeader className="relative z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShoppingBag className="h-8 w-8 text-amber-500" />
            <div>
              <CardTitle className="text-2xl font-medieval">The Shoppe</CardTitle>
              <CardDescription>Spend your hard-earned currency on valuable goods</CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-4 py-2 bg-yellow-500/20 rounded-lg">
              <Coins className="h-5 w-5 text-yellow-500" />
              <span className="font-bold text-yellow-400">{user?.gold || 0}</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-purple-500/20 rounded-lg">
              <Sparkles className="h-5 w-5 text-purple-500" />
              <span className="font-bold text-purple-400">{user?.element || 0}</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="relative z-10">
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
          {products.map((product, index) => (
            <Card key={index} className={`relative flex flex-col ${!hasProduct(product) ? 'opacity-50' : ''}`}>
              <CardHeader className="p-4 flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Package className="h-5 w-5 text-amber-500 shrink-0" />
                  <span className="font-semibold leading-tight">{product.label}</span>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2 min-h-[2.5rem]">{getProductDescription(product)}</p>
              </CardHeader>
              <CardContent className="p-4 pt-0 mt-auto">
                <div className="flex items-center gap-1 mb-3">
                  {product.currency === 'gold' ? (
                    <Coins className="h-4 w-4 text-yellow-500" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-purple-500" />
                  )}
                  <span className={product.currency === 'gold' ? 'text-yellow-400 font-semibold' : 'text-purple-400 font-semibold'}>
                    {product.price}
                  </span>
                </div>
                <Button
                  className="w-full"
                  disabled={!hasProduct(product) || !canAfford(product) || purchaseMutation.isPending}
                  onClick={() => purchaseMutation.mutate(index + 1)}
                >
                  {purchaseMutation.isPending ? 'Purchasing...' : 'Purchase'}
                </Button>
                {hasProduct(product) && !canAfford(product) && (
                  <p className="text-xs text-red-400 text-center mt-2">Not enough {product.currency}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

interface InfluenceState {
  maxInfluence: number;
  usedToday: number;
  remaining: number;
  nextResetTimestamp: number;
  darkVeil: { target: number; current: number; isOpen: boolean };
  lore: { choice1: string; choice2: string; choice3: string; influence1: number; influence2: number; influence3: number };
  boons: { 
    today: { characterId: number; totalInfluence: number }[];
    yesterdayWinner: { characterId: number; characterName: string; totalInfluence: number } | null;
  };
}

function InfluenceTab({ user }: { user: AuthUser | null }) {
  const { toast } = useToast();
  const [countdown, setCountdown] = useState("");
  const [darkVeilAmount, setDarkVeilAmount] = useState("");
  const [loreAmount, setLoreAmount] = useState("");
  const [selectedLoreChoice, setSelectedLoreChoice] = useState("1");
  const [boonAmount, setBoonAmount] = useState("");
  const [selectedCharacterId, setSelectedCharacterId] = useState("");

  const { data: state, isLoading } = useQuery<InfluenceState>({
    queryKey: ["/api/influence/state"],
    refetchInterval: 30000,
  });

  const { data: allCharacters = [] } = useQuery<Character[]>({
    queryKey: ["/api/characters"],
  });

  useEffect(() => {
    if (!state?.nextResetTimestamp) return;
    const timer = setInterval(() => {
      const diff = state.nextResetTimestamp - Date.now();
      if (diff <= 0) {
        setCountdown("Resetting...");
        queryClient.invalidateQueries({ queryKey: ["/api/influence/state"] });
        return;
      }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setCountdown(`${h}h ${m}m ${s}s`);
    }, 1000);
    return () => clearInterval(timer);
  }, [state?.nextResetTimestamp]);

  const allocateMutation = useMutation({
    mutationFn: async (data: { type: string; targetId?: number; amount: number }) => {
      const res = await apiRequest("POST", "/api/influence/allocate", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/influence/state"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/session"] });
      toast({ title: "Influence allocated", description: "Your Influence has been applied." });
    },
    onError: (error: any) => {
      toast({ title: "Failed", description: error.message || "Could not allocate Influence.", variant: "destructive" });
    },
  });

  if (isLoading || !state) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin h-8 w-8 border-4 border-pink-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  const veilProgress = state.darkVeil.target > 0 
    ? ((state.darkVeil.target - state.darkVeil.current) / state.darkVeil.target) * 100 
    : 100;

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <Sparkles className="h-5 w-5 text-pink-500" />
              <div>
                <p className="text-sm text-muted-foreground">Influence Remaining Today</p>
                <p className="text-2xl font-bold text-pink-500">{state.remaining.toLocaleString()} <span className="text-sm font-normal text-muted-foreground">/ {state.maxInfluence.toLocaleString()}</span></p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Resets in</p>
              <p className="text-lg font-mono font-bold text-amber-400">{countdown || "..."}</p>
            </div>
          </div>
          {state.usedToday > 0 && (
            <div className="mt-3 w-full bg-muted rounded-full h-2">
              <div 
                className="bg-pink-500 h-2 rounded-full transition-all"
                style={{ width: `${Math.min(100, (state.usedToday / state.maxInfluence) * 100)}%` }}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">The Dark Veil</CardTitle>
          <CardDescription>
            Channel your Influence to pierce the Dark Veil. When it reaches zero, the Veil opens.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-6 items-stretch">
            <div className="flex flex-col items-center">
              <div 
                className="relative w-20 rounded-t-[40px] rounded-b-md border-2 overflow-hidden"
                style={{ 
                  height: '200px',
                  borderColor: state.darkVeil.isOpen ? '#d4a017' : '#7c3aed',
                  backgroundColor: '#1a0a2e',
                }}
              >
                <div 
                  className="absolute bottom-0 left-0 right-0 transition-all duration-700"
                  style={{ 
                    height: `${veilProgress}%`,
                    background: 'linear-gradient(to top, #d4a017, #f5c542)',
                  }}
                />
                {state.darkVeil.isOpen && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-xl font-black text-white drop-shadow-lg tracking-widest">OPEN</span>
                  </div>
                )}
                <div 
                  className="absolute top-0 left-0 right-0 transition-all duration-700"
                  style={{ 
                    height: `${100 - veilProgress}%`,
                    background: 'linear-gradient(to bottom, #2d1b69, #4c1d95)',
                  }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-2">{veilProgress.toFixed(1)}%</p>
            </div>

            <div className="flex-1 space-y-3">
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <p className="text-xs text-muted-foreground">Remaining to open</p>
                <p className="text-xl font-bold text-purple-400">{state.darkVeil.current.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">of {state.darkVeil.target.toLocaleString()}</p>
              </div>

              {!state.darkVeil.isOpen && (
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min={1}
                    max={state.remaining}
                    placeholder="Amount"
                    value={darkVeilAmount}
                    onChange={(e) => setDarkVeilAmount(e.target.value)}
                    className="flex-1"
                    data-testid="input-dark-veil-amount"
                  />
                  <Button
                    size="sm"
                    disabled={!darkVeilAmount || parseInt(darkVeilAmount) < 1 || allocateMutation.isPending}
                    onClick={() => {
                      allocateMutation.mutate({ type: "dark_veil", amount: parseInt(darkVeilAmount) });
                      setDarkVeilAmount("");
                    }}
                    data-testid="button-dark-veil-allocate"
                    className="bg-purple-600 hover:bg-purple-700"
                  >
                    Allocate
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Lore</CardTitle>
          <CardDescription>
            Allot your Influence to shape the lore. Choose one of the options below.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {[
            { id: 1, text: state.lore.choice1, influence: state.lore.influence1 },
            { id: 2, text: state.lore.choice2, influence: state.lore.influence2 },
            { id: 3, text: state.lore.choice3, influence: state.lore.influence3 },
          ].map((choice) => (
            <div key={choice.id} className={`p-3 rounded-lg border ${selectedLoreChoice === String(choice.id) ? 'border-pink-500 bg-pink-500/10' : 'border-border'}`}>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer flex-1">
                  <input
                    type="radio"
                    name="loreChoice"
                    value={choice.id}
                    checked={selectedLoreChoice === String(choice.id)}
                    onChange={(e) => setSelectedLoreChoice(e.target.value)}
                    className="h-4 w-4 accent-pink-500"
                  />
                  <span className="text-sm">{choice.text}</span>
                </label>
                <span className="text-sm font-bold text-pink-400">{choice.influence.toLocaleString()}</span>
              </div>
            </div>
          ))}
          <div className="flex gap-2 pt-2">
            <Input
              type="number"
              min={1}
              max={state.remaining}
              placeholder="Amount"
              value={loreAmount}
              onChange={(e) => setLoreAmount(e.target.value)}
              className="flex-1"
              data-testid="input-lore-amount"
            />
            <Button
              size="sm"
              disabled={!loreAmount || parseInt(loreAmount) < 1 || allocateMutation.isPending}
              onClick={() => {
                allocateMutation.mutate({ 
                  type: "lore", 
                  targetId: parseInt(selectedLoreChoice), 
                  amount: parseInt(loreAmount) 
                });
                setLoreAmount("");
              }}
              data-testid="button-lore-allocate"
              className="bg-pink-600 hover:bg-pink-700"
            >
              Allot to Choice {selectedLoreChoice}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Boons</CardTitle>
          <CardDescription>
            Allot Influence to a Character. The Character with the most Influence at the end of the day receives the Boon. Resets daily.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Select value={selectedCharacterId} onValueChange={setSelectedCharacterId}>
              <SelectTrigger className="flex-1" data-testid="select-boon-character">
                <SelectValue placeholder="Choose a Character" />
              </SelectTrigger>
              <SelectContent>
                {allCharacters.map((char) => (
                  <SelectItem key={char.id} value={String(char.id)}>
                    {char.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="number"
              min={1}
              max={state.remaining}
              placeholder="Amount"
              value={boonAmount}
              onChange={(e) => setBoonAmount(e.target.value)}
              className="w-28"
              data-testid="input-boon-amount"
            />
            <Button
              size="sm"
              disabled={!selectedCharacterId || !boonAmount || parseInt(boonAmount) < 1 || allocateMutation.isPending}
              onClick={() => {
                allocateMutation.mutate({ 
                  type: "boon", 
                  targetId: parseInt(selectedCharacterId), 
                  amount: parseInt(boonAmount) 
                });
                setBoonAmount("");
              }}
              data-testid="button-boon-allocate"
              className="bg-amber-600 hover:bg-amber-700"
            >
              Allot
            </Button>
          </div>

          {state.boons.today.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground font-semibold uppercase">Today's Boon Standings</p>
              {state.boons.today.map((boon) => {
                const char = allCharacters.find(c => c.id === boon.characterId);
                return (
                  <div key={boon.characterId} className="flex items-center justify-between p-2 bg-muted/50 rounded">
                    <span className="text-sm">{char?.name || `Character #${boon.characterId}`}</span>
                    <span className="text-sm font-bold text-amber-400">{boon.totalInfluence.toLocaleString()}</span>
                  </div>
                );
              })}
            </div>
          )}

          {state.boons.yesterdayWinner && (
            <div className="mt-4 p-3 border border-amber-500/50 rounded-lg bg-amber-500/10">
              <p className="text-xs text-amber-400 font-semibold uppercase mb-1">Yesterday's Boon Winner</p>
              <div className="flex items-center justify-between">
                <span className="font-bold">{state.boons.yesterdayWinner.characterName}</span>
                <span className="text-amber-400 font-bold">{state.boons.yesterdayWinner.totalInfluence.toLocaleString()} Influence</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isPortraitDialogOpen, setIsPortraitDialogOpen] = useState(false);
  const [isFactionPortraitDialogOpen, setIsFactionPortraitDialogOpen] = useState(false);
  const [isActiveKeepersDialogOpen, setIsActiveKeepersDialogOpen] = useState(false);
  const [isClaimDialogOpen, setIsClaimDialogOpen] = useState(false);
  const [capturedRewardConfig, setCapturedRewardConfig] = useState<{
    reward: any;
    thumbnailImageId: number | null;
    influenceAmount: number;
    available: boolean;
  } | null>(null);
  const [claimedRewardResult, setClaimedRewardResult] = useState<{
    name: string;
    description: string;
    thumbnailId: number | null;
    influenceAwarded: number;
  } | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [siegeCountdown, setSiegeCountdown] = useState<string>("");
  const [isChatMinimized, setIsChatMinimized] = useState(true);
  const [selectedCharacterId, setSelectedCharacterId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState("world-map");

  // Fetch characters with 30-second stale time to reduce refetches
  const { data: characters = [] } = useQuery<Character[]>({
    queryKey: ["/api/characters"],
    staleTime: 30000, // Consider data fresh for 30 seconds
  });

  // Get primary character (first one for now)
  const primaryCharacter = characters.find((c) => c.createdBy === user?.id) || characters[0];
  

  // Fetch map settings for world map display (lightweight - no full image fetch needed)
  const { data: mapSettings } = useQuery<{ id: number; mapImage: string }>({
    queryKey: ["/api/map-settings"],
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes - rarely changes
  });

  // Fetch character images ONLY when portrait dialog is open (lazy loading)
  const { data: characterImages = [] } = useQuery<Image[]>({
    queryKey: ["/api/images", { category: "Character" }],
    queryFn: async () => {
      const res = await fetch("/api/images/category/Character", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch character images");
      return res.json();
    },
    enabled: isPortraitDialogOpen, // Only fetch when dialog opens
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  // Fetch faction images ONLY when faction dialog is open (lazy loading)
  const { data: factionImages = [] } = useQuery<Image[]>({
    queryKey: ["/api/images", { category: "Faction" }],
    queryFn: async () => {
      const res = await fetch("/api/images/category/Faction", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch faction images");
      return res.json();
    },
    enabled: isFactionPortraitDialogOpen, // Only fetch when dialog opens
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  // Fetch locations with caching
  const { data: locations = [], isLoading: locationsLoading } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
    staleTime: 1000 * 60 * 2, // Cache for 2 minutes
  });
  
  // Fetch latest event location for map highlighting
  const { data: latestEventData } = useQuery<{ locationId: number | null }>({
    queryKey: ["/api/latest-event-location"],
    staleTime: 1000 * 60 * 2,
  });
  const latestEventLocationId = latestEventData?.locationId;

  // Fetch active keepers count
  const { data: activeKeepersData } = useQuery<{ count: number }>({
    queryKey: ["/api/auth/active-keepers"],
    refetchInterval: 60000, // Refetch every minute
  });

  const activeKeepersCount = activeKeepersData?.count;

  // Fetch active missions count across all players
  const { data: activeMissionsCountData } = useQuery<{ count: number }>({
    queryKey: ["/api/missions/active-count"],
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const activeMissionsCount = activeMissionsCountData?.count;

  // Fetch active missions for current user
  const { data: activeMissions = [] } = useQuery<ActiveMission[]>({
    queryKey: ["/api/missions"],
    staleTime: 10000, // Consider fresh for 10 seconds
  });

  // Filter to only active missions
  const currentActiveMissions = activeMissions.filter(m => m.status === 'active');
  
  // Filter to only failed missions
  const failedMissions = activeMissions.filter(m => m.status === 'failed');

  // Fetch mission config for status strings
  const { data: missionConfig } = useQuery<MissionConfig>({
    queryKey: ["/api/admin/mission-config"],
    staleTime: 60000, // Cache for 1 minute
  });

  // Fetch inventory for Collection card
  const { data: inventory = [] } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory"],
    staleTime: 30000, // Consider fresh for 30 seconds
  });

  // Fetch treasure for name lookup (rarely changes - admin managed)
  const { data: allTreasure = [] } = useQuery<Treasure[]>({
    queryKey: ["/api/treasure"],
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  // Fetch crafting materials for name lookup (rarely changes - admin managed)
  const { data: allMaterials = [] } = useQuery<CraftingMaterial[]>({
    queryKey: ["/api/crafting-materials"],
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  // Fetch user achievements for dashboard card
  const { data: achievementsData } = useQuery<{
    userAchievements: UserAchievement[];
    achievements: Achievement[];
    categories: AchievementCategory[];
    stats: {
      earnedCount: number;
      totalActiveCount: number;
      progressPercent: number;
    };
  }>({
    queryKey: ["/api/user/achievements"],
    staleTime: 1000 * 60 * 2, // Cache for 2 minutes
  });

  // Use server-computed stats for consistency
  const earnedAchievementCount = achievementsData?.stats?.earnedCount || 0;
  const totalAchievementCount = achievementsData?.stats?.totalActiveCount || 0;
  const achievementProgress = achievementsData?.stats?.progressPercent || 0;

  // Get most recent inventory item
  const mostRecentItem = inventory.length > 0 
    ? inventory.reduce((latest, item) => {
        const itemDate = new Date(item.updatedAt || item.createdAt);
        const latestDate = new Date(latest.updatedAt || latest.createdAt);
        return itemDate > latestDate ? item : latest;
      })
    : null;

  // Get name of most recent item
  const getMostRecentItemName = () => {
    if (!mostRecentItem) return "Your collected items will appear here";
    
    if (mostRecentItem.itemType === 'gear' && mostRecentItem.gearPayload) {
      return getGearName(mostRecentItem.gearPayload);
    } else if (mostRecentItem.itemType === 'treasure') {
      const treasure = allTreasure.find(t => t.id === mostRecentItem.itemId);
      return treasure?.name || `Treasure #${mostRecentItem.itemId}`;
    } else if (mostRecentItem.itemType === 'craftingMaterial') {
      const material = allMaterials.find(m => m.id === mostRecentItem.itemId);
      return material?.name || `Material #${mostRecentItem.itemId}`;
    }
    return "Unknown item";
  };

  // Fetch active keepers details (admin only, only when dialog is open)
  const { data: activeKeepersDetails = [] } = useQuery<Array<{ id: number; username: string; lastActiveAt: string | null }>>({
    queryKey: ["/api/auth/active-keepers/details"],
    enabled: user?.role === "admin" && isActiveKeepersDialogOpen,
    refetchInterval: isActiveKeepersDialogOpen ? 60000 : false, // Refetch every minute if dialog open
  });

  // Mutation to update player portrait (user-level, not character-specific)
  const updatePortraitMutation = useMutation({
    mutationFn: async ({ portrait }: { portrait: string }) => {
      const response = await apiRequest("PATCH", "/api/auth/user/portrait", { portrait });
      return await response.json();
    },
    onSuccess: async () => {
      // Wait for refetch to complete before closing dialog
      await queryClient.refetchQueries({ queryKey: ["/api/auth/session"] });
      toast({
        title: "Portrait updated",
        description: "Your player portrait has been changed successfully.",
      });
      setIsPortraitDialogOpen(false);
    },
    onError: (error) => {
      console.error("Failed to update portrait:", error);
      toast({
        title: "Error",
        description: "Failed to update portrait. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Fetch factions with their images (rarely changes - admin managed)
  const { data: factions = [] } = useQuery<Faction[]>({
    queryKey: ["/api/factions"],
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  // Fetch active season (rarely changes)
  const { data: activeSeason } = useQuery<Season | null>({
    queryKey: ["/api/seasons/active"],
    staleTime: 1000 * 60 * 2, // Cache for 2 minutes
  });

  // Fetch player score for active season
  const playerScoreUrl = activeSeason?.id && user?.id 
    ? `/api/seasons/${activeSeason.id}/players/${user.id}/score` 
    : null;
  const { data: playerSeasonScore, isLoading: playerScoreLoading } = useQuery<{
    totalPoints: number;
    characterBreakdown: Array<{
      characterId: number;
      name: string;
      totalPoints: number;
      scenarioBreakdown: Array<{ scenarioExecutionId: number; points: number; createdAt: Date }>;
    }>;
  }>({
    queryKey: [playerScoreUrl],
    enabled: !!playerScoreUrl,
    staleTime: 30000, // Consider fresh for 30 seconds
  });

  // Fetch player leaderboard for active season
  const playerLeaderboardUrl = activeSeason?.id 
    ? `/api/seasons/${activeSeason.id}/leaderboard/players` 
    : null;
  const { data: playerLeaderboard = [], isLoading: playerLeaderboardLoading } = useQuery<Array<{
    playerId: number;
    totalPoints: number;
    username: string;
    factionId?: number;
  }>>({
    queryKey: [playerLeaderboardUrl],
    enabled: !!playerLeaderboardUrl,
    staleTime: 1000 * 60, // Consider fresh for 1 minute
  });

  // Fetch faction leaderboard for active season
  const factionLeaderboardUrl = activeSeason?.id 
    ? `/api/seasons/${activeSeason.id}/leaderboard/factions` 
    : null;
  const { data: factionLeaderboard = [], isLoading: factionLeaderboardLoading } = useQuery<Array<{
    factionId: number;
    totalPoints: number;
    name: string;
    description: string;
  }>>({
    queryKey: [factionLeaderboardUrl],
    enabled: !!factionLeaderboardUrl,
    staleTime: 1000 * 60, // Consider fresh for 1 minute
  });

  const { data: activeSiege } = useQuery<{ status: string; siegeStartsAt: number | null; siegeLevel: number } | null>({
    queryKey: ["/api/sh/siege/active"],
    staleTime: 10000,
    refetchInterval: 10000,
  });

  const { data: activeTowerRun } = useQuery<{ currentLevel: number } | null>({
    queryKey: ["/api/tower/runs/active"],
    staleTime: 30000,
  });

  useEffect(() => {
    if (!activeSiege || activeSiege.status !== "warning" || !activeSiege.siegeStartsAt) {
      setSiegeCountdown("");
      return;
    }
    const tick = () => {
      const now = Math.floor(Date.now() / 1000);
      const diff = activeSiege.siegeStartsAt! - now;
      if (diff <= 0) { setSiegeCountdown("Imminent!"); return; }
      const h = Math.floor(diff / 3600);
      const m = Math.floor((diff % 3600) / 60);
      const s = diff % 60;
      setSiegeCountdown(h > 0 ? `${h}h ${m}m ${s}s` : m > 0 ? `${m}m ${s}s` : `${s}s`);
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [activeSiege]);

  // Notifications state
  const [selectedNotification, setSelectedNotification] = useState<(PlayerNotification & { notification: Notification }) | null>(null);
  const [showAllNotifications, setShowAllNotifications] = useState(false);
  const [allNotificationsPage, setAllNotificationsPage] = useState(1);
  const NOTIFICATIONS_PER_PAGE = 50;

  // Fetch player notifications (3 for feed, more for all notifications view)
  const { data: notificationsFeedData } = useQuery<{
    notifications: (PlayerNotification & { notification: Notification })[];
    totalCount: number;
    totalAll: number;
  }>({
    queryKey: ["/api/notifications", { limit: 3 }],
    queryFn: async () => {
      const res = await fetch("/api/notifications?limit=3", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch notifications");
      return res.json();
    },
    staleTime: 30000,
  });

  const { data: allNotificationsData, isLoading: allNotificationsLoading } = useQuery<{
    notifications: (PlayerNotification & { notification: Notification })[];
    totalCount: number;
    totalAll: number;
  }>({
    queryKey: ["/api/notifications", { limit: NOTIFICATIONS_PER_PAGE, offset: (allNotificationsPage - 1) * NOTIFICATIONS_PER_PAGE, includeDismissed: true }],
    queryFn: async () => {
      const offset = (allNotificationsPage - 1) * NOTIFICATIONS_PER_PAGE;
      const res = await fetch(`/api/notifications?limit=${NOTIFICATIONS_PER_PAGE}&offset=${offset}&includeDismissed=true`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch notifications");
      return res.json();
    },
    enabled: showAllNotifications,
    staleTime: 30000,
  });

  const dismissNotificationMutation = useMutation({
    mutationFn: async (notificationId: number) => {
      return await apiRequest("POST", `/api/notifications/${notificationId}/dismiss`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    },
  });

  const markNotificationReadMutation = useMutation({
    mutationFn: async (notificationId: number) => {
      return await apiRequest("POST", `/api/notifications/${notificationId}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    },
  });

  // Mutation to update user's faction
  const updateFactionMutation = useMutation({
    mutationFn: async ({ factionId }: { factionId: number | null }) => {
      const response = await apiRequest("PATCH", "/api/auth/user/faction", { factionId });
      return await response.json();
    },
    onSuccess: async () => {
      // Refetch session to get updated user data
      await queryClient.refetchQueries({ queryKey: ["/api/auth/session"] });
      toast({
        title: "Faction updated",
        description: "Your faction has been changed successfully.",
      });
      setIsFactionPortraitDialogOpen(false);
    },
    onError: (error) => {
      console.error("Failed to update faction:", error);
      toast({
        title: "Error",
        description: "Failed to update faction. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handlePortraitSelect = (imageData: string) => {
    updatePortraitMutation.mutate({ portrait: imageData });
  };

  const handleFactionSelect = (factionId: number) => {
    updateFactionMutation.mutate({ factionId });
  };

  // Fetch daily reward status
  const { data: rewardStatus } = useQuery<{
    available: boolean;
    timeUntilNext: number;
    config: {
      isActive: boolean;
      reward: {
        id: number;
        name: string;
        description: string;
        type: string;
      } | null;
      cooldownHours: number;
      influenceAmount: number;
    };
  }>({
    queryKey: ["/api/daily-rewards/status"],
    refetchInterval: 60000, // Refetch every minute
  });

  // Mutation to claim daily reward
  const claimRewardMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/daily-rewards/claim", {});
      return await response.json();
    },
    onSuccess: async (data) => {
      // Parallel refetch for faster UI update (saves ~1s vs sequential)
      await Promise.all([
        queryClient.refetchQueries({ queryKey: ["/api/auth/session"] }),
        queryClient.refetchQueries({ queryKey: ["/api/daily-rewards/status"] }),
        queryClient.refetchQueries({ queryKey: ["/api/inventory"] }),
        queryClient.refetchQueries({ queryKey: ["/api/user/achievements"] }),
      ]);
      
      const reward = data.reward;
      
      // Show the claimed result in the modal
      setClaimedRewardResult({
        name: reward.name || "Daily Reward",
        description: reward.description || "You received a reward!",
        thumbnailId: reward.thumbnailId || null,
        influenceAwarded: data.influenceAwarded || 0,
      });
      
      if (data.newAchievements && data.newAchievements.length > 0) {
        for (const achievement of data.newAchievements) {
          toast({
            title: `Achievement Unlocked!`,
            description: `${achievement.achievementName} - Level ${achievement.levelNumber}${achievement.rewardDescription ? ' - ' + achievement.rewardDescription : ''}`,
          });
        }
      }
    },
    onError: (error: any) => {
      console.error("Failed to claim reward:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to claim reward. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update countdown timer
  useEffect(() => {
    if (rewardStatus) {
      if (rewardStatus.available) {
        // Reward is available, set time to 0
        setTimeRemaining(0);
        return;
      }
      
      // Reward not available, start countdown
      setTimeRemaining(rewardStatus.timeUntilNext);
      
      const interval = setInterval(() => {
        setTimeRemaining((prev) => {
          const newTime = Math.max(0, prev - 1000);
          if (newTime === 0) {
            // Refetch status once when countdown reaches zero, then clear interval
            queryClient.refetchQueries({ queryKey: ["/api/daily-rewards/status"] });
            clearInterval(interval);
          }
          return newTime;
        });
      }, 1000);
      
      return () => clearInterval(interval);
    }
  }, [rewardStatus?.available, rewardStatus?.timeUntilNext]);

  // Format countdown time
  const formatCountdown = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ${seconds}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    } else {
      return `${seconds}s`;
    }
  };

  const formatRelativeTime = (date: Date) => {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) {
      return `${diffInSeconds} second${diffInSeconds !== 1 ? 's' : ''} ago`;
    }
    
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
      return `${diffInMinutes} minute${diffInMinutes !== 1 ? 's' : ''} ago`;
    }
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours !== 1 ? 's' : ''} ago`;
    }
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} day${diffInDays !== 1 ? 's' : ''} ago`;
  };

  const defaultPortrait = "https://images.unsplash.com/photo-1589656966895-2f33e7653819?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=200";

  return (
    <div className="space-y-6">
      {/* Sticky Stats Bar */}
      <div className="sticky top-0 z-20 bg-background/80 backdrop-blur-md border-b pb-4">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 items-center">
          {/* Gold */}
          <div className="text-center" data-testid="stat-gold">
            <p className="text-sm text-muted-foreground">Gold</p>
            <p className="text-2xl font-bold text-yellow-500">{(user?.gold || 0).toLocaleString()}</p>
          </div>

          {/* Element */}
          <div className="text-center" data-testid="stat-element">
            <p className="text-sm text-muted-foreground">Element</p>
            <p className="text-2xl font-bold text-blue-500">{(user?.element || 0).toLocaleString()}</p>
          </div>

          {/* Portrait */}
          <div className="flex flex-col items-center" data-testid="stat-portrait">
            <Dialog open={isPortraitDialogOpen} onOpenChange={setIsPortraitDialogOpen}>
              <DialogTrigger asChild>
                <button
                  className="w-16 h-16 rounded-lg border-2 border-primary overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all"
                  data-testid="button-change-portrait"
                >
                  {user?.portrait ? (
                    <img 
                      src={user.portrait} 
                      alt={user.username || "Player"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-primary/10 flex items-center justify-center">
                      <User className="h-8 w-8 text-primary" />
                    </div>
                  )}
                </button>
              </DialogTrigger>
              <span className="text-xs text-muted-foreground mt-1" data-testid="text-username">{user?.username || "Player"}</span>
              <DialogContent className="max-w-3xl max-h-[80vh]">
                <DialogHeader>
                  <DialogTitle>Change Your Portrait</DialogTitle>
                  <DialogDescription>
                    Select a portrait to represent yourself in the game.
                  </DialogDescription>
                </DialogHeader>
                <ScrollArea className="h-[500px] pr-4">
                  {characterImages.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No character images available. Ask an admin to upload some!
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 md:grid-cols-4 gap-4">
                      {characterImages.map((image) => {
                        // Compare first 100 chars of base64 to avoid issues with full string comparison
                        const portraitPrefix = user?.portrait?.substring(0, 100) || "";
                        const imagePrefix = image.imageData.substring(0, 100);
                        const isSelected = portraitPrefix === imagePrefix && portraitPrefix.length > 0;
                        return (
                          <button
                            key={image.id}
                            onClick={() => handlePortraitSelect(image.imageData)}
                            className="relative aspect-square rounded-lg border-2 border-border overflow-hidden hover:border-primary transition-all group"
                            disabled={updatePortraitMutation.isPending}
                            data-testid={`image-select-${image.id}`}
                          >
                            <img
                              src={image.imageData}
                              alt={image.name}
                              className="w-full h-full object-cover"
                            />
                            {isSelected && (
                              <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                                <Check className="h-8 w-8 text-primary" data-testid="icon-current-portrait" />
                              </div>
                            )}
                            <div className="absolute inset-x-0 bottom-0 bg-black/70 p-2 text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity">
                              {image.name}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </ScrollArea>
              </DialogContent>
            </Dialog>
          </div>

          {/* Username / Level / XP */}
          <div className="text-center col-span-2 md:col-span-1" data-testid="stat-player">
            <p className="text-lg font-bold">{user?.username || "Player"}</p>
            <p className="text-sm text-muted-foreground">Level {user?.level || 1}</p>
            <div className="w-full bg-secondary/20 rounded-full h-2 mt-1">
              <div 
                className="bg-primary h-2 rounded-full transition-all" 
                style={{ width: `${Math.min(((user?.xp || 0) % 100), 100)}%` }}
                data-testid="xp-bar"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">{user?.xp || 0} XP</p>
          </div>

          {/* Faction */}
          <div className="flex flex-col items-center" data-testid="stat-faction">
            <Dialog open={isFactionPortraitDialogOpen} onOpenChange={setIsFactionPortraitDialogOpen}>
              <DialogTrigger asChild>
                <button
                  className="w-16 h-16 rounded-lg border-2 border-muted overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all"
                  data-testid="button-change-faction"
                >
                  {user?.factionThumbnail ? (
                    <img 
                      src={user.factionThumbnail} 
                      alt={user.factionName || "Faction"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-muted/10 flex items-center justify-center">
                      <Shield className="h-8 w-8 text-muted-foreground" />
                    </div>
                  )}
                </button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Choose Your Faction</DialogTitle>
                  <DialogDescription>
                    Select a faction to represent your allegiance in Fantasy Fantasy.
                  </DialogDescription>
                </DialogHeader>
                <ScrollArea className="h-[500px] pr-4">
                  {factions.length === 0 ? (
                    <div className="text-center text-muted-foreground py-8">
                      No factions available. Ask an admin to create some!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {factions.map((faction) => {
                        const isSelected = user?.factionId === faction.id;
                        // Fetch thumbnail if faction has one
                        const thumbnail = faction.thumbnailId 
                          ? factionImages.find(img => img.id === faction.thumbnailId)
                          : null;
                        
                        return (
                          <button
                            key={faction.id}
                            onClick={() => handleFactionSelect(faction.id)}
                            className={`relative rounded-lg border-2 overflow-hidden hover:border-primary transition-all text-left ${
                              isSelected ? 'border-primary bg-primary/5' : 'border-border'
                            }`}
                            disabled={updateFactionMutation.isPending}
                            data-testid={`faction-select-${faction.id}`}
                          >
                            <div className="flex gap-4 p-4">
                              {/* Faction thumbnail */}
                              <div className="w-20 h-20 rounded-lg border border-border overflow-hidden flex-shrink-0">
                                {thumbnail ? (
                                  <img
                                    src={thumbnail.imageData}
                                    alt={faction.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-muted/20 flex items-center justify-center">
                                    <Shield className="h-8 w-8 text-muted-foreground" />
                                  </div>
                                )}
                              </div>
                              
                              {/* Faction info */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <h3 className="font-bold text-lg truncate">{faction.name}</h3>
                                  {isSelected && (
                                    <Check className="h-5 w-5 text-primary flex-shrink-0" data-testid="icon-current-faction" />
                                  )}
                                </div>
                                <p className="text-sm text-muted-foreground line-clamp-2">
                                  {faction.description}
                                </p>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </ScrollArea>
              </DialogContent>
            </Dialog>
            <p className="text-xs text-muted-foreground mt-1">
              {user?.factionName || "No Faction"}
            </p>
          </div>

          {/* Influence */}
          <div 
            className="text-center cursor-pointer hover:opacity-80 transition-opacity" 
            data-testid="stat-influence"
            onClick={() => setActiveTab("influence")}
          >
            <p className="text-sm text-muted-foreground">Influence</p>
            <p className="text-2xl font-bold text-pink-500">{(user?.influence || 0).toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Main Dashboard Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-[280px_1fr_320px] gap-6">
        {/* Left Sidebar - Navigation */}
        <aside className="flex flex-col gap-3">
          {/* Daily Claim Card */}
          {rewardStatus?.config.isActive && (
            <Dialog open={isClaimDialogOpen} onOpenChange={(open) => {
              setIsClaimDialogOpen(open);
              if (open && rewardStatus) {
                // Clear any previous claimed result when opening
                setClaimedRewardResult(null);
                setCapturedRewardConfig({
                  reward: rewardStatus.config.reward,
                  thumbnailImageId: rewardStatus.config.thumbnailImageId,
                  influenceAmount: rewardStatus.config.influenceAmount || 0,
                  available: rewardStatus.available
                });
              }
            }}>
              <DialogTrigger asChild>
                <Card 
                  data-testid="card-daily-claim" 
                  className={`cursor-pointer transition-all ${
                    rewardStatus.available 
                      ? 'hover:bg-green-500/10 border-green-500/50 shadow-lg shadow-green-500/20' 
                      : 'hover:bg-accent'
                  }`}
                >
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Gift className={`h-4 w-4 ${rewardStatus.available ? 'text-green-500' : ''}`} />
                      Daily Claim
                      {rewardStatus.available && (
                        <span className="ml-auto px-2 py-0.5 bg-green-500 text-white text-xs rounded-full">
                          Available!
                        </span>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {rewardStatus.available ? (
                      <p className="text-sm text-green-600 dark:text-green-400 font-semibold">
                        Your reward is ready!
                      </p>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          <span>Next in:</span>
                        </div>
                        <p className="text-sm font-mono font-semibold" data-testid="text-countdown">
                          {formatCountdown(timeRemaining)}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </DialogTrigger>
              <DialogContent 
                data-testid="dialog-daily-claim"
                className={capturedRewardConfig?.thumbnailImageId ? "max-w-sm p-0 overflow-hidden" : ""}
              >
                {/* Always show the same thumbnail for visual continuity */}
                {capturedRewardConfig?.thumbnailImageId && (
                  <div className="w-full aspect-video">
                    <img
                      src={`/api/images/${capturedRewardConfig.thumbnailImageId}/file`}
                      alt={capturedRewardConfig.reward?.name || "Daily Reward"}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className={capturedRewardConfig?.thumbnailImageId ? "px-6 pt-3 pb-6" : ""}>
                  {/* Show success state or pre-claim state */}
                  {claimedRewardResult ? (
                    <>
                      <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                          <span className="text-green-500">✓</span> Reward Claimed!
                        </DialogTitle>
                        <DialogDescription>
                          You received your daily reward
                        </DialogDescription>
                      </DialogHeader>
                      
                      <div className="space-y-4 mt-4">
                        <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 space-y-3">
                          {claimedRewardResult.thumbnailId && (
                            <div className="flex justify-center">
                              <img
                                src={`/api/images/${claimedRewardResult.thumbnailId}/file`}
                                alt={claimedRewardResult.name}
                                className="w-24 h-24 object-contain rounded-lg border border-green-500/30"
                              />
                            </div>
                          )}
                          <div className="text-center">
                            <span className="text-lg font-semibold text-green-400">{claimedRewardResult.name}</span>
                          </div>
                          <div className="text-sm text-muted-foreground text-center">
                            {claimedRewardResult.description
                              .replace(/,?\s*and\s*\d+\s*Influence/i, '')
                              .replace(/,?\s*\+\d+\s*Influence/i, '')
                              .replace(/\s*Influence:\s*\d+/i, '')
                              .trim()}
                          </div>
                          {claimedRewardResult.influenceAwarded > 0 && (
                            <div className="flex items-center justify-center gap-2 pt-2 border-t border-green-500/20">
                              <span className="text-muted-foreground">Influence:</span>
                              <span className="font-bold text-purple-400 text-lg">+{claimedRewardResult.influenceAwarded}</span>
                            </div>
                          )}
                        </div>
                        
                        <Button
                          onClick={() => setIsClaimDialogOpen(false)}
                          className="w-full"
                          variant="outline"
                        >
                          Close
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <DialogHeader>
                        <DialogTitle>Daily Reward</DialogTitle>
                        <DialogDescription>
                          Claim your free daily reward!
                        </DialogDescription>
                      </DialogHeader>
                      
                      <div className="space-y-4 mt-2">
                        {capturedRewardConfig?.reward ? (
                          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-sm">Reward:</span>
                            <span className="font-semibold">{capturedRewardConfig.reward.name}</span>
                          </div>
                          <div className="text-sm text-muted-foreground mt-2">
                            {capturedRewardConfig.reward.description}
                          </div>
                          {capturedRewardConfig.influenceAmount > 0 && (
                            <div className="flex items-center justify-between mt-2 pt-2 border-t border-muted">
                              <span className="text-muted-foreground">Influence:</span>
                              <span className="font-semibold text-purple-400">+{capturedRewardConfig.influenceAmount}</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="bg-muted/50 rounded-lg p-4">
                          <p className="text-sm text-muted-foreground text-center">No reward configured</p>
                        </div>
                      )}

                      {capturedRewardConfig?.available ? (
                        <Button
                          onClick={() => claimRewardMutation.mutate()}
                          disabled={claimRewardMutation.isPending}
                          className="w-full"
                          data-testid="button-claim-reward"
                        >
                          {claimRewardMutation.isPending ? "Claiming..." : "Claim Reward"}
                        </Button>
                      ) : (
                        <div className="text-center space-y-2">
                          <p className="text-sm text-muted-foreground">Reward available in:</p>
                          <p className="text-2xl font-mono font-bold" data-testid="text-dialog-countdown">
                            {formatCountdown(timeRemaining)}
                          </p>
                        </div>
                      )}
                      </div>
                    </>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          )}

          <div className="space-y-3">
            <Link href="/stronghold">
              <Card data-testid="nav-stronghold" className="cursor-pointer hover:bg-accent transition-colors">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Castle className="h-4 w-4" />
                    Stronghold
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {siegeCountdown ? (
                    <p className="text-sm font-semibold text-purple-500">
                      Siege Incoming: {siegeCountdown}
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Build & upgrade your castle
                    </p>
                  )}
                </CardContent>
              </Card>
            </Link>

            <Link href="/missions">
              <Card data-testid="nav-missions" className="cursor-pointer hover:bg-accent transition-colors">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Target className="h-4 w-4" />
                    Missions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {failedMissions.length > 0 ? (
                    <div className="text-sm">
                      <p className="text-destructive font-medium flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {(() => {
                          const label = missionConfig?.failedStatusLabel || '{count} Mission{s} Failed';
                          return label
                            .replace('{count}', String(failedMissions.length))
                            .replace('{s}', failedMissions.length > 1 ? 's' : '');
                        })()}
                      </p>
                      <p className="text-destructive/70 text-xs mt-1">
                        {(() => {
                          const mission = failedMissions[0];
                          const char = characters.find(c => c.id === mission.characterId);
                          const message = missionConfig?.failedStatusMessage || '{characterName} has disgraced you.';
                          return message.replace('{characterName}', char?.name || 'Unknown');
                        })()}
                      </p>
                    </div>
                  ) : currentActiveMissions.length > 0 ? (
                    <div className="text-sm">
                      <p className="text-primary font-medium flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {(() => {
                          const label = missionConfig?.activeStatusLabel || '{count} Active Mission{s}';
                          return label
                            .replace('{count}', String(currentActiveMissions.length))
                            .replace('{s}', currentActiveMissions.length > 1 ? 's' : '');
                        })()}
                      </p>
                      <p className="text-muted-foreground text-xs mt-1">
                        {(() => {
                          const mission = currentActiveMissions[0];
                          const char = characters.find(c => c.id === mission.characterId);
                          return char ? `${char.name} is on a mission` : 'Character on mission';
                        })()}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Complete missions for rewards
                    </p>
                  )}
                </CardContent>
              </Card>
            </Link>

            <Link href="/duels">
              <Card data-testid="nav-duels" className="cursor-pointer hover:bg-accent transition-colors">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Swords className="h-4 w-4" />
                    Duels
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Battle other players' teams
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Link href="/rpg">
              <Card data-testid="nav-tower" className="cursor-pointer hover:bg-accent transition-colors">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Swords className="h-4 w-4" />
                    The Tower
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Battle through 100 levels of challenge
                  </p>
                  {activeTowerRun && (
                    <p className="text-sm font-semibold text-purple-500 mt-2">
                      On Level: {activeTowerRun.currentLevel}
                    </p>
                  )}
                </CardContent>
              </Card>
            </Link>

            <Link href="/tavern-games">
              <Card data-testid="nav-tavern" className="cursor-pointer hover:bg-accent transition-colors">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Beer className="h-4 w-4" />
                    Tavern Games
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Match wits with the barkeep
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Link href="/pool">
              <Card data-testid="nav-pool" className="cursor-pointer hover:bg-accent transition-colors">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Waves className="h-4 w-4" />
                    The Pool
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    It's not a fantasy without fishing
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Link href="/collection">
              <Card data-testid="card-collection-1" className="cursor-pointer hover:bg-accent transition-colors">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    Collection
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm" data-testid="text-recent-collection-item">
                    {mostRecentItem ? (
                      <>
                        <span className="text-muted-foreground">Latest: </span>
                        <span className={mostRecentItem.itemType === 'gear' && mostRecentItem.gearPayload 
                          ? getGearColorClass(mostRecentItem.gearPayload) 
                          : 'text-muted-foreground'}>
                          {getMostRecentItemName()}
                        </span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">{getMostRecentItemName()}</span>
                    )}
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Link href="/forge">
              <Card data-testid="card-forge" className="cursor-pointer hover:bg-accent transition-colors">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Hammer className="h-4 w-4" />
                    The Forge
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Craft and upgrade your gear
                  </p>
                </CardContent>
              </Card>
            </Link>

            <Link href="/achievements">
              <Card data-testid="card-achievements" className="cursor-pointer hover:bg-accent transition-colors">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-yellow-500" />
                    Achievements
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {totalAchievementCount > 0 ? (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Progress:</span>
                        <span className="font-medium" data-testid="text-achievement-progress">
                          {earnedAchievementCount}/{totalAchievementCount}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-yellow-500 transition-all"
                          style={{ width: `${achievementProgress}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Track your accomplishments
                    </p>
                  )}
                </CardContent>
              </Card>
            </Link>
          </div>
        </aside>

        {/* Main Content - Tabbed Area */}
        <main>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="w-full" data-testid="tabs-main">
              <TabsTrigger value="world-map" className="flex-1" data-testid="tab-world-map">
                World Map
              </TabsTrigger>
              <TabsTrigger value="fantasy" className="flex-1" data-testid="tab-fantasy">
                Fantasy
              </TabsTrigger>
              <TabsTrigger value="shoppe" className="flex-1" data-testid="tab-shoppe">
                The Shoppe
              </TabsTrigger>
              <TabsTrigger value="influence" className="flex-1" data-testid="tab-influence">
                Influence
              </TabsTrigger>
            </TabsList>

            <TabsContent value="world-map" className="mt-6">
              {showAllNotifications ? (
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Bell className="h-5 w-5 text-primary" />
                        <CardTitle>All Notifications</CardTitle>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => setShowAllNotifications(false)}
                        data-testid="button-close-all-notifications"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {allNotificationsLoading ? (
                      <div className="text-center py-8 text-muted-foreground">Loading notifications...</div>
                    ) : allNotificationsData?.notifications.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">No notifications yet.</div>
                    ) : (
                      <div className="space-y-2">
                        {allNotificationsData?.notifications.map((pn) => (
                          <div 
                            key={pn.id}
                            className={`flex items-center justify-between p-3 rounded-lg border ${pn.dismissed ? 'opacity-50' : ''}`}
                          >
                            <button
                              onClick={() => {
                                setSelectedNotification(pn);
                                if (!pn.readAt) {
                                  markNotificationReadMutation.mutate(pn.notificationId);
                                }
                              }}
                              className="flex-1 text-left hover:text-primary transition-colors"
                            >
                              <span className={!pn.readAt ? 'font-semibold' : ''}>
                                {pn.notification.headline}
                              </span>
                            </button>
                            {!pn.dismissed && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => dismissNotificationMutation.mutate(pn.notificationId)}
                                className="ml-2 h-6 w-6 p-0"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        ))}
                        {allNotificationsData && allNotificationsData.totalAll > NOTIFICATIONS_PER_PAGE && (
                          <div className="flex items-center justify-between pt-4 border-t">
                            <span className="text-sm text-muted-foreground">
                              Page {allNotificationsPage} of {Math.ceil(allNotificationsData.totalAll / NOTIFICATIONS_PER_PAGE)}
                            </span>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setAllNotificationsPage(p => Math.max(1, p - 1))}
                                disabled={allNotificationsPage === 1}
                              >
                                <ChevronLeft className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setAllNotificationsPage(p => p + 1)}
                                disabled={allNotificationsPage >= Math.ceil(allNotificationsData.totalAll / NOTIFICATIONS_PER_PAGE)}
                              >
                                <ChevronRight className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {notificationsFeedData && (notificationsFeedData.notifications.length > 0 || notificationsFeedData.totalAll > 0) && (
                    <Card>
                      <CardHeader className="py-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Bell className="h-4 w-4 text-primary" />
                            <CardTitle className="text-sm">Notifications</CardTitle>
                          </div>
                          <button
                            onClick={() => setShowAllNotifications(true)}
                            className="text-xs text-primary hover:underline"
                            data-testid="link-all-notifications"
                          >
                            All Notifications ({notificationsFeedData.totalAll})
                          </button>
                        </div>
                      </CardHeader>
                      {notificationsFeedData.notifications.length > 0 && (
                        <CardContent className="py-2">
                          <div className="space-y-1">
                            {notificationsFeedData.notifications.slice(0, 3).map((pn) => (
                              <div key={pn.id} className="flex items-center justify-between py-1 border-b last:border-0">
                                <button
                                  onClick={() => {
                                    setSelectedNotification(pn);
                                    if (!pn.readAt) {
                                      markNotificationReadMutation.mutate(pn.notificationId);
                                    }
                                  }}
                                  className={`flex-1 text-left text-sm truncate hover:text-primary transition-colors ${!pn.readAt ? 'font-semibold' : ''}`}
                                  data-testid={`notification-${pn.id}`}
                                >
                                  {pn.notification.headline}
                                </button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => dismissNotificationMutation.mutate(pn.notificationId)}
                                  className="ml-2 h-5 w-5 p-0"
                                  data-testid={`dismiss-notification-${pn.id}`}
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      )}
                    </Card>
                  )}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>World Map</CardTitle>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">Active Keepers:</span>
                        {user?.role === "admin" ? (
                          <Dialog open={isActiveKeepersDialogOpen} onOpenChange={setIsActiveKeepersDialogOpen}>
                            <DialogTrigger asChild>
                              <button 
                                className="text-foreground font-bold hover:text-primary cursor-pointer transition-colors"
                                data-testid="button-active-keepers"
                              >
                                {activeKeepersCount ?? '...'}
                              </button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Active Keepers</DialogTitle>
                                <DialogDescription>
                                  Users active within the last 30 minutes
                                </DialogDescription>
                              </DialogHeader>
                              <ScrollArea className="h-[400px] pr-4">
                                <div className="space-y-2">
                                  {activeKeepersDetails.length === 0 ? (
                                    <p className="text-sm text-muted-foreground text-center py-8">
                                      No active keepers
                                    </p>
                                  ) : (
                                    activeKeepersDetails.map((keeper) => (
                                      <div 
                                        key={keeper.id}
                                        className="flex items-center justify-between p-3 rounded-lg border"
                                        data-testid={`keeper-${keeper.username}`}
                                      >
                                        <span className="font-medium">{keeper.username}</span>
                                        <span className="text-sm text-muted-foreground">
                                          {keeper.lastActiveAt 
                                            ? formatRelativeTime(new Date(keeper.lastActiveAt))
                                            : 'Never'
                                          }
                                        </span>
                                      </div>
                                    ))
                                  )}
                                </div>
                              </ScrollArea>
                            </DialogContent>
                          </Dialog>
                        ) : (
                          <span className="text-foreground font-bold" data-testid="text-active-keepers">
                            {activeKeepersCount ?? '...'}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">Active Missions:</span>
                        <span className="text-foreground font-bold" data-testid="text-active-missions-count">
                          {activeMissionsCount ?? '...'}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {locationsLoading ? (
                    <div className="h-96 flex items-center justify-center">
                      <p className="text-muted-foreground">Loading map...</p>
                    </div>
                  ) : mapSettings?.mapImage ? (
                    <MapRevealCanvas 
                      className="border-2 border-dashed rounded-lg"
                      showAdminPanel={false}
                      enableZoom={true}
                    >
                      <MapLocationLayer 
                        locations={locations.filter((loc) => loc.visible !== false || loc.clickable !== false)}
                        latestEventLocationId={latestEventLocationId}
                      />
                    </MapRevealCanvas>
                  ) : (
                    <div className="h-96 flex items-center justify-center border-2 border-dashed rounded-lg">
                      <p className="text-muted-foreground">No map available yet</p>
                    </div>
                  )}
                </CardContent>
              </Card>
                </div>
              )}

              <Dialog open={!!selectedNotification} onOpenChange={(open) => !open && setSelectedNotification(null)}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{selectedNotification?.notification.headline}</DialogTitle>
                  </DialogHeader>
                  <div className="py-4">
                    {selectedNotification?.notification.message ? (
                      <p className="text-muted-foreground">{selectedNotification.notification.message}</p>
                    ) : (
                      <p className="text-muted-foreground italic">No additional details.</p>
                    )}
                  </div>
                </DialogContent>
              </Dialog>
            </TabsContent>

            <TabsContent value="fantasy" className="mt-6 space-y-6">
              {activeSeason && (
                <Card data-testid="card-season-score">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Trophy className="h-5 w-5 text-yellow-600" />
                        <CardTitle className="text-lg">{user?.username}'s Score - {activeSeason.name}</CardTitle>
                      </div>
                      <span className="px-2 py-1 rounded text-xs font-medium bg-yellow-600/20 text-yellow-600 uppercase">
                        {activeSeason.status}
                      </span>
                    </div>
                    <CardDescription>
                      Your total points in the current season
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-4">
                      <div className="text-4xl font-bold text-yellow-600" data-testid="text-season-score">
                        {playerSeasonScore?.totalPoints ?? 0}
                      </div>
                      <span className="text-muted-foreground">points</span>
                    </div>
                    {playerSeasonScore?.characterBreakdown && playerSeasonScore.characterBreakdown.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <p className="text-sm text-muted-foreground font-medium">Points by Character:</p>
                        <div className="grid gap-2">
                          {playerSeasonScore.characterBreakdown.map((char) => (
                            <div key={char.characterId} className="flex items-center justify-between text-sm bg-muted/50 px-3 py-2 rounded" data-testid={`text-char-score-${char.characterId}`}>
                              <button 
                                onClick={() => setSelectedCharacterId(char.characterId)}
                                className="font-medium hover:text-primary transition-colors text-left cursor-pointer"
                              >
                                {char.name}
                              </button>
                              <span className="font-medium">{char.totalPoints} pts</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              <div className="grid md:grid-cols-2 gap-6">
                {activeSeason && (
                  <Link href="/leaderboards?tab=player">
                    <Card className="cursor-pointer hover:bg-accent/50 transition-colors" data-testid="card-player-leaderboard">
                      <CardHeader className="pb-2">
                        <div className="flex items-center gap-2">
                          <Crown className="h-5 w-5 text-yellow-600" />
                          <CardTitle className="text-lg">Player Leaderboard</CardTitle>
                        </div>
                        <CardDescription>
                          Top players this season
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        {playerLeaderboardLoading ? (
                          <div className="space-y-2">
                            {[1, 2, 3].map(i => (
                              <div key={i} className="h-8 bg-muted/50 rounded animate-pulse" />
                            ))}
                          </div>
                        ) : playerLeaderboard.length === 0 ? (
                          <p className="text-sm text-muted-foreground text-center py-4">No scores yet</p>
                        ) : (
                          <div className="space-y-2">
                            {playerLeaderboard.slice(0, 10).map((player, index) => (
                              <div 
                                key={player.playerId} 
                                className={`flex items-center justify-between text-sm px-3 py-2 rounded ${player.playerId === user?.id ? 'bg-yellow-600/20 border border-yellow-600/40' : 'bg-muted/50'}`}
                                data-testid={`row-player-rank-${index + 1}`}
                              >
                                <div className="flex items-center gap-2">
                                  <span className={`w-6 text-center font-bold ${index < 3 ? 'text-yellow-600' : 'text-muted-foreground'}`}>
                                    {index + 1}
                                  </span>
                                  <span>{player.username}</span>
                                </div>
                                <span className="font-medium">{player.totalPoints} pts</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </Link>
                )}

                {activeSeason && (
                  <Link href="/leaderboards?tab=faction">
                    <Card className="cursor-pointer hover:bg-accent/50 transition-colors" data-testid="card-faction-leaderboard">
                      <CardHeader className="pb-2">
                        <div className="flex items-center gap-2">
                          <Users className="h-5 w-5 text-blue-600" />
                          <CardTitle className="text-lg">Faction Leaderboard</CardTitle>
                        </div>
                        <CardDescription>
                          Top factions this season
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        {factionLeaderboardLoading ? (
                          <div className="space-y-2">
                            {[1, 2, 3].map(i => (
                              <div key={i} className="h-8 bg-muted/50 rounded animate-pulse" />
                            ))}
                          </div>
                        ) : factionLeaderboard.length === 0 ? (
                          <p className="text-sm text-muted-foreground text-center py-4">No faction scores yet</p>
                        ) : (
                          <div className="space-y-2">
                            {factionLeaderboard.slice(0, 10).map((faction, index) => {
                              const userFaction = user?.factionId === faction.factionId;
                              return (
                                <div 
                                  key={faction.factionId} 
                                  className={`flex items-center justify-between text-sm px-3 py-2 rounded ${userFaction ? 'bg-blue-600/20 border border-blue-600/40' : 'bg-muted/50'}`}
                                  data-testid={`row-faction-rank-${index + 1}`}
                                >
                                  <div className="flex items-center gap-2">
                                    <span className={`w-6 text-center font-bold ${index < 3 ? 'text-blue-600' : 'text-muted-foreground'}`}>
                                      {index + 1}
                                    </span>
                                    <span>{faction.name}</span>
                                  </div>
                                  <span className="font-medium">{faction.totalPoints} pts</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </Link>
                )}
              </div>

              {!activeSeason && (
                <Card className="border-dashed" data-testid="card-no-active-season">
                  <CardContent className="py-8 text-center">
                    <Trophy className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                    <p className="text-muted-foreground">No active season. Leaderboards will appear when a season is active.</p>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader>
                  <CardTitle>{user?.username}'s Roster</CardTitle>
                  <CardDescription>
                    Build your fantasy team by assigning your characters to positions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <TeamRosterManager />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="shoppe" className="mt-6">
              <ShoppeTab user={user} />
            </TabsContent>

            <TabsContent value="influence" className="mt-6">
              <InfluenceTab user={user} />
            </TabsContent>
          </Tabs>
        </main>

        {/* Right Sidebar - Feed */}
        <aside className="flex flex-col">
          <Feed variant="dashboard" />
        </aside>
      </div>

      {/* Live Chat Panel */}
      <ChatPanel 
        minimized={isChatMinimized} 
        onToggleMinimize={() => setIsChatMinimized(!isChatMinimized)} 
      />

      {/* Character Preview Modal */}
      <CharacterPreviewModal
        characterId={selectedCharacterId}
        isOpen={selectedCharacterId !== null}
        onClose={() => setSelectedCharacterId(null)}
      />
    </div>
  );
}
