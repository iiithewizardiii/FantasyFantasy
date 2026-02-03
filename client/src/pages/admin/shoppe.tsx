import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { ShoppingBag, Save, Coins, Sparkles, Package } from "lucide-react";
import type { LootTable, Reward, ShoppeSettings } from "@shared/schema";
import { ImageSelector } from "@/components/ImageSelector";

type ProductType = 'reward' | 'loot_table';
type CurrencyType = 'gold' | 'element';

interface ProductConfig {
  type: ProductType;
  rewardId: number | null;
  lootTableId: number | null;
  price: number;
  currency: CurrencyType;
  label: string;
}

export default function AdminShoppe() {
  const { toast } = useToast();
  
  const { data: settings, isLoading } = useQuery<ShoppeSettings>({
    queryKey: ["/api/shoppe/settings"],
  });
  
  const { data: lootTables } = useQuery<LootTable[]>({
    queryKey: ["/api/loot-tables"],
  });
  
  const { data: rewards } = useQuery<Reward[]>({
    queryKey: ["/api/rewards"],
  });

  const [shoppeImageId, setShoppeImageId] = useState<number | null>(null);
  const [products, setProducts] = useState<ProductConfig[]>([
    { type: 'loot_table', rewardId: null, lootTableId: null, price: 10, currency: 'gold', label: 'Product 1' },
    { type: 'loot_table', rewardId: null, lootTableId: null, price: 10, currency: 'gold', label: 'Product 2' },
    { type: 'loot_table', rewardId: null, lootTableId: null, price: 10, currency: 'gold', label: 'Product 3' },
    { type: 'loot_table', rewardId: null, lootTableId: null, price: 10, currency: 'gold', label: 'Product 4' },
    { type: 'loot_table', rewardId: null, lootTableId: null, price: 10, currency: 'gold', label: 'Product 5' },
  ]);
  const [hasInitialized, setHasInitialized] = useState(false);

  useEffect(() => {
    if (settings && !hasInitialized) {
      setShoppeImageId(settings.shoppeImageId);
      setProducts([
        {
          type: settings.product1Type as ProductType,
          rewardId: settings.product1RewardId,
          lootTableId: settings.product1LootTableId,
          price: settings.product1Price,
          currency: settings.product1Currency as CurrencyType,
          label: settings.product1Label || 'Product 1',
        },
        {
          type: settings.product2Type as ProductType,
          rewardId: settings.product2RewardId,
          lootTableId: settings.product2LootTableId,
          price: settings.product2Price,
          currency: settings.product2Currency as CurrencyType,
          label: settings.product2Label || 'Product 2',
        },
        {
          type: settings.product3Type as ProductType,
          rewardId: settings.product3RewardId,
          lootTableId: settings.product3LootTableId,
          price: settings.product3Price,
          currency: settings.product3Currency as CurrencyType,
          label: settings.product3Label || 'Product 3',
        },
        {
          type: settings.product4Type as ProductType,
          rewardId: settings.product4RewardId,
          lootTableId: settings.product4LootTableId,
          price: settings.product4Price,
          currency: settings.product4Currency as CurrencyType,
          label: settings.product4Label || 'Product 4',
        },
        {
          type: settings.product5Type as ProductType,
          rewardId: settings.product5RewardId,
          lootTableId: settings.product5LootTableId,
          price: settings.product5Price,
          currency: settings.product5Currency as CurrencyType,
          label: settings.product5Label || 'Product 5',
        },
      ]);
      setHasInitialized(true);
    }
  }, [settings, hasInitialized]);

  const updateSettingsMutation = useMutation({
    mutationFn: async (data: Partial<ShoppeSettings>) => {
      const response = await apiRequest("PUT", "/api/shoppe/settings", data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shoppe/settings"] });
      toast({
        title: "Settings Saved",
        description: "Shoppe settings have been updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save settings",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    updateSettingsMutation.mutate({
      shoppeImageId,
      product1Type: products[0].type,
      product1RewardId: products[0].rewardId,
      product1LootTableId: products[0].lootTableId,
      product1Price: products[0].price,
      product1Currency: products[0].currency,
      product1Label: products[0].label,
      product2Type: products[1].type,
      product2RewardId: products[1].rewardId,
      product2LootTableId: products[1].lootTableId,
      product2Price: products[1].price,
      product2Currency: products[1].currency,
      product2Label: products[1].label,
      product3Type: products[2].type,
      product3RewardId: products[2].rewardId,
      product3LootTableId: products[2].lootTableId,
      product3Price: products[2].price,
      product3Currency: products[2].currency,
      product3Label: products[2].label,
      product4Type: products[3].type,
      product4RewardId: products[3].rewardId,
      product4LootTableId: products[3].lootTableId,
      product4Price: products[3].price,
      product4Currency: products[3].currency,
      product4Label: products[3].label,
      product5Type: products[4].type,
      product5RewardId: products[4].rewardId,
      product5LootTableId: products[4].lootTableId,
      product5Price: products[4].price,
      product5Currency: products[4].currency,
      product5Label: products[4].label,
    });
  };

  const updateProduct = (index: number, updates: Partial<ProductConfig>) => {
    setProducts(prev => prev.map((p, i) => i === index ? { ...p, ...updates } : p));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <ShoppingBag className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold font-medieval">The Shoppe</h1>
          <p className="text-muted-foreground">Configure in-game store products and pricing</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Shoppe Background Image</CardTitle>
          <CardDescription>Select a background image for the Shoppe tab</CardDescription>
        </CardHeader>
        <CardContent>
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
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {products.map((product, index) => (
          <Card key={index}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-amber-500" />
                Product {index + 1}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Display Label</Label>
                <Input
                  value={product.label}
                  onChange={(e) => updateProduct(index, { label: e.target.value })}
                  placeholder="Product name"
                />
              </div>

              <div className="space-y-2">
                <Label>Product Type</Label>
                <Select
                  value={product.type}
                  onValueChange={(value: ProductType) => updateProduct(index, { 
                    type: value,
                    rewardId: value === 'loot_table' ? null : product.rewardId,
                    lootTableId: value === 'reward' ? null : product.lootTableId,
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

              {product.type === 'loot_table' ? (
                <div className="space-y-2">
                  <Label>Loot Table</Label>
                  <Select
                    value={product.lootTableId?.toString() || "none"}
                    onValueChange={(value) => updateProduct(index, { 
                      lootTableId: value === "none" ? null : parseInt(value) 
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
                    value={product.rewardId?.toString() || "none"}
                    onValueChange={(value) => updateProduct(index, { 
                      rewardId: value === "none" ? null : parseInt(value) 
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
                    value={product.price}
                    onChange={(e) => updateProduct(index, { price: parseInt(e.target.value) || 1 })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Currency</Label>
                  <Select
                    value={product.currency}
                    onValueChange={(value: CurrencyType) => updateProduct(index, { currency: value })}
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
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={updateSettingsMutation.isPending} size="lg">
          <Save className="h-4 w-4 mr-2" />
          {updateSettingsMutation.isPending ? "Saving..." : "Save Shoppe Settings"}
        </Button>
      </div>
    </div>
  );
}
