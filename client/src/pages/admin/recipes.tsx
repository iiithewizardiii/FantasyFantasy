import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, Edit, Loader2, X, PackagePlus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Recipe, CraftingMaterial, Treasure, GearEffect, RecipeIngredient, GearResultPayload, ModifierUpgradePayload } from "@shared/schema";
import { Badge } from "@/components/ui/badge";

type ItemType = 'gear' | 'treasure' | 'craftingMaterial';
type ResultType = 'gear' | 'treasure' | 'craftingMaterial' | 'modifierUpgrade';
type GearSection = 'weapon' | 'armor' | 'item';
type GearSubsection = 'modifier' | 'prefix' | 'suffix' | 'legendary' | 'radiant';

interface FixedAffix {
  subsection: GearSubsection;
  gearEffectId: number;
}

export function AdminRecipes() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
  const [resultType, setResultType] = useState<ResultType>("treasure");
  const [resultItemId, setResultItemId] = useState<number | null>(null);
  const [baseChance, setBaseChance] = useState<number>(100);
  
  // Gear result state
  const [gearSection, setGearSection] = useState<GearSection>("weapon");
  const [baseItemId, setBaseItemId] = useState<number | null>(null);
  const [fixedAffixes, setFixedAffixes] = useState<FixedAffix[]>([]);
  const [randomAffixCount, setRandomAffixCount] = useState<number>(0);

  // Modifier upgrade state
  const [sourceModifierId, setSourceModifierId] = useState<number | null>(null);
  const [targetModifierId, setTargetModifierId] = useState<number | null>(null);

  // Inventory dialog state
  const [inventoryDialogOpen, setInventoryDialogOpen] = useState(false);
  const [recipeToAdd, setRecipeToAdd] = useState<Recipe | null>(null);
  const [quantity, setQuantity] = useState<number>(1);

  // Fetch all recipes
  const { data: recipes = [], isLoading } = useQuery<Recipe[]>({
    queryKey: ["/api/recipes"],
  });

  // Fetch all crafting materials
  const { data: craftingMaterials = [] } = useQuery<CraftingMaterial[]>({
    queryKey: ["/api/crafting-materials"],
  });

  // Fetch all treasure
  const { data: treasureItems = [] } = useQuery<Treasure[]>({
    queryKey: ["/api/treasure"],
  });

  // Fetch all gear effects
  const { data: gearEffects = [] } = useQuery<GearEffect[]>({
    queryKey: ["/api/gear-effects"],
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: any) =>
      apiRequest("POST", "/api/recipes", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recipes"] });
      toast({ title: "Success", description: "Recipe created successfully" });
      resetAndCloseDialog();
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || "Failed to create recipe", variant: "destructive" });
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data: any) =>
      apiRequest("PATCH", `/api/recipes/${data.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recipes"] });
      toast({ title: "Success", description: "Recipe updated successfully" });
      resetAndCloseDialog();
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error?.message || "Failed to update recipe", variant: "destructive" });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => apiRequest("DELETE", `/api/recipes/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recipes"] });
      toast({ title: "Success", description: "Recipe deleted successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete recipe", variant: "destructive" });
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
      setRecipeToAdd(null);
      setQuantity(1);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to add to inventory", variant: "destructive" });
    },
  });

  const openCreateDialog = () => {
    setEditingRecipe(null);
    resetForm();
    setDialogOpen(true);
  };

  const openEditDialog = (recipe: Recipe) => {
    setEditingRecipe(recipe);
    setName(recipe.name);
    setIngredients((recipe.ingredients as RecipeIngredient[]) || []);
    setResultType(recipe.resultType as ResultType);
    setResultItemId(recipe.resultItemId || null);
    setBaseChance(recipe.baseChance);
    
    // Load gear payload if present
    if (recipe.resultGearPayload) {
      const payload = recipe.resultGearPayload as GearResultPayload;
      setGearSection(payload.section);
      setBaseItemId(payload.baseItemId);
      setFixedAffixes(payload.fixedAffixes || []);
      setRandomAffixCount(payload.randomAffixCount || 0);
    } else {
      setGearSection("weapon");
      setBaseItemId(null);
      setFixedAffixes([]);
      setRandomAffixCount(0);
    }

    // Load modifier upgrade payload if present
    if ((recipe as any).modifierUpgradePayload) {
      const payload = (recipe as any).modifierUpgradePayload as ModifierUpgradePayload;
      setSourceModifierId(payload.sourceModifierId);
      setTargetModifierId(payload.targetModifierId);
    } else {
      setSourceModifierId(null);
      setTargetModifierId(null);
    }
    
    setDialogOpen(true);
  };

  const resetForm = () => {
    setName("");
    setIngredients([]);
    setResultType("treasure");
    setResultItemId(null);
    setBaseChance(100);
    setGearSection("weapon");
    setBaseItemId(null);
    setFixedAffixes([]);
    setRandomAffixCount(0);
    setSourceModifierId(null);
    setTargetModifierId(null);
  };

  const resetAndCloseDialog = () => {
    setDialogOpen(false);
    setEditingRecipe(null);
    resetForm();
  };

  const handleSave = () => {
    if (!name.trim()) {
      toast({ title: "Error", description: "Name is required", variant: "destructive" });
      return;
    }

    if (ingredients.length === 0) {
      toast({ title: "Error", description: "At least one ingredient is required", variant: "destructive" });
      return;
    }

    if (baseChance < 0 || baseChance > 100) {
      toast({ title: "Error", description: "Base chance must be between 0 and 100", variant: "destructive" });
      return;
    }

    let payload: any = {
      name,
      ingredients,
      resultType,
      baseChance,
    };

    if (resultType === "gear") {
      payload.resultGearPayload = {
        section: gearSection,
        baseItemId,
        fixedAffixes,
        randomAffixCount,
      };
      payload.resultItemId = null;
      payload.modifierUpgradePayload = null;
    } else if (resultType === "modifierUpgrade") {
      if (!sourceModifierId || !targetModifierId) {
        toast({ title: "Error", description: "Both source and target modifiers are required for modifier upgrade recipes", variant: "destructive" });
        return;
      }
      payload.modifierUpgradePayload = {
        sourceModifierId,
        targetModifierId,
      };
      payload.resultItemId = null;
      payload.resultGearPayload = null;
    } else {
      payload.resultItemId = resultItemId;
      payload.resultGearPayload = null;
      payload.modifierUpgradePayload = null;
    }

    if (editingRecipe) {
      updateMutation.mutate({ id: editingRecipe.id, ...payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this recipe?")) {
      deleteMutation.mutate(id);
    }
  };

  const addIngredient = () => {
    if (ingredients.length >= 5) {
      toast({ title: "Limit reached", description: "Maximum 5 ingredients allowed", variant: "destructive" });
      return;
    }
    setIngredients([...ingredients, { itemType: "treasure", itemId: null, quantity: 1 }]);
  };

  const updateIngredient = (index: number, updates: Partial<RecipeIngredient>) => {
    const newIngredients = [...ingredients];
    newIngredients[index] = { ...newIngredients[index], ...updates };
    setIngredients(newIngredients);
  };

  const removeIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const addFixedAffix = () => {
    setFixedAffixes([...fixedAffixes, { subsection: "prefix", gearEffectId: 0 }]);
  };

  const updateFixedAffix = (index: number, updates: Partial<FixedAffix>) => {
    const newAffixes = [...fixedAffixes];
    newAffixes[index] = { ...newAffixes[index], ...updates };
    setFixedAffixes(newAffixes);
  };

  const removeFixedAffix = (index: number) => {
    setFixedAffixes(fixedAffixes.filter((_, i) => i !== index));
  };

  const getIngredientItemName = (ingredient: RecipeIngredient) => {
    if (ingredient.itemType === "gear" && ingredient.requiredRarity) {
      return `${ingredient.requiredRarity} Gear`;
    }
    if (!ingredient.itemId) return "Any";
    
    if (ingredient.itemType === "treasure") {
      return treasureItems.find(t => t.id === ingredient.itemId)?.name || "Unknown";
    } else if (ingredient.itemType === "craftingMaterial") {
      return craftingMaterials.find(m => m.id === ingredient.itemId)?.name || "Unknown";
    }
    return "Gear";
  };

  const getResultItemName = (recipe: Recipe) => {
    if (recipe.resultType === "gear") {
      return "Custom Gear";
    } else if (recipe.resultType === "modifierUpgrade") {
      const payload = (recipe as any).modifierUpgradePayload as ModifierUpgradePayload | null;
      if (payload) {
        const source = gearEffects.find(e => e.id === payload.sourceModifierId);
        const target = gearEffects.find(e => e.id === payload.targetModifierId);
        return `${source?.name || '?'} → ${target?.name || '?'}`;
      }
      return "Modifier Upgrade";
    } else if (recipe.resultType === "treasure") {
      const item = treasureItems.find(t => t.id === recipe.resultItemId);
      return item?.name || "Unknown";
    } else if (recipe.resultType === "craftingMaterial") {
      const item = craftingMaterials.find(m => m.id === recipe.resultItemId);
      return item?.name || "Unknown";
    }
    return "Unknown";
  };

  const getGearEffectsForSubsection = (subsection: string) => {
    return gearEffects.filter(e => e.subsection === subsection && e.section === gearSection);
  };

  const getBaseGearEffects = () => {
    return gearEffects.filter(e => e.subsection === "item" && e.section === gearSection);
  };

  const openInventoryDialog = (recipe: Recipe) => {
    setRecipeToAdd(recipe);
    setQuantity(1);
    setInventoryDialogOpen(true);
  };

  const determineItemType = (recipe: Recipe): string | null => {
    if (!recipe.resultItemId) return null;
    
    const isTreasure = treasureItems.some(t => t.id === recipe.resultItemId);
    if (isTreasure) return "treasure";
    
    const isCraftingMaterial = craftingMaterials.some(m => m.id === recipe.resultItemId);
    if (isCraftingMaterial) return "craftingMaterial";
    
    return null;
  };

  const handleAddToInventory = () => {
    if (!recipeToAdd || !recipeToAdd.resultItemId) {
      toast({ title: "Error", description: "Invalid recipe result", variant: "destructive" });
      return;
    }

    const itemType = determineItemType(recipeToAdd);
    if (!itemType) {
      toast({ title: "Error", description: "Could not determine item type", variant: "destructive" });
      return;
    }

    addToInventoryMutation.mutate({
      itemType,
      itemId: recipeToAdd.resultItemId,
      quantity,
    });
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
          <h1 className="text-3xl font-bold">Recipes</h1>
          <p className="text-muted-foreground mt-2">
            Manage crafting recipes for creating gear, treasure, and materials
          </p>
        </div>
        <Button onClick={openCreateDialog} data-testid="button-add-recipe">
          <Plus className="h-4 w-4 mr-2" />
          Add Recipe
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Recipes</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Ingredients</TableHead>
                <TableHead>Result</TableHead>
                <TableHead>Success Rate</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recipes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    No recipes found. Create one to get started.
                  </TableCell>
                </TableRow>
              ) : (
                recipes.map((recipe) => {
                  const recipeIngredients = (recipe.ingredients as RecipeIngredient[]) || [];
                  return (
                    <TableRow key={recipe.id} data-testid={`row-recipe-${recipe.id}`}>
                      <TableCell className="font-medium" data-testid={`text-recipe-name-${recipe.id}`}>
                        {recipe.name}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {recipeIngredients.map((ing, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {ing.quantity}x {getIngredientItemName(ing)}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge>{recipe.resultType}: {getResultItemName(recipe)}</Badge>
                      </TableCell>
                      <TableCell>{recipe.baseChance}%</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {recipe.resultType !== "gear" && (
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => openInventoryDialog(recipe)}
                              data-testid={`button-add-inventory-recipe-${recipe.id}`}
                            >
                              <PackagePlus className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(recipe)}
                            data-testid={`button-edit-recipe-${recipe.id}`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(recipe.id)}
                            data-testid={`button-delete-recipe-${recipe.id}`}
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
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingRecipe ? "Edit Recipe" : "Create Recipe"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Name */}
            <div className="space-y-2">
              <Label>Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter recipe name"
                data-testid="input-recipe-name"
              />
            </div>

            {/* Ingredients */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Ingredients (up to 5)</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addIngredient}
                  disabled={ingredients.length >= 5}
                  data-testid="button-add-ingredient"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Ingredient
                </Button>
              </div>

              {ingredients.length === 0 ? (
                <p className="text-sm text-muted-foreground">No ingredients added yet</p>
              ) : (
                <div className="space-y-3">
                  {ingredients.map((ingredient, idx) => (
                    <div key={idx} className="border p-3 rounded-lg space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-sm font-medium">Ingredient {idx + 1}</Label>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeIngredient(idx)}
                          data-testid={`button-remove-ingredient-${idx}`}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs">Type</Label>
                          <Select
                            value={ingredient.itemType}
                            onValueChange={(value: ItemType) =>
                              updateIngredient(idx, { itemType: value, itemId: null, requiredRarity: null })
                            }
                          >
                            <SelectTrigger data-testid={`select-ingredient-type-${idx}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="gear">Gear</SelectItem>
                              <SelectItem value="treasure">Treasure</SelectItem>
                              <SelectItem value="craftingMaterial">Crafting Material</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1">
                          <Label className="text-xs">Item</Label>
                          <Select
                            value={
                              ingredient.itemType === "gear" && ingredient.requiredRarity
                                ? `rarity:${ingredient.requiredRarity}`
                                : ingredient.itemId?.toString() || "none"
                            }
                            onValueChange={(value) => {
                              if (value.startsWith("rarity:")) {
                                const rarity = value.replace("rarity:", "") as RecipeIngredient['requiredRarity'];
                                updateIngredient(idx, { itemId: null, requiredRarity: rarity });
                              } else {
                                updateIngredient(idx, { itemId: value === "none" ? null : parseInt(value), requiredRarity: null });
                              }
                            }}
                          >
                            <SelectTrigger data-testid={`select-ingredient-item-${idx}`}>
                              <SelectValue placeholder="Any" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">Any</SelectItem>
                              {ingredient.itemType === "gear" && (
                                <>
                                  <SelectItem value="rarity:Common">Common</SelectItem>
                                  <SelectItem value="rarity:Uncommon">Uncommon</SelectItem>
                                  <SelectItem value="rarity:Rare">Rare</SelectItem>
                                  <SelectItem value="rarity:Epic">Epic</SelectItem>
                                  <SelectItem value="rarity:Legendary">Legendary</SelectItem>
                                  <SelectItem value="rarity:Radiant">Radiant</SelectItem>
                                </>
                              )}
                              {ingredient.itemType === "treasure" &&
                                treasureItems.map((item) => (
                                  <SelectItem key={item.id} value={item.id.toString()}>
                                    {item.name}
                                  </SelectItem>
                                ))}
                              {ingredient.itemType === "craftingMaterial" &&
                                craftingMaterials.map((item) => (
                                  <SelectItem key={item.id} value={item.id.toString()}>
                                    {item.name}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1">
                          <Label className="text-xs">Quantity</Label>
                          <Input
                            type="number"
                            min="1"
                            value={ingredient.quantity}
                            onChange={(e) =>
                              updateIngredient(idx, { quantity: parseInt(e.target.value) || 1 })
                            }
                            data-testid={`input-ingredient-quantity-${idx}`}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Result Type */}
            <div className="space-y-2">
              <Label>Result Type</Label>
              <Select value={resultType} onValueChange={(value: ResultType) => setResultType(value)}>
                <SelectTrigger data-testid="select-result-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gear">Gear</SelectItem>
                  <SelectItem value="treasure">Treasure</SelectItem>
                  <SelectItem value="craftingMaterial">Crafting Material</SelectItem>
                  <SelectItem value="modifierUpgrade">Modifier Upgrade</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Result Item (for treasure/craftingMaterial) */}
            {(resultType === "treasure" || resultType === "craftingMaterial") && (
              <div className="space-y-2">
                <Label>Result Item</Label>
                <Select
                  value={resultItemId?.toString() || ""}
                  onValueChange={(value) => setResultItemId(value ? parseInt(value) : null)}
                >
                  <SelectTrigger data-testid="select-result-item">
                    <SelectValue placeholder="Select an item" />
                  </SelectTrigger>
                  <SelectContent>
                    {resultType === "treasure" &&
                      treasureItems.map((item) => (
                        <SelectItem key={item.id} value={item.id.toString()}>
                          {item.name}
                        </SelectItem>
                      ))}
                    {resultType === "craftingMaterial" &&
                      craftingMaterials.map((item) => (
                        <SelectItem key={item.id} value={item.id.toString()}>
                          {item.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Gear Configuration (for gear results) */}
            {resultType === "gear" && (
              <div className="border p-4 rounded-lg space-y-4">
                <h3 className="font-semibold">Gear Configuration</h3>

                <div className="space-y-2">
                  <Label>Gear Section</Label>
                  <Select value={gearSection} onValueChange={(value: GearSection) => setGearSection(value)}>
                    <SelectTrigger data-testid="select-gear-section">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weapon">Weapon</SelectItem>
                      <SelectItem value="armor">Armor</SelectItem>
                      <SelectItem value="item">Item</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Base Item (Optional)</Label>
                  <Select
                    value={baseItemId?.toString() || "none"}
                    onValueChange={(value) => setBaseItemId(value === "none" ? null : parseInt(value))}
                  >
                    <SelectTrigger data-testid="select-base-item">
                      <SelectValue placeholder="Select base item" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {getBaseGearEffects().map((effect) => (
                        <SelectItem key={effect.id} value={effect.id.toString()}>
                          {effect.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Fixed Affixes</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addFixedAffix}
                      data-testid="button-add-fixed-affix"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Affix
                    </Button>
                  </div>

                  {fixedAffixes.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No fixed affixes</p>
                  ) : (
                    <div className="space-y-2">
                      {fixedAffixes.map((affix, idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <Select
                            value={affix.subsection}
                            onValueChange={(value: GearSubsection) =>
                              updateFixedAffix(idx, { subsection: value })
                            }
                          >
                            <SelectTrigger className="w-40" data-testid={`select-affix-subsection-${idx}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="modifier">Modifier</SelectItem>
                              <SelectItem value="prefix">Prefix</SelectItem>
                              <SelectItem value="suffix">Suffix</SelectItem>
                              <SelectItem value="legendary">Legendary</SelectItem>
                              <SelectItem value="radiant">Radiant</SelectItem>
                            </SelectContent>
                          </Select>

                          <Select
                            value={affix.gearEffectId.toString()}
                            onValueChange={(value) =>
                              updateFixedAffix(idx, { gearEffectId: parseInt(value) })
                            }
                          >
                            <SelectTrigger className="flex-1" data-testid={`select-affix-effect-${idx}`}>
                              <SelectValue placeholder="Select effect" />
                            </SelectTrigger>
                            <SelectContent>
                              {getGearEffectsForSubsection(affix.subsection).map((effect) => (
                                <SelectItem key={effect.id} value={effect.id.toString()}>
                                  {effect.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>

                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFixedAffix(idx)}
                            data-testid={`button-remove-affix-${idx}`}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Random Affix Count (0-4)</Label>
                  <Input
                    type="number"
                    min="0"
                    max="4"
                    value={randomAffixCount}
                    onChange={(e) => setRandomAffixCount(parseInt(e.target.value) || 0)}
                    data-testid="input-random-affix-count"
                  />
                </div>
              </div>
            )}

            {/* Modifier Upgrade Configuration */}
            {resultType === "modifierUpgrade" && (
              <div className="border p-4 rounded-lg space-y-4">
                <h3 className="font-semibold">Modifier Upgrade Configuration</h3>
                <p className="text-sm text-muted-foreground">
                  Select the source modifier (what the player's gear currently has) and the target modifier (what it will be upgraded to). 
                  The player's gear piece with the source modifier will have it swapped to the target modifier.
                </p>

                <div className="space-y-2">
                  <Label>Source Modifier (Upgrade From)</Label>
                  <Select
                    value={sourceModifierId?.toString() || ""}
                    onValueChange={(value) => {
                      const id = parseInt(value);
                      setSourceModifierId(id);
                      const sourceEffect = gearEffects.find(e => e.id === id);
                      if (sourceEffect && (sourceEffect as any).upgradesToId) {
                        setTargetModifierId((sourceEffect as any).upgradesToId);
                      }
                    }}
                  >
                    <SelectTrigger data-testid="select-source-modifier">
                      <SelectValue placeholder="Select source modifier" />
                    </SelectTrigger>
                    <SelectContent>
                      {gearEffects
                        .filter(e => e.subsection === 'modifier')
                        .map((effect) => (
                          <SelectItem key={effect.id} value={effect.id.toString()}>
                            {effect.name} ({effect.section})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Target Modifier (Upgrade To)</Label>
                  <Select
                    value={targetModifierId?.toString() || ""}
                    onValueChange={(value) => setTargetModifierId(parseInt(value))}
                  >
                    <SelectTrigger data-testid="select-target-modifier">
                      <SelectValue placeholder="Select target modifier" />
                    </SelectTrigger>
                    <SelectContent>
                      {gearEffects
                        .filter(e => e.subsection === 'modifier')
                        .map((effect) => (
                          <SelectItem key={effect.id} value={effect.id.toString()}>
                            {effect.name} ({effect.section})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                {sourceModifierId && targetModifierId && (
                  <div className="bg-muted p-3 rounded text-sm">
                    <strong>Preview:</strong> Gear with "{gearEffects.find(e => e.id === sourceModifierId)?.name}" will be upgraded to "{gearEffects.find(e => e.id === targetModifierId)?.name}"
                  </div>
                )}
              </div>
            )}

            {/* Base Chance */}
            <div className="space-y-2">
              <Label>Base Success Chance (%)</Label>
              <Input
                type="number"
                min="0"
                max="100"
                value={baseChance}
                onChange={(e) => setBaseChance(parseInt(e.target.value) || 0)}
                data-testid="input-base-chance"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={resetAndCloseDialog}
              data-testid="button-cancel-recipe"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={createMutation.isPending || updateMutation.isPending}
              data-testid="button-save-recipe"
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
        </DialogContent>
      </Dialog>

      <Dialog open={inventoryDialogOpen} onOpenChange={setInventoryDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Result to Inventory</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Add <strong>{recipeToAdd?.name}</strong> result to your inventory
            </p>

            <div className="space-y-2">
              <Label>Quantity</Label>
              <Input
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
              onClick={handleAddToInventory}
              disabled={addToInventoryMutation.isPending}
              data-testid="button-confirm-inventory"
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
