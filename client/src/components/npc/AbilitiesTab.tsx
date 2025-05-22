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

  // Allow all abilities for NPCs - no class filtering
  const filteredAbilities = allAbilities;

  // Add ability to NPC (with 3-ability limit)
  const addAbilityMutation = useMutation({
    mutationFn: async () => {
      if (!selectedAbilityId) return null;
      
      // Check if already has 3 abilities
      const currentAbilities = formValues.abilities || [];
      if (currentAbilities.length >= 3) {
        throw new Error("NPCs can have a maximum of 3 abilities");
      }
      
      // Store only the ability ID (as a string) since that's what the schema expects
      if (selectedAbilityId) {
        // Convert existing abilities to just store IDs if they're full objects
        const currentAbilityIds = currentAbilities.map((ability: any) => 
          typeof ability === 'object' ? String(ability.id) : ability
        );
        
        // Add the new ability ID
        const updatedAbilities = [...currentAbilityIds, String(selectedAbilityId)];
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
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "There was a problem adding the ability.",
        variant: "destructive",
      });
    },
  });

  // Remove ability from NPC
  const removeAbility = (abilityId: number) => {
    // Handle both cases: when abilities are stored as objects or as ID strings
    const updatedAbilities = (formValues.abilities || []).filter(
      (ability: any) => {
        if (typeof ability === 'object') {
          return ability.id !== abilityId;
        } else {
          return ability !== String(abilityId);
        }
      }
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
          <div>
            <h3 className="text-lg font-semibold">NPC Abilities</h3>
            <p className="text-sm text-muted-foreground">NPCs can have up to 3 abilities</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button 
                size="sm"
                disabled={(formValues.abilities || []).length >= 3}
              >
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
              {(formValues.abilities || []).map((abilityOrId: any) => {
                // Find the full ability data by ID if we only have the ID
                let ability: any;
                let abilityId: number;
                
                if (typeof abilityOrId === 'object') {
                  ability = abilityOrId;
                  abilityId = ability.id;
                } else {
                  // If we only have the ID, find the ability in the allAbilities array
                  abilityId = parseInt(abilityOrId);
                  ability = allAbilities.find(a => a.id === abilityId) || {
                    id: abilityId,
                    name: "Loading...",
                    type: "unknown"
                  };
                }
                
                return (
                  <TableRow key={abilityId}>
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
                        onClick={() => removeAbility(abilityId)}
                      >
                        <Trash className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}