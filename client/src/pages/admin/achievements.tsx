import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { GameAchievement, gameAchievementSchema, GameAchievementFormValues } from "@shared/schema";
import { adminQueryKeys, invalidateAdminCaches } from "@/lib/admin-helpers";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Edit, Trash2, Award } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { z } from "zod";

const achievementWithConditionSchema = gameAchievementSchema.extend({
  conditionType: z.string(),
  conditionValue: z.number(),
});

type AchievementWithConditionFormValues = z.infer<typeof achievementWithConditionSchema>;

export function AdminAchievements() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAchievement, setEditingAchievement] = useState<GameAchievement | null>(null);
  const { toast } = useToast();

  const { data: achievements, isLoading } = useQuery<GameAchievement[]>({
    queryKey: adminQueryKeys.achievements(),
  });

  const form = useForm<AchievementWithConditionFormValues>({
    resolver: zodResolver(achievementWithConditionSchema),
    defaultValues: {
      name: "",
      description: "",
      type: "combat",
      conditionType: "kill_count",
      conditionValue: 100,
      rewardXp: 0,
      rewardGold: 0,
      isSecret: false,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: AchievementWithConditionFormValues) => {
      const { conditionType, conditionValue, ...rest } = data;
      const achievement = {
        ...rest,
        condition: { type: conditionType, value: conditionValue },
      };
      return apiRequest("POST", "/api/ai-rpg/achievements", achievement);
    },
    onSuccess: async () => {
      await invalidateAdminCaches(queryClient, ['achievements']);
      toast({ title: "Success", description: "Achievement created successfully" });
      setIsFormOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: AchievementWithConditionFormValues) => {
      const { conditionType, conditionValue, ...rest } = data;
      const achievement = {
        ...rest,
        condition: { type: conditionType, value: conditionValue },
      };
      return apiRequest("PUT", `/api/ai-rpg/achievements/${editingAchievement!.id}`, achievement);
    },
    onSuccess: async () => {
      await invalidateAdminCaches(queryClient, ['achievements']);
      toast({ title: "Success", description: "Achievement updated successfully" });
      setIsFormOpen(false);
      setEditingAchievement(null);
      form.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/ai-rpg/achievements/${id}`);
    },
    onSuccess: async () => {
      await invalidateAdminCaches(queryClient, ['achievements']);
      toast({ title: "Success", description: "Achievement deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const onSubmit = (data: AchievementWithConditionFormValues) => {
    if (editingAchievement) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (achievement: GameAchievement) => {
    setEditingAchievement(achievement);
    const condition = achievement.condition as any;
    form.reset({
      ...achievement,
      type: achievement.type as "combat" | "exploration" | "quest" | "collection",
      thumbnail: achievement.thumbnail ?? undefined,
      isSecret: achievement.isSecret ?? false,
      rewardXp: achievement.rewardXp ?? 0,
      rewardGold: achievement.rewardGold ?? 0,
      conditionType: condition?.type || 'kill_count',
      conditionValue: condition?.value || 100,
    });
    setIsFormOpen(true);
  };

  const handleCreate = () => {
    setEditingAchievement(null);
    form.reset({
      name: "",
      description: "",
      type: "combat",
      conditionType: "kill_count",
      conditionValue: 100,
      rewardXp: 0,
      rewardGold: 0,
      isSecret: false,
    });
    setIsFormOpen(true);
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-medieval text-primary">Achievements</h1>
          <p className="text-muted-foreground">Manage achievements and rewards</p>
        </div>
        <Button onClick={handleCreate} data-testid="button-create-achievement">
          <Plus className="h-4 w-4 mr-2" />
          Create Achievement
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : (
        <div className="grid gap-4">
          {achievements?.map((achievement) => {
            const condition = achievement.condition as any;
            return (
              <Card key={achievement.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex items-start gap-3">
                      <Award className="h-6 w-6 text-primary mt-1" />
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          {achievement.name}
                          {achievement.isSecret && (
                            <span className="text-xs bg-primary/20 px-2 py-1 rounded">Secret</span>
                          )}
                        </CardTitle>
                        <CardDescription className="capitalize">
                          {achievement.type} | {condition?.type}: {condition?.value}
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(achievement)}
                        data-testid={`button-edit-achievement-${achievement.id}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteMutation.mutate(achievement.id)}
                        data-testid={`button-delete-achievement-${achievement.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-2">{achievement.description}</p>
                  <div className="flex gap-4 text-sm">
                    {(achievement.rewardXp ?? 0) > 0 && (
                      <span className="text-primary">+{achievement.rewardXp} XP</span>
                    )}
                    {(achievement.rewardGold ?? 0) > 0 && (
                      <span className="text-yellow-600">+{achievement.rewardGold} Gold</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingAchievement ? "Edit Achievement" : "Create Achievement"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-achievement-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-achievement-type">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="combat">Combat</SelectItem>
                        <SelectItem value="exploration">Exploration</SelectItem>
                        <SelectItem value="quest">Quest</SelectItem>
                        <SelectItem value="collection">Collection</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={3} data-testid="input-achievement-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="conditionType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Unlock Condition Type</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger data-testid="select-condition-type">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="kill_count">Kill Count</SelectItem>
                          <SelectItem value="quest_complete">Quest Complete</SelectItem>
                          <SelectItem value="location_visit">Location Visit</SelectItem>
                          <SelectItem value="gold_earned">Gold Earned</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="conditionValue"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Condition Value</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          {...field} 
                          onChange={e => field.onChange(parseInt(e.target.value))}
                          data-testid="input-condition-value"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="rewardXp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reward XP</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          {...field} 
                          onChange={e => field.onChange(parseInt(e.target.value))}
                          data-testid="input-reward-xp"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="rewardGold"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reward Gold</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          {...field} 
                          onChange={e => field.onChange(parseInt(e.target.value))}
                          data-testid="input-reward-gold"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="isSecret"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="checkbox-is-secret"
                      />
                    </FormControl>
                    <FormLabel className="!mt-0">Secret Achievement</FormLabel>
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save-achievement"
                >
                  {editingAchievement ? "Update" : "Create"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
