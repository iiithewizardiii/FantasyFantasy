import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Plus, Trash2, Edit, ChevronDown, ChevronRight, Calculator, Package, Save, Settings, Loader2, ArrowUpCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { getGearName } from "@shared/gearUtils";
import type { GearPercentagesConfig } from "@shared/schema";

type EffectType = 'stat' | 'trigger' | 'damage';
type StatType = 'hp' | 'strength' | 'intelligence' | 'awareness' | 'accuracy' | 'speed' | 'charisma' | 'xFactor' | 'constitution';
type TargetType = 'self' | 'enemy';

interface Effect {
  type: EffectType;
  stat?: StatType;
  value?: number;
  minDamage?: number;
  maxDamage?: number;
  rounds?: number;
  target?: TargetType;
  triggeredEffect?: Effect;
}

interface GearEffect {
  id: number;
  name: string;
  section: string;
  subsection: string;
  effects: Effect[];
  thumbnailId?: number | null;
}

interface Image {
  id: number;
  name: string;
  imageData: string;
  category: string;
}

interface GearDrop {
  id: number;
  name: string;
  dropType: 'weapon' | 'armor' | 'item' | 'random';
  dropMode: 'random' | 'specific';
  specificInventoryId: number | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

interface InventoryItem {
  id: number;
  userId: number;
  itemType: string;
  itemId: number;
  quantity: number;
  gearPayload?: any;
  createdAt: string;
}

const SECTIONS = ['weapon', 'armor', 'item'] as const;
const SUBSECTIONS = ['modifier', 'prefix', 'item', 'suffix', 'legendary', 'radiant'] as const;
const STATS: StatType[] = ['hp', 'strength', 'intelligence', 'awareness', 'accuracy', 'speed', 'charisma', 'xFactor', 'constitution'];
const DROP_TYPES = ['weapon', 'armor', 'item', 'random'] as const;

export function AdminGear() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingEffect, setEditingEffect] = useState<GearEffect | null>(null);
  const [currentSection, setCurrentSection] = useState<string>('');
  const [currentSubsection, setCurrentSubsection] = useState<string>('');
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  
  // Combinations dialog state
  const [combinationsDialogOpen, setCombinationsDialogOpen] = useState(false);
  const [combinationsSection, setCombinationsSection] = useState<string | null>(null);
  
  // Gear Drops dialog state
  const [dropsDialogOpen, setDropsDialogOpen] = useState(false);
  const [editingDrop, setEditingDrop] = useState<GearDrop | null>(null);
  const [dropName, setDropName] = useState('');
  const [dropType, setDropType] = useState<'weapon' | 'armor' | 'item' | 'random'>('random');
  const [dropMode, setDropMode] = useState<'random' | 'specific'>('random');
  const [specificInventoryId, setSpecificInventoryId] = useState<number | null>(null);
  const [dropActive, setDropActive] = useState(true);
  const [allowedRarities, setAllowedRarities] = useState<string[]>(['common', 'uncommon', 'rare', 'epic', 'legendary', 'radiant']);
  
  const RARITY_OPTIONS = [
    { value: 'common', label: 'Common', color: 'text-gray-500' },
    { value: 'uncommon', label: 'Uncommon', color: 'text-green-500' },
    { value: 'rare', label: 'Rare', color: 'text-blue-500' },
    { value: 'epic', label: 'Epic', color: 'text-purple-500' },
    { value: 'legendary', label: 'Legendary', color: 'text-yellow-500' },
    { value: 'radiant', label: 'Radiant', color: 'text-red-500' },
  ];
  
  // Form state
  const [name, setName] = useState('');
  const [effects, setEffects] = useState<Effect[]>([]);
  const [thumbnailId, setThumbnailId] = useState<number | null>(null);
  const [selectedImageCategory, setSelectedImageCategory] = useState<string>('All');
  const [upgradesToId, setUpgradesToId] = useState<number | null>(null);

  // Gear Drop Percentages state (for game drops)
  const [weaponPercentages, setWeaponPercentages] = useState({
    oneAffixPercent: 10, twoAffixPercent: 20, threeAffixPercent: 30, 
    fourAffixPercent: 35, legendPercent: 5, radiantPercent: 0
  });
  const [armorPercentages, setArmorPercentages] = useState({
    oneAffixPercent: 10, twoAffixPercent: 20, threeAffixPercent: 30, 
    fourAffixPercent: 35, legendPercent: 5, radiantPercent: 0
  });
  const [itemPercentages, setItemPercentages] = useState({
    oneAffixPercent: 10, twoAffixPercent: 20, threeAffixPercent: 30, 
    fourAffixPercent: 35, legendPercent: 5, radiantPercent: 0
  });

  // Fetch all gear effects
  const { data: allEffects = [], isLoading } = useQuery<GearEffect[]>({
    queryKey: ['/api/gear-effects'],
  });

  // Fetch all images for thumbnail selection
  const { data: images = [] } = useQuery<Image[]>({
    queryKey: ['/api/images'],
  });

  // Fetch all gear drops
  const { data: gearDrops = [] } = useQuery<GearDrop[]>({
    queryKey: ['/api/gear-drops'],
  });

  // Fetch gear inventory by section (for specific drop selection)
  const { data: availableGear = [], isLoading: gearInventoryLoading } = useQuery<InventoryItem[]>({
    queryKey: ['/api/inventory/gear', dropType],
    enabled: dropsDialogOpen && dropMode === 'specific' && dropType !== 'random',
    queryFn: async () => {
      if (dropType === 'random') return [];
      const response = await fetch(`/api/inventory/gear/${dropType}`);
      if (!response.ok) throw new Error('Failed to fetch gear inventory');
      return response.json();
    },
  });

  // Create image lookup map
  const imageMap = new Map(images.map(img => [img.id, img]));

  // Fetch saved gear drop percentages
  const { data: savedPercentages } = useQuery<GearPercentagesConfig[]>({
    queryKey: ['/api/gear/percentages'],
  });

  // Load saved percentages when data is available
  useEffect(() => {
    if (savedPercentages) {
      savedPercentages.forEach((config) => {
        if (config.section === 'weapon') {
          setWeaponPercentages({
            oneAffixPercent: config.oneAffixPercent,
            twoAffixPercent: config.twoAffixPercent,
            threeAffixPercent: config.threeAffixPercent,
            fourAffixPercent: config.fourAffixPercent,
            legendPercent: config.legendPercent,
            radiantPercent: config.radiantPercent
          });
        } else if (config.section === 'armor') {
          setArmorPercentages({
            oneAffixPercent: config.oneAffixPercent,
            twoAffixPercent: config.twoAffixPercent,
            threeAffixPercent: config.threeAffixPercent,
            fourAffixPercent: config.fourAffixPercent,
            legendPercent: config.legendPercent,
            radiantPercent: config.radiantPercent
          });
        } else if (config.section === 'item') {
          setItemPercentages({
            oneAffixPercent: config.oneAffixPercent,
            twoAffixPercent: config.twoAffixPercent,
            threeAffixPercent: config.threeAffixPercent,
            fourAffixPercent: config.fourAffixPercent,
            legendPercent: config.legendPercent,
            radiantPercent: config.radiantPercent
          });
        }
      });
    }
  }, [savedPercentages]);

  // Save percentages mutations
  const savePercentagesMutation = useMutation({
    mutationFn: async ({ section, percentages }: { section: string; percentages: typeof weaponPercentages }) => {
      return apiRequest("POST", `/api/gear/percentages/${section}`, percentages);
    },
    onSuccess: (_, { section }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/gear/percentages"] });
      toast({ title: "Saved", description: `${section.charAt(0).toUpperCase() + section.slice(1)} drop percentages saved` });
    },
    onError: (_, { section }) => {
      toast({ title: "Error", description: `Failed to save ${section} percentages`, variant: "destructive" });
    }
  });

  // Fetch combinations data when dialog is open
  const { data: combinationsData, isLoading: combinationsLoading } = useQuery({
    queryKey: ['/api/gear/combinations', combinationsSection],
    enabled: combinationsDialogOpen,
    queryFn: async () => {
      const url = combinationsSection 
        ? `/api/gear/combinations?section=${combinationsSection}`
        : '/api/gear/combinations';
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch combinations');
      return response.json();
    },
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: { name: string; section: string; subsection: string; effects: Effect[]; thumbnailId?: number | null; upgradesToId?: number | null }) =>
      apiRequest('POST', '/api/gear-effects', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gear-effects'] });
      toast({ title: "Success", description: "Gear effect created successfully" });
      resetAndCloseDialog();
    },
    onError: (error: any) => {
      console.error('[GEAR ERROR]', error);
      console.error('[GEAR ERROR] Message:', error?.message);
      console.error('[GEAR ERROR] Response:', error?.response);
      toast({ title: "Error", description: error?.message || "Failed to create gear effect", variant: "destructive" });
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async (data: { id: number; name: string; effects: Effect[]; thumbnailId?: number | null; upgradesToId?: number | null }) =>
      apiRequest('PATCH', `/api/gear-effects/${data.id}`, { name: data.name, effects: data.effects, thumbnailId: data.thumbnailId, upgradesToId: data.upgradesToId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gear-effects'] });
      toast({ title: "Success", description: "Gear effect updated successfully" });
      resetAndCloseDialog();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update gear effect", variant: "destructive" });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => apiRequest('DELETE', `/api/gear-effects/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gear-effects'] });
      toast({ title: "Success", description: "Gear effect deleted successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete gear effect", variant: "destructive" });
    },
  });

  // Gear Drops mutations
  const createDropMutation = useMutation({
    mutationFn: async (data: { name: string; dropType: string; dropMode: string; specificInventoryId: number | null; allowedRarities: string[]; active: boolean }) =>
      apiRequest('POST', '/api/gear-drops', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gear-drops'] });
      toast({ title: "Success", description: "Gear drop created successfully" });
      resetAndCloseDropsDialog();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create gear drop", variant: "destructive" });
    },
  });

  const updateDropMutation = useMutation({
    mutationFn: async (data: { id: number; name: string; dropType: string; dropMode: string; specificInventoryId: number | null; allowedRarities: string[]; active: boolean }) =>
      apiRequest('PATCH', `/api/gear-drops/${data.id}`, { 
        name: data.name, 
        dropType: data.dropType, 
        dropMode: data.dropMode,
        specificInventoryId: data.specificInventoryId,
        allowedRarities: data.allowedRarities,
        active: data.active 
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gear-drops'] });
      toast({ title: "Success", description: "Gear drop updated successfully" });
      resetAndCloseDropsDialog();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update gear drop", variant: "destructive" });
    },
  });

  const deleteDropMutation = useMutation({
    mutationFn: async (id: number) => apiRequest('DELETE', `/api/gear-drops/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/gear-drops'] });
      toast({ title: "Success", description: "Gear drop deleted successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete gear drop", variant: "destructive" });
    },
  });

  const executeDropMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest('POST', `/api/gear-drops/${id}/execute`, {});
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/inventory'] });
      toast({ 
        title: "Gear Dropped!", 
        description: data.message || "Gear added to inventory" 
      });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to execute gear drop", variant: "destructive" });
    },
  });

  const openCreateDialog = (section: string, subsection: string) => {
    setCurrentSection(section);
    setCurrentSubsection(subsection);
    setEditingEffect(null);
    setName('');
    setEffects([]);
    setThumbnailId(null);
    setUpgradesToId(null);
    setSelectedImageCategory('All');
    setDialogOpen(true);
  };

  const openEditDialog = (effect: GearEffect) => {
    setEditingEffect(effect);
    setCurrentSection(effect.section);
    setCurrentSubsection(effect.subsection);
    setName(effect.name);
    setEffects(effect.effects || []);
    setThumbnailId(effect.thumbnailId || null);
    setUpgradesToId((effect as any).upgradesToId || null);
    setSelectedImageCategory('All');
    setDialogOpen(true);
  };

  const resetAndCloseDialog = () => {
    setDialogOpen(false);
    setEditingEffect(null);
    setName('');
    setEffects([]);
    setThumbnailId(null);
    setUpgradesToId(null);
    setSelectedImageCategory('All');
    setCurrentSection('');
    setCurrentSubsection('');
  };

  const openCombinationsDialog = (section: string | null = null) => {
    setCombinationsSection(section);
    setCombinationsDialogOpen(true);
  };

  const closeCombinationsDialog = () => {
    setCombinationsDialogOpen(false);
    setCombinationsSection(null);
  };

  // Gear Drops dialog functions
  const openCreateDropDialog = () => {
    setEditingDrop(null);
    setDropName('');
    setDropType('random');
    setDropMode('random');
    setSpecificInventoryId(null);
    setDropActive(true);
    setAllowedRarities(['common', 'uncommon', 'rare', 'epic', 'legendary', 'radiant']);
    setDropsDialogOpen(true);
  };

  const openEditDropDialog = (drop: GearDrop) => {
    setEditingDrop(drop);
    setDropName(drop.name);
    setDropType(drop.dropType);
    setDropMode(drop.dropMode || 'random');
    setSpecificInventoryId(drop.specificInventoryId);
    setDropActive(drop.active);
    setAllowedRarities((drop as any).allowedRarities || ['common', 'uncommon', 'rare', 'epic', 'legendary', 'radiant']);
    setDropsDialogOpen(true);
  };

  const resetAndCloseDropsDialog = () => {
    setDropsDialogOpen(false);
    setEditingDrop(null);
    setDropName('');
    setDropType('random');
    setDropMode('random');
    setSpecificInventoryId(null);
    setDropActive(true);
    setAllowedRarities(['common', 'uncommon', 'rare', 'epic', 'legendary', 'radiant']);
  };

  const handleSaveDrop = () => {
    if (!dropName.trim()) {
      toast({ title: "Error", description: "Drop name is required", variant: "destructive" });
      return;
    }

    // Validate that if dropMode is 'specific' and dropType is not 'random', a specific item is selected
    if (dropMode === 'specific' && dropType !== 'random' && !specificInventoryId) {
      toast({ title: "Error", description: "Please select a specific gear item", variant: "destructive" });
      return;
    }

    // Validate at least one rarity is selected for random mode
    if (dropMode === 'random' && allowedRarities.length === 0) {
      toast({ title: "Error", description: "Please select at least one rarity", variant: "destructive" });
      return;
    }

    const payload = editingDrop
      ? { id: editingDrop.id, name: dropName, dropType, dropMode, specificInventoryId, allowedRarities, active: dropActive }
      : { name: dropName, dropType, dropMode, specificInventoryId, allowedRarities, active: dropActive };

    if (editingDrop) {
      updateDropMutation.mutate(payload as any);
    } else {
      createDropMutation.mutate(payload);
    }
  };

  const handleTestDrop = (dropId: number) => {
    executeDropMutation.mutate(dropId);
  };

  const handleSave = () => {
    console.log('[GEAR DEBUG] handleSave called');
    console.log('[GEAR DEBUG] name:', name);
    console.log('[GEAR DEBUG] effects:', effects);
    console.log('[GEAR DEBUG] section:', currentSection);
    console.log('[GEAR DEBUG] subsection:', currentSubsection);
    
    if (!name.trim()) {
      toast({ title: "Error", description: "Name is required", variant: "destructive" });
      return;
    }

    const payload = editingEffect 
      ? { id: editingEffect.id, name, effects, thumbnailId }
      : { name, section: currentSection, subsection: currentSubsection, effects, thumbnailId };
    
    console.log('[GEAR DEBUG] Payload:', JSON.stringify(payload, null, 2));

    if (editingEffect) {
      updateMutation.mutate({ id: editingEffect.id, name, effects, thumbnailId, upgradesToId });
    } else {
      createMutation.mutate({ name, section: currentSection, subsection: currentSubsection, effects, thumbnailId, upgradesToId });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this gear effect?')) {
      deleteMutation.mutate(id);
    }
  };

  const addEffect = () => {
    setEffects([...effects, { type: 'stat', stat: 'strength', value: 1, target: 'self' }]);
  };

  const updateEffect = (index: number, updates: Partial<Effect>) => {
    const newEffects = [...effects];
    newEffects[index] = { ...newEffects[index], ...updates };
    setEffects(newEffects);
  };

  const updateTriggeredEffect = (index: number, updates: Partial<Effect>) => {
    const newEffects = [...effects];
    newEffects[index] = {
      ...newEffects[index],
      triggeredEffect: {
        ...newEffects[index].triggeredEffect,
        ...updates
      } as Effect
    };
    setEffects(newEffects);
  };

  const removeEffect = (index: number) => {
    setEffects(effects.filter((_, i) => i !== index));
  };

  const toggleSection = (key: string) => {
    setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const getEffectsForSubsection = (section: string, subsection: string) => {
    return allEffects.filter(e => e.section === section && e.subsection === subsection);
  };

  const handleNumericInput = (value: string, callback: (num: number) => void) => {
    const num = parseInt(value, 10);
    callback(isNaN(num) ? 0 : num);
  };

  const renderEffectBuilder = (effect: Effect, index: number) => (
    <div key={index} className="border p-4 rounded-lg space-y-3">
      <div className="flex items-center justify-between">
        <Label>Effect Type</Label>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => removeEffect(index)}
          data-testid={`button-remove-effect-${index}`}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
      
      <Select 
        value={effect.type} 
        onValueChange={(value) => {
          const newType = value as EffectType;
          if (newType === 'trigger') {
            updateEffect(index, { 
              type: newType, 
              triggeredEffect: { type: 'stat', stat: 'strength', value: 1, target: 'self', rounds: 1 },
              stat: undefined,
              value: undefined,
              minDamage: undefined,
              maxDamage: undefined,
              target: effect.target || 'self',
            });
          } else if (newType === 'damage') {
            updateEffect(index, { 
              type: newType, 
              minDamage: 1, 
              maxDamage: 10,
              rounds: 1,
              triggeredEffect: undefined,
              stat: undefined,
              value: undefined,
              target: effect.target || 'self',
            });
          } else {
            updateEffect(index, { 
              type: newType, 
              stat: 'strength', 
              value: 1,
              triggeredEffect: undefined,
              minDamage: undefined,
              maxDamage: undefined,
              rounds: undefined,
              target: effect.target || 'self',
            });
          }
        }}
      >
        <SelectTrigger data-testid={`select-effect-type-${index}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="stat">Stat Effect</SelectItem>
          <SelectItem value="trigger">Trigger Effect</SelectItem>
          <SelectItem value="damage">Damage Effect</SelectItem>
        </SelectContent>
      </Select>

      <div>
        <Label>Target</Label>
        <Select 
          value={effect.target || 'self'} 
          onValueChange={(value) => updateEffect(index, { target: value as TargetType })}
        >
          <SelectTrigger data-testid={`select-target-${index}`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="self">Self</SelectItem>
            <SelectItem value="enemy">Enemy</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {effect.type === 'stat' && (
        <>
          <div>
            <Label>Stat</Label>
            <Select 
              value={effect.stat || 'strength'} 
              onValueChange={(value) => updateEffect(index, { stat: value as StatType })}
            >
              <SelectTrigger data-testid={`select-stat-${index}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATS.map(stat => (
                  <SelectItem key={stat} value={stat}>{stat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Value</Label>
            <Input 
              type="number" 
              value={effect.value ?? 0}
              onChange={(e) => handleNumericInput(e.target.value, (num) => updateEffect(index, { value: num }))}
              data-testid={`input-value-${index}`}
            />
          </div>
        </>
      )}

      {effect.type === 'damage' && (
        <>
          <div>
            <Label>Min Damage</Label>
            <Input 
              type="number" 
              value={effect.minDamage ?? 0}
              onChange={(e) => handleNumericInput(e.target.value, (num) => updateEffect(index, { minDamage: num }))}
              data-testid={`input-min-damage-${index}`}
            />
          </div>
          <div>
            <Label>Max Damage</Label>
            <Input 
              type="number" 
              value={effect.maxDamage ?? 0}
              onChange={(e) => handleNumericInput(e.target.value, (num) => updateEffect(index, { maxDamage: num }))}
              data-testid={`input-max-damage-${index}`}
            />
          </div>
          <div>
            <Label>Rounds</Label>
            <Input 
              type="number" 
              min="1"
              value={effect.rounds ?? 1}
              onChange={(e) => handleNumericInput(e.target.value, (num) => updateEffect(index, { rounds: Math.max(1, num) }))}
              data-testid={`input-rounds-${index}`}
            />
          </div>
        </>
      )}

      {effect.type === 'trigger' && (
        <div className="border p-3 rounded bg-muted/30 space-y-3">
          <Label className="text-sm font-semibold">Triggered Effect</Label>
          
          <div>
            <Label className="text-xs">Triggered Effect Type</Label>
            <Select 
              value={effect.triggeredEffect?.type || 'stat'}
              onValueChange={(value) => {
                const triggeredType = value as Exclude<EffectType, 'trigger'>;
                if (triggeredType === 'damage') {
                  updateTriggeredEffect(index, { 
                    type: triggeredType, 
                    minDamage: 1, 
                    maxDamage: 10,
                    rounds: 1,
                    stat: undefined,
                    value: undefined,
                    target: effect.triggeredEffect?.target || 'self',
                  });
                } else {
                  updateTriggeredEffect(index, { 
                    type: triggeredType, 
                    stat: 'strength', 
                    value: 1,
                    minDamage: undefined,
                    maxDamage: undefined,
                    rounds: 1,
                    target: effect.triggeredEffect?.target || 'self',
                  });
                }
              }}
            >
              <SelectTrigger data-testid={`select-triggered-type-${index}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="stat">Stat Effect</SelectItem>
                <SelectItem value="damage">Damage Effect</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs">Target</Label>
            <Select 
              value={effect.triggeredEffect?.target || 'self'}
              onValueChange={(value) => updateTriggeredEffect(index, { target: value as TargetType })}
            >
              <SelectTrigger data-testid={`select-triggered-target-${index}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="self">Self</SelectItem>
                <SelectItem value="enemy">Enemy</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {effect.triggeredEffect?.type === 'stat' && (
            <>
              <div>
                <Label className="text-xs">Stat</Label>
                <Select 
                  value={effect.triggeredEffect.stat || 'strength'}
                  onValueChange={(value) => updateTriggeredEffect(index, { stat: value as StatType })}
                >
                  <SelectTrigger data-testid={`select-triggered-stat-${index}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATS.map(stat => (
                      <SelectItem key={stat} value={stat}>{stat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Value</Label>
                <Input 
                  type="number" 
                  value={effect.triggeredEffect.value ?? 0}
                  onChange={(e) => handleNumericInput(e.target.value, (num) => updateTriggeredEffect(index, { value: num }))}
                  data-testid={`input-triggered-value-${index}`}
                />
              </div>
              <div>
                <Label className="text-xs">Rounds</Label>
                <Input 
                  type="number" 
                  min="1"
                  value={effect.triggeredEffect.rounds ?? 1}
                  onChange={(e) => handleNumericInput(e.target.value, (num) => updateTriggeredEffect(index, { rounds: Math.max(1, num) }))}
                  data-testid={`input-triggered-stat-rounds-${index}`}
                />
                <p className="text-xs text-muted-foreground mt-1">How many rounds the effect lasts</p>
              </div>
            </>
          )}

          {effect.triggeredEffect?.type === 'damage' && (
            <>
              <div>
                <Label className="text-xs">Min Damage</Label>
                <Input 
                  type="number" 
                  value={effect.triggeredEffect.minDamage ?? 0}
                  onChange={(e) => handleNumericInput(e.target.value, (num) => updateTriggeredEffect(index, { minDamage: num }))}
                  data-testid={`input-triggered-min-damage-${index}`}
                />
              </div>
              <div>
                <Label className="text-xs">Max Damage</Label>
                <Input 
                  type="number" 
                  value={effect.triggeredEffect.maxDamage ?? 0}
                  onChange={(e) => handleNumericInput(e.target.value, (num) => updateTriggeredEffect(index, { maxDamage: num }))}
                  data-testid={`input-triggered-max-damage-${index}`}
                />
              </div>
              <div>
                <Label className="text-xs">Rounds</Label>
                <Input 
                  type="number" 
                  min="1"
                  value={effect.triggeredEffect.rounds ?? 1}
                  onChange={(e) => handleNumericInput(e.target.value, (num) => updateTriggeredEffect(index, { rounds: Math.max(1, num) }))}
                  data-testid={`input-triggered-rounds-${index}`}
                />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );

  const renderSubsectionRow = (section: string, subsection: string, sectionKey: string) => {
    const effectsList = getEffectsForSubsection(section, subsection);
    const expanded = expandedSections[sectionKey];

    return (
      <div key={sectionKey}>
        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toggleSection(sectionKey)}
              data-testid={`button-toggle-${sectionKey}`}
            >
              {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </Button>
            <h3 className="text-lg font-medium">{subsection}</h3>
            <span className="text-sm text-muted-foreground">({effectsList.length})</span>
          </div>
          <Button 
            data-testid={`button-create-${section}-${subsection}`}
            onClick={() => openCreateDialog(section, subsection)}
          >
            <Plus className="h-4 w-4 mr-2" />
            Create
          </Button>
        </div>

        {expanded && effectsList.length > 0 && (
          <div className="ml-8 mt-2 space-y-2">
            {effectsList.map(effect => (
              <div key={effect.id} className="flex items-center justify-between p-3 border rounded bg-muted/50">
                <div className="flex items-center gap-3">
                  {effect.thumbnailId && imageMap.get(effect.thumbnailId) && (
                    <img 
                      src={imageMap.get(effect.thumbnailId)!.imageData} 
                      alt={effect.name}
                      className="w-8 h-8 rounded border object-cover"
                      data-testid={`img-effect-thumbnail-${effect.id}`}
                    />
                  )}
                  <div>
                    <p className="font-medium" data-testid={`text-effect-name-${effect.id}`}>{effect.name}</p>
                    <div className="flex items-center gap-2">
                      <p className="text-sm text-muted-foreground">{effect.effects?.length || 0} effect(s)</p>
                      {(effect as any).upgradesToId && (
                        <span className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
                          <ArrowUpCircle className="h-3 w-3" />
                          → {allEffects.find(e => e.id === (effect as any).upgradesToId)?.name || 'Unknown'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => openEditDialog(effect)}
                    data-testid={`button-edit-effect-${effect.id}`}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => handleDelete(effect.id)}
                    data-testid={`button-delete-effect-${effect.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  if (isLoading) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Gear Management</h1>
        <p className="text-muted-foreground">
          Manage weapon, armor, and item configurations for the Gear Generator
        </p>
      </div>

      {/* Gear Drops Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              <CardTitle>Gear Drops</CardTitle>
            </div>
            <Button onClick={openCreateDropDialog} data-testid="button-create-gear-drop">
              <Plus className="h-4 w-4 mr-2" />
              Create Gear Drop
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {gearDrops.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No gear drops configured. Create one to get started!
            </p>
          ) : (
            <div className="space-y-2">
              {gearDrops.map(drop => (
                <div 
                  key={drop.id} 
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50"
                  data-testid={`gear-drop-${drop.id}`}
                >
                  <div className="flex items-center gap-4">
                    <div>
                      <p className="font-medium" data-testid={`text-drop-name-${drop.id}`}>{drop.name}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span className="capitalize" data-testid={`text-drop-type-${drop.id}`}>{drop.dropType}</span>
                        <span>•</span>
                        <span className={drop.active ? "text-green-600" : "text-red-600"}>
                          {drop.active ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleTestDrop(drop.id)}
                      disabled={executeDropMutation.isPending}
                      data-testid={`button-test-drop-${drop.id}`}
                    >
                      <Package className="h-4 w-4 mr-2" />
                      Test Drop
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDropDialog(drop)}
                      data-testid={`button-edit-drop-${drop.id}`}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteDropMutation.mutate(drop.id)}
                      disabled={deleteDropMutation.isPending}
                      data-testid={`button-delete-drop-${drop.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Gear Drop Percentages Configuration */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-primary" />
            <CardTitle>Gear Drop Percentages</CardTitle>
          </div>
          <p className="text-sm text-muted-foreground">
            Configure the affix rarity percentages used when the game generates random gear drops
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Weapon Percentages */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Weapon Drop Percentages</Label>
              <Button
                variant="outline"
                size="sm"
                onClick={() => savePercentagesMutation.mutate({ section: 'weapon', percentages: weaponPercentages })}
                disabled={savePercentagesMutation.isPending || 
                  weaponPercentages.oneAffixPercent + weaponPercentages.twoAffixPercent + 
                  weaponPercentages.threeAffixPercent + weaponPercentages.fourAffixPercent + 
                  weaponPercentages.legendPercent !== 100}
                data-testid="button-save-weapon-drop-percentages"
              >
                {savePercentagesMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Save className="h-4 w-4 mr-1" />Save</>}
              </Button>
            </div>
            <div className="grid grid-cols-6 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">1-Affix %</Label>
                <Input type="number" min="0" max="100" value={weaponPercentages.oneAffixPercent}
                  onChange={(e) => setWeaponPercentages(p => ({ ...p, oneAffixPercent: Number(e.target.value) }))}
                  data-testid="input-weapon-drop-one-affix" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">2-Affix %</Label>
                <Input type="number" min="0" max="100" value={weaponPercentages.twoAffixPercent}
                  onChange={(e) => setWeaponPercentages(p => ({ ...p, twoAffixPercent: Number(e.target.value) }))}
                  data-testid="input-weapon-drop-two-affix" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">3-Affix %</Label>
                <Input type="number" min="0" max="100" value={weaponPercentages.threeAffixPercent}
                  onChange={(e) => setWeaponPercentages(p => ({ ...p, threeAffixPercent: Number(e.target.value) }))}
                  data-testid="input-weapon-drop-three-affix" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">4-Affix %</Label>
                <Input type="number" min="0" max="100" value={weaponPercentages.fourAffixPercent}
                  onChange={(e) => setWeaponPercentages(p => ({ ...p, fourAffixPercent: Number(e.target.value) }))}
                  data-testid="input-weapon-drop-four-affix" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Legend %</Label>
                <Input type="number" min="0" max="100" value={weaponPercentages.legendPercent}
                  onChange={(e) => setWeaponPercentages(p => ({ ...p, legendPercent: Number(e.target.value) }))}
                  data-testid="input-weapon-drop-legend" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Radiant %</Label>
                <Input type="number" min="0" max="100" step="0.01" value={weaponPercentages.radiantPercent}
                  onChange={(e) => setWeaponPercentages(p => ({ ...p, radiantPercent: Number(e.target.value) }))}
                  data-testid="input-weapon-drop-radiant" />
              </div>
            </div>
            <div className={`text-xs ${weaponPercentages.oneAffixPercent + weaponPercentages.twoAffixPercent + weaponPercentages.threeAffixPercent + weaponPercentages.fourAffixPercent + weaponPercentages.legendPercent === 100 ? 'text-green-600' : 'text-red-600'}`}>
              Total: {weaponPercentages.oneAffixPercent + weaponPercentages.twoAffixPercent + weaponPercentages.threeAffixPercent + weaponPercentages.fourAffixPercent + weaponPercentages.legendPercent}% (must equal 100%)
            </div>
          </div>

          {/* Armor Percentages */}
          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Armor Drop Percentages</Label>
              <Button
                variant="outline"
                size="sm"
                onClick={() => savePercentagesMutation.mutate({ section: 'armor', percentages: armorPercentages })}
                disabled={savePercentagesMutation.isPending || 
                  armorPercentages.oneAffixPercent + armorPercentages.twoAffixPercent + 
                  armorPercentages.threeAffixPercent + armorPercentages.fourAffixPercent + 
                  armorPercentages.legendPercent !== 100}
                data-testid="button-save-armor-drop-percentages"
              >
                {savePercentagesMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Save className="h-4 w-4 mr-1" />Save</>}
              </Button>
            </div>
            <div className="grid grid-cols-6 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">1-Affix %</Label>
                <Input type="number" min="0" max="100" value={armorPercentages.oneAffixPercent}
                  onChange={(e) => setArmorPercentages(p => ({ ...p, oneAffixPercent: Number(e.target.value) }))}
                  data-testid="input-armor-drop-one-affix" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">2-Affix %</Label>
                <Input type="number" min="0" max="100" value={armorPercentages.twoAffixPercent}
                  onChange={(e) => setArmorPercentages(p => ({ ...p, twoAffixPercent: Number(e.target.value) }))}
                  data-testid="input-armor-drop-two-affix" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">3-Affix %</Label>
                <Input type="number" min="0" max="100" value={armorPercentages.threeAffixPercent}
                  onChange={(e) => setArmorPercentages(p => ({ ...p, threeAffixPercent: Number(e.target.value) }))}
                  data-testid="input-armor-drop-three-affix" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">4-Affix %</Label>
                <Input type="number" min="0" max="100" value={armorPercentages.fourAffixPercent}
                  onChange={(e) => setArmorPercentages(p => ({ ...p, fourAffixPercent: Number(e.target.value) }))}
                  data-testid="input-armor-drop-four-affix" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Legend %</Label>
                <Input type="number" min="0" max="100" value={armorPercentages.legendPercent}
                  onChange={(e) => setArmorPercentages(p => ({ ...p, legendPercent: Number(e.target.value) }))}
                  data-testid="input-armor-drop-legend" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Radiant %</Label>
                <Input type="number" min="0" max="100" step="0.01" value={armorPercentages.radiantPercent}
                  onChange={(e) => setArmorPercentages(p => ({ ...p, radiantPercent: Number(e.target.value) }))}
                  data-testid="input-armor-drop-radiant" />
              </div>
            </div>
            <div className={`text-xs ${armorPercentages.oneAffixPercent + armorPercentages.twoAffixPercent + armorPercentages.threeAffixPercent + armorPercentages.fourAffixPercent + armorPercentages.legendPercent === 100 ? 'text-green-600' : 'text-red-600'}`}>
              Total: {armorPercentages.oneAffixPercent + armorPercentages.twoAffixPercent + armorPercentages.threeAffixPercent + armorPercentages.fourAffixPercent + armorPercentages.legendPercent}% (must equal 100%)
            </div>
          </div>

          {/* Item Percentages */}
          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Item Drop Percentages</Label>
              <Button
                variant="outline"
                size="sm"
                onClick={() => savePercentagesMutation.mutate({ section: 'item', percentages: itemPercentages })}
                disabled={savePercentagesMutation.isPending || 
                  itemPercentages.oneAffixPercent + itemPercentages.twoAffixPercent + 
                  itemPercentages.threeAffixPercent + itemPercentages.fourAffixPercent + 
                  itemPercentages.legendPercent !== 100}
                data-testid="button-save-item-drop-percentages"
              >
                {savePercentagesMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Save className="h-4 w-4 mr-1" />Save</>}
              </Button>
            </div>
            <div className="grid grid-cols-6 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">1-Affix %</Label>
                <Input type="number" min="0" max="100" value={itemPercentages.oneAffixPercent}
                  onChange={(e) => setItemPercentages(p => ({ ...p, oneAffixPercent: Number(e.target.value) }))}
                  data-testid="input-item-drop-one-affix" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">2-Affix %</Label>
                <Input type="number" min="0" max="100" value={itemPercentages.twoAffixPercent}
                  onChange={(e) => setItemPercentages(p => ({ ...p, twoAffixPercent: Number(e.target.value) }))}
                  data-testid="input-item-drop-two-affix" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">3-Affix %</Label>
                <Input type="number" min="0" max="100" value={itemPercentages.threeAffixPercent}
                  onChange={(e) => setItemPercentages(p => ({ ...p, threeAffixPercent: Number(e.target.value) }))}
                  data-testid="input-item-drop-three-affix" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">4-Affix %</Label>
                <Input type="number" min="0" max="100" value={itemPercentages.fourAffixPercent}
                  onChange={(e) => setItemPercentages(p => ({ ...p, fourAffixPercent: Number(e.target.value) }))}
                  data-testid="input-item-drop-four-affix" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Legend %</Label>
                <Input type="number" min="0" max="100" value={itemPercentages.legendPercent}
                  onChange={(e) => setItemPercentages(p => ({ ...p, legendPercent: Number(e.target.value) }))}
                  data-testid="input-item-drop-legend" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Radiant %</Label>
                <Input type="number" min="0" max="100" step="0.01" value={itemPercentages.radiantPercent}
                  onChange={(e) => setItemPercentages(p => ({ ...p, radiantPercent: Number(e.target.value) }))}
                  data-testid="input-item-drop-radiant" />
              </div>
            </div>
            <div className={`text-xs ${itemPercentages.oneAffixPercent + itemPercentages.twoAffixPercent + itemPercentages.threeAffixPercent + itemPercentages.fourAffixPercent + itemPercentages.legendPercent === 100 ? 'text-green-600' : 'text-red-600'}`}>
              Total: {itemPercentages.oneAffixPercent + itemPercentages.twoAffixPercent + itemPercentages.threeAffixPercent + itemPercentages.fourAffixPercent + itemPercentages.legendPercent}% (must equal 100%)
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Combination Calculator Buttons */}
      <div className="flex flex-wrap gap-3">
        <Button
          onClick={() => openCombinationsDialog(null)}
          className="bg-purple-600 hover:bg-purple-700 text-white"
          data-testid="button-total-gear"
        >
          <Calculator className="h-4 w-4 mr-2" />
          Total Gear
        </Button>
        <Button
          onClick={() => openCombinationsDialog('weapon')}
          variant="outline"
          data-testid="button-weapon-combinations"
        >
          <Calculator className="h-4 w-4 mr-2" />
          Weapon Combinations
        </Button>
        <Button
          onClick={() => openCombinationsDialog('armor')}
          variant="outline"
          data-testid="button-armor-combinations"
        >
          <Calculator className="h-4 w-4 mr-2" />
          Armor Combinations
        </Button>
        <Button
          onClick={() => openCombinationsDialog('item')}
          variant="outline"
          data-testid="button-item-combinations"
        >
          <Calculator className="h-4 w-4 mr-2" />
          Item Combinations
        </Button>
      </div>

      {/* Weapon Section */}
      <Card>
        <CardHeader>
          <CardTitle>Weapon</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {SUBSECTIONS.map(subsection => renderSubsectionRow('weapon', subsection, `weapon-${subsection}`))}
        </CardContent>
      </Card>

      {/* Armor Section */}
      <Card>
        <CardHeader>
          <CardTitle>Armor</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {SUBSECTIONS.map(subsection => renderSubsectionRow('armor', subsection, `armor-${subsection}`))}
        </CardContent>
      </Card>

      {/* Item Section */}
      <Card>
        <CardHeader>
          <CardTitle>Item</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {SUBSECTIONS.map(subsection => renderSubsectionRow('item', subsection, `item-${subsection}`))}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingEffect ? 'Edit' : 'Create'} Gear Effect - {currentSection}/{currentSubsection}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label>Name</Label>
              <Input 
                value={name} 
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter effect name"
                data-testid="input-effect-name"
              />
            </div>

            {/* Thumbnail Selector */}
            <div className="space-y-2">
              <Label>Thumbnail (Optional)</Label>
              <div className="flex gap-2">
                <Select
                  value={selectedImageCategory}
                  onValueChange={setSelectedImageCategory}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Filter by category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Categories</SelectItem>
                    <SelectItem value="Character">Character</SelectItem>
                    <SelectItem value="Item">Item</SelectItem>
                    <SelectItem value="Monster">Monster</SelectItem>
                    <SelectItem value="RPG">RPG</SelectItem>
                    <SelectItem value="Treasure">Treasure</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={thumbnailId?.toString() || "none"}
                  onValueChange={(value) => setThumbnailId(value === "none" ? null : parseInt(value))}
                >
                  <SelectTrigger className="flex-1" data-testid="select-effect-thumbnail">
                    <SelectValue placeholder="Select thumbnail" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No thumbnail</SelectItem>
                    {images
                      .filter(img => selectedImageCategory === 'All' || img.category === selectedImageCategory)
                      .map((image) => (
                        <SelectItem key={image.id} value={image.id.toString()}>
                          <div className="flex items-center gap-2">
                            <img 
                              src={image.imageData} 
                              alt={image.name}
                              className="w-6 h-6 object-cover rounded border"
                            />
                            <span>{image.name}</span>
                          </div>
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              {thumbnailId && (
                <div className="mt-2">
                  <img
                    src={images.find(img => img.id === thumbnailId)?.imageData}
                    alt="Selected thumbnail"
                    className="w-16 h-16 object-cover rounded border"
                  />
                </div>
              )}
            </div>

            {currentSubsection === 'modifier' && (
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <ArrowUpCircle className="h-4 w-4" />
                  Upgrades To (Optional)
                </Label>
                <p className="text-xs text-muted-foreground">
                  Link this modifier to its next upgrade level (e.g., +1 upgrades to +2)
                </p>
                <Select
                  value={upgradesToId?.toString() || "none"}
                  onValueChange={(value) => setUpgradesToId(value === "none" ? null : parseInt(value))}
                >
                  <SelectTrigger data-testid="select-upgrades-to">
                    <SelectValue placeholder="No upgrade path" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No upgrade path</SelectItem>
                    {allEffects
                      .filter(e => 
                        e.subsection === 'modifier' && 
                        e.section === currentSection &&
                        e.id !== editingEffect?.id
                      )
                      .map((effect) => (
                        <SelectItem key={effect.id} value={effect.id.toString()}>
                          {effect.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                {upgradesToId && (
                  <div className="text-sm text-green-600 dark:text-green-400 flex items-center gap-1">
                    <ArrowUpCircle className="h-3 w-3" />
                    Upgrades to: {allEffects.find(e => e.id === upgradesToId)?.name || 'Unknown'}
                  </div>
                )}
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Effects</Label>
                <Button 
                  type="button" 
                  onClick={addEffect}
                  size="sm"
                  data-testid="button-add-effect"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Effect
                </Button>
              </div>
              
              <div className="space-y-3">
                {effects.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No effects added yet. Click "Add Effect" to get started.
                  </p>
                )}
                {effects.map((effect, index) => renderEffectBuilder(effect, index))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={resetAndCloseDialog} data-testid="button-cancel">
              Cancel
            </Button>
            <Button 
              onClick={handleSave}
              disabled={createMutation.isPending || updateMutation.isPending}
              data-testid="button-save"
            >
              {createMutation.isPending || updateMutation.isPending ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Combinations Calculator Dialog */}
      <Dialog open={combinationsDialogOpen} onOpenChange={closeCombinationsDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {combinationsSection 
                ? `${combinationsSection.charAt(0).toUpperCase() + combinationsSection.slice(1)} Combinations`
                : 'Total Gear Combinations'}
            </DialogTitle>
          </DialogHeader>

          {combinationsLoading ? (
            <div className="text-center py-8">Loading calculations...</div>
          ) : combinationsData ? (
            <div className="space-y-4">
              {!combinationsSection ? (
                // Total view - show all sections
                <>
                  <div className="bg-purple-50 dark:bg-purple-950 p-4 rounded-lg border-2 border-purple-600 text-purple-900 dark:text-purple-100">
                    <h3 className="text-lg font-bold mb-2 text-purple-900 dark:text-purple-100" data-testid="text-total-combinations">
                      Grand Total: {combinationsData.total.total} unique gear combinations
                    </h3>
                    <div className="grid grid-cols-2 gap-2 text-sm text-purple-800 dark:text-purple-200">
                      <div data-testid="text-total-affix1">1 Affix: {combinationsData.total.affix1}</div>
                      <div data-testid="text-total-affix2">2 Affixes: {combinationsData.total.affix2}</div>
                      <div data-testid="text-total-affix3">3 Affixes: {combinationsData.total.affix3}</div>
                      <div data-testid="text-total-affix4">4 Affixes: {combinationsData.total.affix4}</div>
                      <div data-testid="text-total-legendary">Legendary: {combinationsData.total.legendary}</div>
                      <div data-testid="text-total-radiant">Radiant Legendary: {combinationsData.total.radiantLegendary}</div>
                    </div>
                  </div>

                  {Object.entries(combinationsData.sections).map(([section, data]: [string, any]) => (
                    <Card key={section}>
                      <CardHeader>
                        <CardTitle className="capitalize">{section}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <div className="font-bold" data-testid={`text-${section}-total`}>
                            Total: {data.combinations.total} combinations
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div data-testid={`text-${section}-affix1`}>1 Affix: {data.combinations.affix1}</div>
                            <div data-testid={`text-${section}-affix2`}>2 Affixes: {data.combinations.affix2}</div>
                            <div data-testid={`text-${section}-affix3`}>3 Affixes: {data.combinations.affix3}</div>
                            <div data-testid={`text-${section}-affix4`}>4 Affixes: {data.combinations.affix4}</div>
                            <div data-testid={`text-${section}-legendary`}>Legendary: {data.combinations.legendary}</div>
                            <div data-testid={`text-${section}-radiant`}>Radiant Legendary: {data.combinations.radiantLegendary}</div>
                          </div>
                          <div className="text-xs text-muted-foreground mt-2">
                            Counts: Modifiers ({data.counts.modifier || 0}), Prefixes ({data.counts.prefix || 0}), 
                            Items ({data.counts.item || 0}), Suffixes ({data.counts.suffix || 0}), 
                            Legendary ({data.counts.legendary || 0}), Radiant ({data.counts.radiant || 0})
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </>
              ) : (
                // Single section view
                <>
                  <div className="bg-primary/10 p-4 rounded-lg">
                    <h3 className="text-lg font-bold mb-2" data-testid={`text-${combinationsSection}-total`}>
                      Total: {combinationsData.combinations.total} unique combinations
                    </h3>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div data-testid={`text-${combinationsSection}-affix1`}>1 Affix: {combinationsData.combinations.affix1}</div>
                      <div data-testid={`text-${combinationsSection}-affix2`}>2 Affixes: {combinationsData.combinations.affix2}</div>
                      <div data-testid={`text-${combinationsSection}-affix3`}>3 Affixes: {combinationsData.combinations.affix3}</div>
                      <div data-testid={`text-${combinationsSection}-affix4`}>4 Affixes: {combinationsData.combinations.affix4}</div>
                      <div data-testid={`text-${combinationsSection}-legendary`}>Legendary: {combinationsData.combinations.legendary}</div>
                      <div data-testid={`text-${combinationsSection}-radiant`}>Radiant Legendary: {combinationsData.combinations.radiantLegendary}</div>
                    </div>
                  </div>

                  <Card>
                    <CardHeader>
                      <CardTitle>Current Data Counts</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div data-testid={`text-${combinationsSection}-count-modifier`}>Modifiers: {combinationsData.counts.modifier || 0}</div>
                        <div data-testid={`text-${combinationsSection}-count-prefix`}>Prefixes: {combinationsData.counts.prefix || 0}</div>
                        <div data-testid={`text-${combinationsSection}-count-item`}>Items: {combinationsData.counts.item || 0}</div>
                        <div data-testid={`text-${combinationsSection}-count-suffix`}>Suffixes: {combinationsData.counts.suffix || 0}</div>
                        <div data-testid={`text-${combinationsSection}-count-legendary`}>Legendary: {combinationsData.counts.legendary || 0}</div>
                        <div data-testid={`text-${combinationsSection}-count-radiant`}>Radiant: {combinationsData.counts.radiant || 0}</div>
                      </div>
                    </CardContent>
                  </Card>

                  <div className="text-sm text-muted-foreground bg-secondary/50 p-3 rounded">
                    <p className="font-semibold mb-1">Calculation Formula:</p>
                    <ul className="space-y-1 ml-4 list-disc">
                      <li>1 Affix = Items only</li>
                      <li>2 Affixes = Items × (Modifiers + Prefixes + Suffixes)</li>
                      <li>3 Affixes = Items × (Modifier+Prefix + Modifier+Suffix + Prefix+Suffix combinations)</li>
                      <li>4 Affixes = Items × Modifiers × Prefixes × Suffixes</li>
                      <li>Legendary = Legendary count</li>
                      <li>Radiant Legendary = Legendary × Radiant</li>
                    </ul>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">No data available</div>
          )}

          <DialogFooter>
            <Button onClick={closeCombinationsDialog} data-testid="button-close-combinations">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Gear Drops Dialog */}
      <Dialog open={dropsDialogOpen} onOpenChange={setDropsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingDrop ? 'Edit Gear Drop' : 'Create Gear Drop'}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="drop-name">Drop Name</Label>
              <Input
                id="drop-name"
                value={dropName}
                onChange={(e) => setDropName(e.target.value)}
                placeholder="e.g., Common Loot, Boss Drop"
                data-testid="input-drop-name"
              />
            </div>

            <div>
              <Label htmlFor="drop-type">Drop Type</Label>
              <Select value={dropType} onValueChange={(value: any) => {
                setDropType(value);
                // Reset dropMode to random when changing drop type
                if (value === 'random') {
                  setDropMode('random');
                  setSpecificInventoryId(null);
                }
              }}>
                <SelectTrigger id="drop-type" data-testid="select-drop-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DROP_TYPES.map(type => (
                    <SelectItem key={type} value={type} className="capitalize">
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                Random will randomly choose between Weapon, Armor, or Item
              </p>
            </div>

            {/* Drop Mode Selection (only show if dropType is not 'random') */}
            {dropType !== 'random' && (
              <div>
                <Label>Drop Mode</Label>
                <RadioGroup value={dropMode} onValueChange={(value: 'random' | 'specific') => {
                  setDropMode(value);
                  if (value === 'random') {
                    setSpecificInventoryId(null);
                  }
                }} data-testid="radio-drop-mode">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="random" id="mode-random" data-testid="radio-mode-random" />
                    <Label htmlFor="mode-random" className="font-normal cursor-pointer">
                      Random - Generate random gear from this category
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="specific" id="mode-specific" data-testid="radio-mode-specific" />
                    <Label htmlFor="mode-specific" className="font-normal cursor-pointer">
                      Specific - Choose an existing gear item
                    </Label>
                  </div>
                </RadioGroup>
              </div>
            )}

            {/* Rarity Selection (only show if dropMode is 'random') */}
            {(dropMode === 'random' || dropType === 'random') && (
              <div>
                <Label>Allowed Rarities</Label>
                <p className="text-xs text-muted-foreground mb-2">
                  Select which rarities can be generated for this drop
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {RARITY_OPTIONS.map(rarity => (
                    <div key={rarity.value} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id={`rarity-${rarity.value}`}
                        checked={allowedRarities.includes(rarity.value)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            // If selecting radiant, also select legendary (radiant requires legendary)
                            if (rarity.value === 'radiant') {
                              const newRarities = [...allowedRarities, rarity.value];
                              if (!newRarities.includes('legendary')) {
                                newRarities.push('legendary');
                              }
                              setAllowedRarities(newRarities);
                            } else {
                              setAllowedRarities([...allowedRarities, rarity.value]);
                            }
                          } else {
                            // If deselecting legendary, also deselect radiant
                            if (rarity.value === 'legendary') {
                              setAllowedRarities(allowedRarities.filter(r => r !== rarity.value && r !== 'radiant'));
                            } else {
                              setAllowedRarities(allowedRarities.filter(r => r !== rarity.value));
                            }
                          }
                        }}
                        data-testid={`checkbox-rarity-${rarity.value}`}
                        className="h-4 w-4"
                      />
                      <Label htmlFor={`rarity-${rarity.value}`} className={`font-normal cursor-pointer ${rarity.color}`}>
                        {rarity.label}{rarity.value === 'radiant' && ' (requires Legendary)'}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Specific Gear Selection (only show if dropMode is 'specific') */}
            {dropMode === 'specific' && dropType !== 'random' && (
              <div>
                <Label htmlFor="specific-gear">Select Gear</Label>
                <Select 
                  value={specificInventoryId?.toString() || ''} 
                  onValueChange={(value) => setSpecificInventoryId(value ? parseInt(value) : null)}
                >
                  <SelectTrigger id="specific-gear" data-testid="select-specific-gear">
                    <SelectValue placeholder="Choose a gear item..." />
                  </SelectTrigger>
                  <SelectContent>
                    {gearInventoryLoading ? (
                      <div className="p-2 text-sm text-muted-foreground">Loading gear...</div>
                    ) : availableGear.length === 0 ? (
                      <div className="p-2 text-sm text-muted-foreground">
                        No {dropType} gear available. Create some gear first.
                      </div>
                    ) : (
                      availableGear.map(item => (
                        <SelectItem key={item.id} value={item.id.toString()}>
                          {getGearName(item.gearPayload)} (ID: {item.id})
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground mt-1">
                  This exact gear will be copied to the user's inventory
                </p>
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="drop-active"
                checked={dropActive}
                onChange={(e) => setDropActive(e.target.checked)}
                data-testid="checkbox-drop-active"
                className="h-4 w-4"
              />
              <Label htmlFor="drop-active">Active</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={resetAndCloseDropsDialog} data-testid="button-cancel-drop">
              Cancel
            </Button>
            <Button 
              onClick={handleSaveDrop} 
              disabled={createDropMutation.isPending || updateDropMutation.isPending}
              data-testid="button-save-drop"
            >
              {createDropMutation.isPending || updateDropMutation.isPending ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
