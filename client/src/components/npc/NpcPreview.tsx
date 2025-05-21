import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { calculateHpPercentage } from "@/lib/utils";
import { NpcFormValues } from "@shared/schema";
import { useQuery } from "@tanstack/react-query";

interface NpcPreviewProps {
  npc: NpcFormValues;
  portraitUrl?: string;
}

export function NpcPreview({ npc, portraitUrl }: NpcPreviewProps) {
  // Fetch abilities to display their names
  const { data: abilities = [] } = useQuery({
    queryKey: ['/api/abilities'],
    queryFn: async () => {
      const res = await fetch('/api/abilities');
      if (!res.ok) {
        if (res.status === 404) {
          return []; // Return empty array if endpoint not found
        }
        throw new Error("Failed to fetch abilities");
      }
      return res.json();
    }
  });

  // Fetch traits to display their names
  const { data: traits = [] } = useQuery({
    queryKey: ['/api/traits'],
    queryFn: async () => {
      const res = await fetch('/api/traits');
      if (!res.ok) {
        if (res.status === 404) {
          return []; // Return empty array if endpoint not found
        }
        throw new Error("Failed to fetch traits");
      }
      return res.json();
    }
  });

  // Resolve ability and trait names from their IDs
  const resolvedAbilities = npc.abilities
    .map(id => {
      const ability = abilities.find((a: any) => a.id === parseInt(id.toString()));
      return ability ? { id: ability.id, name: ability.name } : null;
    })
    .filter(Boolean);

  const resolvedTraits = npc.traits
    .map(id => {
      const trait = traits.find((t: any) => t.id === parseInt(id.toString()));
      return trait ? { id: trait.id, name: trait.name } : null;
    })
    .filter(Boolean);

  return (
    <Card className="sticky top-6">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16 border">
            {portraitUrl ? (
              <AvatarImage src={portraitUrl} alt={npc.name} />
            ) : (
              <AvatarFallback>{npc.name?.substring(0, 2) || "NPC"}</AvatarFallback>
            )}
          </Avatar>
          <div>
            <CardTitle>{npc.name || "New NPC"}</CardTitle>
            <CardDescription>
              {npc.race && npc.class ? `${npc.race} ${npc.class}` : "NPC Details"}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-2 text-sm">
          <div>
            <p className="text-muted-foreground">Level</p>
            <p className="font-medium">{npc.level || 1}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Sex</p>
            <p className="font-medium">{npc.sex || "Unknown"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Age</p>
            <p className="font-medium">{npc.age || "Unknown"}</p>
          </div>
        </div>
        
        <div>
          <p className="text-muted-foreground text-sm mb-1">HP</p>
          <div className="flex justify-between text-sm mb-1">
            <span className="font-medium">
              {npc.currentHp || 0} / {npc.maxHp || 0}
            </span>
            <span>
              {Math.round(calculateHpPercentage(npc.currentHp || 0, npc.maxHp || 0))}%
            </span>
          </div>
          <Progress 
            value={calculateHpPercentage(npc.currentHp || 0, npc.maxHp || 0)} 
            className="h-2"
          />
        </div>
        
        <Separator />
        
        <div>
          <h4 className="text-sm font-medium mb-2">Stats</h4>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">STR</span>
              <span>{npc.strength || 10}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">INT</span>
              <span>{npc.intelligence || 10}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">AWR</span>
              <span>{npc.awareness || 10}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">SPD</span>
              <span>{npc.speed || 10}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">CHA</span>
              <span>{npc.charisma || 10}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">ACC</span>
              <span>{npc.accuracy || 10}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">XFT</span>
              <span>{npc.xFactor || 10}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">CON</span>
              <span>{npc.constitution || 10}</span>
            </div>
          </div>
        </div>
        
        <Separator />
        
        <div>
          <h4 className="text-sm font-medium mb-2">Abilities</h4>
          {resolvedAbilities.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {resolvedAbilities.map((ability: any) => (
                <Badge key={ability.id} variant="secondary">{ability.name}</Badge>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No abilities selected</p>
          )}
        </div>
        
        <Separator />
        
        <div>
          <h4 className="text-sm font-medium mb-2">Traits</h4>
          {resolvedTraits.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {resolvedTraits.map((trait: any) => (
                <Badge key={trait.id} variant="outline">{trait.name}</Badge>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No traits selected</p>
          )}
        </div>
        
        {npc.faction && (
          <>
            <Separator />
            <div>
              <h4 className="text-sm font-medium mb-2">Faction</h4>
              <Badge>{npc.faction}</Badge>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}