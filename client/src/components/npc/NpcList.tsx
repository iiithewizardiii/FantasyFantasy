import { Pencil, Trash2 } from "lucide-react";
import { Link } from "wouter";
import { 
  Card, 
  CardContent,
  CardDescription,
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { 
  Avatar,
  AvatarImage,
  AvatarFallback
} from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { truncateText, calculateHpPercentage } from "@/lib/utils";
import { type Npc } from "@shared/schema";
import { Progress } from "@/components/ui/progress";

interface NpcListProps {
  npcs: Npc[];
  onDeleteClick: (npc: Npc) => void;
}

export function NpcList({ npcs, onDeleteClick }: NpcListProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {npcs.map((npc) => (
        <Card key={npc.id} className="overflow-hidden hover:shadow-md transition-shadow">
          <Link href={`/npc-editor/${npc.id}`}>
            <CardHeader className="pb-3 cursor-pointer">
              <div className="flex items-center space-x-3">
                <Avatar className="h-10 w-10 border">
                  {npc.portrait ? (
                    <AvatarImage src={npc.portrait} alt={npc.name} />
                  ) : (
                    <AvatarFallback>{npc.name.substring(0, 2)}</AvatarFallback>
                  )}
                </Avatar>
                <div className="space-y-1">
                  <CardTitle className="text-xl">{npc.name}</CardTitle>
                  <CardDescription className="text-sm">
                    Level {npc.level} {npc.race} {npc.class}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
          </Link>
          
          <CardContent className="pb-3">
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>HP</span>
                  <span>
                    {npc.currentHp} / {npc.maxHp}
                  </span>
                </div>
                <Progress
                  value={calculateHpPercentage(npc.currentHp, npc.maxHp)}
                  className="h-2"
                />
              </div>
              
              <div className="flex flex-wrap gap-1">
                <Badge variant="outline">{npc.faction}</Badge>
                <Badge variant="secondary">{npc.sex}</Badge>
                {npc.age && <Badge variant="outline">Age: {npc.age}</Badge>}
              </div>

              <div className="text-sm grid grid-cols-2 gap-x-2 gap-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">STR:</span>
                  <span>{npc.strength}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">INT:</span>
                  <span>{npc.intelligence}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">AWR:</span>
                  <span>{npc.awareness}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">SPD:</span>
                  <span>{npc.speed}</span>
                </div>
              </div>
            </div>
          </CardContent>
          
          <CardFooter className="flex justify-end pt-0 space-x-2">
            <Button variant="ghost" size="icon" asChild>
              <Link href={`/npc-editor/${npc.id}`}>
                <Pencil className="h-4 w-4" />
                <span className="sr-only">Edit</span>
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.preventDefault();
                onDeleteClick(npc);
              }}
            >
              <Trash2 className="h-4 w-4" />
              <span className="sr-only">Delete</span>
            </Button>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}