import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Package, Gem, Scroll, Sparkles, Zap, Trash2, Sword, Shield, Boxes, ArrowUpDown, LayoutGrid, List, ChevronUp, ChevronDown, BookOpen, Minus, Plus, Fish } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { InventoryItem, CraftingMaterial, Treasure, TreasureSet, PoolFish } from "@shared/schema";
import { LazyThumbnail } from "@/components/ui/lazy-thumbnail";
import { getGearName, getGearColorClass, getGearRarity } from "@shared/gearUtils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

// Rarity configuration for styling (matching gear rarity colors)
const RARITY_CONFIG = {
  common: { label: "Common", borderColor: "border-gray-400", textColor: "text-gray-400", order: 1 },
  uncommon: { label: "Uncommon", borderColor: "border-green-500", textColor: "text-green-600", order: 2 },
  rare: { label: "Rare", borderColor: "border-blue-500", textColor: "text-blue-500", order: 3 },
  epic: { label: "Epic", borderColor: "border-purple-500", textColor: "text-purple-500", order: 4 },
  legendary: { label: "Legendary", borderColor: "border-yellow-500", textColor: "text-yellow-500", order: 5 },
  radiant: { label: "Radiant", borderColor: "border-red-500", textColor: "text-red-500", order: 6 },
} as const;

type RarityType = keyof typeof RARITY_CONFIG;

const FISH_RARITY_COLORS: Record<string, string> = {
  common: "bg-gray-500",
  uncommon: "bg-green-500",
  rare: "bg-blue-500",
  epic: "bg-purple-500",
  legendary: "bg-orange-500",
  radiant: "bg-pink-500 animate-pulse",
};

const FISH_RARITY_TEXT_COLORS: Record<string, string> = {
  common: "text-gray-400",
  uncommon: "text-green-400",
  rare: "text-blue-400",
  epic: "text-purple-400",
  legendary: "text-orange-400",
  radiant: "text-pink-400",
};

// Helper function to format effect descriptions
function formatEffect(effect: any): string {
  if (!effect || !effect.type) return '';
  
  if (effect.type === 'stat') {
    const sign = effect.value > 0 ? '+' : '';
    const statName = effect.stat.charAt(0).toUpperCase() + effect.stat.slice(1);
    const target = effect.target === 'enemy' ? ' (to enemy)' : '';
    return `${sign}${effect.value} ${statName}${target}`;
  } else if (effect.type === 'damage') {
    const target = effect.target === 'enemy' ? ' (to enemy)' : '';
    const rounds = effect.rounds > 1 ? ` for ${effect.rounds} rounds` : '';
    return `${effect.minDamage}-${effect.maxDamage} Damage${rounds}${target}`;
  } else if (effect.type === 'trigger') {
    const triggeredDesc = formatEffect(effect.triggeredEffect);
    return `Trigger: ${triggeredDesc}`;
  }
  return '';
}

export default function CollectionPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [gearFilter, setGearFilter] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'amount-high' | 'amount-low' | 'name-asc' | 'name-desc' | 'rarity-high' | 'rarity-low'>('newest');
  const [treasureSortOrder, setTreasureSortOrder] = useState<'name-asc' | 'name-desc' | 'rarity-high' | 'rarity-low' | 'set'>('name-asc');
  const [materialSortOrder, setMaterialSortOrder] = useState<'newest' | 'oldest' | 'amount-high' | 'amount-low' | 'name-asc' | 'name-desc'>('newest');
  const [treasureViewMode, setTreasureViewMode] = useState<'card' | 'list'>('card');
  const [selectedGear, setSelectedGear] = useState<InventoryItem | null>(null);
  const [deleteQuantity, setDeleteQuantity] = useState<number>(1);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<InventoryItem | null>(null);

  // Fetch inventory
  const { data: inventory = [], isLoading: inventoryLoading } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory"],
  });

  // Delete mutation with quantity support
  const deleteMutation = useMutation({
    mutationFn: async ({ inventoryId, quantity }: { inventoryId: number; quantity: number }) => {
      await apiRequest("DELETE", `/api/inventory/${inventoryId}`, { quantity });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey[0];
          return typeof key === 'string' && key.includes('/api/characters/') && key.includes('/gear');
        }
      });
      toast({
        title: "Gear deleted",
        description: variables.quantity > 1 
          ? `${variables.quantity} items have been removed from your collection.`
          : "The gear has been removed from your collection.",
      });
      setDeleteDialogOpen(false);
      setItemToDelete(null);
      setDeleteQuantity(1);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete gear",
        variant: "destructive",
      });
    },
  });

  // Fetch crafting materials details
  const { data: craftingMaterials = [], isLoading: materialsLoading } = useQuery<CraftingMaterial[]>({
    queryKey: ["/api/crafting-materials"],
  });

  // Fetch treasure details
  const { data: treasureItems = [], isLoading: treasureLoading } = useQuery<Treasure[]>({
    queryKey: ["/api/treasure"],
  });

  // Fetch treasure sets
  const { data: treasureSets = [] } = useQuery<TreasureSet[]>({
    queryKey: ["/api/treasure-sets"],
  });

  // Fetch pool fish data and player state for fishing tab
  const { data: poolFish = [], isLoading: fishLoading } = useQuery<PoolFish[]>({
    queryKey: ["/api/pool/fish"],
  });

  const { data: poolPlayerState, isLoading: poolPlayerLoading } = useQuery<{
    fishCollection: Array<{ fishId: number; timesCaught: number }>;
  }>({
    queryKey: ["/api/pool/player"],
  });

  // Create lookup maps
  const materialMap = new Map(craftingMaterials.map(m => [m.id, m]));
  const treasureMap = new Map(treasureItems.map(t => [t.id, t]));
  const treasureSetMap = new Map(treasureSets.map(s => [s.id, s]));

  // Helper function to sort gear items (by date, amount, name, or rarity)
  const sortGear = (items: InventoryItem[]) => {
    return [...items].sort((a, b) => {
      if (sortOrder === 'amount-high') {
        return b.quantity - a.quantity;
      } else if (sortOrder === 'amount-low') {
        return a.quantity - b.quantity;
      } else if (sortOrder === 'name-asc' || sortOrder === 'name-desc') {
        const nameA = getGearName(a.gearPayload).toLowerCase();
        const nameB = getGearName(b.gearPayload).toLowerCase();
        return sortOrder === 'name-asc' ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
      } else if (sortOrder === 'rarity-high' || sortOrder === 'rarity-low') {
        const rarityA = getGearRarity(a.gearPayload);
        const rarityB = getGearRarity(b.gearPayload);
        return sortOrder === 'rarity-high' ? rarityB - rarityA : rarityA - rarityB;
      } else {
        const dateA = new Date(a.updatedAt || a.createdAt).getTime();
        const dateB = new Date(b.updatedAt || b.createdAt).getTime();
        return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
      }
    });
  };

  // Helper function to sort materials (by date, amount, or name)
  const sortMaterials = (items: InventoryItem[]) => {
    return [...items].sort((a, b) => {
      if (materialSortOrder === 'amount-high') {
        return b.quantity - a.quantity;
      } else if (materialSortOrder === 'amount-low') {
        return a.quantity - b.quantity;
      } else if (materialSortOrder === 'name-asc' || materialSortOrder === 'name-desc') {
        const nameA = (materialMap.get(a.itemId)?.name || '').toLowerCase();
        const nameB = (materialMap.get(b.itemId)?.name || '').toLowerCase();
        return materialSortOrder === 'name-asc' ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
      } else {
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();
        return materialSortOrder === 'newest' ? dateB - dateA : dateA - dateB;
      }
    });
  };

  // Helper function to sort treasures (by date, set, amount, name, or rarity)
  const sortTreasures = (items: InventoryItem[]) => {
    if (treasureSortOrder === 'amount-high') {
      return [...items].sort((a, b) => b.quantity - a.quantity);
    } else if (treasureSortOrder === 'amount-low') {
      return [...items].sort((a, b) => a.quantity - b.quantity);
    } else if (treasureSortOrder === 'name-asc' || treasureSortOrder === 'name-desc') {
      return [...items].sort((a, b) => {
        const nameA = (treasureMap.get(a.itemId)?.name || '').toLowerCase();
        const nameB = (treasureMap.get(b.itemId)?.name || '').toLowerCase();
        return treasureSortOrder === 'name-asc' ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
      });
    } else if (treasureSortOrder === 'rarity-high' || treasureSortOrder === 'rarity-low') {
      return [...items].sort((a, b) => {
        const treasureA = treasureMap.get(a.itemId);
        const treasureB = treasureMap.get(b.itemId);
        const rawRarityA = treasureA?.rarity ?? null;
        const rawRarityB = treasureB?.rarity ?? null;
        const rarityA: RarityType = (rawRarityA !== null && typeof rawRarityA === 'string' && rawRarityA in RARITY_CONFIG) ? rawRarityA as RarityType : 'common';
        const rarityB: RarityType = (rawRarityB !== null && typeof rawRarityB === 'string' && rawRarityB in RARITY_CONFIG) ? rawRarityB as RarityType : 'common';
        const orderA = RARITY_CONFIG[rarityA].order;
        const orderB = RARITY_CONFIG[rarityB].order;
        return treasureSortOrder === 'rarity-high' ? orderB - orderA : orderA - orderB;
      });
    } else if (treasureSortOrder === 'set') {
      return [...items].sort((a, b) => {
        const treasureA = treasureMap.get(a.itemId);
        const treasureB = treasureMap.get(b.itemId);
        const setA = treasureA?.setId ? treasureSetMap.get(treasureA.setId)?.name || '' : 'zzz_No Set';
        const setB = treasureB?.setId ? treasureSetMap.get(treasureB.setId)?.name || '' : 'zzz_No Set';
        
        // Sort by set name, then by date within set
        if (setA !== setB) {
          return setA.localeCompare(setB);
        }
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();
        return dateB - dateA; // Newest first within set
      });
    } else {
      const dateA = (item: InventoryItem) => new Date(item.createdAt).getTime();
      return [...items].sort((a, b) => {
        return treasureSortOrder === 'newest' ? dateA(b) - dateA(a) : dateA(a) - dateA(b);
      });
    }
  };

  // Filter inventory by type
  const gearItems = inventory.filter(item => item.itemType === 'gear');
  const treasureInventory = inventory.filter(item => item.itemType === 'treasure');
  const materialInventory = inventory.filter(item => item.itemType === 'craftingMaterial');

  // Filter gear by section (weapon, armor, item)
  const filteredGearItems = gearFilter === "all" 
    ? gearItems 
    : gearItems.filter(item => (item.gearPayload as any)?.section === gearFilter);

  // Apply sorting to all inventory types
  const sortedGearItems = sortGear(filteredGearItems);
  const sortedTreasureItems = sortTreasures(treasureInventory);
  const sortedMaterialItems = sortMaterials(materialInventory);

  // Count gear by section
  const weaponCount = gearItems.filter(item => (item.gearPayload as any)?.section === 'weapon').length;
  const armorCount = gearItems.filter(item => (item.gearPayload as any)?.section === 'armor').length;
  const itemCount = gearItems.filter(item => (item.gearPayload as any)?.section === 'item').length;

  // Check if an item is a tome
  const isTome = (materialId: number) => {
    const material = materialMap.get(materialId);
    return material && material.recipeId !== null;
  };

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="flex items-center gap-3">
        <Package className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold">The Collection</h1>
          <p className="text-muted-foreground">Your inventory of gear, treasure, and crafting materials</p>
        </div>
      </div>

      <Tabs defaultValue="gear" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="gear" data-testid="tab-gear">
            <Sparkles className="h-4 w-4 mr-2" />
            Gear ({gearItems.length})
          </TabsTrigger>
          <TabsTrigger value="treasure" data-testid="tab-treasure">
            <Gem className="h-4 w-4 mr-2" />
            Treasure ({treasureInventory.length})
          </TabsTrigger>
          <TabsTrigger value="materials" data-testid="tab-materials">
            <Scroll className="h-4 w-4 mr-2" />
            Crafting Materials ({materialInventory.length})
          </TabsTrigger>
          <TabsTrigger value="fishing" data-testid="tab-fishing">
            <Fish className="h-4 w-4 mr-2" />
            Fishing ({poolPlayerState?.fishCollection?.length || 0}/{poolFish.length})
          </TabsTrigger>
        </TabsList>

        {/* Gear Tab */}
        <TabsContent value="gear" className="space-y-4" data-testid="content-gear">
          {/* Filter and Sort Section */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  <span className="font-semibold">Filter by Type:</span>
                </div>
                <div className="flex flex-wrap items-center gap-4 w-full lg:w-auto">
                  <ToggleGroup 
                    type="single" 
                    value={gearFilter} 
                    onValueChange={(value) => {
                      if (value) setGearFilter(value);
                    }}
                    className="justify-start"
                  >
                    <ToggleGroupItem value="all" aria-label="Show all gear" data-testid="filter-all">
                      <Boxes className="h-4 w-4 mr-2" />
                      All ({gearItems.length})
                    </ToggleGroupItem>
                    <ToggleGroupItem value="weapon" aria-label="Show weapons" data-testid="filter-weapon">
                      <Sword className="h-4 w-4 mr-2" />
                      Weapons ({weaponCount})
                    </ToggleGroupItem>
                    <ToggleGroupItem value="armor" aria-label="Show armor" data-testid="filter-armor">
                      <Shield className="h-4 w-4 mr-2" />
                      Armor ({armorCount})
                    </ToggleGroupItem>
                    <ToggleGroupItem value="item" aria-label="Show items" data-testid="filter-item">
                      <Package className="h-4 w-4 mr-2" />
                      Items ({itemCount})
                    </ToggleGroupItem>
                  </ToggleGroup>
                  <div className="flex items-center gap-2 border-l pl-4">
                    <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                    <ToggleGroup 
                      type="single" 
                      value={sortOrder} 
                      onValueChange={(value: 'newest' | 'oldest' | 'amount-high' | 'amount-low' | 'name-asc' | 'name-desc' | 'rarity-high' | 'rarity-low') => {
                        if (value) setSortOrder(value);
                      }}
                    >
                      <ToggleGroupItem value="newest" aria-label="Sort by newest first" data-testid="sort-newest">
                        Newest
                      </ToggleGroupItem>
                      <ToggleGroupItem value="oldest" aria-label="Sort by oldest first" data-testid="sort-oldest">
                        Oldest
                      </ToggleGroupItem>
                      <ToggleGroupItem value="amount-high" aria-label="Sort by amount (high to low)" data-testid="sort-amount-high">
                        Amount (High)
                      </ToggleGroupItem>
                      <ToggleGroupItem value="amount-low" aria-label="Sort by amount (low to high)" data-testid="sort-amount-low">
                        Amount (Low)
                      </ToggleGroupItem>
                      <ToggleGroupItem 
                        value={sortOrder === 'name-asc' ? 'name-desc' : 'name-asc'}
                        aria-label="Sort by name" 
                        data-testid="sort-name"
                        data-state={sortOrder === 'name-asc' || sortOrder === 'name-desc' ? 'on' : 'off'}
                      >
                        Name {sortOrder === 'name-asc' ? '(A-Z)' : sortOrder === 'name-desc' ? '(Z-A)' : '(A-Z)'}
                      </ToggleGroupItem>
                      <ToggleGroupItem 
                        value={sortOrder === 'rarity-high' ? 'rarity-low' : 'rarity-high'}
                        aria-label="Sort by rarity" 
                        data-testid="sort-rarity"
                        data-state={sortOrder === 'rarity-high' || sortOrder === 'rarity-low' ? 'on' : 'off'}
                      >
                        Rarity {sortOrder === 'rarity-high' ? '(High)' : sortOrder === 'rarity-low' ? '(Low)' : '(High)'}
                      </ToggleGroupItem>
                    </ToggleGroup>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {inventoryLoading ? (
            <Card>
              <CardContent className="py-8">
                <Skeleton className="h-10 w-full mb-2" />
                <Skeleton className="h-10 w-full mb-2" />
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          ) : sortedGearItems.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Sparkles className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-center">
                  {gearItems.length === 0 
                    ? "You don't have any gear yet. Visit The Forge to craft your first piece!"
                    : `No ${gearFilter === 'all' ? '' : gearFilter} gear found in your collection.`
                  }
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-14">Image</TableHead>
                    <TableHead 
                      className="cursor-pointer hover:bg-muted/50 select-none"
                      onClick={() => setSortOrder(sortOrder === 'name-asc' ? 'name-desc' : 'name-asc')}
                      data-testid="header-gear-name"
                    >
                      <div className="flex items-center gap-1">
                        Name
                        {sortOrder === 'name-asc' ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : sortOrder === 'name-desc' ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                    </TableHead>
                    <TableHead className="w-24">Type</TableHead>
                    <TableHead className="w-24">Set</TableHead>
                    <TableHead>Effects</TableHead>
                    <TableHead 
                      className="w-20 cursor-pointer hover:bg-muted/50 select-none text-center"
                      onClick={() => setSortOrder(sortOrder === 'amount-high' ? 'amount-low' : 'amount-high')}
                      data-testid="header-gear-qty"
                    >
                      <div className="flex items-center gap-1 justify-center">
                        Qty
                        {sortOrder === 'amount-high' ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : sortOrder === 'amount-low' ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                    </TableHead>
                    <TableHead className="w-16 text-center">Delete</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedGearItems.map((item, index) => {
                    const gearPayload = item.gearPayload as any;
                    // Find the base item affix (subsection: "item") and get its thumbnailId
                    const baseItemAffix = gearPayload?.affixes?.find((a: any) => a.subsection === 'item');
                    const gearThumbnailId = baseItemAffix?.thumbnailId;
                    const allEffects = gearPayload?.affixes?.flatMap((a: any) => 
                      a.effects?.map((e: any) => formatEffect(e)).filter(Boolean) || []
                    ) || [];

                    return (
                      <TableRow 
                        key={`${item.id}-${index}`} 
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => setSelectedGear(item)}
                        data-testid={`gear-row-${item.id}`}
                      >
                        <TableCell className="w-14">
                          <LazyThumbnail
                            imageId={gearThumbnailId}
                            alt={getGearName(gearPayload)}
                            className="w-10 h-10 object-cover rounded border"
                            fallback={
                              <div className="w-10 h-10 rounded border bg-muted flex items-center justify-center">
                                {gearPayload?.section === 'weapon' ? (
                                  <Sword className="h-5 w-5 text-muted-foreground" />
                                ) : gearPayload?.section === 'armor' ? (
                                  <Shield className="h-5 w-5 text-muted-foreground" />
                                ) : (
                                  <Package className="h-5 w-5 text-muted-foreground" />
                                )}
                              </div>
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <span className={`font-medium ${getGearColorClass(gearPayload)}`}>
                            {getGearName(gearPayload)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">
                            {gearPayload?.section || 'Unknown'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="text-xs text-muted-foreground">—</span>
                        </TableCell>
                        <TableCell>
                          {allEffects.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {allEffects.slice(0, 2).map((effect: string, idx: number) => (
                                <span key={idx} className="text-xs text-muted-foreground">
                                  {effect}{idx < Math.min(allEffects.length, 2) - 1 ? ',' : ''}
                                </span>
                              ))}
                              {allEffects.length > 2 && (
                                <span className="text-xs text-muted-foreground">+{allEffects.length - 2} more</span>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="secondary">×{item.quantity}</Badge>
                        </TableCell>
                        <TableCell className="text-center" onClick={(e) => e.stopPropagation()}>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            disabled={deleteMutation.isPending}
                            onClick={() => {
                              setItemToDelete(item);
                              setDeleteQuantity(1);
                              setDeleteDialogOpen(true);
                            }}
                            data-testid={`delete-gear-${item.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Card>
          )}

          {/* Gear Detail Dialog */}
          <Dialog open={!!selectedGear} onOpenChange={(open) => !open && setSelectedGear(null)}>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle className={getGearColorClass(selectedGear?.gearPayload as any)}>
                  {getGearName(selectedGear?.gearPayload as any)}
                </DialogTitle>
                <DialogDescription>
                  <span className="capitalize">{(selectedGear?.gearPayload as any)?.section || 'Gear'}</span>
                  {' • '}Quantity: {selectedGear?.quantity}
                </DialogDescription>
              </DialogHeader>
              {selectedGear && (selectedGear.gearPayload as any)?.affixes?.length > 0 && (
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-semibold mb-2">Affixes:</p>
                    <div className="space-y-2">
                      {((selectedGear.gearPayload as any)?.affixes || []).map((affix: any, idx: number) => (
                        <div key={idx} className="flex items-center gap-2">
                          <LazyThumbnail
                            imageId={affix.thumbnailId}
                            alt={affix.name}
                            className="w-8 h-8 object-cover rounded border"
                          />
                          <div>
                            <Badge variant="outline" className="mr-2 capitalize">
                              {affix.subsection}
                            </Badge>
                            <span className="text-muted-foreground">{affix.name}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  {((selectedGear.gearPayload as any)?.affixes || []).some((a: any) => a.effects?.length > 0) && (
                    <div className="pt-2 border-t">
                      <p className="text-sm font-semibold mb-2 flex items-center gap-1">
                        <Zap className="h-3 w-3" />
                        Effects:
                      </p>
                      <div className="space-y-1">
                        {((selectedGear.gearPayload as any)?.affixes || []).map((affix: any, idx: number) => (
                          affix.effects?.length > 0 && (
                            <div key={idx}>
                              {affix.effects.map((effect: any, effectIdx: number) => {
                                const effectText = formatEffect(effect);
                                if (!effectText) return null;
                                return (
                                  <div key={effectIdx} className="text-sm flex items-start gap-2">
                                    <span className="text-primary">•</span>
                                    <span className="text-foreground font-medium">{effectText}</span>
                                  </div>
                                );
                              })}
                            </div>
                          )
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </DialogContent>
          </Dialog>

          {/* Delete Confirmation Dialog with Quantity */}
          <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Gear?</AlertDialogTitle>
                <AlertDialogDescription asChild>
                  <div className="space-y-4">
                    <p>
                      Are you sure you want to delete <span className="font-semibold">{getGearName(itemToDelete?.gearPayload as any)}</span>?
                      This action cannot be undone.
                    </p>
                    {itemToDelete && itemToDelete.quantity > 1 && (
                      <div className="flex items-center gap-3">
                        <span className="text-sm">Delete quantity:</span>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setDeleteQuantity(Math.max(1, deleteQuantity - 1))}
                            disabled={deleteQuantity <= 1}
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                          <Input
                            type="number"
                            className="w-16 h-8 text-center"
                            value={deleteQuantity}
                            onChange={(e) => {
                              const val = parseInt(e.target.value) || 1;
                              setDeleteQuantity(Math.max(1, Math.min(val, itemToDelete.quantity)));
                            }}
                            min={1}
                            max={itemToDelete.quantity}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setDeleteQuantity(Math.min(itemToDelete.quantity, deleteQuantity + 1))}
                            disabled={deleteQuantity >= itemToDelete.quantity}
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setDeleteQuantity(itemToDelete.quantity)}
                        >
                          All ({itemToDelete.quantity})
                        </Button>
                      </div>
                    )}
                  </div>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel data-testid="cancel-delete">Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    if (itemToDelete) {
                      deleteMutation.mutate({ inventoryId: itemToDelete.id, quantity: deleteQuantity });
                    }
                  }}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  data-testid="confirm-delete"
                >
                  Delete{itemToDelete && itemToDelete.quantity > 1 ? ` (${deleteQuantity})` : ''}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </TabsContent>

        {/* Treasure Tab */}
        <TabsContent value="treasure" className="space-y-4" data-testid="content-treasure">
          {/* Collection Progress & Sort */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Gem className="h-5 w-5 text-primary" />
                  <span className="font-semibold">Treasure Collection</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  {(() => {
                    const ownedCount = new Set(inventory.filter(i => i.itemType === 'treasure').map(i => i.itemId)).size;
                    return `${ownedCount} / ${treasureItems.length} collected`;
                  })()}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                <span className="font-semibold mr-2">Sort by:</span>
                <ToggleGroup 
                  type="single" 
                  value={treasureSortOrder} 
                  onValueChange={(value: 'name-asc' | 'name-desc' | 'rarity-high' | 'rarity-low' | 'set') => {
                    if (value) setTreasureSortOrder(value);
                  }}
                >
                  <ToggleGroupItem 
                    value={treasureSortOrder === 'name-asc' ? 'name-desc' : 'name-asc'}
                    aria-label="Sort by name" 
                    data-testid="sort-name-treasure"
                    data-state={treasureSortOrder === 'name-asc' || treasureSortOrder === 'name-desc' ? 'on' : 'off'}
                  >
                    Name {treasureSortOrder === 'name-asc' ? '(A-Z)' : treasureSortOrder === 'name-desc' ? '(Z-A)' : ''}
                  </ToggleGroupItem>
                  <ToggleGroupItem 
                    value={treasureSortOrder === 'rarity-high' ? 'rarity-low' : 'rarity-high'}
                    aria-label="Sort by rarity" 
                    data-testid="sort-rarity-treasure"
                    data-state={treasureSortOrder === 'rarity-high' || treasureSortOrder === 'rarity-low' ? 'on' : 'off'}
                  >
                    Rarity {treasureSortOrder === 'rarity-high' ? '(High)' : treasureSortOrder === 'rarity-low' ? '(Low)' : ''}
                  </ToggleGroupItem>
                  <ToggleGroupItem 
                    value="set"
                    aria-label="Sort by set" 
                    data-testid="sort-set-treasure"
                  >
                    Set
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>
            </CardContent>
          </Card>

          {inventoryLoading || treasureLoading ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3">
              {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                <Skeleton key={i} className="aspect-square" />
              ))}
            </div>
          ) : treasureSortOrder === 'set' ? (
            // Grouped by Set view
            <div className="space-y-6">
              {(() => {
                // Group treasures by set, sorted alphabetically
                const groupedBySet = new Map<string, { setName: string; setId: number | null; treasures: Treasure[] }>();
                
                treasureItems.forEach(treasure => {
                  const setName = treasure.setId ? treasureSetMap.get(treasure.setId)?.name || 'Unknown Set' : '';
                  const key = setName || '_no_set';
                  
                  if (!groupedBySet.has(key)) {
                    groupedBySet.set(key, { setName, setId: treasure.setId, treasures: [] });
                  }
                  groupedBySet.get(key)!.treasures.push(treasure);
                });
                
                // Sort groups alphabetically, with "No Set" items at the end
                const sortedGroups = Array.from(groupedBySet.entries()).sort((a, b) => {
                  if (a[0] === '_no_set') return 1;
                  if (b[0] === '_no_set') return -1;
                  return a[1].setName.localeCompare(b[1].setName);
                });
                
                return sortedGroups.map(([key, group]) => {
                  const totalInSet = group.treasures.length;
                  const ownedInSet = group.treasures.filter(t => 
                    inventory.some(i => i.itemType === 'treasure' && i.itemId === t.id)
                  ).length;
                  
                  return (
                  <div key={key} className="space-y-3">
                    <h3 className="text-lg font-semibold text-primary border-b border-border pb-2">
                      {group.setName || 'No Set'}
                      &nbsp;&nbsp;&nbsp;({ownedInSet}/{totalInSet})
                    </h3>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3">
                      {group.treasures.sort((a, b) => a.name.localeCompare(b.name)).map((treasure) => {
                        const ownedItem = inventory.find(i => i.itemType === 'treasure' && i.itemId === treasure.id);
                        const isOwned = !!ownedItem;
                        const rawRarity = treasure.rarity ?? null;
                        const treasureRarity: RarityType = (rawRarity !== null && typeof rawRarity === 'string' && rawRarity in RARITY_CONFIG) ? rawRarity as RarityType : 'common';
                        const rarityConfig = RARITY_CONFIG[treasureRarity];

                        if (!isOwned) {
                          return (
                            <div
                              key={treasure.id}
                              className="aspect-square rounded-lg border-2 border-dashed border-muted-foreground/30 bg-muted/30 flex items-center justify-center"
                              data-testid={`treasure-unknown-${treasure.id}`}
                            >
                              <span className="text-3xl font-bold text-muted-foreground/50">?</span>
                            </div>
                          );
                        }

                        return (
                          <div
                            key={treasure.id}
                            className={`aspect-square rounded-lg border-2 ${rarityConfig.borderColor} bg-card p-2 flex flex-col items-center justify-between relative overflow-hidden`}
                            data-testid={`treasure-item-${treasure.id}`}
                          >
                            <div className="flex-1 flex items-center justify-center w-full">
                              <LazyThumbnail
                                imageId={treasure.thumbnailId}
                                alt={treasure.name}
                                className={`w-12 h-12 sm:w-14 sm:h-14 object-cover rounded border ${rarityConfig.borderColor}`}
                                fallback={
                                  <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded border ${rarityConfig.borderColor} bg-muted flex items-center justify-center`}>
                                    <Gem className={`h-6 w-6 ${rarityConfig.textColor}`} />
                                  </div>
                                }
                              />
                            </div>
                            <div className="w-full text-center space-y-1">
                              <p className={`text-xs font-medium ${rarityConfig.textColor} truncate`} title={treasure.name}>
                                {treasure.name}
                              </p>
                            </div>
                            {ownedItem && ownedItem.quantity > 1 && (
                              <Badge variant="secondary" className="absolute top-1 right-1 text-[10px] px-1 py-0">
                                ×{ownedItem.quantity}
                              </Badge>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
                });
              })()}
            </div>
          ) : (
            // Flat grid view for other sort orders
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3">
              {[...treasureItems].sort((a, b) => {
                const getRarityOrder = (rarity: string | null) => {
                  const r = rarity as RarityType;
                  return RARITY_CONFIG[r]?.order ?? 0;
                };
                
                switch (treasureSortOrder) {
                  case 'name-asc':
                    return a.name.localeCompare(b.name);
                  case 'name-desc':
                    return b.name.localeCompare(a.name);
                  case 'rarity-high':
                    return getRarityOrder(b.rarity) - getRarityOrder(a.rarity);
                  case 'rarity-low':
                    return getRarityOrder(a.rarity) - getRarityOrder(b.rarity);
                  default:
                    return 0;
                }
              }).map((treasure) => {
                const ownedItem = inventory.find(i => i.itemType === 'treasure' && i.itemId === treasure.id);
                const isOwned = !!ownedItem;
                const treasureSet = treasure.setId ? treasureSetMap.get(treasure.setId) : null;
                const rawRarity = treasure.rarity ?? null;
                const treasureRarity: RarityType = (rawRarity !== null && typeof rawRarity === 'string' && rawRarity in RARITY_CONFIG) ? rawRarity as RarityType : 'common';
                const rarityConfig = RARITY_CONFIG[treasureRarity];

                if (!isOwned) {
                  return (
                    <div
                      key={treasure.id}
                      className="aspect-square rounded-lg border-2 border-dashed border-muted-foreground/30 bg-muted/30 flex items-center justify-center"
                      data-testid={`treasure-unknown-${treasure.id}`}
                    >
                      <span className="text-3xl font-bold text-muted-foreground/50">?</span>
                    </div>
                  );
                }

                return (
                  <div
                    key={treasure.id}
                    className={`aspect-square rounded-lg border-2 ${rarityConfig.borderColor} bg-card p-2 flex flex-col items-center justify-between relative overflow-hidden`}
                    data-testid={`treasure-item-${treasure.id}`}
                  >
                    <div className="flex-1 flex items-center justify-center w-full">
                      <LazyThumbnail
                        imageId={treasure.thumbnailId}
                        alt={treasure.name}
                        className={`w-12 h-12 sm:w-14 sm:h-14 object-cover rounded border ${rarityConfig.borderColor}`}
                        fallback={
                          <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded border ${rarityConfig.borderColor} bg-muted flex items-center justify-center`}>
                            <Gem className={`h-6 w-6 ${rarityConfig.textColor}`} />
                          </div>
                        }
                      />
                    </div>
                    <div className="w-full text-center space-y-1">
                      <p className={`text-xs font-medium ${rarityConfig.textColor} truncate`} title={treasure.name}>
                        {treasure.name}
                      </p>
                      {treasureSet && (
                        <p className="text-[10px] text-muted-foreground truncate" title={treasureSet.name}>
                          {treasureSet.name}
                        </p>
                      )}
                    </div>
                    {ownedItem && ownedItem.quantity > 1 && (
                      <Badge variant="secondary" className="absolute top-1 right-1 text-[10px] px-1 py-0">
                        ×{ownedItem.quantity}
                      </Badge>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* Crafting Materials Tab */}
        <TabsContent value="materials" className="space-y-4" data-testid="content-materials">
          {/* Sort Section */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 flex-wrap">
                <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                <span className="font-semibold mr-2">Sort by:</span>
                <ToggleGroup 
                  type="single" 
                  value={materialSortOrder} 
                  onValueChange={(value: 'newest' | 'oldest' | 'amount-high' | 'amount-low' | 'name-asc' | 'name-desc') => {
                    if (value) setMaterialSortOrder(value);
                  }}
                >
                  <ToggleGroupItem value="newest" aria-label="Sort by newest first" data-testid="sort-newest-materials">
                    Newest
                  </ToggleGroupItem>
                  <ToggleGroupItem value="oldest" aria-label="Sort by oldest first" data-testid="sort-oldest-materials">
                    Oldest
                  </ToggleGroupItem>
                  <ToggleGroupItem value="amount-high" aria-label="Sort by amount (high to low)" data-testid="sort-amount-high-materials">
                    Amount (High)
                  </ToggleGroupItem>
                  <ToggleGroupItem value="amount-low" aria-label="Sort by amount (low to high)" data-testid="sort-amount-low-materials">
                    Amount (Low)
                  </ToggleGroupItem>
                  <ToggleGroupItem 
                    value={materialSortOrder === 'name-asc' ? 'name-desc' : 'name-asc'}
                    aria-label="Sort by name" 
                    data-testid="sort-name-materials"
                    data-state={materialSortOrder === 'name-asc' || materialSortOrder === 'name-desc' ? 'on' : 'off'}
                  >
                    Name {materialSortOrder === 'name-asc' ? '(A-Z)' : materialSortOrder === 'name-desc' ? '(Z-A)' : '(A-Z)'}
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>
            </CardContent>
          </Card>

          {inventoryLoading || materialsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-40" />
              ))}
            </div>
          ) : sortedMaterialItems.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Scroll className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-center">
                  You don't have any crafting materials yet. Start your crafting journey!
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {/* Tomes Section */}
              {(() => {
                const tomeItems = sortedMaterialItems.filter(item => isTome(item.itemId));
                if (tomeItems.length === 0) return null;
                
                return (
                  <div className="space-y-4" data-testid="section-tomes">
                    <div className="flex items-center gap-2">
                      <BookOpen className="h-5 w-5 text-purple-500" />
                      <h3 className="text-lg font-semibold text-purple-600 dark:text-purple-400">
                        Tomes ({tomeItems.length})
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {tomeItems.map((item, index) => {
                        const materialDetails = materialMap.get(item.itemId);

                        return (
                          <Card
                            key={`tome-${item.id}-${index}`}
                            className="border-purple-500 bg-purple-50 dark:bg-purple-950/20"
                            data-testid={`tome-item-${item.itemId}`}
                          >
                            <CardHeader>
                              <div className="flex items-start gap-3">
                                <LazyThumbnail
                                  imageId={materialDetails?.thumbnailId}
                                  alt={materialDetails?.name || 'Tome'}
                                  className="w-8 h-8 object-cover rounded border border-purple-500 flex-shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-start justify-between gap-2">
                                    <CardTitle className="flex items-center gap-2 text-lg text-purple-900 dark:text-purple-100">
                                      {materialDetails?.name || `Tome #${item.itemId}`}
                                      <Badge variant="default" className="bg-purple-600">
                                        <BookOpen className="h-3 w-3 mr-1" />
                                        Tome
                                      </Badge>
                                    </CardTitle>
                                    <Badge variant="secondary" className="flex-shrink-0">×{item.quantity}</Badge>
                                  </div>
                                  {materialDetails?.description && (
                                    <CardDescription className="mt-2 text-purple-700 dark:text-purple-300">
                                      {materialDetails.description}
                                    </CardDescription>
                                  )}
                                </div>
                              </div>
                            </CardHeader>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Crafting Materials Section */}
              {(() => {
                const regularItems = sortedMaterialItems.filter(item => !isTome(item.itemId));
                if (regularItems.length === 0) return null;
                
                return (
                  <div className="space-y-4" data-testid="section-materials">
                    <div className="flex items-center gap-2">
                      <Scroll className="h-5 w-5 text-muted-foreground" />
                      <h3 className="text-lg font-semibold">
                        Crafting Materials ({regularItems.length})
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {regularItems.map((item, index) => {
                        const materialDetails = materialMap.get(item.itemId);

                        return (
                          <Card
                            key={`material-${item.id}-${index}`}
                            data-testid={`material-item-${item.itemId}`}
                          >
                            <CardHeader>
                              <div className="flex items-start gap-3">
                                <LazyThumbnail
                                  imageId={materialDetails?.thumbnailId}
                                  alt={materialDetails?.name || 'Material'}
                                  className="w-8 h-8 object-cover rounded border flex-shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-start justify-between gap-2">
                                    <CardTitle className="text-lg">
                                      {materialDetails?.name || `Material #${item.itemId}`}
                                    </CardTitle>
                                    <Badge variant="secondary" className="flex-shrink-0">×{item.quantity}</Badge>
                                  </div>
                                  {materialDetails?.description && (
                                    <CardDescription className="mt-2">
                                      {materialDetails.description}
                                    </CardDescription>
                                  )}
                                </div>
                              </div>
                            </CardHeader>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </TabsContent>

        {/* Fishing Tab */}
        <TabsContent value="fishing" className="space-y-4" data-testid="content-fishing">
          {fishLoading || poolPlayerLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-32 w-full rounded-lg" />
              ))}
            </div>
          ) : poolFish.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center">
                <Fish className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">No fish species available yet. Visit The Pool to start fishing!</p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Fish className="h-5 w-5 text-blue-400" />
                  Fish Collection
                </CardTitle>
                <CardDescription>
                  {poolPlayerState?.fishCollection?.length || 0} / {poolFish.length} species discovered
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {poolFish.map((f) => {
                    const caught = poolPlayerState?.fishCollection?.find(fc => fc.fishId === f.id);
                    return (
                      <div
                        key={f.id}
                        className={`p-4 rounded-lg border text-center ${caught ? 'bg-muted' : 'bg-muted/30 opacity-50'}`}
                        data-testid={`fishing-collection-fish-${f.id}`}
                      >
                        <Fish className={`h-8 w-8 mx-auto mb-2 ${caught ? FISH_RARITY_TEXT_COLORS[f.rarity] || 'text-gray-400' : 'text-muted-foreground'}`} />
                        <p className="font-medium text-sm">{caught ? f.name : "???"}</p>
                        <Badge className={`mt-1 ${FISH_RARITY_COLORS[f.rarity] || 'bg-gray-500'}`} variant="secondary">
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
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
