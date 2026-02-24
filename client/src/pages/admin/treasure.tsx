import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, Edit, Loader2, PackagePlus, Upload, Check, ArrowUpDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Treasure, TreasureSet, Image } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const RARITY_OPTIONS = [
  { value: "common", label: "Common", color: "text-gray-400", borderColor: "border-gray-400" },
  { value: "uncommon", label: "Uncommon", color: "text-green-600", borderColor: "border-green-500" },
  { value: "rare", label: "Rare", color: "text-blue-500", borderColor: "border-blue-500" },
  { value: "epic", label: "Epic", color: "text-purple-500", borderColor: "border-purple-500" },
  { value: "legendary", label: "Legendary", color: "text-yellow-500", borderColor: "border-yellow-500" },
  { value: "radiant", label: "Radiant", color: "text-red-500", borderColor: "border-red-500" },
] as const;

const treasureFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  thumbnailId: z.number().nullable().optional(),
  description: z.string().optional(),
  setId: z.number().nullable().optional(),
  rarity: z.enum(["common", "uncommon", "rare", "epic", "legendary", "radiant"]).default("common"),
  any: z.boolean().default(true),
});

type TreasureFormValues = z.infer<typeof treasureFormSchema>;

const treasureSetFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  thumbnailId: z.number().nullable().optional(),
  description: z.string().optional(),
});

type TreasureSetFormValues = z.infer<typeof treasureSetFormSchema>;

export function AdminTreasure() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTreasure, setEditingTreasure] = useState<Treasure | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("Item");
  const [inventoryDialogOpen, setInventoryDialogOpen] = useState(false);
  const [treasureToAdd, setTreasureToAdd] = useState<Treasure | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [uploadedImagePreview, setUploadedImagePreview] = useState<string | null>(null);
  const [uploadedImageName, setUploadedImageName] = useState<string>("");
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [treasureToDelete, setTreasureToDelete] = useState<Treasure | null>(null);
  
  // Treasure Set state
  const [treasureSetDialogOpen, setTreasureSetDialogOpen] = useState(false);
  const [editingSet, setEditingSet] = useState<TreasureSet | null>(null);
  const [treasureSetToDelete, setTreasureSetToDelete] = useState<TreasureSet | null>(null);
  const [deleteSetConfirmOpen, setDeleteSetConfirmOpen] = useState(false);
  const [treasureSetCategoryFilter, setTreasureSetCategoryFilter] = useState<string>("Item");
  const [treasureSetImagePreview, setTreasureSetImagePreview] = useState<string | null>(null);
  const [treasureSetImageName, setTreasureSetImageName] = useState<string>("");

  // Sorting state for treasure items
  const [sortBy, setSortBy] = useState<"name" | "description" | "set" | "rarity" | "any">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  // Rarity order for sorting (low to high)
  const RARITY_ORDER = ["common", "uncommon", "rare", "epic", "legendary", "radiant"];

  const form = useForm<TreasureFormValues>({
    resolver: zodResolver(treasureFormSchema),
    defaultValues: {
      name: "",
      thumbnailId: null,
      description: "",
      setId: null,
      rarity: "common",
    },
  });

  const setForm = useForm<TreasureSetFormValues>({
    resolver: zodResolver(treasureSetFormSchema),
    defaultValues: {
      name: "",
      thumbnailId: null,
      description: "",
    },
  });

  // Fetch all treasure items
  const { data: treasureItems = [], isLoading } = useQuery<Treasure[]>({
    queryKey: ["/api/treasure"],
  });

  // Fetch all treasure sets
  const { data: treasureSets = [] } = useQuery<TreasureSet[]>({
    queryKey: ["/api/treasure-sets"],
  });

  // Fetch all images for thumbnail selection
  const { data: images = [] } = useQuery<Image[]>({
    queryKey: ["/api/images"],
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: TreasureFormValues) =>
      apiRequest("POST", "/api/treasure", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/treasure"] });
      toast({ title: "Success", description: "Treasure created successfully" });
      resetAndCloseDialog();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create treasure", variant: "destructive" });
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data: { id: number } & TreasureFormValues) =>
      apiRequest("PATCH", `/api/treasure/${data.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/treasure"] });
      toast({ title: "Success", description: "Treasure updated successfully" });
      resetAndCloseDialog();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update treasure", variant: "destructive" });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => apiRequest("DELETE", `/api/treasure/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/treasure"] });
      toast({ title: "Success", description: "Treasure deleted successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete treasure", variant: "destructive" });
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
      setTreasureToAdd(null);
      setQuantity(1);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add to inventory", variant: "destructive" });
    },
  });

  // Upload image mutation
  const uploadImageMutation = useMutation({
    mutationFn: async (data: { name: string; imageData: string; category: string; description?: string }) =>
      apiRequest("POST", "/api/images", data),
    onSuccess: (newImage: Image) => {
      queryClient.invalidateQueries({ queryKey: ["/api/images"] });
      toast({ title: "Success", description: "Image uploaded successfully" });
      form.setValue("thumbnailId", newImage.id);
      setUploadedImagePreview(null);
      setUploadedImageName("");
      setSelectedCategory("Item"); // Auto-switch to Item category to show the new image
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to upload image", variant: "destructive" });
    },
  });

  // Treasure Set Mutations
  const createSetMutation = useMutation({
    mutationFn: async (data: TreasureSetFormValues) =>
      apiRequest("POST", "/api/treasure-sets", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/treasure-sets"] });
      toast({ title: "Success", description: "Treasure set created successfully" });
      resetAndCloseSetDialog();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create treasure set", variant: "destructive" });
    },
  });

  const updateSetMutation = useMutation({
    mutationFn: async (data: { id: number } & TreasureSetFormValues) =>
      apiRequest("PATCH", `/api/treasure-sets/${data.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/treasure-sets"] });
      toast({ title: "Success", description: "Treasure set updated successfully" });
      resetAndCloseSetDialog();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update treasure set", variant: "destructive" });
    },
  });

  const deleteSetMutation = useMutation({
    mutationFn: async (id: number) => apiRequest("DELETE", `/api/treasure-sets/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/treasure-sets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/treasure"] }); // Refresh treasure items too
      toast({ title: "Success", description: "Treasure set deleted successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete treasure set", variant: "destructive" });
    },
  });

  // Treasure Set upload image mutation
  const uploadSetImageMutation = useMutation({
    mutationFn: async (data: { name: string; imageData: string; category: string; description?: string }) =>
      apiRequest("POST", "/api/images", data),
    onSuccess: (newImage: Image) => {
      queryClient.invalidateQueries({ queryKey: ["/api/images"] });
      toast({ title: "Success", description: "Image uploaded successfully" });
      setForm.setValue("thumbnailId", newImage.id);
      setTreasureSetImagePreview(null);
      setTreasureSetImageName("");
      setTreasureSetCategoryFilter("Item");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to upload image", variant: "destructive" });
    },
  });

  const openCreateDialog = () => {
    setEditingTreasure(null);
    form.reset({
      name: "",
      thumbnailId: null,
      description: "",
      setId: null,
      rarity: "common",
      any: true,
    });
    setDialogOpen(true);
  };

  const openEditDialog = (treasure: Treasure) => {
    setEditingTreasure(treasure);
    form.reset({
      name: treasure.name,
      thumbnailId: treasure.thumbnailId,
      description: treasure.description || "",
      setId: treasure.setId,
      rarity: treasure.rarity || "common",
      any: treasure.any !== false,
    });
    setDialogOpen(true);
  };

  const resetAndCloseDialog = () => {
    setDialogOpen(false);
    setEditingTreasure(null);
    form.reset();
  };

  const handleSave = (data: TreasureFormValues) => {
    if (editingTreasure) {
      updateMutation.mutate({ id: editingTreasure.id, ...data });
    } else {
      createMutation.mutate(data);
    }
  };

  const openDeleteConfirmation = (treasure: Treasure) => {
    setTreasureToDelete(treasure);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = () => {
    if (treasureToDelete) {
      deleteMutation.mutate(treasureToDelete.id);
      setDeleteConfirmOpen(false);
      setTreasureToDelete(null);
    }
  };

  const openInventoryDialog = (treasure: Treasure) => {
    setTreasureToAdd(treasure);
    setQuantity(1);
    setInventoryDialogOpen(true);
  };

  const handleAddToInventory = () => {
    if (treasureToAdd) {
      addToInventoryMutation.mutate({
        itemType: "treasure",
        itemId: treasureToAdd.id,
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
      setUploadedImageName(file.name.replace(/\.[^/.]+$/, "")); // Remove file extension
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
      description: "Treasure thumbnail",
    });
  };

  const filteredImages = images.filter((img) => img.category === selectedCategory);

  const getThumbnailUrl = (thumbnailId: number | null) => {
    if (!thumbnailId) return null;
    const image = images.find((img) => img.id === thumbnailId);
    return image?.imageData || null;
  };

  // Treasure Set Handlers
  const openCreateSetDialog = () => {
    setEditingSet(null);
    setForm.reset({
      name: "",
      thumbnailId: null,
      description: "",
    });
    setTreasureSetDialogOpen(true);
  };

  const openEditSetDialog = (treasureSet: TreasureSet) => {
    setEditingSet(treasureSet);
    setForm.reset({
      name: treasureSet.name,
      thumbnailId: treasureSet.thumbnailId,
      description: treasureSet.description || "",
    });
    setTreasureSetDialogOpen(true);
  };

  const resetAndCloseSetDialog = () => {
    setTreasureSetDialogOpen(false);
    setEditingSet(null);
    setForm.reset();
  };

  const handleSetSave = (data: TreasureSetFormValues) => {
    if (editingSet) {
      updateSetMutation.mutate({ id: editingSet.id, ...data });
    } else {
      createSetMutation.mutate(data);
    }
  };

  const openSetDeleteConfirmation = (treasureSet: TreasureSet) => {
    setTreasureSetToDelete(treasureSet);
    setDeleteSetConfirmOpen(true);
  };

  const handleConfirmSetDelete = () => {
    if (treasureSetToDelete) {
      deleteSetMutation.mutate(treasureSetToDelete.id);
      setDeleteSetConfirmOpen(false);
      setTreasureSetToDelete(null);
    }
  };

  const handleSetImageFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      setTreasureSetImagePreview(base64String);
      setTreasureSetImageName(file.name.replace(/\.[^/.]+$/, ""));
    };
    reader.readAsDataURL(file);
  };

  const handleUploadSetImage = () => {
    if (!treasureSetImagePreview || !treasureSetImageName.trim()) {
      toast({ 
        title: "Error", 
        description: "Please select an image and provide a name", 
        variant: "destructive" 
      });
      return;
    }

    uploadSetImageMutation.mutate({
      name: treasureSetImageName,
      imageData: treasureSetImagePreview,
      category: "Item",
      description: "Treasure set thumbnail",
    });
  };

  const filteredSetImages = images.filter((img) => img.category === treasureSetCategoryFilter);

  // Helper to get set name by setId
  const getSetName = (setId: number | null) => {
    if (!setId) return "—";
    const set = treasureSets.find((s) => s.id === setId);
    return set?.name || "—";
  };

  // Handle sorting
  const handleSort = (column: "name" | "description" | "set" | "rarity" | "any") => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder("asc");
    }
  };

  // Sort treasure items
  const sortedTreasureItems = [...treasureItems].sort((a, b) => {
    if (sortBy === "rarity") {
      const indexA = RARITY_ORDER.indexOf(a.rarity || "common");
      const indexB = RARITY_ORDER.indexOf(b.rarity || "common");
      return sortOrder === "asc" ? indexA - indexB : indexB - indexA;
    }

    if (sortBy === "any") {
      const valA = a.any !== false ? 1 : 0;
      const valB = b.any !== false ? 1 : 0;
      return sortOrder === "asc" ? valB - valA : valA - valB;
    }

    let compareA: string;
    let compareB: string;

    if (sortBy === "name") {
      compareA = a.name.toLowerCase();
      compareB = b.name.toLowerCase();
    } else if (sortBy === "description") {
      compareA = (a.description || "").toLowerCase();
      compareB = (b.description || "").toLowerCase();
    } else {
      compareA = getSetName(a.setId).toLowerCase();
      compareB = getSetName(b.setId).toLowerCase();
    }

    if (compareA < compareB) return sortOrder === "asc" ? -1 : 1;
    if (compareA > compareB) return sortOrder === "asc" ? 1 : -1;
    return 0;
  });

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
          <h1 className="text-3xl font-bold">Treasure</h1>
          <p className="text-muted-foreground mt-2">
            Manage treasure items that can be collected and found in the game
          </p>
        </div>
        <Button onClick={openCreateDialog} data-testid="button-add-treasure">
          <Plus className="h-4 w-4 mr-2" />
          Add Treasure
        </Button>
      </div>

      {/* Treasure Sets Section */}
      <Card className="mb-8">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Treasure Sets</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Organize treasure items into thematic sets
              </p>
            </div>
            <Button onClick={openCreateSetDialog} size="sm" data-testid="button-add-treasure-set">
              <Plus className="h-4 w-4 mr-2" />
              Add Set
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Thumbnail</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {treasureSets.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    No treasure sets found. Create one to organize your treasure items.
                  </TableCell>
                </TableRow>
              ) : (
                treasureSets.map((set) => {
                  const thumbnailUrl = getThumbnailUrl(set.thumbnailId);
                  return (
                    <TableRow key={set.id} data-testid={`row-treasure-set-${set.id}`}>
                      <TableCell>
                        {thumbnailUrl ? (
                          <img
                            src={thumbnailUrl}
                            alt={set.name}
                            className="w-12 h-12 object-cover rounded"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-muted rounded flex items-center justify-center text-xs">
                            No image
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-medium" data-testid={`text-set-name-${set.id}`}>
                        {set.name}
                      </TableCell>
                      <TableCell className="max-w-md truncate" data-testid={`text-set-description-${set.id}`}>
                        {set.description || "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditSetDialog(set)}
                            data-testid={`button-edit-set-${set.id}`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => openSetDeleteConfirmation(set)}
                            data-testid={`button-delete-set-${set.id}`}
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

      <Card>
        <CardHeader>
          <CardTitle>All Treasure Items</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Thumbnail</TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort("name")}
                  data-testid="header-sort-name"
                >
                  <div className="flex items-center gap-2">
                    Name
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort("rarity")}
                  data-testid="header-sort-rarity"
                >
                  <div className="flex items-center gap-2">
                    Rarity
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort("description")}
                  data-testid="header-sort-description"
                >
                  <div className="flex items-center gap-2">
                    Description
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort("set")}
                  data-testid="header-sort-set"
                >
                  <div className="flex items-center gap-2">
                    Set
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleSort("any")}
                  data-testid="header-sort-any"
                >
                  <div className="flex items-center gap-2">
                    Any
                    <ArrowUpDown className="h-4 w-4" />
                  </div>
                </TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedTreasureItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    No treasure items found. Create one to get started.
                  </TableCell>
                </TableRow>
              ) : (
                sortedTreasureItems.map((treasure) => {
                  const thumbnailUrl = getThumbnailUrl(treasure.thumbnailId);
                  const rarityOption = RARITY_OPTIONS.find(r => r.value === treasure.rarity) || RARITY_OPTIONS[0];
                  return (
                    <TableRow key={treasure.id} data-testid={`row-treasure-${treasure.id}`}>
                      <TableCell>
                        {thumbnailUrl ? (
                          <img
                            src={thumbnailUrl}
                            alt={treasure.name}
                            className={`w-12 h-12 object-cover rounded border-2 ${rarityOption.borderColor}`}
                          />
                        ) : (
                          <div className={`w-12 h-12 bg-muted rounded flex items-center justify-center text-xs border-2 ${rarityOption.borderColor}`}>
                            No image
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-medium" data-testid={`text-treasure-name-${treasure.id}`}>
                        {treasure.name}
                      </TableCell>
                      <TableCell data-testid={`text-treasure-rarity-${treasure.id}`}>
                        <span className={`font-medium ${rarityOption.color}`}>{rarityOption.label}</span>
                      </TableCell>
                      <TableCell className="max-w-md truncate" data-testid={`text-treasure-description-${treasure.id}`}>
                        {treasure.description || "—"}
                      </TableCell>
                      <TableCell data-testid={`text-treasure-set-${treasure.id}`}>
                        {getSetName(treasure.setId)}
                      </TableCell>
                      <TableCell data-testid={`text-treasure-any-${treasure.id}`}>
                        <span className={`text-xs font-medium px-2 py-1 rounded ${
                          treasure.any !== false
                            ? "bg-green-900/30 text-green-400 border border-green-700"
                            : "bg-red-900/30 text-red-400 border border-red-700"
                        }`}>
                          {treasure.any !== false ? "Yes" : "No"}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => openInventoryDialog(treasure)}
                            data-testid={`button-add-inventory-treasure-${treasure.id}`}
                          >
                            <PackagePlus className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(treasure)}
                            data-testid={`button-edit-treasure-${treasure.id}`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => openDeleteConfirmation(treasure)}
                            data-testid={`button-delete-treasure-${treasure.id}`}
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
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingTreasure ? "Edit Treasure" : "Create Treasure"}
            </DialogTitle>
            <DialogDescription>
              {editingTreasure 
                ? "Update treasure details and thumbnail image" 
                : "Add a new treasure item with an optional thumbnail"}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSave)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter treasure name" data-testid="input-treasure-name" />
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
                      data-testid="input-treasure-image-upload"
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
                                <img
                                  src={image.imageData}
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
                        placeholder="Enter treasure description"
                        rows={3}
                        data-testid="input-treasure-description"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="rarity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rarity</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-treasure-rarity">
                          <SelectValue placeholder="Select rarity" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {RARITY_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            <span className={option.color}>{option.label}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="setId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Treasure Set (Optional)</FormLabel>
                    <Select
                      value={field.value?.toString() || ""}
                      onValueChange={(value) => field.onChange(value ? parseInt(value) : null)}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-treasure-set">
                          <SelectValue placeholder="Select a set" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="0">None</SelectItem>
                        {treasureSets.map((set) => (
                          <SelectItem key={set.id} value={set.id.toString()}>
                            {set.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="any"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Any</FormLabel>
                    <Select
                      value={field.value ? "yes" : "no"}
                      onValueChange={(value) => field.onChange(value === "yes")}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-treasure-any">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="yes">Yes</SelectItem>
                        <SelectItem value="no">No</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground mt-1">
                      If Yes, this treasure is included in random rolls and distributions. If No, it can only be given as a specific reward or loot table drop.
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetAndCloseDialog}
                  data-testid="button-cancel-treasure"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save-treasure"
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
            <DialogDescription>
              Add this treasure item to your personal inventory
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground mb-2">
                Adding: <span className="font-medium text-foreground">{treasureToAdd?.name}</span>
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

      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent data-testid="alert-delete-treasure">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Treasure Item</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{treasureToDelete?.name}"?
              <br /><br />
              <span className="font-semibold text-destructive">
                Warning: This will permanently remove this item from all player inventories who currently own it.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel 
              disabled={deleteMutation.isPending}
              data-testid="button-cancel-delete"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete Treasure"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Treasure Set Dialog */}
      <Dialog open={treasureSetDialogOpen} onOpenChange={setTreasureSetDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingSet ? "Edit Treasure Set" : "Create Treasure Set"}
            </DialogTitle>
            <DialogDescription>
              {editingSet 
                ? "Update treasure set details and thumbnail" 
                : "Create a new set to organize treasure items"}
            </DialogDescription>
          </DialogHeader>

          <Form {...setForm}>
            <form onSubmit={setForm.handleSubmit(handleSetSave)} className="space-y-4">
              <FormField
                control={setForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter set name" data-testid="input-set-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={setForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} placeholder="Enter set description" data-testid="input-set-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-4">
                <div>
                  <Label className="text-base font-semibold">Upload New Thumbnail</Label>
                  <p className="text-sm text-muted-foreground mb-3">Upload a new image</p>
                  <div className="space-y-3">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handleSetImageFileChange}
                      data-testid="input-set-image-upload"
                    />
                    {treasureSetImagePreview && (
                      <div className="space-y-2">
                        <img
                          src={treasureSetImagePreview}
                          alt="Upload preview"
                          className="w-24 h-24 object-cover rounded border"
                        />
                        <Input
                          placeholder="Image name"
                          value={treasureSetImageName}
                          onChange={(e) => setTreasureSetImageName(e.target.value)}
                          data-testid="input-uploaded-set-image-name"
                        />
                        <Button
                          type="button"
                          onClick={handleUploadSetImage}
                          disabled={uploadSetImageMutation.isPending}
                          data-testid="button-upload-set-image"
                        >
                          {uploadSetImageMutation.isPending ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Uploading...
                            </>
                          ) : (
                            <>
                              <Upload className="h-4 w-4 mr-2" />
                              Upload Image
                            </>
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>

                <FormField
                  control={setForm.control}
                  name="thumbnailId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Or Select Existing Thumbnail</FormLabel>
                      <Select
                        value={field.value?.toString() || ""}
                        onValueChange={(value) => field.onChange(value ? parseInt(value) : null)}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-set-thumbnail">
                            <SelectValue placeholder="Select a thumbnail" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="0">None</SelectItem>
                          {filteredSetImages.map((img) => (
                            <SelectItem key={img.id} value={img.id.toString()}>
                              <div className="flex items-center gap-2">
                                <img
                                  src={img.imageData}
                                  alt={img.name}
                                  className="w-6 h-6 object-cover rounded"
                                />
                                <span>{img.name}</span>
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

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetAndCloseSetDialog}
                  data-testid="button-cancel-set"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createSetMutation.isPending || updateSetMutation.isPending}
                  data-testid="button-save-set"
                >
                  {(createSetMutation.isPending || updateSetMutation.isPending) ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Set"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Treasure Set Delete Confirmation */}
      <AlertDialog open={deleteSetConfirmOpen} onOpenChange={setDeleteSetConfirmOpen}>
        <AlertDialogContent data-testid="alert-delete-set">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Treasure Set</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{treasureSetToDelete?.name}"?
              <br /><br />
              This will not delete the treasure items in this set, but they will no longer be organized under this set.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel 
              disabled={deleteSetMutation.isPending}
              data-testid="button-cancel-delete-set"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmSetDelete}
              disabled={deleteSetMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete-set"
            >
              {deleteSetMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete Set"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
