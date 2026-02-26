import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import {
  Loader2, Castle, Shield, Swords, Crown, Hammer, Users, ChevronLeft,
  Pickaxe, Check, X, Clock, AlertTriangle, ScrollText, Plus, Pencil,
  Heart, Crosshair, MapPin, Package, Map
} from "lucide-react";
import { CastleMap } from "@/components/stronghold/CastleMap";
import type {
  PlayerStronghold, ShPlayerResource, ShPlayerBuilding, ShAssignment,
  ShPlayerDefense, ShSiege, ShResourceType, ShBuildingType, ShCastleTier,
  ShDefenseType, Character
} from "@shared/schema";

interface ShEvent {
  id: number;
  userId: number;
  eventType: string;
  message: string;
  timestamp: number;
}

interface StrongholdState {
  stronghold: PlayerStronghold;
  resources: ShPlayerResource[];
  buildings: ShPlayerBuilding[];
  assignments: ShAssignment[];
  defenses: ShPlayerDefense[];
  activeSiege: ShSiege | null;
  events: ShEvent[];
  resourceTypes: ShResourceType[];
  buildingTypes: ShBuildingType[];
  castleTiers: ShCastleTier[];
  defenseTypes: ShDefenseType[];
  rosterCharacters: Character[];
  availableCharacters: Character[];
  bannerImageUrl: string | null;
}

function formatTime(seconds: number): string {
  if (seconds <= 0) return "Done";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export default function StrongholdPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [now, setNow] = useState(Math.floor(Date.now() / 1000));
  const [editingName, setEditingName] = useState(false);
  const [castleName, setCastleName] = useState("");
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [assignWorkerType, setAssignWorkerType] = useState<"villager" | "character">("villager");
  const [assignCharId, setAssignCharId] = useState<string>("");
  const [assignTaskType, setAssignTaskType] = useState<string>("gather");
  const [assignResourceId, setAssignResourceId] = useState<string>("");
  const [assignBuildingId, setAssignBuildingId] = useState<string>("");
  const [collectingId, setCollectingId] = useState<number | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [buildDialogOpen, setBuildDialogOpen] = useState(false);
  const [selectedBuildingTypeId, setSelectedBuildingTypeId] = useState<string>("");
  const [defenseDialogOpen, setDefenseDialogOpen] = useState(false);
  const [selectedDefenseTypeId, setSelectedDefenseTypeId] = useState<string>("");
  const [defensePosition, setDefensePosition] = useState<string>("north");
  const [defenseAssignDialog, setDefenseAssignDialog] = useState<number | null>(null);
  const [defenseAssignCharId, setDefenseAssignCharId] = useState<string>("");
  const [defenseAssignVillagers, setDefenseAssignVillagers] = useState<string>("0");

  useEffect(() => {
    const interval = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(interval);
  }, []);

  const { data: state, isLoading } = useQuery<StrongholdState>({
    queryKey: ["/api/sh/state"],
    refetchInterval: 10000,
  });

  useEffect(() => {
    if (state?.stronghold && !editingName) {
      setCastleName(state.stronghold.castleName);
    }
  }, [state?.stronghold?.castleName, editingName]);

  const renameMutation = useMutation({
    mutationFn: async (name: string) => {
      await apiRequest("PATCH", "/api/sh/rename", { name });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/state"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/state"] });
      setEditingName(false);
      toast({ title: "Castle Renamed", description: "Your stronghold has been renamed." });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const assignMutation = useMutation({
    mutationFn: async (body: any) => {
      await apiRequest("POST", "/api/sh/assign", body);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/state"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/state"] });
      setAssignDialogOpen(false);
      resetAssignForm();
      toast({ title: "Worker Assigned" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const collectMutation = useMutation({
    mutationFn: async (id: number) => {
      setCollectingId(id);
      const res = await apiRequest("POST", `/api/sh/collect/${id}`);
      return res.json() as Promise<{ success: boolean; restarted: boolean }>;
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/state"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/state"] });
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      if (data.restarted) {
        toast({ title: "Collected & Restarted", description: "Worker is gathering again. Use the X button to stop." });
      } else {
        toast({ title: "Collected!" });
      }
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
    onSettled: () => setCollectingId(null),
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: number) => {
      setCancellingId(id);
      await apiRequest("DELETE", `/api/sh/assign/${id}`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/state"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/state"] });
      toast({ title: "Assignment Cancelled" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
    onSettled: () => setCancellingId(null),
  });

  const buildMutation = useMutation({
    mutationFn: async (buildingTypeId: number) => {
      await apiRequest("POST", "/api/sh/build", { buildingTypeId });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/state"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/state"] });
      setBuildDialogOpen(false);
      setSelectedBuildingTypeId("");
      toast({ title: "Construction Started" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const buildDefenseMutation = useMutation({
    mutationFn: async (body: { defenseTypeId: number; position: string }) => {
      await apiRequest("POST", "/api/sh/defense", body);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/state"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/state"] });
      setDefenseDialogOpen(false);
      setSelectedDefenseTypeId("");
      toast({ title: "Defense Built" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const assignDefenseMutation = useMutation({
    mutationFn: async ({ id, body }: { id: number; body: any }) => {
      await apiRequest("PATCH", `/api/sh/defense/${id}/assign`, body);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/state"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/state"] });
      setDefenseAssignDialog(null);
      toast({ title: "Defenders Assigned" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const resolveSiegeMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("POST", `/api/sh/siege/${id}/resolve`);
      return res.json();
    },
    onSuccess: async (data: any) => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/state"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/state"] });
      const labels: Record<string, string> = {
        flawless: "Flawless Victory!", victory: "Victory!", pyrrhic: "Pyrrhic Victory",
        defeat: "Defeat", catastrophic: "Catastrophic Defeat!",
      };
      toast({
        title: labels[data.outcome] || data.outcome,
        description: `Defense: ${data.totalDefensePower} vs Attack: ${data.attackPower}. +${data.influenceEarned} influence, +${data.goldReward} gold`,
      });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  function resetAssignForm() {
    setAssignWorkerType("villager");
    setAssignCharId("");
    setAssignTaskType("gather");
    setAssignResourceId("");
    setAssignBuildingId("");
  }

  const resourcesByCategory = useMemo(() => {
    if (!state) return {};
    const groups: Record<string, { type: ShResourceType; amount: number }[]> = {};
    for (const rt of state.resourceTypes) {
      const pr = state.resources.find(r => r.resourceTypeId === rt.id);
      const amount = pr ? parseFloat(String(pr.amount)) : 0;
      if (!groups[rt.category]) groups[rt.category] = [];
      groups[rt.category].push({ type: rt, amount });
    }
    return groups;
  }, [state]);

  const currentTier = useMemo(() => {
    if (!state) return null;
    return state.castleTiers.find(t => t.tier === state.stronghold.castleTier) || null;
  }, [state]);

  const totalWorkers = useMemo(() => {
    if (!state) return { total: 0, available: 0 };
    const charCount = state.rosterCharacters.length;
    const availableChars = state.availableCharacters.length;
    return {
      total: state.stronghold.villagersTotal + charCount,
      available: state.stronghold.villagersAvailable + availableChars,
    };
  }, [state]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-stone-950">
        <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
      </div>
    );
  }

  if (!state) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-stone-950 text-stone-400">
        Failed to load stronghold data.
      </div>
    );
  }

  const { stronghold, assignments, buildings, defenses, activeSiege, events,
    resourceTypes, buildingTypes, defenseTypes, rosterCharacters, availableCharacters } = state;

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-stone-950 text-stone-100">
        {activeSiege && activeSiege.status !== "resolved" && (
          <div className="bg-red-950/80 border-b-2 border-red-700 px-4 py-3">
            <div className="max-w-6xl mx-auto flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-6 w-6 text-red-400 animate-pulse" />
                <div>
                  <span className="font-bold text-red-300 text-lg">SIEGE INCOMING!</span>
                  {activeSiege.siegeStartsAt && activeSiege.siegeStartsAt > now && (
                    <span className="ml-3 text-red-400">
                      Arrives in {formatTime(activeSiege.siegeStartsAt - now)}
                    </span>
                  )}
                  {activeSiege.siegeStartsAt && activeSiege.siegeStartsAt <= now && (
                    <span className="ml-3 text-red-400 font-bold">SIEGE IN PROGRESS</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="destructive">Level {activeSiege.siegeLevel}</Badge>
                {activeSiege.siegeStartsAt && activeSiege.siegeStartsAt <= now && (
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => resolveSiegeMutation.mutate(activeSiege.id)}
                    disabled={resolveSiegeMutation.isPending}
                  >
                    {resolveSiegeMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Swords className="h-4 w-4 mr-1" />}
                    Resolve Siege
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="max-w-6xl mx-auto p-4 space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <Link href="/dashboard">
                <Button variant="ghost" size="icon" className="text-stone-400 hover:text-amber-400">
                  <ChevronLeft className="h-5 w-5" />
                </Button>
              </Link>
              <Castle className="h-8 w-8 text-amber-500" />
              {editingName ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={castleName}
                    onChange={(e) => setCastleName(e.target.value)}
                    className="bg-stone-800 border-amber-700 text-amber-100 w-64"
                    maxLength={100}
                  />
                  <Button size="sm" variant="ghost" onClick={() => renameMutation.mutate(castleName)}
                    disabled={renameMutation.isPending}>
                    <Check className="h-4 w-4 text-green-400" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => { setEditingName(false); setCastleName(stronghold.castleName); }}>
                    <X className="h-4 w-4 text-red-400" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold text-amber-100">{stronghold.castleName}</h1>
                  <Button size="icon" variant="ghost" onClick={() => setEditingName(true)}
                    className="text-stone-500 hover:text-amber-400 h-6 w-6">
                    <Pencil className="h-3 w-3" />
                  </Button>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <Tooltip>
                <TooltipTrigger>
                  <Badge className="bg-amber-900/60 text-amber-300 border border-amber-700 px-3 py-1">
                    <Crown className="h-3.5 w-3.5 mr-1" />
                    Tier {stronghold.castleTier}{currentTier ? ` — ${currentTier.name}` : ""}
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>{currentTier?.description || "Castle tier"}</TooltipContent>
              </Tooltip>
              <Badge className="bg-purple-900/60 text-purple-300 border border-purple-700 px-3 py-1">
                <Shield className="h-3.5 w-3.5 mr-1" />
                Influence: {stronghold.influence}
              </Badge>
              <Badge className="bg-red-900/60 text-red-300 border border-red-700 px-3 py-1">
                <Swords className="h-3.5 w-3.5 mr-1" />
                Siege Lvl: {stronghold.siegeLevel}
              </Badge>
              <Badge className="bg-stone-800 text-stone-300 border border-stone-600 px-3 py-1">
                <Users className="h-3.5 w-3.5 mr-1" />
                Workers: {totalWorkers.available}/{totalWorkers.total}
              </Badge>
            </div>
          </div>

          {state?.bannerImageUrl && (
            <div className="w-full rounded-lg overflow-hidden border border-stone-800">
              <img
                src={state.bannerImageUrl}
                alt="Stronghold Banner"
                className="w-full h-auto object-cover max-h-[300px]"
              />
            </div>
          )}

          <Tabs defaultValue="map" className="w-full">
            <TabsList className="bg-stone-900 border border-stone-700 mb-4 h-10">
              <TabsTrigger value="map" className="data-[state=active]:bg-stone-700 data-[state=active]:text-amber-300 text-stone-400 gap-1.5">
                <Map className="h-4 w-4" /> Castle Map
              </TabsTrigger>
              <TabsTrigger value="manage" className="data-[state=active]:bg-stone-700 data-[state=active]:text-amber-300 text-stone-400 gap-1.5">
                <Hammer className="h-4 w-4" /> Manage
              </TabsTrigger>
            </TabsList>

            <TabsContent value="map" className="mt-0">
              <CastleMap
                buildings={buildings}
                buildingTypes={buildingTypes}
                defenses={defenses}
                defenseTypes={defenseTypes}
                castleTier={stronghold.castleTier}
                castleTierName={currentTier?.name ?? `Tier ${stronghold.castleTier}`}
                activeSiege={activeSiege}
              />
            </TabsContent>

            <TabsContent value="manage" className="mt-0 space-y-6">

          <Card className="bg-stone-900/50 border-stone-800">
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm text-stone-400 flex items-center gap-2">
                <Package className="h-4 w-4" /> Resources
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-3">
              {Object.keys(resourcesByCategory).length === 0 ? (
                <p className="text-stone-500 text-sm">No resources discovered yet.</p>
              ) : (
                <div className="space-y-3">
                  {Object.entries(resourcesByCategory).map(([category, items]) => (
                    <div key={category}>
                      <span className="text-xs uppercase tracking-wider text-stone-500 font-semibold">{category}</span>
                      <div className="flex flex-wrap gap-3 mt-1">
                        {items.sort((a, b) => a.type.sortOrder - b.type.sortOrder).map(({ type, amount }) => (
                          <Tooltip key={type.id}>
                            <TooltipTrigger>
                              <div className="flex items-center gap-1.5 bg-stone-800/60 rounded px-2.5 py-1 border border-stone-700/50">
                                <span className="text-amber-400 font-medium text-sm">{Math.floor(amount)}</span>
                                <span className="text-stone-400 text-xs">{type.name}</span>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>{type.description || type.name} (Tier {type.tier})</TooltipContent>
                          </Tooltip>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-amber-200 flex items-center gap-2">
                <Users className="h-5 w-5" /> Active Workers
              </h2>
              <Button size="sm" onClick={() => { resetAssignForm(); setAssignDialogOpen(true); }}
                className="bg-amber-700 hover:bg-amber-600 text-white">
                <Plus className="h-4 w-4 mr-1" /> Assign Worker
              </Button>
            </div>
            {assignments.length === 0 ? (
              <Card className="bg-stone-900/50 border-stone-800">
                <CardContent className="py-6 text-center text-stone-500">
                  No active assignments. Assign workers to gather resources or construct buildings.
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {assignments.map((a) => {
                  const char = a.characterId ? rosterCharacters.find(c => c.id === a.characterId) : null;
                  const workerName = a.isVillager ? "Villager" : (char?.name || "Unknown");
                  const resourceType = a.targetResourceTypeId ? resourceTypes.find(r => r.id === a.targetResourceTypeId) : null;
                  const building = a.targetBuildingId ? buildings.find(b => b.id === a.targetBuildingId) : null;
                  const buildingType = building ? buildingTypes.find(bt => bt.id === building.buildingTypeId) : null;
                  const totalDuration = a.collectableAt - a.startedAt;
                  const elapsed = Math.min(now - a.startedAt, totalDuration);
                  const progress = totalDuration > 0 ? Math.min((elapsed / totalDuration) * 100, 100) : 100;
                  const remaining = Math.max(a.collectableAt - now, 0);
                  const isReady = now >= a.collectableAt;

                  let target = a.taskType;
                  if (a.taskType === "gather" && resourceType) target = `Gathering ${resourceType.name}`;
                  else if (a.taskType === "build" && buildingType) target = `Building ${buildingType.name}`;
                  else if (a.taskType === "defend") target = "Defending";

                  return (
                    <Card key={a.id} className={`bg-stone-900/50 border-stone-800 ${isReady ? "border-green-700/50 ring-1 ring-green-700/30" : ""}`}>
                      <CardContent className="p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {a.isVillager ? (
                              <div className="w-8 h-8 rounded-full bg-stone-700 flex items-center justify-center">
                                <Users className="h-4 w-4 text-stone-400" />
                              </div>
                            ) : char?.portrait ? (
                              <img src={char.portrait} alt={char.name} className="w-8 h-8 rounded-full object-cover border border-amber-700" />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-amber-900 flex items-center justify-center text-amber-300 text-xs font-bold">
                                {workerName[0]}
                              </div>
                            )}
                            <div>
                              <p className="text-sm font-medium text-stone-200">{workerName}</p>
                              <p className="text-xs text-stone-500">{target}</p>
                            </div>
                          </div>
                          <Badge variant="outline" className="text-xs border-stone-700 text-stone-400">{a.taskType}</Badge>
                        </div>
                        <div className="space-y-1">
                          <Progress value={progress}
                            className={`h-2 ${isReady ? "[&>div]:bg-green-500" : "[&>div]:bg-amber-500"}`} />
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-stone-500 flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {isReady ? "Ready!" : formatTime(remaining)}
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          {isReady && (
                            <Button size="sm" className="bg-green-700 hover:bg-green-600 text-white flex-1"
                              onClick={() => collectMutation.mutate(a.id)} disabled={collectingId === a.id}>
                              {collectingId === a.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3 mr-1" />}
                              Collect
                            </Button>
                          )}
                          <Button size="sm" variant="outline" className="border-stone-700 text-stone-400 hover:text-red-400"
                            onClick={() => cancelMutation.mutate(a.id)} disabled={cancellingId === a.id}>
                            {cancellingId === a.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <X className="h-3 w-3" />}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          <Separator className="border-stone-800" />

          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-amber-200 flex items-center gap-2">
                <Hammer className="h-5 w-5" /> Buildings
              </h2>
              <Button size="sm" onClick={() => { setSelectedBuildingTypeId(""); setBuildDialogOpen(true); }}
                className="bg-amber-700 hover:bg-amber-600 text-white">
                <Plus className="h-4 w-4 mr-1" /> Build New
              </Button>
            </div>
            {buildings.length === 0 && buildingTypes.length === 0 ? (
              <Card className="bg-stone-900/50 border-stone-800">
                <CardContent className="py-6 text-center text-stone-500">
                  No buildings available yet.
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {buildings.map((b) => {
                  const bt = buildingTypes.find(t => t.id === b.buildingTypeId);
                  if (!bt) return null;
                  const isConstructing = b.isConstructing && b.constructionEndsAt;
                  let constructProgress = 0;
                  let constructRemaining = 0;
                  if (isConstructing && b.constructionStartedAt && b.constructionEndsAt) {
                    const total = b.constructionEndsAt - b.constructionStartedAt;
                    const elapsed = Math.min(now - b.constructionStartedAt, total);
                    constructProgress = total > 0 ? Math.min((elapsed / total) * 100, 100) : 100;
                    constructRemaining = Math.max(b.constructionEndsAt - now, 0);
                  }
                  const canUpgrade = !b.isConstructing && b.level < bt.maxLevel;

                  return (
                    <Card key={b.id} className={`bg-stone-900/50 border-stone-800 ${isConstructing ? "border-amber-700/40" : ""}`}>
                      <CardContent className="p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-stone-200">{bt.name}</p>
                            <p className="text-xs text-stone-500">{bt.description || bt.category}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs border-stone-700 text-stone-400">{bt.category}</Badge>
                            <Badge className="bg-amber-900/60 text-amber-300 text-xs">Lv {b.level}</Badge>
                          </div>
                        </div>
                        {isConstructing && (
                          <div className="space-y-1">
                            <Progress value={constructProgress} className="h-2 [&>div]:bg-amber-500" />
                            <p className="text-xs text-amber-400 flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {constructRemaining > 0 ? formatTime(constructRemaining) : "Completing..."}
                            </p>
                          </div>
                        )}
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-stone-500">
                            Workers: {bt.workerSlots} slots | Max Lv: {bt.maxLevel}
                          </span>
                          {canUpgrade && (
                            <Button size="sm" variant="outline" className="border-amber-700 text-amber-400 hover:bg-amber-700/20 text-xs h-7"
                              onClick={() => buildMutation.mutate(bt.id)} disabled={buildMutation.isPending}>
                              Upgrade
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          <Separator className="border-stone-800" />

          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-amber-200 flex items-center gap-2">
                <Shield className="h-5 w-5" /> Defenses
              </h2>
              <Button size="sm" onClick={() => { setSelectedDefenseTypeId(""); setDefensePosition("north"); setDefenseDialogOpen(true); }}
                className="bg-amber-700 hover:bg-amber-600 text-white">
                <Plus className="h-4 w-4 mr-1" /> Build Defense
              </Button>
            </div>
            {defenses.length === 0 ? (
              <Card className="bg-stone-900/50 border-stone-800">
                <CardContent className="py-6 text-center text-stone-500">
                  No defenses built. Build defenses to protect against sieges.
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {defenses.map((d) => {
                  const dt = defenseTypes.find(t => t.id === d.defenseTypeId);
                  if (!dt) return null;
                  const assignedChar = d.assignedCharacterId ? rosterCharacters.find(c => c.id === d.assignedCharacterId) : null;
                  const hpPercent = dt.hp > 0 ? (d.currentHp / dt.hp) * 100 : 100;

                  return (
                    <Card key={d.id} className="bg-stone-900/50 border-stone-800">
                      <CardContent className="p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-stone-200">{dt.name}</p>
                            <p className="text-xs text-stone-500">{dt.description || dt.category}</p>
                          </div>
                          <Badge className="bg-stone-800 text-stone-300 text-xs">Lv {d.level}</Badge>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-stone-400">
                          <span className="flex items-center gap-1"><Crosshair className="h-3 w-3 text-red-400" /> DMG: {dt.damage}</span>
                          <span className="flex items-center gap-1"><Heart className="h-3 w-3 text-green-400" /> HP: {d.currentHp}/{dt.hp}</span>
                          <span className="flex items-center gap-1"><MapPin className="h-3 w-3 text-blue-400" /> {d.position}</span>
                        </div>
                        <Progress value={hpPercent} className="h-1.5 [&>div]:bg-green-500" />
                        <div className="flex items-center justify-between">
                          <div className="text-xs text-stone-500">
                            {assignedChar ? (
                              <span className="text-amber-400">{assignedChar.name}</span>
                            ) : d.assignedVillagers > 0 ? (
                              <span>{d.assignedVillagers} villager(s)</span>
                            ) : (
                              <span className="text-stone-600">No operators</span>
                            )}
                            {dt.operatorsNeeded > 0 && <span className="ml-1">(needs {dt.operatorsNeeded})</span>}
                          </div>
                          <Button size="sm" variant="outline" className="border-stone-700 text-stone-400 text-xs h-7"
                            onClick={() => {
                              setDefenseAssignDialog(d.id);
                              setDefenseAssignCharId(d.assignedCharacterId?.toString() || "");
                              setDefenseAssignVillagers(d.assignedVillagers.toString());
                            }}>
                            Assign
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          <Separator className="border-stone-800" />

          <div>
            <h2 className="text-lg font-semibold text-amber-200 flex items-center gap-2 mb-3">
              <ScrollText className="h-5 w-5" /> Event Log
            </h2>
            <Card className="bg-stone-900/50 border-stone-800">
              <ScrollArea className="h-48">
                <CardContent className="p-3 space-y-1">
                  {events.length === 0 ? (
                    <p className="text-stone-500 text-sm text-center py-4">No events yet.</p>
                  ) : (
                    events.map((e) => {
                      const d = new Date(e.timestamp * 1000);
                      const timeStr = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                      return (
                        <div key={e.id} className="flex items-start gap-2 text-sm py-1 border-b border-stone-800/50 last:border-0">
                          <span className="text-stone-600 text-xs min-w-[52px] mt-0.5">{timeStr}</span>
                          <Badge variant="outline" className="text-[10px] border-stone-700 text-stone-500 px-1.5 py-0">{e.eventType}</Badge>
                          <span className="text-stone-300 flex-1">{e.message}</span>
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </ScrollArea>
            </Card>
          </div>

            </TabsContent>
          </Tabs>
        </div>

        <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
          <DialogContent className="bg-stone-900 border-stone-700">
            <DialogHeader>
              <DialogTitle className="text-amber-200">Assign Worker</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-stone-400 mb-1 block">Worker Type</label>
                <Select value={assignWorkerType} onValueChange={(v) => {
                  setAssignWorkerType(v as "villager" | "character");
                  setAssignCharId("");
                }}>
                  <SelectTrigger className="bg-stone-800 border-stone-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-stone-800 border-stone-700">
                    <SelectItem value="villager">Villager ({stronghold.villagersAvailable} available)</SelectItem>
                    <SelectItem value="character">Character ({availableCharacters.length} available)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {assignWorkerType === "character" && (
                <div>
                  <label className="text-sm text-stone-400 mb-1 block">Character</label>
                  <Select value={assignCharId} onValueChange={setAssignCharId}>
                    <SelectTrigger className="bg-stone-800 border-stone-700">
                      <SelectValue placeholder="Select character" />
                    </SelectTrigger>
                    <SelectContent className="bg-stone-800 border-stone-700">
                      {availableCharacters.map(c => (
                        <SelectItem key={c.id} value={c.id.toString()}>{c.name} (Lv {c.level})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div>
                <label className="text-sm text-stone-400 mb-1 block">Task</label>
                <Select value={assignTaskType} onValueChange={(v) => {
                  setAssignTaskType(v);
                  setAssignResourceId("");
                  setAssignBuildingId("");
                }}>
                  <SelectTrigger className="bg-stone-800 border-stone-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-stone-800 border-stone-700">
                    <SelectItem value="gather">Gather Resources</SelectItem>
                    <SelectItem value="build">Assist Construction</SelectItem>
                    <SelectItem value="defend">Defend</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {assignTaskType === "gather" && (
                <div>
                  <label className="text-sm text-stone-400 mb-1 block">Resource</label>
                  <Select value={assignResourceId} onValueChange={setAssignResourceId}>
                    <SelectTrigger className="bg-stone-800 border-stone-700">
                      <SelectValue placeholder="Select resource" />
                    </SelectTrigger>
                    <SelectContent className="bg-stone-800 border-stone-700">
                      {resourceTypes
                        .filter(r => r.requiredCastleTier <= stronghold.castleTier)
                        .sort((a, b) => a.sortOrder - b.sortOrder)
                        .map(r => (
                          <SelectItem key={r.id} value={r.id.toString()}>
                            {r.name} ({formatTime(r.gatherTimeSeconds)}, yields {r.baseYield})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {assignTaskType === "build" && (
                <div>
                  <label className="text-sm text-stone-400 mb-1 block">Building</label>
                  <Select value={assignBuildingId} onValueChange={setAssignBuildingId}>
                    <SelectTrigger className="bg-stone-800 border-stone-700">
                      <SelectValue placeholder="Select building" />
                    </SelectTrigger>
                    <SelectContent className="bg-stone-800 border-stone-700">
                      {buildings.filter(b => b.isConstructing).map(b => {
                        const bt = buildingTypes.find(t => t.id === b.buildingTypeId);
                        return (
                          <SelectItem key={b.id} value={b.id.toString()}>
                            {bt?.name || "Building"} (Under Construction)
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <Button className="w-full bg-amber-700 hover:bg-amber-600"
                disabled={assignMutation.isPending ||
                  (assignWorkerType === "villager" && stronghold.villagersAvailable <= 0) ||
                  (assignWorkerType === "character" && !assignCharId) ||
                  (assignTaskType === "gather" && !assignResourceId) ||
                  (assignTaskType === "build" && !assignBuildingId)}
                onClick={() => {
                  const body: any = { taskType: assignTaskType };
                  if (assignWorkerType === "villager") {
                    body.isVillager = true;
                  } else {
                    body.characterId = parseInt(assignCharId);
                  }
                  if (assignTaskType === "gather") body.targetResourceTypeId = parseInt(assignResourceId);
                  if (assignTaskType === "build") body.targetBuildingId = parseInt(assignBuildingId);
                  assignMutation.mutate(body);
                }}>
                {assignMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Assign
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={buildDialogOpen} onOpenChange={setBuildDialogOpen}>
          <DialogContent className="bg-stone-900 border-stone-700">
            <DialogHeader>
              <DialogTitle className="text-amber-200">Build / Upgrade Structure</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-stone-400 mb-1 block">Building</label>
                <Select value={selectedBuildingTypeId} onValueChange={setSelectedBuildingTypeId}>
                  <SelectTrigger className="bg-stone-800 border-stone-700">
                    <SelectValue placeholder="Select building type" />
                  </SelectTrigger>
                  <SelectContent className="bg-stone-800 border-stone-700">
                    {buildingTypes
                      .filter(bt => bt.requiredCastleTier <= stronghold.castleTier)
                      .sort((a, b) => a.sortOrder - b.sortOrder)
                      .map(bt => {
                        const existing = buildings.find(b => b.buildingTypeId === bt.id);
                        const label = existing
                          ? `${bt.name} (Upgrade Lv ${existing.level} → ${existing.level + 1})`
                          : `${bt.name} (New)`;
                        const disabled = existing?.isConstructing || (existing && existing.level >= bt.maxLevel);
                        return (
                          <SelectItem key={bt.id} value={bt.id.toString()} disabled={disabled}>
                            {label}{disabled ? " (unavailable)" : ""}
                          </SelectItem>
                        );
                      })}
                  </SelectContent>
                </Select>
              </div>
              {selectedBuildingTypeId && (() => {
                const bt = buildingTypes.find(b => b.id === parseInt(selectedBuildingTypeId));
                if (!bt) return null;
                const existing = buildings.find(b => b.buildingTypeId === bt.id);
                const costs = (existing ? bt.upgradeCostsJson : bt.costsJson) as Array<{ resourceSlug: string; amount: number }>;
                return (
                  <div className="space-y-2">
                    <p className="text-sm text-stone-400">{bt.description || "No description"}</p>
                    <p className="text-xs text-stone-500">Build time: {formatTime(bt.buildTimeSeconds)}</p>
                    {Array.isArray(costs) && costs.length > 0 && (
                      <div>
                        <span className="text-xs text-stone-500">Costs:</span>
                        <div className="flex flex-wrap gap-2 mt-1">
                          {costs.map((c, i) => {
                            const rt = resourceTypes.find(r => r.slug === c.resourceSlug);
                            return (
                              <Badge key={i} variant="outline" className="text-xs border-stone-700 text-stone-400">
                                {c.amount} {rt?.name || c.resourceSlug}
                              </Badge>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
              <Button className="w-full bg-amber-700 hover:bg-amber-600"
                disabled={buildMutation.isPending || !selectedBuildingTypeId}
                onClick={() => buildMutation.mutate(parseInt(selectedBuildingTypeId))}>
                {buildMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Hammer className="h-4 w-4 mr-2" />}
                Start Construction
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={defenseDialogOpen} onOpenChange={setDefenseDialogOpen}>
          <DialogContent className="bg-stone-900 border-stone-700">
            <DialogHeader>
              <DialogTitle className="text-amber-200">Build Defense</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-stone-400 mb-1 block">Defense Type</label>
                <Select value={selectedDefenseTypeId} onValueChange={setSelectedDefenseTypeId}>
                  <SelectTrigger className="bg-stone-800 border-stone-700">
                    <SelectValue placeholder="Select defense" />
                  </SelectTrigger>
                  <SelectContent className="bg-stone-800 border-stone-700">
                    {defenseTypes
                      .filter(dt => dt.requiredCastleTier <= stronghold.castleTier)
                      .map(dt => (
                        <SelectItem key={dt.id} value={dt.id.toString()}>
                          {dt.name} (DMG: {dt.damage}, HP: {dt.hp})
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm text-stone-400 mb-1 block">Position</label>
                <Select value={defensePosition} onValueChange={setDefensePosition}>
                  <SelectTrigger className="bg-stone-800 border-stone-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-stone-800 border-stone-700">
                    <SelectItem value="north">North Wall</SelectItem>
                    <SelectItem value="south">South Wall</SelectItem>
                    <SelectItem value="east">East Wall</SelectItem>
                    <SelectItem value="west">West Wall</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {selectedDefenseTypeId && (() => {
                const dt = defenseTypes.find(d => d.id === parseInt(selectedDefenseTypeId));
                if (!dt) return null;
                const costs = dt.costsJson as Array<{ resourceSlug: string; amount: number }>;
                return (
                  <div className="space-y-2">
                    <p className="text-sm text-stone-400">{dt.description || dt.category}</p>
                    {dt.operatorsNeeded > 0 && (
                      <p className="text-xs text-stone-500">Requires {dt.operatorsNeeded} operator(s)</p>
                    )}
                    {Array.isArray(costs) && costs.length > 0 && (
                      <div>
                        <span className="text-xs text-stone-500">Costs:</span>
                        <div className="flex flex-wrap gap-2 mt-1">
                          {costs.map((c, i) => {
                            const rt = resourceTypes.find(r => r.slug === c.resourceSlug);
                            return (
                              <Badge key={i} variant="outline" className="text-xs border-stone-700 text-stone-400">
                                {c.amount} {rt?.name || c.resourceSlug}
                              </Badge>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
              <Button className="w-full bg-amber-700 hover:bg-amber-600"
                disabled={buildDefenseMutation.isPending || !selectedDefenseTypeId}
                onClick={() => buildDefenseMutation.mutate({
                  defenseTypeId: parseInt(selectedDefenseTypeId),
                  position: defensePosition,
                })}>
                {buildDefenseMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Shield className="h-4 w-4 mr-2" />}
                Build Defense
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={defenseAssignDialog !== null} onOpenChange={(open) => { if (!open) setDefenseAssignDialog(null); }}>
          <DialogContent className="bg-stone-900 border-stone-700">
            <DialogHeader>
              <DialogTitle className="text-amber-200">Assign Operators</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-stone-400 mb-1 block">Character (optional)</label>
                <Select value={defenseAssignCharId} onValueChange={setDefenseAssignCharId}>
                  <SelectTrigger className="bg-stone-800 border-stone-700">
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent className="bg-stone-800 border-stone-700">
                    <SelectItem value="none">None</SelectItem>
                    {rosterCharacters.map(c => (
                      <SelectItem key={c.id} value={c.id.toString()}>{c.name} (Lv {c.level})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm text-stone-400 mb-1 block">Villagers</label>
                <Input type="number" min="0" max={stronghold.villagersAvailable}
                  value={defenseAssignVillagers} onChange={(e) => setDefenseAssignVillagers(e.target.value)}
                  className="bg-stone-800 border-stone-700" />
              </div>
              <Button className="w-full bg-amber-700 hover:bg-amber-600"
                disabled={assignDefenseMutation.isPending}
                onClick={() => {
                  if (defenseAssignDialog === null) return;
                  const body: any = {};
                  if (defenseAssignCharId && defenseAssignCharId !== "none") {
                    body.characterId = parseInt(defenseAssignCharId);
                  } else {
                    body.characterId = null;
                  }
                  body.villagerCount = parseInt(defenseAssignVillagers) || 0;
                  assignDefenseMutation.mutate({ id: defenseAssignDialog, body });
                }}>
                {assignDefenseMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Assign Operators
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
