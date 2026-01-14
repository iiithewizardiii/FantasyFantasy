import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Plus, Edit, Trash2, Award, FolderOpen, Trophy, Gift, Package, BarChart3, Layers } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { AchievementCategory, Achievement, AchievementLevel, LootTable, Reward, Image } from "@shared/schema";
import { STAT_TYPES } from "@shared/schema";

const categoryFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  iconName: z.string().optional(),
  sortOrder: z.number().default(0),
});

type CategoryFormValues = z.infer<typeof categoryFormSchema>;

const achievementFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  categoryId: z.number().nullable(),
  thumbnailId: z.number().nullable(),
  isActive: z.boolean().default(true),
});

type AchievementFormValues = z.infer<typeof achievementFormSchema>;

const levelFormSchema = z.object({
  levelNumber: z.number().min(1).max(10),
  statType: z.string().nullable(),
  targetValue: z.number().nullable(),
  lootTableId: z.number().nullable(),
  rewardId: z.number().nullable(),
  isActive: z.boolean().default(true),
});

type LevelFormValues = z.infer<typeof levelFormSchema>;

interface AchievementLevelsManagerProps {
  achievementId: number;
  levels: AchievementLevel[];
  lootTables: LootTable[];
  rewards: Reward[];
}

function AchievementLevelsManager({ achievementId, levels, lootTables, rewards }: AchievementLevelsManagerProps) {
  const { toast } = useToast();
  const [editingLevel, setEditingLevel] = useState<AchievementLevel | null>(null);
  const [isAddingLevel, setIsAddingLevel] = useState(false);
  const [newLevelNumber, setNewLevelNumber] = useState<number>(1);
  const [newStatType, setNewStatType] = useState<string | null>(null);
  const [newTargetValue, setNewTargetValue] = useState<number | null>(null);
  const [newLootTableId, setNewLootTableId] = useState<number | null>(null);
  const [newRewardId, setNewRewardId] = useState<number | null>(null);

  const usedLevelNumbers = levels.map(l => l.levelNumber);
  const availableLevelNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(n => !usedLevelNumbers.includes(n));

  const createLevelMutation = useMutation({
    mutationFn: async (data: { levelNumber: number; statType: string | null; targetValue: number | null; lootTableId: number | null; rewardId: number | null }) => {
      return apiRequest("POST", `/api/achievements/${achievementId}/levels`, data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/achievement-levels'] });
      toast({ title: "Success", description: "Level created successfully" });
      setIsAddingLevel(false);
      resetNewLevelForm();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateLevelMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<LevelFormValues> }) => {
      return apiRequest("PATCH", `/api/achievement-levels/${id}`, data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/achievement-levels'] });
      toast({ title: "Success", description: "Level updated successfully" });
      setEditingLevel(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteLevelMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/achievement-levels/${id}`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/achievement-levels'] });
      toast({ title: "Success", description: "Level deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const resetNewLevelForm = () => {
    setNewLevelNumber(availableLevelNumbers[0] || 1);
    setNewStatType(null);
    setNewTargetValue(null);
    setNewLootTableId(null);
    setNewRewardId(null);
  };

  const handleCreateLevel = () => {
    createLevelMutation.mutate({
      levelNumber: newLevelNumber,
      statType: newStatType,
      targetValue: newTargetValue,
      lootTableId: newLootTableId,
      rewardId: newRewardId,
    });
  };

  const sortedLevels = [...levels].sort((a, b) => a.levelNumber - b.levelNumber);

  return (
    <div className="space-y-3">
      {sortedLevels.length > 0 ? (
        <div className="space-y-2">
          {sortedLevels.map(level => (
            <div key={level.id} className="flex items-center justify-between p-2 bg-muted/50 rounded text-sm">
              <div className="flex items-center gap-2">
                <Badge variant="secondary">Lv. {level.levelNumber}</Badge>
                {level.statType && level.targetValue && (
                  <span className="text-muted-foreground">
                    {level.statType.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')} ≥ {level.targetValue}
                  </span>
                )}
                {!level.statType && <span className="text-muted-foreground italic">Manual award</span>}
              </div>
              <div className="flex gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setEditingLevel(level)}
                >
                  <Edit className="h-3 w-3" />
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button type="button" variant="ghost" size="icon" className="h-7 w-7">
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Level {level.levelNumber}</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure? Players who earned this level will lose their progress record.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => deleteLevelMutation.mutate(level.id)}>
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-2">No levels configured yet</p>
      )}

      {availableLevelNumbers.length > 0 && !isAddingLevel && (
        <Button type="button" variant="outline" size="sm" className="w-full" onClick={() => setIsAddingLevel(true)}>
          <Plus className="h-3 w-3 mr-1" /> Add Level
        </Button>
      )}

      {isAddingLevel && (
        <div className="space-y-3 p-3 border rounded-lg bg-background">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium">Level Number</label>
              <Select value={newLevelNumber.toString()} onValueChange={v => setNewLevelNumber(parseInt(v))}>
                <SelectTrigger className="h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {availableLevelNumbers.map(n => (
                    <SelectItem key={n} value={n.toString()}>Level {n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium">Stat Type</label>
              <Select value={newStatType || "none"} onValueChange={v => setNewStatType(v === "none" ? null : v)}>
                <SelectTrigger className="h-8">
                  <SelectValue placeholder="Manual" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Manual Award</SelectItem>
                  {STAT_TYPES.map(stat => (
                    <SelectItem key={stat} value={stat}>
                      {stat.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {newStatType && (
            <div>
              <label className="text-xs font-medium">Target Value</label>
              <Input
                type="number"
                className="h-8"
                value={newTargetValue ?? ""}
                onChange={e => setNewTargetValue(e.target.value ? parseInt(e.target.value) : null)}
                placeholder="e.g., 10"
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-medium">Loot Table</label>
              <Select value={newLootTableId?.toString() || "none"} onValueChange={v => setNewLootTableId(v === "none" ? null : parseInt(v))}>
                <SelectTrigger className="h-8">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {lootTables.map(t => (
                    <SelectItem key={t.id} value={t.id.toString()}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium">Reward</label>
              <Select value={newRewardId?.toString() || "none"} onValueChange={v => setNewRewardId(v === "none" ? null : parseInt(v))}>
                <SelectTrigger className="h-8">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {rewards.map(r => (
                    <SelectItem key={r.id} value={r.id.toString()}>{r.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={handleCreateLevel} disabled={createLevelMutation.isPending}>
              {createLevelMutation.isPending ? "Creating..." : "Create"}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => { setIsAddingLevel(false); resetNewLevelForm(); }}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {editingLevel && (
        <Dialog open={!!editingLevel} onOpenChange={(open) => !open && setEditingLevel(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Level {editingLevel.levelNumber}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium">Stat Type</label>
                <Select
                  value={editingLevel.statType || "none"}
                  onValueChange={v => setEditingLevel({ ...editingLevel, statType: v === "none" ? null : v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Manual Award</SelectItem>
                    {STAT_TYPES.map(stat => (
                      <SelectItem key={stat} value={stat}>
                        {stat.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {editingLevel.statType && (
                <div>
                  <label className="text-xs font-medium">Target Value</label>
                  <Input
                    type="number"
                    value={editingLevel.targetValue ?? ""}
                    onChange={e => setEditingLevel({ ...editingLevel, targetValue: e.target.value ? parseInt(e.target.value) : null })}
                  />
                </div>
              )}
              <div>
                <label className="text-xs font-medium">Loot Table</label>
                <Select
                  value={editingLevel.lootTableId?.toString() || "none"}
                  onValueChange={v => setEditingLevel({ ...editingLevel, lootTableId: v === "none" ? null : parseInt(v) })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {lootTables.map(t => (
                      <SelectItem key={t.id} value={t.id.toString()}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium">Reward</label>
                <Select
                  value={editingLevel.rewardId?.toString() || "none"}
                  onValueChange={v => setEditingLevel({ ...editingLevel, rewardId: v === "none" ? null : parseInt(v) })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {rewards.map(r => (
                      <SelectItem key={r.id} value={r.id.toString()}>{r.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                onClick={() => {
                  updateLevelMutation.mutate({
                    id: editingLevel.id,
                    data: {
                      statType: editingLevel.statType,
                      targetValue: editingLevel.targetValue,
                      lootTableId: editingLevel.lootTableId,
                      rewardId: editingLevel.rewardId,
                    },
                  });
                }}
                disabled={updateLevelMutation.isPending}
              >
                {updateLevelMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

export function AdminPlatformAchievements() {
  const [activeTab, setActiveTab] = useState("achievements");
  const [isCategoryFormOpen, setIsCategoryFormOpen] = useState(false);
  const [isAchievementFormOpen, setIsAchievementFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<AchievementCategory | null>(null);
  const [editingAchievement, setEditingAchievement] = useState<Achievement | null>(null);
  const { toast } = useToast();

  const { data: categories = [], isLoading: categoriesLoading } = useQuery<AchievementCategory[]>({
    queryKey: ['/api/achievement-categories'],
  });

  const { data: achievements = [], isLoading: achievementsLoading } = useQuery<Achievement[]>({
    queryKey: ['/api/achievements'],
  });

  const { data: lootTables = [] } = useQuery<LootTable[]>({
    queryKey: ['/api/loot-tables'],
  });

  const { data: rewards = [] } = useQuery<Reward[]>({
    queryKey: ['/api/rewards'],
  });

  const { data: images = [] } = useQuery<Image[]>({
    queryKey: ['/api/images'],
  });

  const { data: allAchievementLevels = [] } = useQuery<AchievementLevel[]>({
    queryKey: ['/api/achievement-levels'],
  });

  interface AchievementAnalytic {
    achievementId: number;
    achievementName: string;
    levelNumber: number;
    awardedCount: number;
    lastAwardedAt: string | null;
    lastPlayerUsername: string | null;
  }

  const { data: analytics = [], isLoading: analyticsLoading } = useQuery<AchievementAnalytic[]>({
    queryKey: ['/api/achievements/analytics'],
    enabled: activeTab === 'analytics',
  });

  const categoryForm = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: "",
      description: "",
      iconName: "",
      sortOrder: 0,
    },
  });

  const achievementForm = useForm<AchievementFormValues>({
    resolver: zodResolver(achievementFormSchema),
    defaultValues: {
      name: "",
      description: "",
      categoryId: null,
      thumbnailId: null,
      isActive: true,
    },
  });

  const createCategoryMutation = useMutation({
    mutationFn: async (data: CategoryFormValues) => {
      return apiRequest("POST", "/api/achievement-categories", data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/achievement-categories'] });
      toast({ title: "Success", description: "Category created successfully" });
      setIsCategoryFormOpen(false);
      categoryForm.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: async (data: CategoryFormValues) => {
      return apiRequest("PATCH", `/api/achievement-categories/${editingCategory!.id}`, data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/achievement-categories'] });
      toast({ title: "Success", description: "Category updated successfully" });
      setIsCategoryFormOpen(false);
      setEditingCategory(null);
      categoryForm.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/achievement-categories/${id}`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/achievement-categories'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/achievements'] });
      toast({ title: "Success", description: "Category deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const createAchievementMutation = useMutation({
    mutationFn: async (data: AchievementFormValues) => {
      return apiRequest("POST", "/api/achievements", data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/achievements'] });
      toast({ title: "Success", description: "Achievement created successfully" });
      setIsAchievementFormOpen(false);
      achievementForm.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateAchievementMutation = useMutation({
    mutationFn: async (data: AchievementFormValues) => {
      return apiRequest("PATCH", `/api/achievements/${editingAchievement!.id}`, data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/achievements'] });
      toast({ title: "Success", description: "Achievement updated successfully" });
      setIsAchievementFormOpen(false);
      setEditingAchievement(null);
      achievementForm.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteAchievementMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/achievements/${id}`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/achievements'] });
      toast({ title: "Success", description: "Achievement deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleEditCategory = (category: AchievementCategory) => {
    setEditingCategory(category);
    categoryForm.reset({
      name: category.name,
      description: category.description || "",
      iconName: category.iconName || "",
      sortOrder: category.sortOrder || 0,
    });
    setIsCategoryFormOpen(true);
  };

  const handleEditAchievement = (achievement: Achievement) => {
    setEditingAchievement(achievement);
    achievementForm.reset({
      name: achievement.name,
      description: achievement.description || "",
      categoryId: achievement.categoryId,
      thumbnailId: achievement.thumbnailId,
      isActive: achievement.isActive ?? true,
    });
    setIsAchievementFormOpen(true);
  };

  const getLevelsCount = (achievementId: number): number => {
    return allAchievementLevels.filter(level => level.achievementId === achievementId).length;
  };

  const onCategorySubmit = (data: CategoryFormValues) => {
    if (editingCategory) {
      updateCategoryMutation.mutate(data);
    } else {
      createCategoryMutation.mutate(data);
    }
  };

  const onAchievementSubmit = (data: AchievementFormValues) => {
    if (editingAchievement) {
      updateAchievementMutation.mutate(data);
    } else {
      createAchievementMutation.mutate(data);
    }
  };

  const getCategoryName = (categoryId: number | null) => {
    if (!categoryId) return "Uncategorized";
    const category = categories.find(c => c.id === categoryId);
    return category?.name || "Unknown";
  };

  const getLootTableName = (id: number | null) => {
    if (!id) return null;
    const table = lootTables.find(t => t.id === id);
    return table?.name;
  };

  const getRewardName = (id: number | null) => {
    if (!id) return null;
    const reward = rewards.find(r => r.id === id);
    return reward?.name;
  };

  return (
    <div className="space-y-6" data-testid="page-platform-achievements">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Trophy className="h-8 w-8" />
            Achievements
          </h1>
          <p className="text-muted-foreground">
            Manage platform-wide achievements and categories
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="achievements" data-testid="tab-achievements">
            <Award className="h-4 w-4 mr-2" />
            Achievements ({achievements.length})
          </TabsTrigger>
          <TabsTrigger value="categories" data-testid="tab-categories">
            <FolderOpen className="h-4 w-4 mr-2" />
            Categories ({categories.length})
          </TabsTrigger>
          <TabsTrigger value="analytics" data-testid="tab-analytics">
            <BarChart3 className="h-4 w-4 mr-2" />
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="achievements" className="space-y-4">
          <div className="flex justify-end">
            <Button
              onClick={() => {
                setEditingAchievement(null);
                achievementForm.reset();
                setIsAchievementFormOpen(true);
              }}
              data-testid="button-add-achievement"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Achievement
            </Button>
          </div>

          {achievementsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-48" />
              ))}
            </div>
          ) : achievements.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Award className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-center">
                  No achievements yet. Create your first achievement!
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {achievements.map(achievement => (
                <Card key={achievement.id} data-testid={`achievement-card-${achievement.id}`}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="flex items-center gap-2">
                          {achievement.name}
                          {!achievement.isActive && (
                            <Badge variant="secondary">Inactive</Badge>
                          )}
                        </CardTitle>
                        <CardDescription className="mt-1 flex gap-2">
                          <Badge variant="outline">
                            <FolderOpen className="h-3 w-3 mr-1" />
                            {getCategoryName(achievement.categoryId)}
                          </Badge>
                          <Badge variant="outline" className="bg-purple-500/10 border-purple-500/50">
                            <Layers className="h-3 w-3 mr-1" />
                            Levels {getLevelsCount(achievement.id)}/10
                          </Badge>
                        </CardDescription>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEditAchievement(achievement)}
                          data-testid={`button-edit-achievement-${achievement.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              data-testid={`button-delete-achievement-${achievement.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Achievement</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete "{achievement.name}"? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => deleteAchievementMutation.mutate(achievement.id)}
                                data-testid={`button-confirm-delete-achievement-${achievement.id}`}
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {achievement.description && (
                      <p className="text-sm text-muted-foreground mb-3">
                        {achievement.description}
                      </p>
                    )}
                    {(() => {
                      const levels = allAchievementLevels.filter(l => l.achievementId === achievement.id);
                      const activeLevels = levels.filter(l => l.isActive);
                      return levels.length > 0 ? (
                        <div className="text-xs text-muted-foreground">
                          {activeLevels.length} active level{activeLevels.length !== 1 ? 's' : ''} configured
                        </div>
                      ) : (
                        <div className="text-xs text-amber-500">
                          No levels configured yet
                        </div>
                      );
                    })()}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="categories" className="space-y-4">
          <div className="flex justify-end">
            <Button
              onClick={() => {
                setEditingCategory(null);
                categoryForm.reset();
                setIsCategoryFormOpen(true);
              }}
              data-testid="button-add-category"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Category
            </Button>
          </div>

          {categoriesLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map(i => (
                <Skeleton key={i} className="h-32" />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <FolderOpen className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-center">
                  No categories yet. Create your first category!
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map(category => {
                const categoryAchievements = achievements.filter(a => a.categoryId === category.id);
                return (
                  <Card key={category.id} data-testid={`category-card-${category.id}`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="flex items-center gap-2">
                            <FolderOpen className="h-4 w-4" />
                            {category.name}
                          </CardTitle>
                          <CardDescription className="mt-1">
                            {categoryAchievements.length} achievement{categoryAchievements.length !== 1 ? 's' : ''}
                          </CardDescription>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEditCategory(category)}
                            data-testid={`button-edit-category-${category.id}`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                data-testid={`button-delete-category-${category.id}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Category</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete "{category.name}"? Achievements in this category will become uncategorized.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteCategoryMutation.mutate(category.id)}
                                  data-testid={`button-confirm-delete-category-${category.id}`}
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {category.description && (
                        <p className="text-sm text-muted-foreground">
                          {category.description}
                        </p>
                      )}
                      {category.iconName && (
                        <Badge variant="outline" className="mt-2">
                          Icon: {category.iconName}
                        </Badge>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Achievement Analytics
              </CardTitle>
              <CardDescription>
                Track how often achievements are awarded and who earned them most recently
              </CardDescription>
            </CardHeader>
            <CardContent>
              {analyticsLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3, 4, 5].map(i => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : analytics.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <BarChart3 className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground text-center">
                    No achievement data yet. Create some achievements first!
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Achievement</TableHead>
                      <TableHead className="text-center">Level</TableHead>
                      <TableHead className="text-center">Achieved</TableHead>
                      <TableHead>Last</TableHead>
                      <TableHead>Last Player</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {analytics
                      .sort((a, b) => {
                        if (a.achievementName !== b.achievementName) {
                          return a.achievementName.localeCompare(b.achievementName);
                        }
                        return a.levelNumber - b.levelNumber;
                      })
                      .map((analytic, idx) => (
                      <TableRow key={`${analytic.achievementId}-${analytic.levelNumber}-${idx}`}>
                        <TableCell className="font-medium">
                          {analytic.achievementName}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className="bg-purple-500/10 border-purple-500/50">
                            {analytic.levelNumber}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant={analytic.awardedCount > 0 ? "default" : "secondary"}>
                            {analytic.awardedCount}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {analytic.lastAwardedAt 
                            ? new Date(analytic.lastAwardedAt).toLocaleString()
                            : "-"
                          }
                        </TableCell>
                        <TableCell>
                          {analytic.lastPlayerUsername || "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={isCategoryFormOpen} onOpenChange={setIsCategoryFormOpen}>
        <DialogContent data-testid="dialog-category-form">
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? "Edit Category" : "New Category"}
            </DialogTitle>
            <DialogDescription>
              {editingCategory
                ? "Update the category details below."
                : "Create a new achievement category."}
            </DialogDescription>
          </DialogHeader>
          <Form {...categoryForm}>
            <form onSubmit={categoryForm.handleSubmit(onCategorySubmit)} className="space-y-4">
              <FormField
                control={categoryForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Category name" data-testid="input-category-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={categoryForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="Optional description" data-testid="input-category-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={categoryForm.control}
                name="iconName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Icon Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Lucide icon name (e.g., 'sword')" data-testid="input-category-icon" />
                    </FormControl>
                    <FormDescription>
                      Optional Lucide React icon name
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={categoryForm.control}
                name="sortOrder"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sort Order</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        {...field}
                        onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                        data-testid="input-category-sort"
                      />
                    </FormControl>
                    <FormDescription>
                      Lower numbers appear first
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="submit"
                  disabled={createCategoryMutation.isPending || updateCategoryMutation.isPending}
                  data-testid="button-save-category"
                >
                  {editingCategory ? "Update" : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isAchievementFormOpen} onOpenChange={setIsAchievementFormOpen}>
        <DialogContent className="max-w-lg" data-testid="dialog-achievement-form">
          <DialogHeader>
            <DialogTitle>
              {editingAchievement ? "Edit Achievement" : "New Achievement"}
            </DialogTitle>
            <DialogDescription>
              {editingAchievement
                ? "Update the achievement details below."
                : "Create a new achievement."}
            </DialogDescription>
          </DialogHeader>
          <Form {...achievementForm}>
            <form onSubmit={achievementForm.handleSubmit(onAchievementSubmit)} className="space-y-4">
              <FormField
                control={achievementForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Achievement name" data-testid="input-achievement-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={achievementForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="Achievement description" data-testid="input-achievement-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={achievementForm.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select
                      value={field.value?.toString() || "none"}
                      onValueChange={val => field.onChange(val === "none" ? null : parseInt(val))}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-achievement-category">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">Uncategorized</SelectItem>
                        {categories.map(category => (
                          <SelectItem key={category.id} value={category.id.toString()}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {editingAchievement && (
                <div className="space-y-3 rounded-lg border p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-sm">Achievement Levels</h4>
                      <p className="text-xs text-muted-foreground">
                        Manage progression levels (1-10) with individual criteria and rewards
                      </p>
                    </div>
                    <Badge variant="outline" className="bg-purple-500/10 border-purple-500/50">
                      <Layers className="h-3 w-3 mr-1" />
                      {getLevelsCount(editingAchievement.id)}/10
                    </Badge>
                  </div>
                  <AchievementLevelsManager 
                    achievementId={editingAchievement.id}
                    levels={allAchievementLevels.filter(l => l.achievementId === editingAchievement.id)}
                    lootTables={lootTables}
                    rewards={rewards}
                  />
                </div>
              )}
              <FormField
                control={achievementForm.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel>Active</FormLabel>
                      <FormDescription>
                        Whether this achievement can be earned
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-achievement-active"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="submit"
                  disabled={createAchievementMutation.isPending || updateAchievementMutation.isPending}
                  data-testid="button-save-achievement"
                >
                  {editingAchievement ? "Update" : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
