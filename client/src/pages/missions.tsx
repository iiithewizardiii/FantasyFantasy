import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { 
  Target, 
  Play, 
  Square, 
  Trophy, 
  Clock, 
  Skull, 
  CheckCircle, 
  XCircle,
  Coins,
  Sparkles,
  Package,
  User,
  Loader2,
  AlertTriangle,
  Gift,
  Shield,
  Zap,
  TrendingUp
} from "lucide-react";
import type { Character, ActiveMission, MissionEvent, MissionConfig, User as UserType, TeamRoster } from "@shared/schema";
import { getGearColorClass } from "@shared/gearUtils";
import rewardChestIcon from "@assets/ChestAnim_1764108632989.gif";

// Map treasure/standard rarity to colors
const rarityColorMap: Record<string, string> = {
  common: 'bg-gray-400',
  uncommon: 'bg-green-600',
  rare: 'bg-blue-500',
  epic: 'bg-purple-500',
  legendary: 'bg-yellow-500',
  radiant: 'bg-red-500',
};

// Get rarity dot color based on item type and payload
function getItemRarityColor(item: { type: string; gearPayload?: any; rarity?: string }): string {
  if (item.type === 'gear' && item.gearPayload) {
    // Use gear rarity color based on affixes
    const colorClass = getGearColorClass(item.gearPayload);
    // Convert text color class to background color class
    return colorClass.replace('text-', 'bg-');
  }
  if (item.rarity && rarityColorMap[item.rarity]) {
    // Use treasure/standard rarity color
    return rarityColorMap[item.rarity];
  }
  // Default purple for other item types (materials without rarity, etc.)
  return 'bg-primary';
}

interface MissionWithEvents {
  mission: ActiveMission;
  events: MissionEvent[];
}

interface ConsolidatedMissionData {
  missions: ActiveMission[];
  currentMission: MissionWithEvents | null;
}

export default function MissionsPage() {
  const { toast } = useToast();
  const [countdown, setCountdown] = useState<number>(0);
  const [lastFetchTrigger, setLastFetchTrigger] = useState<string | null>(null);

  const { data: session } = useQuery<{ user: UserType }>({
    queryKey: ['/api/auth/session'],
  });

  const isAdmin = session?.user?.role === 'admin';

  const { data: characters, isLoading: charactersLoading } = useQuery<Character[]>({
    queryKey: ['/api/characters'],
  });

  const { data: roster, isLoading: rosterLoading } = useQuery<TeamRoster[]>({
    queryKey: ['/api/team-roster'],
  });

  const { data: missionConfig } = useQuery<MissionConfig>({
    queryKey: ['/api/mission-config'],
  });

  // OPTIMIZED: Single consolidated endpoint instead of two separate queries
  // This cuts network requests in half and processes auto-checks only once
  const { data: missionData, isLoading: missionsLoading, refetch: refetchMissions } = useQuery<ConsolidatedMissionData>({
    queryKey: ['/api/missions/active-with-details'],
    // Reduced polling interval for faster updates when check is ready
    refetchInterval: countdown === 0 ? 2000 : false,
  });

  // Extract data from consolidated response
  const missions = missionData?.missions;
  const activeMission = missions?.find(m => m.status === 'active');
  const failedMission = missions?.find(m => m.status === 'failed');
  const currentMission = activeMission || failedMission;
  const isAutoMode = activeMission?.missionMode === 'auto';
  
  // Use consolidated mission details (events included in single request)
  const missionDetails = missionData?.currentMission;
  const selectedMission = currentMission?.id ?? null;
  const detailsLoading = missionsLoading;

  // Countdown timer effect
  useEffect(() => {
    if (!activeMission || !missionConfig) return;

    const updateCountdown = () => {
      const lastCheck = new Date(activeMission.lastCheckAt).getTime();
      const interval = missionConfig.checkIntervalSeconds * 1000;
      const nextCheck = lastCheck + interval;
      const now = Date.now();
      const remaining = Math.max(0, Math.ceil((nextCheck - now) / 1000));
      setCountdown(remaining);
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [activeMission?.lastCheckAt, missionConfig?.checkIntervalSeconds]);

  // OPTIMIZATION: Immediate fetch when countdown hits zero
  // This eliminates the 0-2 second delay waiting for poll cycle
  useEffect(() => {
    if (!isAutoMode || !activeMission) return;
    
    // Create a unique key for this check cycle based on lastCheckAt
    const checkCycleKey = activeMission.lastCheckAt;
    
    // When countdown hits 0 and we haven't fetched for this cycle yet, trigger immediate fetch
    if (countdown === 0 && lastFetchTrigger !== checkCycleKey) {
      setLastFetchTrigger(checkCycleKey);
      // Trigger immediate refetch for instant response (single consolidated request)
      refetchMissions();
    }
  }, [countdown, isAutoMode, activeMission?.lastCheckAt, lastFetchTrigger, refetchMissions]);

  const startMissionMutation = useMutation({
    mutationFn: async (characterId: number) => {
      return apiRequest("POST", "/api/missions", { characterId });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/missions/active-with-details'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/missions/active-count'] });
      toast({ title: "Mission Started", description: "Your character has embarked on a dangerous quest!" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const checkMissionMutation = useMutation({
    mutationFn: async (missionId: number) => {
      return apiRequest("POST", `/api/missions/${missionId}/check`);
    },
    onSuccess: async (data) => {
      // Single consolidated query invalidation
      await queryClient.invalidateQueries({ queryKey: ['/api/missions/active-with-details'] });
      // Update global count if mission ended (death)
      if (data.death) {
        await queryClient.invalidateQueries({ queryKey: ['/api/missions/active-count'] });
      }
      
      if (data.death) {
        toast({ 
          title: "Mission Failed!", 
          description: data.message, 
          variant: "destructive" 
        });
      } else if (data.success) {
        toast({ 
          title: "Check Passed!", 
          description: "Your character survived and gained rewards!" 
        });
      } else if (data.timeRemaining) {
        toast({ 
          title: "Not Ready", 
          description: `Next check available in ${data.timeRemaining} seconds` 
        });
      }
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const claimRewardsMutation = useMutation({
    mutationFn: async (missionId: number) => {
      const res = await apiRequest("POST", `/api/missions/${missionId}/claim`);
      return res.json();
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ['/api/missions/active-with-details'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/missions/active-count'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/auth/session'] });
      const rewards = data.rewards || { gold: 0, element: 0, xp: 0, items: [] };
      const addedItems = data.addedItems || [];
      
      // Build detailed description with item names
      let description = `Received: ${rewards.gold ?? 0} Gold, ${rewards.element ?? 0} Element, ${rewards.xp ?? 0} XP`;
      if (addedItems.length > 0) {
        description += `, ${addedItems.length} item${addedItems.length > 1 ? 's' : ''}: ${addedItems.join(', ')}`;
      }
      
      toast({ 
        title: "Rewards Claimed!", 
        description
      });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const abandonMissionMutation = useMutation({
    mutationFn: async (missionId: number) => {
      return apiRequest("DELETE", `/api/missions/${missionId}`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/missions/active-with-details'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/missions/active-count'] });
      toast({ 
        title: "Mission Abandoned", 
        description: "All accumulated rewards were lost." 
      });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const acceptDefeatMutation = useMutation({
    mutationFn: async (missionId: number) => {
      const res = await apiRequest("POST", `/api/missions/${missionId}/acknowledge-defeat`);
      return res.json();
    },
    onSuccess: async () => {
      // Reset and refetch consolidated missions query to get fresh data
      queryClient.removeQueries({ queryKey: ['/api/missions/active-with-details'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/missions/active-with-details'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/missions/active-count'] });
      
      toast({ 
        title: "Defeat Accepted", 
        description: "Your character has fallen. Time to regroup and try again." 
      });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const rosterCharacterIds = new Set(roster?.map(r => r.characterId).filter(Boolean) || []);
  
  const availableCharacters = characters?.filter(c => {
    // Only show characters that are on the player's roster
    if (!rosterCharacterIds.has(c.id)) return false;
    // Exclude characters on active or failed missions
    const isOnMission = missions?.find(m => m.characterId === c.id && (m.status === 'active' || m.status === 'failed'));
    if (isOnMission) return false;
    return true;
  });

  const getCharacterForMission = (mission: ActiveMission) => {
    return characters?.find(c => c.id === mission.characterId);
  };

  const getEventIcon = (eventType: string) => {
    switch (eventType) {
      case 'check': return <Clock className="h-4 w-4 text-blue-500" />;
      case 'success': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failure': return <XCircle className="h-4 w-4 text-red-500" />;
      case 'reward': return <img src={rewardChestIcon} alt="Reward" className="w-8 h-8" />;
      case 'death': return <Skull className="h-4 w-4 text-red-600" />;
      case 'level_up': return <TrendingUp className="h-4 w-4 text-amber-500" />;
      default: return <Target className="h-4 w-4" />;
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  };

  if (charactersLoading || missionsLoading || rosterLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2" data-testid="text-page-title">
          <Target className="h-8 w-8" />
          Missions
        </h1>
        <p className="text-muted-foreground mt-2">
          Send your characters on dangerous quests. They must pass periodic stat checks to survive and accumulate rewards.
          Claim rewards anytime, but failing a check means death and losing everything!
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Character Selection / Active Mission / Failed Mission */}
        <div className="lg:col-span-1 space-y-4">
          {currentMission ? (
            <Card className={failedMission ? "border-red-500/50" : ""}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {failedMission ? (
                    <>
                      <Skull className="h-5 w-5 text-red-500" />
                      <span className="text-red-500">Mission Failed</span>
                    </>
                  ) : (
                    <>
                      <Target className="h-5 w-5" />
                      Active Mission
                    </>
                  )}
                </CardTitle>
                <CardDescription>
                  {failedMission 
                    ? "Your character has fallen in battle"
                    : "Your character is currently on a mission"
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                {(() => {
                  const char = getCharacterForMission(currentMission);
                  return (
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        {char?.portrait ? (
                          <img 
                            src={char.portrait} 
                            alt={char.name}
                            className="w-16 h-16 rounded-full object-cover border-2 border-primary"
                          />
                        ) : (
                          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                            <User className="h-8 w-8 text-muted-foreground" />
                          </div>
                        )}
                        <div className="flex-1">
                          <h3 className="font-semibold" data-testid="text-mission-character">
                            {char?.name || "Unknown"}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            Level {char?.level || 1} {char?.characterClass || "Adventurer"}
                          </p>
                        </div>
                        {/* Mission Level Badge */}
                        <div className="flex flex-col items-center justify-center bg-gradient-to-br from-amber-500 to-orange-600 rounded-lg px-3 py-2 shadow-lg">
                          <span className="text-xs font-medium text-white/80 uppercase tracking-wider">Level</span>
                          <span className="text-2xl font-bold text-white" data-testid="text-mission-level">
                            {currentMission.missionLevel || 1}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Checks Passed</span>
                          <span className={`font-bold ${failedMission ? 'text-red-500' : 'text-green-500'}`}>
                            {currentMission.successCount} / {currentMission.checkCount}
                          </span>
                        </div>
                        <Progress 
                          value={currentMission.checkCount > 0 
                            ? (currentMission.successCount / currentMission.checkCount) * 100 
                            : 0
                          }
                          className={failedMission ? "[&>div]:bg-red-500" : ""}
                        />
                      </div>

                      {/* Character HP Display */}
                      <div className="space-y-2">
                        {(() => {
                          const hpRatio = (currentMission.maxHp || 100) > 0 
                            ? currentMission.currentHp / (currentMission.maxHp || 100) 
                            : 0;
                          const hpColor = currentMission.currentHp <= 0 ? 'gray' :
                            hpRatio <= 0.25 ? 'red' :
                            hpRatio <= 0.5 ? 'orange' : 'green';
                          const textColorClass = hpColor === 'gray' ? 'text-gray-500' :
                            hpColor === 'red' ? 'text-red-500' :
                            hpColor === 'orange' ? 'text-orange-500' : 'text-green-500';
                          const barColorClass = hpColor === 'gray' ? '[&>div]:bg-gray-500' :
                            hpColor === 'red' ? '[&>div]:bg-red-500' :
                            hpColor === 'orange' ? '[&>div]:bg-orange-500' : '[&>div]:bg-green-500';
                          return (
                            <>
                              <div className="flex justify-between text-sm">
                                <span className="flex items-center gap-1">
                                  <Shield className={`h-4 w-4 ${textColorClass}`} />
                                  Character HP
                                </span>
                                <span className={`font-bold ${textColorClass}`} data-testid="text-mission-hp">
                                  {currentMission.currentHp} / {currentMission.maxHp || 100}
                                </span>
                              </div>
                              <Progress 
                                value={hpRatio * 100}
                                className={barColorClass}
                                data-testid="progress-mission-hp"
                              />
                            </>
                          );
                        })()}
                      </div>

                      <Separator />

                      <div className="space-y-2">
                        <h4 className="font-medium flex items-center gap-2">
                          {failedMission ? (
                            <>
                              <XCircle className="h-4 w-4 text-red-500" />
                              <span className="text-red-500">Lost Rewards</span>
                            </>
                          ) : (
                            <>
                              <Trophy className="h-4 w-4 text-yellow-500" />
                              Accumulated Rewards
                            </>
                          )}
                        </h4>
                        <div className={`grid grid-cols-2 gap-2 text-sm ${failedMission ? 'text-muted-foreground line-through' : ''}`}>
                          <div className="flex items-center gap-2">
                            <Coins className="h-4 w-4 text-yellow-500" />
                            <span>{currentMission.accumulatedRewards?.gold ?? 0} Gold</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Sparkles className="h-4 w-4 text-purple-500" />
                            <span>{currentMission.accumulatedRewards?.element ?? 0} Element</span>
                          </div>
                          <div className="flex items-center gap-2 col-span-2">
                            <Package className="h-4 w-4 text-blue-500" />
                            <span>{currentMission.accumulatedRewards?.xp ?? 0} XP</span>
                          </div>
                          {(currentMission.accumulatedRewards?.items?.length ?? 0) > 0 && (
                            <div className="col-span-2">
                              <HoverCard>
                                <HoverCardTrigger asChild>
                                  <span 
                                    className="text-muted-foreground cursor-pointer hover:text-foreground transition-colors underline decoration-dotted"
                                    data-testid="text-items-collected"
                                  >
                                    {currentMission.accumulatedRewards?.items?.length ?? 0} items collected
                                  </span>
                                </HoverCardTrigger>
                                <HoverCardContent className="w-64" align="start">
                                  <div className="space-y-2">
                                    <h4 className="font-semibold text-sm flex items-center gap-2">
                                      <Package className="h-4 w-4 text-blue-500" />
                                      Collected Items
                                    </h4>
                                    <ul className="text-sm space-y-1">
                                      {currentMission.accumulatedRewards?.items?.map((item: { name: string; type: string; gearPayload?: any; rarity?: string }, index: number) => (
                                        <li key={index} className="flex items-center gap-2">
                                          <span className={`w-2 h-2 rounded-full ${getItemRarityColor(item)}`} />
                                          <span>{item.name}</span>
                                          <Badge variant="outline" className="text-xs ml-auto">
                                            {item.type}
                                          </Badge>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                </HoverCardContent>
                              </HoverCard>
                            </div>
                          )}
                        </div>
                      </div>

                      <Separator />

                      {/* Show Accept Defeat button for failed missions */}
                      {failedMission ? (
                        <div className="space-y-3">
                          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30">
                            <p className="text-sm text-red-500 text-center">
                              Your character has fallen. All accumulated rewards have been lost.
                            </p>
                          </div>
                          <Button
                            onClick={() => acceptDefeatMutation.mutate(currentMission.id)}
                            disabled={acceptDefeatMutation.isPending}
                            variant="destructive"
                            className="w-full"
                            data-testid="button-accept-defeat"
                          >
                            {acceptDefeatMutation.isPending ? (
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            ) : (
                              <Skull className="h-4 w-4 mr-2" />
                            )}
                            Accept Defeat
                          </Button>
                        </div>
                      ) : activeMission?.missionMode === 'auto' ? (
                        <>
                          <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 text-sm text-primary">
                                <Zap className="h-4 w-4" />
                                <span className="font-medium">Auto Mode</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Clock className="h-4 w-4 text-muted-foreground" />
                                <Badge variant={countdown === 0 ? "default" : "secondary"} data-testid="badge-auto-countdown">
                                  {countdown === 0 ? "Checking..." : formatTime(countdown)}
                                </Badge>
                              </div>
                            </div>
                            <p className="text-xs text-muted-foreground mt-2">
                              Checks run automatically and results will appear in the Mission Log below.
                            </p>
                          </div>

                          <div className="flex gap-2">
                            <Button
                              onClick={() => claimRewardsMutation.mutate(activeMission.id)}
                              disabled={claimRewardsMutation.isPending}
                              className="flex-1"
                              data-testid="button-claim-rewards"
                            >
                              <Gift className="h-4 w-4 mr-2" />
                              Recall {char?.name || "Character"} (Claim Loot)
                            </Button>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-sm">Next Check</span>
                              <Badge variant={countdown === 0 ? "default" : "secondary"}>
                                {countdown === 0 ? "Ready!" : formatTime(countdown)}
                              </Badge>
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <Button
                              onClick={() => checkMissionMutation.mutate(activeMission.id)}
                              disabled={countdown > 0 || checkMissionMutation.isPending}
                              className="flex-1"
                              data-testid="button-check-mission"
                            >
                              {checkMissionMutation.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              ) : (
                                <Play className="h-4 w-4 mr-2" />
                              )}
                              Roll Check
                            </Button>
                            <Button
                              onClick={() => claimRewardsMutation.mutate(activeMission.id)}
                              disabled={claimRewardsMutation.isPending}
                              variant="secondary"
                              data-testid="button-claim-rewards"
                            >
                              <Gift className="h-4 w-4 mr-2" />
                              Recall {char?.name || "Character"} (Claim Loot)
                            </Button>
                          </div>
                        </>
                      )}

                      {/* Only show Abandon button for active missions, not failed ones */}
                      {!failedMission && activeMission && (
                        <Button
                          onClick={() => abandonMissionMutation.mutate(activeMission.id)}
                          disabled={abandonMissionMutation.isPending}
                          variant="destructive"
                          className="w-full"
                          data-testid="button-abandon-mission"
                        >
                          <AlertTriangle className="h-4 w-4 mr-2" />
                          Abandon (Lose All)
                        </Button>
                      )}
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Select Character
                </CardTitle>
                <CardDescription>
                  Choose a character to send on a mission
                </CardDescription>
              </CardHeader>
              <CardContent>
                {availableCharacters && availableCharacters.length > 0 ? (
                  <div className="space-y-3">
                    {availableCharacters.map((char) => (
                      <div
                        key={char.id}
                        className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          {char.portrait ? (
                            <img 
                              src={char.portrait} 
                              alt={char.name}
                              className="w-12 h-12 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                              <User className="h-6 w-6 text-muted-foreground" />
                            </div>
                          )}
                          <div>
                            <h4 className="font-medium">{char.name}</h4>
                            <p className="text-xs text-muted-foreground">
                              Lvl {char.level} | STR {char.strength} | AWR {char.awareness}
                            </p>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => startMissionMutation.mutate(char.id)}
                          disabled={startMissionMutation.isPending}
                          data-testid={`button-start-mission-${char.id}`}
                        >
                          {startMissionMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-muted-foreground">
                    <User className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No available characters</p>
                    <p className="text-sm">Create a character to start missions</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Mission Rules */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <AlertTriangle className="h-5 w-5 text-yellow-500" />
                Mission Rules
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-2 text-muted-foreground">
              <p>• Characters make periodic stat checks while on missions</p>
              <p>• Passing checks accumulates rewards from the loot table</p>
              <p>• Failing a check means character "death" - all rewards lost!</p>
              <p>• Claim rewards at any time to safely collect your loot</p>
              <p>• Higher stats = higher success chance</p>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Mission Events Feed */}
        <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Mission Log
              </CardTitle>
              <CardDescription>
                Real-time feed of mission events
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selectedMission && missionDetails ? (
                <ScrollArea className="h-[1000px] pr-4">
                  <div className="space-y-4">
                    {(missionDetails.events?.length ?? 0) > 0 ? (
                      missionDetails.events?.map((event) => (
                        <div 
                          key={event.id}
                          className={`p-4 rounded-lg border ${
                            event.eventType === 'death' 
                              ? 'bg-red-500/10 border-red-500/30' 
                              : event.eventType === 'reward'
                              ? 'bg-yellow-500/10 border-yellow-500/30'
                              : event.eventType === 'level_up'
                              ? 'bg-amber-500/20 border-amber-500/40'
                              : event.eventType === 'success'
                              ? 'bg-green-500/10 border-green-500/30'
                              : 'bg-muted/50'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5">
                              {getEventIcon(event.eventType)}
                            </div>
                            <div className="flex-1">
                              <p className="font-medium">{event.message}</p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {new Date(event.createdAt).toLocaleString()}
                              </p>
                              {event.details && Object.keys(event.details).length > 0 && (
                                <div className="mt-2 text-sm space-y-2">
                                  {/* Check Name and Stat Used */}
                                  {(event.details as any).mathBreakdown?.checkName && (
                                    <div className="font-semibold text-primary">
                                      {(event.details as any).mathBreakdown.checkName} Check ({(event.details as any).mathBreakdown.statAbbrev})
                                    </div>
                                  )}
                                  
                                  {/* Roll and Chance badges */}
                                  <div className="flex flex-wrap gap-2">
                                    {(event.details as any).roll && (
                                      <Badge variant="outline">
                                        Roll: {(event.details as any).roll}
                                      </Badge>
                                    )}
                                    {(event.details as any).successChance && (
                                      <Badge variant="outline">
                                        Needed: &lt;{(event.details as any).successChance}%
                                      </Badge>
                                    )}
                                  </div>
                                  
                                  {/* Math breakdown */}
                                  {(event.details as any).mathBreakdown && (
                                    <div className="p-2 rounded bg-muted/50 text-xs font-mono space-y-1">
                                      <div className="text-muted-foreground">
                                        Stat Used: {(event.details as any).mathBreakdown.statAbbrev} = {(event.details as any).mathBreakdown.statValue}
                                      </div>
                                      <div>
                                        {(event.details as any).mathBreakdown.calculation}
                                        {(event.details as any).mathBreakdown.capped && (
                                          <span className="text-yellow-500 ml-2">({(event.details as any).mathBreakdown.capped})</span>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                  
                                  {/* Rewards gained from this check */}
                                  {((event.details as any).checkRewards || (event.details as any).newItems?.length > 0) && (
                                    <div className="space-y-1 text-green-500">
                                      {/* Currency/XP rewards */}
                                      {(event.details as any).checkRewards && (
                                        ((event.details as any).checkRewards.gold > 0 || 
                                         (event.details as any).checkRewards.element > 0 || 
                                         (event.details as any).checkRewards.xp > 0) && (
                                          <div className="flex items-center gap-2">
                                            <img src={rewardChestIcon} alt="Reward" className="w-8 h-8" />
                                            <span>
                                              Discovered {[
                                                (event.details as any).checkRewards.gold > 0 && `${(event.details as any).checkRewards.gold} Gold`,
                                                (event.details as any).checkRewards.element > 0 && `${(event.details as any).checkRewards.element} Element`,
                                                (event.details as any).checkRewards.xp > 0 && `${(event.details as any).checkRewards.xp} XP`,
                                              ].filter(Boolean).join(', ')}
                                            </span>
                                          </div>
                                        )
                                      )}
                                      {/* Items gained */}
                                      {(event.details as any).newItems?.length > 0 && (
                                        <div className="flex items-center gap-2">
                                          <Package className="h-4 w-4" />
                                          <span>
                                            Discovered {(event.details as any).newItems.map((item: any) => 
                                              typeof item === 'string' ? item : item.name || 'Unknown Item'
                                            ).join(', ')}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                  
                                  {/* Items lost on death */}
                                  {(event.details as any).lostItems?.length > 0 && (
                                    <div className="flex items-center gap-2 text-red-500">
                                      <Package className="h-4 w-4" />
                                      <span>
                                        Lost: {(event.details as any).lostItems.map((item: any) => 
                                          typeof item === 'string' ? item : item.name || 'Unknown Item'
                                        ).join(', ')}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-12 text-muted-foreground">
                        <Clock className="h-12 w-12 mx-auto mb-3 opacity-50" />
                        <p>No events yet</p>
                        <p className="text-sm">Events will appear here as the mission progresses</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              ) : (
                <div className="flex flex-col items-center justify-center h-[500px] text-muted-foreground">
                  <Target className="h-16 w-16 mb-4 opacity-30" />
                  <h3 className="text-lg font-medium mb-2">No Active Mission</h3>
                  <p className="text-sm text-center max-w-md">
                    Select a character and start a mission to see the real-time event feed.
                    Watch as your character faces dangerous challenges!
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
