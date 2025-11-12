import { useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Gift, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { DailyRewardsConfig } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";

const rewardsConfigSchema = z.object({
  rewardType: z.enum(['gold', 'element', 'gear']),
  minAmount: z.number().min(1, "Min amount must be at least 1"),
  maxAmount: z.number().min(1, "Max amount must be at least 1"),
  cooldownHours: z.number().min(1, "Cooldown must be at least 1 hour").max(168, "Cooldown cannot exceed 7 days"),
  isActive: z.boolean(),
}).refine(data => data.maxAmount >= data.minAmount, {
  message: "Max amount must be greater than or equal to min amount",
  path: ["maxAmount"],
});

type RewardsConfigFormValues = z.infer<typeof rewardsConfigSchema>;

export function AdminRewards() {
  const { toast } = useToast();

  const form = useForm<RewardsConfigFormValues>({
    resolver: zodResolver(rewardsConfigSchema),
    defaultValues: {
      rewardType: "gold",
      minAmount: 50,
      maxAmount: 100,
      cooldownHours: 24,
      isActive: true,
    },
  });

  // Fetch current config
  const { data: config, isLoading } = useQuery<DailyRewardsConfig>({
    queryKey: ["/api/daily-rewards/config"],
  });

  // Update form when config is loaded
  useEffect(() => {
    if (config) {
      form.reset({
        rewardType: config.rewardType as 'gold' | 'element' | 'gear',
        minAmount: config.minAmount,
        maxAmount: config.maxAmount,
        cooldownHours: config.cooldownHours,
        isActive: config.isActive,
      });
    }
  }, [config, form]);

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data: RewardsConfigFormValues) =>
      apiRequest("PATCH", "/api/daily-rewards/config", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/daily-rewards/config"] });
      toast({ 
        title: "Success", 
        description: "Daily reward configuration updated successfully" 
      });
    },
    onError: () => {
      toast({ 
        title: "Error", 
        description: "Failed to update configuration", 
        variant: "destructive" 
      });
    },
  });

  const onSubmit = (data: RewardsConfigFormValues) => {
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" data-testid="loading-spinner" />
        </div>
      </div>
    );
  }

  const configError = !config && !isLoading;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Gift className="h-8 w-8" />
          Daily Rewards Configuration
        </h1>
        <p className="text-muted-foreground mt-2">
          Configure the daily reward that players can claim on the Dashboard
        </p>
      </div>

      {configError && (
        <Card className="mb-6 border-destructive">
          <CardContent className="pt-6">
            <p className="text-destructive">Failed to load reward configuration. Please refresh the page.</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Reward Settings</CardTitle>
          <CardDescription>
            Set up the daily reward type, amount range, and cooldown period
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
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
                    <FormDescription>
                      The type of reward players will receive
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="minAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Minimum Amount</FormLabel>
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
                      <FormDescription>
                        Minimum reward amount
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="maxAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Maximum Amount</FormLabel>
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
                      <FormDescription>
                        Maximum reward amount
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="cooldownHours"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cooldown (Hours)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        max={168}
                        data-testid="input-cooldown-hours"
                        {...field}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          field.onChange(isNaN(val) ? field.value : val);
                        }}
                      />
                    </FormControl>
                    <FormDescription>
                      Time between claims (1-168 hours)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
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
                disabled={updateMutation.isPending}
                className="w-full"
                data-testid="button-save-config"
              >
                {updateMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save Configuration
                  </>
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}

export default AdminRewards;
