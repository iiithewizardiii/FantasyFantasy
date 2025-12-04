import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, Edit, Trash2, Loader2, Play, Pause, Calendar, Trophy, Users, Crown } from "lucide-react";
import type { Season } from "@shared/schema";

const STATUS_OPTIONS = [
  { value: "canon", label: "Canon", description: "Official season with permanent results" },
  { value: "alpha", label: "Alpha", description: "Testing phase, results may change" },
  { value: "beta", label: "Beta", description: "Pre-release testing phase" },
] as const;

const seasonFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name must be less than 100 characters")
    .regex(/^[a-zA-Z0-9\s]+$/, "Name can only contain letters, numbers, and spaces"),
  description: z.string().optional(),
  status: z.enum(["canon", "alpha", "beta"]),
  startDateTime: z.string().optional(),
  endDateTime: z.string().optional(),
});

type SeasonFormValues = z.infer<typeof seasonFormSchema>;

export function AdminSeasons() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSeason, setEditingSeason] = useState<Season | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [seasonToDelete, setSeasonToDelete] = useState<Season | null>(null);
  const [activateConfirmOpen, setActivateConfirmOpen] = useState(false);
  const [seasonToActivate, setSeasonToActivate] = useState<Season | null>(null);

  const form = useForm<SeasonFormValues>({
    resolver: zodResolver(seasonFormSchema),
    defaultValues: {
      name: "",
      description: "",
      status: "alpha",
      startDateTime: "",
      endDateTime: "",
    },
  });

  const { data: seasons = [], isLoading } = useQuery<Season[]>({
    queryKey: ["/api/seasons"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: SeasonFormValues) => {
      const payload = {
        ...data,
        startDateTime: data.startDateTime ? new Date(data.startDateTime) : null,
        endDateTime: data.endDateTime ? new Date(data.endDateTime) : null,
      };
      return apiRequest("POST", "/api/seasons", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/seasons"] });
      toast({ title: "Success", description: "Season created successfully" });
      resetAndCloseDialog();
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || "Failed to create season", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: SeasonFormValues) => {
      const payload = {
        ...data,
        startDateTime: data.startDateTime ? new Date(data.startDateTime) : null,
        endDateTime: data.endDateTime ? new Date(data.endDateTime) : null,
      };
      return apiRequest("PATCH", `/api/seasons/${editingSeason!.id}`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/seasons"] });
      toast({ title: "Success", description: "Season updated successfully" });
      resetAndCloseDialog();
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || "Failed to update season", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => apiRequest("DELETE", `/api/seasons/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/seasons"] });
      toast({ title: "Success", description: "Season deleted successfully" });
      setDeleteConfirmOpen(false);
      setSeasonToDelete(null);
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || "Failed to delete season", variant: "destructive" });
    },
  });

  const activateMutation = useMutation({
    mutationFn: async (id: number) => apiRequest("POST", `/api/seasons/${id}/activate`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/seasons"] });
      queryClient.invalidateQueries({ queryKey: ["/api/seasons/active"] });
      toast({ title: "Success", description: "Season activated! All scores have been reset." });
      setActivateConfirmOpen(false);
      setSeasonToActivate(null);
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || "Failed to activate season", variant: "destructive" });
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: async (id: number) => apiRequest("POST", `/api/seasons/${id}/deactivate`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/seasons"] });
      queryClient.invalidateQueries({ queryKey: ["/api/seasons/active"] });
      toast({ title: "Success", description: "Season deactivated" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || "Failed to deactivate season", variant: "destructive" });
    },
  });

  const resetAndCloseDialog = () => {
    setDialogOpen(false);
    setEditingSeason(null);
    form.reset({
      name: "",
      description: "",
      status: "alpha",
      startDateTime: "",
      endDateTime: "",
    });
  };

  const handleEdit = (season: Season) => {
    setEditingSeason(season);
    form.reset({
      name: season.name,
      description: season.description || "",
      status: season.status,
      startDateTime: season.startDateTime ? new Date(season.startDateTime).toISOString().slice(0, 16) : "",
      endDateTime: season.endDateTime ? new Date(season.endDateTime).toISOString().slice(0, 16) : "",
    });
    setDialogOpen(true);
  };

  const handleCreate = () => {
    setEditingSeason(null);
    form.reset({
      name: "",
      description: "",
      status: "alpha",
      startDateTime: "",
      endDateTime: "",
    });
    setDialogOpen(true);
  };

  const handleDelete = (season: Season) => {
    setSeasonToDelete(season);
    setDeleteConfirmOpen(true);
  };

  const handleActivate = (season: Season) => {
    setSeasonToActivate(season);
    setActivateConfirmOpen(true);
  };

  const onSubmit = (data: SeasonFormValues) => {
    if (editingSeason) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "canon":
        return <Badge className="bg-yellow-600 text-white" data-testid="badge-status-canon"><Crown className="w-3 h-3 mr-1" />Canon</Badge>;
      case "alpha":
        return <Badge className="bg-red-600 text-white" data-testid="badge-status-alpha">Alpha</Badge>;
      case "beta":
        return <Badge className="bg-blue-600 text-white" data-testid="badge-status-beta">Beta</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const formatDate = (date: Date | string | null) => {
    if (!date) return "Not set";
    return new Date(date).toLocaleString();
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8" data-testid="seasons-loading">
        <div className="flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8" data-testid="admin-seasons-page">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Seasons</h1>
          <p className="text-muted-foreground mt-2">
            Manage competitive seasons. Only one season can be active at a time.
          </p>
        </div>
        <Button onClick={handleCreate} data-testid="button-create-season">
          <Plus className="h-4 w-4 mr-2" />
          Create Season
        </Button>
      </div>

      {seasons.length === 0 ? (
        <Card className="p-6" data-testid="card-no-seasons">
          <p className="text-center text-muted-foreground">
            No seasons created yet. Create your first season to start tracking player scores!
          </p>
        </Card>
      ) : (
        <div className="grid gap-4">
          {seasons.map((season) => (
            <Card 
              key={season.id} 
              className={`${season.isActive ? 'border-2 border-green-500' : ''}`}
              data-testid={`card-season-${season.id}`}
            >
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <CardTitle className="text-xl" data-testid={`text-season-name-${season.id}`}>{season.name}</CardTitle>
                    {getStatusBadge(season.status)}
                    {season.isActive && (
                      <Badge className="bg-green-600 text-white" data-testid={`badge-active-${season.id}`}>
                        <Play className="w-3 h-3 mr-1" />
                        Active
                      </Badge>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {season.isActive ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deactivateMutation.mutate(season.id)}
                        disabled={deactivateMutation.isPending}
                        data-testid={`button-deactivate-${season.id}`}
                      >
                        <Pause className="h-4 w-4 mr-1" />
                        Deactivate
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleActivate(season)}
                        disabled={activateMutation.isPending}
                        data-testid={`button-activate-${season.id}`}
                      >
                        <Play className="h-4 w-4 mr-1" />
                        Activate
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleEdit(season)}
                      data-testid={`button-edit-${season.id}`}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="icon"
                      onClick={() => handleDelete(season)}
                      disabled={season.isActive}
                      data-testid={`button-delete-${season.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                {season.description && (
                  <CardDescription className="mt-2">{season.description}</CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span>Start: {formatDate(season.startDateTime)}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span>End: {formatDate(season.endDateTime)}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Trophy className="h-4 w-4" />
                    <span>Created: {formatDate(season.createdAt)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md" data-testid="dialog-season-form">
          <DialogHeader>
            <DialogTitle>{editingSeason ? "Edit Season" : "Create Season"}</DialogTitle>
            <DialogDescription>
              {editingSeason 
                ? "Update the season details below." 
                : "Create a new competitive season. Seasons track player and faction scores."}
            </DialogDescription>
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
                      <Input 
                        placeholder="Season 1" 
                        {...field} 
                        data-testid="input-season-name"
                      />
                    </FormControl>
                    <FormDescription>
                      Only letters, numbers, and spaces allowed.
                    </FormDescription>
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
                        placeholder="Optional description for this season" 
                        {...field} 
                        data-testid="input-season-description"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-season-status">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {STATUS_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            <div className="flex flex-col">
                              <span>{option.label}</span>
                              <span className="text-xs text-muted-foreground">{option.description}</span>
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
                  name="startDateTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Date</FormLabel>
                      <FormControl>
                        <Input 
                          type="datetime-local" 
                          {...field} 
                          data-testid="input-season-start-date"
                        />
                      </FormControl>
                      <FormDescription className="text-xs">
                        Auto-set when activated
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="endDateTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Date</FormLabel>
                      <FormControl>
                        <Input 
                          type="datetime-local" 
                          {...field} 
                          data-testid="input-season-end-date"
                        />
                      </FormControl>
                      <FormDescription className="text-xs">
                        Auto-set when deactivated
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={resetAndCloseDialog}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-submit-season"
                >
                  {(createMutation.isPending || updateMutation.isPending) && (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  )}
                  {editingSeason ? "Update" : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent data-testid="dialog-delete-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Season?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{seasonToDelete?.name}"? 
              This will permanently delete all player scores, faction scores, and score events for this season.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => seasonToDelete && deleteMutation.mutate(seasonToDelete.id)}
              className="bg-red-600 hover:bg-red-700"
              data-testid="button-confirm-delete"
            >
              {deleteMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Delete Season
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={activateConfirmOpen} onOpenChange={setActivateConfirmOpen}>
        <AlertDialogContent data-testid="dialog-activate-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle>Activate Season?</AlertDialogTitle>
            <AlertDialogDescription>
              Activating "{seasonToActivate?.name}" will:
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Deactivate any currently active season</li>
                <li>Reset all player, character, and faction scores for this season</li>
                <li>Begin tracking new scores for World Event scenarios</li>
              </ul>
              <p className="mt-3 font-medium">Are you sure you want to proceed?</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => seasonToActivate && activateMutation.mutate(seasonToActivate.id)}
              className="bg-green-600 hover:bg-green-700"
              data-testid="button-confirm-activate"
            >
              {activateMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Activate Season
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
