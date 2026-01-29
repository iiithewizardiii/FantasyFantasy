import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Hammer, Save } from "lucide-react";
import type { ForgePageSettings } from "@shared/schema";

const craftingSettingsSchema = z.object({
  craftingXpReward: z.coerce.number().int().min(0, "XP must be a non-negative integer"),
});

type CraftingSettingsFormValues = z.infer<typeof craftingSettingsSchema>;

export function AdminCrafting() {
  const { toast } = useToast();

  const { data: settings, isLoading } = useQuery<ForgePageSettings>({
    queryKey: ["/api/forge-settings"],
  });

  const form = useForm<CraftingSettingsFormValues>({
    resolver: zodResolver(craftingSettingsSchema),
    defaultValues: {
      craftingXpReward: 10,
    },
    values: settings ? {
      craftingXpReward: settings.craftingXpReward,
    } : undefined,
  });

  const updateSettingsMutation = useMutation({
    mutationFn: async (data: CraftingSettingsFormValues) => {
      const response = await apiRequest("POST", "/api/forge-settings", data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/forge-settings"] });
      toast({
        title: "Settings saved",
        description: "Crafting settings have been updated.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save settings.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CraftingSettingsFormValues) => {
    updateSettingsMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/4"></div>
          <div className="h-32 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Hammer className="h-8 w-8 text-primary" />
        <h1 className="text-3xl font-bold">Crafting Settings</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>XP Rewards</CardTitle>
          <CardDescription>
            Configure the amount of XP players earn from crafting activities
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="craftingXpReward"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>XP Per Successful Craft</FormLabel>
                    <div className="flex items-center gap-4">
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          className="max-w-[200px]"
                          data-testid="input-crafting-xp"
                          {...field}
                        />
                      </FormControl>
                    </div>
                    <FormDescription>
                      XP awarded when a player successfully crafts an item in the Forge
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                disabled={updateSettingsMutation.isPending}
                data-testid="button-save-crafting-settings"
              >
                <Save className="h-4 w-4 mr-2" />
                {updateSettingsMutation.isPending ? "Saving..." : "Save Settings"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
