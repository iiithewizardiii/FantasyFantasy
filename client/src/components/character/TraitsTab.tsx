import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { UseFormReturn } from "react-hook-form";
import { 
  FormField, 
  FormItem, 
  FormLabel, 
  FormDescription, 
  FormMessage 
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Search, Plus, X } from "lucide-react";
import { CharacterFormValues, Trait } from "@shared/schema";
import { truncateText } from "@/lib/utils";

interface TraitsTabProps {
  form: UseFormReturn<CharacterFormValues>;
}

export function TraitsTab({ form }: TraitsTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const traits = form.watch("traits") || [];

  // Fetch all available traits
  const { data: dbTraits = [], isLoading } = useQuery<Trait[]>({
    queryKey: ["/api/traits"],
  });

  // Filter traits based on search
  const filteredTraits = searchQuery
    ? dbTraits.filter(
        (trait) =>
          trait.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          trait.description.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : dbTraits;

  // Handle adding a trait to character
  const handleAddTrait = (traitId: number) => {
    const currentTraits = form.getValues("traits") || [];
    const traitIdStr = traitId.toString();
    if (!currentTraits.includes(traitIdStr)) {
      form.setValue("traits", [...currentTraits, traitIdStr]);
    }
  };

  // Handle removing a trait from character
  const handleRemoveTrait = (traitId: number) => {
    const currentTraits = form.getValues("traits") || [];
    const traitIdStr = traitId.toString();
    form.setValue(
      "traits",
      currentTraits.filter((id) => id !== traitIdStr)
    );
  };

  // Get trait name by ID
  const getTraitName = (traitId: string): string => {
    const trait = dbTraits.find((a) => a.id.toString() === traitId);
    return trait ? trait.name : `Trait #${traitId}`;
  };

  // Get selected traits details
  const selectedTraits = dbTraits.filter((trait) => 
    traits.includes(trait.id.toString())
  );

  return (
    <div className="space-y-6">
      {/* Selected Traits */}
      <Card>
        <CardHeader>
          <CardTitle>Character Traits</CardTitle>
          <CardDescription>
            Traits added to this character
          </CardDescription>
        </CardHeader>
        <CardContent>
          {selectedTraits.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground">
              No traits selected. Add traits from the list below.
            </div>
          ) : (
            <div className="space-y-2">
              {selectedTraits.map((trait) => (
                <div
                  key={trait.id}
                  className="flex items-center justify-between p-2 border rounded-md"
                >
                  <div>
                    <div className="font-medium">{trait.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {truncateText(trait.description, 50)}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveTrait(parseInt(trait.id.toString()))}
                    className="text-destructive hover:text-destructive"
                  >
                    <X className="h-4 w-4" />
                    <span className="sr-only">Remove</span>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Available Traits */}
      <Card>
        <CardHeader>
          <CardTitle>Available Traits</CardTitle>
          <CardDescription>
            Select traits to add to your character
          </CardDescription>
          <div className="flex items-center space-x-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search traits..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="max-w-sm"
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-4">
              <p className="text-muted-foreground">Loading traits...</p>
            </div>
          ) : filteredTraits.length === 0 ? (
            <div className="text-center py-4">
              <p className="text-muted-foreground">No traits found</p>
            </div>
          ) : (
            <div className="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTraits.map((trait) => {
                    const traitIdStr = trait.id.toString();
                    const isSelected = traits.includes(traitIdStr);
                    
                    return (
                      <TableRow key={trait.id}>
                        <TableCell className="font-medium">{trait.name}</TableCell>
                        <TableCell>
                          {truncateText(trait.description, 50)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleAddTrait(parseInt(trait.id.toString()))}
                            disabled={isSelected}
                          >
                            {isSelected ? (
                              <Badge variant="outline" className="ml-2">
                                Added
                              </Badge>
                            ) : (
                              <Plus className="h-4 w-4" />
                            )}
                            <span className="sr-only">Add</span>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}