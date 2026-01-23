import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users } from "lucide-react";
import type { ScenarioBattleConfig } from "@shared/schema";

export function AdminScenarioBattleConfig() {
  const { toast } = useToast();
  const [editedConfig, setEditedConfig] = useState<Partial<ScenarioBattleConfig>>({});

  const { data: config, isLoading } = useQuery<ScenarioBattleConfig>({
    queryKey: ['/api/admin/scenario-battle-config'],
  });

  const updateMutation = useMutation({
    mutationFn: async (updates: Partial<ScenarioBattleConfig>) => {
      return apiRequest("PATCH", "/api/admin/scenario-battle-config", updates);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/admin/scenario-battle-config'] });
      toast({ title: "Success", description: "Scenario battle configuration updated successfully" });
      setEditedConfig({});
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleInputChange = (field: keyof ScenarioBattleConfig, value: string) => {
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

  const getValue = (field: keyof ScenarioBattleConfig): number | string => {
    if (field in editedConfig) {
      return editedConfig[field]!;
    }
    return config?.[field] ?? 0;
  };

  if (isLoading) {
    return <div className="p-6">Loading scenario battle configuration...</div>;
  }

  if (!config) {
    return <div className="p-6">No scenario battle configuration found</div>;
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <Users className="h-8 w-8" />
          Battle Config (Scenarios)
        </h1>
        <p className="text-muted-foreground">
          Configure all combat math formulas and parameters for Team Battles (Scenarios system)
        </p>
      </div>

      <div className="space-y-6">
        {/* Initiative Section */}
        <Card>
          <CardHeader>
            <CardTitle>Initiative</CardTitle>
            <CardDescription>
              <code className="bg-muted px-2 py-1 rounded text-sm">
                Initiative = d{getValue('initiativeDiceSize')} + Speed + SpeedBuff
              </code>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="initiativeDiceSize">Initiative Dice Size</Label>
                <Input
                  id="initiativeDiceSize"
                  type="number"
                  min="1"
                  value={getValue('initiativeDiceSize')}
                  onChange={(e) => handleInputChange('initiativeDiceSize', e.target.value)}
                  data-testid="input-initiative-dice"
                />
                <p className="text-sm text-muted-foreground">
                  Current: d{getValue('initiativeDiceSize')} roll. Higher values add more randomness to turn order.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Hit Chance Section */}
        <Card>
          <CardHeader>
            <CardTitle>Hit Chance</CardTitle>
            <CardDescription>
              <code className="bg-muted px-2 py-1 rounded text-sm">
                AttackRoll = d{getValue('attackDiceSize')} + ({getValue('accuracyMultiplier')} × (Accuracy + AccBuff)) + (Awareness + AwrBuff)
              </code>
              <br />
              <code className="bg-muted px-2 py-1 rounded text-sm mt-1 inline-block">
                DefenseRoll = d{getValue('defenseDiceSize')} + (Awareness + AwrBuff) + (XFactor + XBuff)
              </code>
              <br />
              <span className="text-xs mt-1 inline-block">Hit if AttackRoll &gt;= DefenseRoll</span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="attackDiceSize">Attack Dice Size</Label>
                <Input
                  id="attackDiceSize"
                  type="number"
                  min="1"
                  value={getValue('attackDiceSize')}
                  onChange={(e) => handleInputChange('attackDiceSize', e.target.value)}
                  data-testid="input-attack-dice"
                />
                <p className="text-sm text-muted-foreground">
                  Current: d{getValue('attackDiceSize')} roll
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="defenseDiceSize">Defense Dice Size</Label>
                <Input
                  id="defenseDiceSize"
                  type="number"
                  min="1"
                  value={getValue('defenseDiceSize')}
                  onChange={(e) => handleInputChange('defenseDiceSize', e.target.value)}
                  data-testid="input-defense-dice"
                />
                <p className="text-sm text-muted-foreground">
                  Current: d{getValue('defenseDiceSize')} roll
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="accuracyMultiplier">Accuracy Multiplier</Label>
                <Input
                  id="accuracyMultiplier"
                  type="number"
                  step="0.01"
                  min="0"
                  value={getValue('accuracyMultiplier')}
                  onChange={(e) => handleInputChange('accuracyMultiplier', e.target.value)}
                  data-testid="input-accuracy-multiplier"
                />
                <p className="text-sm text-muted-foreground">
                  Current: {getValue('accuracyMultiplier')}× (Accuracy is multiplied by this value in attack roll)
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Basic Attack Section */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Attack (No Abilities)</CardTitle>
            <CardDescription>
              <code className="bg-muted px-2 py-1 rounded text-sm">
                Damage = d{getValue('basicAttackDiceSize')} + Floor(Strength × {getValue('basicAttackStrengthMultiplier')})
              </code>
              <br />
              <span className="text-xs mt-1 inline-block">Used when combatant has no abilities or no effects defined</span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="basicAttackDiceSize">Basic Attack Dice Size</Label>
                <Input
                  id="basicAttackDiceSize"
                  type="number"
                  min="1"
                  value={getValue('basicAttackDiceSize')}
                  onChange={(e) => handleInputChange('basicAttackDiceSize', e.target.value)}
                  data-testid="input-basic-attack-dice"
                />
                <p className="text-sm text-muted-foreground">
                  Current: d{getValue('basicAttackDiceSize')} damage
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="basicAttackStrengthMultiplier">Strength Modifier</Label>
                <Input
                  id="basicAttackStrengthMultiplier"
                  type="number"
                  step="0.01"
                  min="0"
                  value={getValue('basicAttackStrengthMultiplier')}
                  onChange={(e) => handleInputChange('basicAttackStrengthMultiplier', e.target.value)}
                  data-testid="input-basic-attack-str-modifier"
                />
                <p className="text-sm text-muted-foreground">
                  Current: {getValue('basicAttackStrengthMultiplier')}× Strength bonus for basic attack
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Ability Damage Section */}
        <Card>
          <CardHeader>
            <CardTitle>Ability Damage</CardTitle>
            <CardDescription>
              <code className="bg-muted px-2 py-1 rounded text-sm">
                Physical: Base + Floor((Strength + StrBuff) × {getValue('physicalDamageStrengthMultiplier')})
              </code>
              <br />
              <code className="bg-muted px-2 py-1 rounded text-sm mt-1 inline-block">
                Magical: Base + Floor((Intelligence + IntBuff) × {getValue('magicalDamageIntelligenceMultiplier')})
              </code>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="physicalDamageStrengthMultiplier">Physical Damage (Strength) Modifier</Label>
                <Input
                  id="physicalDamageStrengthMultiplier"
                  type="number"
                  step="0.01"
                  min="0"
                  value={getValue('physicalDamageStrengthMultiplier')}
                  onChange={(e) => handleInputChange('physicalDamageStrengthMultiplier', e.target.value)}
                  data-testid="input-physical-damage-modifier"
                />
                <p className="text-sm text-muted-foreground">
                  Current: {getValue('physicalDamageStrengthMultiplier')}× ({Number(getValue('physicalDamageStrengthMultiplier')) * 100}% of Strength added to physical damage)
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="magicalDamageIntelligenceMultiplier">Magical Damage (Intelligence) Modifier</Label>
                <Input
                  id="magicalDamageIntelligenceMultiplier"
                  type="number"
                  step="0.01"
                  min="0"
                  value={getValue('magicalDamageIntelligenceMultiplier')}
                  onChange={(e) => handleInputChange('magicalDamageIntelligenceMultiplier', e.target.value)}
                  data-testid="input-magical-damage-modifier"
                />
                <p className="text-sm text-muted-foreground">
                  Current: {getValue('magicalDamageIntelligenceMultiplier')}× ({Number(getValue('magicalDamageIntelligenceMultiplier')) * 100}% of Intelligence added to magical damage)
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
              <code className="bg-muted px-2 py-1 rounded text-sm">
                Healing = Base + Floor((Intelligence + IntBuff) × {getValue('healingIntelligenceMultiplier')})
              </code>
              <br />
              <span className="text-xs mt-1 inline-block">Heals always succeed (no hit roll). Cannot exceed max HP.</span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="healingIntelligenceMultiplier">Healing (Intelligence) Modifier</Label>
                <Input
                  id="healingIntelligenceMultiplier"
                  type="number"
                  step="0.01"
                  min="0"
                  value={getValue('healingIntelligenceMultiplier')}
                  onChange={(e) => handleInputChange('healingIntelligenceMultiplier', e.target.value)}
                  data-testid="input-healing-modifier"
                />
                <p className="text-sm text-muted-foreground">
                  Current: {getValue('healingIntelligenceMultiplier')}× ({Number(getValue('healingIntelligenceMultiplier')) * 100}% of Intelligence added to healing)
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Status Effects Section */}
        <Card>
          <CardHeader>
            <CardTitle>Status Effects (Buffs & Debuffs)</CardTitle>
            <CardDescription>
              <code className="bg-muted px-2 py-1 rounded text-sm">
                Effect Value = Floor((AbilityMin + AbilityMax) / {getValue('statusEffectDivisor')})
              </code>
              <br />
              <span className="text-xs mt-1 inline-block">Buffs/debuffs always succeed. Duration decrements at end of round.</span>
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
                  Current: ÷{getValue('statusEffectDivisor')} (buff/debuff value divided by this)
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="defaultEffectDuration">Default Effect Duration (Rounds)</Label>
                <Input
                  id="defaultEffectDuration"
                  type="number"
                  min="1"
                  value={getValue('defaultEffectDuration')}
                  onChange={(e) => handleInputChange('defaultEffectDuration', e.target.value)}
                  data-testid="input-default-effect-duration"
                />
                <p className="text-sm text-muted-foreground">
                  Current: {getValue('defaultEffectDuration')} rounds (effects last this many rounds unless ability specifies duration)
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Battle Limits Section */}
        <Card>
          <CardHeader>
            <CardTitle>Battle Limits</CardTitle>
            <CardDescription>
              Configure battle duration and other limits
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 max-w-md">
              <div className="space-y-2">
                <Label htmlFor="maxRounds">Max Rounds</Label>
                <Input
                  id="maxRounds"
                  type="number"
                  min="1"
                  value={getValue('maxRounds')}
                  onChange={(e) => handleInputChange('maxRounds', e.target.value)}
                  data-testid="input-max-rounds"
                />
                <p className="text-sm text-muted-foreground">
                  Current: {getValue('maxRounds')} rounds (battle ends and winner determined by survivors)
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
