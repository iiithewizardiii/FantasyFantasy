import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Target, Clock, Percent, Calculator, Package, Tag, Zap, RotateCcw, Heart, TrendingUp, Layers, MessageSquare } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { MissionConfig, LootTable, MissionLevelLootTable } from "@shared/schema";

// Stats available for mission checks
const STAT_FIELDS = [
  { key: 'checkNameStrength', label: 'Strength Check Name', stat: 'STR' },
  { key: 'checkNameIntelligence', label: 'Intelligence Check Name', stat: 'INT' },
  { key: 'checkNameAwareness', label: 'Awareness Check Name', stat: 'AWR' },
  { key: 'checkNameSpeed', label: 'Speed Check Name', stat: 'SPD' },
  { key: 'checkNameCharisma', label: 'Charisma Check Name', stat: 'CHA' },
  { key: 'checkNameAccuracy', label: 'Accuracy Check Name', stat: 'ACC' },
  { key: 'checkNameXFactor', label: 'X-Factor Check Name', stat: 'X-FAC' },
  { key: 'checkNameConstitution', label: 'Constitution Check Name', stat: 'CON' },
] as const;

const DEFAULT_THRESHOLDS = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100];

export function AdminMissionConfig() {
  const { toast } = useToast();
  const [editedConfig, setEditedConfig] = useState<Partial<MissionConfig>>({});
  const [editedThresholds, setEditedThresholds] = useState<number[] | null>(null);

  const { data: config, isLoading } = useQuery<MissionConfig>({
    queryKey: ['/api/admin/mission-config'],
  });

  const { data: lootTables } = useQuery<LootTable[]>({
    queryKey: ['/api/loot-tables'],
  });

  const { data: levelLootTables } = useQuery<MissionLevelLootTable[]>({
    queryKey: ['/api/admin/mission-level-loot-tables'],
  });

  const updateLevelLootTableMutation = useMutation({
    mutationFn: async ({ level, lootTableId }: { level: number; lootTableId: number | null }) => {
      return apiRequest("PUT", `/api/admin/mission-level-loot-tables/${level}`, { lootTableId });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/admin/mission-level-loot-tables'] });
      toast({ title: "Success", description: "Level loot table updated" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (updates: Partial<MissionConfig>) => {
      return apiRequest("PATCH", "/api/admin/mission-config", updates);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/admin/mission-config'] });
      toast({ title: "Success", description: "Mission configuration updated successfully" });
      setEditedConfig({});
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleInputChange = (field: keyof MissionConfig, value: string | number | null) => {
    if (field === 'lootTableId') {
      setEditedConfig(prev => ({ ...prev, [field]: value === 'none' ? null : Number(value) }));
    } else if (field === 'baseChance' || field === 'statMultiplier') {
      // Decimal fields must be sent as strings to match schema
      setEditedConfig(prev => ({ ...prev, [field]: String(value) }));
    } else if (field.startsWith('checkName')) {
      // Handle text fields for check names
      setEditedConfig(prev => ({ ...prev, [field]: value }));
    } else if (field === 'checkIntervalSeconds' || field === 'checkFailHpPenalty') {
      // Integer fields
      const numValue = typeof value === 'string' ? parseInt(value, 10) : value;
      if (typeof numValue === 'number' && !isNaN(numValue)) {
        setEditedConfig(prev => ({ ...prev, [field]: numValue }));
      }
    } else if (field === 'missionMode') {
      // Mission mode enum field
      setEditedConfig(prev => ({ ...prev, [field]: value as 'turns' | 'auto' }));
    } else {
      // Default: keep as-is
      setEditedConfig(prev => ({ ...prev, [field]: value }));
    }
  };
  
  const getTextValue = (field: keyof MissionConfig): string => {
    if (field in editedConfig) {
      return String(editedConfig[field] ?? 'Default');
    }
    return String((config as any)?.[field] ?? 'Default');
  };

  const handleSave = () => {
    const updates: Partial<MissionConfig> = { ...editedConfig };
    if (editedThresholds !== null) {
      (updates as any).levelCheckThresholds = editedThresholds;
    }
    if (Object.keys(updates).length > 0) {
      updateMutation.mutate(updates);
      setEditedThresholds(null);
    }
  };

  const handleCancel = () => {
    setEditedConfig({});
    setEditedThresholds(null);
  };

  const getThresholds = (): number[] => {
    if (editedThresholds !== null) return editedThresholds;
    return (config?.levelCheckThresholds as number[]) || DEFAULT_THRESHOLDS;
  };

  const handleThresholdChange = (levelIndex: number, value: string) => {
    const numValue = parseInt(value, 10);
    if (isNaN(numValue) || numValue < 1) return;
    
    const currentThresholds = getThresholds();
    const newThresholds = [...currentThresholds];
    newThresholds[levelIndex] = numValue;
    setEditedThresholds(newThresholds);
  };

  const hasChanges = Object.keys(editedConfig).length > 0 || editedThresholds !== null;

  const getValue = (field: keyof MissionConfig): number | string | null => {
    if (field in editedConfig) {
      return editedConfig[field] as number | string | null;
    }
    return config?.[field] ?? null;
  };

  const getLootTableValue = (): string => {
    const value = getValue('lootTableId');
    if (value === null || value === undefined) return 'none';
    return String(value);
  };

  const getSelectedLootTableName = (): string => {
    const tableId = getValue('lootTableId');
    if (!tableId || !lootTables) return 'No loot table selected';
    const table = lootTables.find(t => t.id === Number(tableId));
    return table?.name || 'Unknown table';
  };

  if (isLoading) {
    return <div className="p-6">Loading mission configuration...</div>;
  }

  if (!config) {
    return <div className="p-6">No mission configuration found</div>;
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <Target className="h-8 w-8" />
          Mission Configuration
        </h1>
        <p className="text-muted-foreground">
          Configure idle mission parameters including check intervals, success chances, and loot drops
        </p>
      </div>

      <div className="space-y-6">
        {/* Mission Mode Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5" />
              Mission Mode
            </CardTitle>
            <CardDescription>
              Choose how mission checks are processed for new missions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between max-w-md p-4 rounded-lg border bg-muted/50">
              <div className="flex items-center gap-3">
                <RotateCcw className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Turns</p>
                  <p className="text-sm text-muted-foreground">Player clicks to check</p>
                </div>
              </div>
              <Switch
                checked={(getValue('missionMode') as string) === 'auto'}
                onCheckedChange={(checked) => handleInputChange('missionMode', checked ? 'auto' : 'turns')}
                data-testid="switch-mission-mode"
              />
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="font-medium">Auto</p>
                  <p className="text-sm text-muted-foreground">Checks run automatically</p>
                </div>
                <Zap className="h-5 w-5 text-muted-foreground" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-3">
              <strong>Turns:</strong> Player clicks "Roll Check" when the timer reaches zero. <br />
              <strong>Auto:</strong> Checks run automatically. Player can check in anytime to see progress and claim or abandon.
            </p>
          </CardContent>
        </Card>

        {/* Check Interval Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Check Interval
            </CardTitle>
            <CardDescription>
              How often the system checks if a character succeeds on their mission
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="checkIntervalSeconds">Check Interval (seconds)</Label>
                <Input
                  id="checkIntervalSeconds"
                  type="number"
                  min="5"
                  max="3600"
                  value={getValue('checkIntervalSeconds') || 30}
                  onChange={(e) => handleInputChange('checkIntervalSeconds', e.target.value)}
                  data-testid="input-check-interval"
                />
                <p className="text-sm text-muted-foreground">
                  Default: 30 seconds. How frequently the mission system evaluates success/failure.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Base Chance Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Percent className="h-5 w-5" />
              Base Success Chance
            </CardTitle>
            <CardDescription>
              The baseline chance for mission success before stat modifiers
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="baseChance">Base Chance (%)</Label>
                <Input
                  id="baseChance"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={getValue('baseChance') || 50}
                  onChange={(e) => handleInputChange('baseChance', e.target.value)}
                  data-testid="input-base-chance"
                />
                <p className="text-sm text-muted-foreground">
                  Default: 50%. Characters start with this chance, modified by their stats.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stat Multiplier Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5" />
              Stat Multiplier
            </CardTitle>
            <CardDescription>
              How much character stats affect mission success rate
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="statMultiplier">Stat Multiplier</Label>
                <Input
                  id="statMultiplier"
                  type="number"
                  step="0.01"
                  min="0"
                  max="10"
                  value={getValue('statMultiplier') || 2.0}
                  onChange={(e) => handleInputChange('statMultiplier', e.target.value)}
                  data-testid="input-stat-multiplier"
                />
                <p className="text-sm text-muted-foreground">
                  Default: 2.0. Higher values make character stats more impactful on mission success.
                </p>
              </div>
              <div className="p-4 bg-muted rounded-md">
                <p className="text-sm font-medium mb-2">Success Formula:</p>
                <code className="text-xs">
                  Success Chance = Base Chance + (Relevant Stat × Stat Multiplier)
                </code>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* HP Penalty Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="h-5 w-5" />
              Check Fail HP Penalty
            </CardTitle>
            <CardDescription>
              How much HP characters lose when they fail a mission check
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="checkFailHpPenalty">HP Penalty</Label>
                <Input
                  id="checkFailHpPenalty"
                  type="number"
                  min="1"
                  max="100"
                  value={getValue('checkFailHpPenalty') || 5}
                  onChange={(e) => handleInputChange('checkFailHpPenalty', e.target.value)}
                  data-testid="input-check-fail-hp-penalty"
                />
                <p className="text-sm text-muted-foreground">
                  Default: 5. When a character fails a mission check, they lose this amount of HP. 
                  Characters die and fail the mission when their HP reaches 0.
                </p>
              </div>
              <div className="p-4 bg-muted rounded-md">
                <p className="text-sm font-medium mb-2">Death Mechanic:</p>
                <code className="text-xs">
                  On Failed Check: Current HP = Current HP - HP Penalty<br />
                  If Current HP ≤ 0: Character dies, Mission fails
                </code>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Dashboard Status Strings Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Dashboard Status Strings
            </CardTitle>
            <CardDescription>
              Customize the status messages shown on the Dashboard Missions card
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label htmlFor="activeStatusLabel">Active Mission Label</Label>
                <Input
                  id="activeStatusLabel"
                  type="text"
                  value={getTextValue('activeStatusLabel')}
                  onChange={(e) => handleInputChange('activeStatusLabel' as keyof MissionConfig, e.target.value)}
                  placeholder="{count} Active Mission{s}"
                />
                <p className="text-sm text-muted-foreground">
                  Use <code>{'{count}'}</code> for mission count, <code>{'{s}'}</code> for plural "s"
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="failedStatusLabel">Failed Mission Label</Label>
                <Input
                  id="failedStatusLabel"
                  type="text"
                  value={getTextValue('failedStatusLabel')}
                  onChange={(e) => handleInputChange('failedStatusLabel' as keyof MissionConfig, e.target.value)}
                  placeholder="{count} Mission{s} Failed"
                />
                <p className="text-sm text-muted-foreground">
                  Shown in <span className="text-destructive font-medium">red</span> when mission has failed. Use <code>{'{count}'}</code> and <code>{'{s}'}</code>.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="failedStatusMessage">Failed Mission Message</Label>
                <Input
                  id="failedStatusMessage"
                  type="text"
                  value={getTextValue('failedStatusMessage')}
                  onChange={(e) => handleInputChange('failedStatusMessage' as keyof MissionConfig, e.target.value)}
                  placeholder="{characterName} has disgraced you."
                />
                <p className="text-sm text-muted-foreground">
                  Secondary message shown below the failed label. Use <code>{'{characterName}'}</code> for the character name.
                </p>
              </div>
              <div className="p-4 bg-muted rounded-md">
                <p className="text-sm font-medium mb-2">Available Placeholders:</p>
                <code className="text-xs">
                  {'{count}'} - Number of missions<br />
                  {'{s}'} - Adds "s" if count {'>'} 1<br />
                  {'{characterName}'} - Character's name
                </code>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Level Progression Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Level Progression Thresholds
            </CardTitle>
            <CardDescription>
              Set the number of successful checks needed to reach each level (1-20). Thresholds are cumulative.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="p-4 bg-muted rounded-md mb-4">
              <p className="text-sm font-medium mb-2">How Level Progression Works:</p>
              <code className="text-xs">
                Thresholds are cumulative. Example: Level 2 = 5, Level 3 = 10<br />
                → Need 5 successes to reach L2, then 15 total (5+10) for L3<br />
                Total needed = sum of all thresholds up to current level
              </code>
            </div>
            <Tabs defaultValue="2-6" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="2-6">Levels 2-6</TabsTrigger>
                <TabsTrigger value="7-11">Levels 7-11</TabsTrigger>
                <TabsTrigger value="12-16">Levels 12-16</TabsTrigger>
                <TabsTrigger value="17-20">Levels 17-20</TabsTrigger>
              </TabsList>
              {[
                { range: "2-6", levels: [0, 1, 2, 3, 4] },
                { range: "7-11", levels: [5, 6, 7, 8, 9] },
                { range: "12-16", levels: [10, 11, 12, 13, 14] },
                { range: "17-20", levels: [15, 16, 17, 18] },
              ].map(({ range, levels }) => (
                <TabsContent key={range} value={range} className="mt-4">
                  <div className="grid gap-3 md:grid-cols-5">
                    {levels.map((levelIndex) => {
                      const targetLevel = levelIndex + 2;
                      const thresholds = getThresholds();
                      const currentValue = thresholds[levelIndex] || DEFAULT_THRESHOLDS[levelIndex];
                      const cumulativeTotal = thresholds.slice(0, levelIndex + 1).reduce((sum, val) => sum + val, 0);
                      
                      return (
                        <div key={levelIndex} className="space-y-1 p-3 border rounded-lg">
                          <Label className="text-sm font-medium">To Level {targetLevel}</Label>
                          <Input
                            type="number"
                            min="1"
                            max="1000"
                            value={currentValue}
                            onChange={(e) => handleThresholdChange(levelIndex, e.target.value)}
                            className="w-full"
                          />
                          <p className="text-xs text-muted-foreground">
                            +{currentValue} → {cumulativeTotal} total
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>

        {/* Loot Table Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Default Loot Table
            </CardTitle>
            <CardDescription>
              The fallback loot table used when no level-specific table is set
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="lootTableId">Loot Table</Label>
                <Select
                  value={getLootTableValue()}
                  onValueChange={(value) => handleInputChange('lootTableId', value)}
                  data-testid="select-loot-table"
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a loot table" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No loot table</SelectItem>
                    {lootTables?.map((table) => (
                      <SelectItem key={table.id} value={String(table.id)}>
                        {table.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground">
                  When a character succeeds on a mission check, they receive a drop from this table.
                </p>
                {getValue('lootTableId') && (
                  <div className="p-3 bg-muted rounded-md">
                    <p className="text-sm">
                      <span className="font-medium">Current:</span> {getSelectedLootTableName()}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Level-Specific Loot Tables Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className="h-5 w-5" />
              Level-Specific Loot Tables
            </CardTitle>
            <CardDescription>
              Configure unique loot tables for each mission level (1-20). Levels without a table use the default.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="1-5" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="1-5">Levels 1-5</TabsTrigger>
                <TabsTrigger value="6-10">Levels 6-10</TabsTrigger>
                <TabsTrigger value="11-15">Levels 11-15</TabsTrigger>
                <TabsTrigger value="16-20">Levels 16-20</TabsTrigger>
              </TabsList>
              {[
                { range: "1-5", levels: [1, 2, 3, 4, 5] },
                { range: "6-10", levels: [6, 7, 8, 9, 10] },
                { range: "11-15", levels: [11, 12, 13, 14, 15] },
                { range: "16-20", levels: [16, 17, 18, 19, 20] },
              ].map(({ range, levels }) => (
                <TabsContent key={range} value={range} className="mt-4">
                  <div className="grid gap-4 md:grid-cols-5">
                    {levels.map((level) => {
                      const levelConfig = levelLootTables?.find(l => l.level === level);
                      const currentLootTableId = levelConfig?.lootTableId;
                      const currentTableName = currentLootTableId 
                        ? lootTables?.find(t => t.id === currentLootTableId)?.name 
                        : 'Default';
                      
                      return (
                        <div key={level} className="space-y-2 p-3 border rounded-lg">
                          <Label className="text-sm font-medium">Level {level}</Label>
                          <Select
                            value={currentLootTableId ? String(currentLootTableId) : 'default'}
                            onValueChange={(value) => {
                              const lootTableId = value === 'default' ? null : Number(value);
                              updateLevelLootTableMutation.mutate({ level, lootTableId });
                            }}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select table" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="default">Use Default</SelectItem>
                              {lootTables?.map((table) => (
                                <SelectItem key={table.id} value={String(table.id)}>
                                  {table.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <p className="text-xs text-muted-foreground truncate">
                            {currentTableName}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </TabsContent>
              ))}
            </Tabs>
            <p className="text-sm text-muted-foreground mt-4">
              Higher levels can have better loot tables with rarer rewards. Changes save automatically.
            </p>
          </CardContent>
        </Card>

        {/* Check Names Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Tag className="h-5 w-5" />
              Check Names
            </CardTitle>
            <CardDescription>
              Name each type of stat check that appears in the Mission Log. Each check uses a single random stat.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {STAT_FIELDS.map(({ key, label, stat }) => (
                <div key={key} className="space-y-2">
                  <Label htmlFor={key} className="text-sm">
                    {stat} - {label.replace(' Check Name', '')}
                  </Label>
                  <Input
                    id={key}
                    type="text"
                    value={getTextValue(key as keyof MissionConfig)}
                    onChange={(e) => handleInputChange(key as keyof MissionConfig, e.target.value)}
                    placeholder="Default"
                    data-testid={`input-${key}`}
                  />
                </div>
              ))}
            </div>
            <p className="text-sm text-muted-foreground mt-4">
              When a mission check occurs, one stat is randomly selected. The check name for that stat will appear in the Mission Log.
            </p>
          </CardContent>
        </Card>

        {/* Save/Cancel Buttons */}
        {hasChanges && (
          <div className="flex gap-4 sticky bottom-4 bg-background p-4 border rounded-lg shadow-lg">
            <Button
              onClick={handleSave}
              disabled={updateMutation.isPending}
              data-testid="button-save-config"
            >
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
            <Button
              variant="outline"
              onClick={handleCancel}
              disabled={updateMutation.isPending}
              data-testid="button-cancel-config"
            >
              Cancel
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminMissionConfig;
