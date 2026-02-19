import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { Flame, Plus, X, Sparkles, BookOpen, Package, ImageIcon, Star, CheckCircle, ArrowUpDown } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { InventoryItem, CraftingMaterial, Treasure, Recipe, Image } from "@shared/schema";
import { getGearName } from "@shared/gearUtils";

const RARITY_CONFIG = {
  common: { label: "Common", textColor: "text-gray-400" },
  uncommon: { label: "Uncommon", textColor: "text-green-500" },
  rare: { label: "Rare", textColor: "text-blue-500" },
  epic: { label: "Epic", textColor: "text-purple-500" },
  legendary: { label: "Legendary", textColor: "text-yellow-500" },
  radiant: { label: "Radiant", textColor: "text-red-500" },
} as const;

function getRarityFromCategory(category?: string): keyof typeof RARITY_CONFIG | null {
  if (!category) return null;
  const lower = category.toLowerCase();
  if (lower.includes('radiant')) return 'radiant';
  if (lower.includes('legendary')) return 'legendary';
  if (lower.includes('epic')) return 'epic';
  if (lower.includes('rare')) return 'rare';
  if (lower.includes('uncommon')) return 'uncommon';
  if (lower.includes('common')) return 'common';
  return null;
}

interface IngredientSlot {
  inventoryId?: number;
  itemType?: 'gear' | 'treasure' | 'craftingMaterial';
  itemId?: number;
  quantity?: number;
  name?: string;
  thumbnail?: string;
}

export default function ForgePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [selectedTomeId, setSelectedTomeId] = useState<number | null>(null);
  const [ingredientSlots, setIngredientSlots] = useState<IngredientSlot[]>(
    Array(5).fill({})
  );
  const [activeSlotIndex, setActiveSlotIndex] = useState<number | null>(null);
  const [forgeResult, setForgeResult] = useState<any>(null);
  const [successModalOpen, setSuccessModalOpen] = useState(false);

  // Fetch user's inventory
  const { data: inventory = [], isLoading: inventoryLoading } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory"],
  });

  // Fetch user's tomes
  const { data: tomes = [], isLoading: tomesLoading } = useQuery<InventoryItem[]>({
    queryKey: ["/api/inventory/tomes"],
  });

  // Fetch crafting materials for tome names
  const { data: craftingMaterials = [] } = useQuery<CraftingMaterial[]>({
    queryKey: ["/api/crafting-materials"],
  });

  // Fetch treasure details
  const { data: treasureItems = [] } = useQuery<Treasure[]>({
    queryKey: ["/api/treasure"],
  });

  // Fetch images
  const { data: images = [] } = useQuery<Image[]>({
    queryKey: ["/api/images"],
  });

  // Fetch recipe book
  const { data: recipeBook = [] } = useQuery<any[]>({
    queryKey: ["/api/recipe-book"],
  });

  // Fetch all recipes for recipe book display
  const { data: allRecipes = [] } = useQuery<Recipe[]>({
    queryKey: ["/api/recipes"],
  });

  const [recipeBookOpen, setRecipeBookOpen] = useState(false);

  // Fetch forge header image
  // Fetch forge page settings (which image ID to display)
  const { data: forgeSettings, refetch: refetchForgeSettings } = useQuery<{ id: number; imageId: number | null } | null>({
    queryKey: ["/api/forge-settings"],
  });

  // Get the actual image data for the forge header
  const forgeImageData = forgeSettings?.imageId 
    ? images.find(i => i.id === forgeSettings.imageId)?.imageData 
    : null;

  const [imageDialogOpen, setImageDialogOpen] = useState(false);

  // Update forge image mutation - just updates the settings to point to an existing image
  const updateForgeImageMutation = useMutation({
    mutationFn: async (imageId: number) => {
      const response = await apiRequest("POST", "/api/forge-settings", { imageId });
      return response.json();
    },
    onSuccess: async () => {
      await refetchForgeSettings();
      setImageDialogOpen(false);
      toast({ title: "Forge image updated" });
    },
  });

  // Get the selected tome's recipeId from crafting materials
  const selectedTome = craftingMaterials.find(m => m.id === selectedTomeId);
  const selectedRecipeId = selectedTome?.recipeId;

  // Fetch selected tome's recipe using the recipeId
  const { data: selectedRecipe } = useQuery<Recipe>({
    queryKey: ["/api/recipes", selectedRecipeId],
    queryFn: async () => {
      if (!selectedRecipeId) return null;
      const response = await fetch(`/api/recipes/${selectedRecipeId}`);
      if (!response.ok) throw new Error('Failed to fetch recipe');
      return response.json();
    },
    enabled: !!selectedRecipeId,
  });

  // Create lookup maps
  const materialMap = new Map(craftingMaterials.map(m => [m.id, m]));
  const treasureMap = new Map(treasureItems.map(t => [t.id, t]));
  const imageMap = new Map(images.map(i => [i.id, i]));

  // Forge mutation
  const forgeMutation = useMutation({
    mutationFn: async (data: { ingredients: any[], tomeId?: number }) => {
      const response = await apiRequest("POST", "/api/forge", data);
      return await response.json();
    },
    onSuccess: async (result) => {
      setForgeResult(result);
      await queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/session"] });
      await queryClient.invalidateQueries({ queryKey: ["/api/recipe-book"] });
      
      if (result.success) {
        setSuccessModalOpen(true);
        setIngredientSlots(Array(5).fill({}));
      } else {
        toast({
          title: "Forging Failed",
          description: result.message,
          variant: "destructive",
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to forge items",
        variant: "destructive",
      });
    },
  });

  // Handle tome selection
  const handleTomeSelect = (tomeIdStr: string) => {
    if (tomeIdStr === "none") {
      setSelectedTomeId(null);
    } else {
      const tomeId = parseInt(tomeIdStr);
      setSelectedTomeId(tomeId);
    }
    setForgeResult(null);
  };


  // Get item details (name, thumbnail)
  const getItemDetails = (itemType: string, itemId: number, gearPayload?: any) => {
    let name = `Item #${itemId}`;
    let thumbnail = '';

    if (itemType === 'craftingMaterial') {
      const material = materialMap.get(itemId);
      if (material) {
        name = material.name;
        if (material.thumbnailId) {
          const img = imageMap.get(material.thumbnailId);
          if (img) thumbnail = img.imageData;
        }
      }
    } else if (itemType === 'treasure') {
      const treasure = treasureMap.get(itemId);
      if (treasure) {
        name = treasure.name;
        if (treasure.thumbnailId) {
          const img = imageMap.get(treasure.thumbnailId);
          if (img) thumbnail = img.imageData;
        }
      }
    } else if (itemType === 'gear') {
      name = gearPayload ? getGearName(gearPayload) : `Gear #${itemId}`;
      // Extract thumbnail from base item affix
      if (gearPayload?.affixes) {
        const itemAffix = gearPayload.affixes.find((a: any) => 
          a.subsection === 'item' || a.type === 'item'
        );
        if (itemAffix?.thumbnailId) {
          const img = imageMap.get(itemAffix.thumbnailId);
          if (img) thumbnail = img.imageData;
        }
      }
    }

    return { name, thumbnail };
  };

  // Get ingredient name for recipe display
  const getIngredientName = (itemType: string, itemId: number | null) => {
    if (!itemId) {
      return `any ${itemType}`;
    }

    if (itemType === 'craftingMaterial') {
      const material = materialMap.get(itemId);
      return material?.name || `craftingMaterial #${itemId}`;
    } else if (itemType === 'treasure') {
      const treasure = treasureMap.get(itemId);
      return treasure?.name || `treasure #${itemId}`;
    } else if (itemType === 'gear') {
      return `gear #${itemId}`;
    }

    return `${itemType} #${itemId}`;
  };

  // Select item for slot
  const handleItemSelect = (slotIndex: number, item: InventoryItem, quantity: number) => {
    const itemDetails = getItemDetails(item.itemType, item.itemId, item.gearPayload);
    const newSlots = [...ingredientSlots];
    newSlots[slotIndex] = {
      inventoryId: item.id,
      itemType: item.itemType,
      itemId: item.itemId,
      quantity,
      name: itemDetails.name,
      thumbnail: itemDetails.thumbnail,
    };
    setIngredientSlots(newSlots);
    setActiveSlotIndex(null);
  };

  // Clear slot
  const handleClearSlot = (index: number) => {
    const newSlots = [...ingredientSlots];
    newSlots[index] = {};
    setIngredientSlots(newSlots);
  };

  // Handle forge
  const handleForge = () => {
    const ingredients = ingredientSlots
      .filter(slot => slot.inventoryId !== undefined)
      .map(slot => ({
        inventoryId: slot.inventoryId!,
        itemType: slot.itemType!,
        itemId: slot.itemId!,
        quantity: slot.quantity || 1,
      }));

    if (ingredients.length === 0) {
      toast({
        title: "No Ingredients",
        description: "Add items to the ingredient slots before forging",
        variant: "destructive",
      });
      return;
    }

    forgeMutation.mutate({
      ingredients,
      tomeId: selectedTomeId || undefined,
    });
  };

  const hasIngredients = ingredientSlots.some(slot => slot.itemId !== undefined && slot.itemId !== null);

  // Render an ingredient slot
  const renderIngredientSlot = (index: number) => {
    const slot = ingredientSlots[index];
    return (
      <Dialog key={index}>
        <div className="relative">
          {slot.itemId !== undefined && slot.itemId !== null ? (
            <Card
              className="cursor-pointer hover:shadow-md transition-shadow h-full"
              data-testid={`ingredient-slot-${index}`}
            >
              <CardContent className="p-4 flex flex-col h-full">
                {slot.thumbnail && (
                  <img
                    src={slot.thumbnail}
                    alt={slot.name}
                    className="w-full h-20 object-cover rounded-md mb-2"
                  />
                )}
                <p className="text-sm font-medium truncate">{slot.name}</p>
                <Badge variant="secondary" className="mt-1">×{slot.quantity}</Badge>
                <Button
                  size="icon"
                  variant="destructive"
                  className="absolute -top-2 -right-2 h-6 w-6"
                  onClick={() => handleClearSlot(index)}
                  data-testid={`clear-slot-${index}`}
                >
                  <X className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ) : (
            <DialogTrigger asChild>
              <Card
                className="cursor-pointer hover:border-primary hover:shadow-md transition-all border-dashed h-full"
                onClick={() => setActiveSlotIndex(index)}
                data-testid={`empty-slot-${index}`}
              >
                <CardContent className="p-4 flex flex-col items-center justify-center h-32">
                  <Plus className="h-8 w-8 text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">Add Item</p>
                </CardContent>
              </Card>
            </DialogTrigger>
          )}
        </div>

        {activeSlotIndex === index && (
          <DialogContent className="max-w-2xl" data-testid={`item-selector-${index}`}>
            <DialogHeader>
              <DialogTitle>Select an Item</DialogTitle>
              <DialogDescription>
                Choose an item from your inventory to add to slot {index + 1}
              </DialogDescription>
            </DialogHeader>
            <ItemSelector
              inventory={inventory}
              materialMap={materialMap}
              treasureMap={treasureMap}
              imageMap={imageMap}
              onSelect={(item, quantity) => handleItemSelect(index, item, quantity)}
              onClose={() => setActiveSlotIndex(null)}
            />
          </DialogContent>
        )}
      </Dialog>
    );
  };

  return (
    <div className="container mx-auto py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Flame className="h-8 w-8 text-orange-500" />
          <div>
            <h1 className="text-3xl font-bold">The Forge</h1>
            <p className="text-muted-foreground">Combine items to create powerful gear and treasures</p>
          </div>
        </div>
        <Button
          variant="outline"
          onClick={() => setRecipeBookOpen(true)}
          className="flex items-center gap-2"
          data-testid="recipe-book-button"
        >
          <BookOpen className="h-4 w-4 text-amber-600" />
          Recipe Book
          {recipeBook.length > 0 && (
            <Badge variant="secondary" className="ml-1 text-xs">
              {recipeBook.length}
            </Badge>
          )}
        </Button>
      </div>

      {/* Main Layout: Slots (left) - Image (center) - Slots (right) */}
      <div className="flex flex-col md:flex-row items-stretch justify-center gap-4">
        {/* Left slots (0 and 1) */}
        <div className="flex flex-col gap-4 md:w-40">
          {renderIngredientSlot(0)}
          {renderIngredientSlot(1)}
        </div>

        {/* Center image (1:1 aspect ratio) */}
        <div className="relative flex-shrink-0">
          <div className="w-64 h-64 rounded-lg overflow-hidden bg-muted flex items-center justify-center">
            {forgeImageData ? (
              <img
                src={forgeImageData}
                alt="The Forge"
                className="w-full h-full object-cover"
                data-testid="forge-header-image"
              />
            ) : (
              <div className="flex flex-col items-center text-muted-foreground">
                <Flame className="h-16 w-16 mb-2" />
                <span>The Forge</span>
              </div>
            )}
          </div>
          {/* Admin image change button */}
          {user?.role === 'admin' && (
            <Dialog open={imageDialogOpen} onOpenChange={setImageDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  size="sm"
                  variant="secondary"
                  className="absolute bottom-2 right-2"
                  data-testid="change-forge-image"
                >
                  <ImageIcon className="h-4 w-4 mr-1" />
                  Change
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Select Forge Image</DialogTitle>
                  <DialogDescription>
                    Choose an image from the gallery for the Forge
                  </DialogDescription>
                </DialogHeader>
                <ScrollArea className="h-[400px]">
                  <div className="grid grid-cols-3 gap-4 p-4">
                    {images.map((img) => (
                      <div
                        key={img.id}
                        className="cursor-pointer rounded-lg overflow-hidden border-2 hover:border-primary transition-colors"
                        onClick={() => updateForgeImageMutation.mutate(img.id)}
                      >
                        <img
                          src={img.imageData}
                          alt={img.name}
                          className="w-full h-24 object-cover"
                        />
                        <p className="text-xs p-1 truncate">{img.name}</p>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Right slots (2 and 3) */}
        <div className="flex flex-col gap-4 md:w-40">
          {renderIngredientSlot(2)}
          {renderIngredientSlot(3)}
        </div>
      </div>

      {/* Bottom center slot (4) */}
      <div className="flex justify-center">
        <div className="w-40">
          {renderIngredientSlot(4)}
        </div>
      </div>

      {/* Tome Selection - Centered */}
      <div className="flex justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-purple-600" />
              Select a Tome (Optional)
            </CardTitle>
            <CardDescription>
              Tomes contain recipes that guarantee specific results.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {tomesLoading ? (
              <Skeleton className="h-10 w-full" />
            ) : tomes.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                You don't have any tomes yet. Explore the world to find recipe tomes!
              </p>
            ) : (
              <Select value={selectedTomeId?.toString() || "none"} onValueChange={handleTomeSelect}>
                <SelectTrigger data-testid="tome-selector">
                  <SelectValue placeholder="No tome selected (random forging)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No tome (random forging)</SelectItem>
                  {tomes.map((tome) => {
                    const material = materialMap.get(tome.itemId);
                    return (
                      <SelectItem
                        key={tome.id}
                        value={tome.itemId.toString()}
                        data-testid={`tome-option-${tome.itemId}`}
                      >
                        {material?.name || `Tome #${tome.itemId}`} (×{tome.quantity})
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            )}

            {selectedRecipe && (
              <div className="mt-4 p-4 bg-purple-50 dark:bg-purple-950/20 rounded-lg border border-purple-200 dark:border-purple-800">
                <h3 className="font-semibold text-purple-900 dark:text-purple-100 mb-2">
                  Recipe: {selectedRecipe.name}
                </h3>
                <p className="text-sm text-purple-700 dark:text-purple-300 mb-2">
                  Base Success Rate: {selectedRecipe.baseChance}%
                </p>
                <div className="text-sm">
                  <p className="font-medium mb-1 text-purple-900 dark:text-purple-100">Required Ingredients:</p>
                  <ul className="list-disc list-inside text-purple-700 dark:text-purple-300">
                    {(selectedRecipe.ingredients as any[]).map((ing, idx) => (
                      <li key={idx}>
                        {ing.quantity}× {getIngredientName(ing.itemType, ing.itemId)}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Forge Button - Centered at bottom */}
      <div className="flex justify-center">
        <Button
          size="lg"
          onClick={handleForge}
          disabled={!hasIngredients || forgeMutation.isPending}
          className="px-12 py-6 text-lg font-bold bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700"
          data-testid="button-forge"
        >
          <Flame className="mr-2 h-6 w-6" />
          {forgeMutation.isPending ? "FORGING..." : "FORGE"}
        </Button>
      </div>

      {/* Forge Result */}
      {forgeResult && (
        <Card className={forgeResult.success ? "border-green-500 bg-green-50 dark:bg-green-950/20" : "border-red-500 bg-red-50 dark:bg-red-950/20"}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {forgeResult.success ? (
                <>
                  <Sparkles className="h-6 w-6 text-green-600" />
                  <span className="text-green-900 dark:text-green-100">Success!</span>
                </>
              ) : (
                <>
                  <Flame className="h-6 w-6 text-red-600" />
                  <span className="text-red-900 dark:text-red-100">Forging Failed</span>
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4" data-testid="forge-result">
            <p className={forgeResult.success ? "text-green-800 dark:text-green-200" : "text-red-800 dark:text-red-200"}>
              {forgeResult.message}
            </p>

            {forgeResult.resultItem && (
              <div className="p-4 bg-white dark:bg-gray-900 rounded-lg border">
                <h4 className="font-semibold mb-2 text-gray-900 dark:text-gray-100">Created Item:</h4>
                <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{forgeResult.resultItem.name}</p>
                <Badge variant="secondary" className="mt-2 text-gray-900 dark:text-gray-100 bg-gray-200 dark:bg-gray-700 border border-gray-400 dark:border-gray-500">
                  {forgeResult.resultItem.category || forgeResult.resultItem.itemType}
                </Badge>
              </div>
            )}

            {user?.role === 'admin' && forgeResult.debugInfo && (
              <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-lg border text-sm">
                <h4 className="font-semibold mb-2 text-gray-900 dark:text-gray-100">Debug Info (Admin Only):</h4>
                <div className="space-y-1 font-mono text-gray-900 dark:text-gray-100">
                  <p>Recipe: {forgeResult.debugInfo.recipeMatched || 'None'}</p>
                  <p>Base Chance: {forgeResult.debugInfo.baseChance}%</p>
                  <p>Faction Bonus: +{forgeResult.debugInfo.factionBonus}%</p>
                  <p>Element Bonus: +{forgeResult.debugInfo.elementBonus}%</p>
                  <p>Total Chance: {forgeResult.debugInfo.totalChance}%</p>
                  <p>Roll: {forgeResult.debugInfo.roll.toFixed(2)}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Success Modal */}
      <Dialog open={successModalOpen} onOpenChange={setSuccessModalOpen}>
        <DialogContent className="max-w-md" data-testid="dialog-forge-success">
          <DialogHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <CheckCircle className="h-10 w-10 text-green-600" />
              </div>
            </div>
            <DialogTitle className="text-2xl text-center">Success!</DialogTitle>
            <DialogDescription className="text-center">
              Your forging was successful!
            </DialogDescription>
          </DialogHeader>
          
          {forgeResult?.resultItem && (
            <div className="space-y-4 py-4">
              {forgeResult.resultItem.thumbnailImageId && (
                <div className="flex justify-center">
                  <img
                    src={`/api/images/${forgeResult.resultItem.thumbnailImageId}/file`}
                    alt={forgeResult.resultItem.name}
                    className="w-32 h-32 object-cover rounded-lg border-2 border-primary/30"
                  />
                </div>
              )}
              
              <div className="text-center space-y-2">
                {forgeResult.resultItem.category && (
                  <Badge variant="secondary" className="text-sm">
                    {forgeResult.resultItem.category}
                  </Badge>
                )}
                {(() => {
                  const rarity = getRarityFromCategory(forgeResult.resultItem.category);
                  const colorClass = rarity ? RARITY_CONFIG[rarity].textColor : '';
                  return <h3 className={`text-xl font-bold ${colorClass}`}>{forgeResult.resultItem.name}</h3>;
                })()}
              </div>
              
              {forgeResult.xpAwarded > 0 && (
                <div className="flex items-center justify-center gap-2 p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                  <Star className="h-5 w-5 text-purple-600" />
                  <span className="font-semibold text-purple-700 dark:text-purple-300">
                    +{forgeResult.xpAwarded} XP Earned!
                  </span>
                </div>
              )}
              
              {forgeResult.recipeBookEntry && (
                <div className={`flex items-center justify-center gap-2 p-3 rounded-lg ${
                  forgeResult.recipeBookEntry.isNew 
                    ? "bg-amber-100 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-700" 
                    : "bg-gray-100 dark:bg-gray-800"
                }`}>
                  <BookOpen className={`h-5 w-5 ${forgeResult.recipeBookEntry.isNew ? "text-amber-600" : "text-gray-500"}`} />
                  <span className={`font-semibold ${
                    forgeResult.recipeBookEntry.isNew 
                      ? "text-amber-700 dark:text-amber-300" 
                      : "text-gray-600 dark:text-gray-400"
                  }`}>
                    {forgeResult.recipeBookEntry.isNew 
                      ? "New Recipe added to your Book!" 
                      : "Recipe Book updated"}
                  </span>
                </div>
              )}
            </div>
          )}
          
          <Button
            onClick={() => setSuccessModalOpen(false)}
            className="w-full"
            data-testid="button-close-success"
          >
            Continue
          </Button>
        </DialogContent>
      </Dialog>

      {/* Recipe Book Dialog */}
      <Dialog open={recipeBookOpen} onOpenChange={setRecipeBookOpen}>
        <DialogContent className="max-w-lg max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-amber-600" />
              Recipe Book
            </DialogTitle>
            <DialogDescription>
              {recipeBook.length} / {allRecipes.length} recipes discovered
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[50vh]">
            <div className="space-y-2 pr-4">
              {allRecipes.map((recipe: Recipe) => {
                const entry = recipeBook.find((e: any) => e.recipeId === recipe.id);
                return (
                  <div
                    key={recipe.id}
                    className={`p-3 rounded-lg border ${
                      entry
                        ? "bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800"
                        : "bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-800 opacity-50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {entry ? (
                          <BookOpen className="h-4 w-4 text-amber-600" />
                        ) : (
                          <span className="h-4 w-4 text-gray-400 text-center text-sm">?</span>
                        )}
                        <span className={`font-medium ${entry ? "text-gray-900 dark:text-gray-100" : "text-gray-500 dark:text-gray-500"}`}>
                          {entry ? recipe.name : "???"}
                        </span>
                      </div>
                      {entry && (
                        <Badge variant="secondary" className="text-xs bg-amber-200 dark:bg-amber-800 text-amber-900 dark:text-amber-100 border border-amber-400 dark:border-amber-600">
                          Forged {entry.timesForged}x
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })}
              {allRecipes.length === 0 && (
                <p className="text-center text-gray-500 py-8">No recipes exist yet.</p>
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Item Selector Component
interface ItemSelectorProps {
  inventory: InventoryItem[];
  materialMap: Map<number, CraftingMaterial>;
  treasureMap: Map<number, Treasure>;
  imageMap: Map<number, Image>;
  onSelect: (item: InventoryItem, quantity: number) => void;
  onClose: () => void;
}

type SortField = 'name' | 'quantity' | 'type';
type SortDirection = 'asc' | 'desc';

function ItemSelector({ inventory, materialMap, treasureMap, imageMap, onSelect, onClose }: ItemSelectorProps) {
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const getItemName = (item: InventoryItem): string => {
    if (item.itemType === 'craftingMaterial') {
      const material = materialMap.get(item.itemId);
      return material?.name || `Material #${item.itemId}`;
    } else if (item.itemType === 'treasure') {
      const treasure = treasureMap.get(item.itemId);
      return treasure?.name || `Treasure #${item.itemId}`;
    } else if (item.itemType === 'gear') {
      return item.gearPayload ? getGearName(item.gearPayload) : `Gear #${item.itemId}`;
    }
    return `Item #${item.itemId}`;
  };

  const sortedInventory = useMemo(() => {
    const sorted = [...inventory].sort((a, b) => {
      let comparison = 0;
      
      if (sortField === 'name') {
        comparison = getItemName(a).localeCompare(getItemName(b));
      } else if (sortField === 'quantity') {
        comparison = a.quantity - b.quantity;
      } else if (sortField === 'type') {
        comparison = a.itemType.localeCompare(b.itemType);
      }
      
      return sortDirection === 'asc' ? comparison : -comparison;
    });
    return sorted;
  }, [inventory, sortField, sortDirection, materialMap, treasureMap]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleConfirm = () => {
    if (selectedItem) {
      onSelect(selectedItem, quantity);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-sm text-muted-foreground flex items-center gap-1">
          <ArrowUpDown className="h-4 w-4" /> Sort by:
        </span>
        <Button
          variant={sortField === 'name' ? 'default' : 'outline'}
          size="sm"
          onClick={() => handleSort('name')}
        >
          Name {sortField === 'name' && (sortDirection === 'asc' ? '↑' : '↓')}
        </Button>
        <Button
          variant={sortField === 'quantity' ? 'default' : 'outline'}
          size="sm"
          onClick={() => handleSort('quantity')}
        >
          Amount {sortField === 'quantity' && (sortDirection === 'asc' ? '↑' : '↓')}
        </Button>
        <Button
          variant={sortField === 'type' ? 'default' : 'outline'}
          size="sm"
          onClick={() => handleSort('type')}
        >
          Type {sortField === 'type' && (sortDirection === 'asc' ? '↑' : '↓')}
        </Button>
      </div>

      <ScrollArea className="h-[400px] w-full rounded-md border p-4">
        <div className="grid grid-cols-2 gap-4">
          {sortedInventory.map((item) => {
            let name = getItemName(item);
            let thumbnail = '';

            if (item.itemType === 'craftingMaterial') {
              const material = materialMap.get(item.itemId);
              if (material?.thumbnailId) {
                const img = imageMap.get(material.thumbnailId);
                if (img) thumbnail = img.imageData;
              }
            } else if (item.itemType === 'treasure') {
              const treasure = treasureMap.get(item.itemId);
              if (treasure?.thumbnailId) {
                const img = imageMap.get(treasure.thumbnailId);
                if (img) thumbnail = img.imageData;
              }
            } else if (item.itemType === 'gear') {
              if (item.gearPayload?.affixes) {
                const itemAffix = item.gearPayload.affixes.find((a: any) => 
                  a.subsection === 'item' || a.type === 'item'
                );
                if (itemAffix?.thumbnailId) {
                  const img = imageMap.get(itemAffix.thumbnailId);
                  if (img) thumbnail = img.imageData;
                }
              }
            }

            return (
              <Card
                key={`${item.id}-${item.itemType}-${item.itemId}`}
                className={`cursor-pointer transition-all ${
                  selectedItem?.id === item.id ? 'border-primary ring-2 ring-primary' : 'hover:shadow-md'
                }`}
                onClick={() => {
                  setSelectedItem(item);
                  setQuantity(1);
                }}
                data-testid={`selectable-item-${item.itemId}`}
              >
                <CardContent className="p-3">
                  <div className="flex items-start gap-3">
                    {thumbnail && (
                      <img
                        src={thumbnail}
                        alt={name}
                        className="w-8 h-8 object-cover rounded border flex-shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">{item.itemType}</Badge>
                        <Badge variant="secondary" className="text-xs">×{item.quantity}</Badge>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </ScrollArea>

      {selectedItem && (
        <div className="space-y-4 p-4 bg-muted rounded-lg">
          <div>
            <Label htmlFor="quantity">Quantity</Label>
            <Input
              id="quantity"
              type="number"
              min={1}
              max={selectedItem.quantity}
              value={quantity}
              onChange={(e) => setQuantity(Math.min(selectedItem.quantity, Math.max(1, parseInt(e.target.value) || 1)))}
              data-testid="input-quantity"
            />
          </div>
          <div className="flex gap-2">
            <Button onClick={handleConfirm} className="flex-1" data-testid="button-confirm-selection">
              Add to Slot
            </Button>
            <Button onClick={onClose} variant="outline" data-testid="button-cancel-selection">
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
