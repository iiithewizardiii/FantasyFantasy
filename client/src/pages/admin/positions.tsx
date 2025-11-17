import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Position, Class } from "@shared/schema";
import { useState } from "react";
import { Loader2, Plus, Pencil, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function PositionsPage() {
  const { toast } = useToast();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingPosition, setEditingPosition] = useState<Position | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    active: true,
    allowedClasses: [] as string[],
  });

  // Fetch all positions
  const { data: positions = [], isLoading } = useQuery<Position[]>({
    queryKey: ["/api/positions"],
  });

  // Fetch all classes for selection
  const { data: classes = [] } = useQuery<Class[]>({
    queryKey: ["/api/classes"],
  });

  // Create position mutation
  const createPositionMutation = useMutation({
    mutationFn: async (data: { name: string; slug: string; description?: string; active: boolean; allowedClasses: string[] }) => {
      const response = await apiRequest("POST", "/api/positions", data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/positions"] });
      toast({
        title: "Position created",
        description: "The position has been created successfully.",
      });
      setIsCreateDialogOpen(false);
      setFormData({ name: "", slug: "", description: "", active: true, allowedClasses: [] });
    },
    onError: (error: any) => {
      toast({
        title: "Creation failed",
        description: error.message || "Failed to create position. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update position mutation
  const updatePositionMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<Position> }) => {
      const response = await apiRequest("PATCH", `/api/positions/${id}`, data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/positions"] });
      toast({
        title: "Position updated",
        description: "The position has been updated successfully.",
      });
      setIsEditDialogOpen(false);
      setEditingPosition(null);
      setFormData({ name: "", slug: "", description: "", active: true, allowedClasses: [] });
    },
    onError: (error: any) => {
      toast({
        title: "Update failed",
        description: error.message || "Failed to update position. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete position mutation
  const deletePositionMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/positions/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/positions"] });
      toast({
        title: "Position deleted",
        description: "The position has been deleted successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Deletion failed",
        description: error.message || "Failed to delete position. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleCreate = () => {
    if (!formData.name.trim()) {
      toast({
        title: "Validation error",
        description: "Position name is required.",
        variant: "destructive",
      });
      return;
    }

    createPositionMutation.mutate(formData);
  };

  const handleEdit = (position: Position) => {
    setEditingPosition(position);
    setFormData({
      name: position.name,
      slug: position.slug,
      description: position.description || "",
      active: position.active,
      allowedClasses: Array.isArray(position.allowedClasses) ? position.allowedClasses : [],
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdate = () => {
    if (!editingPosition) return;

    if (!formData.name.trim()) {
      toast({
        title: "Validation error",
        description: "Position name is required.",
        variant: "destructive",
      });
      return;
    }

    updatePositionMutation.mutate({
      id: editingPosition.id,
      data: formData,
    });
  };

  const handleDelete = (id: number) => {
    deletePositionMutation.mutate(id);
  };

  const toggleClass = (classSlug: string) => {
    setFormData((prev) => ({
      ...prev,
      allowedClasses: prev.allowedClasses.includes(classSlug)
        ? prev.allowedClasses.filter((s) => s !== classSlug)
        : [...prev.allowedClasses, classSlug],
    }));
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Team Positions</h1>
          <p className="text-muted-foreground mt-2">
            Manage team positions that players can fill with their characters.
          </p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-position">
              <Plus className="mr-2 h-4 w-4" />
              Create Position
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl" data-testid="dialog-create-position">
            <DialogHeader>
              <DialogTitle>Create New Position</DialogTitle>
              <DialogDescription>
                Add a new team position to the game.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  placeholder="e.g., Tank"
                  value={formData.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setFormData({ ...formData, name, slug: generateSlug(name) });
                  }}
                  data-testid="input-position-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="slug">Slug * (auto-generated)</Label>
                <Input
                  id="slug"
                  placeholder="e.g., tank"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  data-testid="input-position-slug"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Optional position description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  data-testid="input-position-description"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="active"
                  checked={formData.active}
                  onCheckedChange={(checked) => setFormData({ ...formData, active: checked })}
                  data-testid="switch-position-active"
                />
                <Label htmlFor="active">Active</Label>
              </div>
              <div className="space-y-2">
                <Label>Allowed Classes</Label>
                <div className="flex flex-wrap gap-2">
                  {classes.map((classData) => (
                    <Badge
                      key={classData.id}
                      variant={formData.allowedClasses.includes(classData.slug) ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => toggleClass(classData.slug)}
                      data-testid={`badge-class-${classData.slug}`}
                    >
                      {classData.name}
                    </Badge>
                  ))}
                </div>
                {formData.allowedClasses.length === 0 && (
                  <p className="text-sm text-muted-foreground">No classes selected (all classes allowed)</p>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsCreateDialogOpen(false);
                  setFormData({ name: "", slug: "", description: "", active: true, allowedClasses: [] });
                }}
                data-testid="button-cancel-create"
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreate}
                disabled={createPositionMutation.isPending}
                data-testid="button-confirm-create"
              >
                {createPositionMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Position
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Positions</CardTitle>
          <CardDescription>
            {positions.length} {positions.length === 1 ? "position" : "positions"} available
          </CardDescription>
        </CardHeader>
        <CardContent>
          {positions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No positions yet. Create your first position to get started.
            </div>
          ) : (
            <div className="space-y-2">
              {positions.map((position) => (
                <div
                  key={position.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50"
                  data-testid={`position-item-${position.id}`}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold" data-testid={`position-name-${position.id}`}>
                        {position.name}
                      </h3>
                      <Badge variant={position.active ? "default" : "secondary"} data-testid={`position-status-${position.id}`}>
                        {position.active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    {position.description && (
                      <p className="text-sm text-muted-foreground mt-1" data-testid={`position-description-${position.id}`}>
                        {position.description}
                      </p>
                    )}
                    {Array.isArray(position.allowedClasses) && position.allowedClasses.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {position.allowedClasses.map((classSlug) => {
                          const classData = classes.find((c) => c.slug === classSlug);
                          return (
                            <Badge key={classSlug} variant="outline" className="text-xs">
                              {classData?.name || classSlug}
                            </Badge>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 ml-4">
                    <Dialog open={isEditDialogOpen && editingPosition?.id === position.id} onOpenChange={(open) => {
                      if (!open) {
                        setIsEditDialogOpen(false);
                        setEditingPosition(null);
                        setFormData({ name: "", slug: "", description: "", active: true, allowedClasses: [] });
                      }
                    }}>
                      <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleEdit(position)}
                          data-testid={`button-edit-${position.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl" data-testid={`dialog-edit-${position.id}`}>
                        <DialogHeader>
                          <DialogTitle>Edit Position</DialogTitle>
                          <DialogDescription>
                            Update the position information.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label htmlFor="edit-name">Name *</Label>
                            <Input
                              id="edit-name"
                              value={formData.name}
                              onChange={(e) => {
                                const name = e.target.value;
                                setFormData({ ...formData, name, slug: generateSlug(name) });
                              }}
                              data-testid="input-edit-position-name"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="edit-slug">Slug * (auto-generated)</Label>
                            <Input
                              id="edit-slug"
                              value={formData.slug}
                              onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                              data-testid="input-edit-position-slug"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="edit-description">Description</Label>
                            <Textarea
                              id="edit-description"
                              value={formData.description}
                              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                              rows={3}
                              data-testid="input-edit-position-description"
                            />
                          </div>
                          <div className="flex items-center space-x-2">
                            <Switch
                              id="edit-active"
                              checked={formData.active}
                              onCheckedChange={(checked) => setFormData({ ...formData, active: checked })}
                              data-testid="switch-edit-position-active"
                            />
                            <Label htmlFor="edit-active">Active</Label>
                          </div>
                          <div className="space-y-2">
                            <Label>Allowed Classes</Label>
                            <div className="flex flex-wrap gap-2">
                              {classes.map((classData) => (
                                <Badge
                                  key={classData.id}
                                  variant={formData.allowedClasses.includes(classData.slug) ? "default" : "outline"}
                                  className="cursor-pointer"
                                  onClick={() => toggleClass(classData.slug)}
                                  data-testid={`edit-badge-class-${classData.slug}`}
                                >
                                  {classData.name}
                                </Badge>
                              ))}
                            </div>
                            {formData.allowedClasses.length === 0 && (
                              <p className="text-sm text-muted-foreground">No classes selected (all classes allowed)</p>
                            )}
                          </div>
                        </div>
                        <DialogFooter>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setIsEditDialogOpen(false);
                              setEditingPosition(null);
                              setFormData({ name: "", slug: "", description: "", active: true, allowedClasses: [] });
                            }}
                            data-testid="button-cancel-edit"
                          >
                            Cancel
                          </Button>
                          <Button
                            onClick={handleUpdate}
                            disabled={updatePositionMutation.isPending}
                            data-testid="button-confirm-edit"
                          >
                            {updatePositionMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Update Position
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          data-testid={`button-delete-${position.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Position</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{position.name}"? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel data-testid={`button-cancel-delete-${position.id}`}>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(position.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            data-testid={`button-confirm-delete-${position.id}`}
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
