import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import type { Character, TowerRun, TowerLevel, TowerSettings, Npc, Image as RpgImage, ShareConfig } from "@shared/schema";
import { getGearRarity } from "@shared/gearUtils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { 
  Swords, 
  Compass, 
  ArrowUp, 
  DoorOpen, 
  Heart, 
  Shield, 
  Sword, 
  Trophy,
  Skull,
  Loader2,
  Building2,
  Gem,
  Scroll,
  ChevronUp,
  ChevronDown,
  LogIn,
  Zap,
  Package,
  Share2
} from "lucide-react";

// Rarity border colors based on affix count
const RARITY_BORDER_COLORS: Record<number, string> = {
  0: 'border-gray-400',
  1: 'border-gray-400',     // Common
  2: 'border-green-500',    // Uncommon
  3: 'border-blue-500',     // Rare
  4: 'border-purple-500',   // Epic
  5: 'border-yellow-500',   // Legendary
  6: 'border-red-500',      // Radiant
};

// Treasure rarity border colors
const TREASURE_RARITY_COLORS: Record<string, string> = {
  common: 'border-gray-400',
  uncommon: 'border-green-500',
  rare: 'border-blue-500',
  epic: 'border-purple-500',
  legendary: 'border-yellow-500',
};

// Helper to get weapon AF bonus based on gear rarity (affix count)
function getWeaponAfBonus(affixCount: number, settings: TowerSettings | undefined): number {
  if (!settings) return 0;
  if (affixCount >= 6) return settings.weaponAfRadiant ?? 100;
  if (affixCount === 5) return settings.weaponAfLegendary ?? 50;
  if (affixCount === 4) return settings.weaponAfEpic ?? 25;
  if (affixCount === 3) return settings.weaponAfRare ?? 15;
  if (affixCount === 2) return settings.weaponAfUncommon ?? 7;
  return settings.weaponAfCommon ?? 3;
}

// Helper to get armor DF bonus based on gear rarity (affix count)
function getArmorDfBonus(affixCount: number, settings: TowerSettings | undefined): number {
  if (!settings) return 0;
  if (affixCount >= 6) return settings.armorDfRadiant ?? 100;
  if (affixCount === 5) return settings.armorDfLegendary ?? 50;
  if (affixCount === 4) return settings.armorDfEpic ?? 25;
  if (affixCount === 3) return settings.armorDfRare ?? 15;
  if (affixCount === 2) return settings.armorDfUncommon ?? 7;
  return settings.armorDfCommon ?? 3;
}

interface EquippedGearInfo {
  thumbnail: string | null;
  name: string;
  rarity: number;
}

interface TowerProps {
  character: Character;
}

interface ExploreResult {
  type: 'stat_boost' | 'treasure' | 'trap';
  stat?: string;
  amount?: number;
  treasureName?: string;
  treasureThumbnail?: string;
  treasureRarity?: string;
  damage?: number;
  died?: boolean;
}

interface DroppedGear {
  towerItemIndex: number;
  name: string;
  section: string;
  thumbnail: string | null;
  gearPayload?: any;
}

interface RewardResult {
  rewardName: string;
  rewardType: string;
  description: string;
  itemsGranted?: {
    type: 'currency' | 'gear' | 'treasure' | 'material' | 'xp' | 'fishing';
    details: any;
  }[];
}

interface EndRunData {
  reason: 'exit' | 'death' | 'victory';
  level: number;
  moves: number;
  treasuresCollected: Array<{ name: string; thumbnail?: string; rarity?: string }>;
}

function getShareToXUrl(endRunData: EndRunData | null, shareConfig: ShareConfig | null | undefined): string {
  if (!endRunData) return '';
  
  const outcomeText = endRunData.reason === 'victory' 
    ? 'won' 
    : endRunData.reason === 'death' 
      ? 'lost' 
      : 'exited';
  
  const defaultTemplate = "I just ran the Tower and {outcome} on Level {level} after {moves} moves.";
  const template = shareConfig?.textTemplate || defaultTemplate;
  
  const text = template
    .replace('{outcome}', outcomeText)
    .replace('{level}', String(endRunData.level))
    .replace('{moves}', String(endRunData.moves));
  
  let url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
  
  if (shareConfig?.linkUrl) {
    url += `&url=${encodeURIComponent(shareConfig.linkUrl)}`;
  }
  
  return url;
}

export function Tower({ character }: TowerProps) {
  const { toast } = useToast();
  const { isAuthenticated, isAdmin, isLoading: authLoading } = useAuth();
  const [showMathLog, setShowMathLog] = useState(false);
  const [lastExploreResult, setLastExploreResult] = useState<ExploreResult | null>(null);
  const [lastAction, setLastAction] = useState<'start' | 'explore' | 'battle' | 'ascend'>('start');
  const [droppedGear, setDroppedGear] = useState<DroppedGear | null>(null);
  const [rewardResult, setRewardResult] = useState<RewardResult | null>(null);
  const [equippedWeaponInfo, setEquippedWeaponInfo] = useState<EquippedGearInfo | null>(null);
  const [equippedArmorInfo, setEquippedArmorInfo] = useState<EquippedGearInfo | null>(null);
  const [deathLog, setDeathLog] = useState<Array<{ timestamp: number; action: string; details: string }> | null>(null);
  const [deathRunInfo, setDeathRunInfo] = useState<{ level: number; moves: number } | null>(null);
  const [hasBattledOnLevel, setHasBattledOnLevel] = useState(false);
  const [showEndRunOverlay, setShowEndRunOverlay] = useState(false);
  const [endRunData, setEndRunData] = useState<EndRunData | null>(null);

  const { data: settings } = useQuery<TowerSettings>({
    queryKey: ["/api/tower/settings"],
  });

  const { data: activeRun, isLoading: loadingRun } = useQuery<TowerRun | null>({
    queryKey: ["/api/tower/runs/active"],
    enabled: isAuthenticated,
  });

  const { data: currentLevel } = useQuery<TowerLevel>({
    queryKey: [`/api/tower/levels/${activeRun?.currentLevel}`],
    enabled: isAuthenticated && !!activeRun?.currentLevel,
  });

  const { data: npc } = useQuery<Npc>({
    queryKey: [`/api/npcs/${currentLevel?.npcId}`],
    enabled: isAuthenticated && !!currentLevel?.npcId,
  });

  const { data: towerImage } = useQuery<RpgImage | null>({
    queryKey: [`/api/images/${settings?.towerImageId}`],
    enabled: !!settings?.towerImageId,
  });

  const { data: trapImage } = useQuery<RpgImage | null>({
    queryKey: [`/api/images/${settings?.trapImageId}`],
    enabled: !!settings?.trapImageId,
  });

  const { data: boostImage } = useQuery<RpgImage | null>({
    queryKey: [`/api/images/${settings?.boostImageId}`],
    enabled: !!settings?.boostImageId,
  });

  const { data: shareConfig } = useQuery<ShareConfig | null>({
    queryKey: ['/api/share-configs', 'tower'],
    queryFn: async () => {
      const response = await fetch('/api/share-configs/tower');
      if (response.status === 404) return null;
      if (!response.ok) throw new Error('Failed to fetch');
      return response.json();
    },
  });

  // Fetch the character associated with the active run (may differ from the currently selected character)
  const { data: runCharacter } = useQuery<Character>({
    queryKey: [`/api/characters/${activeRun?.characterId}`],
    enabled: isAuthenticated && !!activeRun?.characterId,
  });

  // Use the run's character when there's an active run, otherwise fall back to the prop
  const displayCharacter = (activeRun && runCharacter) ? runCharacter : character;

  // Track if we've handled the initial load for an existing run
  const [hasInitialized, setHasInitialized] = useState(false);

  // On mount/reload, if there's already an active run, show enemy state instead of "start" state
  // Also hydrate equipped gear thumbnails from the API response
  // Only run once on initial load, not when activeRun updates from mutations
  useEffect(() => {
    if (!hasInitialized && activeRun && activeRun.status === 'active') {
      // Check mathLog to determine last action, or default to 'battle' for existing runs
      const mathLog = (activeRun.mathLog as Array<{ action: string }>) || [];
      if (mathLog.length > 0) {
        const lastLogAction = mathLog[mathLog.length - 1].action.toLowerCase();
        if (lastLogAction === 'ascend') {
          setLastAction('ascend');
        } else if (lastLogAction === 'explore') {
          setLastAction('explore');
        } else {
          setLastAction('battle');
        }
      } else {
        // No math log yet but run is active - default to battle state to show enemy
        setLastAction('battle');
      }
      
      // Hydrate equipped gear info from API response
      const runWithGearInfo = activeRun as TowerRun & { 
        equippedWeaponThumbnail?: string | null; 
        equippedArmorThumbnail?: string | null;
        equippedWeaponName?: string | null;
        equippedArmorName?: string | null;
        equippedWeaponPayload?: any;
        equippedArmorPayload?: any;
      };
      if (runWithGearInfo.equippedWeaponThumbnail) {
        setEquippedWeaponInfo({
          thumbnail: runWithGearInfo.equippedWeaponThumbnail,
          name: runWithGearInfo.equippedWeaponName || 'Weapon',
          rarity: runWithGearInfo.equippedWeaponPayload ? getGearRarity(runWithGearInfo.equippedWeaponPayload) : 3,
        });
      }
      if (runWithGearInfo.equippedArmorThumbnail) {
        setEquippedArmorInfo({
          thumbnail: runWithGearInfo.equippedArmorThumbnail,
          name: runWithGearInfo.equippedArmorName || 'Armor',
          rarity: runWithGearInfo.equippedArmorPayload ? getGearRarity(runWithGearInfo.equippedArmorPayload) : 3,
        });
      }
      
      setHasInitialized(true);
    }
  }, [activeRun, hasInitialized]);

  const startRunMutation = useMutation({
    mutationFn: async (selectedCharacter: { id: number; currentHp: number; maxHp: number }) => {
      const response = await apiRequest("POST", "/api/tower/runs", {
        characterId: selectedCharacter.id,
        currentHp: selectedCharacter.currentHp,
        maxHp: selectedCharacter.maxHp,
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tower/runs/active"] });
      setLastAction('start');
      setLastExploreResult(null);
      setDroppedGear(null);
      setEquippedWeaponInfo(null);
      setEquippedArmorInfo(null);
      setDeathLog(null);
      setDeathRunInfo(null);
      setHasBattledOnLevel(false);
      toast({ title: "Tower Run Started!", description: "Begin your ascent!" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to start", 
        description: error.message || "Could not start tower run",
        variant: "destructive" 
      });
    },
  });

  const exploreMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/tower/runs/${activeRun!.id}/explore`);
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/tower/runs/active"] });
      setLastAction('explore');
      const result = data.result;
      // Map backend fields to frontend ExploreResult
      const mappedResult: ExploreResult = {
        ...result,
        treasureThumbnail: result.thumbnailData,
        treasureRarity: result.treasureRarity,
      };
      setLastExploreResult(mappedResult);
      if (result.type === 'stat_boost') {
        toast({ 
          title: "Stat Boost!", 
          description: `Found +${result.amount} ${result.stat.toUpperCase()}` 
        });
      } else if (result.type === 'treasure') {
        toast({ 
          title: "Treasure Found!", 
          description: `You discovered ${result.treasureName}!` 
        });
      } else if (result.type === 'trap') {
        if (result.died) {
          // Show end-of-run overlay for trap death
          setEndRunData({
            reason: 'death',
            level: data.run?.currentLevel ?? 1,
            moves: data.run?.moves ?? 0,
            treasuresCollected: [],
          });
          setShowEndRunOverlay(true);
          
          toast({ 
            title: "Trap Sprung!", 
            description: `You took ${result.damage} damage and perished!`,
            variant: "destructive" 
          });
          if (isAdmin && data.run?.mathLog) {
            setDeathLog(data.run.mathLog as Array<{ timestamp: number; action: string; details: string }>);
            setDeathRunInfo({ level: data.run.currentLevel, moves: data.run.moves });
          }
        } else {
          toast({ 
            title: "Trap Sprung!", 
            description: `You took ${result.damage} damage!`,
            variant: "destructive" 
          });
        }
      }
    },
    onError: (error: any) => {
      toast({ 
        title: "Exploration failed", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const battleMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/tower/runs/${activeRun!.id}/battle`);
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/tower/runs/active"] });
      setLastAction('battle');
      setLastExploreResult(null);
      if (data.result.victory) {
        setHasBattledOnLevel(true);
        toast({ 
          title: "Victory!", 
          description: `Healed ${data.result.healAmount} HP` 
        });
        if (data.result.rewardResult) {
          setRewardResult(data.result.rewardResult);
          // If the reward includes tower gear, set droppedGear for equipping
          if (data.result.rewardResult.rewardType === 'gear' && data.result.rewardResult.itemsGranted) {
            const gearItem = data.result.rewardResult.itemsGranted.find((item: any) => item.type === 'tower_gear');
            if (gearItem) {
              setDroppedGear({
                towerItemIndex: gearItem.towerItemIndex,
                name: gearItem.name,
                section: gearItem.gearPayload?.section || 'weapon',
                thumbnail: gearItem.thumbnail,
                gearPayload: gearItem.gearPayload,
              });
            }
          }
        }
      } else {
        // Show end-of-run overlay for death
        setEndRunData({
          reason: 'death',
          level: data.run.currentLevel,
          moves: data.run.moves,
          treasuresCollected: [],
        });
        setShowEndRunOverlay(true);
        
        toast({ 
          title: "Defeated!", 
          description: `Your run ended after ${data.run.moves} moves.`,
          variant: "destructive" 
        });
        if (isAdmin && data.run.mathLog) {
          setDeathLog(data.run.mathLog as Array<{ timestamp: number; action: string; details: string }>);
          setDeathRunInfo({ level: data.run.currentLevel, moves: data.run.moves });
        }
      }
    },
    onError: (error: any) => {
      toast({ 
        title: "Battle failed", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const equipGearMutation = useMutation({
    mutationFn: async ({ itemIndex, slot }: { itemIndex: number; slot: 'weapon' | 'armor' }) => {
      const response = await apiRequest("POST", `/api/tower/runs/${activeRun!.id}/equip-gear`, {
        itemIndex,
        slot,
      });
      return await response.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/tower/runs/active"] });
      if (droppedGear) {
        const gearInfo: EquippedGearInfo = {
          thumbnail: droppedGear.thumbnail,
          name: droppedGear.name,
          rarity: droppedGear.gearPayload ? getGearRarity(droppedGear.gearPayload) : 3,
        };
        if (variables.slot === 'weapon') {
          setEquippedWeaponInfo(gearInfo);
        } else {
          setEquippedArmorInfo(gearInfo);
        }
      }
      setDroppedGear(null);
      setRewardResult(null);
      toast({ 
        title: "Gear Equipped!", 
        description: `${droppedGear?.name || 'Gear'} equipped as ${variables.slot}` 
      });
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to equip gear", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const ascendMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/tower/runs/${activeRun!.id}/ascend`);
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/tower/runs/active"] });
      setLastAction('ascend');
      setLastExploreResult(null);
      setHasBattledOnLevel(false);
      if (data.victory) {
        // Show end-of-run overlay for victory
        setEndRunData({
          reason: 'victory',
          level: data.run.currentLevel,
          moves: data.run.moves,
          treasuresCollected: [],
        });
        setShowEndRunOverlay(true);
        
        toast({ title: "Victory!", description: `You conquered The Tower in ${data.run.moves} moves!` });
      } else {
        toast({ title: "Ascended!", description: `Now on level ${data.run.currentLevel}` });
      }
    },
    onError: (error: any) => {
      toast({ 
        title: "Ascension failed", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const exitMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/tower/runs/${activeRun!.id}/end`, {
        status: 'exit'
      });
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/tower/runs/active"] });
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      
      // Build treasures list for overlay
      const treasuresCollected = (data.treasuresAwarded || []).map((t: { name: string; thumbnail?: string; rarity?: string }) => ({
        name: t.name,
        thumbnail: t.thumbnail,
        rarity: t.rarity,
      }));
      
      // Show end-of-run overlay
      setEndRunData({
        reason: 'exit',
        level: activeRun?.currentLevel ?? 1,
        moves: activeRun?.moves ?? 0,
        treasuresCollected,
      });
      setShowEndRunOverlay(true);
      
      // Also show toast
      let description = `You exited after ${activeRun?.moves ?? 0} moves.`;
      if (treasuresCollected.length > 0) {
        const treasureNames = treasuresCollected.map((t: { name: string }) => t.name).join(", ");
        description += ` Treasures collected: ${treasureNames}`;
      }
      toast({ title: "Exited Tower", description });
    },
    onError: (error: any) => {
      toast({ 
        title: "Exit failed", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const isLoading = exploreMutation.isPending || battleMutation.isPending || 
                    ascendMutation.isPending || exitMutation.isPending || equipGearMutation.isPending;

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Card className="relative overflow-hidden">
        <CardContent className="flex flex-col items-center justify-center py-16 relative z-10">
          <Building2 className="h-24 w-24 text-muted-foreground mb-4" />
          <h2 className="text-4xl font-bold font-medieval text-primary mb-2">The Tower</h2>
          <p className="text-muted-foreground mb-6 text-center max-w-md">
            Sign in to begin your ascent through 100 levels of danger and adventure.
          </p>
          <Link href="/auth">
            <Button size="lg" data-testid="button-login-tower">
              <LogIn className="h-5 w-5 mr-2" />
              Sign In to Play
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (loadingRun) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!activeRun || activeRun.status !== 'active') {
    if (isAdmin && deathLog && deathLog.length > 0) {
      return (
        <>
          <div className="space-y-4 max-w-lg mx-auto">
            <Card className="border-destructive">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <Skull className="h-6 w-6 text-destructive" />
                  <CardTitle className="text-destructive">Death Analysis</CardTitle>
                </div>
                <CardDescription>
                  Run ended on Level {deathRunInfo?.level} after {deathRunInfo?.moves} moves
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-64">
                  <div className="space-y-2">
                    {[...deathLog].reverse().map((entry, idx) => (
                      <div key={idx} className="text-sm p-3 bg-muted/50 rounded border">
                        <Badge variant="outline" className="mr-2">
                          {entry.action}
                        </Badge>
                        <span className="text-muted-foreground">{entry.details}</span>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
            <Button 
              onClick={() => {
                setDeathLog(null);
                setDeathRunInfo(null);
              }}
              className="w-full"
              data-testid="button-dismiss-death-log"
            >
              Dismiss & Return to Start
            </Button>
          </div>
          
          {/* End-of-Run Overlay - rendered here to show when returning to start screen */}
          <Dialog open={showEndRunOverlay} onOpenChange={setShowEndRunOverlay}>
            <DialogContent className="sm:max-w-md" data-testid="dialog-end-run">
              <DialogHeader>
                <DialogTitle className="text-center text-2xl flex items-center justify-center gap-2">
                  {endRunData?.reason === 'victory' && (
                    <Trophy className="h-8 w-8 text-yellow-500" />
                  )}
                  {endRunData?.reason === 'death' && (
                    <Skull className="h-8 w-8 text-red-500" />
                  )}
                  {endRunData?.reason === 'exit' && (
                    <DoorOpen className="h-8 w-8 text-blue-500" />
                  )}
                  Tower Run Ended
                </DialogTitle>
              </DialogHeader>
              
              {/* Tower Image at half size */}
              <div className="flex justify-center py-2">
                {towerImage?.imageData ? (
                  <img 
                    src={towerImage.imageData} 
                    alt="The Tower"
                    className="w-32 h-64 object-cover rounded-lg border-2 border-border"
                    data-testid="img-end-run-tower"
                  />
                ) : (
                  <div className="w-32 h-64 rounded-lg bg-muted flex items-center justify-center border-2 border-dashed border-muted-foreground">
                    <Building2 className="h-12 w-12 text-muted-foreground" />
                  </div>
                )}
              </div>

              {/* Run Stats */}
              <div className="grid grid-cols-2 gap-4 py-2">
                <div className="bg-muted/50 p-3 rounded text-center">
                  <div className="text-sm text-muted-foreground">Level Reached</div>
                  <div className="text-2xl font-bold font-medieval" data-testid="text-end-run-level">
                    {endRunData?.level ?? 0}
                  </div>
                </div>
                <div className="bg-muted/50 p-3 rounded text-center">
                  <div className="text-sm text-muted-foreground">Total Moves</div>
                  <div className="text-2xl font-bold font-medieval" data-testid="text-end-run-moves">
                    {endRunData?.moves ?? 0}
                  </div>
                </div>
              </div>

              {/* Treasures Collected */}
              {endRunData?.treasuresCollected && endRunData.treasuresCollected.length > 0 && (
                <div className="py-2">
                  <div className="text-sm text-muted-foreground mb-2 text-center">Treasures Collected</div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {endRunData.treasuresCollected.map((treasure, idx) => (
                      <div 
                        key={idx} 
                        className={`flex items-center gap-2 bg-muted/50 px-3 py-2 rounded border-2 ${TREASURE_RARITY_COLORS[treasure.rarity || 'common'] || 'border-gray-400'}`}
                        data-testid={`treasure-collected-${idx}`}
                      >
                        {treasure.thumbnail ? (
                          <img src={treasure.thumbnail} alt={treasure.name} className="w-6 h-6 rounded object-cover" />
                        ) : (
                          <Gem className="w-5 h-5 text-primary" />
                        )}
                        <span className="text-sm font-medium">{treasure.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <DialogFooter className="flex flex-col gap-2 pt-2">
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => window.open(getShareToXUrl(endRunData, shareConfig), '_blank')}
                  className="w-full"
                  data-testid="button-share-to-x"
                >
                  <Share2 className="h-4 w-4 mr-2" />
                  Share to X
                </Button>
                <Button
                  size="lg"
                  onClick={() => setShowEndRunOverlay(false)}
                  className="w-full"
                  data-testid="button-dismiss-end-run"
                >
                  Continue
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      );
    }
    return (
      <>
        <TowerStartScreen character={character} onStart={(selectedChar) => startRunMutation.mutate(selectedChar)} isStarting={startRunMutation.isPending} />
        
        {/* End-of-Run Overlay - rendered here to show when returning to start screen */}
        <Dialog open={showEndRunOverlay} onOpenChange={setShowEndRunOverlay}>
          <DialogContent className="sm:max-w-md" data-testid="dialog-end-run">
            <DialogHeader>
              <DialogTitle className="text-center text-2xl flex items-center justify-center gap-2">
                {endRunData?.reason === 'victory' && (
                  <Trophy className="h-8 w-8 text-yellow-500" />
                )}
                {endRunData?.reason === 'death' && (
                  <Skull className="h-8 w-8 text-red-500" />
                )}
                {endRunData?.reason === 'exit' && (
                  <DoorOpen className="h-8 w-8 text-blue-500" />
                )}
                Tower Run Ended
              </DialogTitle>
            </DialogHeader>
            
            {/* Tower Image at half size */}
            <div className="flex justify-center py-2">
              {towerImage?.imageData ? (
                <img 
                  src={towerImage.imageData} 
                  alt="The Tower"
                  className="w-32 h-64 object-cover rounded-lg border-2 border-border"
                  data-testid="img-end-run-tower"
                />
              ) : (
                <div className="w-32 h-64 rounded-lg bg-muted flex items-center justify-center border-2 border-dashed border-muted-foreground">
                  <Building2 className="h-12 w-12 text-muted-foreground" />
                </div>
              )}
            </div>

            {/* Run Stats */}
            <div className="grid grid-cols-2 gap-4 py-2">
              <div className="bg-muted/50 p-3 rounded text-center">
                <div className="text-sm text-muted-foreground">Level Reached</div>
                <div className="text-2xl font-bold font-medieval" data-testid="text-end-run-level">
                  {endRunData?.level ?? 0}
                </div>
              </div>
              <div className="bg-muted/50 p-3 rounded text-center">
                <div className="text-sm text-muted-foreground">Total Moves</div>
                <div className="text-2xl font-bold font-medieval" data-testid="text-end-run-moves">
                  {endRunData?.moves ?? 0}
                </div>
              </div>
            </div>

            {/* Treasures Collected */}
            {endRunData?.treasuresCollected && endRunData.treasuresCollected.length > 0 && (
              <div className="py-2">
                <div className="text-sm text-muted-foreground mb-2 text-center">Treasures Collected</div>
                <div className="flex flex-wrap justify-center gap-2">
                  {endRunData.treasuresCollected.map((treasure, idx) => (
                    <div 
                      key={idx} 
                      className={`flex items-center gap-2 bg-muted/50 px-3 py-2 rounded border-2 ${TREASURE_RARITY_COLORS[treasure.rarity || 'common'] || 'border-gray-400'}`}
                      data-testid={`treasure-collected-${idx}`}
                    >
                      {treasure.thumbnail ? (
                        <img src={treasure.thumbnail} alt={treasure.name} className="w-6 h-6 rounded object-cover" />
                      ) : (
                        <Gem className="w-5 h-5 text-primary" />
                      )}
                      <span className="text-sm font-medium">{treasure.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <DialogFooter className="flex flex-col gap-2 pt-2">
              <Button
                variant="outline"
                size="lg"
                onClick={() => window.open(getShareToXUrl(endRunData, shareConfig), '_blank')}
                className="w-full"
                data-testid="button-share-to-x"
              >
                <Share2 className="h-4 w-4 mr-2" />
                Share to X
              </Button>
              <Button
                size="lg"
                onClick={() => setShowEndRunOverlay(false)}
                className="w-full"
                data-testid="button-dismiss-end-run"
              >
                Continue
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  const hpPercent = (activeRun.currentHp / activeRun.maxHp) * 100;
  const mathLog = (activeRun.mathLog as Array<{ timestamp: number; action: string; details: string }>) || [];
  const lastBattleResult = mathLog.length > 0 ? mathLog[mathLog.length - 1] : null;

  return (
    <div className="space-y-3 max-w-lg mx-auto">
      {/* Main Layout: Tower with 1:2 aspect in center, stats distributed on sides */}
      <div className="grid grid-cols-[1fr_2fr_1fr] gap-2">
        {/* Left Stats Column */}
        <div className="flex flex-col gap-2">
          {/* Portrait */}
          <Card className="p-2 flex items-center justify-center flex-1" data-testid="card-portrait">
            <div className="flex flex-col items-center gap-1">
              <img 
                src={displayCharacter.portrait || '/placeholder-portrait.png'} 
                alt={displayCharacter.name}
                className="w-14 h-14 rounded-lg object-cover border-2 border-primary"
              />
              <span className="text-xs font-medium truncate max-w-full">{displayCharacter.name}</span>
            </div>
          </Card>

          {/* HP */}
          <Card className="p-3 flex-1" data-testid="card-hp">
            <div className="flex flex-col items-center justify-center h-full">
              <Heart className="h-4 w-4 text-red-500 mb-1" />
              <div className="text-xs text-muted-foreground">HP</div>
              <div className="font-bold text-sm" data-testid="text-tower-hp">
                {activeRun.currentHp}/{activeRun.maxHp}
              </div>
              <Progress value={hpPercent} className="h-1 w-full mt-1" />
            </div>
          </Card>

          {/* AF */}
          <Card className="p-3 flex-1 relative" data-testid="card-af">
            <div className="flex flex-col items-center justify-center h-full">
              <Sword className="h-4 w-4 text-orange-500 mb-1" />
              <div className="text-xs text-muted-foreground">AF</div>
              <div className="font-bold text-lg" data-testid="text-tower-af">
                {activeRun.af + (equippedWeaponInfo ? getWeaponAfBonus(equippedWeaponInfo.rarity, settings) : 0)}
              </div>
            </div>
            {equippedWeaponInfo && (
              <div className="absolute bottom-1 right-1 text-xs text-green-500 font-medium" data-testid="text-weapon-af-bonus">
                (+{getWeaponAfBonus(equippedWeaponInfo.rarity, settings)})
              </div>
            )}
          </Card>

          {/* WPN */}
          <Card className="p-3 flex-1" data-testid="card-wpn">
            <div className="flex flex-col items-center justify-center h-full">
              {equippedWeaponInfo?.thumbnail ? (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <img 
                        src={equippedWeaponInfo.thumbnail} 
                        alt="Weapon"
                        className={`w-10 h-10 rounded object-cover border-2 ${RARITY_BORDER_COLORS[equippedWeaponInfo.rarity] || 'border-gray-400'}`}
                        data-testid="img-equipped-weapon"
                      />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{equippedWeaponInfo.name}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              ) : (
                <>
                  <Swords className="h-4 w-4 text-slate-500 mb-1" />
                  <div className="text-xs text-muted-foreground">WPN</div>
                  <div className="font-bold text-lg">--</div>
                </>
              )}
            </div>
          </Card>
        </div>

        {/* Center Tower Image (1:2 aspect ratio) */}
        <Card className="relative overflow-hidden" data-testid="card-tower">
          <div className="aspect-[1/2] relative">
            {towerImage?.imageData ? (
              <img 
                src={towerImage.imageData} 
                alt="The Tower"
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-muted">
                <Building2 className="h-16 w-16 text-muted-foreground" />
              </div>
            )}
            {/* Overlay gradient for readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            {/* Level and Moves at bottom */}
            <div className="absolute bottom-0 left-0 right-0 p-3 flex justify-between">
              <div className="text-left">
                <div className="text-xs text-white/70">Level</div>
                <div className="text-2xl font-bold font-medieval text-white" data-testid="text-tower-level">
                  {activeRun.currentLevel}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-white/70">Moves</div>
                <div className="text-2xl font-bold font-medieval text-white" data-testid="text-tower-moves">
                  {activeRun.moves ?? 0}
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Right Stats Column */}
        <div className="flex flex-col gap-2">
          {/* Exit Button */}
          <Card className="p-2 flex items-center justify-center flex-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => exitMutation.mutate()}
              disabled={isLoading}
              data-testid="button-exit-tower"
              className="w-full h-full flex flex-col gap-1"
            >
              <DoorOpen className="h-5 w-5" />
              <span className="text-xs">Exit</span>
            </Button>
          </Card>

          {/* TSR */}
          <Card className="p-3 flex-1" data-testid="card-tsr">
            <div className="flex flex-col items-center justify-center h-full">
              <Gem className="h-4 w-4 text-purple-500 mb-1" />
              <div className="text-xs text-muted-foreground">TSR</div>
              <div className="font-bold text-sm" data-testid="text-tower-treasures">{activeRun.treasuresFound ?? 0}</div>
            </div>
          </Card>

          {/* DF */}
          <Card className="p-3 flex-1 relative" data-testid="card-df">
            <div className="flex flex-col items-center justify-center h-full">
              <Shield className="h-4 w-4 text-blue-500 mb-1" />
              <div className="text-xs text-muted-foreground">DF</div>
              <div className="font-bold text-lg" data-testid="text-tower-df">
                {activeRun.df + (equippedArmorInfo ? getArmorDfBonus(equippedArmorInfo.rarity, settings) : 0)}
              </div>
            </div>
            {equippedArmorInfo && (
              <div className="absolute bottom-1 right-1 text-xs text-green-500 font-medium" data-testid="text-armor-df-bonus">
                (+{getArmorDfBonus(equippedArmorInfo.rarity, settings)})
              </div>
            )}
          </Card>

          {/* ARM */}
          <Card className="p-3 flex-1" data-testid="card-arm">
            <div className="flex flex-col items-center justify-center h-full">
              {equippedArmorInfo?.thumbnail ? (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <img 
                        src={equippedArmorInfo.thumbnail} 
                        alt="Armor"
                        className={`w-10 h-10 rounded object-cover border-2 ${RARITY_BORDER_COLORS[equippedArmorInfo.rarity] || 'border-gray-400'}`}
                        data-testid="img-equipped-armor"
                      />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{equippedArmorInfo.name}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              ) : (
                <>
                  <Shield className="h-4 w-4 text-slate-500 mb-1" />
                  <div className="text-xs text-muted-foreground">ARM</div>
                  <div className="font-bold text-lg">--</div>
                </>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Enemy Row: Thing | Image | Result */}
      <Card className="border-destructive/50" data-testid="card-enemy">
        <CardContent className="p-3">
          <div className="grid grid-cols-3 gap-2 items-center">
            {/* Thing - Context-aware label */}
            <div className="text-center">
              {lastAction === 'start' ? (
                <div>
                  <div className="font-bold text-sm text-primary">The Run</div>
                  <div className="font-bold text-sm text-primary">Begins</div>
                </div>
              ) : lastAction === 'ascend' ? (
                <div>
                  <div className="font-bold text-sm text-primary">You Climb</div>
                  <div className="font-bold text-sm text-primary">The Tower</div>
                </div>
              ) : lastExploreResult?.type === 'stat_boost' ? (
                <div>
                  <div className="font-bold text-lg text-green-600">BOOST!</div>
                </div>
              ) : lastExploreResult?.type === 'trap' ? (
                <div>
                  <div className="font-bold text-sm text-destructive">A Trap Is</div>
                  <div className="font-bold text-sm text-destructive">Sprung!</div>
                </div>
              ) : (
                <>
                  <div className="text-xs text-muted-foreground mb-1">Enemy</div>
                  {npc ? (
                    <div>
                      <div className="font-bold text-sm truncate">{npc.name}</div>
                      <div className="text-xs text-muted-foreground">Lv.{npc.level}</div>
                    </div>
                  ) : (
                    <div className="text-muted-foreground text-sm">None</div>
                  )}
                </>
              )}
            </div>

            {/* Image - Context-aware image */}
            <div className="flex justify-center">
              {(lastAction === 'start' || lastAction === 'ascend') ? (
                <img 
                  src={displayCharacter.portrait || '/placeholder-portrait.png'} 
                  alt={displayCharacter.name}
                  className="w-[7.5rem] h-[7.5rem] rounded-lg object-cover border-2 border-primary"
                  data-testid="img-character-portrait"
                />
              ) : lastExploreResult?.type === 'stat_boost' && boostImage?.imageData ? (
                <img 
                  src={boostImage.imageData} 
                  alt="Boost"
                  className="w-[7.5rem] h-[7.5rem] rounded-lg object-cover border-2 border-green-500"
                  data-testid="img-boost"
                />
              ) : lastExploreResult?.type === 'trap' && trapImage?.imageData ? (
                <img 
                  src={trapImage.imageData} 
                  alt="Trap"
                  className="w-[7.5rem] h-[7.5rem] rounded-lg object-cover border-2 border-orange-500"
                  data-testid="img-trap"
                />
              ) : lastExploreResult?.type === 'treasure' && lastExploreResult.treasureThumbnail ? (
                <img 
                  src={lastExploreResult.treasureThumbnail} 
                  alt="Treasure"
                  className={`w-[7.5rem] h-[7.5rem] rounded-lg object-cover border-2 ${TREASURE_RARITY_COLORS[lastExploreResult.treasureRarity || 'common'] || 'border-gray-400'}`}
                  data-testid="img-treasure"
                />
              ) : npc?.portrait ? (
                <img 
                  src={npc.portrait} 
                  alt={npc.name}
                  className="w-[7.5rem] h-[7.5rem] rounded-lg object-cover border-2 border-destructive"
                  data-testid="img-enemy-portrait"
                />
              ) : (
                <div className="w-[7.5rem] h-[7.5rem] rounded-lg bg-muted flex items-center justify-center border-2 border-dashed border-muted-foreground">
                  <Skull className="h-12 w-12 text-muted-foreground" />
                </div>
              )}
            </div>

            {/* Result - Context-aware result */}
            <div className="text-center">
              {(lastAction === 'start' || lastAction === 'ascend') ? (
                <div>
                  <div className="font-bold text-sm text-primary">Choose</div>
                  <div className="font-bold text-sm text-primary">Wisely</div>
                </div>
              ) : lastExploreResult ? (
                <div>
                  <div className="text-xs text-muted-foreground mb-1">Result</div>
                  {lastExploreResult.type === 'stat_boost' && (
                    <>
                      <Badge variant="secondary" className="text-xs">
                        <ArrowUp className="h-3 w-3 mr-1" />
                        Boost
                      </Badge>
                      <div className="text-xs mt-1 text-green-600 font-medium">
                        +{lastExploreResult.amount} {lastExploreResult.stat?.toUpperCase()}
                      </div>
                    </>
                  )}
                  {lastExploreResult.type === 'treasure' && (
                    <>
                      <Badge variant="secondary" className="text-xs bg-purple-500 text-white">
                        <Gem className="h-3 w-3 mr-1" />
                        Treasure
                      </Badge>
                      <div className="text-xs mt-1 text-purple-600 font-medium truncate">
                        {lastExploreResult.treasureName}
                      </div>
                    </>
                  )}
                  {lastExploreResult.type === 'trap' && (
                    <>
                      <Badge variant="destructive" className="text-xs">
                        <Zap className="h-3 w-3 mr-1" />
                        Trap
                      </Badge>
                      <div className="text-xs mt-1 text-red-600 font-medium">
                        -{lastExploreResult.damage} HP
                      </div>
                    </>
                  )}
                </div>
              ) : lastBattleResult ? (
                <div>
                  <div className="text-xs text-muted-foreground mb-1">Result</div>
                  <Badge variant={lastBattleResult.action === 'Battle' ? 'default' : 'secondary'} className="text-xs">
                    {lastBattleResult.action}
                  </Badge>
                  <div className="text-xs mt-1 text-muted-foreground break-words">
                    {lastBattleResult.details}
                  </div>
                </div>
              ) : (
                <div className="text-muted-foreground text-sm">--</div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Actions Row: Explore | Battle | Ascend */}
      <div className="grid grid-cols-3 gap-2">
        <Button
          size="lg"
          variant="secondary"
          className="h-20 flex-col"
          onClick={() => exploreMutation.mutate()}
          disabled={isLoading}
          data-testid="button-explore"
        >
          {exploreMutation.isPending ? (
            <Loader2 className="h-6 w-6 mb-1 animate-spin" />
          ) : (
            <Compass className="h-6 w-6 mb-1" />
          )}
          <span className="text-sm">Explore</span>
        </Button>

        <Button
          size="lg"
          variant="destructive"
          className="h-20 flex-col"
          onClick={() => battleMutation.mutate()}
          disabled={isLoading || !npc}
          data-testid="button-battle"
        >
          {battleMutation.isPending ? (
            <Loader2 className="h-6 w-6 mb-1 animate-spin" />
          ) : (
            <Swords className="h-6 w-6 mb-1" />
          )}
          <span className="text-sm">Battle</span>
        </Button>

        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-block">
                <Button
                  size="lg"
                  variant="default"
                  className="h-20 flex-col w-full"
                  onClick={() => ascendMutation.mutate()}
                  disabled={isLoading || activeRun.currentLevel >= 100 || !hasBattledOnLevel}
                  data-testid="button-ascend"
                >
                  {ascendMutation.isPending ? (
                    <Loader2 className="h-6 w-6 mb-1 animate-spin" />
                  ) : (
                    <ArrowUp className="h-6 w-6 mb-1" />
                  )}
                  <span className="text-sm">Ascend</span>
                </Button>
              </span>
            </TooltipTrigger>
            {!hasBattledOnLevel && !isLoading && activeRun.currentLevel < 100 && (
              <TooltipContent>
                <p>Battle Before Ascension</p>
              </TooltipContent>
            )}
          </Tooltip>
        </TooltipProvider>
      </div>

      {/* Collapsible Battle Log */}
      <Card>
        <CardHeader className="pb-2 cursor-pointer py-2" onClick={() => setShowMathLog(!showMathLog)}>
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <Scroll className="h-4 w-4" />
              Battle Log
            </CardTitle>
            {showMathLog ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </div>
        </CardHeader>
        {showMathLog && (
          <CardContent className="pt-0">
            <ScrollArea className="h-32">
              {mathLog.length === 0 ? (
                <p className="text-muted-foreground text-xs">No actions yet</p>
              ) : (
                <div className="space-y-1">
                  {[...mathLog].reverse().map((entry, idx) => (
                    <div key={idx} className="text-xs p-2 bg-muted/50 rounded">
                      <Badge variant="outline" className="mr-2 text-xs">
                        {entry.action}
                      </Badge>
                      {entry.details}
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        )}
      </Card>

      {/* Non-gear reward dialog */}
      <Dialog open={!!rewardResult && !droppedGear} onOpenChange={(open) => !open && setRewardResult(null)}>
        <DialogContent className="sm:max-w-md" data-testid="dialog-reward">
          <DialogHeader>
            <DialogTitle className="text-center text-xl">
              <Package className="h-6 w-6 inline-block mr-2 text-primary" />
              Reward Received!
            </DialogTitle>
            <DialogDescription className="text-center text-lg font-semibold text-primary">
              {rewardResult?.rewardName}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center py-4 space-y-2">
            <p className="text-center text-muted-foreground">{rewardResult?.description}</p>
          </div>
          <DialogFooter className="flex gap-2 sm:justify-center">
            <Button
              variant="default"
              onClick={() => setRewardResult(null)}
              data-testid="button-close-reward"
            >
              Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Gear drop dialog with equip option */}
      <Dialog open={!!droppedGear} onOpenChange={(open) => { if (!open) { setDroppedGear(null); setRewardResult(null); } }}>
        <DialogContent className="sm:max-w-md" data-testid="dialog-gear-drop">
          <DialogHeader>
            <DialogTitle className="text-center text-xl">
              <Package className="h-6 w-6 inline-block mr-2 text-primary" />
              You found gear!
            </DialogTitle>
            <DialogDescription className="text-center text-lg font-semibold text-primary">
              {droppedGear?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-center py-4">
            {droppedGear?.thumbnail ? (
              <img 
                src={droppedGear.thumbnail} 
                alt={droppedGear.name}
                className={`w-24 h-24 rounded-lg object-cover border-4 ${droppedGear.gearPayload ? RARITY_BORDER_COLORS[getGearRarity(droppedGear.gearPayload)] : 'border-primary'}`}
                data-testid="img-dropped-gear"
              />
            ) : (
              <div className="w-24 h-24 rounded-lg bg-muted flex items-center justify-center border-2 border-dashed border-muted-foreground">
                <Package className="h-12 w-12 text-muted-foreground" />
              </div>
            )}
          </div>
          <DialogFooter className="flex gap-2 sm:justify-center">
            <Button
              variant="default"
              onClick={() => {
                if (droppedGear) {
                  const slot = droppedGear.section === 'armor' ? 'armor' : 'weapon';
                  equipGearMutation.mutate({ itemIndex: droppedGear.towerItemIndex, slot });
                }
              }}
              disabled={equipGearMutation.isPending}
              data-testid="button-equip-gear"
            >
              {equipGearMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Swords className="h-4 w-4 mr-2" />
              )}
              Equip
            </Button>
            <Button
              variant="outline"
              onClick={() => { setDroppedGear(null); setRewardResult(null); }}
              disabled={equipGearMutation.isPending}
              data-testid="button-discard-gear"
            >
              Discard
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* End-of-Run Overlay */}
      <Dialog open={showEndRunOverlay} onOpenChange={setShowEndRunOverlay}>
        <DialogContent className="sm:max-w-md" data-testid="dialog-end-run">
          <DialogHeader>
            <DialogTitle className="text-center text-2xl flex items-center justify-center gap-2">
              {endRunData?.reason === 'victory' && (
                <Trophy className="h-8 w-8 text-yellow-500" />
              )}
              {endRunData?.reason === 'death' && (
                <Skull className="h-8 w-8 text-red-500" />
              )}
              {endRunData?.reason === 'exit' && (
                <DoorOpen className="h-8 w-8 text-blue-500" />
              )}
              Tower Run Ended
            </DialogTitle>
          </DialogHeader>
          
          {/* Tower Image at half size */}
          <div className="flex justify-center py-2">
            {towerImage?.imageData ? (
              <img 
                src={towerImage.imageData} 
                alt="The Tower"
                className="w-32 h-64 object-cover rounded-lg border-2 border-border"
                data-testid="img-end-run-tower"
              />
            ) : (
              <div className="w-32 h-64 rounded-lg bg-muted flex items-center justify-center border-2 border-dashed border-muted-foreground">
                <Building2 className="h-12 w-12 text-muted-foreground" />
              </div>
            )}
          </div>

          {/* Run Stats */}
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="bg-muted/50 p-3 rounded text-center">
              <div className="text-sm text-muted-foreground">Level Reached</div>
              <div className="text-2xl font-bold font-medieval" data-testid="text-end-run-level">
                {endRunData?.level ?? 0}
              </div>
            </div>
            <div className="bg-muted/50 p-3 rounded text-center">
              <div className="text-sm text-muted-foreground">Total Moves</div>
              <div className="text-2xl font-bold font-medieval" data-testid="text-end-run-moves">
                {endRunData?.moves ?? 0}
              </div>
            </div>
          </div>

          {/* Treasures Collected */}
          {endRunData?.treasuresCollected && endRunData.treasuresCollected.length > 0 && (
            <div className="py-2">
              <div className="text-sm text-muted-foreground mb-2 text-center">Treasures Collected</div>
              <div className="flex flex-wrap justify-center gap-2">
                {endRunData.treasuresCollected.map((treasure, idx) => (
                  <div 
                    key={idx} 
                    className={`flex items-center gap-2 bg-muted/50 px-3 py-2 rounded border-2 ${TREASURE_RARITY_COLORS[treasure.rarity || 'common'] || 'border-gray-400'}`}
                    data-testid={`treasure-collected-${idx}`}
                  >
                    {treasure.thumbnail ? (
                      <img src={treasure.thumbnail} alt={treasure.name} className="w-6 h-6 rounded object-cover" />
                    ) : (
                      <Gem className="w-5 h-5 text-primary" />
                    )}
                    <span className="text-sm font-medium">{treasure.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <DialogFooter className="flex flex-col gap-2 pt-2">
            <Button
              variant="outline"
              size="lg"
              onClick={() => window.open(getShareToXUrl(endRunData, shareConfig), '_blank')}
              className="w-full"
              data-testid="button-share-to-x"
            >
              <Share2 className="h-4 w-4 mr-2" />
              Share to X
            </Button>
            <Button
              size="lg"
              onClick={() => setShowEndRunOverlay(false)}
              className="w-full"
              data-testid="button-dismiss-end-run"
            >
              Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface TowerStartScreenProps {
  character: Character;
  onStart: (character: { id: number; currentHp: number; maxHp: number }) => void;
  isStarting: boolean;
}

function TowerStartScreen({ character, onStart, isStarting }: TowerStartScreenProps) {
  const [selectedCharacter, setSelectedCharacter] = useState<Character>(character);
  const [showCharacterSelect, setShowCharacterSelect] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);
  
  const { data: settings } = useQuery<TowerSettings>({
    queryKey: ["/api/tower/settings"],
  });

  const { data: towerImage } = useQuery<RpgImage | null>({
    queryKey: [`/api/images/${settings?.towerImageId}`],
    enabled: !!settings?.towerImageId,
  });

  const { data: rosterData = [] } = useQuery<any[]>({
    queryKey: ["/api/team-roster"],
  });
  const rosterCharacters = rosterData
    .filter((entry: any) => entry.characterId && entry.character)
    .map((entry: any) => entry.character as Character)
    .filter((char, index, self) => self.findIndex(c => c.id === char.id) === index);

  useEffect(() => {
    if (!hasInitialized && rosterCharacters.length > 0) {
      const isOnRoster = rosterCharacters.some(c => c.id === selectedCharacter.id);
      if (!isOnRoster) {
        setSelectedCharacter(rosterCharacters[0]);
      }
      setHasInitialized(true);
    }
  }, [rosterCharacters, hasInitialized]);

  return (
    <Card className="relative overflow-hidden">
      {towerImage?.imageData && (
        <div 
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `url(${towerImage.imageData})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      )}
      <CardContent className="flex flex-col items-center justify-center py-16 relative z-10">
        <Building2 className="h-24 w-24 text-primary mb-4" />
        <h2 className="text-4xl font-bold font-medieval text-primary mb-2">The Tower</h2>
        <p className="text-muted-foreground mb-6 text-center max-w-md">
          Ascend 100 levels of increasing danger. Explore for stat boosts, 
          battle enemies for rewards, and try to reach the top!
        </p>

        <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
          <div className="bg-muted/50 p-3 rounded text-center">
            <div className="text-muted-foreground">Starting AF</div>
            <div className="font-bold text-lg">{settings?.defaultAf || 10}</div>
          </div>
          <div className="bg-muted/50 p-3 rounded text-center">
            <div className="text-muted-foreground">Starting DF</div>
            <div className="font-bold text-lg">{settings?.defaultDf || 5}</div>
          </div>
        </div>

        <div 
          className="flex items-center gap-4 mb-6 cursor-pointer hover:bg-muted/30 p-2 rounded-lg transition-colors"
          onClick={() => setShowCharacterSelect(true)}
          data-testid="tower-character-selector"
        >
          <img 
            src={selectedCharacter.portrait || '/placeholder-portrait.png'} 
            alt={selectedCharacter.name}
            className="w-12 h-12 rounded-full object-cover border-2 border-primary"
          />
          <div>
            <div className="font-bold">{selectedCharacter.name}</div>
            <div className="text-sm text-muted-foreground">
              HP: {selectedCharacter.currentHp}/{selectedCharacter.maxHp}
            </div>
          </div>
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </div>

        <Button
          size="lg"
          onClick={() => onStart({ id: selectedCharacter.id, currentHp: selectedCharacter.currentHp, maxHp: selectedCharacter.maxHp })}
          disabled={isStarting || rosterCharacters.length === 0 || !rosterCharacters.some(c => c.id === selectedCharacter.id)}
          data-testid="button-start-tower"
        >
          {isStarting ? (
            <Loader2 className="h-5 w-5 mr-2 animate-spin" />
          ) : (
            <Building2 className="h-5 w-5 mr-2" />
          )}
          Begin Ascent
        </Button>
      </CardContent>

      <Dialog open={showCharacterSelect} onOpenChange={setShowCharacterSelect}>
        <DialogContent className="max-w-md" data-testid="dialog-character-select">
          <DialogHeader>
            <DialogTitle>Select Character</DialogTitle>
            <DialogDescription>
              Choose a character to enter the Tower
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[400px]">
            <div className="space-y-2">
              {rosterCharacters.length === 0 ? (
                <p className="text-center text-muted-foreground py-4">
                  No characters on your roster. Add characters to your roster on the Fantasy tab first.
                </p>
              ) : rosterCharacters.map((char) => (
                <div
                  key={char.id}
                  className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                    selectedCharacter.id === char.id 
                      ? 'bg-primary/20 border-2 border-primary' 
                      : 'bg-muted/50 hover:bg-muted border-2 border-transparent'
                  }`}
                  onClick={() => {
                    setSelectedCharacter(char);
                    setShowCharacterSelect(false);
                  }}
                  data-testid={`character-option-${char.id}`}
                >
                  <img
                    src={char.portrait || '/placeholder-portrait.png'}
                    alt={char.name}
                    className="w-10 h-10 rounded-full object-cover border border-border"
                  />
                  <div className="flex-1">
                    <div className="font-semibold">{char.name}</div>
                    <div className="text-xs text-muted-foreground">
                      HP: {char.currentHp}/{char.maxHp}
                    </div>
                  </div>
                  {selectedCharacter.id === char.id && (
                    <Badge variant="default" className="text-xs">Selected</Badge>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
