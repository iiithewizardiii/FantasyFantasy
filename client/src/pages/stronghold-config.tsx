import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Loader2, Settings, Save } from "lucide-react";
import type { StrongholdConfig } from "@shared/schema";

const configFormSchema = z.object({
  xpPerMinute: z.coerce.number().min(1, "Must be at least 1"),
  resourcePerPowerPerMinute: z.string().regex(/^\d+(\.\d{1,2})?$/, "Must be a valid number"),
  attackIntervalMinutes: z.coerce.number().min(1, "Must be at least 1"),
  elementPerLevelIntervalMinutes: z.coerce.number().min(1, "Must be at least 1"),
  attackerBasePower: z.coerce.number().min(1, "Must be at least 1"),
  attackerBaseHp: z.coerce.number().min(1, "Must be at least 1"),
  victoryXpAward: z.coerce.number().min(1, "Must be at least 1"),
  itemCosts: z.string().refine((val) => {
    try {
      const parsed = JSON.parse(val);
      return typeof parsed === 'object' && !Array.isArray(parsed);
    } catch {
      return false;
    }
  }, "Must be valid JSON object"),
  xpLevelThresholds: z.string().refine((val) => {
    try {
      const parsed = JSON.parse(val);
      return typeof parsed === 'object' && !Array.isArray(parsed);
    } catch {
      return false;
    }
  }, "Must be valid JSON object"),
  eventFeedMessages: z.string().refine((val) => {
    try {
      const parsed = JSON.parse(val);
      return typeof parsed === 'object' && !Array.isArray(parsed);
    } catch {
      return false;
    }
  }, "Must be valid JSON object"),
  strongholdDefaultImageUrl: z.string(),
  attackImageUrl: z.string(),
});

type ConfigFormValues = z.infer<typeof configFormSchema>;

export default function StrongholdConfigPage() {
  const { toast } = useToast();

  const { data: config, isLoading } = useQuery<StrongholdConfig>({
    queryKey: ["/api/stronghold-config"],
  });

  const form = useForm<ConfigFormValues>({
    resolver: zodResolver(configFormSchema),
    defaultValues: {
      xpPerMinute: 1,
      resourcePerPowerPerMinute: "1",
      attackIntervalMinutes: 60,
      elementPerLevelIntervalMinutes: 10,
      attackerBasePower: 1,
      attackerBaseHp: 100,
      victoryXpAward: 50,
      itemCosts: JSON.stringify({
        "spells": 10,
        "walls": 10,
        "barracks": 10,
        "granary": 10,
        "armory": 10,
        "mint": 10
      }, null, 2),
      xpLevelThresholds: JSON.stringify({
        "2": 50,
        "3": 150,
        "4": 300,
        "5": 500,
        "6": 750,
        "7": 1050,
        "8": 1400,
        "9": 1800,
        "10": 2250
      }, null, 2),
      eventFeedMessages: JSON.stringify({
        "purchase_success": "You have built new {itemName}!",
        "level_up": "Your Stronghold has reached Level {level}!",
        "attack_victory": "You successfully defended against an attack! (+{xp} XP)",
        "attack_defeat": "Your Stronghold was breached! (+{xp} XP for {rounds} rounds survived)",
        "upgrade_success": "{itemName} upgraded to Level {level}!",
        "power_distributed": "Power distributed: Magic {magic}, Military {military}, Monetary {monetary}"
      }, null, 2),
      strongholdDefaultImageUrl: "",
      attackImageUrl: "",
    },
  });

  // Update form when config loads
  if (config && !isLoading) {
    const formValues = form.getValues();
    if (formValues.xpPerMinute !== config.xpPerMinute) {
      form.reset({
        xpPerMinute: config.xpPerMinute,
        resourcePerPowerPerMinute: config.resourcePerPowerPerMinute,
        attackIntervalMinutes: config.attackIntervalMinutes,
        elementPerLevelIntervalMinutes: config.elementPerLevelIntervalMinutes,
        attackerBasePower: config.attackerBasePower,
        attackerBaseHp: config.attackerBaseHp,
        victoryXpAward: config.victoryXpAward,
        itemCosts: JSON.stringify(config.itemCosts, null, 2),
        xpLevelThresholds: JSON.stringify(config.xpLevelThresholds, null, 2),
        eventFeedMessages: JSON.stringify(config.eventFeedMessages, null, 2),
        strongholdDefaultImageUrl: config.strongholdDefaultImageUrl || "",
        attackImageUrl: config.attackImageUrl || "",
      });
    }
  }

  const updateConfigMutation = useMutation({
    mutationFn: async (values: ConfigFormValues) => {
      return await apiRequest("POST", "/api/stronghold-config", {
        xpPerMinute: values.xpPerMinute,
        resourcePerPowerPerMinute: values.resourcePerPowerPerMinute,
        attackIntervalMinutes: values.attackIntervalMinutes,
        elementPerLevelIntervalMinutes: values.elementPerLevelIntervalMinutes,
        attackerBasePower: values.attackerBasePower,
        attackerBaseHp: values.attackerBaseHp,
        victoryXpAward: values.victoryXpAward,
        itemCosts: JSON.parse(values.itemCosts),
        xpLevelThresholds: JSON.parse(values.xpLevelThresholds),
        eventFeedMessages: JSON.parse(values.eventFeedMessages),
        strongholdDefaultImageUrl: values.strongholdDefaultImageUrl,
        attackImageUrl: values.attackImageUrl,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stronghold-config"] });
      toast({
        title: "Configuration saved",
        description: "Stronghold configuration has been updated successfully.",
      });
    },
    onError: (error) => {
      console.error("Failed to save config:", error);
      toast({
        title: "Error",
        description: "Failed to save configuration. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (values: ConfigFormValues) => {
    updateConfigMutation.mutate(values);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-medieval text-primary mb-2">Stronghold Configuration</h1>
        <p className="text-muted-foreground">Configure global game settings for the Stronghold feature</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-primary" />
            Game Configuration
          </CardTitle>
          <CardDescription>
            Modify the core game mechanics and progression settings
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="xpPerMinute"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>XP Per Minute</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="1"
                          data-testid="input-xp-per-minute"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>Base XP gained per minute</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="resourcePerPowerPerMinute"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Resource Per Power Per Minute</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="1.00"
                          data-testid="input-resource-per-power"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>Resources generated per power point per minute</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="attackIntervalMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Attack Interval (Minutes)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="60"
                          data-testid="input-attack-interval"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>Minutes between attack phases</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="elementPerLevelIntervalMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Element Per Level Interval (Minutes)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="10"
                          data-testid="input-element-interval"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>Minutes per element currency per level</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="attackerBasePower"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Attacker Base Power</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="1"
                          data-testid="input-attacker-power"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>Base power for attacking enemies</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="attackerBaseHp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Attacker Base HP</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="100"
                          data-testid="input-attacker-hp"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>Base HP for attacking enemies</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="victoryXpAward"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Victory XP Award</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="50"
                          data-testid="input-victory-xp"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>XP awarded for defeating an attack</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="strongholdDefaultImageUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Stronghold Default Image URL</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="https://example.com/stronghold.jpg"
                          data-testid="input-stronghold-image-url"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>URL for the default stronghold image</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="attackImageUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Attack Image URL</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="https://example.com/attack.jpg"
                          data-testid="input-attack-image-url"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>URL for the attack phase image</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="itemCosts"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Item Costs (JSON)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder='{"spells": 10, "walls": 10, ...}'
                          className="font-mono text-sm min-h-[120px]"
                          data-testid="input-item-costs"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        JSON object with item names as keys and costs as values
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="xpLevelThresholds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>XP Level Thresholds (JSON)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder='{"2": 50, "3": 150, ...}'
                          className="font-mono text-sm min-h-[120px]"
                          data-testid="input-xp-thresholds"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        JSON object with level numbers as keys and XP thresholds as values
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="eventFeedMessages"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Event Feed Messages (JSON)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder='{"purchase_success": "...", "level_up": "...", ...}'
                          className="font-mono text-sm min-h-[150px]"
                          data-testid="input-event-messages"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        JSON object with message keys and template strings (use placeholders like {'{itemName}'}, {'{level}'}, {'{xp}'})
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={updateConfigMutation.isPending}
                  data-testid="button-save-config"
                >
                  {updateConfigMutation.isPending ? (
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
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
