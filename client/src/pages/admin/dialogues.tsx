import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { GameDialogue, gameDialogueSchema, GameDialogueFormValues } from "@shared/schema";
import { adminQueryKeys, invalidateAdminCaches } from "@/lib/admin-helpers";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { NpcPicker } from "@/components/admin/NpcPicker";
import { QuestPicker } from "@/components/admin/QuestPicker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Edit, Trash2 } from "lucide-react";

export function AdminDialogues() {
  const [filterNpcId, setFilterNpcId] = useState<number | undefined>();
  const [filterQuestId, setFilterQuestId] = useState<number | undefined>();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDialogue, setEditingDialogue] = useState<GameDialogue | null>(null);
  const { toast } = useToast();

  const { data: dialogues, isLoading } = useQuery<GameDialogue[]>({
    queryKey: adminQueryKeys.dialogues(filterNpcId, filterQuestId),
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filterNpcId) params.append('npcId', filterNpcId.toString());
      if (filterQuestId) params.append('questId', filterQuestId.toString());
      
      const url = `/api/ai-rpg/dialogues${params.toString() ? `?${params}` : ''}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch dialogues');
      return res.json();
    },
  });

  const form = useForm<GameDialogueFormValues>({
    resolver: zodResolver(gameDialogueSchema),
    defaultValues: {
      text: "",
      type: "general",
      responseOptions: [],
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: GameDialogueFormValues) => {
      return apiRequest("POST", "/api/ai-rpg/dialogues", data);
    },
    onSuccess: async () => {
      await invalidateAdminCaches(queryClient, ['dialogues']);
      toast({ title: "Success", description: "Dialogue created successfully" });
      setIsFormOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: GameDialogueFormValues) => {
      return apiRequest("PUT", `/api/ai-rpg/dialogues/${editingDialogue!.id}`, data);
    },
    onSuccess: async () => {
      await invalidateAdminCaches(queryClient, ['dialogues']);
      toast({ title: "Success", description: "Dialogue updated successfully" });
      setIsFormOpen(false);
      setEditingDialogue(null);
      form.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/ai-rpg/dialogues/${id}`);
    },
    onSuccess: async () => {
      await invalidateAdminCaches(queryClient, ['dialogues']);
      toast({ title: "Success", description: "Dialogue deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const onSubmit = (data: GameDialogueFormValues) => {
    if (editingDialogue) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (dialogue: GameDialogue) => {
    setEditingDialogue(dialogue);
    form.reset({
      ...dialogue,
      type: dialogue.type as "greeting" | "quest_offer" | "quest_complete" | "general",
      npcId: dialogue.npcId ?? undefined,
      questId: dialogue.questId ?? undefined,
      responseOptions: (dialogue.responseOptions as any) ?? [],
    });
    setIsFormOpen(true);
  };

  const handleCreate = () => {
    setEditingDialogue(null);
    form.reset({
      text: "",
      type: "general",
      npcId: filterNpcId,
      questId: filterQuestId,
      responseOptions: [],
    });
    setIsFormOpen(true);
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-medieval text-primary">Dialogues</h1>
          <p className="text-muted-foreground">Manage NPC conversations and dialogue trees</p>
        </div>
        <Button onClick={handleCreate} data-testid="button-create-dialogue">
          <Plus className="h-4 w-4 mr-2" />
          Create Dialogue
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label className="text-sm font-medium mb-2 block">Filter by NPC</label>
          <NpcPicker
            value={filterNpcId}
            onValueChange={setFilterNpcId}
            placeholder="All NPCs"
          />
        </div>
        <div>
          <label className="text-sm font-medium mb-2 block">Filter by Quest</label>
          <QuestPicker
            value={filterQuestId}
            onValueChange={setFilterQuestId}
            placeholder="All Quests"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : (
        <div className="grid gap-4">
          {dialogues?.map((dialogue) => (
            <Card key={dialogue.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-base">{dialogue.text.substring(0, 100)}{dialogue.text.length > 100 ? '...' : ''}</CardTitle>
                    <CardDescription className="capitalize">
                      {dialogue.type}
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(dialogue)}
                      data-testid={`button-edit-dialogue-${dialogue.id}`}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteMutation.mutate(dialogue.id)}
                      data-testid={`button-delete-dialogue-${dialogue.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{dialogue.text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingDialogue ? "Edit Dialogue" : "Create Dialogue"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="npcId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>NPC (Optional)</FormLabel>
                    <FormControl>
                      <NpcPicker
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder="Select NPC"
                      />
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
                        <SelectTrigger data-testid="select-dialogue-type">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="greeting">Greeting</SelectItem>
                        <SelectItem value="quest_offer">Quest Offer</SelectItem>
                        <SelectItem value="quest_complete">Quest Complete</SelectItem>
                        <SelectItem value="general">General</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="text"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dialogue Text</FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={6} data-testid="input-dialogue-text" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="questId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quest (Optional)</FormLabel>
                    <FormControl>
                      <QuestPicker
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder="Select quest"
                      />
                    </FormControl>
                    <FormMessage />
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
                  data-testid="button-save-dialogue"
                >
                  {editingDialogue ? "Update" : "Create"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
