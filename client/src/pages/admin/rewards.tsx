import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Gift, Save, Plus, Pencil, Trash2, Star, ArrowUp, ArrowDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";

const settingsSchema = z.object({
  isActive: z.boolean(),
  cooldownMinutes: z.number().min(1, "Cooldown must be at least 1 minute").max(10080, "Cooldown cannot exceed 7 days"),
});

const rewardSchema = z.object({
  rewardType: z.enum(['gold', 'element', 'gear']),
  minAmount: z.number().min(1, "Min amount must be at least 1"),
  maxAmount: z.number().min(1, "Max amount must be at least 1"),
  position: z.number().optional(),
}).refine(data => data.maxAmount >= data.minAmount, {
  message: "Max amount must be greater than or equal to min amount",
  path: ["maxAmount"],
});

type SettingsFormValues = z.infer<typeof settingsSchema>;
type RewardFormValues = z.infer<typeof rewardSchema>;

type DailyRewardsSettings = {
  id: number;
  isActive: boolean;
  cooldownMinutes: number;
  currentRewardIndex: number;
};

type DailyRewardsPoolReward = {
  id: number;
  rewardType: 'gold' | 'element' | 'gear';
  minAmount: number;
  maxAmount: number;
  position: number;
};

export function AdminRewards() {
  const { toast } = useToast();
  const [editingReward, setEditingReward] = useState<DailyRewardsPoolReward | null>(null);
  const [isRewardDialogOpen, setIsRewardDialogOpen] = useState(false);

  // Fetch settings
  const { data: settings, isLoading: settingsLoading } = useQuery<DailyRewardsSettings>({
    queryKey: ["/api/daily-rewards/settings"],
  });

  // Fetch reward pool
  const { data: pool, isLoading: poolLoading } = useQuery<DailyRewardsPoolReward[]>({
    queryKey: ["/api/daily-rewards/pool"],
  });

  const settingsForm = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      isActive: true,
      cooldownMinutes: 1440,
    },
  });

  useEffect(() => {
    if (settings) {
      settingsForm.reset({
        isActive: settings.isActive,
        cooldownMinutes: settings.cooldownMinutes,
      });
    }
  }, [settings, settingsForm]);

  const rewardForm = useForm<RewardFormValues>({
    resolver: zodResolver(rewardSchema),
    defaultValues: {
      rewardType: "gold",
      minAmount: 100,
      maxAmount: 500,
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
    if (editingReward) {
      updateRewardMutation.mutate({ id: editingReward.id, data });
    } else {
      createRewardMutation.mutate(data);
    }
  };

  const handleEditReward = (reward: DailyRewardsPoolReward) => {
    setEditingReward(reward);
    rewardForm.reset({
      rewardType: reward.rewardType,
      minAmount: reward.minAmount,
      maxAmount: reward.maxAmount,
    });
    setIsRewardDialogOpen(true);
  };

  const handleAddReward = () => {
    setEditingReward(null);
    rewardForm.reset({
      rewardType: "gold",
      minAmount: 100,
      maxAmount: 500,
    });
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

  const isLoading = settingsLoading || poolLoading;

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
                        {isCurrent && (
                          <Star className="h-5 w-5 text-primary" data-testid="current-reward-indicator" />
                        )}
                        <div>
                          <div className="font-semibold capitalize">
                            {reward.rewardType} {isCurrent && '(Current)'}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            Amount: {reward.minAmount} - {reward.maxAmount}
                            {' • '}
                            Position: {reward.position + 1}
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
                name="rewardType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reward Type</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-reward-type">
                          <SelectValue placeholder="Select reward type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="gold">Gold</SelectItem>
                        <SelectItem value="element">Element</SelectItem>
                        <SelectItem value="gear">Gear</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={rewardForm.control}
                  name="minAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Min Amount</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          data-testid="input-min-amount"
                          {...field}
                          onChange={(e) => {
                            const val = parseInt(e.target.value);
                            field.onChange(isNaN(val) ? field.value : val);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={rewardForm.control}
                  name="maxAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Max Amount</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          data-testid="input-max-amount"
                          {...field}
                          onChange={(e) => {
                            const val = parseInt(e.target.value);
                            field.onChange(isNaN(val) ? field.value : val);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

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
