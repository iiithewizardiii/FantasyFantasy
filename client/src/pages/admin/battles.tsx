import { useState } from "react";
import { useQuery, useMutation } from "@tantml:parameter>queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Swords } from "lucide-react";

interface BattleConfig {
  id: number;
  initiativeDice: number;
  attackDefenseDice: number;
  accuracyMultiplier: number;
  basicAttackDice: number;
  basicAttackStrModifier: number;
  meleeDamageModifier: number;
  rangedDamageModifier: number;
  healingModifier: number;
  statusEffectDivisor: number;
  updatedAt: string;
}

export function AdminBattles() {
  const { toast } = useToast();
  const [editedConfig, setEditedConfig] = useState<Partial<BattleConfig>>({});

  const { data: config, isLoading } = useQuery<BattleConfig>({
    queryKey: ['/api/admin/battle-config'],
  });

  const updateMutation = useMutation({
    mutationFn: async (updates: Partial<BattleConfig>) => {
      return apiRequest("PATCH", "/api/admin/battle-config", updates);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/admin/battle-config'] });
      toast({ title: "Success", description: "Battle configuration updated successfully" });
      setEditedConfig({});
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleInputChange = (field: keyof BattleConfig, value: string) => {
    const numValue = parseFloat(value);
    if (!isNaN(numValue)) {
      setEditedConfig(prev => ({ ...prev, [field]: numValue }));
    }
  };

  const handleSave = () => {
    if (Object.keys(editedConfig).length > 0) {
      updateMutation.mutate(editedConfig);
    }
  };

  const handleCancel = () => {
    setEditedConfig({});
  };

  const hasChanges = Object.keys(editedConfig).length > 0;

  const getValue = (field: keyof BattleConfig): number => {
    if (field in editedConfig) {
      return editedConfig[field]!;
    }
    return config?.[field] ?? 0;
  };

  if (isLoading) {
    return <div className="p-6">Loading battle configuration...</div>;
  }

  if (!config) {
    return <div className="p-6">No battle configuration found</div>;
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <Swords className="h-8 w-8" />
          Battle Configuration
        </h1>
        <p className="text-muted-foreground">
          Configure all combat math formulas and parameters for the RPG battle system
        </p>
      </div>

      <div className="space-y-6">
        {/* Initiative Section */}
        <Card>
          <CardHeader>
            <CardTitle>Initiative</CardTitle>
            <CardDescription>
              Initiative determines turn order: d{getValue('initiativeDice')} + Speed + Buffs
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="initiativeDice">Initiative Dice</Label>
                <Input
                  id="initiativeDice"
                  type="number"
                  min="1"
                  value={getValue('initiativeDice')}
                  onChange={(e) => handleInputChange('initiativeDice', e.target.value)}
                  data-testid="input-initiative-dice"
                />
                <p className="text-sm text-muted-foreground">
                  Default: 50 (d50 roll)
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Attack & Defense Section */}
        <Card>
          <CardHeader>
            <CardTitle>Attack & Defense</CardTitle>
            <CardDescription>
              Attack: d{getValue('attackDefenseDice')} + ({getValue('accuracyMultiplier')}× Accuracy) + Awareness vs Defense: d{getValue('attackDefenseDice')} + Awareness + xFactor
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="attackDefenseDice">Attack/Defense Dice</Label>
                <Input
                  id="attackDefenseDice"
                  type="number"
                  min="1"
                  value={getValue('attackDefenseDice')}
                  onChange={(e) => handleInputChange('attackDefenseDice', e.target.value)}
                  data-testid="input-attack-defense-dice"
                />
                <p className="text-sm text-muted-foreground">
                  Default: 100 (d100 roll)
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="accuracyMultiplier">Accuracy Multiplier</Label>
                <Input
                  id="accuracyMultiplier"
                  type="number"
                  step="0.1"
                  min="0"
                  value={getValue('accuracyMultiplier')}
                  onChange={(e) => handleInputChange('accuracyMultiplier', e.target.value)}
                  data-testid="input-accuracy-multiplier"
                />
                <p className="text-sm text-muted-foreground">
                  Default: 2.0 (accuracy is multiplied by 2 in attack roll)
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Basic Attack Section */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Attack</CardTitle>
            <CardDescription>
              Basic Attack Damage: d{getValue('basicAttackDice')} + (Strength × {getValue('basicAttackStrModifier')})
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="basicAttackDice">Basic Attack Dice</Label>
                <Input
                  id="basicAttackDice"
                  type="number"
                  min="1"
                  value={getValue('basicAttackDice')}
                  onChange={(e) => handleInputChange('basicAttackDice', e.target.value)}
                  data-testid="input-basic-attack-dice"
                />
                <p className="text-sm text-muted-foreground">
                  Default: 6 (d6 damage)
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="basicAttackStrModifier">Strength Modifier</Label>
                <Input
                  id="basicAttackStrModifier"
                  type="number"
                  step="0.01"
                  min="0"
                  value={getValue('basicAttackStrModifier')}
                  onChange={(e) => handleInputChange('basicAttackStrModifier', e.target.value)}
                  data-testid="input-basic-attack-str-modifier"
                />
                <p className="text-sm text-muted-foreground">
                  Default: 0.1 (Strength × 0.1)
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Damage Section */}
        <Card>
          <CardHeader>
            <CardTitle>Ability Damage</CardTitle>
            <CardDescription>
              Melee: Base + (Strength × {getValue('meleeDamageModifier')}) | Ranged: Base + (Intelligence × {getValue('rangedDamageModifier')})
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="meleeDamageModifier">Melee Damage Modifier</Label>
                <Input
                  id="meleeDamageModifier"
                  type="number"
                  step="0.01"
                  min="0"
                  value={getValue('meleeDamageModifier')}
                  onChange={(e) => handleInputChange('meleeDamageModifier', e.target.value)}
                  data-testid="input-melee-damage-modifier"
                />
                <p className="text-sm text-muted-foreground">
                  Default: 0.2 (Strength × 0.2)
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="rangedDamageModifier">Ranged Damage Modifier</Label>
                <Input
                  id="rangedDamageModifier"
                  type="number"
                  step="0.01"
                  min="0"
                  value={getValue('rangedDamageModifier')}
                  onChange={(e) => handleInputChange('rangedDamageModifier', e.target.value)}
                  data-testid="input-ranged-damage-modifier"
                />
                <p className="text-sm text-muted-foreground">
                  Default: 0.2 (Intelligence × 0.2)
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Healing Section */}
        <Card>
          <CardHeader>
            <CardTitle>Healing</CardTitle>
            <CardDescription>
              Healing: Base + (Intelligence × {getValue('healingModifier')})
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="healingModifier">Healing Modifier</Label>
                <Input
                  id="healingModifier"
                  type="number"
                  step="0.01"
                  min="0"
                  value={getValue('healingModifier')}
                  onChange={(e) => handleInputChange('healingModifier', e.target.value)}
                  data-testid="input-healing-modifier"
                />
                <p className="text-sm text-muted-foreground">
                  Default: 0.2 (Intelligence × 0.2)
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Status Effects Section */}
        <Card>
          <CardHeader>
            <CardTitle>Status Effects</CardTitle>
            <CardDescription>
              Status Effect Value: (Effect Min + Effect Max) ÷ {getValue('statusEffectDivisor')} per round
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="statusEffectDivisor">Status Effect Divisor</Label>
                <Input
                  id="statusEffectDivisor"
                  type="number"
                  min="1"
                  value={getValue('statusEffectDivisor')}
                  onChange={(e) => handleInputChange('statusEffectDivisor', e.target.value)}
                  data-testid="input-status-effect-divisor"
                />
                <p className="text-sm text-muted-foreground">
                  Default: 4 (25% of total effect per round)
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Button
            onClick={handleSave}
            disabled={!hasChanges || updateMutation.isPending}
            data-testid="button-save-config"
          >
            {updateMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
          {hasChanges && (
            <Button
              onClick={handleCancel}
              variant="outline"
              data-testid="button-cancel-config"
            >
              Cancel
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
