import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TowerSettings, TowerLevel, Npc, LootTable, Image as RpgImage, Treasure, Reward, ShareConfig } from "@shared/schema";
import { useState, useEffect } from "react";
import { Loader2, Save, Wand2, Settings, Layers, ChevronDown, ChevronUp, Trash2, Copy, Share2, Info } from "lucide-react";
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
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="settings" data-testid="tab-settings">
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </TabsTrigger>
          <TabsTrigger value="levels" data-testid="tab-levels">
            <Layers className="h-4 w-4 mr-2" />
            Levels
          </TabsTrigger>
        </TabsList>

        <TabsContent value="settings">
          <TowerSettingsTab />
        </TabsContent>

        <TabsContent value="levels">
          <TowerLevelsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

const DEFAULT_TOWER_SHARE_TEMPLATE = "I just ran the Tower and {outcome} on Level {level} after {moves} moves.";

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

  const { data: shareConfig } = useQuery<ShareConfig | null>({
    queryKey: ['/api/share-configs', 'tower'],
    queryFn: async () => {
      const response = await fetch('/api/share-configs/tower');
      if (response.status === 404) return null;
      if (!response.ok) throw new Error('Failed to fetch');
      return response.json();
    },
  });

  const [formData, setFormData] = useState<Partial<TowerSettings>>({});
  const [shareTextTemplate, setShareTextTemplate] = useState(DEFAULT_TOWER_SHARE_TEMPLATE);
  const [shareLinkUrl, setShareLinkUrl] = useState("");

  useEffect(() => {
    if (shareConfig) {
      setShareTextTemplate(shareConfig.textTemplate || DEFAULT_TOWER_SHARE_TEMPLATE);
      setShareLinkUrl(shareConfig.linkUrl || "");
    }
  }, [shareConfig]);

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

  const shareConfigMutation = useMutation({
    mutationFn: async (data: { textTemplate: string; linkUrl: string }) => {
      return apiRequest("PUT", "/api/share-configs/tower", data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/share-configs', 'tower'] });
    },
    onError: (error: Error) => {
      toast({ title: "Error saving share config", description: error.message, variant: "destructive" });
    },
  });

  const handleSave = () => {
    updateMutation.mutate(effectiveData);
    shareConfigMutation.mutate({ textTemplate: shareTextTemplate, linkUrl: shareLinkUrl });
  };

  const sharePreviewText = shareTextTemplate
    .replace("{outcome}", "won")
    .replace("{level}", "5")
    .replace("{moves}", "12");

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
          <div className="flex items-center gap-2">
            <Share2 className="h-5 w-5 text-primary" />
            <CardTitle>Share to X Configuration</CardTitle>
          </div>
          <CardDescription>Configure the message players see when sharing their Tower results to X (Twitter)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="shareTextTemplate">Share Text Template</Label>
            <Textarea
              id="shareTextTemplate"
              value={shareTextTemplate}
              onChange={(e) => setShareTextTemplate(e.target.value)}
              placeholder="Enter the share text template..."
              className="min-h-[80px]"
              data-testid="input-share-text-template"
            />
            <div className="flex items-start gap-2 text-sm text-muted-foreground">
              <Info className="h-4 w-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-medium mb-1">Available placeholders:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li><code className="bg-muted px-1 rounded">{"{outcome}"}</code> - "won", "lost", or "exited"</li>
                  <li><code className="bg-muted px-1 rounded">{"{level}"}</code> - The level number reached</li>
                  <li><code className="bg-muted px-1 rounded">{"{moves}"}</code> - Total moves made</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="shareLinkUrl">Link URL (optional)</Label>
            <Input
              id="shareLinkUrl"
              value={shareLinkUrl}
              onChange={(e) => setShareLinkUrl(e.target.value)}
              placeholder="https://fantasyfantasy.com/tower"
              data-testid="input-share-link-url"
            />
            <p className="text-sm text-muted-foreground">
              URL appended to shares. Users can click through to this page.
            </p>
          </div>

          <div className="pt-3 border-t">
            <Label className="text-sm font-medium">Preview</Label>
            <div className="mt-2 bg-muted/50 p-3 rounded-lg">
              <p className="text-sm italic" data-testid="text-share-preview">{sharePreviewText}</p>
              {shareLinkUrl && (
                <p className="text-sm text-blue-500 mt-1">{shareLinkUrl}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Button 
        onClick={handleSave} 
        disabled={updateMutation.isPending || shareConfigMutation.isPending}
        className="w-full"
        data-testid="button-save-settings"
      >
        {(updateMutation.isPending || shareConfigMutation.isPending) ? (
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
