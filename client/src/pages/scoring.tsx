import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, Trophy, Target, RotateCcw, Award, Zap, Swords, Shield, Heart, Sparkles, Activity, Clock, Settings } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { ScoringEntry, ScoringActionType } from "@shared/schema";
import { SCORING_ACTION_LABELS } from "@shared/schema";

const ACTION_TYPE_OPTIONS: { value: ScoringActionType; label: string; icon: typeof Swords; description: string }[] = [
  { value: "damage_dealt", label: "Damage Dealt", icon: Swords, description: "Points for damage dealt to enemies" },
  { value: "damage_received", label: "Damage Received", icon: Shield, description: "Points for damage taken" },
  { value: "kills", label: "Kills", icon: Target, description: "Points for defeating enemies" },
  { value: "deaths", label: "Deaths", icon: Trash2, description: "Points (or penalties) for being defeated" },
  { value: "healing_done", label: "Healing Done", icon: Heart, description: "Points for healing performed" },
  { value: "healing_received", label: "Healing Received", icon: Heart, description: "Points for healing received" },
  { value: "buffs_applied", label: "Buffs Applied", icon: Sparkles, description: "Points for applying buffs" },
  { value: "debuffs_applied", label: "Debuffs Applied", icon: Activity, description: "Points for applying debuffs" },
  { value: "hits_landed", label: "Hits Landed", icon: Target, description: "Points for successful attacks" },
  { value: "attacks_missed", label: "Attacks Missed", icon: RotateCcw, description: "Points (or penalties) for missed attacks" },
  { value: "attacks_dodged", label: "Attacks Dodged", icon: Shield, description: "Points for dodging attacks" },
  { value: "survival", label: "Survival", icon: Award, description: "Points for surviving the battle" },
  { value: "rounds_participated", label: "Rounds Participated", icon: Clock, description: "Points per round active" },
  { value: "gear_triggers", label: "Gear Triggers", icon: Settings, description: "Points for gear effects triggered" },
];

const scoringFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name must be 100 characters or less"),
  description: z.string().max(500, "Description must be 500 characters or less").optional().nullable(),
  actionType: z.enum(["damage_dealt", "damage_received", "kills", "deaths", "healing_done", "healing_received", "buffs_applied", "debuffs_applied", "hits_landed", "attacks_missed", "attacks_dodged", "survival", "rounds_participated", "gear_triggers"]),
  points: z.coerce.number().multipleOf(0.1, "Points must be in increments of 0.1").refine(val => val !== 0, "Points cannot be zero"),
  pointsPer: z.enum(["per_amount", "per_completion", "per_round", "per_scenario"]),
});

type ScoringFormValues = z.infer<typeof scoringFormSchema>;

const POINTS_PER_OPTIONS = [
  { value: "per_amount", label: "Per Amount", icon: Zap, description: "Points multiplied by an amount" },
  { value: "per_completion", label: "Per Completion", icon: Target, description: "Points awarded once on completion" },
  { value: "per_round", label: "Per Round", icon: RotateCcw, description: "Points awarded each round" },
  { value: "per_scenario", label: "Per Scenario", icon: Award, description: "Points awarded per scenario" },
] as const;

export default function ScoringPage() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<ScoringEntry | null>(null);
  const { toast } = useToast();
  const queryClientInstance = useQueryClient();

  const { data: scoringEntries = [], isLoading } = useQuery<ScoringEntry[]>({
    queryKey: ["/api/scoring-entries"],
  });

  const form = useForm<ScoringFormValues>({
    resolver: zodResolver(scoringFormSchema),
    defaultValues: {
      name: "",
      description: "",
      actionType: "damage_dealt",
      points: 1,
      pointsPer: "per_amount",
    },
  });

  useEffect(() => {
    if (selectedEntry && isEditDialogOpen) {
      form.reset({
        name: selectedEntry.name,
        description: selectedEntry.description || "",
        actionType: selectedEntry.actionType as ScoringFormValues["actionType"],
        points: selectedEntry.points,
        pointsPer: selectedEntry.pointsPer as ScoringFormValues["pointsPer"],
      });
    }
  }, [selectedEntry, isEditDialogOpen, form]);

  const createMutation = useMutation({
    mutationFn: (data: ScoringFormValues) => apiRequest("POST", "/api/scoring-entries", data),
    onSuccess: () => {
      queryClientInstance.invalidateQueries({ queryKey: ["/api/scoring-entries"] });
      setIsCreateDialogOpen(false);
      form.reset();
      toast({
        title: "Scoring entry created",
        description: "The scoring entry has been successfully created.",
      });
    },
    onError: () => {
      toast({
        title: "Create failed",
        description: "Failed to create the scoring entry. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: ScoringFormValues }) =>
      apiRequest("PUT", `/api/scoring-entries/${id}`, data),
    onSuccess: () => {
      queryClientInstance.invalidateQueries({ queryKey: ["/api/scoring-entries"] });
      setIsEditDialogOpen(false);
      setSelectedEntry(null);
      toast({
        title: "Scoring entry updated",
        description: "The scoring entry has been successfully updated.",
      });
    },
    onError: () => {
      toast({
        title: "Update failed",
        description: "Failed to update the scoring entry. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/scoring-entries/${id}`),
    onSuccess: () => {
      queryClientInstance.invalidateQueries({ queryKey: ["/api/scoring-entries"] });
      toast({
        title: "Scoring entry deleted",
        description: "The scoring entry has been successfully deleted.",
      });
    },
    onError: () => {
      toast({
        title: "Delete failed",
        description: "Failed to delete the scoring entry. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ScoringFormValues) => {
    if (selectedEntry) {
      updateMutation.mutate({ id: selectedEntry.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const openCreateDialog = () => {
    form.reset({
      name: "",
      description: "",
      actionType: "damage_dealt",
      points: 1,
      pointsPer: "per_amount",
    });
    setSelectedEntry(null);
    setIsCreateDialogOpen(true);
  };

  const getActionTypeIcon = (actionType: string) => {
    const option = ACTION_TYPE_OPTIONS.find(o => o.value === actionType);
    if (!option) return <Trophy className="h-4 w-4" />;
    const Icon = option.icon;
    return <Icon className="h-4 w-4" />;
  };

  const getActionTypeLabel = (actionType: string) => {
    return SCORING_ACTION_LABELS[actionType] || actionType;
  };

  const openEditDialog = (entry: ScoringEntry) => {
    setSelectedEntry(entry);
    setIsEditDialogOpen(true);
  };

  const getPointsPerIcon = (pointsPer: string) => {
    const option = POINTS_PER_OPTIONS.find(o => o.value === pointsPer);
    if (!option) return <Trophy className="h-4 w-4" />;
    const Icon = option.icon;
    return <Icon className="h-4 w-4" />;
  };

  const getPointsPerLabel = (pointsPer: string) => {
    const option = POINTS_PER_OPTIONS.find(o => o.value === pointsPer);
    return option?.label || pointsPer;
  };

  const ScoringFormContent = ({ isEdit }: { isEdit: boolean }) => (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input 
                  placeholder="Enter scoring entry name" 
                  {...field} 
                  data-testid="input-scoring-name"
                />
              </FormControl>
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
                <Textarea 
                  placeholder="Enter description (optional)" 
                  rows={3}
                  {...field}
                  value={field.value || ""}
                  data-testid="input-scoring-description"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="actionType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Action Type</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger data-testid="select-scoring-action-type">
                    <SelectValue placeholder="Select action to score" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {ACTION_TYPE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      <div className="flex items-center gap-2">
                        <option.icon className="h-4 w-4 text-muted-foreground" />
                        <span>{option.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="points"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Points</FormLabel>
                <FormControl>
                  <Input 
                    type="number" 
                    step={0.1}
                    {...field}
                    value={field.value}
                    data-testid="input-scoring-points"
                  />
                </FormControl>
                <p className="text-xs text-muted-foreground">Use negative values to penalize actions (e.g., -1 for deaths)</p>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="pointsPer"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Points Per</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-scoring-points-per">
                      <SelectValue placeholder="Select points per" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {POINTS_PER_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        <div className="flex items-center gap-2">
                          <option.icon className="h-4 w-4 text-muted-foreground" />
                          <span>{option.label}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (isEdit) {
                setIsEditDialogOpen(false);
              } else {
                setIsCreateDialogOpen(false);
              }
            }}
            disabled={createMutation.isPending || updateMutation.isPending}
            data-testid="button-cancel"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={createMutation.isPending || updateMutation.isPending}
            data-testid="button-submit"
          >
            {(createMutation.isPending || updateMutation.isPending)
              ? "Saving..."
              : isEdit ? "Update Entry" : "Create Entry"}
          </Button>
        </div>
      </form>
    </Form>
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Trophy className="h-6 w-6 text-amber-500" />
            Scoring Entries
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage scoring entries for Battles, Scenarios, and other simulations
          </p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreateDialog} data-testid="button-create-scoring">
              <Plus className="h-4 w-4 mr-2" />
              Create Entry
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Create Scoring Entry</DialogTitle>
            </DialogHeader>
            <ScoringFormContent isEdit={false} />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-6 bg-muted rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-4 bg-muted rounded w-1/2"></div>
                  <div className="h-4 bg-muted rounded w-1/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : scoringEntries.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Trophy className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Scoring Entries</h3>
            <p className="text-muted-foreground text-center mb-4">
              Create your first scoring entry to start tracking points
            </p>
            <Button onClick={openCreateDialog} data-testid="button-create-first-scoring">
              <Plus className="h-4 w-4 mr-2" />
              Create Entry
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {scoringEntries.map((entry) => (
            <Card key={entry.id} className="hover:shadow-md transition-shadow" data-testid={`card-scoring-${entry.id}`}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <CardTitle className="text-lg font-semibold truncate pr-2">
                    {entry.name}
                  </CardTitle>
                  <div className="flex gap-1 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openEditDialog(entry)}
                      data-testid={`button-edit-scoring-${entry.id}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          data-testid={`button-delete-scoring-${entry.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Scoring Entry</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{entry.name}"? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel data-testid="button-delete-cancel">Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteMutation.mutate(entry.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            data-testid="button-delete-confirm"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0 space-y-3">
                {entry.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {entry.description}
                  </p>
                )}
                <div className="flex items-center gap-2 text-primary text-sm font-medium">
                  {getActionTypeIcon(entry.actionType)}
                  <span>{getActionTypeLabel(entry.actionType)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${
                    entry.points < 0 
                      ? 'bg-red-500/10 text-red-600 dark:text-red-400' 
                      : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                  }`}>
                    <Trophy className="h-4 w-4" />
                    <span className="font-semibold">{entry.points < 0 ? '' : '+'}{Number.isInteger(entry.points) ? entry.points : entry.points.toFixed(1)} pts</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground text-sm">
                    {getPointsPerIcon(entry.pointsPer)}
                    <span>{getPointsPerLabel(entry.pointsPer)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Scoring Entry</DialogTitle>
          </DialogHeader>
          <ScoringFormContent isEdit={true} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
