import { useState, useEffect, useRef, useMemo } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Search, Plus, Edit, Trash2, Coins, Sword, Gem, Hammer, Zap, Fish, ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";
import { 
  Reward, 
  rewardSchema, 
  type RewardFormValues,
  type CurrencyConfig,
  type GearConfig,
  type TreasureConfig,
  type CraftingMaterialConfig,
  type XpConfig,
  type FishingConfig,
  type InventoryItem,
  type Treasure,
  type CraftingMaterial,
  type PoolFish,
  type PoolRod,
  type PoolBait
} from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

const REWARD_TYPES = [
  { value: 'all', label: 'All Types', icon: Gem },
  { value: 'currency', label: 'Currency', icon: Coins },
  { value: 'gear', label: 'Gear', icon: Sword },
  { value: 'treasure', label: 'Treasure', icon: Gem },
  { value: 'crafting_material', label: 'Crafting Material', icon: Hammer },
  { value: 'xp', label: 'Experience', icon: Zap },
  { value: 'fishing', label: 'Fishing', icon: Fish },
  { value: 'influence', label: 'Influence', icon: Gem }
];

type SortField = 'name' | 'description' | 'type' | 'config';
type SortDirection = 'asc' | 'desc' | null;

export default function RewardsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedReward, setSelectedReward] = useState<Reward | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);
  const { toast } = useToast();
  const previousTypeRef = useRef<string | null>(null);
  const isLoadingExistingDataRef = useRef(false);

  // Fetch rewards
  const { data: rewards = [], isLoading } = useQuery<Reward[]>({
    queryKey: ["/api/rewards"],
  });

  // Fetch gear items for dropdown
  const { data: gearItems = [] } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory/all-gear"],
  });

  // Fetch treasure items for dropdown
  const { data: treasureItems = [] } = useQuery<Treasure[]>({
    queryKey: ["/api/treasure"],
  });

  // Fetch crafting materials for dropdown
  const { data: craftingMaterials = [] } = useQuery<CraftingMaterial[]>({
    queryKey: ["/api/crafting-materials"],
  });

  // Fetch pool fish for dropdown
  const { data: poolFish = [] } = useQuery<PoolFish[]>({
    queryKey: ["/api/pool/fish"],
  });

  // Fetch pool rods for dropdown
  const { data: poolRods = [] } = useQuery<PoolRod[]>({
    queryKey: ["/api/pool/rods"],
  });

  // Fetch pool baits for dropdown
  const { data: poolBaits = [] } = useQuery<PoolBait[]>({
    queryKey: ["/api/pool/baits"],
  });

  // Reward form
  const rewardForm = useForm<RewardFormValues>({
    resolver: zodResolver(rewardSchema),
    defaultValues: {
      name: "",
      description: "",
      type: "currency",
      config: {
        currencyType: "gold",
        amount: 1
      } as CurrencyConfig,
    },
  });

  const watchedType = rewardForm.watch("type");

  // Update config when type changes (only for intentional user changes, not when loading existing data)
  useEffect(() => {
    // Skip if we're loading existing data
    if (isLoadingExistingDataRef.current) {
      isLoadingExistingDataRef.current = false;
      previousTypeRef.current = watchedType;
      return;
    }

    // Skip if type hasn't actually changed (initial render)
    if (previousTypeRef.current === watchedType || previousTypeRef.current === null) {
      previousTypeRef.current = watchedType;
      return;
    }

    // User intentionally changed the type, apply defaults
    const type = rewardForm.getValues("type");
    let defaultConfig: any;
    
    switch (type) {
      case 'currency':
        defaultConfig = { currencyType: "gold", amount: 1 };
        break;
      case 'gear':
        defaultConfig = { mode: "random", gearSection: "weapon", allowedRarities: ['common', 'uncommon', 'rare', 'epic', 'legendary', 'radiant'] };
        break;
      case 'treasure':
        defaultConfig = { mode: "random" };
        break;
      case 'crafting_material':
        defaultConfig = { mode: "random", amount: 1 };
        break;
      case 'xp':
        defaultConfig = { amount: 1 };
        break;
      case 'fishing':
        defaultConfig = { mode: "random", fishingSection: "fish" };
        break;
      case 'influence':
        defaultConfig = { amount: 1 };
        break;
    }
    
    rewardForm.setValue("config", defaultConfig);
    previousTypeRef.current = watchedType;
  }, [watchedType]);

  // Create reward mutation
  const createRewardMutation = useMutation({
    mutationFn: (data: RewardFormValues) => apiRequest("POST", "/api/rewards", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rewards"] });
      setIsCreateDialogOpen(false);
      rewardForm.reset();
      toast({
        title: "Reward created",
        description: "The reward has been successfully created.",
      });
    },
    onError: () => {
      toast({
        title: "Create failed",
        description: "Failed to create the reward. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update reward mutation
  const updateRewardMutation = useMutation({
    mutationFn: ({ rewardId, data }: { rewardId: number; data: RewardFormValues }) =>
      apiRequest("PATCH", `/api/rewards/${rewardId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rewards"] });
      setIsEditDialogOpen(false);
      setSelectedReward(null);
      toast({
        title: "Reward updated",
        description: "The reward has been successfully updated.",
      });
    },
    onError: () => {
      toast({
        title: "Update failed",
        description: "Failed to update the reward. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete reward mutation
  const deleteRewardMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/rewards/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rewards"] });
      toast({
        title: "Reward deleted",
        description: "The reward has been successfully deleted.",
      });
    },
    onError: () => {
      toast({
        title: "Delete failed",
        description: "Failed to delete the reward. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Filter rewards based on search and type
  const filteredRewards = rewards.filter(reward => {
    const matchesSearch = reward.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         (reward.description && reward.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesType = selectedType === "all" || reward.type === selectedType;
    return matchesSearch && matchesType;
  });

  const handleSort = (field: SortField) => {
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

  const sortedRewards = useMemo(() => {
    if (!sortField || !sortDirection) return filteredRewards;
    
    return [...filteredRewards].sort((a, b) => {
      let aVal: string;
      let bVal: string;
      
      switch (sortField) {
        case 'name':
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case 'description':
          aVal = (a.description || '').toLowerCase();
          bVal = (b.description || '').toLowerCase();
          break;
        case 'type':
          aVal = a.type;
          bVal = b.type;
          break;
        case 'config':
          aVal = getConfigSummary(a).toLowerCase();
          bVal = getConfigSummary(b).toLowerCase();
          break;
        default:
          return 0;
      }
      
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredRewards, sortField, sortDirection]);

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ChevronsUpDown className="h-4 w-4 ml-1" />;
    if (sortDirection === 'asc') return <ChevronUp className="h-4 w-4 ml-1" />;
    return <ChevronDown className="h-4 w-4 ml-1" />;
  };

  const handleDeleteReward = (reward: Reward) => {
    if (window.confirm(`Are you sure you want to delete "${reward.name}"?`)) {
      deleteRewardMutation.mutate(reward.id);
    }
  };

  const handleEditReward = (reward: Reward) => {
    setSelectedReward(reward);
    isLoadingExistingDataRef.current = true; // Flag that we're loading existing data
    
    // Ensure config has all required fields for the type
    let normalizedConfig = { ...reward.config } as any;
    if (reward.type === 'crafting_material') {
      normalizedConfig = {
        mode: normalizedConfig.mode || 'random',
        amount: normalizedConfig.amount ?? 1,
        materialId: normalizedConfig.materialId,
      };
    } else if (reward.type === 'currency') {
      normalizedConfig = {
        currencyType: normalizedConfig.currencyType || 'gold',
        amount: normalizedConfig.amount ?? 1,
      };
    } else if (reward.type === 'xp') {
      normalizedConfig = {
        amount: normalizedConfig.amount ?? 1,
      };
    } else if (reward.type === 'treasure') {
      normalizedConfig = {
        mode: normalizedConfig.mode || 'random',
        treasureId: normalizedConfig.treasureId,
      };
    } else if (reward.type === 'gear') {
      normalizedConfig = {
        mode: normalizedConfig.mode || 'random',
        gearSection: normalizedConfig.gearSection || 'weapon',
        allowedRarities: normalizedConfig.allowedRarities || ['common', 'uncommon', 'rare', 'epic', 'legendary', 'radiant'],
        inventoryId: normalizedConfig.inventoryId,
      };
    } else if (reward.type === 'fishing') {
      normalizedConfig = {
        mode: normalizedConfig.mode || 'random',
        fishingSection: normalizedConfig.fishingSection || 'fish',
        itemId: normalizedConfig.itemId,
      };
    }
    
    rewardForm.reset({
      name: reward.name,
      description: reward.description || "",
      type: reward.type,
      config: normalizedConfig as RewardFormValues['config'],
      thumbnailId: reward.thumbnailId || undefined,
    });
    setIsEditDialogOpen(true);
  };

  const handleCreateReward = () => {
    previousTypeRef.current = null; // Reset previous type for new reward
    rewardForm.reset({
      name: "",
      description: "",
      type: "currency",
      config: { currencyType: "gold", amount: 1 } as CurrencyConfig,
    });
    setIsCreateDialogOpen(true);
  };

  const handleRewardFormSubmit = (data: RewardFormValues) => {
    // Get all form values directly to ensure nested fields are captured
    const formValues = rewardForm.getValues();
    const config = formValues.config;
    
    // Ensure config has all required fields based on type
    let finalConfig: any;
    
    if (data.type === 'crafting_material') {
      finalConfig = {
        mode: (config as any)?.mode || 'random',
        amount: (config as any)?.amount ?? 1,
      };
      if ((config as any)?.mode === 'specific' && (config as any)?.materialId) {
        finalConfig.materialId = (config as any).materialId;
      }
    } else if (data.type === 'currency') {
      finalConfig = {
        currencyType: (config as any)?.currencyType || 'gold',
        amount: (config as any)?.amount ?? 1,
      };
    } else if (data.type === 'xp') {
      finalConfig = {
        amount: (config as any)?.amount ?? 1,
      };
    } else if (data.type === 'treasure') {
      finalConfig = {
        mode: (config as any)?.mode || 'random',
      };
      if ((config as any)?.mode === 'specific' && (config as any)?.treasureId) {
        finalConfig.treasureId = (config as any).treasureId;
      }
    } else if (data.type === 'gear') {
      finalConfig = {
        mode: (config as any)?.mode || 'random',
      };
      if ((config as any)?.mode === 'random') {
        finalConfig.gearSection = (config as any)?.gearSection || 'weapon';
        if ((config as any)?.allowedRarities) {
          finalConfig.allowedRarities = (config as any).allowedRarities;
        }
      } else if ((config as any)?.inventoryId) {
        finalConfig.inventoryId = (config as any).inventoryId;
      }
    } else if (data.type === 'fishing') {
      finalConfig = {
        mode: (config as any)?.mode || 'random',
        fishingSection: (config as any)?.fishingSection || 'fish',
      };
      if ((config as any)?.mode === 'specific' && (config as any)?.itemId) {
        finalConfig.itemId = (config as any).itemId;
      }
    } else if (data.type === 'influence') {
      finalConfig = {
        amount: (config as any)?.amount ?? 1,
      };
    } else {
      finalConfig = config;
    }
    
    const finalData = { ...data, config: finalConfig };
    
    if (selectedReward) {
      updateRewardMutation.mutate({
        rewardId: selectedReward.id,
        data: finalData
      });
    } else {
      createRewardMutation.mutate(finalData);
    }
  };

  const getTypeIcon = (type: string) => {
    const typeConfig = REWARD_TYPES.find(t => t.value === type);
    const IconComponent = typeConfig?.icon || Gem;
    return <IconComponent className="h-4 w-4" />;
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'currency': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100';
      case 'gear': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100';
      case 'treasure': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-100';
      case 'crafting_material': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100';
      case 'xp': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-100';
      case 'fishing': return 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-100';
      case 'influence': return 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-100';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100';
    }
  };

  const getConfigSummary = (reward: Reward) => {
    const config = reward.config;
    
    switch (reward.type) {
      case 'currency': {
        const currencyConfig = config as CurrencyConfig;
        return `${currencyConfig.amount ?? 1} ${currencyConfig.currencyType === 'gold' ? 'Gold' : 'Element'}`;
      }
      case 'gear': {
        const gearConfig = config as GearConfig;
        if (gearConfig.mode === 'random') {
          const sectionLabels: Record<string, string> = {
            all: 'All (Weapon/Armor/Item)',
            weapon_armor: 'Weapon/Armor',
            weapon: 'Weapon',
            armor: 'Armor',
            item: 'Item'
          };
          const sectionLabel = sectionLabels[gearConfig.gearSection || 'weapon'] || gearConfig.gearSection;
          return `Random ${sectionLabel}`;
        } else {
          const gearItem = gearItems.find(g => g.id === gearConfig.inventoryId);
          return gearItem ? `Specific: ${gearItem.itemId}` : 'Specific Gear';
        }
      }
      case 'treasure': {
        const treasureConfig = config as TreasureConfig;
        if (treasureConfig.mode === 'random') {
          return 'Random Treasure';
        } else {
          const treasureItem = treasureItems.find(t => t.id === treasureConfig.treasureId);
          return treasureItem ? `Specific: ${treasureItem.name}` : 'Specific Treasure';
        }
      }
      case 'crafting_material': {
        const materialConfig = config as CraftingMaterialConfig;
        const amount = materialConfig.amount ?? 1;
        if (materialConfig.mode === 'random') {
          return `${amount}x Random Material`;
        } else {
          const material = craftingMaterials.find(m => m.id === materialConfig.materialId);
          return material ? `${amount}x ${material.name}` : `${amount}x Material`;
        }
      }
      case 'xp': {
        const xpConfig = config as XpConfig;
        return `${xpConfig.amount ?? 1} XP`;
      }
      case 'fishing': {
        const fishingConfig = config as FishingConfig;
        const sectionLabel = fishingConfig.fishingSection === 'fish' ? 'Fish' : 
                            fishingConfig.fishingSection === 'rods' ? 'Rod' : 'Bait';
        if (fishingConfig.mode === 'random') {
          return `Random ${sectionLabel}`;
        } else {
          let itemName = 'Unknown';
          if (fishingConfig.fishingSection === 'fish') {
            const item = poolFish.find(f => f.id === fishingConfig.itemId);
            itemName = item?.name || 'Fish';
          } else if (fishingConfig.fishingSection === 'rods') {
            const item = poolRods.find(r => r.id === fishingConfig.itemId);
            itemName = item?.name || 'Rod';
          } else if (fishingConfig.fishingSection === 'baits') {
            const item = poolBaits.find(b => b.id === fishingConfig.itemId);
            itemName = item?.name || 'Bait';
          }
          return `Specific: ${itemName}`;
        }
      }
      case 'influence': {
        const influenceConfig = config as { amount?: number };
        return `${influenceConfig.amount ?? 1} Influence`;
      }
      default:
        return 'Unknown';
    }
  };

  const renderConfigFields = () => {
    const type = rewardForm.watch("type");
    
    switch (type) {
      case 'currency':
        return (
          <>
            <FormField
              control={rewardForm.control}
              name="config.currencyType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Currency Type</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value as string}>
                    <FormControl>
                      <SelectTrigger data-testid="select-currency-type">
                        <SelectValue placeholder="Select currency type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="gold">Gold</SelectItem>
                      <SelectItem value="element">Element</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={rewardForm.control}
              name="config.amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      min="1"
                      {...field}
                      value={field.value ?? 1}
                      onChange={e => {
                        const parsed = parseInt(e.target.value);
                        field.onChange(isNaN(parsed) ? 1 : parsed);
                      }}
                      data-testid="input-currency-amount"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        );
      
      case 'gear':
        const gearMode = rewardForm.watch("config.mode");
        return (
          <>
            <FormField
              control={rewardForm.control}
              name="config.mode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mode</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value as string}>
                    <FormControl>
                      <SelectTrigger data-testid="select-gear-mode">
                        <SelectValue placeholder="Select mode" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="specific">Specific</SelectItem>
                      <SelectItem value="random">Random</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {gearMode === 'specific' ? (
              <FormField
                control={rewardForm.control}
                name="config.inventoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Select Gear</FormLabel>
                    <Select 
                      onValueChange={(v) => field.onChange(parseInt(v))} 
                      value={field.value?.toString() || ""}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-gear-item">
                          <SelectValue placeholder="Select gear item" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {gearItems.map((item) => (
                          <SelectItem key={item.id} value={item.id.toString()}>
                            Gear Item #{item.itemId}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <>
                <FormField
                  control={rewardForm.control}
                  name="config.gearSection"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Gear Section</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value as string}>
                        <FormControl>
                          <SelectTrigger data-testid="select-gear-section">
                            <SelectValue placeholder="Select gear section" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="all">All (Weapon/Armor/Item)</SelectItem>
                          <SelectItem value="weapon_armor">Weapon/Armor</SelectItem>
                          <SelectItem value="weapon">Weapon</SelectItem>
                          <SelectItem value="armor">Armor</SelectItem>
                          <SelectItem value="item">Item</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={rewardForm.control}
                  name="config.allowedRarities"
                  render={({ field }) => {
                    const rarities = (field.value as string[]) || ['common', 'uncommon', 'rare', 'epic', 'legendary', 'radiant'];
                    const RARITY_OPTIONS = [
                      { value: 'common', label: 'Common', color: 'text-gray-500' },
                      { value: 'uncommon', label: 'Uncommon', color: 'text-green-500' },
                      { value: 'rare', label: 'Rare', color: 'text-blue-500' },
                      { value: 'epic', label: 'Epic', color: 'text-purple-500' },
                      { value: 'legendary', label: 'Legendary', color: 'text-yellow-500' },
                      { value: 'radiant', label: 'Radiant', color: 'text-red-500' },
                    ];
                    return (
                      <FormItem>
                        <FormLabel>Allowed Rarities</FormLabel>
                        <p className="text-xs text-muted-foreground mb-2">
                          Select which rarities can be generated for this reward
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {RARITY_OPTIONS.map(rarity => (
                            <div key={rarity.value} className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                id={`reward-rarity-${rarity.value}`}
                                checked={rarities.includes(rarity.value)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    // If selecting radiant, also select legendary (radiant requires legendary)
                                    if (rarity.value === 'radiant') {
                                      const newRarities = [...rarities, rarity.value];
                                      if (!newRarities.includes('legendary')) {
                                        newRarities.push('legendary');
                                      }
                                      field.onChange(newRarities);
                                    } else {
                                      field.onChange([...rarities, rarity.value]);
                                    }
                                  } else {
                                    // If deselecting legendary, also deselect radiant
                                    if (rarity.value === 'legendary') {
                                      field.onChange(rarities.filter((r: string) => r !== rarity.value && r !== 'radiant'));
                                    } else {
                                      field.onChange(rarities.filter((r: string) => r !== rarity.value));
                                    }
                                  }
                                }}
                                data-testid={`checkbox-reward-rarity-${rarity.value}`}
                                className="h-4 w-4"
                              />
                              <label htmlFor={`reward-rarity-${rarity.value}`} className={`font-normal cursor-pointer ${rarity.color}`}>
                                {rarity.label}{rarity.value === 'radiant' && ' (requires Legendary)'}
                              </label>
                            </div>
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />
              </>
            )}
          </>
        );
      
      case 'treasure':
        const treasureMode = rewardForm.watch("config.mode");
        return (
          <>
            <FormField
              control={rewardForm.control}
              name="config.mode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mode</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value as string}>
                    <FormControl>
                      <SelectTrigger data-testid="select-treasure-mode">
                        <SelectValue placeholder="Select mode" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="specific">Specific</SelectItem>
                      <SelectItem value="random">Random</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {treasureMode === 'specific' && (
              <FormField
                control={rewardForm.control}
                name="config.treasureId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Select Treasure</FormLabel>
                    <Select 
                      onValueChange={(v) => field.onChange(parseInt(v))} 
                      value={field.value?.toString() || ""}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-treasure-item">
                          <SelectValue placeholder="Select treasure item" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {treasureItems.map((item) => (
                          <SelectItem key={item.id} value={item.id.toString()}>
                            {item.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </>
        );
      
      case 'crafting_material':
        const materialMode = rewardForm.watch("config.mode");
        return (
          <>
            <FormField
              control={rewardForm.control}
              name="config.mode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mode</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value as string}>
                    <FormControl>
                      <SelectTrigger data-testid="select-material-mode">
                        <SelectValue placeholder="Select mode" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="specific">Specific</SelectItem>
                      <SelectItem value="random">Random</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={rewardForm.control}
              name="config.amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      min="1"
                      {...field}
                      value={field.value ?? 1}
                      onChange={e => {
                        const parsed = parseInt(e.target.value);
                        field.onChange(isNaN(parsed) ? 1 : parsed);
                      }}
                      data-testid="input-material-amount"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {materialMode === 'specific' && (
              <FormField
                control={rewardForm.control}
                name="config.materialId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Select Material</FormLabel>
                    <Select 
                      onValueChange={(v) => field.onChange(parseInt(v))} 
                      value={field.value?.toString() || ""}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-material-item">
                          <SelectValue placeholder="Select material" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {craftingMaterials.map((item) => (
                          <SelectItem key={item.id} value={item.id.toString()}>
                            {item.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </>
        );
      
      case 'xp':
        return (
          <FormField
            control={rewardForm.control}
            name="config.amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Amount</FormLabel>
                <FormControl>
                  <Input 
                    type="number" 
                    min="1"
                    {...field}
                    value={field.value ?? 1}
                    onChange={e => {
                      const parsed = parseInt(e.target.value);
                      field.onChange(isNaN(parsed) ? 1 : parsed);
                    }}
                    data-testid="input-xp-amount"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        );
      
      case 'fishing':
        const fishingMode = rewardForm.watch("config.mode");
        const fishingSection = rewardForm.watch("config.fishingSection");
        return (
          <>
            <FormField
              control={rewardForm.control}
              name="config.mode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mode</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value as string}>
                    <FormControl>
                      <SelectTrigger data-testid="select-fishing-mode">
                        <SelectValue placeholder="Select mode" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="specific">Specific</SelectItem>
                      <SelectItem value="random">Random</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={rewardForm.control}
              name="config.fishingSection"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fishing Section</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value as string}>
                    <FormControl>
                      <SelectTrigger data-testid="select-fishing-section">
                        <SelectValue placeholder="Select section" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="fish">Fish</SelectItem>
                      <SelectItem value="rods">Rods</SelectItem>
                      <SelectItem value="baits">Baits</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {fishingMode === 'specific' && (
              <FormField
                control={rewardForm.control}
                name="config.itemId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Select {fishingSection === 'fish' ? 'Fish' : fishingSection === 'rods' ? 'Rod' : 'Bait'}
                    </FormLabel>
                    <Select 
                      onValueChange={(v) => field.onChange(parseInt(v))} 
                      value={field.value?.toString() || ""}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-fishing-item">
                          <SelectValue placeholder="Select item" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {fishingSection === 'fish' && poolFish.map((item) => (
                          <SelectItem key={item.id} value={item.id.toString()}>
                            {item.name}
                          </SelectItem>
                        ))}
                        {fishingSection === 'rods' && poolRods.map((item) => (
                          <SelectItem key={item.id} value={item.id.toString()}>
                            {item.name}
                          </SelectItem>
                        ))}
                        {fishingSection === 'baits' && poolBaits.map((item) => (
                          <SelectItem key={item.id} value={item.id.toString()}>
                            {item.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </>
        );
      
      case 'influence':
        return (
          <FormField
            control={rewardForm.control}
            name="config.amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Amount</FormLabel>
                <FormControl>
                  <Input 
                    type="number" 
                    min="1"
                    {...field}
                    value={field.value ?? 1}
                    onChange={e => {
                      const parsed = parseInt(e.target.value);
                      field.onChange(isNaN(parsed) ? 1 : parsed);
                    }}
                    data-testid="input-influence-amount"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        );
      
      default:
        return null;
    }
  };

  const renderDialogContent = (isEdit: boolean, onClose: () => void) => (
    <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{isEdit ? 'Edit Reward' : 'Create Reward'}</DialogTitle>
      </DialogHeader>
      <Form {...rewardForm}>
        <form onSubmit={rewardForm.handleSubmit(handleRewardFormSubmit)} className="space-y-4">
          <FormField
            control={rewardForm.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Reward Name</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Enter reward name" data-testid="input-reward-name" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={rewardForm.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea 
                    {...field}
                    value={field.value || ""}
                    placeholder="Enter reward description" 
                    rows={3}
                    data-testid="input-reward-description"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={rewardForm.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Type</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-reward-type">
                      <SelectValue placeholder="Select reward type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="currency">Currency</SelectItem>
                    <SelectItem value="gear">Gear</SelectItem>
                    <SelectItem value="treasure">Treasure</SelectItem>
                    <SelectItem value="crafting_material">Crafting Material</SelectItem>
                    <SelectItem value="xp">Experience Points</SelectItem>
                    <SelectItem value="fishing">Fishing</SelectItem>
                    <SelectItem value="influence">Influence</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {renderConfigFields()}
          
          <div className="flex justify-end gap-2 pt-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onClose}
              disabled={createRewardMutation.isPending || updateRewardMutation.isPending}
              data-testid="button-cancel"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={createRewardMutation.isPending || updateRewardMutation.isPending}
              data-testid="button-submit"
            >
              {(createRewardMutation.isPending || updateRewardMutation.isPending) 
                ? "Saving..." 
                : isEdit ? "Update Reward" : "Create Reward"}
            </Button>
          </div>
        </form>
      </Form>
    </DialogContent>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-medieval text-secondary">Rewards Management</h1>
        <Button 
          className="bg-primary text-primary-foreground hover:bg-primary/80"
          onClick={handleCreateReward}
          data-testid="button-create-reward"
        >
          <Plus className="h-4 w-4 mr-2" />
          Create Reward
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search rewards..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search"
                />
              </div>
            </div>
            <div className="w-full md:w-48">
              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger data-testid="select-filter-type">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {REWARD_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      <div className="flex items-center gap-2">
                        {<type.icon className="h-4 w-4" />}
                        {type.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {isLoading ? "Loading..." : `${filteredRewards.length} reward${filteredRewards.length !== 1 ? 's' : ''} found`}
          </p>
        </div>

        {isLoading ? (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]"></TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Config</TableHead>
                  <TableHead className="w-[100px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i} className="animate-pulse">
                    <TableCell><div className="h-8 w-8 bg-muted rounded"></div></TableCell>
                    <TableCell><div className="h-4 bg-muted rounded w-24"></div></TableCell>
                    <TableCell><div className="h-4 bg-muted rounded w-32"></div></TableCell>
                    <TableCell><div className="h-6 bg-muted rounded w-16"></div></TableCell>
                    <TableCell><div className="h-4 bg-muted rounded w-20"></div></TableCell>
                    <TableCell><div className="h-8 bg-muted rounded w-16"></div></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : filteredRewards.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Gem className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No rewards found</h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery || selectedType !== "all" 
                  ? "Try adjusting your search or filters" 
                  : "Get started by creating your first reward"}
              </p>
              <Button onClick={handleCreateReward} data-testid="button-create-first">
                <Plus className="h-4 w-4 mr-2" />
                Create First Reward
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]"></TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleSort('name')}
                  >
                    <div className="flex items-center">
                      Name
                      <SortIcon field="name" />
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleSort('description')}
                  >
                    <div className="flex items-center">
                      Description
                      <SortIcon field="description" />
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleSort('type')}
                  >
                    <div className="flex items-center">
                      Type
                      <SortIcon field="type" />
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleSort('config')}
                  >
                    <div className="flex items-center">
                      Config
                      <SortIcon field="config" />
                    </div>
                  </TableHead>
                  <TableHead className="w-[100px] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedRewards.map((reward) => (
                  <TableRow key={reward.id} data-testid={`row-reward-${reward.id}`}>
                    <TableCell>
                      <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center border border-secondary">
                        {getTypeIcon(reward.type)}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium font-medieval">
                      {reward.name}
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-[250px] truncate">
                      {reward.description || '-'}
                    </TableCell>
                    <TableCell>
                      <Badge className={`${getTypeColor(reward.type)} text-xs`}>
                        {reward.type.replace('_', ' ').charAt(0).toUpperCase() + reward.type.replace('_', ' ').slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {getConfigSummary(reward)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => handleEditReward(reward)}
                          data-testid={`button-edit-${reward.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => handleDeleteReward(reward)}
                          disabled={deleteRewardMutation.isPending}
                          data-testid={`button-delete-${reward.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
      
      {/* Create Reward Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        {renderDialogContent(false, () => setIsCreateDialogOpen(false))}
      </Dialog>

      {/* Edit Reward Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        {renderDialogContent(true, () => setIsEditDialogOpen(false))}
      </Dialog>
    </div>
  );
}
