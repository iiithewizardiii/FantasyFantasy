import { useState } from "react";
import { UseFormReturn } from "react-hook-form";
import { NpcFormValues } from "@shared/schema";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface TraitsTabProps {
  form: UseFormReturn<NpcFormValues>;
}

type Trait = {
  id: number;
  name: string;
  description: string;
};

export function TraitsTab({ form }: TraitsTabProps) {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch all traits
  const { data: traits = [], isLoading } = useQuery({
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

  // Filter traits by search query
  const filteredTraits = traits.filter((trait: Trait) => {
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      trait.name.toLowerCase().includes(query) ||
      trait.description.toLowerCase().includes(query)
    );
  });

  // Get currently selected trait IDs
  const npcTraits = form.getValues().traits.map(id => parseInt(id.toString()));

  // Toggle trait selection
  const toggleTrait = (traitId: number) => {
    const currentTraits = form.getValues().traits.map(id => parseInt(id.toString()));
    let newTraits: number[];
    
    if (currentTraits.includes(traitId)) {
      // Remove trait
      newTraits = currentTraits.filter(id => id !== traitId);
    } else {
      // Add trait
      newTraits = [...currentTraits, traitId];
    }
    
    form.setValue('traits', newTraits.map(id => id.toString()), { shouldDirty: true });
  };

  // Check if a trait is selected
  const isTraitSelected = (traitId: number) => {
    return npcTraits.includes(traitId);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium">Traits</h3>
        
        <div className="relative w-64">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search traits..."
            className="pl-8"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-4">Loading traits...</div>
      ) : filteredTraits.length === 0 ? (
        <Card>
          <CardContent className="py-6 text-center">
            <p className="text-muted-foreground">
              {searchQuery ? "No traits match your search." : "No traits available."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTraits.map((trait: Trait) => (
            <Card key={trait.id} className="overflow-hidden">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{trait.name}</CardTitle>
                  <div className="flex items-center space-x-2">
                    <Switch 
                      id={`trait-${trait.id}`} 
                      checked={isTraitSelected(trait.id)}
                      onCheckedChange={() => toggleTrait(trait.id)}
                    />
                    <Label htmlFor={`trait-${trait.id}`}>
                      {isTraitSelected(trait.id) ? "Selected" : "Select"}
                    </Label>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent>
                <p className="text-sm text-muted-foreground">{trait.description}</p>
                
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <div className="border rounded p-2">
                    <h4 className="text-xs font-medium mb-1">Rules (Game)</h4>
                    <p className="text-xs text-muted-foreground">Coming Soon</p>
                  </div>
                  <div className="border rounded p-2">
                    <h4 className="text-xs font-medium mb-1">Rules (Interact)</h4>
                    <p className="text-xs text-muted-foreground">Coming Soon</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}