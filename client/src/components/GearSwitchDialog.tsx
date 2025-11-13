import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Search, X, Check, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { CharacterEquippedGear, InventoryItem } from "@shared/schema";
import { getGearName, getGearColorClass } from "@shared/gearUtils";

interface GearSwitchDialogProps {
  characterId: number;
  slot: 'weapon' | 'armor' | 'item';
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isGearMutating: boolean;
  setIsGearMutating: (value: boolean) => void;
}

// Helper function to format effect descriptions
function formatEffect(effect: any): string {
  if (!effect || !effect.type) return '';
  
  if (effect.type === 'stat') {
    const sign = effect.value > 0 ? '+' : '';
    const statName = effect.stat.charAt(0).toUpperCase() + effect.stat.slice(1);
    const target = effect.target === 'enemy' ? ' (to enemy)' : '';
    return `${sign}${effect.value} ${statName}${target}`;
  } else if (effect.type === 'damage') {
    const target = effect.target === 'enemy' ? ' (to enemy)' : '';
    const rounds = effect.rounds > 1 ? ` for ${effect.rounds} rounds` : '';
    return `${effect.minDamage}-${effect.maxDamage} Damage${rounds}${target}`;
  } else if (effect.type === 'trigger') {
    const triggeredDesc = formatEffect(effect.triggeredEffect);
    return `Trigger: ${triggeredDesc}`;
  }
  return '';
}

export function GearSwitchDialog({ characterId, slot, open, onOpenChange, isGearMutating, setIsGearMutating }: GearSwitchDialogProps) {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch currently equipped gear
  const { data: equippedGear = [], isLoading: equippedLoading } = useQuery<Array<CharacterEquippedGear & { inventoryItem: InventoryItem }>>({
    queryKey: ['/api/characters', characterId, 'gear'],
    enabled: open && !!characterId,
  });

  // Fetch available gear for this slot
  const { data: availableGear = [], isLoading: availableLoading } = useQuery<InventoryItem[]>({
    queryKey: ['/api/characters', characterId, 'available-gear', slot],
    enabled: open && !!characterId,
  });

  // Equip mutation
  const equipMutation = useMutation({
    mutationFn: async (inventoryId: number) => {
      return await apiRequest('POST', `/api/characters/${characterId}/equip`, {
        slot,
        inventoryId,
      });
    },
    onMutate: () => {
      setIsGearMutating(true);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/characters', characterId, 'gear'] });
      queryClient.invalidateQueries({ queryKey: ['/api/characters', characterId, 'available-gear', slot] });
      toast({ title: "Gear equipped successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to equip gear",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
    onSettled: (data, error) => {
      setIsGearMutating(false);
      // Auto-close dialog on success (after lock released)
      if (!error) {
        onOpenChange(false);
      }
    },
  });

  // Unequip mutation
  const unequipMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', `/api/characters/${characterId}/unequip`, { slot });
    },
    onMutate: () => {
      setIsGearMutating(true);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/characters', characterId, 'gear'] });
      queryClient.invalidateQueries({ queryKey: ['/api/characters', characterId, 'available-gear', slot] });
      toast({ title: "Gear unequipped successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to unequip gear",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
    onSettled: () => {
      setIsGearMutating(false);
    },
  });

  // Get currently equipped item for this slot
  const currentlyEquipped = equippedGear.find(g => g.slot === slot);

  // Filter available gear by search query
  const filteredGear = availableGear.filter(item => {
    if (!searchQuery) return true;
    const name = getGearName(item.gearPayload).toLowerCase();
    return name.includes(searchQuery.toLowerCase());
  });

  const slotLabel = slot === 'weapon' ? 'Weapon' : slot === 'armor' ? 'Armor' : 'Item';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        className="max-w-3xl max-h-[80vh]" 
        data-testid="dialog-gear-switch"
        onEscapeKeyDown={(e) => {
          if (isGearMutating) {
            e.preventDefault();
          }
        }}
        onPointerDownOutside={(e) => {
          if (isGearMutating) {
            e.preventDefault();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>Equip {slotLabel}</DialogTitle>
          <DialogDescription>
            {isGearMutating ? (
              <span className="text-primary font-semibold">Applying gear changes...</span>
            ) : (
              `Select gear to equip in the ${slotLabel.toLowerCase()} slot`
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Currently Equipped Section */}
          {equippedLoading ? (
            <Skeleton className="h-32" />
          ) : currentlyEquipped ? (
            <Card className="border-primary" data-testid="card-currently-equipped">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-primary" />
                    <CardTitle className="text-sm">Currently Equipped</CardTitle>
                  </div>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => unequipMutation.mutate()}
                    disabled={unequipMutation.isPending || equipMutation.isPending}
                    data-testid="button-unequip"
                  >
                    <X className="h-4 w-4 mr-1" />
                    Unequip
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <GearCard item={currentlyEquipped.inventoryItem} isEquipped />
              </CardContent>
            </Card>
          ) : (
            <Card className="border-dashed" data-testid="card-no-gear-equipped">
              <CardContent className="py-8">
                <p className="text-center text-muted-foreground text-sm">
                  No {slotLabel.toLowerCase()} equipped
                </p>
              </CardContent>
            </Card>
          )}

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search gear..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-search-gear"
            />
          </div>

          {/* Available Gear List */}
          <div>
            <h3 className="text-sm font-semibold mb-3">Available {slotLabel}s</h3>
            <ScrollArea className="h-[300px] pr-4">
              {availableLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => (
                    <Skeleton key={i} className="h-32" />
                  ))}
                </div>
              ) : filteredGear.length === 0 ? (
                <Card>
                  <CardContent className="py-8">
                    <p className="text-center text-muted-foreground text-sm">
                      {searchQuery 
                        ? `No ${slotLabel.toLowerCase()}s match your search` 
                        : `No available ${slotLabel.toLowerCase()}s in inventory`}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {filteredGear.map((item) => (
                    <Card 
                      key={item.id}
                      data-testid={`gear-item-${item.id}`}
                    >
                      <CardContent className="pt-4">
                        <div className="flex items-start justify-between">
                          <GearCard item={item} />
                          <Button
                            size="sm"
                            className="ml-4 shrink-0"
                            disabled={equipMutation.isPending || unequipMutation.isPending}
                            onClick={() => equipMutation.mutate(item.id)}
                            data-testid={`button-equip-${item.id}`}
                          >
                            Equip
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Gear display card component
function GearCard({ item, isEquipped = false }: { item: InventoryItem; isEquipped?: boolean }) {
  const gearName = getGearName(item.gearPayload);
  const colorClass = getGearColorClass(item.gearPayload);
  const payload = item.gearPayload as any;

  return (
    <div className="flex-1 space-y-2">
      <div className="flex items-center gap-2">
        <span className={`font-semibold ${colorClass}`}>{gearName}</span>
        {isEquipped && <Badge variant="default">Equipped</Badge>}
        <Badge variant="secondary">×{item.quantity}</Badge>
      </div>

      {payload?.section && (
        <p className="text-xs text-muted-foreground capitalize">{payload.section}</p>
      )}

      {/* Effects Section */}
      {payload?.affixes && payload.affixes.some((a: any) => a.effects && a.effects.length > 0) && (
        <div className="pt-2 border-t">
          <p className="text-xs font-semibold mb-1 flex items-center gap-1">
            <Zap className="h-3 w-3" />
            Effects:
          </p>
          <div className="space-y-1">
            {payload.affixes.map((affix: any, idx: number) => (
              affix.effects && affix.effects.length > 0 && (
                <div key={idx}>
                  {affix.effects.map((effect: any, effectIdx: number) => {
                    const effectText = formatEffect(effect);
                    if (!effectText) return null;
                    
                    return (
                      <div key={effectIdx} className="text-xs flex items-start gap-1">
                        <span className="text-primary">•</span>
                        <span className="text-foreground">{effectText}</span>
                      </div>
                    );
                  })}
                </div>
              )
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
