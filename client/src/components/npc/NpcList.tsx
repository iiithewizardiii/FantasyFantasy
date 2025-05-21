import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { MoreHorizontal, Edit, Trash2 } from "lucide-react";
import { calculateHpPercentage } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Npc {
  id: number;
  name: string;
  portrait?: string;
  race: string;
  age: number;
  sex: string;
  class: string;
  faction: string;
  level: number;
  currentHp: number;
  maxHp: number;
}

interface NpcListProps {
  npcs: Npc[];
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
}

export function NpcList({ npcs, onEdit, onDelete }: NpcListProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {npcs.map((npc) => (
        <Card key={npc.id} className="overflow-hidden hover:shadow-md transition-shadow">
          <CardHeader className="p-4 pb-2">
            <div className="flex justify-between items-start">
              <div className="flex items-center space-x-3">
                <Avatar className="h-12 w-12 border">
                  {npc.portrait ? (
                    <AvatarImage src={npc.portrait} alt={npc.name} />
                  ) : (
                    <AvatarFallback>{npc.name.substring(0, 2)}</AvatarFallback>
                  )}
                </Avatar>
                <div>
                  <CardTitle className="text-lg">{npc.name}</CardTitle>
                  <div className="text-sm text-muted-foreground">
                    {npc.race} {npc.class}
                  </div>
                </div>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <MoreHorizontal className="h-4 w-4" />
                    <span className="sr-only">Open menu</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onEdit(npc.id)}>
                    <Edit className="mr-2 h-4 w-4" />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => onDelete(npc.id)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </CardHeader>

          <CardContent className="p-4 pt-2">
            <div className="grid grid-cols-2 gap-1 mb-3 text-sm">
              <div>
                <span className="text-muted-foreground">Faction:</span>{" "}
                <Badge variant="outline">{npc.faction || "None"}</Badge>
              </div>
              <div>
                <span className="text-muted-foreground">Level:</span>{" "}
                <span className="font-medium">{npc.level}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Sex:</span>{" "}
                <span>{npc.sex}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Age:</span>{" "}
                <span>{npc.age}</span>
              </div>
            </div>
            
            <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">HP</span>
                <span>
                  {npc.currentHp} / {npc.maxHp} 
                  ({Math.round(calculateHpPercentage(npc.currentHp, npc.maxHp))}%)
                </span>
              </div>
              <Progress 
                value={calculateHpPercentage(npc.currentHp, npc.maxHp)} 
                className="h-2"
              />
            </div>
            
            <Button
              variant="default"
              className="w-full mt-4"
              onClick={() => onEdit(npc.id)}
            >
              View & Edit
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}