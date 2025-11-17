import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Class } from "@shared/schema";
import { useState } from "react";
import { Loader2, Plus, Pencil, Trash2, X, Check } from "lucide-react";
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

// Helper function to generate slug from name
function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function ClassesPage() {
  const { toast } = useToast();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
  });

  // Fetch all classes
  const { data: classes = [], isLoading } = useQuery<Class[]>({
    queryKey: ["/api/classes"],
  });

  // Create class mutation
  const createClassMutation = useMutation({
    mutationFn: async (data: { name: string; slug: string; description?: string }) => {
      const response = await apiRequest("POST", "/api/classes", data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/classes"] });
      toast({
        title: "Class created",
        description: "The class has been created successfully.",
      });
      setIsCreateDialogOpen(false);
      setFormData({ name: "", slug: "", description: "" });
    },
    onError: (error: any) => {
      toast({
        title: "Creation failed",
        description: error.message || "Failed to create class. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update class mutation
  const updateClassMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<Class> }) => {
      const response = await apiRequest("PATCH", `/api/classes/${id}`, data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/classes"] });
      toast({
        title: "Class updated",
        description: "The class has been updated successfully.",
      });
      setIsEditDialogOpen(false);
      setEditingClass(null);
      setFormData({ name: "", slug: "", description: "" });
    },
    onError: (error: any) => {
      toast({
        title: "Update failed",
        description: error.message || "Failed to update class. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete class mutation
  const deleteClassMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/classes/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/classes"] });
      toast({
        title: "Class deleted",
        description: "The class has been deleted successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Deletion failed",
        description: error.message || "Failed to delete class. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleCreate = () => {
    if (!formData.name.trim()) {
      toast({
        title: "Validation error",
        description: "Class name is required.",
        variant: "destructive",
      });
      return;
    }

    createClassMutation.mutate(formData);
  };

  const handleEdit = (classData: Class) => {
    setEditingClass(classData);
    setFormData({
      name: classData.name,
      slug: classData.slug,
      description: classData.description || "",
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdate = () => {
    if (!editingClass) return;

    if (!formData.name.trim()) {
      toast({
        title: "Validation error",
        description: "Class name is required.",
        variant: "destructive",
      });
      return;
    }

    updateClassMutation.mutate({
      id: editingClass.id,
      data: formData,
    });
  };

  const handleDelete = (id: number) => {
    deleteClassMutation.mutate(id);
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
          <h1 className="text-3xl font-bold">Classes</h1>
          <p className="text-muted-foreground mt-2">
            Manage game classes that can be assigned to abilities and characters.
          </p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-class">
              <Plus className="mr-2 h-4 w-4" />
              Create Class
            </Button>
          </DialogTrigger>
          <DialogContent data-testid="dialog-create-class">
            <DialogHeader>
              <DialogTitle>Create New Class</DialogTitle>
              <DialogDescription>
                Add a new class to the game.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  placeholder="e.g., Warrior"
                  value={formData.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setFormData({ ...formData, name, slug: generateSlug(name) });
                  }}
                  data-testid="input-class-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="slug">Slug * (auto-generated)</Label>
                <Input
                  id="slug"
                  placeholder="e.g., warrior"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  data-testid="input-class-slug"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Optional class description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  data-testid="input-class-description"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsCreateDialogOpen(false);
                  setFormData({ name: "", slug: "", description: "" });
                }}
                data-testid="button-cancel-create"
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreate}
                disabled={createClassMutation.isPending}
                data-testid="button-confirm-create"
              >
                {createClassMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Class
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Classes</CardTitle>
          <CardDescription>
            {classes.length} {classes.length === 1 ? "class" : "classes"} available
          </CardDescription>
        </CardHeader>
        <CardContent>
          {classes.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No classes yet. Create your first class to get started.
            </div>
          ) : (
            <div className="space-y-2">
              {classes.map((classData) => (
                <div
                  key={classData.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50"
                  data-testid={`class-item-${classData.id}`}
                >
                  <div className="flex-1">
                    <h3 className="font-semibold" data-testid={`class-name-${classData.id}`}>
                      {classData.name}
                    </h3>
                    {classData.description && (
                      <p className="text-sm text-muted-foreground mt-1" data-testid={`class-description-${classData.id}`}>
                        {classData.description}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2 ml-4">
                    <Dialog open={isEditDialogOpen && editingClass?.id === classData.id} onOpenChange={(open) => {
                      if (!open) {
                        setIsEditDialogOpen(false);
                        setEditingClass(null);
                        setFormData({ name: "", slug: "", description: "" });
                      }
                    }}>
                      <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleEdit(classData)}
                          data-testid={`button-edit-${classData.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent data-testid={`dialog-edit-${classData.id}`}>
                        <DialogHeader>
                          <DialogTitle>Edit Class</DialogTitle>
                          <DialogDescription>
                            Update the class information.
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
                              data-testid="input-edit-class-name"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="edit-slug">Slug * (auto-generated)</Label>
                            <Input
                              id="edit-slug"
                              value={formData.slug}
                              onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                              data-testid="input-edit-class-slug"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="edit-description">Description</Label>
                            <Textarea
                              id="edit-description"
                              value={formData.description}
                              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                              rows={3}
                              data-testid="input-edit-class-description"
                            />
                          </div>
                        </div>
                        <DialogFooter>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setIsEditDialogOpen(false);
                              setEditingClass(null);
                              setFormData({ name: "", slug: "", description: "" });
                            }}
                            data-testid="button-cancel-edit"
                          >
                            Cancel
                          </Button>
                          <Button
                            onClick={handleUpdate}
                            disabled={updateClassMutation.isPending}
                            data-testid="button-confirm-edit"
                          >
                            {updateClassMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Update Class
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
                          data-testid={`button-delete-${classData.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Class</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{classData.name}"? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel data-testid={`button-cancel-delete-${classData.id}`}>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(classData.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            data-testid={`button-confirm-delete-${classData.id}`}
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
