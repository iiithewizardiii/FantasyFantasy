import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Loader2, Settings, Save, ImageIcon } from "lucide-react";
import type { StrongholdConfig, Image } from "@shared/schema";

const configFormSchema = z.object({
  xpPerMinute: z.coerce.number().min(1, "Must be at least 1"),
  resourcePerPowerPerMinute: z.string().regex(/^\d+(\.\d{1,2})?$/, "Must be a valid number"),
  attackIntervalMinutes: z.coerce.number().min(1, "Must be at least 1"),
  elementPerLevel: z.coerce.number().min(1, "Must be at least 1"),
  elementPerLevelIntervalMinutes: z.coerce.number().min(1, "Must be at least 1"),
  attackerBasePower: z.coerce.number().min(1, "Must be at least 1"),
  attackerBaseHp: z.coerce.number().min(1, "Must be at least 1"),
  victoryXpAward: z.coerce.number().min(1, "Must be at least 1"),
  upgradeItemCostMultiplier: z.coerce.number().min(1, "Must be at least 1"),
  maxEventFeedMessages: z.coerce.number().min(1, "Must be at least 1").max(500, "Maximum 500 messages"),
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
  defaultImageId: z.number().nullable().optional(),
  attackImageId: z.number().nullable().optional(),
  strongholdDefaultImageUrl: z.string(),
  attackImageUrl: z.string(),
});

type ConfigFormValues = z.infer<typeof configFormSchema>;

export default function StrongholdConfigPage() {
  const { toast } = useToast();
  const [imagePickerOpen, setImagePickerOpen] = useState(false);
  const [pickingFor, setPickingFor] = useState<'default' | 'attack' | null>(null);

  const { data: config, isLoading } = useQuery<StrongholdConfig>({
    queryKey: ["/api/stronghold-config"],
  });

  const { data: images = [] } = useQuery<Image[]>({
    queryKey: ["/api/images"],
  });

  const form = useForm<ConfigFormValues>({
    resolver: zodResolver(configFormSchema),
    defaultValues: {
      xpPerMinute: 1,
      resourcePerPowerPerMinute: "1",
      attackIntervalMinutes: 60,
      elementPerLevel: 1,
      elementPerLevelIntervalMinutes: 10,
      attackerBasePower: 1,
      attackerBaseHp: 100,
      victoryXpAward: 50,
      upgradeItemCostMultiplier: 1,
      maxEventFeedMessages: 100,
      itemCosts: JSON.stringify({
        "granary": 10,
        "dungeon": 10,
        "greathall": 10,
        "tavern": 10,
        "pool": 10,
        "forge": 10,
        "stables": 10,
        "garrison": 10,
        "walls": 10,
        "towers": 10,
        "battlements": 10,
        "machines": 10,
        "spells": 10,
        "enchantments": 10,
        "artifacts": 10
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
      defaultImageId: null,
      attackImageId: null,
      strongholdDefaultImageUrl: "",
      attackImageUrl: "",
    },
  });

  // Update form when config loads
  useEffect(() => {
    if (config && !isLoading) {
      form.reset({
        xpPerMinute: config.xpPerMinute,
        resourcePerPowerPerMinute: config.resourcePerPowerPerMinute,
        attackIntervalMinutes: config.attackIntervalMinutes,
        elementPerLevel: config.elementPerLevel || 1,
        elementPerLevelIntervalMinutes: config.elementPerLevelIntervalMinutes,
        attackerBasePower: config.attackerBasePower,
        attackerBaseHp: config.attackerBaseHp,
        victoryXpAward: config.victoryXpAward,
        upgradeItemCostMultiplier: config.upgradeItemCostMultiplier,
        maxEventFeedMessages: config.maxEventFeedMessages || 100,
        itemCosts: JSON.stringify(config.itemCosts, null, 2),
        xpLevelThresholds: JSON.stringify(config.xpLevelThresholds, null, 2),
        eventFeedMessages: JSON.stringify(config.eventFeedMessages, null, 2),
        defaultImageId: config.defaultImageId || null,
        attackImageId: config.attackImageId || null,
        strongholdDefaultImageUrl: config.strongholdDefaultImageUrl || "",
        attackImageUrl: config.attackImageUrl || "",
      });
    }
  }, [config, isLoading, form]);

  const handleImagePick = (imageFor: 'default' | 'attack') => {
    setPickingFor(imageFor);
    setImagePickerOpen(true);
  };

  const handleImageSelect = (imageId: number) => {
    if (pickingFor === 'default') {
      form.setValue('defaultImageId', imageId);
    } else if (pickingFor === 'attack') {
      form.setValue('attackImageId', imageId);
    }
    setImagePickerOpen(false);
    setPickingFor(null);
  };

  const getSelectedImage = (imageId: number | null | undefined): Image | undefined => {
    if (!imageId) return undefined;
    return images.find(img => img.id === imageId);
  };

  const updateConfigMutation = useMutation({
    mutationFn: async (values: ConfigFormValues) => {
      return await apiRequest("POST", "/api/stronghold-config", {
        xpPerMinute: values.xpPerMinute,
        resourcePerPowerPerMinute: values.resourcePerPowerPerMinute,
        attackIntervalMinutes: values.attackIntervalMinutes,
        elementPerLevel: values.elementPerLevel,
        elementPerLevelIntervalMinutes: values.elementPerLevelIntervalMinutes,
        attackerBasePower: values.attackerBasePower,
        attackerBaseHp: values.attackerBaseHp,
        victoryXpAward: values.victoryXpAward,
        upgradeItemCostMultiplier: values.upgradeItemCostMultiplier,
        maxEventFeedMessages: values.maxEventFeedMessages,
        itemCosts: JSON.parse(values.itemCosts),
        xpLevelThresholds: JSON.parse(values.xpLevelThresholds),
        eventFeedMessages: JSON.parse(values.eventFeedMessages),
        defaultImageId: values.defaultImageId || null,
        attackImageId: values.attackImageId || null,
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
                  name="elementPerLevel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Element Per Level</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="1"
                          data-testid="input-element-per-level"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>Amount of Element earned per level at each interval</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="elementPerLevelIntervalMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Element Interval (Minutes)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="10"
                          data-testid="input-element-interval"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>How often Element is awarded (in minutes)</FormDescription>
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

                <FormField
                  control={form.control}
                  name="upgradeItemCostMultiplier"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Upgrade Item Cost Multiplier</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="1"
                          data-testid="input-upgrade-cost-multiplier"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>Element cost = item level × this multiplier (default 1)</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="maxEventFeedMessages"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Max Event Feed Messages</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="100"
                          data-testid="input-max-event-feed-messages"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>Maximum number of event feed messages to keep per user (1-500)</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Stronghold Default Image</label>
                  <div className="space-y-2">
                    {getSelectedImage(form.watch('defaultImageId')) ? (
                      <div className="border rounded p-2 bg-muted">
                        <img
                          src={getSelectedImage(form.watch('defaultImageId'))?.imageData}
                          alt="Default Stronghold"
                          className="max-h-40 w-full object-contain rounded"
                          data-testid="img-preview-default"
                        />
                        <p className="text-sm text-center mt-2 font-medium">
                          {getSelectedImage(form.watch('defaultImageId'))?.name}
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No image selected</p>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleImagePick('default')}
                      data-testid="button-pick-default-image"
                    >
                      <ImageIcon className="mr-2 h-4 w-4" />
                      Choose from Images Manager
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">Select an image from the Images Manager for the default stronghold view</p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Attack Phase Image</label>
                  <div className="space-y-2">
                    {getSelectedImage(form.watch('attackImageId')) ? (
                      <div className="border rounded p-2 bg-muted">
                        <img
                          src={getSelectedImage(form.watch('attackImageId'))?.imageData}
                          alt="Attack Phase"
                          className="max-h-40 w-full object-contain rounded"
                          data-testid="img-preview-attack"
                        />
                        <p className="text-sm text-center mt-2 font-medium">
                          {getSelectedImage(form.watch('attackImageId'))?.name}
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No image selected</p>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleImagePick('attack')}
                      data-testid="button-pick-attack-image"
                    >
                      <ImageIcon className="mr-2 h-4 w-4" />
                      Choose from Images Manager
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">Select an image from the Images Manager for the attack phase view</p>
                </div>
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

      {/* Image Picker Dialog */}
      <Dialog open={imagePickerOpen} onOpenChange={setImagePickerOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Choose Image</DialogTitle>
            <DialogDescription>
              Select an image from the Images Manager for the {pickingFor === 'default' ? 'default stronghold view' : 'attack phase view'}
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
                      form.watch(pickingFor === 'default' ? 'defaultImageId' : 'attackImageId') === image.id
                        ? 'ring-2 ring-primary'
                        : ''
                    }`}
                    onClick={() => handleImageSelect(image.id)}
                    data-testid={`card-select-image-${image.id}`}
                  >
                    <div className="aspect-square relative bg-muted">
                      <img
                        src={image.imageData}
                        alt={image.name}
                        className="w-full h-full object-contain"
                        data-testid={`img-select-image-${image.id}`}
                      />
                    </div>
                    <CardContent className="p-3">
                      <div>
                        <h3 className="font-medium truncate text-sm">{image.name}</h3>
                        {image.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {image.description}
                          </p>
                        )}
                        <Badge variant="secondary" className="mt-2 text-xs">
                          {image.category}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
