import { useState } from "react";
import { UseFormReturn } from "react-hook-form";
import { NpcFormValues } from "@shared/schema";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { CLASSES } from "@/lib/constants";
import { useToast } from "@/hooks/use-toast";

// Convert CLASSES object array to string array for class filtering
const CLASS_VALUES = CLASSES.map(cls => cls.value);

interface AbilitiesTabProps {
  form: UseFormReturn<NpcFormValues>;
}

type Ability = {
  id: number;
  name: string;
  description: string;
  type: string;
  allowedClasses: string[];
};

type AbilityEffect = {
  id: number;
  abilityId: number;
  effectType: string;
  effectAction: string;
  effectMin: number;
  effectMax: number;
  duration: number;
  target: string;
};

export function AbilitiesTab({ form }: AbilitiesTabProps) {
  const { toast } = useToast();
  const [selectedClass, setSelectedClass] = useState(form.getValues().class);
  const [abilityDetails, setAbilityDetails] = useState<{ [key: number]: AbilityEffect[] }>({});

  const { data: abilities = [] } = useQuery({
    queryKey: ['/api/abilities'],
    queryFn: async () => {
      const res = await fetch('/api/abilities');
      return res.json();
    }
  });

  // Fetch ability effects when needed
  const fetchEffectsForAbility = async (abilityId: number) => {
    if (abilityDetails[abilityId]) return;

    try {
      const res = await fetch(`/api/abilities/${abilityId}/effects`);
      const effects = await res.json();
      setAbilityDetails(prev => ({
        ...prev,
        [abilityId]: effects
      }));
    } catch (error) {
      console.error(`Error fetching effects for ability ${abilityId}:`, error);
    }
  };

  // Filter abilities by selected class and those already assigned to the NPC
  const npcAbilities = form.getValues().abilities.map(id => parseInt(id));
  
  // Get abilities that match the NPC's class or are already assigned
  const filterAbilities = (abilities: Ability[]) => {
    return abilities.filter(ability => {
      // If no class is selected or ability has no class restrictions, show it
      if (!selectedClass || ability.allowedClasses.length === 0) return true;
      
      // Check if the ability is allowed for the selected class
      const allowedForClass = ability.allowedClasses.includes(selectedClass);
      
      // Always show abilities that are already assigned to the NPC
      const isAssigned = npcAbilities.includes(ability.id);
      
      return allowedForClass || isAssigned;
    });
  };

  const filteredAbilities = filterAbilities(abilities as Ability[]);

  // Toggle ability selection
  const toggleAbility = (abilityId: number) => {
    const currentAbilities = form.getValues().abilities.map(id => parseInt(id.toString()));
    let newAbilities: number[];
    
    if (currentAbilities.includes(abilityId)) {
      // Remove ability
      newAbilities = currentAbilities.filter(id => id !== abilityId);
    } else {
      // Add ability
      newAbilities = [...currentAbilities, abilityId];
    }
    
    form.setValue('abilities', newAbilities.map(id => id.toString()), { shouldDirty: true });
  };

  // Check if an ability is selected
  const isAbilitySelected = (abilityId: number) => {
    return npcAbilities.includes(abilityId);
  };

  // Handle class filter change
  const handleClassFilterChange = (value: string) => {
    setSelectedClass(value);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium">Abilities</h3>
        
        <Select 
          onValueChange={handleClassFilterChange}
          value={selectedClass}
        >
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Filter by class" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Classes</SelectItem>
            {CLASSES.map((cls) => (
              <SelectItem key={cls.value} value={cls.value}>{cls.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {abilities.length === 0 ? (
        <Card>
          <CardContent className="py-6 text-center">
            <p className="text-muted-foreground">No abilities available.</p>
          </CardContent>
        </Card>
      ) : filteredAbilities.length === 0 ? (
        <Card>
          <CardContent className="py-6 text-center">
            <p className="text-muted-foreground">No abilities match the selected class.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredAbilities.map((ability: Ability) => (
            <Card key={ability.id} className="overflow-hidden">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{ability.name}</CardTitle>
                  <div className="flex items-center space-x-2">
                    <Switch 
                      id={`ability-${ability.id}`} 
                      checked={isAbilitySelected(ability.id)}
                      onCheckedChange={() => toggleAbility(ability.id)}
                    />
                    <Label htmlFor={`ability-${ability.id}`}>
                      {isAbilitySelected(ability.id) ? "Selected" : "Select"}
                    </Label>
                  </div>
                </div>
                <div className="text-sm text-muted-foreground">{ability.description}</div>
                <div className="flex flex-wrap gap-1 mt-1">
                  <Badge variant="outline">{ability.type}</Badge>
                  {ability.allowedClasses.map(cls => (
                    <Badge key={cls} variant="secondary">{cls}</Badge>
                  ))}
                </div>
              </CardHeader>
              
              <CardContent className="pb-3">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => fetchEffectsForAbility(ability.id)}
                  className="text-xs"
                >
                  {abilityDetails[ability.id] ? "Hide Effects" : "Show Effects"}
                </Button>
                
                {abilityDetails[ability.id] && abilityDetails[ability.id].length > 0 && (
                  <div className="mt-2 border rounded-md overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Effect</TableHead>
                          <TableHead>Action</TableHead>
                          <TableHead>Target</TableHead>
                          <TableHead>Min</TableHead>
                          <TableHead>Max</TableHead>
                          <TableHead>Duration</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {abilityDetails[ability.id].map((effect) => (
                          <TableRow key={effect.id}>
                            <TableCell>
                              <Badge variant="outline">
                                {effect.effectType}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant={effect.effectAction === 'heal' ? 'default' : 'destructive'}>
                                {effect.effectAction === 'heal' ? 'HEAL' : 'DAM'}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">
                                {effect.target || "enemy"}
                              </Badge>
                            </TableCell>
                            <TableCell>{effect.effectMin}</TableCell>
                            <TableCell>{effect.effectMax}</TableCell>
                            <TableCell>{effect.duration} rounds</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
                
                {abilityDetails[ability.id] && abilityDetails[ability.id].length === 0 && (
                  <div className="mt-2 text-sm text-muted-foreground">
                    This ability has no effects.
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="text-sm text-muted-foreground">
        Note: Selected abilities must be compatible with the NPC's class. Incompatible abilities will be removed when you change the NPC's class.
      </div>
    </div>
  );
}