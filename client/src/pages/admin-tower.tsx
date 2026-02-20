import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TowerSettings, TowerLevel, Npc, LootTable, Image as RpgImage, Treasure, Reward } from "@shared/schema";
import { useState } from "react";
import { Loader2, Save, Wand2, Settings, Layers, ChevronDown, ChevronUp, Trash2, Copy, BookOpen } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

export default function AdminTowerPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold font-medieval">The Tower Configuration</h1>
        <p className="text-muted-foreground mt-2">
          Configure The Tower roguelike game mode settings and level configurations.
        </p>
      </div>

      <Tabs defaultValue="settings" className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger value="settings" data-testid="tab-settings">
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </TabsTrigger>
          <TabsTrigger value="levels" data-testid="tab-levels">
            <Layers className="h-4 w-4 mr-2" />
            Levels
          </TabsTrigger>
          <TabsTrigger value="rules" data-testid="tab-rules">
            <BookOpen className="h-4 w-4 mr-2" />
            Rules
          </TabsTrigger>
        </TabsList>

        <TabsContent value="settings">
          <TowerSettingsTab />
        </TabsContent>

        <TabsContent value="levels">
          <TowerLevelsTab />
        </TabsContent>

        <TabsContent value="rules">
          <TowerRulesTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function TowerSettingsTab() {
  const { toast } = useToast();
  
  const { data: settings, isLoading } = useQuery<TowerSettings>({
    queryKey: ["/api/tower/settings"],
  });

  const { data: images = [] } = useQuery<RpgImage[]>({
    queryKey: ["/api/images"],
  });

  const { data: lootTables = [] } = useQuery<LootTable[]>({
    queryKey: ["/api/loot-tables"],
  });

  const [formData, setFormData] = useState<Partial<TowerSettings>>({});

  const effectiveData = {
    defaultAf: formData.defaultAf ?? settings?.defaultAf ?? 10,
    defaultDf: formData.defaultDf ?? settings?.defaultDf ?? 5,
    towerImageId: formData.towerImageId ?? settings?.towerImageId ?? null,
    trapImageId: formData.trapImageId ?? settings?.trapImageId ?? null,
    boostImageId: formData.boostImageId ?? settings?.boostImageId ?? null,
    deathLootTableId: formData.deathLootTableId ?? settings?.deathLootTableId ?? null,
    exitLootTableId: formData.exitLootTableId ?? settings?.exitLootTableId ?? null,
    victoryLootTableId: formData.victoryLootTableId ?? settings?.victoryLootTableId ?? null,
    baseHitThreshold: formData.baseHitThreshold ?? settings?.baseHitThreshold ?? 80,
    maxBattleTurns: formData.maxBattleTurns ?? settings?.maxBattleTurns ?? 20,
    damageMultiplier: formData.damageMultiplier ?? settings?.damageMultiplier ?? 100,
    // Weapon rarity AF bonuses
    weaponAfCommon: formData.weaponAfCommon ?? settings?.weaponAfCommon ?? 3,
    weaponAfUncommon: formData.weaponAfUncommon ?? settings?.weaponAfUncommon ?? 7,
    weaponAfRare: formData.weaponAfRare ?? settings?.weaponAfRare ?? 15,
    weaponAfEpic: formData.weaponAfEpic ?? settings?.weaponAfEpic ?? 25,
    weaponAfLegendary: formData.weaponAfLegendary ?? settings?.weaponAfLegendary ?? 50,
    weaponAfRadiant: formData.weaponAfRadiant ?? settings?.weaponAfRadiant ?? 100,
    // Armor rarity DF bonuses
    armorDfCommon: formData.armorDfCommon ?? settings?.armorDfCommon ?? 3,
    armorDfUncommon: formData.armorDfUncommon ?? settings?.armorDfUncommon ?? 7,
    armorDfRare: formData.armorDfRare ?? settings?.armorDfRare ?? 15,
    armorDfEpic: formData.armorDfEpic ?? settings?.armorDfEpic ?? 25,
    armorDfLegendary: formData.armorDfLegendary ?? settings?.armorDfLegendary ?? 50,
    armorDfRadiant: formData.armorDfRadiant ?? settings?.armorDfRadiant ?? 100,
    exploreWeightBoost: formData.exploreWeightBoost ?? settings?.exploreWeightBoost ?? 1,
    exploreWeightTreasure: formData.exploreWeightTreasure ?? settings?.exploreWeightTreasure ?? 1,
    exploreWeightTrap: formData.exploreWeightTrap ?? settings?.exploreWeightTrap ?? 1,
  };

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<TowerSettings>) => {
      const response = await apiRequest("PUT", "/api/tower/settings", data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tower/settings"] });
      toast({
        title: "Settings saved",
        description: "Tower settings have been updated successfully.",
      });
      setFormData({});
    },
    onError: (error: any) => {
      toast({
        title: "Save failed",
        description: error.message || "Failed to save settings.",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    updateMutation.mutate(effectiveData);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Default Stats</CardTitle>
          <CardDescription>Starting stats for new tower runs</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="defaultAf">Default AF (Attack Force)</Label>
              <Input
                id="defaultAf"
                type="number"
                value={effectiveData.defaultAf}
                onChange={(e) => setFormData({ ...formData, defaultAf: parseInt(e.target.value) || 10 })}
                data-testid="input-default-af"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="defaultDf">Default DF (Defense Force)</Label>
              <Input
                id="defaultDf"
                type="number"
                value={effectiveData.defaultDf}
                onChange={(e) => setFormData({ ...formData, defaultDf: parseInt(e.target.value) || 5 })}
                data-testid="input-default-df"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Battle Math Configuration</CardTitle>
          <CardDescription>Configure how hits and damage are calculated in Tower battles</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="baseHitThreshold">Base Hit Threshold</Label>
              <Input
                id="baseHitThreshold"
                type="number"
                value={effectiveData.baseHitThreshold}
                onChange={(e) => setFormData({ ...formData, baseHitThreshold: parseInt(e.target.value) || 80 })}
                data-testid="input-base-hit-threshold"
              />
              <p className="text-xs text-muted-foreground">Default: 80</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="maxBattleTurns">Max Battle Turns</Label>
              <Input
                id="maxBattleTurns"
                type="number"
                value={effectiveData.maxBattleTurns}
                onChange={(e) => setFormData({ ...formData, maxBattleTurns: parseInt(e.target.value) || 20 })}
                data-testid="input-max-battle-turns"
              />
              <p className="text-xs text-muted-foreground">Default: 20</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="damageMultiplier">Damage Multiplier (%)</Label>
              <Input
                id="damageMultiplier"
                type="number"
                value={effectiveData.damageMultiplier}
                onChange={(e) => setFormData({ ...formData, damageMultiplier: parseInt(e.target.value) || 100 })}
                data-testid="input-damage-multiplier"
              />
              <p className="text-xs text-muted-foreground">Default: 100%</p>
            </div>
          </div>
          
          <div className="bg-muted/50 rounded-lg p-4 space-y-3">
            <h4 className="font-semibold text-sm">Battle Math Formulas</h4>
            
            <div className="space-y-2 text-sm">
              <div>
                <span className="font-medium text-primary">Hit Threshold:</span>
                <code className="ml-2 bg-background px-2 py-1 rounded text-xs">
                  {effectiveData.baseHitThreshold} - (AttackerAF - DefenderDF)
                </code>
              </div>
              
              <div>
                <span className="font-medium text-primary">Hit Check:</span>
                <code className="ml-2 bg-background px-2 py-1 rounded text-xs">
                  Roll 1-100, HIT if Roll {">"} Threshold
                </code>
              </div>
              
              <div>
                <span className="font-medium text-primary">Damage:</span>
                <code className="ml-2 bg-background px-2 py-1 rounded text-xs">
                  AttackerAF × ({effectiveData.damageMultiplier}% ÷ 100)
                </code>
              </div>
            </div>
            
            <div className="pt-2 border-t">
              <h5 className="font-medium text-sm mb-2">Example Calculation</h5>
              <div className="text-xs text-muted-foreground space-y-1">
                <p>Player AF: {effectiveData.defaultAf} | Enemy DF: 5</p>
                <p>Hit Threshold: {effectiveData.baseHitThreshold} - ({effectiveData.defaultAf} - 5) = {effectiveData.baseHitThreshold - (effectiveData.defaultAf - 5)}</p>
                <p>Player needs to roll {">"} {effectiveData.baseHitThreshold - (effectiveData.defaultAf - 5)} to hit</p>
                <p>Hit Chance: {Math.min(100, Math.max(0, 100 - (effectiveData.baseHitThreshold - (effectiveData.defaultAf - 5))))}%</p>
                <p>Damage on hit: {Math.floor(effectiveData.defaultAf * (effectiveData.damageMultiplier / 100))}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Equipment Rarity Bonuses</CardTitle>
          <CardDescription>Configure stat bonuses for equipped weapons and armor based on rarity</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h4 className="font-semibold text-sm mb-3">Weapon AF Bonuses</h4>
            <div className="grid grid-cols-6 gap-3">
              <div className="space-y-1">
                <Label htmlFor="weaponAfCommon" className="text-xs text-gray-400">Common</Label>
                <Input
                  id="weaponAfCommon"
                  type="number"
                  value={effectiveData.weaponAfCommon}
                  onChange={(e) => setFormData({ ...formData, weaponAfCommon: parseInt(e.target.value) || 3 })}
                  data-testid="input-weapon-af-common"
                  className="h-8"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="weaponAfUncommon" className="text-xs text-green-500">Uncommon</Label>
                <Input
                  id="weaponAfUncommon"
                  type="number"
                  value={effectiveData.weaponAfUncommon}
                  onChange={(e) => setFormData({ ...formData, weaponAfUncommon: parseInt(e.target.value) || 7 })}
                  data-testid="input-weapon-af-uncommon"
                  className="h-8"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="weaponAfRare" className="text-xs text-blue-500">Rare</Label>
                <Input
                  id="weaponAfRare"
                  type="number"
                  value={effectiveData.weaponAfRare}
                  onChange={(e) => setFormData({ ...formData, weaponAfRare: parseInt(e.target.value) || 15 })}
                  data-testid="input-weapon-af-rare"
                  className="h-8"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="weaponAfEpic" className="text-xs text-purple-500">Epic</Label>
                <Input
                  id="weaponAfEpic"
                  type="number"
                  value={effectiveData.weaponAfEpic}
                  onChange={(e) => setFormData({ ...formData, weaponAfEpic: parseInt(e.target.value) || 25 })}
                  data-testid="input-weapon-af-epic"
                  className="h-8"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="weaponAfLegendary" className="text-xs text-yellow-500">Legendary</Label>
                <Input
                  id="weaponAfLegendary"
                  type="number"
                  value={effectiveData.weaponAfLegendary}
                  onChange={(e) => setFormData({ ...formData, weaponAfLegendary: parseInt(e.target.value) || 50 })}
                  data-testid="input-weapon-af-legendary"
                  className="h-8"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="weaponAfRadiant" className="text-xs text-red-500">Radiant</Label>
                <Input
                  id="weaponAfRadiant"
                  type="number"
                  value={effectiveData.weaponAfRadiant}
                  onChange={(e) => setFormData({ ...formData, weaponAfRadiant: parseInt(e.target.value) || 100 })}
                  data-testid="input-weapon-af-radiant"
                  className="h-8"
                />
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-sm mb-3">Armor DF Bonuses</h4>
            <div className="grid grid-cols-6 gap-3">
              <div className="space-y-1">
                <Label htmlFor="armorDfCommon" className="text-xs text-gray-400">Common</Label>
                <Input
                  id="armorDfCommon"
                  type="number"
                  value={effectiveData.armorDfCommon}
                  onChange={(e) => setFormData({ ...formData, armorDfCommon: parseInt(e.target.value) || 3 })}
                  data-testid="input-armor-df-common"
                  className="h-8"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="armorDfUncommon" className="text-xs text-green-500">Uncommon</Label>
                <Input
                  id="armorDfUncommon"
                  type="number"
                  value={effectiveData.armorDfUncommon}
                  onChange={(e) => setFormData({ ...formData, armorDfUncommon: parseInt(e.target.value) || 7 })}
                  data-testid="input-armor-df-uncommon"
                  className="h-8"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="armorDfRare" className="text-xs text-blue-500">Rare</Label>
                <Input
                  id="armorDfRare"
                  type="number"
                  value={effectiveData.armorDfRare}
                  onChange={(e) => setFormData({ ...formData, armorDfRare: parseInt(e.target.value) || 15 })}
                  data-testid="input-armor-df-rare"
                  className="h-8"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="armorDfEpic" className="text-xs text-purple-500">Epic</Label>
                <Input
                  id="armorDfEpic"
                  type="number"
                  value={effectiveData.armorDfEpic}
                  onChange={(e) => setFormData({ ...formData, armorDfEpic: parseInt(e.target.value) || 25 })}
                  data-testid="input-armor-df-epic"
                  className="h-8"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="armorDfLegendary" className="text-xs text-yellow-500">Legendary</Label>
                <Input
                  id="armorDfLegendary"
                  type="number"
                  value={effectiveData.armorDfLegendary}
                  onChange={(e) => setFormData({ ...formData, armorDfLegendary: parseInt(e.target.value) || 50 })}
                  data-testid="input-armor-df-legendary"
                  className="h-8"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="armorDfRadiant" className="text-xs text-red-500">Radiant</Label>
                <Input
                  id="armorDfRadiant"
                  type="number"
                  value={effectiveData.armorDfRadiant}
                  onChange={(e) => setFormData({ ...formData, armorDfRadiant: parseInt(e.target.value) || 100 })}
                  data-testid="input-armor-df-radiant"
                  className="h-8"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tower Image</CardTitle>
          <CardDescription>Select an image to display as the tower background</CardDescription>
        </CardHeader>
        <CardContent>
          <Select
            value={effectiveData.towerImageId?.toString() || "none"}
            onValueChange={(value) => setFormData({ 
              ...formData, 
              towerImageId: value === "none" ? null : parseInt(value) 
            })}
          >
            <SelectTrigger data-testid="select-tower-image">
              <SelectValue placeholder="Select an image" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No Image</SelectItem>
              {images.map((img) => (
                <SelectItem key={img.id} value={img.id.toString()}>
                  {img.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Trap Image</CardTitle>
          <CardDescription>Select an image to display when a trap is triggered</CardDescription>
        </CardHeader>
        <CardContent>
          <Select
            value={effectiveData.trapImageId?.toString() || "none"}
            onValueChange={(value) => setFormData({ 
              ...formData, 
              trapImageId: value === "none" ? null : parseInt(value) 
            })}
          >
            <SelectTrigger data-testid="select-trap-image">
              <SelectValue placeholder="Select an image" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No Image</SelectItem>
              {images.map((img) => (
                <SelectItem key={img.id} value={img.id.toString()}>
                  {img.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Boost Image</CardTitle>
          <CardDescription>Select an image to display when a stat boost is found</CardDescription>
        </CardHeader>
        <CardContent>
          <Select
            value={effectiveData.boostImageId?.toString() || "none"}
            onValueChange={(value) => setFormData({ 
              ...formData, 
              boostImageId: value === "none" ? null : parseInt(value) 
            })}
          >
            <SelectTrigger data-testid="select-boost-image">
              <SelectValue placeholder="Select an image" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No Image</SelectItem>
              {images.map((img) => (
                <SelectItem key={img.id} value={img.id.toString()}>
                  {img.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Loot Tables</CardTitle>
          <CardDescription>Assign loot tables for different end conditions</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Death Loot Table</Label>
            <Select
              value={effectiveData.deathLootTableId?.toString() || "none"}
              onValueChange={(value) => setFormData({ 
                ...formData, 
                deathLootTableId: value === "none" ? null : parseInt(value) 
              })}
            >
              <SelectTrigger data-testid="select-death-loot">
                <SelectValue placeholder="Select loot table" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Loot Table</SelectItem>
                {lootTables.map((lt) => (
                  <SelectItem key={lt.id} value={lt.id.toString()}>
                    {lt.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Exit Loot Table</Label>
            <Select
              value={effectiveData.exitLootTableId?.toString() || "none"}
              onValueChange={(value) => setFormData({ 
                ...formData, 
                exitLootTableId: value === "none" ? null : parseInt(value) 
              })}
            >
              <SelectTrigger data-testid="select-exit-loot">
                <SelectValue placeholder="Select loot table" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Loot Table</SelectItem>
                {lootTables.map((lt) => (
                  <SelectItem key={lt.id} value={lt.id.toString()}>
                    {lt.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Victory Loot Table</Label>
            <Select
              value={effectiveData.victoryLootTableId?.toString() || "none"}
              onValueChange={(value) => setFormData({ 
                ...formData, 
                victoryLootTableId: value === "none" ? null : parseInt(value) 
              })}
            >
              <SelectTrigger data-testid="select-victory-loot">
                <SelectValue placeholder="Select loot table" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Loot Table</SelectItem>
                {lootTables.map((lt) => (
                  <SelectItem key={lt.id} value={lt.id.toString()}>
                    {lt.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Explore Outcome Weights</CardTitle>
          <CardDescription>Configure the relative chance for each Explore outcome. Equal weights = equal chance. Higher weight = more likely.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="exploreWeightBoost" className="text-green-500">Stat Boost Weight</Label>
              <Input
                id="exploreWeightBoost"
                type="number"
                min={1}
                value={effectiveData.exploreWeightBoost}
                onChange={(e) => setFormData({ ...formData, exploreWeightBoost: Math.max(1, parseInt(e.target.value) || 1) })}
                data-testid="input-explore-weight-boost"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="exploreWeightTreasure" className="text-purple-500">Treasure Weight</Label>
              <Input
                id="exploreWeightTreasure"
                type="number"
                min={1}
                value={effectiveData.exploreWeightTreasure}
                onChange={(e) => setFormData({ ...formData, exploreWeightTreasure: Math.max(1, parseInt(e.target.value) || 1) })}
                data-testid="input-explore-weight-treasure"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="exploreWeightTrap" className="text-red-500">Trap Weight</Label>
              <Input
                id="exploreWeightTrap"
                type="number"
                min={1}
                value={effectiveData.exploreWeightTrap}
                onChange={(e) => setFormData({ ...formData, exploreWeightTrap: Math.max(1, parseInt(e.target.value) || 1) })}
                data-testid="input-explore-weight-trap"
              />
            </div>
          </div>

          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
            <h4 className="font-semibold text-sm">Current Probabilities</h4>
            {(() => {
              const total = effectiveData.exploreWeightBoost + effectiveData.exploreWeightTreasure + effectiveData.exploreWeightTrap;
              const boostPct = ((effectiveData.exploreWeightBoost / total) * 100).toFixed(1);
              const treasurePct = ((effectiveData.exploreWeightTreasure / total) * 100).toFixed(1);
              const trapPct = ((effectiveData.exploreWeightTrap / total) * 100).toFixed(1);
              return (
                <div className="flex gap-6 text-sm">
                  <span className="text-green-500">Stat Boost: <strong>{boostPct}%</strong></span>
                  <span className="text-purple-500">Treasure: <strong>{treasurePct}%</strong></span>
                  <span className="text-red-500">Trap: <strong>{trapPct}%</strong></span>
                </div>
              );
            })()}
            <p className="text-xs text-muted-foreground">
              Weights are relative — a weight of 2 vs two weights of 1 gives a 50% / 25% / 25% split.
            </p>
          </div>
        </CardContent>
      </Card>

      <Button 
        onClick={handleSave} 
        disabled={updateMutation.isPending}
        className="w-full"
        data-testid="button-save-settings"
      >
        {updateMutation.isPending ? (
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        ) : (
          <Save className="h-4 w-4 mr-2" />
        )}
        Save Settings
      </Button>
    </div>
  );
}

function TowerLevelsTab() {
  const { toast } = useToast();
  const [expandedLevel, setExpandedLevel] = useState<number | null>(null);

  const { data: levels = [], isLoading } = useQuery<TowerLevel[]>({
    queryKey: ["/api/tower/levels"],
  });

  const { data: npcs = [] } = useQuery<Npc[]>({
    queryKey: ["/api/npcs"],
  });

  const { data: treasures = [] } = useQuery<Treasure[]>({
    queryKey: ["/api/treasure"],
  });

  const { data: rewards = [] } = useQuery<Reward[]>({
    queryKey: ["/api/rewards"],
  });

  const bulkCreateMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/tower/levels/bulk", {
        startLevel: 1,
        endLevel: 100,
        template: {
          npcAf: 10,
          npcDf: 5,
          healMin: 5,
          healMax: 15,
          trapDamage: 10,
          boostMin: 1,
          boostMax: 5,
        },
      });
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/tower/levels"] });
      toast({
        title: "Levels created",
        description: `Created ${data.created} new levels.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Creation failed",
        description: error.message || "Failed to create levels.",
        variant: "destructive",
      });
    },
  });

  const updateLevelMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<TowerLevel> }) => {
      const response = await apiRequest("PUT", `/api/tower/levels/${id}`, data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tower/levels"] });
      toast({
        title: "Level updated",
        description: "Level configuration saved successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Update failed",
        description: error.message || "Failed to update level.",
        variant: "destructive",
      });
    },
  });

  const deleteLevelMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("DELETE", `/api/tower/levels/${id}`);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tower/levels"] });
      toast({
        title: "Level deleted",
        description: "Level has been removed.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Delete failed",
        description: error.message || "Failed to delete level.",
        variant: "destructive",
      });
    },
  });

  const cloneLevelMutation = useMutation({
    mutationFn: async () => {
      const sortedLevels = [...levels].sort((a, b) => b.levelNumber - a.levelNumber);
      const latestLevel = sortedLevels[0];
      const nextLevelNumber = latestLevel ? latestLevel.levelNumber + 1 : 1;
      
      if (nextLevelNumber > 100) {
        throw new Error("Maximum of 100 levels reached");
      }
      
      const cloneData = latestLevel ? {
        levelNumber: nextLevelNumber,
        name: latestLevel.name || null,
        npcId: latestLevel.npcId,
        npcAf: latestLevel.npcAf,
        npcDf: latestLevel.npcDf,
        healMin: latestLevel.healMin,
        healMax: latestLevel.healMax,
        trapDamage: latestLevel.trapDamage,
        boostMin: latestLevel.boostMin,
        boostMax: latestLevel.boostMax,
        treasure1Id: latestLevel.treasure1Id,
        treasure2Id: latestLevel.treasure2Id,
        treasure3Id: latestLevel.treasure3Id,
        rewardId: latestLevel.rewardId,
      } : {
        levelNumber: nextLevelNumber,
        npcAf: 10,
        npcDf: 5,
        healMin: 5,
        healMax: 15,
        trapDamage: 10,
        boostMin: 1,
        boostMax: 5,
      };
      
      const response = await apiRequest("POST", "/api/tower/levels", cloneData);
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/tower/levels"] });
      toast({
        title: "Level cloned",
        description: `Level ${data.levelNumber} created successfully.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Clone failed",
        description: error.message || "Failed to clone level.",
        variant: "destructive",
      });
    },
  });

  const sortedLevels = [...levels].sort((a, b) => a.levelNumber - b.levelNumber);
  const highestLevelNumber = sortedLevels.length > 0 ? sortedLevels[sortedLevels.length - 1].levelNumber : 0;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <p className="text-sm text-muted-foreground">
            {levels.length} / 100 levels configured
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => cloneLevelMutation.mutate()}
            disabled={cloneLevelMutation.isPending || highestLevelNumber >= 100}
            data-testid="button-clone-level"
          >
            {cloneLevelMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Copy className="h-4 w-4 mr-2" />
            )}
            Clone Level
          </Button>
          <Button
            onClick={() => bulkCreateMutation.mutate()}
            disabled={bulkCreateMutation.isPending || levels.length >= 100}
            variant="outline"
            data-testid="button-generate-levels"
          >
            {bulkCreateMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Wand2 className="h-4 w-4 mr-2" />
            )}
            Generate Missing Levels
          </Button>
        </div>
      </div>

      {sortedLevels.length === 0 ? (
        <Card className="p-6">
          <p className="text-center text-muted-foreground">
            No levels configured. Click "Generate Missing Levels" to create all 100 levels.
          </p>
        </Card>
      ) : (
        <div className="space-y-2">
          {sortedLevels.map((level) => (
            <LevelEditor
              key={level.id}
              level={level}
              npcs={npcs}
              treasures={treasures}
              rewards={rewards}
              isExpanded={expandedLevel === level.id}
              onToggle={() => setExpandedLevel(expandedLevel === level.id ? null : level.id)}
              onSave={(data) => updateLevelMutation.mutate({ id: level.id, data })}
              onDelete={() => deleteLevelMutation.mutate(level.id)}
              isSaving={updateLevelMutation.isPending}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface LevelEditorProps {
  level: TowerLevel;
  npcs: Npc[];
  treasures: Treasure[];
  rewards: Reward[];
  isExpanded: boolean;
  onToggle: () => void;
  onSave: (data: Partial<TowerLevel>) => void;
  onDelete: () => void;
  isSaving: boolean;
}

function LevelEditor({ level, npcs, treasures, rewards, isExpanded, onToggle, onSave, onDelete, isSaving }: LevelEditorProps) {
  const [formData, setFormData] = useState<Partial<TowerLevel>>({});

  const effectiveData = {
    name: formData.name ?? level.name ?? "",
    npcId: formData.npcId ?? level.npcId ?? null,
    npcAf: formData.npcAf ?? level.npcAf,
    npcDf: formData.npcDf ?? level.npcDf,
    healMin: formData.healMin ?? level.healMin,
    healMax: formData.healMax ?? level.healMax,
    trapDamage: formData.trapDamage ?? level.trapDamage,
    boostMin: formData.boostMin ?? level.boostMin,
    boostMax: formData.boostMax ?? level.boostMax,
    treasure1Id: formData.treasure1Id ?? level.treasure1Id ?? null,
    treasure2Id: formData.treasure2Id ?? level.treasure2Id ?? null,
    treasure3Id: formData.treasure3Id ?? level.treasure3Id ?? null,
    rewardId: formData.rewardId ?? level.rewardId ?? null,
  };

  const handleSave = () => {
    onSave(effectiveData);
    setFormData({});
  };

  const npc = npcs.find(n => n.id === effectiveData.npcId);

  return (
    <Collapsible open={isExpanded} onOpenChange={onToggle}>
      <Card>
        <CollapsibleTrigger asChild>
          <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="text-2xl font-bold text-primary" data-testid={`level-number-${level.levelNumber}`}>
                  {level.levelNumber}
                </div>
                <div>
                  <CardTitle className="text-lg">
                    {level.name || `Level ${level.levelNumber}`}
                  </CardTitle>
                  <CardDescription>
                    {npc ? `NPC: ${npc.name}` : "No NPC assigned"} | 
                    NPC AF: {effectiveData.npcAf} | NPC DF: {effectiveData.npcDf} | 
                    Boost: {effectiveData.boostMin}-{effectiveData.boostMax}
                  </CardDescription>
                </div>
              </div>
              {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
            </div>
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="space-y-4 pt-0">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Level Name</Label>
                <Input
                  value={effectiveData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder={`Level ${level.levelNumber}`}
                  data-testid={`input-name-${level.levelNumber}`}
                />
              </div>
              <div className="space-y-2">
                <Label>NPC</Label>
                <Select
                  value={effectiveData.npcId?.toString() || "none"}
                  onValueChange={(value) => setFormData({ 
                    ...formData, 
                    npcId: value === "none" ? null : parseInt(value) 
                  })}
                >
                  <SelectTrigger data-testid={`select-npc-${level.levelNumber}`}>
                    <SelectValue placeholder="Select NPC" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No NPC</SelectItem>
                    {npcs.map((npc) => (
                      <SelectItem key={npc.id} value={npc.id.toString()}>
                        {npc.name} (Lvl {npc.level})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-4">
              <div className="space-y-2">
                <Label>NPC AF</Label>
                <Input
                  type="number"
                  value={effectiveData.npcAf}
                  onChange={(e) => setFormData({ ...formData, npcAf: parseInt(e.target.value) || 10 })}
                  data-testid={`input-npc-af-${level.levelNumber}`}
                />
              </div>
              <div className="space-y-2">
                <Label>NPC DF</Label>
                <Input
                  type="number"
                  value={effectiveData.npcDf}
                  onChange={(e) => setFormData({ ...formData, npcDf: parseInt(e.target.value) || 5 })}
                  data-testid={`input-npc-df-${level.levelNumber}`}
                />
              </div>
              <div className="space-y-2">
                <Label>Trap Damage</Label>
                <Input
                  type="number"
                  value={effectiveData.trapDamage}
                  onChange={(e) => setFormData({ ...formData, trapDamage: parseInt(e.target.value) || 10 })}
                  data-testid={`input-trap-${level.levelNumber}`}
                />
              </div>
              <div className="space-y-2">
                <Label>Boost Min</Label>
                <Input
                  type="number"
                  value={effectiveData.boostMin}
                  onChange={(e) => setFormData({ ...formData, boostMin: parseInt(e.target.value) || 1 })}
                  data-testid={`input-boost-min-${level.levelNumber}`}
                />
              </div>
              <div className="space-y-2">
                <Label>Boost Max</Label>
                <Input
                  type="number"
                  value={effectiveData.boostMax}
                  onChange={(e) => setFormData({ ...formData, boostMax: parseInt(e.target.value) || 5 })}
                  data-testid={`input-boost-max-${level.levelNumber}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Heal Min</Label>
                <Input
                  type="number"
                  value={effectiveData.healMin}
                  onChange={(e) => setFormData({ ...formData, healMin: parseInt(e.target.value) || 5 })}
                  data-testid={`input-heal-min-${level.levelNumber}`}
                />
              </div>
              <div className="space-y-2">
                <Label>Heal Max</Label>
                <Input
                  type="number"
                  value={effectiveData.healMax}
                  onChange={(e) => setFormData({ ...formData, healMax: parseInt(e.target.value) || 15 })}
                  data-testid={`input-heal-max-${level.levelNumber}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Treasure 1</Label>
                <Select
                  value={effectiveData.treasure1Id?.toString() || "none"}
                  onValueChange={(value) => setFormData({ 
                    ...formData, 
                    treasure1Id: value === "none" ? null : parseInt(value) 
                  })}
                >
                  <SelectTrigger data-testid={`select-treasure1-${level.levelNumber}`}>
                    <SelectValue placeholder="Select treasure" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {treasures.map((t) => (
                      <SelectItem key={t.id} value={t.id.toString()}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Treasure 2</Label>
                <Select
                  value={effectiveData.treasure2Id?.toString() || "none"}
                  onValueChange={(value) => setFormData({ 
                    ...formData, 
                    treasure2Id: value === "none" ? null : parseInt(value) 
                  })}
                >
                  <SelectTrigger data-testid={`select-treasure2-${level.levelNumber}`}>
                    <SelectValue placeholder="Select treasure" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {treasures.map((t) => (
                      <SelectItem key={t.id} value={t.id.toString()}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Treasure 3</Label>
                <Select
                  value={effectiveData.treasure3Id?.toString() || "none"}
                  onValueChange={(value) => setFormData({ 
                    ...formData, 
                    treasure3Id: value === "none" ? null : parseInt(value) 
                  })}
                >
                  <SelectTrigger data-testid={`select-treasure3-${level.levelNumber}`}>
                    <SelectValue placeholder="Select treasure" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {treasures.map((t) => (
                      <SelectItem key={t.id} value={t.id.toString()}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Reward (Battle Victory)</Label>
              <Select
                value={effectiveData.rewardId?.toString() || "none"}
                onValueChange={(value) => setFormData({ 
                  ...formData, 
                  rewardId: value === "none" ? null : parseInt(value) 
                })}
              >
                <SelectTrigger data-testid={`select-reward-${level.levelNumber}`}>
                  <SelectValue placeholder="Select reward" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Reward</SelectItem>
                  {rewards.map((reward) => (
                    <SelectItem key={reward.id} value={reward.id.toString()}>
                      {reward.name} ({reward.type})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-between pt-4">
              <Button
                variant="destructive"
                size="sm"
                onClick={onDelete}
                data-testid={`button-delete-${level.levelNumber}`}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
              <Button
                onClick={handleSave}
                disabled={isSaving}
                data-testid={`button-save-${level.levelNumber}`}
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Save Level
              </Button>
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}

function TowerRulesTab() {
  const { data: settings } = useQuery<TowerSettings>({
    queryKey: ["/api/tower/settings"],
  });

  const weightBoost = settings?.exploreWeightBoost ?? 1;
  const weightTreasure = settings?.exploreWeightTreasure ?? 1;
  const weightTrap = settings?.exploreWeightTrap ?? 1;
  const totalWeight = weightBoost + weightTreasure + weightTrap;
  const boostPct = ((weightBoost / totalWeight) * 100).toFixed(1);
  const treasurePct = ((weightTreasure / totalWeight) * 100).toFixed(1);
  const trapPct = ((weightTrap / totalWeight) * 100).toFixed(1);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Tower Rules & Gameplay Reference
          </CardTitle>
          <CardDescription>
            Complete reference for how The Tower works, including all player actions and outcomes.
          </CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Overview</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>
            The Tower is a roguelike game mode where players ascend through 100 levels of increasing danger. 
            Players choose a character from their <strong>roster</strong> and begin with configurable starting AF (Attack Factor) and DF (Defense Factor). 
            Each level has an NPC enemy, configurable stat boost ranges, trap damage, heal ranges, and up to 3 treasures.
          </p>
          <p>
            The goal is to reach Level 100 and ascend to achieve victory. Players can exit at any time to keep collected treasures, 
            or they risk dying and forfeiting everything.
          </p>
          <p>
            Only one active Tower run is allowed per player at a time. Character HP from the character sheet is used as starting HP.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Starting a Run — "Begin Ascent" Button</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>When the player clicks <strong>Begin Ascent</strong>:</p>
          <ul className="list-disc pl-6 space-y-1">
            <li>A new Tower Run is created with status <code className="bg-muted px-1 rounded">active</code>.</li>
            <li>The selected character's <strong>currentHp</strong> and <strong>maxHp</strong> are used as starting HP.</li>
            <li>AF is set to the configured <strong>Default AF</strong> from Settings (default: 10).</li>
            <li>DF is set to the configured <strong>Default DF</strong> from Settings (default: 5).</li>
            <li>The run starts on <strong>Level 1</strong> with <strong>0 moves</strong>.</li>
            <li>Tower inventory (temporary gear) starts empty. No weapon or armor equipped.</li>
            <li>The player cannot start another run until this one ends (death, exit, or victory).</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Gameplay Actions</CardTitle>
          <CardDescription>Three main actions are available on every level, plus Exit.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 text-sm">

          <div className="border rounded-lg p-4 space-y-3">
            <h4 className="font-bold text-base flex items-center gap-2">
              <span className="bg-secondary text-secondary-foreground px-2 py-1 rounded text-xs">1</span>
              Explore Button
            </h4>
            <p>Exploring the current level produces one of three weighted random outcomes (configurable in Settings):</p>

            <div className="ml-4 space-y-3">
              <div className="border-l-4 border-green-500 pl-3">
                <p className="font-semibold text-green-600">Stat Boost ({boostPct}% chance — weight: {weightBoost})</p>
                <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                  <li>Randomly picks one stat: <strong>AF</strong>, <strong>DF</strong>, or <strong>HP</strong>.</li>
                  <li>Boost amount is random between the level's <strong>Boost Min</strong> and <strong>Boost Max</strong> (default: 1–5).</li>
                  <li>AF/DF boosts are added directly to the run's stats.</li>
                  <li>HP boosts increase both current HP and max HP by the boost amount.</li>
                  <li>The Boost Image (from Settings) is displayed.</li>
                </ul>
              </div>

              <div className="border-l-4 border-purple-500 pl-3">
                <p className="font-semibold text-purple-600">Treasure ({treasurePct}% chance — weight: {weightTreasure})</p>
                <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                  <li>Randomly picks one of the level's 3 configured treasures (Treasure 1, 2, or 3).</li>
                  <li>If no treasures are configured for this level, falls back to a <strong>Stat Boost</strong> instead.</li>
                  <li>Found treasures are <strong>held</strong> during the run — not awarded until the run ends.</li>
                  <li>The TSR (Treasures) counter increments.</li>
                  <li>The treasure's thumbnail image is displayed with a rarity-colored border.</li>
                </ul>
              </div>

              <div className="border-l-4 border-red-500 pl-3">
                <p className="font-semibold text-red-600">Trap ({trapPct}% chance — weight: {weightTrap})</p>
                <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                  <li>The player takes damage equal to the level's <strong>Trap Damage</strong> (default: 10).</li>
                  <li>If HP drops to 0 or below, the character <strong>dies</strong> and the run ends immediately.</li>
                  <li>On death: all held treasures are <strong>forfeited</strong>, the Death Loot Table (if configured) is rolled, and an end-of-run overlay appears.</li>
                  <li>The Trap Image (from Settings) is displayed.</li>
                </ul>
              </div>
            </div>

            <p className="text-muted-foreground">Each Explore action costs <strong>1 move</strong>. There is no limit on how many times you can explore a level.</p>
          </div>

          <div className="border rounded-lg p-4 space-y-3">
            <h4 className="font-bold text-base flex items-center gap-2">
              <span className="bg-destructive text-destructive-foreground px-2 py-1 rounded text-xs">2</span>
              Battle Button
            </h4>
            <p>Battles the NPC assigned to the current level. Disabled if no NPC is configured for the level.</p>

            <div className="ml-4 space-y-3">
              <div className="border-l-4 border-orange-500 pl-3">
                <p className="font-semibold">Combat Formula</p>
                <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                  <li>Turn-based combat runs for up to <strong>Max Battle Turns</strong> (default: 20).</li>
                  <li>Player AF includes base AF + equipped weapon AF bonus (based on weapon rarity).</li>
                  <li>Player DF includes base DF + equipped armor DF bonus (based on armor rarity).</li>
                  <li><strong>Hit Roll:</strong> Roll 1–100. Hit if roll &gt; (Base Hit Threshold − (Attacker AF − Defender DF)).</li>
                  <li><strong>Damage:</strong> Attacker AF × (Damage Multiplier / 100).</li>
                  <li>Player attacks first each turn. If the NPC dies, combat ends immediately (player wins).</li>
                  <li>If max turns are reached with both alive, the <strong>player loses</strong>.</li>
                </ul>
              </div>

              <div className="border-l-4 border-green-500 pl-3">
                <p className="font-semibold text-green-600">Victory</p>
                <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                  <li>Player is healed for a random amount between the level's <strong>Heal Min</strong> and <strong>Heal Max</strong> (default: 5–15).</li>
                  <li>If healed HP exceeds max HP, max HP is increased to match.</li>
                  <li>If the level has a <strong>Reward</strong> configured, it is distributed:
                    <ul className="list-disc pl-6 mt-1 space-y-1">
                      <li><strong>Gear rewards:</strong> Generated and added to <em>Tower Inventory</em> (temporary, this run only). Player is prompted to equip as weapon or armor.</li>
                      <li><strong>Non-gear rewards</strong> (gold, XP, materials, etc.): Distributed permanently to the player's account.</li>
                    </ul>
                  </li>
                  <li>Battle can only be won <strong>once per level</strong> (the Ascend button becomes available after a victory).</li>
                </ul>
              </div>

              <div className="border-l-4 border-red-500 pl-3">
                <p className="font-semibold text-red-600">Defeat (Death)</p>
                <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                  <li>The run ends immediately with status <code className="bg-muted px-1 rounded">death</code>.</li>
                  <li>All held treasures are <strong>forfeited</strong>.</li>
                  <li>The Death Loot Table (if configured in Settings) is rolled.</li>
                  <li>An end-of-run overlay shows level reached, total moves, and a Share to X button.</li>
                  <li>Admin users see an additional <strong>Death Analysis</strong> panel with the full math log.</li>
                </ul>
              </div>
            </div>

            <p className="text-muted-foreground">Each Battle action costs <strong>1 move</strong>.</p>
          </div>

          <div className="border rounded-lg p-4 space-y-3">
            <h4 className="font-bold text-base flex items-center gap-2">
              <span className="bg-primary text-primary-foreground px-2 py-1 rounded text-xs">3</span>
              Ascend Button
            </h4>
            <p>Moves the player up to the next level. Only enabled after winning a battle on the current level.</p>

            <div className="ml-4 space-y-3">
              <div className="border-l-4 border-blue-500 pl-3">
                <p className="font-semibold">Normal Ascent (Levels 1–99)</p>
                <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                  <li>Current level increments by 1.</li>
                  <li>The "battled on this level" flag resets, requiring a new battle victory before ascending again.</li>
                  <li>A new NPC enemy appears for the next level.</li>
                </ul>
              </div>

              <div className="border-l-4 border-yellow-500 pl-3">
                <p className="font-semibold text-yellow-600">Victory (Level 100)</p>
                <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                  <li>Ascending from Level 100 triggers <strong>Victory</strong>.</li>
                  <li>The run ends with status <code className="bg-muted px-1 rounded">victory</code>.</li>
                  <li>All held treasures are <strong>awarded</strong> to the player's inventory.</li>
                  <li>The Victory Loot Table (if configured in Settings) is rolled.</li>
                  <li>An end-of-run overlay shows level reached, total moves, treasures collected, and a Share to X button.</li>
                </ul>
              </div>
            </div>

            <p className="text-muted-foreground">Each Ascend action costs <strong>1 move</strong>.</p>
          </div>

          <div className="border rounded-lg p-4 space-y-3">
            <h4 className="font-bold text-base flex items-center gap-2">
              <span className="bg-muted text-muted-foreground px-2 py-1 rounded text-xs">4</span>
              Exit Button
            </h4>
            <p>Voluntarily ends the run and leaves The Tower.</p>
            <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
              <li>The run ends with status <code className="bg-muted px-1 rounded">exit</code>.</li>
              <li>All held treasures are <strong>awarded</strong> to the player's inventory.</li>
              <li>The Exit Loot Table (if configured in Settings) is rolled.</li>
              <li>An end-of-run overlay shows level reached, total moves, treasures collected, and a Share to X button.</li>
              <li>Available at any time during an active run.</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Gear System</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>
            Gear found in The Tower is <strong>temporary</strong> — it only exists for the duration of the current run and is not added to the player's permanent collection.
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li>When a gear reward drops after a battle victory, the player is prompted to equip it as either a <strong>Weapon</strong> or <strong>Armor</strong> (validated by gear type).</li>
            <li>Equipping a weapon adds an <strong>AF bonus</strong> to battles based on the gear's rarity (number of affixes):
              <div className="grid grid-cols-3 gap-2 mt-2 ml-4">
                <div className="bg-muted/50 p-2 rounded text-center"><span className="text-gray-500">Common (1)</span></div>
                <div className="bg-muted/50 p-2 rounded text-center"><span className="text-green-500">Uncommon (2)</span></div>
                <div className="bg-muted/50 p-2 rounded text-center"><span className="text-blue-500">Rare (3)</span></div>
                <div className="bg-muted/50 p-2 rounded text-center"><span className="text-purple-500">Epic (4)</span></div>
                <div className="bg-muted/50 p-2 rounded text-center"><span className="text-yellow-500">Legendary (5)</span></div>
                <div className="bg-muted/50 p-2 rounded text-center"><span className="text-red-500">Radiant (6+)</span></div>
              </div>
            </li>
            <li>Equipping armor adds a <strong>DF bonus</strong> to battles, following the same rarity tiers.</li>
            <li>AF/DF bonuses from gear are configurable in the Settings tab under "Weapon Rarity AF Bonuses" and "Armor Rarity DF Bonuses".</li>
            <li>Only one weapon and one armor can be equipped at a time. New gear replaces the old.</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Treasures</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <ul className="list-disc pl-6 space-y-2">
            <li>Each level can have up to <strong>3 treasures</strong> assigned (Treasure 1, 2, 3).</li>
            <li>When the Explore action rolls "Treasure," one of the configured treasures is picked randomly.</li>
            <li>Found treasures are <strong>held in escrow</strong> during the run — shown by the TSR counter.</li>
            <li>On <strong>Exit or Victory</strong>: held treasures are permanently awarded to the player's inventory.</li>
            <li>On <strong>Death</strong>: all held treasures are <strong>forfeited</strong> (lost).</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">End-of-Run Loot Tables</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>Three separate Loot Tables can be configured in the Settings tab, one for each run-ending outcome:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong>Death Loot Table:</strong> Rolled when the player dies (battle defeat or trap). Treasures are forfeited but this loot table still fires.</li>
            <li><strong>Exit Loot Table:</strong> Rolled when the player voluntarily exits. Treasures are awarded.</li>
            <li><strong>Victory Loot Table:</strong> Rolled when the player conquers Level 100 and ascends. Treasures are awarded.</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Display Stats During a Run</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>The gameplay screen shows a 3-column layout with the following stats:</p>
          <div className="grid grid-cols-2 gap-3 mt-2">
            <div className="bg-muted/50 p-3 rounded">
              <p className="font-semibold">Left Column</p>
              <ul className="list-disc pl-4 text-muted-foreground space-y-1 mt-1">
                <li><strong>Portrait:</strong> The run character's portrait and name</li>
                <li><strong>HP:</strong> Current/Max with progress bar</li>
                <li><strong>AF:</strong> Attack Factor (includes weapon bonus if equipped)</li>
                <li><strong>WPN:</strong> Equipped weapon thumbnail or empty state</li>
              </ul>
            </div>
            <div className="bg-muted/50 p-3 rounded">
              <p className="font-semibold">Right Column</p>
              <ul className="list-disc pl-4 text-muted-foreground space-y-1 mt-1">
                <li><strong>Exit:</strong> Button to leave The Tower</li>
                <li><strong>TSR:</strong> Treasures found count</li>
                <li><strong>DF:</strong> Defense Factor (includes armor bonus if equipped)</li>
                <li><strong>ARM:</strong> Equipped armor thumbnail or empty state</li>
              </ul>
            </div>
          </div>
          <div className="bg-muted/50 p-3 rounded mt-2">
            <p className="font-semibold">Center Column</p>
            <p className="text-muted-foreground mt-1">The Tower image with current <strong>Level</strong> and <strong>Moves</strong> counter overlaid at the bottom.</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Achievement Tracking</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>The following stats are tracked and can trigger achievements:</p>
          <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
            <li><strong>tower_runs:</strong> Incremented whenever any run ends (death, exit, or victory).</li>
            <li><strong>tower_wins:</strong> Incremented on victory (reaching Level 100).</li>
            <li><strong>tower_deaths:</strong> Incremented on death (battle defeat or trap death).</li>
            <li><strong>treasures_found:</strong> Incremented by the number of treasures awarded on exit/victory.</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Admin-Only Features</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <ul className="list-disc pl-6 space-y-2">
            <li><strong>Death Analysis:</strong> When an admin's character dies, a detailed math log panel appears showing every action taken during the run (explores, battles with roll details, damage, heals). Non-admin players do not see this.</li>
            <li><strong>Math Log Toggle:</strong> Admin users can expand/collapse the full math log during an active run to inspect all combat rolls and explore outcomes.</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
