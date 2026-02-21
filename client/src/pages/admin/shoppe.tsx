import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { ShoppingBag, Save, Coins, Sparkles, Package, Plus, Trash2, GripVertical } from "lucide-react";
import type { LootTable, Reward, ShoppeSettings, ShoppeProduct } from "@shared/schema";
import { ImageSelector } from "@/components/ImageSelector";

type ProductType = 'reward' | 'loot_table';
type CurrencyType = 'gold' | 'element';

interface EditingProduct {
  id?: number;
  label: string;
  type: ProductType;
  rewardId: number | null;
  lootTableId: number | null;
  price: number;
  currency: CurrencyType;
  isActive: boolean;
  sortOrder: number;
}

export default function AdminShoppe() {
  const { toast } = useToast();
  const [editingProduct, setEditingProduct] = useState<EditingProduct | null>(null);

  const { data: settings, isLoading: settingsLoading } = useQuery<ShoppeSettings>({
    queryKey: ["/api/shoppe/settings"],
  });

  const { data: products = [], isLoading: productsLoading } = useQuery<ShoppeProduct[]>({
    queryKey: ["/api/shoppe/products"],
  });

  const { data: lootTables } = useQuery<LootTable[]>({
    queryKey: ["/api/loot-tables"],
  });

  const { data: rewards } = useQuery<Reward[]>({
    queryKey: ["/api/rewards"],
  });

  const [shoppeImageId, setShoppeImageId] = useState<number | null>(null);

  useEffect(() => {
    if (settings) {
      setShoppeImageId(settings.shoppeImageId);
    }
  }, [settings]);

  const updateSettingsMutation = useMutation({
    mutationFn: async (data: Partial<ShoppeSettings>) => {
      const response = await apiRequest("PUT", "/api/shoppe/settings", data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shoppe/settings"] });
      toast({ title: "Settings Saved", description: "Background image updated." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to save settings", variant: "destructive" });
    },
  });

  const createProductMutation = useMutation({
    mutationFn: async (data: Omit<EditingProduct, 'id'>) => {
      const response = await apiRequest("POST", "/api/shoppe/products", data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shoppe/products"] });
      setEditingProduct(null);
      toast({ title: "Product Created", description: "New product added to The Shoppe." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to create product", variant: "destructive" });
    },
  });

  const updateProductMutation = useMutation({
    mutationFn: async ({ id, ...data }: EditingProduct & { id: number }) => {
      const response = await apiRequest("PUT", `/api/shoppe/products/${id}`, data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shoppe/products"] });
      setEditingProduct(null);
      toast({ title: "Product Updated", description: "Product has been updated." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to update product", variant: "destructive" });
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/shoppe/products/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shoppe/products"] });
      toast({ title: "Product Deleted", description: "Product has been removed." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to delete product", variant: "destructive" });
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      const response = await apiRequest("PUT", `/api/shoppe/products/${id}`, { isActive });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shoppe/products"] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to toggle product", variant: "destructive" });
    },
  });

  const handleSaveProduct = () => {
    if (!editingProduct) return;
    if (editingProduct.id) {
      updateProductMutation.mutate(editingProduct as EditingProduct & { id: number });
    } else {
      const { id, ...data } = editingProduct;
      createProductMutation.mutate(data);
    }
  };

  const startNewProduct = () => {
    setEditingProduct({
      label: '',
      type: 'loot_table',
      rewardId: null,
      lootTableId: null,
      price: 10,
      currency: 'gold',
      isActive: true,
      sortOrder: products.length,
    });
  };

  const startEditProduct = (product: ShoppeProduct) => {
    setEditingProduct({
      id: product.id,
      label: product.label,
      type: product.type as ProductType,
      rewardId: product.rewardId,
      lootTableId: product.lootTableId,
      price: product.price,
      currency: product.currency as CurrencyType,
      isActive: product.isActive,
      sortOrder: product.sortOrder,
    });
  };

  const getProductSource = (product: ShoppeProduct) => {
    if (product.type === 'loot_table' && product.lootTableId) {
      const lt = lootTables?.find(t => t.id === product.lootTableId);
      return lt ? `Loot Table: ${lt.name}` : 'Loot Table (deleted)';
    }
    if (product.type === 'reward' && product.rewardId) {
      const r = rewards?.find(r => r.id === product.rewardId);
      return r ? `Reward: ${r.name}` : 'Reward (deleted)';
    }
    return 'Not configured';
  };

  if (settingsLoading || productsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ShoppingBag className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold font-medieval">The Shoppe</h1>
            <p className="text-muted-foreground">Configure in-game store products and pricing</p>
          </div>
        </div>
        <Button onClick={startNewProduct} disabled={!!editingProduct}>
          <Plus className="h-4 w-4 mr-2" />
          Add Product
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Shoppe Background Image</CardTitle>
          <CardDescription>Select a background image for the Shoppe tab on the Dashboard</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ImageSelector
            value={shoppeImageId ? `imageref:${shoppeImageId}` : null}
            onChange={(value) => {
              if (value?.startsWith('imageref:')) {
                setShoppeImageId(parseInt(value.split(':')[1]));
              } else {
                setShoppeImageId(null);
              }
            }}
            category="Background"
            useImageRef={true}
          />
          <Button
            size="sm"
            onClick={() => updateSettingsMutation.mutate({ shoppeImageId })}
            disabled={updateSettingsMutation.isPending}
          >
            <Save className="h-4 w-4 mr-2" />
            {updateSettingsMutation.isPending ? "Saving..." : "Save Background"}
          </Button>
        </CardContent>
      </Card>

      {editingProduct && (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-amber-500" />
              {editingProduct.id ? 'Edit Product' : 'New Product'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Display Label</Label>
                <Input
                  value={editingProduct.label}
                  onChange={(e) => setEditingProduct({ ...editingProduct, label: e.target.value })}
                  placeholder="Product name shown to players"
                />
              </div>
              <div className="space-y-2">
                <Label>Product Type</Label>
                <Select
                  value={editingProduct.type}
                  onValueChange={(value: ProductType) => setEditingProduct({
                    ...editingProduct,
                    type: value,
                    rewardId: value === 'loot_table' ? null : editingProduct.rewardId,
                    lootTableId: value === 'reward' ? null : editingProduct.lootTableId,
                  })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="loot_table">Loot Table (Random)</SelectItem>
                    <SelectItem value="reward">Reward (Specific)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {editingProduct.type === 'loot_table' ? (
                <div className="space-y-2">
                  <Label>Loot Table</Label>
                  <Select
                    value={editingProduct.lootTableId?.toString() || "none"}
                    onValueChange={(value) => setEditingProduct({
                      ...editingProduct,
                      lootTableId: value === "none" ? null : parseInt(value),
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select loot table" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {lootTables?.map((table) => (
                        <SelectItem key={table.id} value={table.id.toString()}>
                          {table.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label>Reward</Label>
                  <Select
                    value={editingProduct.rewardId?.toString() || "none"}
                    onValueChange={(value) => setEditingProduct({
                      ...editingProduct,
                      rewardId: value === "none" ? null : parseInt(value),
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select reward" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {rewards?.map((reward) => (
                        <SelectItem key={reward.id} value={reward.id.toString()}>
                          {reward.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Price</Label>
                  <Input
                    type="number"
                    min={1}
                    value={editingProduct.price}
                    onChange={(e) => setEditingProduct({ ...editingProduct, price: parseInt(e.target.value) || 1 })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Currency</Label>
                  <Select
                    value={editingProduct.currency}
                    onValueChange={(value: CurrencyType) => setEditingProduct({ ...editingProduct, currency: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gold">
                        <div className="flex items-center gap-2">
                          <Coins className="h-4 w-4 text-yellow-500" />
                          Gold
                        </div>
                      </SelectItem>
                      <SelectItem value="element">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4 text-purple-500" />
                          Element
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Sort Order</Label>
                <Input
                  type="number"
                  min={0}
                  value={editingProduct.sortOrder}
                  onChange={(e) => setEditingProduct({ ...editingProduct, sortOrder: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="flex items-center gap-3 pt-6">
                <Switch
                  checked={editingProduct.isActive}
                  onCheckedChange={(checked) => setEditingProduct({ ...editingProduct, isActive: checked })}
                />
                <Label>{editingProduct.isActive ? 'Active (visible to players)' : 'Inactive (hidden from players)'}</Label>
              </div>
            </div>

            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setEditingProduct(null)}>Cancel</Button>
              <Button
                onClick={handleSaveProduct}
                disabled={createProductMutation.isPending || updateProductMutation.isPending || !editingProduct.label}
              >
                <Save className="h-4 w-4 mr-2" />
                {editingProduct.id ? 'Update Product' : 'Create Product'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Products ({products.length})</CardTitle>
          <CardDescription>Manage your Shoppe inventory. Toggle products on/off without deleting them.</CardDescription>
        </CardHeader>
        <CardContent>
          {products.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Package className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>No products yet. Click "Add Product" to create one.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {products.map((product) => (
                <div
                  key={product.id}
                  className={`flex items-center gap-4 p-4 rounded-lg border ${product.isActive ? 'bg-card' : 'bg-muted/50 opacity-70'}`}
                >
                  <GripVertical className="h-5 w-5 text-muted-foreground shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold truncate">{product.label || 'Untitled'}</span>
                      {!product.isActive && (
                        <span className="text-xs px-2 py-0.5 rounded bg-zinc-700 text-zinc-300">Inactive</span>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">{getProductSource(product)}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {product.currency === 'gold' ? (
                      <Coins className="h-4 w-4 text-yellow-500" />
                    ) : (
                      <Sparkles className="h-4 w-4 text-purple-500" />
                    )}
                    <span className={`font-semibold ${product.currency === 'gold' ? 'text-yellow-400' : 'text-purple-400'}`}>
                      {product.price}
                    </span>
                  </div>
                  <Switch
                    checked={product.isActive}
                    onCheckedChange={(checked) => toggleActiveMutation.mutate({ id: product.id, isActive: checked })}
                  />
                  <Button size="sm" variant="outline" onClick={() => startEditProduct(product)}>
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      if (confirm('Delete this product?')) {
                        deleteProductMutation.mutate(product.id);
                      }
                    }}
                    disabled={deleteProductMutation.isPending}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
