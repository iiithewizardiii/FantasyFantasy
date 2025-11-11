import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, Edit, Loader2, PackagePlus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Treasure, Image } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const treasureFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  thumbnailId: z.number().nullable().optional(),
  description: z.string().optional(),
});

type TreasureFormValues = z.infer<typeof treasureFormSchema>;

export function AdminTreasure() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTreasure, setEditingTreasure] = useState<Treasure | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("Item");
  const [inventoryDialogOpen, setInventoryDialogOpen] = useState(false);
  const [treasureToAdd, setTreasureToAdd] = useState<Treasure | null>(null);
  const [quantity, setQuantity] = useState<number>(1);

  const form = useForm<TreasureFormValues>({
    resolver: zodResolver(treasureFormSchema),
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

  const openCreateDialog = () => {
    setEditingTreasure(null);
    form.reset({
      name: "",
      thumbnailId: null,
      description: "",
    });
    setDialogOpen(true);
  };

  const openEditDialog = (treasure: Treasure) => {
    setEditingTreasure(treasure);
    form.reset({
      name: treasure.name,
      thumbnailId: treasure.thumbnailId,
      description: treasure.description || "",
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

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this treasure item?")) {
      deleteMutation.mutate(id);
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

  const filteredImages = images.filter((img) => img.category === selectedCategory);

  const getThumbnailUrl = (thumbnailId: number | null) => {
    if (!thumbnailId) return null;
    const image = images.find((img) => img.id === thumbnailId);
    return image?.imageData || null;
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

      <Card>
        <CardHeader>
          <CardTitle>All Treasure Items</CardTitle>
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
              {treasureItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    No treasure items found. Create one to get started.
                  </TableCell>
                </TableRow>
              ) : (
                treasureItems.map((treasure) => {
                  const thumbnailUrl = getThumbnailUrl(treasure.thumbnailId);
                  return (
                    <TableRow key={treasure.id} data-testid={`row-treasure-${treasure.id}`}>
                      <TableCell>
                        {thumbnailUrl ? (
                          <img
                            src={thumbnailUrl}
                            alt={treasure.name}
                            className="w-12 h-12 object-cover rounded"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-muted rounded flex items-center justify-center text-xs">
                            No image
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-medium" data-testid={`text-treasure-name-${treasure.id}`}>
                        {treasure.name}
                      </TableCell>
                      <TableCell className="max-w-md truncate" data-testid={`text-treasure-description-${treasure.id}`}>
                        {treasure.description || "—"}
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
                            onClick={() => handleDelete(treasure.id)}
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

              <div className="space-y-2">
                <Label>Thumbnail Category Filter</Label>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger data-testid="select-image-category">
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
                    <FormLabel>Thumbnail</FormLabel>
                    <FormControl>
                      <Select
                        value={field.value?.toString() || "none"}
                        onValueChange={(value) => field.onChange(value === "none" ? null : parseInt(value))}
                      >
                        <SelectTrigger data-testid="select-treasure-thumbnail">
                          <SelectValue placeholder="Select an image" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No thumbnail</SelectItem>
                          {filteredImages.map((image) => (
                            <SelectItem key={image.id} value={image.id.toString()}>
                              {image.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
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
    </div>
  );
}
