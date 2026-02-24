import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Gift, Save, Plus, Pencil, Trash2, Star, ArrowUp, ArrowDown, Image as ImageIcon, ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { ImageSelector } from "@/components/ImageSelector";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const settingsSchema = z.object({
  isActive: z.boolean(),
  cooldownMinutes: z.number().min(1, "Cooldown must be at least 1 minute").max(10080, "Cooldown cannot exceed 7 days"),
  influenceAmount: z.number().min(0, "Influence must be 0 or greater"),
});

const rewardSchema = z.object({
  sourceType: z.enum(['reward', 'loot_table']),
  rewardId: z.number().nullable().optional(),
  lootTableId: z.number().nullable().optional(),
  position: z.number().optional(),
  thumbnailImageId: z.number().nullable().optional(),
});

type SettingsFormValues = z.infer<typeof settingsSchema>;
type RewardFormValues = z.infer<typeof rewardSchema>;

type DailyRewardsSettings = {
  id: number;
  isActive: boolean;
  cooldownMinutes: number;
  currentRewardIndex: number;
  influenceAmount: number;
};

type Reward = {
  id: number;
  name: string;
  description: string;
  type: 'currency' | 'gear' | 'treasure' | 'crafting_material' | 'xp';
  config: any;
};

type LootTable = {
  id: number;
  name: string;
  description?: string | null;
};

type DailyRewardsPoolReward = {
  id: number;
  rewardId?: number | null;
  lootTableId?: number | null;
  position: number;
  thumbnailImageId?: number | null;
  reward?: Reward | null;
  lootTable?: LootTable | null;
};

type SortField = 'position' | 'name' | 'description' | 'type' | 'hasThumbnail';
type SortDirection = 'asc' | 'desc' | null;

export function AdminRewards() {
  const { toast } = useToast();
  const [editingReward, setEditingReward] = useState<DailyRewardsPoolReward | null>(null);
  const [isRewardDialogOpen, setIsRewardDialogOpen] = useState(false);
  const [thumbnailImage, setThumbnailImage] = useState<string>("");
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);

  // Fetch settings
  const { data: settings, isLoading: settingsLoading } = useQuery<DailyRewardsSettings>({
    queryKey: ["/api/daily-rewards/settings"],
  });

  // Fetch reward pool
  const { data: pool, isLoading: poolLoading } = useQuery<DailyRewardsPoolReward[]>({
    queryKey: ["/api/daily-rewards/pool"],
  });

  // Fetch all rewards for selection
  const { data: allRewards, isLoading: rewardsLoading } = useQuery<Reward[]>({
    queryKey: ["/api/rewards"],
  });

  // Fetch all loot tables for selection
  const { data: allLootTables, isLoading: lootTablesLoading } = useQuery<LootTable[]>({
    queryKey: ["/api/loot-tables"],
  });

  const settingsForm = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      isActive: true,
      cooldownMinutes: 1440,
      influenceAmount: 0,
    },
  });

  useEffect(() => {
    if (settings) {
      settingsForm.reset({
        isActive: settings.isActive,
        cooldownMinutes: settings.cooldownMinutes,
        influenceAmount: settings.influenceAmount ?? 0,
      });
    }
  }, [settings, settingsForm]);

  const rewardForm = useForm<RewardFormValues>({
    resolver: zodResolver(rewardSchema),
    defaultValues: {
      sourceType: 'reward',
      rewardId: null,
      lootTableId: null,
      thumbnailImageId: null,
    },
  });

  const watchedSourceType = rewardForm.watch('sourceType');

  // Update settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (data: SettingsFormValues) =>
      apiRequest("PATCH", "/api/daily-rewards/settings", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/daily-rewards/settings"] });
      toast({ 
        title: "Success", 
        description: "Settings updated successfully" 
      });
    },
    onError: () => {
      toast({ 
        title: "Error", 
        description: "Failed to update settings", 
        variant: "destructive" 
      });
    },
  });

  // Create reward mutation
  const createRewardMutation = useMutation({
    mutationFn: async (data: RewardFormValues) => {
      const position = pool ? pool.length : 0;
      return apiRequest("POST", "/api/daily-rewards/pool", { ...data, position });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/daily-rewards/pool"] });
      setIsRewardDialogOpen(false);
      rewardForm.reset();
      toast({ 
        title: "Success", 
        description: "Reward added to pool successfully" 
      });
    },
    onError: () => {
      toast({ 
        title: "Error", 
        description: "Failed to add reward", 
        variant: "destructive" 
      });
    },
  });

  // Update reward mutation
  const updateRewardMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: RewardFormValues }) =>
      apiRequest("PATCH", `/api/daily-rewards/pool/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/daily-rewards/pool"] });
      setIsRewardDialogOpen(false);
      setEditingReward(null);
      rewardForm.reset();
      toast({ 
        title: "Success", 
        description: "Reward updated successfully" 
      });
    },
    onError: () => {
      toast({ 
        title: "Error", 
        description: "Failed to update reward", 
        variant: "destructive" 
      });
    },
  });

  // Delete reward mutation
  const deleteRewardMutation = useMutation({
    mutationFn: async (id: number) =>
      apiRequest("DELETE", `/api/daily-rewards/pool/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/daily-rewards/pool"] });
      toast({ 
        title: "Success", 
        description: "Reward deleted successfully" 
      });
    },
    onError: () => {
      toast({ 
        title: "Error", 
        description: "Failed to delete reward", 
        variant: "destructive" 
      });
    },
  });

  // Reorder reward mutation (atomic)
  const reorderRewardMutation = useMutation({
    mutationFn: async (orderedIds: number[]) =>
      apiRequest("POST", "/api/daily-rewards/pool/reorder", { orderedIds }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/daily-rewards/pool"] });
    },
    onError: () => {
      toast({ 
        title: "Error", 
        description: "Failed to reorder rewards", 
        variant: "destructive" 
      });
    },
  });

  const onSettingsSubmit = (data: SettingsFormValues) => {
    updateSettingsMutation.mutate(data);
  };

  const onRewardSubmit = (data: RewardFormValues) => {
    let thumbnailImageId: number | null = null;
    if (thumbnailImage) {
      if (thumbnailImage.startsWith("imageref:")) {
        thumbnailImageId = parseInt(thumbnailImage.replace("imageref:", ""), 10);
      }
    }
    
    const submitData = {
      thumbnailImageId,
      rewardId: data.sourceType === 'reward' ? (data.rewardId ?? null) : null,
      lootTableId: data.sourceType === 'loot_table' ? (data.lootTableId ?? null) : null,
    };
    
    if (editingReward) {
      updateRewardMutation.mutate({ id: editingReward.id, data: submitData });
    } else {
      createRewardMutation.mutate(submitData);
    }
  };

  const handleEditReward = (reward: DailyRewardsPoolReward) => {
    setEditingReward(reward);
    const sourceType = reward.lootTableId ? 'loot_table' : 'reward';
    rewardForm.reset({
      sourceType,
      rewardId: reward.rewardId ?? null,
      lootTableId: reward.lootTableId ?? null,
      thumbnailImageId: reward.thumbnailImageId ?? null,
    });
    setThumbnailImage(reward.thumbnailImageId ? `imageref:${reward.thumbnailImageId}` : "");
    setIsRewardDialogOpen(true);
  };

  const handleAddReward = () => {
    setEditingReward(null);
    rewardForm.reset({
      sourceType: 'reward',
      rewardId: null,
      lootTableId: null,
      thumbnailImageId: null,
    });
    setThumbnailImage("");
    setIsRewardDialogOpen(true);
  };

  const handleDeleteReward = (id: number) => {
    if (confirm("Are you sure you want to delete this reward?")) {
      deleteRewardMutation.mutate(id);
    }
  };

  const handleMoveUp = (reward: DailyRewardsPoolReward, index: number) => {
    if (index === 0 || !pool) return;
    
    const newPool = [...pool];
    [newPool[index - 1], newPool[index]] = [newPool[index], newPool[index - 1]];
    
    const orderedIds = newPool.map(r => r.id);
    reorderRewardMutation.mutate(orderedIds);
  };

  const handleMoveDown = (reward: DailyRewardsPoolReward, index: number) => {
    if (!pool || index === pool.length - 1) return;
    
    const newPool = [...pool];
    [newPool[index], newPool[index + 1]] = [newPool[index + 1], newPool[index]];
    
    const orderedIds = newPool.map(r => r.id);
    reorderRewardMutation.mutate(orderedIds);
  };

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

  const sortedPool = useMemo(() => {
    if (!pool || !sortField || !sortDirection) return pool;
    
    return [...pool].sort((a, b) => {
      let aVal: any;
      let bVal: any;
      
      switch (sortField) {
        case 'position':
          aVal = a.position;
          bVal = b.position;
          break;
        case 'name':
          aVal = a.reward?.name || '';
          bVal = b.reward?.name || '';
          break;
        case 'description':
          aVal = a.reward?.description || '';
          bVal = b.reward?.description || '';
          break;
        case 'type':
          aVal = a.reward?.type || '';
          bVal = b.reward?.type || '';
          break;
        case 'hasThumbnail':
          aVal = a.thumbnailImageId ? 1 : 0;
          bVal = b.thumbnailImageId ? 1 : 0;
          break;
        default:
          return 0;
      }
      
      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }
      
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [pool, sortField, sortDirection]);

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ChevronsUpDown className="h-4 w-4 ml-1" />;
    if (sortDirection === 'asc') return <ChevronUp className="h-4 w-4 ml-1" />;
    return <ChevronDown className="h-4 w-4 ml-1" />;
  };

  const isLoading = settingsLoading || poolLoading || rewardsLoading || lootTablesLoading;

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" data-testid="loading-spinner" />
        </div>
      </div>
    );
  }

  const currentRewardIndex = settings?.currentRewardIndex ?? 0;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Gift className="h-8 w-8" />
          Daily Rewards Pool
        </h1>
        <p className="text-muted-foreground mt-2">
          Configure rotating daily rewards for players. Rewards cycle through the pool in order after each claim.
        </p>
      </div>

      <div className="space-y-6">
        {/* Settings Card */}
        <Card>
          <CardHeader>
            <CardTitle>Global Settings</CardTitle>
            <CardDescription>
              Control the daily rewards system and set the cooldown period
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...settingsForm}>
              <form onSubmit={settingsForm.handleSubmit(onSettingsSubmit)} className="space-y-6">
                <FormField
                  control={settingsForm.control}
                  name="cooldownMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cooldown (Minutes)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          max={10080}
                          data-testid="input-cooldown-minutes"
                          {...field}
                          onChange={(e) => {
                            const val = parseInt(e.target.value);
                            field.onChange(isNaN(val) ? field.value : val);
                          }}
                        />
                      </FormControl>
                      <FormDescription>
                        Time between claims in minutes (1440 = 24 hours, max 10080 = 7 days)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={settingsForm.control}
                  name="influenceAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Influence Awarded</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          data-testid="input-influence-amount"
                          {...field}
                          onChange={(e) => {
                            const val = parseInt(e.target.value);
                            field.onChange(isNaN(val) ? field.value : val);
                          }}
                        />
                      </FormControl>
                      <FormDescription>
                        Amount of Influence awarded each time a daily reward is claimed (0 = disabled)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={settingsForm.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Enable Daily Rewards
                        </FormLabel>
                        <FormDescription>
                          Allow players to claim daily rewards
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-is-active"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit" 
                  disabled={updateSettingsMutation.isPending}
                  className="w-full"
                  data-testid="button-save-settings"
                >
                  {updateSettingsMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save Settings
                    </>
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Reward Pool Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Reward Pool</span>
              <Button onClick={handleAddReward} data-testid="button-add-reward">
                <Plus className="mr-2 h-4 w-4" />
                Add Reward
              </Button>
            </CardTitle>
            <CardDescription>
              Manage the rotating pool of daily rewards. Players receive rewards in order. Click column headers to sort.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!pool || pool.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Gift className="h-12 w-12 mx-auto mb-2 opacity-20" />
                <p>No rewards in pool. Add your first reward to get started.</p>
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[60px]">Thumb</TableHead>
                      <TableHead 
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => handleSort('position')}
                      >
                        <div className="flex items-center">
                          Position
                          <SortIcon field="position" />
                        </div>
                      </TableHead>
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
                        className="cursor-pointer hover:bg-muted/50 w-[100px]"
                        onClick={() => handleSort('hasThumbnail')}
                      >
                        <div className="flex items-center">
                          Thumbnail
                          <SortIcon field="hasThumbnail" />
                        </div>
                      </TableHead>
                      <TableHead className="w-[80px]">Current</TableHead>
                      <TableHead className="w-[180px] text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(sortedPool || []).map((reward) => {
                      const originalIndex = pool?.findIndex(r => r.id === reward.id) ?? 0;
                      const isCurrent = originalIndex === currentRewardIndex;
                      return (
                        <TableRow 
                          key={reward.id}
                          className={isCurrent ? 'bg-primary/5' : ''}
                          data-testid={`reward-item-${reward.id}`}
                        >
                          <TableCell>
                            {reward.thumbnailImageId ? (
                              <img
                                src={`/api/images/${reward.thumbnailImageId}/file`}
                                alt=""
                                className="w-10 h-10 object-cover rounded border border-primary/30"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded border border-muted flex items-center justify-center">
                                <ImageIcon className="h-4 w-4 text-muted-foreground" />
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="font-medium">{reward.position + 1}</TableCell>
                          <TableCell className="font-medium">
                            {reward.lootTableId
                              ? (reward.lootTable?.name || `Loot Table #${reward.lootTableId}`)
                              : (reward.reward?.name || `Reward #${reward.rewardId}`)}
                          </TableCell>
                          <TableCell className="text-muted-foreground max-w-[200px] truncate">
                            {reward.lootTableId
                              ? (reward.lootTable?.description || 'Rolls on a loot table')
                              : (reward.reward?.description || 'No description')}
                          </TableCell>
                          <TableCell>
                            {reward.lootTableId
                              ? <span className="inline-flex items-center gap-1 text-purple-500 font-medium"><span>🎲</span> Loot Table</span>
                              : <span className="capitalize">{reward.reward?.type || 'Unknown'}</span>}
                          </TableCell>
                          <TableCell>
                            {reward.thumbnailImageId ? (
                              <span className="text-green-500 flex items-center gap-1">
                                <ImageIcon className="h-3 w-3" /> Yes
                              </span>
                            ) : (
                              <span className="text-muted-foreground">No</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {isCurrent && (
                              <Star className="h-5 w-5 text-primary" data-testid="current-reward-indicator" />
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex gap-1 justify-end">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleMoveUp(reward, originalIndex)}
                                disabled={originalIndex === 0 || reorderRewardMutation.isPending}
                                data-testid={`button-move-up-reward-${reward.id}`}
                              >
                                <ArrowUp className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleMoveDown(reward, originalIndex)}
                                disabled={originalIndex === (pool?.length ?? 1) - 1 || reorderRewardMutation.isPending}
                                data-testid={`button-move-down-reward-${reward.id}`}
                              >
                                <ArrowDown className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleEditReward(reward)}
                                data-testid={`button-edit-reward-${reward.id}`}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDeleteReward(reward.id)}
                                disabled={deleteRewardMutation.isPending}
                                data-testid={`button-delete-reward-${reward.id}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add/Edit Reward Dialog */}
      <Dialog open={isRewardDialogOpen} onOpenChange={setIsRewardDialogOpen}>
        <DialogContent data-testid="dialog-reward-form">
          <DialogHeader>
            <DialogTitle>
              {editingReward ? 'Edit Reward' : 'Add Reward'}
            </DialogTitle>
            <DialogDescription>
              {editingReward ? 'Update the reward details' : 'Add a new reward to the pool'}
            </DialogDescription>
          </DialogHeader>
          
          <Form {...rewardForm}>
            <form onSubmit={rewardForm.handleSubmit(onRewardSubmit)} className="space-y-4">
              <FormField
                control={rewardForm.control}
                name="sourceType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Source Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-source-type">
                          <SelectValue placeholder="Choose source type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="reward">Reward</SelectItem>
                        <SelectItem value="loot_table">Loot Table</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Choose whether this pool slot uses a direct Reward or rolls on a Loot Table.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {watchedSourceType === 'reward' && (
                <FormField
                  control={rewardForm.control}
                  name="rewardId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Select Reward</FormLabel>
                      <Select 
                        onValueChange={(val) => field.onChange(parseInt(val))} 
                        value={field.value?.toString() || ""}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-reward">
                            <SelectValue placeholder="Choose a reward from Rewards Management" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {allRewards?.map((reward) => (
                            <SelectItem key={reward.id} value={reward.id.toString()}>
                              {reward.name} ({reward.type})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Select a reward from the Rewards Management system.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {watchedSourceType === 'loot_table' && (
                <FormField
                  control={rewardForm.control}
                  name="lootTableId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Select Loot Table</FormLabel>
                      <Select 
                        onValueChange={(val) => field.onChange(parseInt(val))} 
                        value={field.value?.toString() || ""}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-loot-table">
                            <SelectValue placeholder="Choose a loot table" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {allLootTables?.map((lt) => (
                            <SelectItem key={lt.id} value={lt.id.toString()}>
                              {lt.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        When claimed, the player will receive a random reward rolled from this loot table.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <FormItem>
                <FormLabel>Thumbnail Image (Optional)</FormLabel>
                <FormControl>
                  <ImageSelector
                    value={thumbnailImage}
                    onChange={setThumbnailImage}
                    category="Item"
                    label="Reward Thumbnail"
                    allowUpload={true}
                    useImageRef={true}
                  />
                </FormControl>
                <FormDescription>
                  Choose an optional image to display when this reward is claimed.
                </FormDescription>
              </FormItem>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsRewardDialogOpen(false);
                    setEditingReward(null);
                  }}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createRewardMutation.isPending || updateRewardMutation.isPending}
                  data-testid="button-save-reward"
                >
                  {(createRewardMutation.isPending || updateRewardMutation.isPending) ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      {editingReward ? 'Update' : 'Add'} Reward
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default AdminRewards;
