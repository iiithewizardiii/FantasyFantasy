import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { GameQuest, gameQuestSchema, GameQuestFormValues, QuestObjective } from "@shared/schema";
import { adminQueryKeys, invalidateAdminCaches } from "@/lib/admin-helpers";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { CampaignPicker } from "@/components/admin/CampaignPicker";
import { NpcPicker } from "@/components/admin/NpcPicker";
import { LocationPicker } from "@/components/admin/LocationPicker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Edit, Trash2, GripVertical } from "lucide-react";
import { z } from "zod";

const questWithObjectivesSchema = gameQuestSchema.extend({
  objectives: z.array(z.object({
    description: z.string(),
    type: z.enum(['kill', 'collect', 'talk', 'explore']),
    targetId: z.number().optional(),
    targetCount: z.number().default(1),
  })).optional(),
});

type QuestWithObjectivesFormValues = z.infer<typeof questWithObjectivesSchema>;

export function AdminQuests() {
  const [selectedCampaign, setSelectedCampaign] = useState<number | undefined>();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingQuest, setEditingQuest] = useState<(GameQuest & { objectives?: QuestObjective[] }) | null>(null);
  const { toast } = useToast();

  const { data: quests, isLoading } = useQuery<GameQuest[]>({
    queryKey: adminQueryKeys.quests(selectedCampaign),
    queryFn: async () => {
      const url = selectedCampaign 
        ? `/api/ai-rpg/quests?campaignId=${selectedCampaign}` 
        : '/api/ai-rpg/quests';
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch quests');
      return res.json();
    },
  });

  const form = useForm<QuestWithObjectivesFormValues>({
    resolver: zodResolver(questWithObjectivesSchema),
    defaultValues: {
      name: "",
      description: "",
      type: "main",
      campaignId: selectedCampaign,
      requiredLevel: 1,
      xpReward: 100,
      goldReward: 0,
      isActive: true,
      objectives: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "objectives",
  });

  const createMutation = useMutation({
    mutationFn: async (data: QuestWithObjectivesFormValues) => {
      return apiRequest("POST", "/api/ai-rpg/quests", data);
    },
    onSuccess: async () => {
      await invalidateAdminCaches(queryClient, ['quests']);
      toast({ title: "Success", description: "Quest created successfully" });
      setIsFormOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: QuestWithObjectivesFormValues) => {
      const { objectives, ...questData } = data;
      
      // Update quest
      await apiRequest("PUT", `/api/ai-rpg/quests/${editingQuest!.id}`, questData);
      
      // Delete old objectives and create new ones
      if (editingQuest?.objectives) {
        await Promise.all(
          editingQuest.objectives.map(obj => 
            apiRequest("DELETE", `/api/ai-rpg/quests/${editingQuest!.id}/objectives/${obj.id}`)
          )
        );
      }
      
      if (objectives && objectives.length > 0) {
        await Promise.all(
          objectives.map((obj, index) => 
            apiRequest("POST", `/api/ai-rpg/quests/${editingQuest!.id}/objectives`, {
              ...obj,
              orderIndex: index,
            })
          )
        );
      }
    },
    onSuccess: async () => {
      await invalidateAdminCaches(queryClient, ['quests']);
      toast({ title: "Success", description: "Quest updated successfully" });
      setIsFormOpen(false);
      setEditingQuest(null);
      form.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/ai-rpg/quests/${id}`);
    },
    onSuccess: async () => {
      await invalidateAdminCaches(queryClient, ['quests']);
      toast({ title: "Success", description: "Quest deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const onSubmit = (data: QuestWithObjectivesFormValues) => {
    if (editingQuest) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = async (quest: GameQuest) => {
    // Fetch quest details with objectives
    const res = await fetch(`/api/ai-rpg/quests/${quest.id}`);
    const questWithObjectives = await res.json();
    
    setEditingQuest(questWithObjectives);
    form.reset({
      ...questWithObjectives,
      objectives: questWithObjectives.objectives || [],
    });
    setIsFormOpen(true);
  };

  const handleCreate = () => {
    setEditingQuest(null);
    form.reset({
      name: "",
      description: "",
      type: "main",
      campaignId: selectedCampaign,
      requiredLevel: 1,
      xpReward: 100,
      goldReward: 0,
      isActive: true,
      objectives: [],
    });
    setIsFormOpen(true);
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-medieval text-primary">Quests</h1>
          <p className="text-muted-foreground">Manage quests and objectives</p>
        </div>
        <Button onClick={handleCreate} data-testid="button-create-quest">
          <Plus className="h-4 w-4 mr-2" />
          Create Quest
        </Button>
      </div>

      <div className="mb-4">
        <CampaignPicker
          value={selectedCampaign}
          onValueChange={setSelectedCampaign}
          placeholder="Filter by campaign (optional)"
        />
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : (
        <div className="grid gap-4">
          {quests?.map((quest) => (
            <Card key={quest.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle>{quest.name}</CardTitle>
                    <CardDescription className="capitalize">
                      {quest.type} quest | Level {quest.requiredLevel} | {quest.xpReward} XP
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(quest)}
                      data-testid={`button-edit-quest-${quest.id}`}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteMutation.mutate(quest.id)}
                      data-testid={`button-delete-quest-${quest.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{quest.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingQuest ? "Edit Quest" : "Create Quest"}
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
                      <Input {...field} data-testid="input-quest-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger data-testid="select-quest-type">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="main">Main</SelectItem>
                          <SelectItem value="side">Side</SelectItem>
                          <SelectItem value="daily">Daily</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="requiredLevel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Required Level</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          {...field} 
                          onChange={e => field.onChange(parseInt(e.target.value))}
                          data-testid="input-quest-level"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={4} data-testid="input-quest-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="campaignId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Campaign</FormLabel>
                      <FormControl>
                        <CampaignPicker
                          value={field.value}
                          onValueChange={field.onChange}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="xpReward"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>XP Reward</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          {...field} 
                          onChange={e => field.onChange(parseInt(e.target.value))}
                          data-testid="input-quest-xp"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="goldReward"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Gold Reward</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          {...field} 
                          onChange={e => field.onChange(parseInt(e.target.value))}
                          data-testid="input-quest-gold"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <FormLabel>Objectives</FormLabel>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => append({ description: "", type: "kill", targetCount: 1 })}
                    data-testid="button-add-objective"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Objective
                  </Button>
                </div>

                {fields.map((field, index) => (
                  <div key={field.id} className="flex gap-2 items-start p-2 border rounded">
                    <div className="flex-1 space-y-2">
                      <Input
                        placeholder="Objective description"
                        {...form.register(`objectives.${index}.description`)}
                        data-testid={`input-objective-description-${index}`}
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <Select
                          value={form.watch(`objectives.${index}.type`)}
                          onValueChange={(value) => form.setValue(`objectives.${index}.type`, value as any)}
                        >
                          <SelectTrigger data-testid={`select-objective-type-${index}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="kill">Kill</SelectItem>
                            <SelectItem value="collect">Collect</SelectItem>
                            <SelectItem value="talk">Talk</SelectItem>
                            <SelectItem value="explore">Explore</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input
                          type="number"
                          placeholder="Count"
                          {...form.register(`objectives.${index}.targetCount`, { valueAsNumber: true })}
                          data-testid={`input-objective-count-${index}`}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => remove(index)}
                          data-testid={`button-remove-objective-${index}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save-quest"
                >
                  {editingQuest ? "Update" : "Create"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
