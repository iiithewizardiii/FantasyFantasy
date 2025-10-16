import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { GameEncounter, gameEncounterSchema, GameEncounterFormValues, GameEncounterEnemy } from "@shared/schema";
import { adminQueryKeys, invalidateAdminCaches } from "@/lib/admin-helpers";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { LocationPicker } from "@/components/admin/LocationPicker";
import { NpcPicker } from "@/components/admin/NpcPicker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Edit, Trash2, Users } from "lucide-react";
import { z } from "zod";

const enemyFormSchema = z.object({
  npcId: z.number(),
  position: z.number().int().min(0).max(5),
  quantity: z.number().default(1),
});

type EnemyFormValues = z.infer<typeof enemyFormSchema>;

export function AdminEncounters() {
  const [selectedLocation, setSelectedLocation] = useState<number | undefined>();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEncounter, setEditingEncounter] = useState<GameEncounter | null>(null);
  const [selectedEncounter, setSelectedEncounter] = useState<number | null>(null);
  const [isEnemyModalOpen, setIsEnemyModalOpen] = useState(false);
  const { toast } = useToast();

  const { data: encounters, isLoading } = useQuery<GameEncounter[]>({
    queryKey: adminQueryKeys.encounters(selectedLocation),
    queryFn: async () => {
      const url = selectedLocation 
        ? `/api/ai-rpg/encounters?locationId=${selectedLocation}` 
        : '/api/ai-rpg/encounters';
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch encounters');
      return res.json();
    },
  });

  const { data: encounterDetails } = useQuery<GameEncounter & { enemies: (GameEncounterEnemy & { npc: any })[] }>({
    queryKey: adminQueryKeys.encounter(selectedEncounter!),
    queryFn: async () => {
      const res = await fetch(`/api/ai-rpg/encounters/${selectedEncounter}`);
      if (!res.ok) throw new Error('Failed to fetch encounter details');
      return res.json();
    },
    enabled: !!selectedEncounter,
  });

  const form = useForm<GameEncounterFormValues>({
    resolver: zodResolver(gameEncounterSchema),
    defaultValues: {
      name: "",
      description: "",
      difficulty: "medium",
      xpReward: 50,
      goldReward: 0,
      isActive: true,
    },
  });

  const enemyForm = useForm<EnemyFormValues>({
    resolver: zodResolver(enemyFormSchema),
    defaultValues: {
      npcId: 0,
      position: 0,
      quantity: 1,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: GameEncounterFormValues) => {
      return apiRequest("POST", "/api/ai-rpg/encounters", data);
    },
    onSuccess: async () => {
      await invalidateAdminCaches(queryClient, ['encounters']);
      toast({ title: "Success", description: "Encounter created successfully" });
      setIsFormOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: GameEncounterFormValues) => {
      return apiRequest("PUT", `/api/ai-rpg/encounters/${editingEncounter!.id}`, data);
    },
    onSuccess: async () => {
      await invalidateAdminCaches(queryClient, ['encounters']);
      toast({ title: "Success", description: "Encounter updated successfully" });
      setIsFormOpen(false);
      setEditingEncounter(null);
      form.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/ai-rpg/encounters/${id}`);
    },
    onSuccess: async () => {
      await invalidateAdminCaches(queryClient, ['encounters']);
      toast({ title: "Success", description: "Encounter deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const addEnemyMutation = useMutation({
    mutationFn: async (data: EnemyFormValues) => {
      return apiRequest("POST", `/api/ai-rpg/encounters/${selectedEncounter}/enemies`, data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.encounter(selectedEncounter!) });
      toast({ title: "Success", description: "Enemy added successfully" });
      setIsEnemyModalOpen(false);
      enemyForm.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const removeEnemyMutation = useMutation({
    mutationFn: async (enemyId: number) => {
      return apiRequest("DELETE", `/api/ai-rpg/encounters/${selectedEncounter}/enemies/${enemyId}`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.encounter(selectedEncounter!) });
      toast({ title: "Success", description: "Enemy removed successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const onSubmit = (data: GameEncounterFormValues) => {
    if (editingEncounter) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (encounter: GameEncounter) => {
    setEditingEncounter(encounter);
    form.reset({
      ...encounter,
      difficulty: encounter.difficulty as "easy" | "medium" | "hard" | "boss",
      description: encounter.description ?? undefined,
      locationId: encounter.locationId ?? undefined,
      goldReward: encounter.goldReward ?? 0,
      lootTableId: encounter.lootTableId ?? undefined,
      isActive: encounter.isActive ?? true,
    });
    setIsFormOpen(true);
  };

  const handleCreate = () => {
    setEditingEncounter(null);
    form.reset({
      name: "",
      description: "",
      difficulty: "medium",
      locationId: selectedLocation,
      xpReward: 50,
      goldReward: 0,
      isActive: true,
    });
    setIsFormOpen(true);
  };

  const handleAddEnemy = () => {
    if (!selectedEncounter) return;
    enemyForm.reset({
      npcId: 0,
      position: 0,
      quantity: 1,
    });
    setIsEnemyModalOpen(true);
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-medieval text-primary">Encounters</h1>
          <p className="text-muted-foreground">Manage combat encounters and enemy rosters</p>
        </div>
        <Button onClick={handleCreate} data-testid="button-create-encounter">
          <Plus className="h-4 w-4 mr-2" />
          Create Encounter
        </Button>
      </div>

      <div className="mb-4">
        <LocationPicker
          value={selectedLocation}
          onValueChange={setSelectedLocation}
          placeholder="Filter by location (optional)"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          {isLoading ? (
            <>
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-32 w-full" />
            </>
          ) : (
            encounters?.map((encounter) => (
              <Card 
                key={encounter.id}
                className={selectedEncounter === encounter.id ? "border-primary" : ""}
                onClick={() => setSelectedEncounter(encounter.id)}
              >
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle>{encounter.name}</CardTitle>
                      <CardDescription className="capitalize">
                        {encounter.difficulty} | {encounter.xpReward} XP
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(encounter);
                        }}
                        data-testid={`button-edit-encounter-${encounter.id}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteMutation.mutate(encounter.id);
                        }}
                        data-testid={`button-delete-encounter-${encounter.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{encounter.description}</p>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <div>
          {selectedEncounter && encounterDetails && (
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Enemy Roster</CardTitle>
                  <Button onClick={handleAddEnemy} size="sm" data-testid="button-add-enemy">
                    <Users className="h-4 w-4 mr-2" />
                    Add Enemy
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {encounterDetails.enemies?.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No enemies yet</p>
                ) : (
                  <div className="grid grid-cols-6 gap-2">
                    {[0, 1, 2, 3, 4, 5].map((pos) => {
                      const enemy = encounterDetails.enemies?.find(e => e.position === pos);
                      return (
                        <div 
                          key={pos} 
                          className={`p-2 border rounded text-center ${enemy ? 'bg-accent' : 'bg-muted'}`}
                        >
                          {enemy ? (
                            <div className="space-y-1">
                              <p className="text-xs font-medium">{enemy.npc?.name}</p>
                              <p className="text-xs text-muted-foreground">Lvl {enemy.npc?.level}</p>
                              {(enemy.quantity ?? 1) > 1 && <p className="text-xs">x{enemy.quantity}</p>}
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 w-full"
                                onClick={() => removeEnemyMutation.mutate(enemy.id)}
                                data-testid={`button-remove-enemy-${enemy.id}`}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          ) : (
                            <p className="text-xs text-muted-foreground">{pos}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingEncounter ? "Edit Encounter" : "Create Encounter"}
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
                      <Input {...field} data-testid="input-encounter-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="difficulty"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Difficulty</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-encounter-difficulty">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="easy">Easy</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="hard">Hard</SelectItem>
                        <SelectItem value="boss">Boss</SelectItem>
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
                      <Textarea {...field} value={field.value || ""} rows={3} data-testid="input-encounter-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="locationId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <FormControl>
                      <LocationPicker
                        value={field.value}
                        onValueChange={field.onChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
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
                          data-testid="input-encounter-xp"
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
                          data-testid="input-encounter-gold"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save-encounter"
                >
                  {editingEncounter ? "Update" : "Create"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEnemyModalOpen} onOpenChange={setIsEnemyModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Enemy</DialogTitle>
          </DialogHeader>
          <Form {...enemyForm}>
            <form onSubmit={enemyForm.handleSubmit((data) => addEnemyMutation.mutate(data))} className="space-y-4">
              <FormField
                control={enemyForm.control}
                name="npcId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>NPC</FormLabel>
                    <FormControl>
                      <NpcPicker
                        value={field.value}
                        onValueChange={field.onChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={enemyForm.control}
                name="position"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Position (0-5)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        min={0}
                        max={5}
                        value={field.value}
                        onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                        data-testid="input-enemy-position"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={enemyForm.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quantity</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        min={1}
                        value={field.value}
                        onChange={e => field.onChange(parseInt(e.target.value) || 1)}
                        data-testid="input-enemy-quantity"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsEnemyModalOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={addEnemyMutation.isPending}
                  data-testid="button-save-enemy"
                >
                  Add Enemy
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
