import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { calculateHpPercentage } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface NpcPreviewProps {
  npc: {
    name: string;
    portrait?: string;
    race?: string;
    age?: number;
    sex?: string;
    class?: string;
    faction?: string;
    level?: number;
    currentHp?: number;
    maxHp?: number;
    abilities?: any[];
    traits?: any[];
    [key: string]: any;
  }
}

export function NpcPreview({ npc }: NpcPreviewProps) {
  // Calculate HP percentage for progress bar
  const hpPercentage = calculateHpPercentage(
    npc.currentHp || 0,
    npc.maxHp || 1
  );

  return (
    <Card className="overflow-hidden">
      <div className="bg-muted/40 p-4">
        <div className="flex items-center space-x-3">
          <div className="h-16 w-16 rounded-full bg-primary/20 flex items-center justify-center overflow-hidden">
            {npc.portrait ? (
              <img
                src={npc.portrait}
                alt={npc.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-lg font-bold">
                {npc.name ? npc.name.substring(0, 2) : "NPC"}
              </span>
            )}
          </div>
          <div>
            <h3 className="text-lg font-bold">{npc.name || "Unnamed NPC"}</h3>
            <div className="text-sm text-muted-foreground flex flex-wrap gap-1">
              <span>{npc.race || "Unknown Race"}</span>
              <span className="mx-1">•</span>
              <span>{npc.class || "Unknown Class"}</span>
              {npc.faction && (
                <>
                  <span className="mx-1">•</span>
                  <span>{npc.faction}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <CardContent className="p-4 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-sm">
            <span>Level {npc.level || 1}</span>
            <span>{npc.sex || "Unknown"}</span>
            <span>Age: {npc.age || "Unknown"}</span>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-sm">
            <span>HP</span>
            <span>
              {npc.currentHp || 0} / {npc.maxHp || 0}
            </span>
          </div>
          <Progress value={hpPercentage} className="h-2" />
        </div>

        <div className="space-y-1">
          <h4 className="text-sm font-medium">Stats</h4>
          <div className="grid grid-cols-4 gap-1 text-xs">
            <div className="flex flex-col items-center p-1 bg-muted/30 rounded">
              <span className="font-semibold">STR</span>
              <span>{npc.strength || 0}</span>
            </div>
            <div className="flex flex-col items-center p-1 bg-muted/30 rounded">
              <span className="font-semibold">INT</span>
              <span>{npc.intelligence || 0}</span>
            </div>
            <div className="flex flex-col items-center p-1 bg-muted/30 rounded">
              <span className="font-semibold">AWR</span>
              <span>{npc.awareness || 0}</span>
            </div>
            <div className="flex flex-col items-center p-1 bg-muted/30 rounded">
              <span className="font-semibold">SPD</span>
              <span>{npc.speed || 0}</span>
            </div>
            <div className="flex flex-col items-center p-1 bg-muted/30 rounded">
              <span className="font-semibold">CHR</span>
              <span>{npc.charisma || 0}</span>
            </div>
            <div className="flex flex-col items-center p-1 bg-muted/30 rounded">
              <span className="font-semibold">ACC</span>
              <span>{npc.accuracy || 0}</span>
            </div>
            <div className="flex flex-col items-center p-1 bg-muted/30 rounded">
              <span className="font-semibold">XF</span>
              <span>{npc.xFactor || 0}</span>
            </div>
            <div className="flex flex-col items-center p-1 bg-muted/30 rounded">
              <span className="font-semibold">CON</span>
              <span>{npc.constitution || 0}</span>
            </div>
          </div>
        </div>

        {/* Abilities preview */}
        {npc.abilities && npc.abilities.length > 0 && (
          <div className="space-y-1">
            <h4 className="text-sm font-medium">Abilities</h4>
            <div className="flex flex-wrap gap-1">
              {npc.abilities.slice(0, 3).map((ability) => (
                <Badge key={ability.id} variant="secondary">
                  {ability.name}
                </Badge>
              ))}
              {npc.abilities.length > 3 && (
                <Badge variant="outline">+{npc.abilities.length - 3} more</Badge>
              )}
            </div>
          </div>
        )}

        {/* Traits preview */}
        {npc.traits && npc.traits.length > 0 && (
          <div className="space-y-1">
            <h4 className="text-sm font-medium">Traits</h4>
            <div className="flex flex-wrap gap-1">
              {npc.traits.slice(0, 3).map((trait) => (
                <Badge key={trait.id} variant="outline">
                  {trait.name}
                </Badge>
              ))}
              {npc.traits.length > 3 && (
                <Badge variant="outline">+{npc.traits.length - 3} more</Badge>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}