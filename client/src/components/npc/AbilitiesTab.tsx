import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { SearchX, Plus, Trash } from "lucide-react";
import { Ability, NpcFormValues } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AbilitiesTabProps {
  npcId?: number;
  formValues: any;
  updateFormValues: (values: Partial<NpcFormValues>) => void;
}

export function AbilitiesTab({ npcId, formValues, updateFormValues }: AbilitiesTabProps) {
  const [selectedAbilityId, setSelectedAbilityId] = useState<number | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Fetch all abilities
  const { data: allAbilities = [] } = useQuery({
    queryKey: ["/api/abilities"],
    queryFn: async () => {
      const res = await fetch("/api/abilities");
      if (!res.ok) throw new Error("Failed to fetch abilities");
      return res.json();
    },
  });

  // Filter abilities for the NPC's class
  const filteredAbilities = allAbilities.filter((ability: any) => {
    try {
      // Abilities might have allowed_classes or allowedClasses depending on the schema
      const allowedClasses = ability.allowed_classes || ability.allowedClasses || [];
      
      // Handle the case where allowedClasses might be stored as a string in JSON
      let parsedClasses = [];
      if (typeof allowedClasses === 'string') {
        try {
          parsedClasses = JSON.parse(allowedClasses);
        } catch (e) {
          parsedClasses = [];
        }
      } else if (Array.isArray(allowedClasses)) {
        parsedClasses = allowedClasses;
      }
      
      // If no class restrictions or includes NPC class
      return parsedClasses.length === 0 || 
             parsedClasses.includes(formValues.class);
    } catch (error) {
      console.error("Error filtering ability:", error);
      return false;
    }
  });

  // Add ability to NPC
  const addAbilityMutation = useMutation({
    mutationFn: async () => {
      if (!selectedAbilityId) return null;
      
      // For now just update the local abilities array
      const selectedAbility = allAbilities.find(
        (ability: Ability) => ability.id === selectedAbilityId
      );
      
      if (selectedAbility) {
        const updatedAbilities = [...(formValues.abilities || []), selectedAbility];
        updateFormValues({ abilities: updatedAbilities });
      }
      
      return null;
    },
    onSuccess: () => {
      setSelectedAbilityId(null);
      toast({
        title: "Ability added",
        description: "The ability has been added to this NPC.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "There was a problem adding the ability.",
        variant: "destructive",
      });
    },
  });

  // Remove ability from NPC
  const removeAbility = (abilityId: number) => {
    const updatedAbilities = (formValues.abilities || []).filter(
      (ability: Ability) => ability.id !== abilityId
    );
    updateFormValues({ abilities: updatedAbilities });
    
    toast({
      title: "Ability removed",
      description: "The ability has been removed from this NPC.",
    });
  };

  return (
    <Card>
      <CardContent className="pt-6 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">NPC Abilities</h3>
          <Dialog>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="mr-2 h-4 w-4" /> Add Ability
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Ability to NPC</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Select
                    value={selectedAbilityId?.toString() || ""}
                    onValueChange={(value) => setSelectedAbilityId(Number(value))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select an ability" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredAbilities.map((ability: Ability) => (
                        <SelectItem key={ability.id} value={ability.id.toString()}>
                          {ability.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button 
                  onClick={() => addAbilityMutation.mutate()}
                  disabled={!selectedAbilityId || addAbilityMutation.isPending}
                  className="w-full"
                >
                  Add Ability
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Abilities list */}
        {(formValues.abilities || []).length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <SearchX className="mx-auto h-12 w-12 mb-3 text-muted-foreground/60" />
            <p>No abilities added to this NPC yet.</p>
            <p className="text-sm">Click "Add Ability" to assign abilities.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="w-[100px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(formValues.abilities || []).map((ability: Ability) => (
                <TableRow key={ability.id}>
                  <TableCell className="font-medium">{ability.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {ability.type?.charAt(0).toUpperCase() + ability.type?.slice(1) || "Unknown"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={() => removeAbility(ability.id)}
                    >
                      <Trash className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}