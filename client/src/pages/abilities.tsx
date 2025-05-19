import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useState, useEffect } from "react";
import { PlusCircle, Search, Trash2, Edit, ChevronUp, ChevronDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { truncateText } from "@/lib/utils";
import type { Ability, AbilityEffect } from "@shared/schema";

// Define sort types
type SortDirection = "asc" | "desc";
type SortField = "name" | "description" | "type";

export default function AbilitiesPage() {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [abilityEffectCounts, setAbilityEffectCounts] = useState<Record<number, number>>({});
  const [abilityEffects, setAbilityEffects] = useState<Record<number, AbilityEffect[]>>({});
  const { toast } = useToast();

  // Query all abilities
  const {
    data: abilities = [],
    isLoading,
    isError,
    error,
  } = useQuery<Ability[]>({
    queryKey: ["/api/abilities"],
    staleTime: 1000 * 60, // 1 minute
  });
  
  // Fetch effects for all abilities
  useEffect(() => {
    const fetchEffects = async () => {
      const counts: Record<number, number> = {};
      const effectsData: Record<number, AbilityEffect[]> = {};
      
      for (const ability of abilities) {
        try {
          const response = await fetch(`/api/abilities/${ability.id}/effects`);
          if (response.ok) {
            const effects = await response.json();
            counts[ability.id] = effects.length;
            effectsData[ability.id] = effects;
          }
        } catch (err) {
          console.error(`Error fetching effects for ability ${ability.id}:`, err);
        }
      }
      
      setAbilityEffectCounts(counts);
      setAbilityEffects(effectsData);
    };
    
    if (abilities.length > 0) {
      fetchEffects();
    }
  }, [abilities]);

  // Handle delete ability
  const handleDeleteClick = async (ability: Ability) => {
    if (!window.confirm(`Are you sure you want to delete ${ability.name}?`)) {
      return;
    }

    try {
      await apiRequest("DELETE", `/api/abilities/${ability.id}`);

      // Invalidate query cache to refresh the list
      queryClient.invalidateQueries({ queryKey: ["/api/abilities"] });

      toast({
        title: "Ability deleted",
        description: `${ability.name} has been removed.`,
      });
    } catch (error) {
      console.error("Failed to delete ability:", error);
      toast({
        title: "Error",
        description: "Failed to delete ability. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Handle sort column click
  const handleSortClick = (field: SortField) => {
    if (sortField === field) {
      // If clicking the same field, toggle direction
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      // If clicking a different field, set it as the new sort field and default to ascending
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // Filter abilities based on search query
  const filteredAbilities = abilities
    .filter((ability) => {
      if (!searchQuery) return true;
      
      const query = searchQuery.toLowerCase();
      return (
        ability.name.toLowerCase().includes(query) ||
        ability.description.toLowerCase().includes(query) ||
        ability.type.toLowerCase().includes(query)
      );
    })
    // Sort the filtered abilities
    .sort((a, b) => {
      // Helper function to compare values
      const compare = (valueA: any, valueB: any, direction: SortDirection) => {
        if (valueA < valueB) return direction === "asc" ? -1 : 1;
        if (valueA > valueB) return direction === "asc" ? 1 : -1;
        return 0;
      };

      // Sort based on the selected field
      switch (sortField) {
        case "name":
          return compare(a.name.toLowerCase(), b.name.toLowerCase(), sortDirection);
        case "description":
          return compare(a.description.toLowerCase(), b.description.toLowerCase(), sortDirection);
        case "type":
          return compare(a.type.toLowerCase(), b.type.toLowerCase(), sortDirection);
        default:
          return 0;
      }
    });

  if (isError) {
    return (
      <div className="text-center py-10">
        <h2 className="text-xl text-destructive">Error loading abilities</h2>
        <p className="text-muted-foreground">{String(error)}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Abilities</h1>
        <Button onClick={() => navigate("/abilities/new")}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Create Ability
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Manage Abilities</CardTitle>
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search abilities..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="max-w-sm"
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground">Loading abilities...</p>
            </div>
          ) : abilities.length === 0 ? (
            <div className="text-center py-10">
              <h3 className="text-lg font-medium">No abilities found</h3>
              <p className="text-muted-foreground mt-2">
                Create your first ability to get started.
              </p>
              <Button
                onClick={() => navigate("/abilities/new")}
                className="mt-4"
              >
                <PlusCircle className="mr-2 h-4 w-4" />
                Create Ability
              </Button>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16"></TableHead>
                    <TableHead 
                      className="cursor-pointer hover:text-primary transition-colors"
                      onClick={() => handleSortClick("name")}
                    >
                      <div className="flex items-center space-x-1">
                        <span>Name</span>
                        {sortField === "name" && (
                          sortDirection === "asc" ? 
                            <ChevronUp className="h-4 w-4" /> : 
                            <ChevronDown className="h-4 w-4" />
                        )}
                      </div>
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer hover:text-primary transition-colors"
                      onClick={() => handleSortClick("description")}
                    >
                      <div className="flex items-center space-x-1">
                        <span>Description</span>
                        {sortField === "description" && (
                          sortDirection === "asc" ? 
                            <ChevronUp className="h-4 w-4" /> : 
                            <ChevronDown className="h-4 w-4" />
                        )}
                      </div>
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer hover:text-primary transition-colors"
                      onClick={() => handleSortClick("type")}
                    >
                      <div className="flex items-center space-x-1">
                        <span>Type</span>
                        {sortField === "type" && (
                          sortDirection === "asc" ? 
                            <ChevronUp className="h-4 w-4" /> : 
                            <ChevronDown className="h-4 w-4" />
                        )}
                      </div>
                    </TableHead>
                    <TableHead>Effects</TableHead>
                    <TableHead>Classes</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAbilities.map((ability) => (
                    <TableRow 
                      key={ability.id}
                      className="cursor-pointer hover:bg-secondary/10 transition-colors"
                      onClick={(e) => {
                        // Only navigate if the click was not in the actions cell
                        if (!(e.target as Element).closest('.actions-cell')) {
                          navigate(`/abilities/${ability.id}`);
                        }
                      }}
                    >
                      <TableCell className="w-16 h-16 p-2">
                        <div className="w-12 h-12 rounded-md overflow-hidden border bg-muted/30 flex items-center justify-center">
                          {ability.thumbnail ? (
                            <img 
                              src={ability.thumbnail} 
                              alt={`${ability.name} thumbnail`} 
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-xs text-muted-foreground text-center">No image</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">
                        {ability.name}
                      </TableCell>
                      <TableCell>
                        {truncateText(ability.description, 40)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            ability.type === "melee" ? "default" : "secondary"
                          }
                        >
                          {ability.type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Badge variant="outline">
                            {abilityEffectCounts[ability.id] || 0} effect{(abilityEffectCounts[ability.id] || 0) !== 1 ? "s" : ""}
                          </Badge>
                          {abilityEffectCounts[ability.id] > 0 && abilityEffects[ability.id] && 
                            <div className="text-xs text-muted-foreground mt-1">
                              {abilityEffects[ability.id].map((effect) => 
                                <span key={effect.id} className="inline-block mr-1 px-1 bg-secondary/20 rounded">
                                  {effect.effectType} → {effect.target || 'Enemy'} ({effect.duration} round{effect.duration !== 1 ? 's' : ''})
                                </span>
                              )}
                            </div>
                          }
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {(ability.allowedClasses as string[]).map(
                            (className, index) => (
                              <Badge
                                key={index}
                                variant="outline"
                                className="text-xs"
                              >
                                {className}
                              </Badge>
                            )
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right actions-cell">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation(); // Prevent row click event
                              navigate(`/abilities/${ability.id}`);
                            }}
                          >
                            <Edit className="h-4 w-4" />
                            <span className="sr-only">Edit</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation(); // Prevent row click event
                              handleDeleteClick(ability);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                            <span className="sr-only">Delete</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}