import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import {
  Sparkles,
  Save,
  RotateCcw,
  Clock,
  Users,
  Trophy,
  BarChart3,
  Shield,
  BookOpen,
  Swords,
  AlertTriangle,
} from "lucide-react";
import type { InfluenceSystemConfig } from "@shared/schema";

interface InfluenceStats {
  today: { totalInfluence: number; uniquePlayers: number };
  allTime: { totalInfluence: number; uniquePlayers: number };
  darkVeil: {
    current: number;
    target: number;
    isOpen: boolean;
    contributors: number;
    leaderboard: Array<{ userId: number; totalContributed: number; username: string }>;
  };
  lore: {
    choice1: string;
    choice2: string;
    choice3: string;
    influence1: number;
    influence2: number;
    influence3: number;
  };
  boonsToday: Array<{ characterId: number; characterName: string; totalInfluence: number }>;
}

export default function AdminInfluence() {
  const { toast } = useToast();

  const { data: config, isLoading: configLoading } = useQuery<InfluenceSystemConfig>({
    queryKey: ["/api/influence/admin/config"],
  });

  const { data: stats, isLoading: statsLoading } = useQuery<InfluenceStats>({
    queryKey: ["/api/influence/admin/stats"],
    refetchInterval: 15000,
  });

  const [resetHour, setResetHour] = useState(12);
  const [resetMinute, setResetMinute] = useState(0);
  const [darkVeilTarget, setDarkVeilTarget] = useState(1000000);
  const [loreChoice1, setLoreChoice1] = useState("");
  const [loreChoice2, setLoreChoice2] = useState("");
  const [loreChoice3, setLoreChoice3] = useState("");
  const [hasInit, setHasInit] = useState(false);

  useEffect(() => {
    if (config && !hasInit) {
      setResetHour(config.resetHour);
      setResetMinute(config.resetMinute);
      setDarkVeilTarget(config.darkVeilTarget);
      setLoreChoice1(config.loreChoice1);
      setLoreChoice2(config.loreChoice2);
      setLoreChoice3(config.loreChoice3);
      setHasInit(true);
    }
  }, [config, hasInit]);

  const saveConfigMutation = useMutation({
    mutationFn: async (data: Partial<InfluenceSystemConfig>) => {
      return apiRequest("PUT", "/api/influence/admin/config", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/influence/admin/config"] });
      queryClient.invalidateQueries({ queryKey: ["/api/influence/admin/stats"] });
      toast({ title: "Config saved", description: "Influence system configuration updated." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to save configuration.", variant: "destructive" });
    },
  });

  const resetAllocationsMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/influence/admin/reset-allocations"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/influence/admin/stats"] });
      toast({ title: "Allocations Reset", description: "All player allocations for today have been cleared." });
    },
  });

  const resetDarkVeilMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/influence/admin/reset-dark-veil"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/influence/admin/config"] });
      queryClient.invalidateQueries({ queryKey: ["/api/influence/admin/stats"] });
      setHasInit(false);
      toast({ title: "Dark Veil Reset", description: "Dark Veil progress and contributions cleared." });
    },
  });

  const resetBoonsMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/influence/admin/reset-boons"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/influence/admin/stats"] });
      toast({ title: "Boons Reset", description: "Today's boon votes have been cleared." });
    },
  });

  const resetLoreMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/influence/admin/reset-lore"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/influence/admin/config"] });
      queryClient.invalidateQueries({ queryKey: ["/api/influence/admin/stats"] });
      toast({ title: "Lore Votes Reset", description: "All lore influence totals have been zeroed." });
    },
  });

  if (configLoading || statsLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Sparkles className="h-8 w-8 animate-spin text-pink-500" />
      </div>
    );
  }

  const darkVeilPct = stats ? Math.min(100, ((stats.darkVeil.target - stats.darkVeil.current) / stats.darkVeil.target) * 100) : 0;
  const loreTotal = (stats?.lore.influence1 || 0) + (stats?.lore.influence2 || 0) + (stats?.lore.influence3 || 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-medieval flex items-center gap-2">
            <Sparkles className="h-8 w-8 text-pink-500" />
            Influence System
          </h1>
          <p className="text-muted-foreground mt-1">Configure daily influence mechanics, voting, and global events</p>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="config">Configuration</TabsTrigger>
          <TabsTrigger value="dark-veil">Dark Veil</TabsTrigger>
          <TabsTrigger value="lore">Lore Votes</TabsTrigger>
          <TabsTrigger value="boons">Boons</TabsTrigger>
          <TabsTrigger value="resets">Resets</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Today's Influence Spent</CardDescription>
                <CardTitle className="text-2xl text-pink-500">
                  {(stats?.today.totalInfluence || 0).toLocaleString()}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  {stats?.today.uniquePlayers || 0} unique players
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>All-Time Influence Spent</CardDescription>
                <CardTitle className="text-2xl">
                  {(stats?.allTime.totalInfluence || 0).toLocaleString()}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  {stats?.allTime.uniquePlayers || 0} unique players all-time
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Dark Veil Progress</CardDescription>
                <CardTitle className="text-2xl text-purple-400">
                  {darkVeilPct.toFixed(1)}%
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Progress value={darkVeilPct} className="h-2" />
                <p className="text-xs text-muted-foreground mt-1">
                  {stats?.darkVeil.contributors || 0} contributors
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Reset Schedule</CardDescription>
                <CardTitle className="text-2xl">
                  {String(config?.resetHour || 12).padStart(2, '0')}:{String(config?.resetMinute || 0).padStart(2, '0')} CT
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">Central Time daily reset</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-blue-400" />
                  Lore Vote Distribution
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {[1, 2, 3].map((i) => {
                  const inf = stats?.lore[`influence${i}` as keyof typeof stats.lore] as number || 0;
                  const pct = loreTotal > 0 ? (inf / loreTotal) * 100 : 0;
                  const choice = stats?.lore[`choice${i}` as keyof typeof stats.lore] as string || `Choice ${i}`;
                  return (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="truncate max-w-[200px]">{choice}</span>
                        <span className="text-muted-foreground">{inf.toLocaleString()} ({pct.toFixed(1)}%)</span>
                      </div>
                      <Progress value={pct} className="h-2" />
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Swords className="h-5 w-5 text-amber-400" />
                  Today's Boon Standings
                </CardTitle>
              </CardHeader>
              <CardContent>
                {stats?.boonsToday && stats.boonsToday.length > 0 ? (
                  <div className="space-y-2">
                    {stats.boonsToday.slice(0, 5).map((boon, idx) => (
                      <div key={boon.characterId} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge variant={idx === 0 ? "default" : "outline"} className="w-6 h-6 rounded-full flex items-center justify-center p-0 text-xs">
                            {idx + 1}
                          </Badge>
                          <span className="text-sm">{boon.characterName}</span>
                        </div>
                        <span className="text-sm text-pink-400 font-mono">{boon.totalInfluence.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No boon votes today yet.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="config" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Daily Reset Time
              </CardTitle>
              <CardDescription>When player influence budgets reset (Central Time)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="space-y-2">
                  <Label>Hour (0-23)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={23}
                    value={resetHour}
                    onChange={(e) => setResetHour(parseInt(e.target.value) || 0)}
                    className="w-24"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Minute (0-59)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={59}
                    value={resetMinute}
                    onChange={(e) => setResetMinute(parseInt(e.target.value) || 0)}
                    className="w-24"
                  />
                </div>
                <div className="pt-6">
                  <Badge variant="outline">{String(resetHour).padStart(2, '0')}:{String(resetMinute).padStart(2, '0')} Central</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-purple-400" />
                Dark Veil Configuration
              </CardTitle>
              <CardDescription>Set the target remaining influence to "open" the Dark Veil</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Dark Veil Target (total influence to consume)</Label>
                <Input
                  type="number"
                  min={1}
                  value={darkVeilTarget}
                  onChange={(e) => setDarkVeilTarget(parseInt(e.target.value) || 1)}
                  className="w-48"
                />
              </div>
              <div className="text-sm text-muted-foreground">
                Current remaining: <span className="text-purple-400 font-mono">{(config?.darkVeilCurrent || 0).toLocaleString()}</span> / {(config?.darkVeilTarget || 0).toLocaleString()}
              </div>
              {config?.darkVeilOpen && (
                <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">The Dark Veil is OPEN</Badge>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-blue-400" />
                Lore Choices
              </CardTitle>
              <CardDescription>Configure the 3 lore story choices players can vote on</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { label: "Choice 1", value: loreChoice1, setter: setLoreChoice1 },
                { label: "Choice 2", value: loreChoice2, setter: setLoreChoice2 },
                { label: "Choice 3", value: loreChoice3, setter: setLoreChoice3 },
              ].map((choice) => (
                <div key={choice.label} className="space-y-2">
                  <Label>{choice.label}</Label>
                  <Input
                    value={choice.value}
                    onChange={(e) => choice.setter(e.target.value)}
                    placeholder={`Enter ${choice.label.toLowerCase()} text...`}
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          <Button
            onClick={() => saveConfigMutation.mutate({
              resetHour,
              resetMinute,
              darkVeilTarget,
              loreChoice1,
              loreChoice2,
              loreChoice3,
            })}
            disabled={saveConfigMutation.isPending}
            className="w-full"
          >
            <Save className="h-4 w-4 mr-2" />
            {saveConfigMutation.isPending ? "Saving..." : "Save Configuration"}
          </Button>
        </TabsContent>

        <TabsContent value="dark-veil" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-purple-400" />
                  Dark Veil Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center space-y-2">
                  <div className="text-4xl font-bold text-purple-400">{darkVeilPct.toFixed(1)}%</div>
                  <Progress value={darkVeilPct} className="h-3" />
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>Consumed: {((stats?.darkVeil.target || 0) - (stats?.darkVeil.current || 0)).toLocaleString()}</span>
                    <span>Remaining: {(stats?.darkVeil.current || 0).toLocaleString()}</span>
                  </div>
                  <div className="text-sm">Target: {(stats?.darkVeil.target || 0).toLocaleString()}</div>
                </div>
                <div className="flex items-center gap-2 mt-4">
                  <Badge variant={stats?.darkVeil.isOpen ? "default" : "secondary"}>
                    {stats?.darkVeil.isOpen ? "OPEN" : "SEALED"}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    {stats?.darkVeil.contributors || 0} total contributors
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-amber-400" />
                  Top Contributors
                </CardTitle>
              </CardHeader>
              <CardContent>
                {stats?.darkVeil.leaderboard && stats.darkVeil.leaderboard.length > 0 ? (
                  <div className="space-y-2">
                    {stats.darkVeil.leaderboard.map((entry, idx) => (
                      <div key={entry.userId} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge variant={idx < 3 ? "default" : "outline"} className="w-6 h-6 rounded-full flex items-center justify-center p-0 text-xs">
                            {idx + 1}
                          </Badge>
                          <span className="text-sm">{entry.username}</span>
                        </div>
                        <span className="text-sm text-purple-400 font-mono">{entry.totalContributed.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No contributions yet.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="lore" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-blue-400" />
                Lore Vote Results
              </CardTitle>
              <CardDescription>Cumulative influence allocated to each lore choice (never resets automatically)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[1, 2, 3].map((i) => {
                const inf = stats?.lore[`influence${i}` as keyof typeof stats.lore] as number || 0;
                const pct = loreTotal > 0 ? (inf / loreTotal) * 100 : 0;
                const choice = stats?.lore[`choice${i}` as keyof typeof stats.lore] as string || `Choice ${i}`;
                return (
                  <div key={i} className="space-y-2 p-4 rounded-lg border bg-card">
                    <div className="flex items-start justify-between">
                      <div>
                        <Badge variant="outline" className="mb-2">Choice {i}</Badge>
                        <p className="text-sm">{choice}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-xl font-bold text-blue-400">{inf.toLocaleString()}</div>
                        <div className="text-xs text-muted-foreground">{pct.toFixed(1)}% of total</div>
                      </div>
                    </div>
                    <Progress value={pct} className="h-2" />
                  </div>
                );
              })}
              <div className="text-center text-sm text-muted-foreground mt-4">
                Total lore influence cast: <span className="font-bold text-blue-400">{loreTotal.toLocaleString()}</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="boons" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Swords className="h-5 w-5 text-amber-400" />
                Today's Boon Votes
              </CardTitle>
              <CardDescription>Characters receiving boon votes today (resets daily at configured time)</CardDescription>
            </CardHeader>
            <CardContent>
              {stats?.boonsToday && stats.boonsToday.length > 0 ? (
                <div className="space-y-3">
                  {stats.boonsToday.map((boon, idx) => {
                    const maxVotes = stats.boonsToday[0]?.totalInfluence || 1;
                    const pct = (boon.totalInfluence / maxVotes) * 100;
                    return (
                      <div key={boon.characterId} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Badge variant={idx === 0 ? "default" : "outline"} className="w-6 h-6 rounded-full flex items-center justify-center p-0 text-xs">
                              {idx + 1}
                            </Badge>
                            <span className="text-sm font-medium">{boon.characterName}</span>
                          </div>
                          <span className="text-sm text-amber-400 font-mono">{boon.totalInfluence.toLocaleString()}</span>
                        </div>
                        <Progress value={pct} className="h-2" />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No boon votes have been cast today.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="resets" className="space-y-4">
          <Card className="border-amber-500/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-amber-400">
                <AlertTriangle className="h-5 w-5" />
                Manual Reset Controls
              </CardTitle>
              <CardDescription>Use with caution — these actions cannot be undone</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border space-y-3">
                  <h3 className="font-semibold text-sm">Reset Today's Allocations</h3>
                  <p className="text-xs text-muted-foreground">Clear all player influence allocations for the current day. Players will be able to re-allocate.</p>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => resetAllocationsMutation.mutate()}
                    disabled={resetAllocationsMutation.isPending}
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    {resetAllocationsMutation.isPending ? "Resetting..." : "Reset Allocations"}
                  </Button>
                </div>

                <div className="p-4 rounded-lg border space-y-3">
                  <h3 className="font-semibold text-sm">Reset Dark Veil</h3>
                  <p className="text-xs text-muted-foreground">Reset Dark Veil to full target, clear all contribution records, and set status back to sealed.</p>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => resetDarkVeilMutation.mutate()}
                    disabled={resetDarkVeilMutation.isPending}
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    {resetDarkVeilMutation.isPending ? "Resetting..." : "Reset Dark Veil"}
                  </Button>
                </div>

                <div className="p-4 rounded-lg border space-y-3">
                  <h3 className="font-semibold text-sm">Reset Today's Boons</h3>
                  <p className="text-xs text-muted-foreground">Clear all boon votes for the current day period.</p>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => resetBoonsMutation.mutate()}
                    disabled={resetBoonsMutation.isPending}
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    {resetBoonsMutation.isPending ? "Resetting..." : "Reset Boons"}
                  </Button>
                </div>

                <div className="p-4 rounded-lg border space-y-3">
                  <h3 className="font-semibold text-sm">Reset Lore Votes</h3>
                  <p className="text-xs text-muted-foreground">Zero out all cumulative lore influence totals. Choice text will remain.</p>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => resetLoreMutation.mutate()}
                    disabled={resetLoreMutation.isPending}
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    {resetLoreMutation.isPending ? "Resetting..." : "Reset Lore Votes"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
