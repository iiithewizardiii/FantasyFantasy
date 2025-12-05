import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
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
import { Package, Gem, Scroll, Sparkles, Zap, Trash2, Sword, Shield, Boxes, ArrowUpDown, LayoutGrid, List, ChevronUp, ChevronDown, BookOpen } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { InventoryItem, CraftingMaterial, Treasure, TreasureSet, Image } from "@shared/schema";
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
  const [treasureSortOrder, setTreasureSortOrder] = useState<'newest' | 'oldest' | 'set' | 'amount-high' | 'amount-low' | 'name-asc' | 'name-desc' | 'rarity-high' | 'rarity-low'>('newest');
  const [materialSortOrder, setMaterialSortOrder] = useState<'newest' | 'oldest' | 'amount-high' | 'amount-low' | 'name-asc' | 'name-desc'>('newest');
  const [treasureViewMode, setTreasureViewMode] = useState<'card' | 'list'>('card');

  // Fetch inventory
  const { data: inventory = [], isLoading: inventoryLoading } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory"],
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (inventoryId: number) => {
      await apiRequest("DELETE", `/api/inventory/${inventoryId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          const key = query.queryKey[0];
          return typeof key === 'string' && key.includes('/api/characters/') && key.includes('/gear');
        }
      });
      toast({
        title: "Gear deleted",
        description: "The gear has been removed from your collection.",
      });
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

  // Fetch images for thumbnails
  const { data: images = [] } = useQuery<Image[]>({
    queryKey: ["/api/images"],
  });

  // Create lookup maps
  const materialMap = new Map(craftingMaterials.map(m => [m.id, m]));
  const treasureMap = new Map(treasureItems.map(t => [t.id, t]));
  const treasureSetMap = new Map(treasureSets.map(s => [s.id, s]));
  const imageMap = new Map(images.map(i => [i.id, i]));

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
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();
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
    : gearItems.filter(item => item.gearPayload?.section === gearFilter);

  // Apply sorting to all inventory types
  const sortedGearItems = sortGear(filteredGearItems);
  const sortedTreasureItems = sortTreasures(treasureInventory);
  const sortedMaterialItems = sortMaterials(materialInventory);

  // Count gear by section
  const weaponCount = gearItems.filter(item => item.gearPayload?.section === 'weapon').length;
  const armorCount = gearItems.filter(item => item.gearPayload?.section === 'armor').length;
  const itemCount = gearItems.filter(item => item.gearPayload?.section === 'item').length;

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
        <TabsList className="grid w-full grid-cols-3">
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-40" />
              ))}
            </div>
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sortedGearItems.map((item, index) => {
                return (
                  <Card key={`${item.id}-${index}`} data-testid={`gear-item-${item.itemId}`}>
                    <CardHeader>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <CardTitle className="flex items-center gap-2">
                            <span className={getGearColorClass(item.gearPayload)}>{getGearName(item.gearPayload)}</span>
                            <Badge variant="secondary">×{item.quantity}</Badge>
                          </CardTitle>
                          {item.gearPayload && (
                            <CardDescription>
                              {item.gearPayload.section && (
                                <span className="capitalize">{item.gearPayload.section}</span>
                              )}
                            </CardDescription>
                          )}
                        </div>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              disabled={deleteMutation.isPending}
                              data-testid={`delete-gear-${item.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Gear?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete <span className="font-semibold">{getGearName(item.gearPayload)}</span>?
                                This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel data-testid={`cancel-delete-${item.id}`}>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => deleteMutation.mutate(item.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                data-testid={`confirm-delete-${item.id}`}
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </CardHeader>
                    {item.gearPayload && item.gearPayload.affixes && item.gearPayload.affixes.length > 0 && (
                      <CardContent>
                        <div className="space-y-3">
                        <div>
                          <p className="text-sm font-semibold mb-2">Affixes:</p>
                          <div className="space-y-1">
                            {item.gearPayload.affixes.map((affix: any, idx: number) => {
                              const thumbnail = affix.thumbnailId ? imageMap.get(affix.thumbnailId) : null;
                              
                              return (
                                <div key={idx} className="text-sm flex items-center gap-2">
                                  {thumbnail && (
                                    <img
                                      src={thumbnail.imageData}
                                      alt={affix.name}
                                      className="w-8 h-8 object-cover rounded border"
                                    />
                                  )}
                                  <div>
                                    <Badge variant="outline" className="mr-2 capitalize">
                                      {affix.subsection}
                                    </Badge>
                                    <span className="text-muted-foreground">{affix.name}</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        
                        {/* Effects Section */}
                        {item.gearPayload.affixes.some((a: any) => a.effects && a.effects.length > 0) && (
                          <div className="pt-2 border-t">
                            <p className="text-sm font-semibold mb-2 flex items-center gap-1">
                              <Zap className="h-3 w-3" />
                              Effects:
                            </p>
                            <div className="space-y-1">
                              {item.gearPayload.affixes.map((affix: any, idx: number) => (
                                affix.effects && affix.effects.length > 0 && (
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
                    </CardContent>
                  )}
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* Treasure Tab */}
        <TabsContent value="treasure" className="space-y-4" data-testid="content-treasure">
          {/* Sort and View Toggle Section */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold mr-2">Sort by:</span>
                  {treasureViewMode === 'card' ? (
                    <ToggleGroup 
                      type="single" 
                      value={treasureSortOrder} 
                      onValueChange={(value: 'newest' | 'oldest' | 'set' | 'amount-high' | 'amount-low' | 'name-asc' | 'name-desc' | 'rarity-high' | 'rarity-low') => {
                        if (value) setTreasureSortOrder(value);
                      }}
                    >
                      <ToggleGroupItem value="newest" aria-label="Sort by newest first" data-testid="sort-newest-treasure">
                        Newest
                      </ToggleGroupItem>
                      <ToggleGroupItem value="oldest" aria-label="Sort by oldest first" data-testid="sort-oldest-treasure">
                        Oldest
                      </ToggleGroupItem>
                      <ToggleGroupItem value="set" aria-label="Sort by set" data-testid="sort-set-treasure">
                        By Set
                      </ToggleGroupItem>
                      <ToggleGroupItem value="amount-high" aria-label="Sort by amount (high to low)" data-testid="sort-amount-high-treasure">
                        Amount (High)
                      </ToggleGroupItem>
                      <ToggleGroupItem value="amount-low" aria-label="Sort by amount (low to high)" data-testid="sort-amount-low-treasure">
                        Amount (Low)
                      </ToggleGroupItem>
                      <ToggleGroupItem 
                        value={treasureSortOrder === 'name-asc' ? 'name-desc' : 'name-asc'}
                        aria-label="Sort by name" 
                        data-testid="sort-name-treasure"
                        data-state={treasureSortOrder === 'name-asc' || treasureSortOrder === 'name-desc' ? 'on' : 'off'}
                      >
                        Name {treasureSortOrder === 'name-asc' ? '(A-Z)' : treasureSortOrder === 'name-desc' ? '(Z-A)' : '(A-Z)'}
                      </ToggleGroupItem>
                      <ToggleGroupItem 
                        value={treasureSortOrder === 'rarity-high' ? 'rarity-low' : 'rarity-high'}
                        aria-label="Sort by rarity" 
                        data-testid="sort-rarity-treasure"
                        data-state={treasureSortOrder === 'rarity-high' || treasureSortOrder === 'rarity-low' ? 'on' : 'off'}
                      >
                        Rarity {treasureSortOrder === 'rarity-high' ? '(High)' : treasureSortOrder === 'rarity-low' ? '(Low)' : '(High)'}
                      </ToggleGroupItem>
                    </ToggleGroup>
                  ) : (
                    <span className="text-sm text-muted-foreground">Click column headers to sort</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">View:</span>
                  <ToggleGroup 
                    type="single" 
                    value={treasureViewMode} 
                    onValueChange={(value: 'card' | 'list') => {
                      if (value) setTreasureViewMode(value);
                    }}
                  >
                    <ToggleGroupItem value="card" aria-label="Card view" data-testid="view-card-treasure">
                      <LayoutGrid className="h-4 w-4" />
                    </ToggleGroupItem>
                    <ToggleGroupItem value="list" aria-label="List view" data-testid="view-list-treasure">
                      <List className="h-4 w-4" />
                    </ToggleGroupItem>
                  </ToggleGroup>
                </div>
              </div>
            </CardContent>
          </Card>

          {inventoryLoading || treasureLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-40" />
              ))}
            </div>
          ) : sortedTreasureItems.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Gem className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-center">
                  Your treasure chest is empty. Explore the world to find valuable items!
                </p>
              </CardContent>
            </Card>
          ) : treasureViewMode === 'card' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sortedTreasureItems.map((item, index) => {
                const treasureDetails = treasureMap.get(item.itemId);
                const thumbnail = treasureDetails?.thumbnailId
                  ? imageMap.get(treasureDetails.thumbnailId)
                  : null;
                const treasureSet = treasureDetails?.setId
                  ? treasureSetMap.get(treasureDetails.setId)
                  : null;
                const rawRarity = treasureDetails?.rarity ?? null;
                const treasureRarity: RarityType = (rawRarity !== null && typeof rawRarity === 'string' && rawRarity in RARITY_CONFIG) ? rawRarity as RarityType : 'common';
                const rarityConfig = RARITY_CONFIG[treasureRarity];

                return (
                  <Card key={`${item.id}-${index}`} className={`border-2 ${rarityConfig.borderColor}`} data-testid={`treasure-item-${item.itemId}`}>
                    <CardHeader>
                      <div className="flex items-start gap-3">
                        {thumbnail && (
                          <img
                            src={thumbnail.imageData}
                            alt={treasureDetails?.name || 'Treasure'}
                            className={`w-8 h-8 object-cover rounded border-2 ${rarityConfig.borderColor} flex-shrink-0`}
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-col gap-1">
                              <CardTitle className={`text-lg ${rarityConfig.textColor}`}>{treasureDetails?.name || `Treasure #${item.itemId}`}</CardTitle>
                              <div className="flex items-center gap-2 flex-wrap">
                                <Badge variant="outline" className={`w-fit text-xs ${rarityConfig.textColor}`}>
                                  {rarityConfig.label}
                                </Badge>
                                {treasureSet && (
                                  <Badge variant="outline" className="w-fit text-xs">
                                    <Boxes className="h-3 w-3 mr-1" />
                                    {treasureSet.name}
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <Badge variant="secondary" className="flex-shrink-0">×{item.quantity}</Badge>
                          </div>
                          {treasureDetails?.description && (
                            <CardDescription className="mt-2">
                              {treasureDetails.description}
                            </CardDescription>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                );
              })}
            </div>
          ) : (
            /* List View */
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12"></TableHead>
                    <TableHead 
                      className="cursor-pointer hover:bg-muted/50 select-none"
                      onClick={() => setTreasureSortOrder(treasureSortOrder === 'name-asc' ? 'name-desc' : 'name-asc')}
                      data-testid="header-name"
                    >
                      <div className="flex items-center gap-1">
                        Name
                        {treasureSortOrder === 'name-asc' ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : treasureSortOrder === 'name-desc' ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer hover:bg-muted/50 select-none"
                      onClick={() => setTreasureSortOrder(treasureSortOrder === 'rarity-high' ? 'rarity-low' : 'rarity-high')}
                      data-testid="header-rarity"
                    >
                      <div className="flex items-center gap-1">
                        Rarity
                        {treasureSortOrder === 'rarity-high' ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : treasureSortOrder === 'rarity-low' ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer hover:bg-muted/50 select-none"
                      onClick={() => setTreasureSortOrder('set')}
                      data-testid="header-set"
                    >
                      <div className="flex items-center gap-1">
                        Set
                        {treasureSortOrder === 'set' ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer hover:bg-muted/50 select-none text-right"
                      onClick={() => setTreasureSortOrder(treasureSortOrder === 'amount-high' ? 'amount-low' : 'amount-high')}
                      data-testid="header-amount"
                    >
                      <div className="flex items-center gap-1 justify-end">
                        Amount
                        {treasureSortOrder === 'amount-high' ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : treasureSortOrder === 'amount-low' ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedTreasureItems.map((item, index) => {
                    const treasureDetails = treasureMap.get(item.itemId);
                    const thumbnail = treasureDetails?.thumbnailId
                      ? imageMap.get(treasureDetails.thumbnailId)
                      : null;
                    const treasureSet = treasureDetails?.setId
                      ? treasureSetMap.get(treasureDetails.setId)
                      : null;
                    const rawRarity = treasureDetails?.rarity ?? null;
                    const treasureRarity: RarityType = (rawRarity !== null && typeof rawRarity === 'string' && rawRarity in RARITY_CONFIG) ? rawRarity as RarityType : 'common';
                    const rarityConfig = RARITY_CONFIG[treasureRarity];

                    return (
                      <TableRow key={`${item.id}-${index}`} data-testid={`treasure-row-${item.itemId}`}>
                        <TableCell className="w-12">
                          {thumbnail ? (
                            <img
                              src={thumbnail.imageData}
                              alt={treasureDetails?.name || 'Treasure'}
                              className={`w-8 h-8 object-cover rounded border-2 ${rarityConfig.borderColor}`}
                            />
                          ) : (
                            <div className={`w-8 h-8 rounded border-2 ${rarityConfig.borderColor} bg-muted flex items-center justify-center`}>
                              <Gem className="h-4 w-4 text-muted-foreground" />
                            </div>
                          )}
                        </TableCell>
                        <TableCell className={`font-medium ${rarityConfig.textColor}`}>
                          {treasureDetails?.name || `Treasure #${item.itemId}`}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`${rarityConfig.textColor}`}>
                            {rarityConfig.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {treasureSet ? (
                            <Badge variant="outline">
                              <Boxes className="h-3 w-3 mr-1" />
                              {treasureSet.name}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant="secondary">×{item.quantity}</Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Card>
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
                        const thumbnail = materialDetails?.thumbnailId
                          ? imageMap.get(materialDetails.thumbnailId)
                          : null;

                        return (
                          <Card
                            key={`tome-${item.id}-${index}`}
                            className="border-purple-500 bg-purple-50 dark:bg-purple-950/20"
                            data-testid={`tome-item-${item.itemId}`}
                          >
                            <CardHeader>
                              <div className="flex items-start gap-3">
                                {thumbnail && (
                                  <img
                                    src={thumbnail.imageData}
                                    alt={materialDetails?.name || 'Tome'}
                                    className="w-8 h-8 object-cover rounded border border-purple-500 flex-shrink-0"
                                  />
                                )}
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
                        const thumbnail = materialDetails?.thumbnailId
                          ? imageMap.get(materialDetails.thumbnailId)
                          : null;

                        return (
                          <Card
                            key={`material-${item.id}-${index}`}
                            data-testid={`material-item-${item.itemId}`}
                          >
                            <CardHeader>
                              <div className="flex items-start gap-3">
                                {thumbnail && (
                                  <img
                                    src={thumbnail.imageData}
                                    alt={materialDetails?.name || 'Material'}
                                    className="w-8 h-8 object-cover rounded border flex-shrink-0"
                                  />
                                )}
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
      </Tabs>
    </div>
  );
}
