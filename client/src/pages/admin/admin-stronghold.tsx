import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Edit, Loader2, Castle, Save, Sword, Shield, Pickaxe, Settings, Swords, AlertTriangle, XCircle, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { ShResourceType, ShBuildingType, ShCastleTier, ShEnemyFaction, ShDefenseType, ShConfig, Image, CraftingMaterial } from "@shared/schema";
import { Switch } from "@/components/ui/switch";

const RESOURCE_CATEGORIES = ["raw", "refined", "special"];
const BUILDING_CATEGORIES = ["gathering", "refining", "military", "defensive", "support", "special"];
const DEFENSE_CATEGORIES = ["passive", "manned", "consumable"];

function ResourcesTab() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ShResourceType | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [tier, setTier] = useState(1);
  const [category, setCategory] = useState("raw");
  const [gatherTimeSeconds, setGatherTimeSeconds] = useState(300);
  const [baseYield, setBaseYield] = useState(1);
  const [description, setDescription] = useState("");
  const [requiredBuildingSlug, setRequiredBuildingSlug] = useState("");
  const [requiredCastleTier, setRequiredCastleTier] = useState(1);
  const [refinedFromJson, setRefinedFromJson] = useState("[]");
  const [sortOrder, setSortOrder] = useState(0);
  const [active, setActive] = useState(true);
  const [craftingMaterialId, setCraftingMaterialId] = useState<number | null>(null);

  const { data: resources = [], isLoading } = useQuery<ShResourceType[]>({
    queryKey: ["/api/sh/resource-types"],
  });

  const { data: craftingMaterials = [] } = useQuery<CraftingMaterial[]>({
    queryKey: ["/api/crafting-materials"],
  });

  const resetForm = () => {
    setName("");
    setSlug("");
    setTier(1);
    setCategory("raw");
    setGatherTimeSeconds(300);
    setBaseYield(1);
    setDescription("");
    setRequiredBuildingSlug("");
    setRequiredCastleTier(1);
    setRefinedFromJson("[]");
    setSortOrder(0);
    setActive(true);
    setCraftingMaterialId(null);
    setEditing(null);
  };

  const openCreate = () => {
    resetForm();
    setDialogOpen(true);
  };

  const openEdit = (r: ShResourceType) => {
    setEditing(r);
    setName(r.name);
    setSlug(r.slug);
    setTier(r.tier);
    setCategory(r.category);
    setGatherTimeSeconds(r.gatherTimeSeconds);
    setBaseYield(r.baseYield);
    setDescription(r.description || "");
    setRequiredBuildingSlug(r.requiredBuildingSlug || "");
    setRequiredCastleTier(r.requiredCastleTier);
    setRefinedFromJson(JSON.stringify(r.refinedFromJson || [], null, 2));
    setSortOrder(r.sortOrder);
    setActive(r.active);
    setCraftingMaterialId(r.craftingMaterialId ?? null);
    setDialogOpen(true);
  };

  const getPayload = () => {
    let parsed;
    try { parsed = JSON.parse(refinedFromJson); } catch { parsed = []; }
    return {
      name, slug, tier, category, gatherTimeSeconds, baseYield,
      description: description || null,
      requiredBuildingSlug: requiredBuildingSlug || null,
      requiredCastleTier, refinedFromJson: parsed, sortOrder, active,
      craftingMaterialId: craftingMaterialId ?? null,
    };
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/sh/resource-types", getPayload());
      return res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/resource-types"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/resource-types"] });
      toast({ title: "Created", description: "Resource type created" });
      setDialogOpen(false);
      resetForm();
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", `/api/sh/resource-types/${editing!.id}`, getPayload());
      return res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/resource-types"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/resource-types"] });
      toast({ title: "Updated", description: "Resource type updated" });
      setDialogOpen(false);
      resetForm();
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => apiRequest("DELETE", `/api/sh/resource-types/${id}`),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/resource-types"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/resource-types"] });
      toast({ title: "Deleted", description: "Resource type deleted" });
      setDeleteId(null);
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Resource Types</CardTitle>
        <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" />Add Resource</Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Tier</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Gather Time</TableHead>
              <TableHead>Yield</TableHead>
              <TableHead>Castle Tier</TableHead>
              <TableHead>Crafting Material</TableHead>
              <TableHead>Active</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {resources.map((r) => {
              const cm = craftingMaterials.find(m => m.id === r.craftingMaterialId);
              return (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell><code className="text-xs">{r.slug}</code></TableCell>
                <TableCell>{r.tier}</TableCell>
                <TableCell><Badge variant="outline">{r.category}</Badge></TableCell>
                <TableCell>{r.gatherTimeSeconds}s</TableCell>
                <TableCell>{r.baseYield}</TableCell>
                <TableCell>{r.requiredCastleTier}</TableCell>
                <TableCell>
                  {cm ? (
                    <Badge variant="secondary" className="text-xs">{cm.name}</Badge>
                  ) : (
                    <span className="text-muted-foreground text-xs">—</span>
                  )}
                </TableCell>
                <TableCell>{r.active ? <Badge>Active</Badge> : <Badge variant="secondary">Inactive</Badge>}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(r)}><Edit className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteId(r.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            )})}
            {resources.length === 0 && (
              <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground">No resource types yet</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={(o) => { if (!o) { setDialogOpen(false); resetForm(); } }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Resource Type" : "Add Resource Type"}</DialogTitle>
            <DialogDescription>{editing ? "Update resource type details" : "Create a new resource type"}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Slug</Label>
                <Input value={slug} onChange={(e) => setSlug(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Tier</Label>
                <Input type="number" value={tier} onChange={(e) => setTier(parseInt(e.target.value) || 1)} />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {RESOURCE_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Sort Order</Label>
                <Input type="number" value={sortOrder} onChange={(e) => setSortOrder(parseInt(e.target.value) || 0)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Gather Time (seconds)</Label>
                <Input type="number" value={gatherTimeSeconds} onChange={(e) => setGatherTimeSeconds(parseInt(e.target.value) || 0)} />
              </div>
              <div className="space-y-2">
                <Label>Base Yield</Label>
                <Input type="number" value={baseYield} onChange={(e) => setBaseYield(parseInt(e.target.value) || 1)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Required Building Slug</Label>
                <Input value={requiredBuildingSlug} onChange={(e) => setRequiredBuildingSlug(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Required Castle Tier</Label>
                <Input type="number" value={requiredCastleTier} onChange={(e) => setRequiredCastleTier(parseInt(e.target.value) || 1)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Crafting Material</Label>
              <Select
                value={craftingMaterialId ? String(craftingMaterialId) : "none"}
                onValueChange={(v) => setCraftingMaterialId(v === "none" ? null : parseInt(v))}
              >
                <SelectTrigger><SelectValue placeholder="None (no crafting material)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {craftingMaterials.filter(m => !m.recipeId).map(m => (
                    <SelectItem key={m.id} value={String(m.id)}>{m.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">When set, collecting this resource also adds it to the player's Crafting Materials inventory.</p>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Refined From (JSON)</Label>
              <Textarea value={refinedFromJson} onChange={(e) => setRefinedFromJson(e.target.value)} className="font-mono text-sm" rows={3} />
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={active} onCheckedChange={setActive} />
              <Label>Active</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }}>Cancel</Button>
            <Button
              onClick={() => editing ? updateMutation.mutate() : createMutation.mutate()}
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editing ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteId !== null} onOpenChange={(o) => { if (!o) setDeleteId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Resource Type</DialogTitle>
            <DialogDescription>Are you sure? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteId && deleteMutation.mutate(deleteId)} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function BuildingsTab() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ShBuildingType | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("gathering");
  const [tier, setTier] = useState(1);
  const [maxLevel, setMaxLevel] = useState(5);
  const [buildTimeSeconds, setBuildTimeSeconds] = useState(600);
  const [description, setDescription] = useState("");
  const [costsJson, setCostsJson] = useState("[]");
  const [upgradeCostsJson, setUpgradeCostsJson] = useState("[]");
  const [effectsJson, setEffectsJson] = useState("{}");
  const [prerequisitesJson, setPrerequisitesJson] = useState("[]");
  const [workerSlots, setWorkerSlots] = useState(1);
  const [requiredCastleTier, setRequiredCastleTier] = useState(1);
  const [gathersResourceSlug, setGathersResourceSlug] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [active, setActive] = useState(true);

  const { data: buildings = [], isLoading } = useQuery<ShBuildingType[]>({
    queryKey: ["/api/sh/building-types"],
  });

  const resetForm = () => {
    setName(""); setSlug(""); setCategory("gathering"); setTier(1); setMaxLevel(5);
    setBuildTimeSeconds(600); setDescription(""); setCostsJson("[]"); setUpgradeCostsJson("[]");
    setEffectsJson("{}"); setPrerequisitesJson("[]"); setWorkerSlots(1); setRequiredCastleTier(1);
    setGathersResourceSlug(""); setSortOrder(0); setActive(true); setEditing(null);
  };

  const openCreate = () => { resetForm(); setDialogOpen(true); };

  const openEdit = (b: ShBuildingType) => {
    setEditing(b); setName(b.name); setSlug(b.slug); setCategory(b.category); setTier(b.tier);
    setMaxLevel(b.maxLevel); setBuildTimeSeconds(b.buildTimeSeconds); setDescription(b.description || "");
    setCostsJson(JSON.stringify(b.costsJson || [], null, 2));
    setUpgradeCostsJson(JSON.stringify(b.upgradeCostsJson || [], null, 2));
    setEffectsJson(JSON.stringify(b.effectsJson || {}, null, 2));
    setPrerequisitesJson(JSON.stringify(b.prerequisitesJson || [], null, 2));
    setWorkerSlots(b.workerSlots); setRequiredCastleTier(b.requiredCastleTier);
    setGathersResourceSlug(b.gathersResourceSlug || ""); setSortOrder(b.sortOrder); setActive(b.active);
    setDialogOpen(true);
  };

  const getPayload = () => {
    let costs, upgradeCosts, effects, prereqs;
    try { costs = JSON.parse(costsJson); } catch { costs = []; }
    try { upgradeCosts = JSON.parse(upgradeCostsJson); } catch { upgradeCosts = []; }
    try { effects = JSON.parse(effectsJson); } catch { effects = {}; }
    try { prereqs = JSON.parse(prerequisitesJson); } catch { prereqs = []; }
    return {
      name, slug, category, tier, maxLevel, buildTimeSeconds,
      description: description || null,
      costsJson: costs, upgradeCostsJson: upgradeCosts, effectsJson: effects,
      prerequisitesJson: prereqs, workerSlots, requiredCastleTier,
      gathersResourceSlug: gathersResourceSlug || null, sortOrder, active,
    };
  };

  const createMutation = useMutation({
    mutationFn: async () => { const res = await apiRequest("POST", "/api/sh/building-types", getPayload()); return res.json(); },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/building-types"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/building-types"] });
      toast({ title: "Created", description: "Building type created" }); setDialogOpen(false); resetForm();
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async () => { const res = await apiRequest("PATCH", `/api/sh/building-types/${editing!.id}`, getPayload()); return res.json(); },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/building-types"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/building-types"] });
      toast({ title: "Updated", description: "Building type updated" }); setDialogOpen(false); resetForm();
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => apiRequest("DELETE", `/api/sh/building-types/${id}`),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/building-types"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/building-types"] });
      toast({ title: "Deleted", description: "Building type deleted" }); setDeleteId(null);
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Building Types</CardTitle>
        <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" />Add Building</Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Tier</TableHead>
              <TableHead>Max Lvl</TableHead>
              <TableHead>Build Time</TableHead>
              <TableHead>Workers</TableHead>
              <TableHead>Castle Tier</TableHead>
              <TableHead>Active</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {buildings.map((b) => (
              <TableRow key={b.id}>
                <TableCell className="font-medium">{b.name}</TableCell>
                <TableCell><code className="text-xs">{b.slug}</code></TableCell>
                <TableCell><Badge variant="outline">{b.category}</Badge></TableCell>
                <TableCell>{b.tier}</TableCell>
                <TableCell>{b.maxLevel}</TableCell>
                <TableCell>{b.buildTimeSeconds}s</TableCell>
                <TableCell>{b.workerSlots}</TableCell>
                <TableCell>{b.requiredCastleTier}</TableCell>
                <TableCell>{b.active ? <Badge>Active</Badge> : <Badge variant="secondary">Inactive</Badge>}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(b)}><Edit className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteId(b.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {buildings.length === 0 && (
              <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground">No building types yet</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={(o) => { if (!o) { setDialogOpen(false); resetForm(); } }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Building Type" : "Add Building Type"}</DialogTitle>
            <DialogDescription>{editing ? "Update building type details" : "Create a new building type"}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
              <div className="space-y-2"><Label>Slug</Label><Input value={slug} onChange={(e) => setSlug(e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {BUILDING_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>Tier</Label><Input type="number" value={tier} onChange={(e) => setTier(parseInt(e.target.value) || 1)} /></div>
              <div className="space-y-2"><Label>Max Level</Label><Input type="number" value={maxLevel} onChange={(e) => setMaxLevel(parseInt(e.target.value) || 1)} /></div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2"><Label>Build Time (sec)</Label><Input type="number" value={buildTimeSeconds} onChange={(e) => setBuildTimeSeconds(parseInt(e.target.value) || 0)} /></div>
              <div className="space-y-2"><Label>Worker Slots</Label><Input type="number" value={workerSlots} onChange={(e) => setWorkerSlots(parseInt(e.target.value) || 0)} /></div>
              <div className="space-y-2"><Label>Sort Order</Label><Input type="number" value={sortOrder} onChange={(e) => setSortOrder(parseInt(e.target.value) || 0)} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Required Castle Tier</Label><Input type="number" value={requiredCastleTier} onChange={(e) => setRequiredCastleTier(parseInt(e.target.value) || 1)} /></div>
              <div className="space-y-2"><Label>Gathers Resource Slug</Label><Input value={gathersResourceSlug} onChange={(e) => setGathersResourceSlug(e.target.value)} /></div>
            </div>
            <div className="space-y-2"><Label>Description</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} /></div>
            <div className="space-y-2"><Label>Costs (JSON)</Label><Textarea value={costsJson} onChange={(e) => setCostsJson(e.target.value)} className="font-mono text-sm" rows={3} /></div>
            <div className="space-y-2"><Label>Upgrade Costs (JSON)</Label><Textarea value={upgradeCostsJson} onChange={(e) => setUpgradeCostsJson(e.target.value)} className="font-mono text-sm" rows={3} /></div>
            <div className="space-y-2"><Label>Effects (JSON)</Label><Textarea value={effectsJson} onChange={(e) => setEffectsJson(e.target.value)} className="font-mono text-sm" rows={3} /></div>
            <div className="space-y-2"><Label>Prerequisites (JSON)</Label><Textarea value={prerequisitesJson} onChange={(e) => setPrerequisitesJson(e.target.value)} className="font-mono text-sm" rows={3} /></div>
            <div className="flex items-center gap-2"><Switch checked={active} onCheckedChange={setActive} /><Label>Active</Label></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }}>Cancel</Button>
            <Button onClick={() => editing ? updateMutation.mutate() : createMutation.mutate()} disabled={createMutation.isPending || updateMutation.isPending}>
              {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editing ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteId !== null} onOpenChange={(o) => { if (!o) setDeleteId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Building Type</DialogTitle>
            <DialogDescription>Are you sure? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteId && deleteMutation.mutate(deleteId)} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function CastleTiersTab() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ShCastleTier | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const [tierNum, setTierNum] = useState(1);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [workerCap, setWorkerCap] = useState(10);
  const [requirementsJson, setRequirementsJson] = useState("{}");
  const [unlocksJson, setUnlocksJson] = useState("[]");

  const { data: tiers = [], isLoading } = useQuery<ShCastleTier[]>({
    queryKey: ["/api/sh/castle-tiers"],
  });

  const resetForm = () => {
    setTierNum(1); setName(""); setDescription(""); setWorkerCap(10);
    setRequirementsJson("{}"); setUnlocksJson("[]"); setEditing(null);
  };

  const openCreate = () => { resetForm(); setDialogOpen(true); };

  const openEdit = (t: ShCastleTier) => {
    setEditing(t); setTierNum(t.tier); setName(t.name); setDescription(t.description || "");
    setWorkerCap(t.workerCap); setRequirementsJson(JSON.stringify(t.requirementsJson || {}, null, 2));
    setUnlocksJson(JSON.stringify(t.unlocksJson || [], null, 2)); setDialogOpen(true);
  };

  const getPayload = () => {
    let reqs, unlocks;
    try { reqs = JSON.parse(requirementsJson); } catch { reqs = {}; }
    try { unlocks = JSON.parse(unlocksJson); } catch { unlocks = []; }
    return { tier: tierNum, name, description: description || null, workerCap, requirementsJson: reqs, unlocksJson: unlocks };
  };

  const createMutation = useMutation({
    mutationFn: async () => { const res = await apiRequest("POST", "/api/sh/castle-tiers", getPayload()); return res.json(); },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/castle-tiers"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/castle-tiers"] });
      toast({ title: "Created", description: "Castle tier created" }); setDialogOpen(false); resetForm();
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async () => { const res = await apiRequest("PATCH", `/api/sh/castle-tiers/${editing!.id}`, getPayload()); return res.json(); },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/castle-tiers"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/castle-tiers"] });
      toast({ title: "Updated", description: "Castle tier updated" }); setDialogOpen(false); resetForm();
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => apiRequest("DELETE", `/api/sh/castle-tiers/${id}`),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/castle-tiers"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/castle-tiers"] });
      toast({ title: "Deleted", description: "Castle tier deleted" }); setDeleteId(null);
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Castle Tiers</CardTitle>
        <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" />Add Tier</Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tier</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Worker Cap</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tiers.map((t) => (
              <TableRow key={t.id}>
                <TableCell className="font-medium">{t.tier}</TableCell>
                <TableCell>{t.name}</TableCell>
                <TableCell>{t.workerCap}</TableCell>
                <TableCell className="max-w-[200px] truncate">{t.description || "—"}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(t)}><Edit className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteId(t.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {tiers.length === 0 && (
              <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No castle tiers yet</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={(o) => { if (!o) { setDialogOpen(false); resetForm(); } }}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Castle Tier" : "Add Castle Tier"}</DialogTitle>
            <DialogDescription>{editing ? "Update castle tier details" : "Create a new castle tier"}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Tier Number</Label><Input type="number" value={tierNum} onChange={(e) => setTierNum(parseInt(e.target.value) || 1)} /></div>
              <div className="space-y-2"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
            </div>
            <div className="space-y-2"><Label>Worker Cap</Label><Input type="number" value={workerCap} onChange={(e) => setWorkerCap(parseInt(e.target.value) || 1)} /></div>
            <div className="space-y-2"><Label>Description</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} /></div>
            <div className="space-y-2"><Label>Requirements (JSON)</Label><Textarea value={requirementsJson} onChange={(e) => setRequirementsJson(e.target.value)} className="font-mono text-sm" rows={3} /></div>
            <div className="space-y-2"><Label>Unlocks (JSON)</Label><Textarea value={unlocksJson} onChange={(e) => setUnlocksJson(e.target.value)} className="font-mono text-sm" rows={3} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }}>Cancel</Button>
            <Button onClick={() => editing ? updateMutation.mutate() : createMutation.mutate()} disabled={createMutation.isPending || updateMutation.isPending}>
              {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editing ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteId !== null} onOpenChange={(o) => { if (!o) setDeleteId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Castle Tier</DialogTitle>
            <DialogDescription>Are you sure? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteId && deleteMutation.mutate(deleteId)} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function EnemiesTab() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ShEnemyFaction | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [theme, setTheme] = useState("");
  const [minSiegeLevel, setMinSiegeLevel] = useState(1);
  const [maxSiegeLevel, setMaxSiegeLevel] = useState(10);
  const [unitsJson, setUnitsJson] = useState("[]");
  const [bossJson, setBossJson] = useState("null");
  const [lootTableJson, setLootTableJson] = useState("[]");
  const [active, setActive] = useState(true);

  const { data: factions = [], isLoading } = useQuery<ShEnemyFaction[]>({
    queryKey: ["/api/sh/enemy-factions"],
  });

  const resetForm = () => {
    setName(""); setSlug(""); setTheme(""); setMinSiegeLevel(1); setMaxSiegeLevel(10);
    setUnitsJson("[]"); setBossJson("null"); setLootTableJson("[]"); setActive(true); setEditing(null);
  };

  const openCreate = () => { resetForm(); setDialogOpen(true); };

  const openEdit = (f: ShEnemyFaction) => {
    setEditing(f); setName(f.name); setSlug(f.slug); setTheme(f.theme || "");
    setMinSiegeLevel(f.minSiegeLevel); setMaxSiegeLevel(f.maxSiegeLevel);
    setUnitsJson(JSON.stringify(f.unitsJson || [], null, 2));
    setBossJson(JSON.stringify(f.bossJson || null, null, 2));
    setLootTableJson(JSON.stringify(f.lootTableJson || [], null, 2));
    setActive(f.active); setDialogOpen(true);
  };

  const getPayload = () => {
    let units, boss, loot;
    try { units = JSON.parse(unitsJson); } catch { units = []; }
    try { boss = JSON.parse(bossJson); } catch { boss = null; }
    try { loot = JSON.parse(lootTableJson); } catch { loot = []; }
    return {
      name, slug, theme: theme || null, minSiegeLevel, maxSiegeLevel,
      unitsJson: units, bossJson: boss, lootTableJson: loot, active,
    };
  };

  const createMutation = useMutation({
    mutationFn: async () => { const res = await apiRequest("POST", "/api/sh/enemy-factions", getPayload()); return res.json(); },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/enemy-factions"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/enemy-factions"] });
      toast({ title: "Created", description: "Enemy faction created" }); setDialogOpen(false); resetForm();
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async () => { const res = await apiRequest("PATCH", `/api/sh/enemy-factions/${editing!.id}`, getPayload()); return res.json(); },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/enemy-factions"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/enemy-factions"] });
      toast({ title: "Updated", description: "Enemy faction updated" }); setDialogOpen(false); resetForm();
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => apiRequest("DELETE", `/api/sh/enemy-factions/${id}`),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/enemy-factions"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/enemy-factions"] });
      toast({ title: "Deleted", description: "Enemy faction deleted" }); setDeleteId(null);
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Enemy Factions</CardTitle>
        <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" />Add Faction</Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Theme</TableHead>
              <TableHead>Siege Levels</TableHead>
              <TableHead>Active</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {factions.map((f) => (
              <TableRow key={f.id}>
                <TableCell className="font-medium">{f.name}</TableCell>
                <TableCell><code className="text-xs">{f.slug}</code></TableCell>
                <TableCell>{f.theme || "—"}</TableCell>
                <TableCell>{f.minSiegeLevel}–{f.maxSiegeLevel}</TableCell>
                <TableCell>{f.active ? <Badge>Active</Badge> : <Badge variant="secondary">Inactive</Badge>}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(f)}><Edit className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteId(f.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {factions.length === 0 && (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No enemy factions yet</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={(o) => { if (!o) { setDialogOpen(false); resetForm(); } }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Enemy Faction" : "Add Enemy Faction"}</DialogTitle>
            <DialogDescription>{editing ? "Update enemy faction details" : "Create a new enemy faction"}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
              <div className="space-y-2"><Label>Slug</Label><Input value={slug} onChange={(e) => setSlug(e.target.value)} /></div>
            </div>
            <div className="space-y-2"><Label>Theme</Label><Input value={theme} onChange={(e) => setTheme(e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Min Siege Level</Label><Input type="number" value={minSiegeLevel} onChange={(e) => setMinSiegeLevel(parseInt(e.target.value) || 1)} /></div>
              <div className="space-y-2"><Label>Max Siege Level</Label><Input type="number" value={maxSiegeLevel} onChange={(e) => setMaxSiegeLevel(parseInt(e.target.value) || 1)} /></div>
            </div>
            <div className="space-y-2"><Label>Units (JSON)</Label><Textarea value={unitsJson} onChange={(e) => setUnitsJson(e.target.value)} className="font-mono text-sm" rows={4} /></div>
            <div className="space-y-2"><Label>Boss (JSON)</Label><Textarea value={bossJson} onChange={(e) => setBossJson(e.target.value)} className="font-mono text-sm" rows={3} /></div>
            <div className="space-y-2"><Label>Loot Table (JSON)</Label><Textarea value={lootTableJson} onChange={(e) => setLootTableJson(e.target.value)} className="font-mono text-sm" rows={3} /></div>
            <div className="flex items-center gap-2"><Switch checked={active} onCheckedChange={setActive} /><Label>Active</Label></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }}>Cancel</Button>
            <Button onClick={() => editing ? updateMutation.mutate() : createMutation.mutate()} disabled={createMutation.isPending || updateMutation.isPending}>
              {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editing ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteId !== null} onOpenChange={(o) => { if (!o) setDeleteId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Enemy Faction</DialogTitle>
            <DialogDescription>Are you sure? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteId && deleteMutation.mutate(deleteId)} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function DefensesTab() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ShDefenseType | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("passive");
  const [tier, setTier] = useState(1);
  const [damage, setDamage] = useState(0);
  const [hp, setHp] = useState(100);
  const [operatorsNeeded, setOperatorsNeeded] = useState(0);
  const [description, setDescription] = useState("");
  const [effectsJson, setEffectsJson] = useState("{}");
  const [costsJson, setCostsJson] = useState("[]");
  const [requiredCastleTier, setRequiredCastleTier] = useState(1);
  const [active, setActive] = useState(true);

  const { data: defenses = [], isLoading } = useQuery<ShDefenseType[]>({
    queryKey: ["/api/sh/defense-types"],
  });

  const resetForm = () => {
    setName(""); setSlug(""); setCategory("passive"); setTier(1); setDamage(0); setHp(100);
    setOperatorsNeeded(0); setDescription(""); setEffectsJson("{}"); setCostsJson("[]");
    setRequiredCastleTier(1); setActive(true); setEditing(null);
  };

  const openCreate = () => { resetForm(); setDialogOpen(true); };

  const openEdit = (d: ShDefenseType) => {
    setEditing(d); setName(d.name); setSlug(d.slug); setCategory(d.category); setTier(d.tier);
    setDamage(d.damage); setHp(d.hp); setOperatorsNeeded(d.operatorsNeeded);
    setDescription(d.description || ""); setEffectsJson(JSON.stringify(d.effectsJson || {}, null, 2));
    setCostsJson(JSON.stringify(d.costsJson || [], null, 2)); setRequiredCastleTier(d.requiredCastleTier);
    setActive(d.active); setDialogOpen(true);
  };

  const getPayload = () => {
    let effects, costs;
    try { effects = JSON.parse(effectsJson); } catch { effects = {}; }
    try { costs = JSON.parse(costsJson); } catch { costs = []; }
    return {
      name, slug, category, tier, damage, hp, operatorsNeeded,
      description: description || null, effectsJson: effects, costsJson: costs,
      requiredCastleTier, active,
    };
  };

  const createMutation = useMutation({
    mutationFn: async () => { const res = await apiRequest("POST", "/api/sh/defense-types", getPayload()); return res.json(); },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/defense-types"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/defense-types"] });
      toast({ title: "Created", description: "Defense type created" }); setDialogOpen(false); resetForm();
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async () => { const res = await apiRequest("PATCH", `/api/sh/defense-types/${editing!.id}`, getPayload()); return res.json(); },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/defense-types"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/defense-types"] });
      toast({ title: "Updated", description: "Defense type updated" }); setDialogOpen(false); resetForm();
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => apiRequest("DELETE", `/api/sh/defense-types/${id}`),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/defense-types"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/defense-types"] });
      toast({ title: "Deleted", description: "Defense type deleted" }); setDeleteId(null);
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Defense Types</CardTitle>
        <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" />Add Defense</Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Tier</TableHead>
              <TableHead>Damage</TableHead>
              <TableHead>HP</TableHead>
              <TableHead>Operators</TableHead>
              <TableHead>Castle Tier</TableHead>
              <TableHead>Active</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {defenses.map((d) => (
              <TableRow key={d.id}>
                <TableCell className="font-medium">{d.name}</TableCell>
                <TableCell><code className="text-xs">{d.slug}</code></TableCell>
                <TableCell><Badge variant="outline">{d.category}</Badge></TableCell>
                <TableCell>{d.tier}</TableCell>
                <TableCell>{d.damage}</TableCell>
                <TableCell>{d.hp}</TableCell>
                <TableCell>{d.operatorsNeeded}</TableCell>
                <TableCell>{d.requiredCastleTier}</TableCell>
                <TableCell>{d.active ? <Badge>Active</Badge> : <Badge variant="secondary">Inactive</Badge>}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(d)}><Edit className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteId(d.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {defenses.length === 0 && (
              <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground">No defense types yet</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={(o) => { if (!o) { setDialogOpen(false); resetForm(); } }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Defense Type" : "Add Defense Type"}</DialogTitle>
            <DialogDescription>{editing ? "Update defense type details" : "Create a new defense type"}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
              <div className="space-y-2"><Label>Slug</Label><Input value={slug} onChange={(e) => setSlug(e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {DEFENSE_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>Tier</Label><Input type="number" value={tier} onChange={(e) => setTier(parseInt(e.target.value) || 1)} /></div>
              <div className="space-y-2"><Label>Required Castle Tier</Label><Input type="number" value={requiredCastleTier} onChange={(e) => setRequiredCastleTier(parseInt(e.target.value) || 1)} /></div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2"><Label>Damage</Label><Input type="number" value={damage} onChange={(e) => setDamage(parseInt(e.target.value) || 0)} /></div>
              <div className="space-y-2"><Label>HP</Label><Input type="number" value={hp} onChange={(e) => setHp(parseInt(e.target.value) || 0)} /></div>
              <div className="space-y-2"><Label>Operators Needed</Label><Input type="number" value={operatorsNeeded} onChange={(e) => setOperatorsNeeded(parseInt(e.target.value) || 0)} /></div>
            </div>
            <div className="space-y-2"><Label>Description</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} /></div>
            <div className="space-y-2"><Label>Effects (JSON)</Label><Textarea value={effectsJson} onChange={(e) => setEffectsJson(e.target.value)} className="font-mono text-sm" rows={3} /></div>
            <div className="space-y-2"><Label>Costs (JSON)</Label><Textarea value={costsJson} onChange={(e) => setCostsJson(e.target.value)} className="font-mono text-sm" rows={3} /></div>
            <div className="flex items-center gap-2"><Switch checked={active} onCheckedChange={setActive} /><Label>Active</Label></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }}>Cancel</Button>
            <Button onClick={() => editing ? updateMutation.mutate() : createMutation.mutate()} disabled={createMutation.isPending || updateMutation.isPending}>
              {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editing ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteId !== null} onOpenChange={(o) => { if (!o) setDeleteId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Defense Type</DialogTitle>
            <DialogDescription>Are you sure? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteId && deleteMutation.mutate(deleteId)} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function ConfigTab() {
  const { toast } = useToast();
  const { data: config, isLoading } = useQuery<ShConfig>({
    queryKey: ["/api/sh/config"],
  });
  const { data: images = [] } = useQuery<Image[]>({
    queryKey: ["/api/images"],
  });

  const [siegeWarningMinutes, setSiegeWarningMinutes] = useState(480);
  const [siegeIntervalHours, setSiegeIntervalHours] = useState(48);
  const [baseVillagerArrivalMinutes, setBaseVillagerArrivalMinutes] = useState(480);
  const [maxIdleCollectHours, setMaxIdleCollectHours] = useState(8);
  const [characterStatMultiplier, setCharacterStatMultiplier] = useState("0.05");
  const [gatherSpeedBonusPerStr, setGatherSpeedBonusPerStr] = useState("0.010");
  const [buildSpeedBonusPerInt, setBuildSpeedBonusPerInt] = useState("0.010");
  const [defenseBonusPerCon, setDefenseBonusPerCon] = useState("0.010");
  const [siegeXpPerLevel, setSiegeXpPerLevel] = useState(100);
  const [bannerImageId, setBannerImageId] = useState<number | null>(null);
  const [imagePickerOpen, setImagePickerOpen] = useState(false);
  const [initialized, setInitialized] = useState(false);

  if (config && !initialized) {
    setSiegeWarningMinutes(config.siegeWarningMinutes);
    setSiegeIntervalHours(config.siegeIntervalHours);
    setBaseVillagerArrivalMinutes(config.baseVillagerArrivalMinutes);
    setMaxIdleCollectHours(config.maxIdleCollectHours);
    setCharacterStatMultiplier(config.characterStatMultiplier);
    setGatherSpeedBonusPerStr(config.gatherSpeedBonusPerStr);
    setBuildSpeedBonusPerInt(config.buildSpeedBonusPerInt);
    setDefenseBonusPerCon(config.defenseBonusPerCon);
    setSiegeXpPerLevel(config.siegeXpPerLevel);
    setBannerImageId(config.bannerImageId ?? null);
    setInitialized(true);
  }

  const selectedImage = images.find(i => i.id === bannerImageId);

  const updateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", "/api/sh/config", {
        siegeWarningMinutes, siegeIntervalHours, baseVillagerArrivalMinutes,
        maxIdleCollectHours, characterStatMultiplier, gatherSpeedBonusPerStr,
        buildSpeedBonusPerInt, defenseBonusPerCon, siegeXpPerLevel,
        bannerImageId,
      });
      return res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/config"] });
      await queryClient.refetchQueries({ queryKey: ["/api/sh/config"] });
      toast({ title: "Saved", description: "Stronghold config updated" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  return (
    <>
    <Card>
      <CardHeader>
        <CardTitle>Global Stronghold Configuration</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-6">
          <div className="space-y-3">
            <Label className="text-base font-semibold">Stronghold Banner Image</Label>
            <p className="text-xs text-muted-foreground">
              Recommended: 1200 x 300px (4:1 ratio). This image displays as a wide banner between the header and resources on the player's Stronghold page.
            </p>
            <div className="flex items-center gap-4">
              {selectedImage ? (
                <div className="relative border rounded-lg overflow-hidden w-full max-w-md">
                  <img src={selectedImage.imageData} alt={selectedImage.name} className="w-full h-40 object-cover" />
                  <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-3 py-1.5">
                    <span className="text-sm text-white">{selectedImage.name}</span>
                  </div>
                </div>
              ) : (
                <div className="border border-dashed rounded-lg flex items-center justify-center w-full max-w-md h-40 text-muted-foreground text-sm">
                  No banner image selected
                </div>
              )}
              <div className="flex flex-col gap-2">
                <Button variant="outline" size="sm" onClick={() => setImagePickerOpen(true)}>
                  {selectedImage ? "Change Image" : "Choose Image"}
                </Button>
                {selectedImage && (
                  <Button variant="ghost" size="sm" className="text-red-500" onClick={() => setBannerImageId(null)}>
                    Remove
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Siege Warning Minutes</Label>
              <Input type="number" value={siegeWarningMinutes} onChange={(e) => setSiegeWarningMinutes(parseInt(e.target.value) || 0)} />
            </div>
            <div className="space-y-2">
              <Label>Siege Interval Hours</Label>
              <Input type="number" value={siegeIntervalHours} onChange={(e) => setSiegeIntervalHours(parseInt(e.target.value) || 0)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Base Villager Arrival (min)</Label>
              <Input type="number" value={baseVillagerArrivalMinutes} onChange={(e) => setBaseVillagerArrivalMinutes(parseInt(e.target.value) || 0)} />
            </div>
            <div className="space-y-2">
              <Label>Max Idle Collect Hours</Label>
              <Input type="number" value={maxIdleCollectHours} onChange={(e) => setMaxIdleCollectHours(parseInt(e.target.value) || 0)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Character Stat Multiplier</Label>
              <Input value={characterStatMultiplier} onChange={(e) => setCharacterStatMultiplier(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Siege XP per Level</Label>
              <Input type="number" value={siegeXpPerLevel} onChange={(e) => setSiegeXpPerLevel(parseInt(e.target.value) || 0)} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Gather Speed Bonus / STR</Label>
              <Input value={gatherSpeedBonusPerStr} onChange={(e) => setGatherSpeedBonusPerStr(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Build Speed Bonus / INT</Label>
              <Input value={buildSpeedBonusPerInt} onChange={(e) => setBuildSpeedBonusPerInt(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Defense Bonus / CON</Label>
              <Input value={defenseBonusPerCon} onChange={(e) => setDefenseBonusPerCon(e.target.value)} />
            </div>
          </div>
          <Button onClick={() => updateMutation.mutate()} disabled={updateMutation.isPending} className="w-fit">
            {updateMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Configuration
          </Button>
        </div>
      </CardContent>
    </Card>

    <Dialog open={imagePickerOpen} onOpenChange={setImagePickerOpen}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>Choose Banner Image</DialogTitle>
          <DialogDescription>
            Select an image from the gallery. Recommended dimensions: 1200 x 300px (4:1 wide banner ratio).
          </DialogDescription>
        </DialogHeader>
        <div className="overflow-y-auto max-h-[60vh]">
          {images.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground">No images available. Please upload images in the Images Manager first.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-4">
              {images.map((image) => (
                <Card
                  key={image.id}
                  className={`overflow-hidden cursor-pointer transition-all hover:ring-2 hover:ring-primary ${
                    bannerImageId === image.id ? 'ring-2 ring-primary' : ''
                  }`}
                  onClick={() => { setBannerImageId(image.id); setImagePickerOpen(false); }}
                >
                  <div className="aspect-video relative bg-muted">
                    <img src={image.imageData} alt={image.name} className="w-full h-full object-cover" />
                  </div>
                  <CardContent className="p-3">
                    <h3 className="font-medium truncate text-sm">{image.name}</h3>
                    <Badge variant="secondary" className="mt-1 text-xs">{image.category}</Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}

function TriggerSiegePanel() {
  const { toast } = useToast();
  const [targetUserId, setTargetUserId] = useState<string>("");

  const { data: users, isLoading: usersLoading } = useQuery<Array<{ id: number; username: string; email: string }>>({
    queryKey: ["/api/admin/users-list"],
  });

  const { data: playerStrongholds } = useQuery<Array<{ userId: number; castleTier: number; siegeLevel: number; castleName: string }>>({
    queryKey: ["/api/sh/admin/strongholds"],
  });

  const triggerMutation = useMutation({
    mutationFn: async (userId: number) => {
      const res = await apiRequest("POST", "/api/sh/siege/trigger", { userId });
      return res.json();
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/admin/sieges/pending"] });
      toast({
        title: "Siege Triggered",
        description: `Siege created for user ${targetUserId}. Enemy: ${data.enemyFactionId ? 'Faction #' + data.enemyFactionId : 'Unknown'}. Warning phase active.`,
      });
      setTargetUserId("");
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const strongholdMap = new Map((playerStrongholds || []).map(s => [s.userId, s]));

  const usersWithStrongholds = (users || []).filter(u => strongholdMap.has(u.id));

  return (
    <Card className="border-amber-200 bg-amber-50/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-amber-900">
          <Swords className="h-5 w-5" />
          Trigger Siege
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <p className="text-sm text-amber-800">
            Manually trigger a siege against a player's stronghold. The siege will enter a warning phase before resolving.
          </p>
          <div className="flex items-end gap-3">
            <div className="space-y-2 flex-1">
              <Label>Target Player</Label>
              <Select value={targetUserId} onValueChange={setTargetUserId}>
                <SelectTrigger>
                  <SelectValue placeholder={usersLoading ? "Loading players..." : "Select a player"} />
                </SelectTrigger>
                <SelectContent>
                  {usersWithStrongholds.map((user) => {
                    const sh = strongholdMap.get(user.id);
                    return (
                      <SelectItem key={user.id} value={String(user.id)}>
                        {user.username} — Tier {sh?.castleTier || 1}, Siege Lv {sh?.siegeLevel || 0} ({sh?.castleName || "Unnamed"})
                      </SelectItem>
                    );
                  })}
                  {usersWithStrongholds.length === 0 && !usersLoading && (
                    <div className="px-2 py-1.5 text-sm text-muted-foreground">No players with strongholds found</div>
                  )}
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={() => targetUserId && triggerMutation.mutate(Number(targetUserId))}
              disabled={!targetUserId || triggerMutation.isPending}
              variant="destructive"
              className="bg-amber-700 hover:bg-amber-800"
            >
              {triggerMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <AlertTriangle className="h-4 w-4 mr-2" />}
              Trigger Siege
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function PendingSiegesPanel() {
  const { toast } = useToast();

  const { data: pendingSieges = [], isLoading } = useQuery<Array<{
    id: number; userId: number; enemyFactionId: number | null; siegeLevel: number;
    status: string; warningStartedAt: number | null; siegeStartsAt: number | null;
  }>>({
    queryKey: ["/api/sh/admin/sieges/pending"],
    refetchInterval: 15000,
  });

  const { data: users = [] } = useQuery<Array<{ id: number; username: string }>>({
    queryKey: ["/api/admin/users-list"],
  });

  const { data: factions = [] } = useQuery<Array<{ id: number; name: string }>>({
    queryKey: ["/api/sh/enemy-factions"],
  });

  const cancelMutation = useMutation({
    mutationFn: async (siegeId: number) => {
      const res = await apiRequest("POST", `/api/sh/admin/siege/${siegeId}/cancel`);
      return res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/sh/admin/sieges/pending"] });
      toast({ title: "Siege Cancelled", description: "The siege has been called off." });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const userMap = new Map(users.map(u => [u.id, u.username]));
  const factionMap = new Map(factions.map(f => [f.id, f.name]));

  const formatCountdown = (targetEpoch: number) => {
    const diff = targetEpoch - Math.floor(Date.now() / 1000);
    if (diff <= 0) return "Imminent!";
    const h = Math.floor(diff / 3600);
    const m = Math.floor((diff % 3600) / 60);
    const s = diff % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m ${s}s`;
  };

  if (isLoading) return <div className="flex justify-center p-4"><Loader2 className="h-6 w-6 animate-spin" /></div>;

  return (
    <Card className="border-purple-200 bg-purple-50/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-purple-900">
          <Clock className="h-5 w-5" />
          Pending Sieges ({pendingSieges.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {pendingSieges.length === 0 ? (
          <p className="text-sm text-muted-foreground">No pending sieges.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Player</TableHead>
                <TableHead>Enemy</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Starts In</TableHead>
                <TableHead className="w-[80px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pendingSieges.map((siege) => (
                <TableRow key={siege.id}>
                  <TableCell className="font-medium">{userMap.get(siege.userId) || `User #${siege.userId}`}</TableCell>
                  <TableCell>{siege.enemyFactionId ? (factionMap.get(siege.enemyFactionId) || `Faction #${siege.enemyFactionId}`) : "—"}</TableCell>
                  <TableCell>{siege.siegeLevel}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={siege.status === "warning" ? "border-amber-500 text-amber-700 bg-amber-50" : "border-red-500 text-red-700 bg-red-50"}>
                      {siege.status === "warning" ? "Warning" : "Active"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-purple-700 font-mono text-sm">
                    {siege.siegeStartsAt ? formatCountdown(siege.siegeStartsAt) : "—"}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600 hover:text-red-800 hover:bg-red-50"
                      onClick={() => cancelMutation.mutate(siege.id)}
                      disabled={cancelMutation.isPending}
                    >
                      {cancelMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

export default function AdminStrongholdPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Castle className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold font-medieval">Stronghold V2</h1>
          <p className="text-muted-foreground">Manage castle builder resources, buildings, defenses, enemies, and configuration</p>
        </div>
      </div>

      <Tabs defaultValue="resources" className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="resources"><Pickaxe className="h-4 w-4 mr-1" />Resources</TabsTrigger>
          <TabsTrigger value="buildings"><Castle className="h-4 w-4 mr-1" />Buildings</TabsTrigger>
          <TabsTrigger value="tiers"><Castle className="h-4 w-4 mr-1" />Castle Tiers</TabsTrigger>
          <TabsTrigger value="enemies"><Sword className="h-4 w-4 mr-1" />Enemies</TabsTrigger>
          <TabsTrigger value="defenses"><Shield className="h-4 w-4 mr-1" />Defenses</TabsTrigger>
          <TabsTrigger value="config"><Settings className="h-4 w-4 mr-1" />Config</TabsTrigger>
        </TabsList>

        <TabsContent value="resources"><ResourcesTab /></TabsContent>
        <TabsContent value="buildings"><BuildingsTab /></TabsContent>
        <TabsContent value="tiers"><CastleTiersTab /></TabsContent>
        <TabsContent value="enemies"><EnemiesTab /></TabsContent>
        <TabsContent value="defenses"><DefensesTab /></TabsContent>
        <TabsContent value="config"><div className="space-y-6"><ConfigTab /><TriggerSiegePanel /><PendingSiegesPanel /></div></TabsContent>
      </Tabs>
    </div>
  );
}