import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, Edit, Loader2, BookOpen, PackagePlus, Upload, Check, ArrowUp, ArrowDown, ArrowUpDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { CraftingMaterial, Recipe, ShResourceType } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";

interface ImageMetadata {
  id: number;
  name: string;
  category: string;
  description?: string | null;
}

function LazyThumbnail({ imageId, alt, className }: { imageId: number; alt: string; className?: string }) {
  const { data: image, isLoading } = useQuery<{ id: number; imageData: string }>({
    queryKey: [`/api/images/${imageId}`],
    enabled: !!imageId,
    staleTime: 5 * 60 * 1000,
  });

  if (isLoading) {
    return <div className={`${className} bg-muted animate-pulse`} />;
  }

  if (!image?.imageData) {
    return <div className={`${className} bg-muted flex items-center justify-center text-xs`}>No image</div>;
  }

  return <img src={image.imageData} alt={alt} className={className} />;
}

const craftingMaterialFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  thumbnailId: z.number().nullable().optional(),
  description: z.string().optional(),
  recipeId: z.number().nullable().optional(),
});

type CraftingMaterialFormValues = z.infer<typeof craftingMaterialFormSchema>;

export function AdminCraftingMaterials() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<CraftingMaterial | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("Item");
  const [inventoryDialogOpen, setInventoryDialogOpen] = useState(false);
  const [materialToAdd, setMaterialToAdd] = useState<CraftingMaterial | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [uploadedImagePreview, setUploadedImagePreview] = useState<string | null>(null);
  const [uploadedImageName, setUploadedImageName] = useState<string>("");
  const [sortColumn, setSortColumn] = useState<"name" | "description" | "type">("type");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const form = useForm<CraftingMaterialFormValues>({
    resolver: zodResolver(craftingMaterialFormSchema),
    defaultValues: {
      name: "",
      thumbnailId: null,
      description: "",
      recipeId: null,
    },
  });

  // Fetch all crafting materials
  const { data: materials = [], isLoading } = useQuery<CraftingMaterial[]>({
    queryKey: ["/api/crafting-materials"],
  });

  // Fetch image metadata (lightweight) for thumbnail selection
  const { data: images = [] } = useQuery<ImageMetadata[]>({
    queryKey: ["/api/images/list"],
  });

  // Fetch all recipes for tome assignment
  const { data: recipes = [] } = useQuery<Recipe[]>({
    queryKey: ["/api/recipes"],
  });

  // Fetch Stronghold resource types to show "Stronghold" badge on linked materials
  const { data: shResources = [] } = useQuery<ShResourceType[]>({
    queryKey: ["/api/sh/resource-types"],
  });

  const toggleSort = (column: "name" | "description" | "type") => {
    if (sortColumn === column) {
      setSortDirection(prev => prev === "asc" ? "desc" : "asc");
    } else {
      setSortColumn(column);
      setSortDirection("asc");
    }
  };

  const SortIcon = ({ column }: { column: "name" | "description" | "type" }) => {
    if (sortColumn !== column) return <ArrowUpDown className="h-3 w-3 ml-1 opacity-40" />;
    return sortDirection === "asc"
      ? <ArrowUp className="h-3 w-3 ml-1" />
      : <ArrowDown className="h-3 w-3 ml-1" />;
  };

  const sortedMaterials = [...materials].sort((a, b) => {
    const aIsTome = !!a.recipeId;
    const bIsTome = !!b.recipeId;
    const dir = sortDirection === "asc" ? 1 : -1;

    if (sortColumn === "type") {
      if (aIsTome !== bIsTome) return aIsTome ? dir : -dir;
      return a.name.localeCompare(b.name);
    }

    if (sortColumn === "name") {
      const cmp = a.name.localeCompare(b.name);
      if (cmp !== 0) return cmp * dir;
      if (aIsTome !== bIsTome) return aIsTome ? 1 : -1;
      return 0;
    }

    if (sortColumn === "description") {
      const aDesc = a.description || "";
      const bDesc = b.description || "";
      const cmp = aDesc.localeCompare(bDesc);
      if (cmp !== 0) return cmp * dir;
      if (aIsTome !== bIsTome) return aIsTome ? 1 : -1;
      return a.name.localeCompare(b.name);
    }

    return 0;
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: CraftingMaterialFormValues) => {
      const res = await apiRequest("POST", "/api/crafting-materials", data);
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/crafting-materials"] });
      await queryClient.refetchQueries({ queryKey: ["/api/crafting-materials"] });
      toast({ title: "Success", description: "Crafting material created successfully" });
      resetAndCloseDialog();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create crafting material", variant: "destructive" });
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data: { id: number } & CraftingMaterialFormValues) => {
      const res = await apiRequest("PATCH", `/api/crafting-materials/${data.id}`, data);
      return await res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/crafting-materials"] });
      await queryClient.refetchQueries({ queryKey: ["/api/crafting-materials"] });
      toast({ title: "Success", description: "Crafting material updated successfully" });
      resetAndCloseDialog();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update crafting material", variant: "destructive" });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => apiRequest("DELETE", `/api/crafting-materials/${id}`),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/crafting-materials"] });
      await queryClient.refetchQueries({ queryKey: ["/api/crafting-materials"] });
      toast({ title: "Success", description: "Crafting material deleted successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete crafting material", variant: "destructive" });
    },
  });

  // Add to inventory mutation
  const addToInventoryMutation = useMutation({
    mutationFn: async (data: { itemType: string; itemId: number; quantity: number }) =>
      apiRequest("POST", "/api/inventory", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      toast({ title: "Success", description: "Added to inventory successfully" });
      setInventoryDialogOpen(false);
      setMaterialToAdd(null);
      setQuantity(1);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add to inventory", variant: "destructive" });
    },
  });

  // Upload image mutation
  const uploadImageMutation = useMutation({
    mutationFn: async (data: { name: string; imageData: string; category: string; description?: string }): Promise<{ id: number }> => {
      const response = await apiRequest("POST", "/api/images", data);
      const json = await response.json();
      return json as { id: number };
    },
    onSuccess: (newImage: { id: number }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/images/list"] });
      toast({ title: "Success", description: "Image uploaded successfully" });
      form.setValue("thumbnailId", newImage.id);
      setUploadedImagePreview(null);
      setUploadedImageName("");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to upload image", variant: "destructive" });
    },
  });

  const openCreateDialog = () => {
    setEditingMaterial(null);
    form.reset({
      name: "",
      thumbnailId: null,
      description: "",
      recipeId: null,
    });
    setDialogOpen(true);
  };

  const openEditDialog = (material: CraftingMaterial) => {
    setEditingMaterial(material);
    form.reset({
      name: material.name,
      thumbnailId: material.thumbnailId,
      description: material.description || "",
      recipeId: material.recipeId,
    });
    setDialogOpen(true);
  };

  const resetAndCloseDialog = () => {
    setDialogOpen(false);
    setEditingMaterial(null);
    form.reset();
  };

  const handleSave = (data: CraftingMaterialFormValues) => {
    if (editingMaterial) {
      updateMutation.mutate({ id: editingMaterial.id, ...data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this crafting material?")) {
      deleteMutation.mutate(id);
    }
  };

  const openInventoryDialog = (material: CraftingMaterial) => {
    setMaterialToAdd(material);
    setQuantity(1);
    setInventoryDialogOpen(true);
  };

  const handleAddToInventory = () => {
    if (materialToAdd) {
      addToInventoryMutation.mutate({
        itemType: "craftingMaterial",
        itemId: materialToAdd.id,
        quantity: quantity,
      });
    }
  };

  const handleImageFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      setUploadedImagePreview(base64String);
      setUploadedImageName(file.name.replace(/\.[^/.]+$/, ""));
    };
    reader.readAsDataURL(file);
  };

  const handleUploadImage = () => {
    if (!uploadedImagePreview || !uploadedImageName.trim()) {
      toast({ 
        title: "Error", 
        description: "Please select an image and provide a name", 
        variant: "destructive" 
      });
      return;
    }

    uploadImageMutation.mutate({
      name: uploadedImageName,
      imageData: uploadedImagePreview,
      category: "Item",
      description: "Crafting material thumbnail",
    });
  };

  const filteredImages = images.filter((img) => img.category === selectedCategory);


  const getRecipeName = (recipeId: number | null) => {
    if (!recipeId) return null;
    const recipe = recipes.find((r) => r.id === recipeId);
    return recipe?.name || null;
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
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Crafting Materials</h1>
          <p className="text-muted-foreground mt-2">
            Manage crafting materials and tomes used in recipes
          </p>
        </div>
        <Button onClick={openCreateDialog} data-testid="button-add-crafting-material">
          <Plus className="h-4 w-4 mr-2" />
          Add Crafting Material
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Crafting Materials</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Thumbnail</TableHead>
                <TableHead>
                  <button onClick={() => toggleSort("name")} className="flex items-center hover:text-foreground transition-colors">
                    Name <SortIcon column="name" />
                  </button>
                </TableHead>
                <TableHead>
                  <button onClick={() => toggleSort("description")} className="flex items-center hover:text-foreground transition-colors">
                    Description <SortIcon column="description" />
                  </button>
                </TableHead>
                <TableHead>
                  <button onClick={() => toggleSort("type")} className="flex items-center hover:text-foreground transition-colors">
                    Type <SortIcon column="type" />
                  </button>
                </TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedMaterials.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    No crafting materials found. Create one to get started.
                  </TableCell>
                </TableRow>
              ) : (
                sortedMaterials.map((material) => {
                  const recipeName = getRecipeName(material.recipeId);
                  const isTome = !!material.recipeId;
                  const shResource = shResources.find(r => r.craftingMaterialId === material.id);
                  
                  return (
                    <TableRow key={material.id} data-testid={`row-material-${material.id}`}>
                      <TableCell>
                        {material.thumbnailId ? (
                          <LazyThumbnail
                            imageId={material.thumbnailId}
                            alt={material.name}
                            className="w-12 h-12 object-cover rounded"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-muted rounded flex items-center justify-center text-xs">
                            No image
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-medium" data-testid={`text-material-name-${material.id}`}>
                        <div className="flex items-center gap-2">
                          {material.name}
                          {isTome && <BookOpen className="h-4 w-4 text-primary" />}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-md truncate" data-testid={`text-material-description-${material.id}`}>
                        {material.description || "—"}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {isTome ? (
                            <Badge variant="secondary" data-testid={`badge-material-type-${material.id}`}>
                              Tome: {recipeName}
                            </Badge>
                          ) : (
                            <Badge variant="outline" data-testid={`badge-material-type-${material.id}`}>
                              Material
                            </Badge>
                          )}
                          {shResource && (
                            <Badge className="bg-amber-200 text-amber-900 text-xs" data-testid={`badge-material-stronghold-${material.id}`}>
                              Stronghold: {shResource.name}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => openInventoryDialog(material)}
                            data-testid={`button-add-inventory-material-${material.id}`}
                          >
                            <PackagePlus className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(material)}
                            data-testid={`button-edit-material-${material.id}`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(material.id)}
                            data-testid={`button-delete-material-${material.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>
              {editingMaterial ? "Edit Crafting Material" : "Create Crafting Material"}
            </DialogTitle>
            <DialogDescription>
              {editingMaterial 
                ? "Update crafting material details and thumbnail image" 
                : "Add a new crafting material with an optional thumbnail"}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSave)} className="space-y-4 overflow-y-auto flex-1">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter material name" data-testid="input-material-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-4">
                <div>
                  <Label className="text-base font-semibold">Upload New Thumbnail</Label>
                  <p className="text-sm text-muted-foreground mb-3">Upload a new image to use as thumbnail (will be added to Item category)</p>
                  <div className="space-y-3">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileChange}
                      data-testid="input-material-image-upload"
                    />
                    {uploadedImagePreview && (
                      <div className="space-y-2">
                        <img
                          src={uploadedImagePreview}
                          alt="Upload preview"
                          className="w-24 h-24 object-cover rounded border"
                        />
                        <Input
                          placeholder="Image name"
                          value={uploadedImageName}
                          onChange={(e) => setUploadedImageName(e.target.value)}
                          data-testid="input-uploaded-image-name"
                        />
                        <Button
                          type="button"
                          onClick={handleUploadImage}
                          disabled={uploadImageMutation.isPending}
                          size="sm"
                          data-testid="button-upload-image"
                        >
                          {uploadImageMutation.isPending ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Uploading...
                            </>
                          ) : (
                            <>
                              <Upload className="h-4 w-4 mr-2" />
                              Upload & Use
                            </>
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">Or choose existing</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Select Existing Thumbnail</Label>
                    <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                      <SelectTrigger className="w-[140px]" data-testid="select-image-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Item">Item</SelectItem>
                        <SelectItem value="Character">Character</SelectItem>
                        <SelectItem value="NPC">NPC</SelectItem>
                        <SelectItem value="Location">Location</SelectItem>
                        <SelectItem value="Faction">Faction</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <FormField
                    control={form.control}
                    name="thumbnailId"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <div className="grid grid-cols-4 gap-2 max-h-64 overflow-y-auto p-2 border rounded" data-testid="grid-thumbnail-selection">
                            <button
                              type="button"
                              onClick={() => field.onChange(null)}
                              className={`relative aspect-square rounded border-2 transition-colors ${
                                field.value === null
                                  ? "border-primary bg-primary/10"
                                  : "border-border hover:border-primary/50"
                              }`}
                              data-testid="button-no-thumbnail"
                            >
                              <div className="absolute inset-0 flex items-center justify-center text-xs font-medium">
                                None
                              </div>
                              {field.value === null && (
                                <div className="absolute top-1 right-1 bg-primary rounded-full p-0.5">
                                  <Check className="h-3 w-3 text-primary-foreground" />
                                </div>
                              )}
                            </button>
                            {filteredImages.map((image) => (
                              <button
                                key={image.id}
                                type="button"
                                onClick={() => field.onChange(image.id)}
                                className={`relative aspect-square rounded border-2 transition-colors overflow-hidden ${
                                  field.value === image.id
                                    ? "border-primary ring-2 ring-primary/20"
                                    : "border-border hover:border-primary/50"
                                }`}
                                data-testid={`button-thumbnail-${image.id}`}
                              >
                                <LazyThumbnail
                                  imageId={image.id}
                                  alt={image.name}
                                  className="w-full h-full object-cover"
                                />
                                {field.value === image.id && (
                                  <div className="absolute top-1 right-1 bg-primary rounded-full p-0.5">
                                    <Check className="h-3 w-3 text-primary-foreground" />
                                  </div>
                                )}
                                <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-white text-[10px] p-1 truncate">
                                  {image.name}
                                </div>
                              </button>
                            ))}
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="Enter material description"
                        rows={3}
                        data-testid="input-material-description"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="recipeId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Recipe (Optional - for Tomes)</FormLabel>
                    <FormControl>
                      <Select
                        value={field.value?.toString() || "none"}
                        onValueChange={(value) => field.onChange(value === "none" ? null : parseInt(value))}
                      >
                        <SelectTrigger data-testid="select-material-recipe">
                          <SelectValue placeholder="Select a recipe (makes this a Tome)" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Not a Tome</SelectItem>
                          {recipes.map((recipe) => (
                            <SelectItem key={recipe.id} value={recipe.id.toString()}>
                              {recipe.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormDescription>
                      If a recipe is selected, this material becomes a Tome that teaches the recipe
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetAndCloseDialog}
                  data-testid="button-cancel-material"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save-material"
                >
                  {createMutation.isPending || updateMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={inventoryDialogOpen} onOpenChange={setInventoryDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add to My Inventory</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground mb-2">
                Adding: <span className="font-medium text-foreground">{materialToAdd?.name}</span>
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                data-testid="input-inventory-quantity"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setInventoryDialogOpen(false)}
              data-testid="button-cancel-inventory"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleAddToInventory}
              disabled={addToInventoryMutation.isPending}
              data-testid="button-confirm-add-inventory"
            >
              {addToInventoryMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                "Add to Inventory"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
