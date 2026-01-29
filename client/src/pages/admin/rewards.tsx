import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Gift, Save, Plus, Pencil, Trash2, Star, ArrowUp, ArrowDown, Image as ImageIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { ImageSelector } from "@/components/ImageSelector";

const settingsSchema = z.object({
  isActive: z.boolean(),
  cooldownMinutes: z.number().min(1, "Cooldown must be at least 1 minute").max(10080, "Cooldown cannot exceed 7 days"),
  influenceAmount: z.number().min(0, "Influence must be 0 or greater"),
});

const rewardSchema = z.object({
  rewardId: z.number().min(1, "Please select a reward"),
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

type DailyRewardsPoolReward = {
  id: number;
  rewardId: number;
  position: number;
  thumbnailImageId?: number | null;
  reward?: Reward; // Joined from rewards table
};

export function AdminRewards() {
  const { toast } = useToast();
  const [editingReward, setEditingReward] = useState<DailyRewardsPoolReward | null>(null);
  const [isRewardDialogOpen, setIsRewardDialogOpen] = useState(false);
  const [thumbnailImage, setThumbnailImage] = useState<string>("");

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
      rewardId: 0,
      thumbnailImageId: null,
    },
  });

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
    
    const submitData = { ...data, thumbnailImageId };
    
    if (editingReward) {
      updateRewardMutation.mutate({ id: editingReward.id, data: submitData });
    } else {
      createRewardMutation.mutate(submitData);
    }
  };

  const handleEditReward = (reward: DailyRewardsPoolReward) => {
    setEditingReward(reward);
    rewardForm.reset({
      rewardId: reward.rewardId,
      thumbnailImageId: reward.thumbnailImageId ?? null,
    });
    setThumbnailImage(reward.thumbnailImageId ? `imageref:${reward.thumbnailImageId}` : "");
    setIsRewardDialogOpen(true);
  };

  const handleAddReward = () => {
    setEditingReward(null);
    rewardForm.reset({
      rewardId: 0,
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

  const isLoading = settingsLoading || poolLoading || rewardsLoading;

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
              Manage the rotating pool of daily rewards. Players receive rewards in order.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!pool || pool.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Gift className="h-12 w-12 mx-auto mb-2 opacity-20" />
                <p>No rewards in pool. Add your first reward to get started.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pool.map((reward, index) => {
                  const isCurrent = index === currentRewardIndex;
                  return (
                    <div
                      key={reward.id}
                      className={`flex items-center justify-between p-4 rounded-lg border ${
                        isCurrent ? 'border-primary bg-primary/5' : ''
                      }`}
                      data-testid={`reward-item-${reward.id}`}
                    >
                      <div className="flex items-center gap-3">
                        {reward.thumbnailImageId && (
                          <img
                            src={`/api/images/${reward.thumbnailImageId}/file`}
                            alt=""
                            className="w-10 h-10 object-cover rounded border border-primary/30"
                          />
                        )}
                        {!reward.thumbnailImageId && isCurrent && (
                          <Star className="h-5 w-5 text-primary" data-testid="current-reward-indicator" />
                        )}
                        <div>
                          <div className="font-semibold flex items-center gap-2">
                            {reward.reward?.name || `Reward #${reward.rewardId}`} {isCurrent && '(Current)'}
                            {reward.thumbnailImageId && isCurrent && (
                              <Star className="h-4 w-4 text-primary" data-testid="current-reward-indicator" />
                            )}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {reward.reward?.description || 'No description'}
                            {' • '}
                            Type: {reward.reward?.type || 'Unknown'}
                            {' • '}
                            Position: {reward.position + 1}
                            {reward.thumbnailImageId && (
                              <>
                                {' • '}
                                <ImageIcon className="h-3 w-3 inline" /> Has Thumbnail
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleMoveUp(reward, index)}
                          disabled={index === 0 || reorderRewardMutation.isPending}
                          data-testid={`button-move-up-reward-${reward.id}`}
                        >
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleMoveDown(reward, index)}
                          disabled={index === pool.length - 1 || reorderRewardMutation.isPending}
                          data-testid={`button-move-down-reward-${reward.id}`}
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditReward(reward)}
                          data-testid={`button-edit-reward-${reward.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteReward(reward.id)}
                          disabled={deleteRewardMutation.isPending}
                          data-testid={`button-delete-reward-${reward.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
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
                      Select a reward from the Rewards Management system. Create new rewards in Rewards Management if needed.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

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
