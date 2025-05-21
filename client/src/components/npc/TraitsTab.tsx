import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SearchX, Plus, Trash } from "lucide-react";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Trait, NpcFormValues } from "@shared/schema";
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

interface TraitsTabProps {
  npcId?: number;
  formValues: any;
  updateFormValues: (values: Partial<NpcFormValues>) => void;
}

export function TraitsTab({ npcId, formValues, updateFormValues }: TraitsTabProps) {
  const [selectedTraitId, setSelectedTraitId] = useState<number | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Fetch all traits
  const { data: allTraits = [] } = useQuery({
    queryKey: ["/api/traits"],
    queryFn: async () => {
      const res = await fetch("/api/traits");
      if (!res.ok) throw new Error("Failed to fetch traits");
      return res.json();
    },
  });

  // Add trait to NPC
  const addTraitMutation = useMutation({
    mutationFn: async () => {
      if (!selectedTraitId) return null;
      
      // For now just update the local traits array
      const selectedTrait = allTraits.find(
        (trait: Trait) => trait.id === selectedTraitId
      );
      
      if (selectedTrait) {
        const updatedTraits = [...(formValues.traits || []), selectedTrait];
        updateFormValues({ traits: updatedTraits });
      }
      
      return null;
    },
    onSuccess: () => {
      setSelectedTraitId(null);
      toast({
        title: "Trait added",
        description: "The trait has been added to this NPC.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "There was a problem adding the trait.",
        variant: "destructive",
      });
    },
  });

  // Remove trait from NPC
  const removeTrait = (traitId: number) => {
    const updatedTraits = (formValues.traits || []).filter(
      (trait: Trait) => trait.id !== traitId
    );
    updateFormValues({ traits: updatedTraits });
    
    toast({
      title: "Trait removed",
      description: "The trait has been removed from this NPC.",
    });
  };

  return (
    <Card>
      <CardContent className="pt-6 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">NPC Traits</h3>
          <Dialog>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="mr-2 h-4 w-4" /> Add Trait
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Trait to NPC</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Select
                    value={selectedTraitId?.toString() || ""}
                    onValueChange={(value) => setSelectedTraitId(Number(value))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a trait" />
                    </SelectTrigger>
                    <SelectContent>
                      {allTraits.map((trait: Trait) => (
                        <SelectItem key={trait.id} value={trait.id.toString()}>
                          {trait.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button 
                  onClick={() => addTraitMutation.mutate()}
                  disabled={!selectedTraitId || addTraitMutation.isPending}
                  className="w-full"
                >
                  Add Trait
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Traits list */}
        {(formValues.traits || []).length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <SearchX className="mx-auto h-12 w-12 mb-3 text-muted-foreground/60" />
            <p>No traits added to this NPC yet.</p>
            <p className="text-sm">Click "Add Trait" to assign traits.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="w-[100px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(formValues.traits || []).map((trait: Trait) => (
                <TableRow key={trait.id}>
                  <TableCell className="font-medium">{trait.name}</TableCell>
                  <TableCell>{trait.description}</TableCell>
                  <TableCell>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={() => removeTrait(trait.id)}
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