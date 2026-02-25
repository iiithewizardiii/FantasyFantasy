import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import {
  Fish,
  Anchor,
  Target,
  Star,
  Plus,
  Edit,
  Trash2,
  Coins,
  Zap,
  Settings,
  Save,
  Waves,
  ScrollText,
  Image as ImageIcon,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  Check,
  X
} from "lucide-react";
import { ImageSelector } from "@/components/ImageSelector";
import type { PoolConfig, PoolRod, PoolBait, PoolGear, PoolFish, PoolQuestTemplate, InsertPoolRod, InsertPoolBait, InsertPoolGear, InsertPoolFish, InsertPoolQuestTemplate, LootTable } from "@shared/schema";

const RARITIES = ["common", "uncommon", "rare", "epic", "legendary", "radiant"] as const;

const RARITY_COLORS: Record<string, string> = {
  common: "bg-gray-500",
  uncommon: "bg-green-500",
  rare: "bg-blue-500",
  epic: "bg-purple-500",
  legendary: "bg-orange-500",
  radiant: "bg-pink-500 animate-pulse",
};

type SortDirection = 'asc' | 'desc' | null;

function SortIcon({ field, sortField, sortDirection }: { field: string; sortField: string | null; sortDirection: SortDirection }) {
  if (sortField !== field) return <ChevronsUpDown className="h-4 w-4 ml-1" />;
  if (sortDirection === 'asc') return <ChevronUp className="h-4 w-4 ml-1" />;
  return <ChevronDown className="h-4 w-4 ml-1" />;
}

function useSorting<T>(items: T[] | undefined, getSortValue: (item: T, field: string) => string | number) {
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);

  const handleSort = (field: string) => {
    if (sortField === field) {
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else if (sortDirection === 'desc') {
        setSortField(null);
        setSortDirection(null);
      } else {
        setSortDirection('asc');
      }
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedItems = useMemo(() => {
    if (!items || !sortField || !sortDirection) return items ?? [];
    
    return [...items].sort((a, b) => {
      const aVal = getSortValue(a, sortField);
      const bVal = getSortValue(b, sortField);
      
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      
      const aStr = String(aVal).toLowerCase();
      const bStr = String(bVal).toLowerCase();
      if (aStr < bStr) return sortDirection === 'asc' ? -1 : 1;
      if (aStr > bStr) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [items, sortField, sortDirection, getSortValue]);

  return { sortedItems, sortField, sortDirection, handleSort };
}

export function AdminPoolConfig() {
  const { toast } = useToast();
  const [formData, setFormData] = useState<Partial<PoolConfig>>({});

  const { data: config, isLoading } = useQuery<PoolConfig>({
    queryKey: ["/api/pool/config"],
  });

  const { data: lootTables = [] } = useQuery<LootTable[]>({
    queryKey: ["/api/loot-tables"],
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<PoolConfig>) => {
      return await apiRequest("PUT", "/api/pool/config", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/config"] });
      toast({ title: "Configuration saved!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  const currentConfig = { ...config, ...formData };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" data-testid="page-pool-config">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-medieval text-primary flex items-center gap-3">
            <Settings className="h-8 w-8" />
            Pool Configuration
          </h1>
          <p className="text-muted-foreground mt-1">Configure fishing mechanics and probabilities</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Base Probabilities</CardTitle>
              <CardDescription>Set the base weight for each catch type. Weights are whole numbers on the same scale as equipment bonuses — the effective % is each weight divided by the total of all weights.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="baseFishChance">Fish Chance</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="baseFishChance"
                    type="number"
                    step="1"
                    min="0"
                    max="1000"
                    value={formData.baseFishChance ?? config?.baseFishChance ?? 50}
                    onChange={(e) => setFormData({ ...formData, baseFishChance: parseFloat(e.target.value) })}
                    data-testid="input-base-fish-chance"
                  />
                  <span className="text-muted-foreground">weight</span>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="baseGoldChance">Gold Chance</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="baseGoldChance"
                    type="number"
                    step="1"
                    min="0"
                    max="1000"
                    value={formData.baseGoldChance ?? config?.baseGoldChance ?? 25}
                    onChange={(e) => setFormData({ ...formData, baseGoldChance: parseFloat(e.target.value) })}
                    data-testid="input-base-gold-chance"
                  />
                  <span className="text-muted-foreground">weight</span>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="baseXpChance">XP Chance</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="baseXpChance"
                    type="number"
                    step="1"
                    min="0"
                    max="1000"
                    value={formData.baseXpChance ?? config?.baseXpChance ?? 15}
                    onChange={(e) => setFormData({ ...formData, baseXpChance: parseFloat(e.target.value) })}
                    data-testid="input-base-xp-chance"
                  />
                  <span className="text-muted-foreground">weight</span>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="baseGearChance">Gear Chance</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="baseGearChance"
                    type="number"
                    step="1"
                    min="0"
                    max="1000"
                    value={formData.baseGearChance ?? config?.baseGearChance ?? 10}
                    onChange={(e) => setFormData({ ...formData, baseGearChance: parseFloat(e.target.value) })}
                    data-testid="input-base-gear-chance"
                  />
                  <span className="text-muted-foreground">weight</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Rewards & Limits</CardTitle>
              <CardDescription>Configure reward amounts and limits</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="minGoldReward">Min Gold</Label>
                  <Input
                    id="minGoldReward"
                    type="number"
                    value={formData.minGoldReward ?? config?.minGoldReward ?? 5}
                    onChange={(e) => setFormData({ ...formData, minGoldReward: parseInt(e.target.value) })}
                    data-testid="input-min-gold"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="maxGoldReward">Max Gold</Label>
                  <Input
                    id="maxGoldReward"
                    type="number"
                    value={formData.maxGoldReward ?? config?.maxGoldReward ?? 50}
                    onChange={(e) => setFormData({ ...formData, maxGoldReward: parseInt(e.target.value) })}
                    data-testid="input-max-gold"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="minXpReward">Min XP</Label>
                  <Input
                    id="minXpReward"
                    type="number"
                    value={formData.minXpReward ?? config?.minXpReward ?? 10}
                    onChange={(e) => setFormData({ ...formData, minXpReward: parseInt(e.target.value) })}
                    data-testid="input-min-xp"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="maxXpReward">Max XP</Label>
                  <Input
                    id="maxXpReward"
                    type="number"
                    value={formData.maxXpReward ?? config?.maxXpReward ?? 100}
                    onChange={(e) => setFormData({ ...formData, maxXpReward: parseInt(e.target.value) })}
                    data-testid="input-max-xp"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="xpPerCast">XP Per Cast</Label>
                <Input
                  id="xpPerCast"
                  type="number"
                  value={formData.xpPerCast ?? config?.xpPerCast ?? 5}
                  onChange={(e) => setFormData({ ...formData, xpPerCast: parseInt(e.target.value) })}
                  data-testid="input-xp-per-cast"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="maxGearSlots">Max Gear Slots</Label>
                <Input
                  id="maxGearSlots"
                  type="number"
                  value={formData.maxGearSlots ?? config?.maxGearSlots ?? 3}
                  onChange={(e) => setFormData({ ...formData, maxGearSlots: parseInt(e.target.value) })}
                  data-testid="input-max-gear-slots"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pity System</CardTitle>
              <CardDescription>Configure gear pity mechanics</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="pityThreshold">Pity Threshold</Label>
                <Input
                  id="pityThreshold"
                  type="number"
                  value={formData.pityThreshold ?? config?.pityThreshold ?? 50}
                  onChange={(e) => setFormData({ ...formData, pityThreshold: parseInt(e.target.value) })}
                  data-testid="input-pity-threshold"
                />
                <p className="text-xs text-muted-foreground">Casts without gear before pity bonus starts</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="pityBonusPerCast">Pity Bonus Per Cast</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="pityBonusPerCast"
                    type="number"
                    step="0.001"
                    value={formData.pityBonusPerCast ?? config?.pityBonusPerCast ?? 0.01}
                    onChange={(e) => setFormData({ ...formData, pityBonusPerCast: parseFloat(e.target.value) })}
                    data-testid="input-pity-bonus"
                  />
                  <span className="text-muted-foreground">(+{((formData.pityBonusPerCast ?? config?.pityBonusPerCast ?? 0.01) * 100).toFixed(1)}% per cast)</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Starting Resources</CardTitle>
              <CardDescription>Initial resources for new players</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="startingGold">Starting Gold</Label>
                <Input
                  id="startingGold"
                  type="number"
                  value={formData.startingGold ?? config?.startingGold ?? 100}
                  onChange={(e) => setFormData({ ...formData, startingGold: parseInt(e.target.value) })}
                  data-testid="input-starting-gold"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="startingBait">Starting Bait</Label>
                <Input
                  id="startingBait"
                  type="number"
                  value={formData.startingBait ?? config?.startingBait ?? 10}
                  onChange={(e) => setFormData({ ...formData, startingBait: parseInt(e.target.value) })}
                  data-testid="input-starting-bait"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ScrollText className="h-5 w-5" />
                Loot Table Assignments
              </CardTitle>
              <CardDescription>Assign Loot Tables to Fish and Gear catch outcomes. When a player catches Fish or Gear, a reward will be rolled from the assigned Loot Table and added to their Collection.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="fishLootTableId">Fish Loot Table</Label>
                  <Select
                    value={String(formData.fishLootTableId ?? (config as any)?.fishLootTableId ?? "")}
                    onValueChange={(value) => setFormData({ ...formData, fishLootTableId: value === "none" ? 0 : parseInt(value) } as any)}
                  >
                    <SelectTrigger data-testid="select-fish-loot-table">
                      <SelectValue placeholder="Select a Loot Table..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None (use default fish system)</SelectItem>
                      {lootTables.filter(lt => lt.isActive).map(lt => (
                        <SelectItem key={lt.id} value={String(lt.id)}>{lt.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    When Fish is caught, a reward from this Loot Table will be rolled and added to the player's Collection.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gearLootTableId">Gear Loot Table</Label>
                  <Select
                    value={String(formData.gearLootTableId ?? (config as any)?.gearLootTableId ?? "")}
                    onValueChange={(value) => setFormData({ ...formData, gearLootTableId: value === "none" ? 0 : parseInt(value) } as any)}
                  >
                    <SelectTrigger data-testid="select-gear-loot-table">
                      <SelectValue placeholder="Select a Loot Table..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None (use default gear system)</SelectItem>
                      {lootTables.filter(lt => lt.isActive).map(lt => (
                        <SelectItem key={lt.id} value={String(lt.id)}>{lt.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    When Gear is caught, a reward from this Loot Table will be rolled and added to the player's Collection.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5" />
                Pool Appearance
              </CardTitle>
              <CardDescription>Configure the visual appearance of The Pool</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ImageSelector
                value={formData.poolBackgroundUrl ?? config?.poolBackgroundUrl ?? ""}
                onChange={(imageData) => setFormData({ ...formData, poolBackgroundUrl: imageData })}
                label="Pool Background Image"
                category="Location"
                allowUpload={true}
                useImageRef={true}
              />
              <p className="text-xs text-muted-foreground">
                This image will be displayed as the background of The Pool fishing interface. Supports GIF animations.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="mt-6 flex justify-end">
          <Button type="submit" disabled={updateMutation.isPending} data-testid="button-save-config">
            <Save className="h-4 w-4 mr-2" />
            {updateMutation.isPending ? "Saving..." : "Save Configuration"}
          </Button>
        </div>
      </form>
    </div>
  );
}

export function AdminPoolFish() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingFish, setEditingFish] = useState<PoolFish | null>(null);
  const [formData, setFormData] = useState<Partial<InsertPoolFish>>({});

  const { data: fish, isLoading } = useQuery<PoolFish[]>({
    queryKey: ["/api/pool/admin/fish"],
  });

  const getFishSortValue = (f: PoolFish, field: string): string | number => {
    switch (field) {
      case 'name': return f.name;
      case 'description': return f.description ?? '';
      case 'rarity': return f.rarity;
      case 'baseValue': return f.baseValue;
      case 'xpReward': return f.xpReward;
      case 'weight': return f.weight;
      case 'isActive': return f.isActive ? 1 : 0;
      default: return '';
    }
  };

  const { sortedItems: sortedFish, sortField, sortDirection, handleSort } = useSorting(fish, getFishSortValue);

  const createMutation = useMutation({
    mutationFn: async (data: InsertPoolFish) => {
      return await apiRequest("POST", "/api/pool/fish", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/admin/fish"] });
      setIsDialogOpen(false);
      setFormData({});
      toast({ title: "Fish created!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertPoolFish> }) => {
      return await apiRequest("PATCH", `/api/pool/fish/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/admin/fish"] });
      setIsDialogOpen(false);
      setEditingFish(null);
      setFormData({});
      toast({ title: "Fish updated!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/pool/fish/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/admin/fish"] });
      toast({ title: "Fish deleted!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingFish) {
      updateMutation.mutate({ id: editingFish.id, data: formData });
    } else {
      createMutation.mutate(formData as InsertPoolFish);
    }
  };

  const openEditDialog = (f: PoolFish) => {
    setEditingFish(f);
    setFormData({
      name: f.name,
      description: f.description,
      rarity: f.rarity,
      baseValue: f.baseValue,
      xpReward: f.xpReward,
      weight: f.weight,
      isActive: f.isActive,
    });
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingFish(null);
    setFormData({
      name: "",
      description: "",
      rarity: "common",
      baseValue: 10,
      xpReward: 5,
      weight: 100,
      isActive: true,
    });
    setIsDialogOpen(true);
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" data-testid="page-pool-fish">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-medieval text-primary flex items-center gap-3">
            <Fish className="h-8 w-8" />
            Fish Management
          </h1>
          <p className="text-muted-foreground mt-1">Manage fish species and their properties</p>
        </div>
        <Button onClick={openCreateDialog} data-testid="button-create-fish">
          <Plus className="h-4 w-4 mr-2" />
          Add Fish
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort('name')}>
                <div className="flex items-center">Name<SortIcon field="name" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort('description')}>
                <div className="flex items-center">Description<SortIcon field="description" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort('rarity')}>
                <div className="flex items-center">Rarity<SortIcon field="rarity" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-right" onClick={() => handleSort('baseValue')}>
                <div className="flex items-center justify-end">Value<SortIcon field="baseValue" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-right" onClick={() => handleSort('xpReward')}>
                <div className="flex items-center justify-end">XP<SortIcon field="xpReward" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-right" onClick={() => handleSort('weight')}>
                <div className="flex items-center justify-end">Weight<SortIcon field="weight" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-center" onClick={() => handleSort('isActive')}>
                <div className="flex items-center justify-center">Active<SortIcon field="isActive" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="w-[100px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedFish.map((f) => (
              <TableRow key={f.id} className={!f.isActive ? "opacity-50" : ""} data-testid={`row-fish-${f.id}`}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    <Fish className="h-4 w-4 text-muted-foreground" />
                    {f.name}
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground max-w-[200px] truncate">{f.description || '-'}</TableCell>
                <TableCell><Badge className={RARITY_COLORS[f.rarity]}>{f.rarity}</Badge></TableCell>
                <TableCell className="text-right"><span className="flex items-center justify-end gap-1"><Coins className="h-3 w-3" />{f.baseValue}</span></TableCell>
                <TableCell className="text-right"><span className="flex items-center justify-end gap-1"><Zap className="h-3 w-3" />{f.xpReward}</span></TableCell>
                <TableCell className="text-right">{f.weight}</TableCell>
                <TableCell className="text-center">{f.isActive ? <Check className="h-4 w-4 mx-auto text-green-500" /> : <X className="h-4 w-4 mx-auto text-red-500" />}</TableCell>
                <TableCell className="text-right">
                  <div className="flex gap-1 justify-end">
                    <Button variant="ghost" size="icon" onClick={() => openEditDialog(f)} data-testid={`button-edit-fish-${f.id}`}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" data-testid={`button-delete-fish-${f.id}`}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete {f.name}?</AlertDialogTitle>
                          <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteMutation.mutate(f.id)}>Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingFish ? "Edit Fish" : "Add Fish"}</DialogTitle>
            <DialogDescription>Configure fish properties</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name ?? ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                data-testid="input-fish-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description ?? ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                data-testid="input-fish-description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rarity">Rarity</Label>
              <Select
                value={formData.rarity ?? "common"}
                onValueChange={(value) => setFormData({ ...formData, rarity: value })}
              >
                <SelectTrigger data-testid="select-fish-rarity">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RARITIES.map((r) => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="baseValue">Value</Label>
                <Input
                  id="baseValue"
                  type="number"
                  value={formData.baseValue ?? 10}
                  onChange={(e) => setFormData({ ...formData, baseValue: parseInt(e.target.value) })}
                  data-testid="input-fish-value"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="xpReward">XP</Label>
                <Input
                  id="xpReward"
                  type="number"
                  value={formData.xpReward ?? 5}
                  onChange={(e) => setFormData({ ...formData, xpReward: parseInt(e.target.value) })}
                  data-testid="input-fish-xp"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="weight">Weight</Label>
                <Input
                  id="weight"
                  type="number"
                  value={formData.weight ?? 100}
                  onChange={(e) => setFormData({ ...formData, weight: parseInt(e.target.value) })}
                  data-testid="input-fish-weight"
                />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                checked={formData.isActive ?? true}
                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                data-testid="switch-fish-active"
              />
              <Label htmlFor="isActive">Active</Label>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-fish">
                {(createMutation.isPending || updateMutation.isPending) ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function AdminPoolRods() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRod, setEditingRod] = useState<PoolRod | null>(null);
  const [formData, setFormData] = useState<Partial<InsertPoolRod>>({});

  const { data: rods, isLoading } = useQuery<PoolRod[]>({
    queryKey: ["/api/pool/admin/rods"],
  });

  const getRodSortValue = (rod: PoolRod, field: string): string | number => {
    switch (field) {
      case 'name': return rod.name;
      case 'description': return rod.description ?? '';
      case 'rarity': return rod.rarity;
      case 'price': return rod.price;
      case 'fishBonus': return rod.fishBonus;
      case 'goldBonus': return rod.goldBonus;
      case 'xpBonus': return rod.xpBonus;
      case 'gearBonus': return rod.gearBonus;
      case 'isActive': return rod.isActive ? 1 : 0;
      default: return '';
    }
  };

  const { sortedItems: sortedRods, sortField, sortDirection, handleSort } = useSorting(rods, getRodSortValue);

  const createMutation = useMutation({
    mutationFn: async (data: InsertPoolRod) => {
      return await apiRequest("POST", "/api/pool/rods", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/admin/rods"] });
      setIsDialogOpen(false);
      setFormData({});
      toast({ title: "Rod created!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertPoolRod> }) => {
      return await apiRequest("PATCH", `/api/pool/rods/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/admin/rods"] });
      setIsDialogOpen(false);
      setEditingRod(null);
      setFormData({});
      toast({ title: "Rod updated!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/pool/rods/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/admin/rods"] });
      toast({ title: "Rod deleted!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingRod) {
      updateMutation.mutate({ id: editingRod.id, data: formData });
    } else {
      createMutation.mutate(formData as InsertPoolRod);
    }
  };

  const openEditDialog = (rod: PoolRod) => {
    setEditingRod(rod);
    setFormData({
      name: rod.name,
      description: rod.description,
      rarity: rod.rarity,
      price: rod.price,
      fishBonus: rod.fishBonus,
      goldBonus: rod.goldBonus,
      xpBonus: rod.xpBonus,
      gearBonus: rod.gearBonus,
      isActive: rod.isActive,
    });
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingRod(null);
    setFormData({
      name: "",
      description: "",
      rarity: "common",
      price: 100,
      fishBonus: 0,
      goldBonus: 0,
      xpBonus: 0,
      gearBonus: 0,
      isActive: true,
    });
    setIsDialogOpen(true);
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" data-testid="page-pool-rods">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-medieval text-primary flex items-center gap-3">
            <Anchor className="h-8 w-8" />
            Rods Management
          </h1>
          <p className="text-muted-foreground mt-1">Manage fishing rods and their bonuses</p>
        </div>
        <Button onClick={openCreateDialog} data-testid="button-create-rod">
          <Plus className="h-4 w-4 mr-2" />
          Add Rod
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort('name')}>
                <div className="flex items-center">Name<SortIcon field="name" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort('rarity')}>
                <div className="flex items-center">Rarity<SortIcon field="rarity" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-right" onClick={() => handleSort('price')}>
                <div className="flex items-center justify-end">Price<SortIcon field="price" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-right" onClick={() => handleSort('fishBonus')}>
                <div className="flex items-center justify-end">Fish<SortIcon field="fishBonus" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-right" onClick={() => handleSort('goldBonus')}>
                <div className="flex items-center justify-end">Gold<SortIcon field="goldBonus" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-right" onClick={() => handleSort('xpBonus')}>
                <div className="flex items-center justify-end">XP<SortIcon field="xpBonus" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-right" onClick={() => handleSort('gearBonus')}>
                <div className="flex items-center justify-end">Gear<SortIcon field="gearBonus" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-center" onClick={() => handleSort('isActive')}>
                <div className="flex items-center justify-center">Active<SortIcon field="isActive" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="w-[100px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedRods.map((rod) => (
              <TableRow key={rod.id} className={!rod.isActive ? "opacity-50" : ""} data-testid={`row-rod-${rod.id}`}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    <Anchor className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <div>{rod.name}</div>
                      <div className="text-xs text-muted-foreground truncate max-w-[150px]">{rod.description || '-'}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell><Badge className={RARITY_COLORS[rod.rarity]}>{rod.rarity}</Badge></TableCell>
                <TableCell className="text-right"><span className="flex items-center justify-end gap-1"><Coins className="h-3 w-3" />{rod.price}</span></TableCell>
                <TableCell className="text-right">{rod.fishBonus > 0 ? `+${rod.fishBonus}%` : '-'}</TableCell>
                <TableCell className="text-right">{rod.goldBonus > 0 ? `+${rod.goldBonus}%` : '-'}</TableCell>
                <TableCell className="text-right">{rod.xpBonus > 0 ? `+${rod.xpBonus}%` : '-'}</TableCell>
                <TableCell className="text-right">{rod.gearBonus > 0 ? `+${rod.gearBonus}%` : '-'}</TableCell>
                <TableCell className="text-center">{rod.isActive ? <Check className="h-4 w-4 mx-auto text-green-500" /> : <X className="h-4 w-4 mx-auto text-red-500" />}</TableCell>
                <TableCell className="text-right">
                  <div className="flex gap-1 justify-end">
                    <Button variant="ghost" size="icon" onClick={() => openEditDialog(rod)} data-testid={`button-edit-rod-${rod.id}`}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" data-testid={`button-delete-rod-${rod.id}`}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete {rod.name}?</AlertDialogTitle>
                          <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteMutation.mutate(rod.id)}>Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingRod ? "Edit Rod" : "Add Rod"}</DialogTitle>
            <DialogDescription>Configure rod properties and bonuses</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name ?? ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                data-testid="input-rod-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description ?? ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                data-testid="input-rod-description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="rarity">Rarity</Label>
                <Select
                  value={formData.rarity ?? "common"}
                  onValueChange={(value) => setFormData({ ...formData, rarity: value })}
                >
                  <SelectTrigger data-testid="select-rod-rarity">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RARITIES.map((r) => (
                      <SelectItem key={r} value={r}>{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Price</Label>
                <Input
                  id="price"
                  type="number"
                  value={formData.price ?? 100}
                  onChange={(e) => setFormData({ ...formData, price: parseInt(e.target.value) })}
                  data-testid="input-rod-price"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fishBonus">Fish Bonus %</Label>
                <Input
                  id="fishBonus"
                  type="number"
                  value={formData.fishBonus ?? 0}
                  onChange={(e) => setFormData({ ...formData, fishBonus: parseInt(e.target.value) })}
                  data-testid="input-rod-fish-bonus"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="goldBonus">Gold Bonus %</Label>
                <Input
                  id="goldBonus"
                  type="number"
                  value={formData.goldBonus ?? 0}
                  onChange={(e) => setFormData({ ...formData, goldBonus: parseInt(e.target.value) })}
                  data-testid="input-rod-gold-bonus"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="xpBonus">XP Bonus %</Label>
                <Input
                  id="xpBonus"
                  type="number"
                  value={formData.xpBonus ?? 0}
                  onChange={(e) => setFormData({ ...formData, xpBonus: parseInt(e.target.value) })}
                  data-testid="input-rod-xp-bonus"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gearBonus">Gear Bonus %</Label>
                <Input
                  id="gearBonus"
                  type="number"
                  value={formData.gearBonus ?? 0}
                  onChange={(e) => setFormData({ ...formData, gearBonus: parseInt(e.target.value) })}
                  data-testid="input-rod-gear-bonus"
                />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                checked={formData.isActive ?? true}
                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                data-testid="switch-rod-active"
              />
              <Label htmlFor="isActive">Active</Label>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-rod">
                {(createMutation.isPending || updateMutation.isPending) ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function AdminPoolBaits() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBait, setEditingBait] = useState<PoolBait | null>(null);
  const [formData, setFormData] = useState<Partial<InsertPoolBait>>({});

  const { data: baits, isLoading } = useQuery<PoolBait[]>({
    queryKey: ["/api/pool/admin/baits"],
  });

  const getBaitSortValue = (bait: PoolBait, field: string): string | number => {
    switch (field) {
      case 'name': return bait.name;
      case 'description': return bait.description ?? '';
      case 'rarity': return bait.rarity;
      case 'price': return bait.price;
      case 'fishBonus': return bait.fishBonus;
      case 'goldBonus': return bait.goldBonus;
      case 'xpBonus': return bait.xpBonus;
      case 'gearBonus': return bait.gearBonus;
      case 'isActive': return bait.isActive ? 1 : 0;
      default: return '';
    }
  };

  const { sortedItems: sortedBaits, sortField, sortDirection, handleSort } = useSorting(baits, getBaitSortValue);

  const createMutation = useMutation({
    mutationFn: async (data: InsertPoolBait) => {
      return await apiRequest("POST", "/api/pool/baits", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/admin/baits"] });
      setIsDialogOpen(false);
      setFormData({});
      toast({ title: "Bait created!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertPoolBait> }) => {
      return await apiRequest("PATCH", `/api/pool/baits/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/admin/baits"] });
      setIsDialogOpen(false);
      setEditingBait(null);
      setFormData({});
      toast({ title: "Bait updated!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/pool/baits/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/admin/baits"] });
      toast({ title: "Bait deleted!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingBait) {
      updateMutation.mutate({ id: editingBait.id, data: formData });
    } else {
      createMutation.mutate(formData as InsertPoolBait);
    }
  };

  const openEditDialog = (bait: PoolBait) => {
    setEditingBait(bait);
    setFormData({
      name: bait.name,
      description: bait.description,
      rarity: bait.rarity,
      price: bait.price,
      fishBonus: bait.fishBonus,
      goldBonus: bait.goldBonus,
      xpBonus: bait.xpBonus,
      gearBonus: bait.gearBonus,
      isActive: bait.isActive,
    });
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingBait(null);
    setFormData({
      name: "",
      description: "",
      rarity: "common",
      price: 5,
      fishBonus: 0,
      goldBonus: 0,
      xpBonus: 0,
      gearBonus: 0,
      isActive: true,
    });
    setIsDialogOpen(true);
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" data-testid="page-pool-baits">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-medieval text-primary flex items-center gap-3">
            <Target className="h-8 w-8" />
            Baits Management
          </h1>
          <p className="text-muted-foreground mt-1">Manage bait types and their bonuses</p>
        </div>
        <Button onClick={openCreateDialog} data-testid="button-create-bait">
          <Plus className="h-4 w-4 mr-2" />
          Add Bait
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort('name')}>
                <div className="flex items-center">Name<SortIcon field="name" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort('rarity')}>
                <div className="flex items-center">Rarity<SortIcon field="rarity" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-right" onClick={() => handleSort('price')}>
                <div className="flex items-center justify-end">Price<SortIcon field="price" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-right" onClick={() => handleSort('fishBonus')}>
                <div className="flex items-center justify-end">Fish<SortIcon field="fishBonus" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-right" onClick={() => handleSort('goldBonus')}>
                <div className="flex items-center justify-end">Gold<SortIcon field="goldBonus" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-right" onClick={() => handleSort('xpBonus')}>
                <div className="flex items-center justify-end">XP<SortIcon field="xpBonus" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-right" onClick={() => handleSort('gearBonus')}>
                <div className="flex items-center justify-end">Gear<SortIcon field="gearBonus" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-center" onClick={() => handleSort('isActive')}>
                <div className="flex items-center justify-center">Active<SortIcon field="isActive" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="w-[100px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedBaits.map((bait) => (
              <TableRow key={bait.id} className={!bait.isActive ? "opacity-50" : ""} data-testid={`row-bait-${bait.id}`}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <div>{bait.name}</div>
                      <div className="text-xs text-muted-foreground truncate max-w-[150px]">{bait.description || '-'}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell><Badge className={RARITY_COLORS[bait.rarity]}>{bait.rarity}</Badge></TableCell>
                <TableCell className="text-right"><span className="flex items-center justify-end gap-1"><Coins className="h-3 w-3" />{bait.price}</span></TableCell>
                <TableCell className="text-right">{bait.fishBonus > 0 ? `+${bait.fishBonus}%` : '-'}</TableCell>
                <TableCell className="text-right">{bait.goldBonus > 0 ? `+${bait.goldBonus}%` : '-'}</TableCell>
                <TableCell className="text-right">{bait.xpBonus > 0 ? `+${bait.xpBonus}%` : '-'}</TableCell>
                <TableCell className="text-right">{bait.gearBonus > 0 ? `+${bait.gearBonus}%` : '-'}</TableCell>
                <TableCell className="text-center">{bait.isActive ? <Check className="h-4 w-4 mx-auto text-green-500" /> : <X className="h-4 w-4 mx-auto text-red-500" />}</TableCell>
                <TableCell className="text-right">
                  <div className="flex gap-1 justify-end">
                    <Button variant="ghost" size="icon" onClick={() => openEditDialog(bait)} data-testid={`button-edit-bait-${bait.id}`}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" data-testid={`button-delete-bait-${bait.id}`}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete {bait.name}?</AlertDialogTitle>
                          <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteMutation.mutate(bait.id)}>Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingBait ? "Edit Bait" : "Add Bait"}</DialogTitle>
            <DialogDescription>Configure bait properties and bonuses</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name ?? ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                data-testid="input-bait-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description ?? ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                data-testid="input-bait-description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="rarity">Rarity</Label>
                <Select
                  value={formData.rarity ?? "common"}
                  onValueChange={(value) => setFormData({ ...formData, rarity: value })}
                >
                  <SelectTrigger data-testid="select-bait-rarity">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RARITIES.map((r) => (
                      <SelectItem key={r} value={r}>{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Price/Unit</Label>
                <Input
                  id="price"
                  type="number"
                  value={formData.price ?? 5}
                  onChange={(e) => setFormData({ ...formData, price: parseInt(e.target.value) })}
                  data-testid="input-bait-price"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fishBonus">Fish Bonus %</Label>
                <Input
                  id="fishBonus"
                  type="number"
                  value={formData.fishBonus ?? 0}
                  onChange={(e) => setFormData({ ...formData, fishBonus: parseInt(e.target.value) })}
                  data-testid="input-bait-fish-bonus"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="goldBonus">Gold Bonus %</Label>
                <Input
                  id="goldBonus"
                  type="number"
                  value={formData.goldBonus ?? 0}
                  onChange={(e) => setFormData({ ...formData, goldBonus: parseInt(e.target.value) })}
                  data-testid="input-bait-gold-bonus"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="xpBonus">XP Bonus %</Label>
                <Input
                  id="xpBonus"
                  type="number"
                  value={formData.xpBonus ?? 0}
                  onChange={(e) => setFormData({ ...formData, xpBonus: parseInt(e.target.value) })}
                  data-testid="input-bait-xp-bonus"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gearBonus">Gear Bonus %</Label>
                <Input
                  id="gearBonus"
                  type="number"
                  value={formData.gearBonus ?? 0}
                  onChange={(e) => setFormData({ ...formData, gearBonus: parseInt(e.target.value) })}
                  data-testid="input-bait-gear-bonus"
                />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                checked={formData.isActive ?? true}
                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                data-testid="switch-bait-active"
              />
              <Label htmlFor="isActive">Active</Label>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-bait">
                {(createMutation.isPending || updateMutation.isPending) ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function AdminPoolGear() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingGear, setEditingGear] = useState<PoolGear | null>(null);
  const [formData, setFormData] = useState<Partial<InsertPoolGear>>({});

  const { data: gear, isLoading } = useQuery<PoolGear[]>({
    queryKey: ["/api/pool/admin/gear"],
  });

  const getGearSortValue = (g: PoolGear, field: string): string | number => {
    switch (field) {
      case 'name': return g.name;
      case 'description': return g.description ?? '';
      case 'rarity': return g.rarity;
      case 'dropWeight': return g.dropWeight;
      case 'fishBonus': return g.fishBonus;
      case 'goldBonus': return g.goldBonus;
      case 'xpBonus': return g.xpBonus;
      case 'gearBonus': return g.gearBonus;
      case 'isActive': return g.isActive ? 1 : 0;
      default: return '';
    }
  };

  const { sortedItems: sortedGear, sortField, sortDirection, handleSort } = useSorting(gear, getGearSortValue);

  const createMutation = useMutation({
    mutationFn: async (data: InsertPoolGear) => {
      return await apiRequest("POST", "/api/pool/gear", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/admin/gear"] });
      setIsDialogOpen(false);
      setFormData({});
      toast({ title: "Gear created!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertPoolGear> }) => {
      return await apiRequest("PATCH", `/api/pool/gear/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/admin/gear"] });
      setIsDialogOpen(false);
      setEditingGear(null);
      setFormData({});
      toast({ title: "Gear updated!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/pool/gear/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/admin/gear"] });
      toast({ title: "Gear deleted!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingGear) {
      updateMutation.mutate({ id: editingGear.id, data: formData });
    } else {
      createMutation.mutate(formData as InsertPoolGear);
    }
  };

  const openEditDialog = (g: PoolGear) => {
    setEditingGear(g);
    setFormData({
      name: g.name,
      description: g.description,
      rarity: g.rarity,
      fishBonus: g.fishBonus,
      goldBonus: g.goldBonus,
      xpBonus: g.xpBonus,
      gearBonus: g.gearBonus,
      dropWeight: g.dropWeight,
      isActive: g.isActive,
    });
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingGear(null);
    setFormData({
      name: "",
      description: "",
      rarity: "rare",
      fishBonus: 0,
      goldBonus: 0,
      xpBonus: 0,
      gearBonus: 0,
      dropWeight: 100,
      isActive: true,
    });
    setIsDialogOpen(true);
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" data-testid="page-pool-gear">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-medieval text-primary flex items-center gap-3">
            <Star className="h-8 w-8" />
            Gear Management
          </h1>
          <p className="text-muted-foreground mt-1">Manage gear drops and their bonuses</p>
        </div>
        <Button onClick={openCreateDialog} data-testid="button-create-gear">
          <Plus className="h-4 w-4 mr-2" />
          Add Gear
        </Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort('name')}>
                <div className="flex items-center">Name<SortIcon field="name" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50" onClick={() => handleSort('rarity')}>
                <div className="flex items-center">Rarity<SortIcon field="rarity" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-right" onClick={() => handleSort('dropWeight')}>
                <div className="flex items-center justify-end">Weight<SortIcon field="dropWeight" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-right" onClick={() => handleSort('fishBonus')}>
                <div className="flex items-center justify-end">Fish<SortIcon field="fishBonus" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-right" onClick={() => handleSort('goldBonus')}>
                <div className="flex items-center justify-end">Gold<SortIcon field="goldBonus" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-right" onClick={() => handleSort('xpBonus')}>
                <div className="flex items-center justify-end">XP<SortIcon field="xpBonus" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-right" onClick={() => handleSort('gearBonus')}>
                <div className="flex items-center justify-end">Gear<SortIcon field="gearBonus" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="cursor-pointer hover:bg-muted/50 text-center" onClick={() => handleSort('isActive')}>
                <div className="flex items-center justify-center">Active<SortIcon field="isActive" sortField={sortField} sortDirection={sortDirection} /></div>
              </TableHead>
              <TableHead className="w-[100px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedGear.map((g) => (
              <TableRow key={g.id} className={!g.isActive ? "opacity-50" : ""} data-testid={`row-gear-${g.id}`}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    <Star className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <div>{g.name}</div>
                      <div className="text-xs text-muted-foreground truncate max-w-[150px]">{g.description || '-'}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell><Badge className={RARITY_COLORS[g.rarity]}>{g.rarity}</Badge></TableCell>
                <TableCell className="text-right">{g.dropWeight}</TableCell>
                <TableCell className="text-right">{g.fishBonus > 0 ? `+${g.fishBonus}%` : '-'}</TableCell>
                <TableCell className="text-right">{g.goldBonus > 0 ? `+${g.goldBonus}%` : '-'}</TableCell>
                <TableCell className="text-right">{g.xpBonus > 0 ? `+${g.xpBonus}%` : '-'}</TableCell>
                <TableCell className="text-right">{g.gearBonus > 0 ? `+${g.gearBonus}%` : '-'}</TableCell>
                <TableCell className="text-center">{g.isActive ? <Check className="h-4 w-4 mx-auto text-green-500" /> : <X className="h-4 w-4 mx-auto text-red-500" />}</TableCell>
                <TableCell className="text-right">
                  <div className="flex gap-1 justify-end">
                    <Button variant="ghost" size="icon" onClick={() => openEditDialog(g)} data-testid={`button-edit-gear-${g.id}`}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" data-testid={`button-delete-gear-${g.id}`}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete {g.name}?</AlertDialogTitle>
                          <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteMutation.mutate(g.id)}>Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingGear ? "Edit Gear" : "Add Gear"}</DialogTitle>
            <DialogDescription>Configure gear properties and bonuses</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name ?? ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                data-testid="input-gear-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description ?? ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                data-testid="input-gear-description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="rarity">Rarity</Label>
                <Select
                  value={formData.rarity ?? "rare"}
                  onValueChange={(value) => setFormData({ ...formData, rarity: value })}
                >
                  <SelectTrigger data-testid="select-gear-rarity">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RARITIES.map((r) => (
                      <SelectItem key={r} value={r}>{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="dropWeight">Drop Weight</Label>
                <Input
                  id="dropWeight"
                  type="number"
                  value={formData.dropWeight ?? 100}
                  onChange={(e) => setFormData({ ...formData, dropWeight: parseInt(e.target.value) })}
                  data-testid="input-gear-weight"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fishBonus">Fish Bonus %</Label>
                <Input
                  id="fishBonus"
                  type="number"
                  value={formData.fishBonus ?? 0}
                  onChange={(e) => setFormData({ ...formData, fishBonus: parseInt(e.target.value) })}
                  data-testid="input-gear-fish-bonus"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="goldBonus">Gold Bonus %</Label>
                <Input
                  id="goldBonus"
                  type="number"
                  value={formData.goldBonus ?? 0}
                  onChange={(e) => setFormData({ ...formData, goldBonus: parseInt(e.target.value) })}
                  data-testid="input-gear-gold-bonus"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="xpBonus">XP Bonus %</Label>
                <Input
                  id="xpBonus"
                  type="number"
                  value={formData.xpBonus ?? 0}
                  onChange={(e) => setFormData({ ...formData, xpBonus: parseInt(e.target.value) })}
                  data-testid="input-gear-xp-bonus"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gearBonus">Gear Bonus %</Label>
                <Input
                  id="gearBonus"
                  type="number"
                  value={formData.gearBonus ?? 0}
                  onChange={(e) => setFormData({ ...formData, gearBonus: parseInt(e.target.value) })}
                  data-testid="input-gear-gear-bonus"
                />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                checked={formData.isActive ?? true}
                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                data-testid="switch-gear-active"
              />
              <Label htmlFor="isActive">Active</Label>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-gear">
                {(createMutation.isPending || updateMutation.isPending) ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function AdminPoolQuests() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingQuest, setEditingQuest] = useState<PoolQuestTemplate | null>(null);
  const [formData, setFormData] = useState<Partial<InsertPoolQuestTemplate>>({});

  const { data: quests, isLoading } = useQuery<PoolQuestTemplate[]>({
    queryKey: ["/api/pool/quest-templates"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertPoolQuestTemplate) => {
      return await apiRequest("POST", "/api/pool/quest-templates", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/quest-templates"] });
      setIsDialogOpen(false);
      setFormData({});
      toast({ title: "Quest created!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertPoolQuestTemplate> }) => {
      return await apiRequest("PATCH", `/api/pool/quest-templates/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/quest-templates"] });
      setIsDialogOpen(false);
      setEditingQuest(null);
      setFormData({});
      toast({ title: "Quest updated!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/pool/quest-templates/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pool/quest-templates"] });
      toast({ title: "Quest deleted!" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingQuest) {
      updateMutation.mutate({ id: editingQuest.id, data: formData });
    } else {
      createMutation.mutate(formData as InsertPoolQuestTemplate);
    }
  };

  const openEditDialog = (quest: PoolQuestTemplate) => {
    setEditingQuest(quest);
    setFormData({
      name: quest.name,
      description: quest.description,
      questType: quest.questType,
      targetAmount: quest.targetAmount,
      goldReward: quest.goldReward,
      xpReward: quest.xpReward,
      baitReward: quest.baitReward,
      isActive: quest.isActive,
    });
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingQuest(null);
    setFormData({
      name: "",
      description: "",
      questType: "cast",
      targetAmount: 10,
      goldReward: 50,
      xpReward: 25,
      baitReward: 5,
      isActive: true,
    });
    setIsDialogOpen(true);
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" data-testid="page-pool-quests">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-medieval text-primary flex items-center gap-3">
            <ScrollText className="h-8 w-8" />
            Quest Templates
          </h1>
          <p className="text-muted-foreground mt-1">Manage daily quest templates</p>
        </div>
        <Button onClick={openCreateDialog} data-testid="button-create-quest">
          <Plus className="h-4 w-4 mr-2" />
          Add Quest
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {quests?.map((quest) => (
          <Card key={quest.id} className={!quest.isActive ? "opacity-50" : ""} data-testid={`card-quest-${quest.id}`}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <ScrollText className="h-5 w-5" />
                  {quest.name}
                </CardTitle>
                <Badge>{quest.questType}</Badge>
              </div>
              <CardDescription>{quest.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Target:</span>
                  <span>{quest.targetAmount} {quest.questType}</span>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {quest.goldReward > 0 && <Badge variant="secondary">💰 {quest.goldReward}</Badge>}
                  {quest.xpReward > 0 && <Badge variant="secondary">⚡ {quest.xpReward}</Badge>}
                  {quest.baitReward > 0 && <Badge variant="secondary">🎣 {quest.baitReward}</Badge>}
                </div>
              </div>
              <Separator className="my-3" />
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => openEditDialog(quest)} data-testid={`button-edit-quest-${quest.id}`}>
                  <Edit className="h-4 w-4" />
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="sm" data-testid={`button-delete-quest-${quest.id}`}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete {quest.name}?</AlertDialogTitle>
                      <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => deleteMutation.mutate(quest.id)}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingQuest ? "Edit Quest" : "Add Quest"}</DialogTitle>
            <DialogDescription>Configure quest properties and rewards</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name ?? ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                data-testid="input-quest-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description ?? ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                data-testid="input-quest-description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="questType">Quest Type</Label>
                <Select
                  value={formData.questType ?? "cast"}
                  onValueChange={(value) => setFormData({ ...formData, questType: value })}
                >
                  <SelectTrigger data-testid="select-quest-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cast">Cast</SelectItem>
                    <SelectItem value="catch_fish">Catch Fish</SelectItem>
                    <SelectItem value="earn_gold">Earn Gold</SelectItem>
                    <SelectItem value="earn_xp">Earn XP</SelectItem>
                    <SelectItem value="find_gear">Find Gear</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="targetAmount">Target Amount</Label>
                <Input
                  id="targetAmount"
                  type="number"
                  value={formData.targetAmount ?? 10}
                  onChange={(e) => setFormData({ ...formData, targetAmount: parseInt(e.target.value) })}
                  data-testid="input-quest-target"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="goldReward">Gold</Label>
                <Input
                  id="goldReward"
                  type="number"
                  value={formData.goldReward ?? 50}
                  onChange={(e) => setFormData({ ...formData, goldReward: parseInt(e.target.value) })}
                  data-testid="input-quest-gold"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="xpReward">XP</Label>
                <Input
                  id="xpReward"
                  type="number"
                  value={formData.xpReward ?? 25}
                  onChange={(e) => setFormData({ ...formData, xpReward: parseInt(e.target.value) })}
                  data-testid="input-quest-xp"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="baitReward">Bait</Label>
                <Input
                  id="baitReward"
                  type="number"
                  value={formData.baitReward ?? 5}
                  onChange={(e) => setFormData({ ...formData, baitReward: parseInt(e.target.value) })}
                  data-testid="input-quest-bait"
                />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                checked={formData.isActive ?? true}
                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                data-testid="switch-quest-active"
              />
              <Label htmlFor="isActive">Active</Label>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-quest">
                {(createMutation.isPending || updateMutation.isPending) ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
