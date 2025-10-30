import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Loader2, Castle, Coins, Wand2, Shield, Landmark, TrendingUp, RotateCcw, Clock, Swords } from "lucide-react";
import type { Stronghold, StrongholdConfig, AuthUser, StrongholdEventFeed } from "@shared/schema";

interface StrongholdState {
  stronghold: Stronghold;
  config: StrongholdConfig;
  gamePhase: "Build" | "Attack";
  timeSinceLastUpdate: number;
}

const ITEM_CATEGORIES = {
  monetary: { name: "Monetary", items: ["granary", "dungeon", "greathall", "tavern", "pool", "forge"], icon: Coins, color: "text-yellow-500" },
  military: { name: "Military", items: ["stables", "garrison", "walls", "towers", "battlements", "machines"], icon: Shield, color: "text-red-500" },
  magic: { name: "Magic", items: ["spells", "enchantments", "artifacts"], icon: Wand2, color: "text-purple-500" },
};

// Helper function to format item names for display
const formatItemName = (itemName: string): string => {
  const nameMap: Record<string, string> = {
    greathall: "Great Hall",
  };
  return nameMap[itemName] || itemName.charAt(0).toUpperCase() + itemName.slice(1);
};

export default function StrongholdPage() {
  const { toast } = useToast();
  const { isAdmin } = useAuth();
  const [buyModalOpen, setBuyModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<keyof typeof ITEM_CATEGORIES | null>(null);
  const [upgradeDialogOpen, setUpgradeDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [powerDialogOpen, setPowerDialogOpen] = useState(false);
  const [powerValues, setPowerValues] = useState({ magic: 1, military: 1, monetary: 1 });
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [attackDialogOpen, setAttackDialogOpen] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [attackCountdown, setAttackCountdown] = useState(0);
  const [showAttackResult, setShowAttackResult] = useState(false);
  const [attackResultMessage, setAttackResultMessage] = useState("");
  const [previousGamePhase, setPreviousGamePhase] = useState<"Build" | "Attack">("Build");
  const [showAttackImage, setShowAttackImage] = useState(false);
  const [lastAttackEventId, setLastAttackEventId] = useState<number | null>(null);

  const { data: currentUser } = useQuery<AuthUser>({
    queryKey: ["/api/auth/session"],
  });

  const { data: state, isLoading, isError } = useQuery<StrongholdState>({
    queryKey: ["/api/stronghold/state"],
    refetchInterval: 10000, // Auto-refresh every 10 seconds
    gcTime: 0, // Don't cache data after component unmounts - ensures fresh data on page refresh
    refetchOnMount: true, // Always fetch fresh data when component mounts
  });
  
  const { data: events } = useQuery<StrongholdEventFeed[]>({
    queryKey: ["/api/stronghold/events"],
    refetchInterval: 10000, // Auto-refresh every 10 seconds
  });

  // Update power values when stronghold loads
  useEffect(() => {
    if (state?.stronghold) {
      setPowerValues({
        magic: state.stronghold.powerMagic,
        military: state.stronghold.powerMilitary,
        monetary: state.stronghold.powerMonetary,
      });
    }
  }, [state?.stronghold]);

  // Countdown timer until next refresh (60 seconds)
  useEffect(() => {
    if (!state?.stronghold) return;
    
    // Calculate seconds since last update (lastUpdated is Unix timestamp in seconds)
    const lastUpdate = state.stronghold.lastUpdated * 1000; // Convert to milliseconds
    const now = Date.now();
    const secondsSinceUpdate = Math.floor((now - lastUpdate) / 1000);
    
    // Calculate position in current 60-second cycle
    const cyclePosition = secondsSinceUpdate % 60;
    const initialCountdown = cyclePosition === 0 ? 60 : 60 - cyclePosition;
    
    setCountdown(initialCountdown);

    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          return 60; // Restart at 60 when it hits 0
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [state?.stronghold]);

  // Attack countdown timer - calculate next attack time using createdAt as stable reference
  useEffect(() => {
    if (!state?.stronghold || !state?.config) return;
    
    const attackIntervalMinutes = state.config.attackIntervalMinutes;
    const createdAt = state.stronghold.createdAt;
    
    const updateCountdown = () => {
      const now = Math.floor(Date.now() / 1000);
      
      // Calculate total minutes since stronghold creation
      const minutesSinceCreation = Math.floor((now - createdAt) / 60);
      
      // Calculate which attack interval we're in (0-indexed)
      const currentAttackInterval = Math.floor(minutesSinceCreation / attackIntervalMinutes);
      
      // Calculate when the next attack interval begins (as absolute timestamp)
      const nextAttackInterval = currentAttackInterval + 1;
      const nextAttackTimestamp = createdAt + (nextAttackInterval * attackIntervalMinutes * 60);
      
      // Calculate seconds until next attack
      const secondsUntilAttack = Math.max(0, nextAttackTimestamp - now);
      
      setAttackCountdown(secondsUntilAttack);
    };
    
    // Update immediately
    updateCountdown();
    
    // Then update every second
    const interval = setInterval(updateCountdown, 1000);
    
    return () => clearInterval(interval);
  }, [state?.stronghold?.createdAt, state?.config?.attackIntervalMinutes]);

  // Detect phase changes and show attack results
  useEffect(() => {
    if (!state) return;
    
    const currentPhase = state.gamePhase;
    
    // When entering Attack phase, show attack image
    if (currentPhase === "Attack" && previousGamePhase === "Build") {
      setShowAttackImage(true);
    }
    
    // When leaving Attack phase (Attack -> Build), show notification then overlay
    if (currentPhase === "Build" && previousGamePhase === "Attack") {
      // Find the most recent attack event
      const attackEvent = events?.find(e => 
        e.eventType === 'attack_victory' || e.eventType === 'attack_defeat'
      );
      
      if (attackEvent) {
        setAttackResultMessage(attackEvent.message);
        // Keep attack image visible until user dismisses
        setShowAttackImage(true);
        
        // Show toast notification first
        toast({
          title: attackEvent.eventType === 'attack_victory' ? '⚔️ Victory!' : '💥 Defeated!',
          description: attackEvent.message,
          variant: attackEvent.eventType === 'attack_victory' ? 'default' : 'destructive',
        });
        
        // Then show overlay after a 2-second delay
        setTimeout(() => {
          setShowAttackResult(true);
        }, 2000);
      }
    }
    
    setPreviousGamePhase(currentPhase);
  }, [state?.gamePhase, events, previousGamePhase, toast]);

  // Detect new attack events (for manual attack triggers)
  useEffect(() => {
    if (!events || events.length === 0) return;
    
    // Find the most recent attack event
    const latestAttackEvent = events.find(e => 
      e.eventType === 'attack_victory' || e.eventType === 'attack_defeat'
    );
    
    if (latestAttackEvent && latestAttackEvent.id !== lastAttackEventId) {
      // New attack event detected
      setLastAttackEventId(latestAttackEvent.id);
      
      // Only show notification and overlay if we already have a previous attack event ID (not on initial load)
      if (lastAttackEventId !== null) {
        setAttackResultMessage(latestAttackEvent.message);
        setShowAttackImage(true);
        
        // Show toast notification first
        toast({
          title: latestAttackEvent.eventType === 'attack_victory' ? '⚔️ Victory!' : '💥 Defeated!',
          description: latestAttackEvent.message,
          variant: latestAttackEvent.eventType === 'attack_victory' ? 'default' : 'destructive',
        });
        
        // Then show overlay after a 2-second delay
        setTimeout(() => {
          setShowAttackResult(true);
        }, 2000);
      }
    }
  }, [events, lastAttackEventId, toast]);

  const handleDismissAttackResult = () => {
    setShowAttackResult(false);
    setShowAttackImage(false);
  };

  const distributePowerMutation = useMutation({
    mutationFn: async (values: { magic: number; military: number; monetary: number }) => {
      return await apiRequest("POST", "/api/stronghold/distribute-power", {
        powerMagic: values.magic,
        powerMilitary: values.military,
        powerMonetary: values.monetary,
      });
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/stronghold/state"] });
      toast({
        title: "Power Distributed",
        description: "Your power distribution has been updated.",
      });
      setPowerDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to distribute power",
        variant: "destructive",
      });
    },
  });

  const purchaseItemMutation = useMutation({
    mutationFn: async ({ itemName, resourceType }: { itemName: string; resourceType: string }) => {
      return await apiRequest("POST", "/api/stronghold/purchase-item", { itemName, resourceType });
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/stronghold/state"] });
      toast({
        title: "Item Purchased",
        description: "Your new item has been added to your stronghold.",
      });
      setBuyModalOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to purchase item",
        variant: "destructive",
      });
    },
  });

  const upgradeItemMutation = useMutation({
    mutationFn: async (itemName: string) => {
      return await apiRequest("POST", "/api/stronghold/upgrade-item", { itemName });
    },
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: ["/api/stronghold/state"] });
      toast({
        title: "Item Upgraded",
        description: "Your item has been upgraded successfully.",
      });
      setUpgradeDialogOpen(false);
      setSelectedItem(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to upgrade item",
        variant: "destructive",
      });
    },
  });

  const resetStrongholdMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/stronghold/reset", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stronghold/state"] });
      toast({
        title: "Stronghold Reset",
        description: "Your stronghold has been reset to its default state.",
      });
      setResetDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to reset stronghold",
        variant: "destructive",
      });
    },
  });

  const triggerAttackMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/stronghold/trigger-attack", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stronghold/state"] });
      toast({
        title: "Attack Triggered!",
        description: "An attack phase has been initiated. Your stronghold has been tested in battle.",
      });
      setAttackDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to trigger attack",
        variant: "destructive",
      });
    },
  });

  const handleBuyClick = (category: keyof typeof ITEM_CATEGORIES) => {
    setSelectedCategory(category);
    setBuyModalOpen(true);
  };

  const handleItemClick = (itemName: string) => {
    setSelectedItem(itemName);
    setUpgradeDialogOpen(true);
  };

  const handlePurchase = (itemName: string) => {
    if (!selectedCategory) return;
    
    // Map category to resource type
    const resourceType = selectedCategory; // monetary, military, or magic
    purchaseItemMutation.mutate({ itemName, resourceType });
  };

  const handleUpgrade = () => {
    if (selectedItem) {
      upgradeItemMutation.mutate(selectedItem);
    }
  };

  const handlePowerDistribute = () => {
    const total = powerValues.magic + powerValues.military + powerValues.monetary;
    if (!state?.stronghold) return;

    if (total !== state.stronghold.powerTotal) {
      toast({
        title: "Invalid Distribution",
        description: `Total must equal ${state.stronghold.powerTotal}, got ${total}`,
        variant: "destructive",
      });
      return;
    }

    distributePowerMutation.mutate(powerValues);
  };

  const getResourceForCategory = (category: keyof typeof ITEM_CATEGORIES): string => {
    if (!state?.stronghold) return "0";
    const key = `resources${category.charAt(0).toUpperCase() + category.slice(1)}` as keyof Stronghold;
    return state.stronghold[key] as string;
  };

  const getItemsForCategory = (category: keyof typeof ITEM_CATEGORIES) => {
    const categoryData = ITEM_CATEGORIES[category];
    return categoryData.items.map((itemName) => {
      const items = state?.stronghold.items as Record<string, { count: number; level: number }> || {};
      const item = items[itemName];
      return {
        name: itemName,
        count: item?.count || 0,
        level: item?.level || 0,
      };
    });
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  // Calculate XP progress toward next level
  const getXpProgress = () => {
    if (!state) return { current: 0, needed: 0, percentage: 0 };
    
    const { stronghold, config } = state;
    const currentLevel = stronghold.level;
    const currentXp = stronghold.xp;
    const xpThresholds = config.xpLevelThresholds as Record<string, number>;
    
    // Get XP needed for next level
    const nextLevel = currentLevel + 1;
    const xpNeededForNextLevel = xpThresholds[nextLevel.toString()];
    
    // If no threshold found, player is at max level
    if (!xpNeededForNextLevel) {
      return { current: currentXp, needed: currentXp, percentage: 100 };
    }
    
    // Get XP required for current level (starting point)
    const xpForCurrentLevel = xpThresholds[currentLevel.toString()] || 0;
    
    // Calculate progress within current level
    const xpInCurrentLevel = currentXp - xpForCurrentLevel;
    const xpRequiredForLevel = xpNeededForNextLevel - xpForCurrentLevel;
    const percentage = Math.min(100, Math.max(0, (xpInCurrentLevel / xpRequiredForLevel) * 100));
    
    return {
      current: currentXp,
      needed: xpNeededForNextLevel,
      percentage,
    };
  };

  // Only show full-page spinner on initial load (when there's no data yet)
  if (isLoading && !state) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !state) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-destructive">Error</h1>
          <p className="text-muted-foreground mt-2">Failed to load stronghold data</p>
        </div>
      </div>
    );
  }

  const { stronghold, config, gamePhase } = state;

  return (
    <div className="container mx-auto py-6 max-w-6xl space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 flex-1">
              <Castle className="h-8 w-8 text-primary" />
              <div className="flex-1">
                <CardTitle className="text-2xl font-medieval" data-testid="text-stronghold-title">
                  {currentUser?.username}'s Stronghold
                </CardTitle>
                <div className="flex gap-4 mt-1">
                  <Badge variant="outline" data-testid="text-stronghold-level">
                    Level {stronghold.level}
                  </Badge>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge variant="outline" data-testid="text-stronghold-power" className="cursor-help">
                          Power: {stronghold.powerTotal}
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent>
                        <div className="text-sm space-y-1">
                          <p className="font-semibold">Power Distribution</p>
                          <p>Magic: {stronghold.powerMagic}</p>
                          <p>Military: {stronghold.powerMilitary}</p>
                          <p>Monetary: {stronghold.powerMonetary}</p>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <Badge variant="outline" className="flex items-center gap-1" data-testid="text-stronghold-element">
                    <Wand2 className="h-3 w-3" />
                    Element: {stronghold.currencyElement}
                  </Badge>
                  <Badge variant="outline" className="flex items-center gap-1" data-testid="text-countdown">
                    <Clock className="h-3 w-3" />
                    Next Refresh: {countdown}s
                  </Badge>
                </div>
                {/* XP Progress Bar */}
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="mt-3 max-w-md" data-testid="xp-progress-container">
                        <Progress 
                          value={getXpProgress().percentage} 
                          className="h-2"
                          data-testid="progress-xp"
                        />
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p data-testid="text-xp-tooltip">
                        {getXpProgress().current} / {getXpProgress().needed} XP
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => setPowerDialogOpen(true)} data-testid="button-distribute-power">
                <TrendingUp className="mr-2 h-4 w-4" />
                Distribute Power
              </Button>
              {isAdmin && (
                <>
                  <Button
                    onClick={() => setAttackDialogOpen(true)}
                    variant="destructive"
                    data-testid="button-trigger-attack"
                  >
                    <Swords className="mr-2 h-4 w-4" />
                    Attack
                  </Button>
                  <Button
                    onClick={() => setResetDialogOpen(true)}
                    variant="destructive"
                    data-testid="button-reset-stronghold"
                  >
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Reset
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Main Image with Phase Overlay */}
      <Card>
        <CardContent className="p-0">
          <div className="relative">
            <AspectRatio ratio={16 / 9}>
              {config.strongholdDefaultImageUrl ? (
                <img
                  src={showAttackImage && config.attackImageUrl ? config.attackImageUrl : config.strongholdDefaultImageUrl}
                  alt="Stronghold"
                  className="rounded-md object-contain w-full h-full"
                  data-testid="img-stronghold"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-primary/20 to-secondary/20 rounded-md flex items-center justify-center">
                  <Castle className="h-24 w-24 text-primary/40" />
                </div>
              )}
            </AspectRatio>
            <Badge
              className="absolute top-4 left-4 text-lg px-4 py-2"
              variant={gamePhase === "Attack" ? "destructive" : "default"}
              data-testid="text-game-phase"
            >
              {gamePhase} Phase
            </Badge>
            <Badge
              className="absolute bottom-4 right-4 text-lg px-4 py-2"
              variant="destructive"
              data-testid="text-attack-countdown"
            >
              Next Attack: {formatTime(attackCountdown)}
            </Badge>
            
            {/* Attack Result Overlay */}
            {showAttackResult && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-md" data-testid="overlay-attack-result">
                <Card className="w-96 shadow-2xl">
                  <CardHeader>
                    <CardTitle className="text-center text-2xl">
                      {attackResultMessage.includes("successfully") ? "⚔️ Victory!" : "💥 Defeated!"}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-center text-lg" data-testid="text-attack-result">
                      {attackResultMessage}
                    </p>
                    <Button 
                      onClick={handleDismissAttackResult}
                      className="w-full"
                      size="lg"
                      data-testid="button-build"
                    >
                      <Castle className="mr-2 h-5 w-5" />
                      Build
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Item Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Monetary Column (Left) */}
        <Card data-testid="card-monetary">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Coins className="h-5 w-5 text-yellow-500" />
              Monetary
            </CardTitle>
            <CardDescription>
              Resources: {parseFloat(getResourceForCategory("monetary")).toFixed(2)}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {getItemsForCategory("monetary").map((item) => (
              <div
                key={item.name}
                className={`flex items-center justify-between p-3 border rounded-lg transition ${
                  item.count > 0 ? 'hover:bg-accent cursor-pointer' : 'opacity-50 cursor-not-allowed'
                }`}
                onClick={() => item.count > 0 && handleItemClick(item.name)}
                data-testid={`item-${item.name}`}
              >
                <div>
                  <p className="font-medium">{formatItemName(item.name)}</p>
                  <p className="text-sm text-muted-foreground">
                    Count: {item.count} | Level: {item.level}
                  </p>
                </div>
              </div>
            ))}
            <Button
              className="w-full"
              variant="outline"
              onClick={() => handleBuyClick("monetary")}
              data-testid="button-buy-monetary"
            >
              Buy Monetary Items
            </Button>
          </CardContent>
        </Card>

        {/* Military Column (Right) */}
        <Card data-testid="card-military">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-red-500" />
              Military
            </CardTitle>
            <CardDescription>
              Resources: {parseFloat(getResourceForCategory("military")).toFixed(2)}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {getItemsForCategory("military").map((item) => (
              <div
                key={item.name}
                className={`flex items-center justify-between p-3 border rounded-lg transition ${
                  item.count > 0 ? 'hover:bg-accent cursor-pointer' : 'opacity-50 cursor-not-allowed'
                }`}
                onClick={() => item.count > 0 && handleItemClick(item.name)}
                data-testid={`item-${item.name}`}
              >
                <div>
                  <p className="font-medium">{formatItemName(item.name)}</p>
                  <p className="text-sm text-muted-foreground">
                    Count: {item.count} | Level: {item.level}
                  </p>
                </div>
              </div>
            ))}
            <Button
              className="w-full"
              variant="outline"
              onClick={() => handleBuyClick("military")}
              data-testid="button-buy-military"
            >
              Buy Military Items
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Magic Column (Below) */}
      <Card data-testid="card-magic">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-purple-500" />
            Magic
          </CardTitle>
          <CardDescription>
            Resources: {parseFloat(getResourceForCategory("magic")).toFixed(2)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
            {getItemsForCategory("magic").map((item) => (
              <div
                key={item.name}
                className={`flex items-center justify-between p-3 border rounded-lg transition ${
                  item.count > 0 ? 'hover:bg-accent cursor-pointer' : 'opacity-50 cursor-not-allowed'
                }`}
                onClick={() => item.count > 0 && handleItemClick(item.name)}
                data-testid={`item-${item.name}`}
              >
                <div>
                  <p className="font-medium">{formatItemName(item.name)}</p>
                  <p className="text-sm text-muted-foreground">
                    Count: {item.count} | Level: {item.level}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <Button
            className="w-full"
            variant="outline"
            onClick={() => handleBuyClick("magic")}
            data-testid="button-buy-magic"
          >
            Buy Magic Items
          </Button>
        </CardContent>
      </Card>

      {/* Event Feed */}
      <Card>
        <CardHeader>
          <CardTitle>Event Feed</CardTitle>
          <CardDescription>Recent stronghold events</CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[200px]" data-testid="scroll-event-feed">
            <div className="space-y-2">
              {events && events.length > 0 ? (
                events.map((event) => (
                  <div key={event.id} className="pb-2" data-testid={`event-${event.id}`}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm flex-1">{event.message}</p>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(event.timestamp * 1000).toLocaleTimeString()}
                      </span>
                    </div>
                    <Separator className="mt-2" />
                  </div>
                ))
              ) : (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Welcome to your Stronghold!</p>
                  <p className="text-sm text-muted-foreground">
                    Current Phase: {gamePhase} - Level: {stronghold.level} - XP: {stronghold.xp}
                  </p>
                  <Separator className="my-2" />
                  <p className="text-xs text-muted-foreground">Event feed will populate as you play...</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Admin Debug Section */}
      {isAdmin && (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="text-sm">Admin Debug Info</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs font-mono space-y-1">
              <p>Last Updated: {new Date(stronghold.lastUpdated * 1000).toLocaleString()}</p>
              <p>XP: {stronghold.xp}</p>
              <p>Power Distribution: Magic {stronghold.powerMagic} | Military {stronghold.powerMilitary} | Monetary {stronghold.powerMonetary}</p>
              <p>Items: {JSON.stringify(stronghold.items)}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Buy Items Modal */}
      <Dialog open={buyModalOpen} onOpenChange={setBuyModalOpen}>
        <DialogContent data-testid="dialog-buy-items">
          <DialogHeader>
            <DialogTitle>
              Buy {selectedCategory && ITEM_CATEGORIES[selectedCategory].name} Items
            </DialogTitle>
            <DialogDescription>
              Select an item to purchase with your resources
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {selectedCategory &&
              ITEM_CATEGORIES[selectedCategory].items.map((itemName) => {
                const itemCosts = config.itemCosts as Record<string, number> || {};
                const cost = itemCosts[itemName] || 0;
                return (
                  <div
                    key={itemName}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{formatItemName(itemName)}</p>
                      <p className="text-sm text-muted-foreground">Cost: {cost} resources</p>
                    </div>
                    <Button
                      onClick={() => handlePurchase(itemName)}
                      disabled={purchaseItemMutation.isPending}
                      data-testid={`button-purchase-${itemName}`}
                    >
                      {purchaseItemMutation.isPending ? "Buying..." : "Buy"}
                    </Button>
                  </div>
                );
              })}
          </div>
        </DialogContent>
      </Dialog>

      {/* Upgrade Item Dialog */}
      <AlertDialog open={upgradeDialogOpen} onOpenChange={setUpgradeDialogOpen}>
        <AlertDialogContent data-testid="dialog-upgrade-item">
          <AlertDialogHeader>
            <AlertDialogTitle>Upgrade {selectedItem && formatItemName(selectedItem)}?</AlertDialogTitle>
            <AlertDialogDescription>
              {selectedItem && (() => {
                const items = stronghold.items as Record<string, any>;
                const item = items[selectedItem];
                const upgradeCost = (item?.level || 0) * config.upgradeItemCostMultiplier;
                return (
                  <div className="space-y-2 mt-2">
                    <p>This will upgrade your {formatItemName(selectedItem)} to level {item?.level ? item.level + 1 : 1} using Element currency.</p>
                    <div className="flex justify-between items-center p-3 bg-accent/10 rounded-lg">
                      <span className="font-medium">Upgrade Cost:</span>
                      <span className="text-lg font-bold">{upgradeCost} Element</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-accent/10 rounded-lg">
                      <span className="font-medium">Current Element:</span>
                      <span className="text-lg font-bold">{stronghold.currencyElement} Element</span>
                    </div>
                    {stronghold.currencyElement < upgradeCost && (
                      <p className="text-sm text-destructive">Insufficient Element currency!</p>
                    )}
                  </div>
                );
              })()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-upgrade">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleUpgrade}
              disabled={upgradeItemMutation.isPending}
              data-testid="button-confirm-upgrade"
            >
              {upgradeItemMutation.isPending ? "Upgrading..." : "Upgrade"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Power Distribution Dialog */}
      <Dialog open={powerDialogOpen} onOpenChange={setPowerDialogOpen}>
        <DialogContent data-testid="dialog-distribute-power">
          <DialogHeader>
            <DialogTitle>Distribute Power</DialogTitle>
            <DialogDescription>
              Allocate your {stronghold.powerTotal} power points across the three categories
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">
                Magic Power ({powerValues.magic})
              </label>
              <Input
                type="number"
                min={0}
                value={powerValues.magic}
                onChange={(e) =>
                  setPowerValues({ ...powerValues, magic: parseInt(e.target.value) || 0 })
                }
                data-testid="input-power-magic"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">
                Military Power ({powerValues.military})
              </label>
              <Input
                type="number"
                min={0}
                value={powerValues.military}
                onChange={(e) =>
                  setPowerValues({ ...powerValues, military: parseInt(e.target.value) || 0 })
                }
                data-testid="input-power-military"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">
                Monetary Power ({powerValues.monetary})
              </label>
              <Input
                type="number"
                min={0}
                value={powerValues.monetary}
                onChange={(e) =>
                  setPowerValues({ ...powerValues, monetary: parseInt(e.target.value) || 0 })
                }
                data-testid="input-power-monetary"
              />
            </div>
            <div className="flex items-center justify-between pt-2">
              <p className="text-sm text-muted-foreground">
                Total: {powerValues.magic + powerValues.military + powerValues.monetary} / {stronghold.powerTotal}
              </p>
              <Button
                onClick={handlePowerDistribute}
                disabled={distributePowerMutation.isPending}
                data-testid="button-save-power"
              >
                {distributePowerMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Trigger Attack Dialog (Admin only) */}
      {isAdmin && (
        <AlertDialog open={attackDialogOpen} onOpenChange={setAttackDialogOpen}>
          <AlertDialogContent data-testid="dialog-trigger-attack">
            <AlertDialogHeader>
              <AlertDialogTitle>Trigger Attack Phase?</AlertDialogTitle>
              <AlertDialogDescription>
                This will immediately trigger an attack phase, bypassing the normal timer. Your stronghold will be tested in combat, and XP will be awarded based on the outcome. After the attack, a new timer will begin and the game will progress normally.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="button-cancel-attack">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => triggerAttackMutation.mutate()}
                disabled={triggerAttackMutation.isPending}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                data-testid="button-confirm-attack"
              >
                {triggerAttackMutation.isPending ? "Triggering..." : "Trigger Attack"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* Reset Stronghold Dialog (Admin only) */}
      {isAdmin && (
        <AlertDialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
          <AlertDialogContent data-testid="dialog-reset-stronghold">
            <AlertDialogHeader>
              <AlertDialogTitle>Reset Stronghold?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently reset your stronghold to its default state. All progress, items, resources, and Element currency will be lost. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="button-cancel-reset">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => resetStrongholdMutation.mutate()}
                disabled={resetStrongholdMutation.isPending}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                data-testid="button-confirm-reset"
              >
                {resetStrongholdMutation.isPending ? "Resetting..." : "Reset Stronghold"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
