import { useState, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Fish,
  Anchor,
  Coins,
  Sparkles,
  ShoppingBag,
  Target,
  Zap,
  Star,
  Package,
  Waves,
  Crown,
  User,
  Users,
  X
} from "lucide-react";
import type { PoolRod, PoolBait, PoolGear, PoolFish } from "@shared/schema";

const RARITY_COLORS: Record<string, string> = {
  common: "bg-gray-500",
  uncommon: "bg-green-500",
  rare: "bg-blue-500",
  epic: "bg-purple-500",
  legendary: "bg-orange-500",
  radiant: "bg-pink-500 animate-pulse",
};

const RARITY_TEXT_COLORS: Record<string, string> = {
  common: "text-gray-400",
  uncommon: "text-green-400",
  rare: "text-blue-400",
  epic: "text-purple-400",
  legendary: "text-orange-400",
  radiant: "text-pink-400",
};

interface FisherCharacter {
  characterId: number;
  name: string;
  className: string;
  portrait: string | null;
}

interface PlayerState {
  player: {
    id: number;
    username: string;
    level: number;
    xp: number;
    gold: number;
    bait: number;
    upgradePoints: number;
    pityCounter: number;
    totalGoldEarned: number;
    totalXpEarned: number;
    totalCasts: number;
    activeFisherCharacterId: number | null;
  };
  equipment: {
    rods: Array<{ id: number; rodId: number; isEquipped: boolean; upgradeLevel: number }>;
    baits: Array<{ id: number; baitId: number; isEquipped: boolean; upgradeLevel: number }>;
    gear: Array<{ id: number; gearId: number; isEquipped: boolean; upgradeLevel: number; equipSlot: number | null }>;
  };
  recentCatches: Array<{
    id: number;
    catchType: string;
    itemId: number | null;
    amount: number;
    createdAt: string;
  }>;
  fishCollection: Array<{ fishId: number; timesCaught: number }>;
  activeFisher: FisherCharacter | null;
  rosterCharacters: FisherCharacter[];
}

interface CastResult {
  catchType: 'fish' | 'gold' | 'xp' | 'gear';
  result: any;
  castXp: number;
  leveledUp: boolean;
  newLevel: number;
  player: any;
  probabilities: any;
}

interface Probabilities {
  base: { fish: number; gold: number; xp: number; gear: number };
  bonuses: { fish: number; gold: number; xp: number; gear: number; pity: number };
  final: { fish: number; gold: number; xp: number; gear: number };
  percentages: { fish: number; gold: number; xp: number; gear: number };
  pityCounter: number;
  pityThreshold: number;
}

export default function PoolPage() {
  const { toast } = useToast();
  const [isCasting, setIsCasting] = useState(false);
  const [lastCatch, setLastCatch] = useState<CastResult | null>(null);
  const [baitQuantity, setBaitQuantity] = useState(10);
  const [shopTab, setShopTab] = useState("rods");
  const [imageLoaded, setImageLoaded] = useState(false);
  const [fisherDialogOpen, setFisherDialogOpen] = useState(false);

  const handleImageLoad = useCallback(() => {
    setImageLoaded(true);
  }, []);

  const { data: playerState, isLoading: playerLoading } = useQuery<PlayerState>({
    queryKey: ["/api/pool/player"],
  });

  const { data: displayConfig } = useQuery<{ poolBackgroundUrl: string | null }>({
    queryKey: ["/api/pool/display-config"],
  });

  const { data: rods, isLoading: rodsLoading } = useQuery<PoolRod[]>({
    queryKey: ["/api/pool/rods"],
  });

  const { data: baits, isLoading: baitsLoading } = useQuery<PoolBait[]>({
    queryKey: ["/api/pool/baits"],
  });

  const { data: gear } = useQuery<PoolGear[]>({
    queryKey: ["/api/pool/gear"],
  });

  const { data: fish } = useQuery<PoolFish[]>({
    queryKey: ["/api/pool/fish"],
  });

  const { data: probabilities } = useQuery<Probabilities>({
    queryKey: ["/api/pool/probabilities"],
  });

  const castMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/pool/cast");
      return await res.json() as CastResult;
    },
    onSuccess: (data: CastResult) => {
      setLastCatch(data);
      queryClient.invalidateQueries({ queryKey: ["/api/pool/player"] });
      queryClient.invalidateQueries({ queryKey: ["/api/pool/probabilities"] });
      
      const catchMessages: Record<string, string> = {
        fish: data.result.lootTableReward 
          ? `Caught: ${data.result.rewardDescription}!`
          : `Caught a ${data.result.fish?.name || 'fish'}! +${data.result.goldEarned || 0} gold`,
        gold: `Found ${data.result.goldAmount} gold!`,
        xp: `Gained ${data.result.xpAmount} XP!`,
        gear: data.result.lootTableReward
          ? `Found: ${data.result.rewardDescription}!`
          : `Found ${data.result.gear?.name || 'gear'}!`,
      };
      
      toast({
        title: data.leveledUp ? "Level Up! 🎉" : "Success!",
        description: catchMessages[data.catchType],
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to cast",
        variant: "destructive",
      });
    },
  });

  const equipRodMutation = useMutation({
    mutationFn: async (rodId: number) => {
      return await apiRequest("POST", `/api/pool/equip/rod/${rodId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/player"] });
      queryClient.invalidateQueries({ queryKey: ["/api/pool/probabilities"] });
      toast({ title: "Rod equipped!" });
    },
  });

  const equipBaitMutation = useMutation({
    mutationFn: async (baitId: number) => {
      return await apiRequest("POST", `/api/pool/equip/bait/${baitId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/player"] });
      queryClient.invalidateQueries({ queryKey: ["/api/pool/probabilities"] });
      toast({ title: "Bait equipped!" });
    },
  });

  const buyRodMutation = useMutation({
    mutationFn: async (rodId: number) => {
      const res = await apiRequest("POST", `/api/pool/shop/buy/rod/${rodId}`);
      return await res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/player"] });
      toast({ title: "Rod purchased!", description: `You bought ${data.rod?.name || 'a new rod'}` });
    },
    onError: (error: any) => {
      toast({ title: "Purchase failed", description: error.message, variant: "destructive" });
    },
  });

  const buyBaitMutation = useMutation({
    mutationFn: async ({ baitId, quantity }: { baitId: number; quantity: number }) => {
      const res = await apiRequest("POST", `/api/pool/shop/buy/bait/${baitId}`, { quantity });
      return await res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/player"] });
      toast({ title: "Bait purchased!", description: `You bought ${data.quantity}x ${data.bait?.name || 'bait'}` });
    },
    onError: (error: any) => {
      toast({ title: "Purchase failed", description: error.message, variant: "destructive" });
    },
  });

  const setFisherMutation = useMutation({
    mutationFn: async (characterId: number | null) => {
      const res = await apiRequest("POST", "/api/pool/fisher", { characterId });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/player"] });
      setFisherDialogOpen(false);
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to set fisher", variant: "destructive" });
    },
  });

  const handleCast = async () => {
    if (!playerState?.player.bait || playerState.player.bait < 1) {
      toast({ title: "No bait!", description: "Buy some bait from the shop", variant: "destructive" });
      return;
    }
    setIsCasting(true);
    try {
      await castMutation.mutateAsync();
    } finally {
      setTimeout(() => setIsCasting(false), 1000);
    }
  };

  const getEquippedRod = () => {
    const equipped = playerState?.equipment.rods.find(r => r.isEquipped);
    if (!equipped) return null;
    return rods?.find(r => r.id === equipped.rodId);
  };

  const getEquippedBait = () => {
    const equipped = playerState?.equipment.baits.find(b => b.isEquipped);
    if (!equipped) return null;
    return baits?.find(b => b.id === equipped.baitId);
  };

  const ownsRod = (rodId: number) => {
    return playerState?.equipment.rods.some(r => r.rodId === rodId);
  };

  const ownsBait = (baitId: number) => {
    return playerState?.equipment.baits.some(b => b.baitId === baitId);
  };

  const getBaitQuantity = (baitId: number) => {
    return playerState?.equipment.baits.find(b => b.baitId === baitId)?.quantity ?? 0;
  };

  if (playerLoading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <Skeleton className="h-12 w-48" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-96" />
          <Skeleton className="h-96 lg:col-span-2" />
        </div>
      </div>
    );
  }

  const player = playerState?.player;
  const equippedRod = getEquippedRod();
  const equippedBait = getEquippedBait();
  const activeFisher = playerState?.activeFisher ?? null;
  const rosterCharacters = playerState?.rosterCharacters ?? [];

  return (
    <div className="container mx-auto p-6 space-y-6" data-testid="page-pool">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-medieval text-primary flex items-center gap-3" data-testid="heading-pool">
            <Waves className="h-10 w-10" />
            The Pool
          </h1>
          <p className="text-muted-foreground mt-1">Cast your line and see what treasures await...</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-yellow-500/20 px-4 py-2 rounded-lg">
            <Coins className="h-5 w-5 text-yellow-500" />
            <span className="font-bold text-lg" data-testid="text-gold">{player?.gold || 0}</span>
          </div>
          <div className="flex items-center gap-2 bg-blue-500/20 px-4 py-2 rounded-lg">
            <Target className="h-5 w-5 text-blue-500" />
            <span className="font-bold text-lg" data-testid="text-bait">{player?.bait || 0}</span>
          </div>
        </div>
      </div>

      {/* Active Fisher Dialog */}
      <Dialog open={fisherDialogOpen} onOpenChange={setFisherDialogOpen}>
        <DialogContent data-testid="dialog-fisher-select">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Choose Active Fisher
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mt-2">
            {rosterCharacters.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No characters on your roster. Assign characters to your roster from the Dashboard first.
              </p>
            ) : (
              <>
                {rosterCharacters.map((char) => {
                  const isActive = activeFisher?.characterId === char.characterId;
                  return (
                    <button
                      key={char.characterId}
                      className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-colors text-left ${
                        isActive
                          ? 'border-primary bg-primary/10'
                          : 'border-border hover:bg-muted/50'
                      }`}
                      onClick={() => setFisherMutation.mutate(char.characterId)}
                      disabled={setFisherMutation.isPending}
                      data-testid={`button-select-fisher-${char.characterId}`}
                    >
                      {char.portrait ? (
                        <img
                          src={char.portrait}
                          alt={char.name}
                          className="w-10 h-10 rounded-full object-cover border border-border flex-shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                          <User className="h-5 w-5 text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{char.name}</p>
                        <p className="text-sm text-muted-foreground">{char.className}</p>
                      </div>
                      {isActive && (
                        <Badge className="bg-primary text-primary-foreground flex-shrink-0">Active</Badge>
                      )}
                    </button>
                  );
                })}
                {activeFisher && (
                  <button
                    className="w-full flex items-center gap-3 p-3 rounded-lg border border-dashed border-border hover:bg-muted/50 transition-colors text-muted-foreground"
                    onClick={() => setFisherMutation.mutate(null)}
                    disabled={setFisherMutation.isPending}
                    data-testid="button-clear-fisher"
                  >
                    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                      <X className="h-5 w-5" />
                    </div>
                    <span className="text-sm">Fish alone (no active fisher)</span>
                  </button>
                )}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          <Card data-testid="card-player-stats">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-primary" />
                {player?.username || "Angler"}
              </CardTitle>
              <CardDescription>Level {player?.level || 1}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Experience</span>
                  <span data-testid="text-xp">{player?.xp || 0} XP</span>
                </div>
                <Progress value={(player?.xp || 0) % 100} />
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Total Casts</p>
                  <p className="text-xl font-bold" data-testid="text-total-casts">{player?.totalCasts || 0}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Total Gold</p>
                  <p className="text-xl font-bold" data-testid="text-total-gold">{player?.totalGoldEarned || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Active Fisher Card */}
          <Card data-testid="card-active-fisher">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Active Fisher
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setFisherDialogOpen(true)}
                  data-testid="button-change-fisher"
                >
                  {activeFisher ? "Change" : "Choose"}
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {activeFisher ? (
                <div className="flex items-center gap-3">
                  {activeFisher.portrait ? (
                    <img
                      src={activeFisher.portrait}
                      alt={activeFisher.name}
                      className="w-12 h-12 rounded-full object-cover border-2 border-primary/50"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-muted border-2 border-primary/50 flex items-center justify-center">
                      <User className="h-6 w-6 text-muted-foreground" />
                    </div>
                  )}
                  <div>
                    <p className="font-semibold" data-testid="text-active-fisher-name">{activeFisher.name}</p>
                    <p className="text-sm text-muted-foreground">{activeFisher.className}</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 text-muted-foreground">
                  <div className="w-12 h-12 rounded-full bg-muted/50 border-2 border-dashed border-border flex items-center justify-center">
                    <User className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-sm">No active fisher</p>
                    <p className="text-xs">Choose a roster character to fish</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card data-testid="card-equipment">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Equipment
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-3 bg-muted rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Anchor className="h-5 w-5" />
                    <span className="font-medium">Rod</span>
                  </div>
                  <Badge className={equippedRod ? RARITY_COLORS[equippedRod.rarity] : ""} data-testid="badge-equipped-rod">
                    {equippedRod?.name || "None"}
                  </Badge>
                </div>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    <span className="font-medium">Bait Type</span>
                  </div>
                  <Badge className={equippedBait ? RARITY_COLORS[equippedBait.rarity] : ""} data-testid="badge-equipped-bait">
                    {equippedBait?.name || "None"}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {probabilities && (
            <Card data-testid="card-probabilities">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5" />
                  Catch Odds
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Effective odds after equipment &amp; pity bonuses. Base values set in Admin CMS.
                </p>
              </CardHeader>
              <CardContent className="space-y-3">
                {([
                  { key: 'fish', label: 'Fish', icon: <Fish className="h-4 w-4 text-blue-400" />, color: 'text-blue-400' },
                  { key: 'gold', label: 'Gold', icon: <Coins className="h-4 w-4 text-yellow-400" />, color: 'text-yellow-400' },
                  { key: 'xp', label: 'XP', icon: <Zap className="h-4 w-4 text-green-400" />, color: 'text-green-400' },
                  { key: 'gear', label: 'Gear', icon: <Star className="h-4 w-4 text-purple-400" />, color: 'text-purple-400' },
                ] as const).map(({ key, label, icon, color }) => {
                  const base = probabilities.base[key];
                  const equipBonus = probabilities.bonuses[key];
                  const pityBonus = key === 'gear' ? probabilities.bonuses.pity : 0;
                  const totalBonus = equipBonus + pityBonus;
                  return (
                    <div key={key} className="group cursor-default rounded px-1 -mx-1 hover:bg-muted/40 transition-colors">
                      <div className="flex justify-between items-center py-0.5">
                        <div className="flex items-center gap-2">
                          {icon}
                          <span>{label}</span>
                        </div>
                        <span className={`font-semibold ${color}`}>{probabilities.percentages[key]}%</span>
                      </div>
                      <div className="hidden group-hover:flex justify-between text-xs text-muted-foreground pb-1 pl-6">
                        <span>base {Math.round(base)} pts</span>
                        {totalBonus > 0 ? (
                          <span className="text-emerald-400">
                            +{equipBonus > 0 ? `${equipBonus} equip` : ''}
                            {equipBonus > 0 && pityBonus > 0 ? ', ' : ''}
                            {pityBonus > 0 ? `${pityBonus} pity` : ''}
                          </span>
                        ) : (
                          <span>no bonus</span>
                        )}
                      </div>
                    </div>
                  );
                })}
                <Separator />
                <div className="text-sm text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Pity Counter</span>
                    <span className={probabilities.bonuses.pity > 0 ? 'text-purple-400 font-medium' : ''}>
                      {probabilities.pityCounter} / {probabilities.pityThreshold}
                    </span>
                  </div>
                  {probabilities.bonuses.pity > 0 && (
                    <p className="text-purple-400 mt-1 text-xs">Pity active — gear chance boosted until next gear catch</p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="lg:col-span-2 space-y-6">
          <Card className="overflow-hidden" data-testid="card-fishing">
            <div className="relative min-h-[400px] bg-gradient-to-b from-blue-900/50 to-blue-950/50">
              {displayConfig?.poolBackgroundUrl && (
                <div className="absolute inset-0 flex items-center justify-center">
                  {!imageLoaded && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Skeleton className="w-full h-full" />
                    </div>
                  )}
                  <img 
                    src={displayConfig.poolBackgroundUrl} 
                    alt="The Pool" 
                    className={`max-w-full max-h-full object-contain transition-opacity duration-300 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
                    loading="eager"
                    decoding="async"
                    fetchPriority="high"
                    onLoad={handleImageLoad}
                    data-testid="img-pool-background"
                  />
                </div>
              )}
              <div className="absolute inset-0 bg-black/30" />
              <div className="relative z-10 flex flex-col items-center min-h-[400px] p-8 pb-12">
                {!displayConfig?.poolBackgroundUrl && (
                  <div className={`transition-all duration-500 mt-8 ${isCasting ? 'animate-bounce' : ''}`}>
                    <Waves className="h-24 w-24 text-blue-400" />
                  </div>
                )}
                
                {lastCatch && lastCatch.result && (
                  <div className="text-center animate-fadeIn mt-4">
                    <Badge className={`text-lg px-4 py-2 ${
                      lastCatch.catchType === 'fish' ? 'bg-blue-500' :
                      lastCatch.catchType === 'gold' ? 'bg-yellow-500' :
                      lastCatch.catchType === 'xp' ? 'bg-green-500' :
                      'bg-purple-500'
                    }`}>
                      {lastCatch.catchType === 'fish' && (lastCatch.result.lootTableReward 
                        ? <><Fish className="inline h-4 w-4 text-green-400 mr-1" />{lastCatch.result.rewardDescription}</>
                        : lastCatch.result.fish && <><Fish className="inline h-4 w-4 text-green-400 mr-1" />{lastCatch.result.fish.name} (+{lastCatch.result.goldEarned || 0}g)</>)}
                      {lastCatch.catchType === 'gold' && `💰 ${lastCatch.result.goldAmount || 0} Gold`}
                      {lastCatch.catchType === 'xp' && `⚡ ${lastCatch.result.xpAmount || 0} XP`}
                      {lastCatch.catchType === 'gear' && (lastCatch.result.lootTableReward
                        ? `🎁 ${lastCatch.result.rewardDescription}`
                        : lastCatch.result.gear && `✨ ${lastCatch.result.gear.name}`)}
                    </Badge>
                  </div>
                )}

                <div className="flex-1" />
                
                <div className="flex flex-col items-center gap-3">
                  <div className="bg-black/60 px-4 py-2 rounded-lg text-white text-center" data-testid="text-bait-overlay">
                    {equippedBait && player?.bait
                      ? <><span className="text-muted-foreground text-sm">{equippedBait.name}: </span>{player.bait} remaining</>
                      : equippedBait
                        ? <span className="text-yellow-400">No {equippedBait.name} — buy more!</span>
                        : "Buy bait from the shop!"}
                  </div>
                  
                  <Button
                    size="lg"
                    className="text-xl px-8 py-6 bg-primary/90 hover:bg-primary shadow-lg"
                    onClick={handleCast}
                    disabled={isCasting || castMutation.isPending || !player?.bait || !equippedBait}
                    data-testid="button-cast"
                  >
                    <Anchor className="h-6 w-6 mr-2" />
                    {isCasting ? "Fishing..." : "Cast Line"}
                  </Button>
                </div>
              </div>
            </div>
          </Card>

          <Tabs defaultValue="shop" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="shop" data-testid="tab-shop">
                <ShoppingBag className="h-4 w-4 mr-2" />
                Shop
              </TabsTrigger>
              <TabsTrigger value="inventory" data-testid="tab-inventory">
                <Package className="h-4 w-4 mr-2" />
                Inventory
              </TabsTrigger>
              <TabsTrigger value="collection" data-testid="tab-collection">
                <Fish className="h-4 w-4 mr-2" />
                Fish Collection
              </TabsTrigger>
            </TabsList>

            <TabsContent value="shop" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Shop</CardTitle>
                  <CardDescription>Upgrade your fishing equipment</CardDescription>
                </CardHeader>
                <CardContent>
                  <Tabs value={shopTab} onValueChange={setShopTab}>
                    <TabsList className="mb-4">
                      <TabsTrigger value="rods">Rods</TabsTrigger>
                      <TabsTrigger value="baits">Baits</TabsTrigger>
                    </TabsList>

                    <TabsContent value="rods">
                      <ScrollArea className="h-[300px]">
                        <div className="space-y-3">
                          {rodsLoading ? (
                            <Skeleton className="h-20 w-full" />
                          ) : (
                            rods?.map((rod) => (
                              <div
                                key={rod.id}
                                className="flex items-center justify-between p-4 bg-muted rounded-lg"
                                data-testid={`shop-rod-${rod.id}`}
                              >
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <Anchor className="h-5 w-5" />
                                    <span className="font-medium">{rod.name}</span>
                                    <Badge className={RARITY_COLORS[rod.rarity]}>{rod.rarity}</Badge>
                                  </div>
                                  <p className="text-sm text-muted-foreground mt-1">{rod.description}</p>
                                  <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                                    {rod.fishBonus > 0 && <span>🐟 +{rod.fishBonus}%</span>}
                                    {rod.goldBonus > 0 && <span>💰 +{rod.goldBonus}%</span>}
                                    {rod.xpBonus > 0 && <span>⚡ +{rod.xpBonus}%</span>}
                                    {rod.gearBonus > 0 && <span>✨ +{rod.gearBonus}%</span>}
                                  </div>
                                </div>
                                <div className="text-right">
                                  {ownsRod(rod.id) ? (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => equipRodMutation.mutate(rod.id)}
                                      disabled={equippedRod?.id === rod.id}
                                      data-testid={`button-equip-rod-${rod.id}`}
                                    >
                                      {equippedRod?.id === rod.id ? "Equipped" : "Equip"}
                                    </Button>
                                  ) : (
                                    <Button
                                      size="sm"
                                      onClick={() => buyRodMutation.mutate(rod.id)}
                                      disabled={(player?.gold || 0) < rod.price || buyRodMutation.isPending}
                                      data-testid={`button-buy-rod-${rod.id}`}
                                    >
                                      <Coins className="h-4 w-4 mr-1" />
                                      {rod.price}
                                    </Button>
                                  )}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </ScrollArea>
                    </TabsContent>

                    <TabsContent value="baits">
                      <ScrollArea className="h-[300px]">
                        <div className="space-y-3">
                          {baitsLoading ? (
                            <Skeleton className="h-20 w-full" />
                          ) : (
                            baits?.map((bait) => (
                              <div
                                key={bait.id}
                                className="flex items-center justify-between p-4 bg-muted rounded-lg"
                                data-testid={`shop-bait-${bait.id}`}
                              >
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <Target className="h-5 w-5" />
                                    <span className="font-medium">{bait.name}</span>
                                    <Badge className={RARITY_COLORS[bait.rarity]}>{bait.rarity}</Badge>
                                  </div>
                                  <p className="text-sm text-muted-foreground mt-1">{bait.description}</p>
                                  <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                                    {bait.fishBonus > 0 && <span>🐟 +{bait.fishBonus}%</span>}
                                    {bait.goldBonus > 0 && <span>💰 +{bait.goldBonus}%</span>}
                                    {bait.xpBonus > 0 && <span>⚡ +{bait.xpBonus}%</span>}
                                    {bait.gearBonus > 0 && <span>✨ +{bait.gearBonus}%</span>}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  {ownsBait(bait.id) && (
                                    <Badge variant="outline" className="text-xs" data-testid={`badge-bait-qty-${bait.id}`}>
                                      {getBaitQuantity(bait.id)} owned
                                    </Badge>
                                  )}
                                  {ownsBait(bait.id) && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => equipBaitMutation.mutate(bait.id)}
                                      disabled={equippedBait?.id === bait.id}
                                      data-testid={`button-equip-bait-${bait.id}`}
                                    >
                                      {equippedBait?.id === bait.id ? "Active" : "Use"}
                                    </Button>
                                  )}
                                  <div className="flex items-center gap-1">
                                    <Input
                                      type="number"
                                      min={1}
                                      max={100}
                                      value={baitQuantity}
                                      onChange={(e) => setBaitQuantity(parseInt(e.target.value) || 1)}
                                      className="w-16 h-8"
                                      data-testid={`input-bait-qty-${bait.id}`}
                                    />
                                    <Button
                                      size="sm"
                                      onClick={() => buyBaitMutation.mutate({ baitId: bait.id, quantity: baitQuantity })}
                                      disabled={(player?.gold || 0) < bait.price * baitQuantity || buyBaitMutation.isPending}
                                      data-testid={`button-buy-bait-${bait.id}`}
                                    >
                                      <Coins className="h-4 w-4 mr-1" />
                                      {bait.price * baitQuantity}
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </ScrollArea>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="inventory" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Your Equipment</CardTitle>
                  <CardDescription>Manage your rods, baits, and gear</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div>
                      <h3 className="font-medium mb-3 flex items-center gap-2">
                        <Anchor className="h-4 w-4" /> Rods
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {playerState?.equipment.rods.map((playerRod) => {
                          const rod = rods?.find(r => r.id === playerRod.rodId);
                          if (!rod) return null;
                          return (
                            <div
                              key={playerRod.id}
                              className={`p-3 rounded-lg border ${playerRod.isEquipped ? 'border-primary bg-primary/10' : 'bg-muted'}`}
                              data-testid={`inventory-rod-${playerRod.id}`}
                            >
                              <div className="flex items-center justify-between">
                                <div>
                                  <span className="font-medium">{rod.name}</span>
                                  <Badge className={`ml-2 ${RARITY_COLORS[rod.rarity]}`} variant="secondary">
                                    +{playerRod.upgradeLevel}
                                  </Badge>
                                </div>
                                {!playerRod.isEquipped && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => equipRodMutation.mutate(rod.id)}
                                    data-testid={`button-inventory-equip-rod-${playerRod.id}`}
                                  >
                                    Equip
                                  </Button>
                                )}
                                {playerRod.isEquipped && (
                                  <Badge variant="default">Equipped</Badge>
                                )}
                              </div>
                            </div>
                          );
                        })}
                        {(!playerState?.equipment.rods || playerState.equipment.rods.length === 0) && (
                          <p className="text-muted-foreground text-sm">No rods owned. Visit the shop!</p>
                        )}
                      </div>
                    </div>

                    <Separator />

                    <div>
                      <h3 className="font-medium mb-3 flex items-center gap-2">
                        <Target className="h-4 w-4" /> Baits
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {playerState?.equipment.baits.map((playerBait) => {
                          const bait = baits?.find(b => b.id === playerBait.baitId);
                          if (!bait) return null;
                          return (
                            <div
                              key={playerBait.id}
                              className={`p-3 rounded-lg border ${playerBait.isEquipped ? 'border-primary bg-primary/10' : 'bg-muted'}`}
                              data-testid={`inventory-bait-${playerBait.id}`}
                            >
                              <div className="flex items-center justify-between">
                                <div>
                                  <span className="font-medium">{bait.name}</span>
                                  <Badge className={`ml-2 ${RARITY_COLORS[bait.rarity]}`} variant="secondary">
                                    +{playerBait.upgradeLevel}
                                  </Badge>
                                  <span className="ml-2 text-xs text-muted-foreground" data-testid={`text-inventory-bait-qty-${playerBait.id}`}>
                                    ×{playerBait.quantity}
                                  </span>
                                </div>
                                {!playerBait.isEquipped && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => equipBaitMutation.mutate(bait.id)}
                                    data-testid={`button-inventory-equip-bait-${playerBait.id}`}
                                  >
                                    Use
                                  </Button>
                                )}
                                {playerBait.isEquipped && (
                                  <Badge variant="default">Active</Badge>
                                )}
                              </div>
                            </div>
                          );
                        })}
                        {(!playerState?.equipment.baits || playerState.equipment.baits.length === 0) && (
                          <p className="text-muted-foreground text-sm">No bait types owned. Buy some from the shop!</p>
                        )}
                      </div>
                    </div>

                    <Separator />

                    <div>
                      <h3 className="font-medium mb-3 flex items-center gap-2">
                        <Star className="h-4 w-4" /> Gear
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {playerState?.equipment.gear.map((playerGear) => {
                          const g = gear?.find(item => item.id === playerGear.gearId);
                          if (!g) return null;
                          return (
                            <div
                              key={playerGear.id}
                              className={`p-3 rounded-lg border ${playerGear.isEquipped ? 'border-primary bg-primary/10' : 'bg-muted'}`}
                              data-testid={`inventory-gear-${playerGear.id}`}
                            >
                              <div className="flex items-center justify-between">
                                <div>
                                  <span className="font-medium">{g.name}</span>
                                  <Badge className={`ml-2 ${RARITY_COLORS[g.rarity]}`} variant="secondary">
                                    +{playerGear.upgradeLevel}
                                  </Badge>
                                </div>
                                {playerGear.isEquipped && (
                                  <Badge variant="default">Slot {playerGear.equipSlot}</Badge>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">{g.description}</p>
                            </div>
                          );
                        })}
                        {(!playerState?.equipment.gear || playerState.equipment.gear.length === 0) && (
                          <p className="text-muted-foreground text-sm">No gear found yet. Keep fishing!</p>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="collection" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Fish Collection</CardTitle>
                  <CardDescription>
                    {playerState?.fishCollection.length || 0} / {fish?.length || 0} species discovered
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {fish?.map((f) => {
                      const caught = playerState?.fishCollection.find(fc => fc.fishId === f.id);
                      return (
                        <div
                          key={f.id}
                          className={`p-4 rounded-lg border text-center ${caught ? 'bg-muted' : 'bg-muted/30 opacity-50'}`}
                          data-testid={`collection-fish-${f.id}`}
                        >
                          <Fish className={`h-8 w-8 mx-auto mb-2 ${caught ? RARITY_TEXT_COLORS[f.rarity] : 'text-muted-foreground'}`} />
                          <p className="font-medium text-sm">{caught ? f.name : "???"}</p>
                          <Badge className={`mt-1 ${RARITY_COLORS[f.rarity]}`} variant="secondary">
                            {f.rarity}
                          </Badge>
                          {caught && (
                            <p className="text-xs text-muted-foreground mt-1">Caught {caught.timesCaught}x</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

          </Tabs>
        </div>
      </div>
    </div>
  );
}
