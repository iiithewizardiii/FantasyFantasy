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
import { useState } from "react";
import { PlusCircle, Search, Trash2, Edit } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { truncateText } from "@/lib/utils";
import type { Ability } from "@shared/schema";

export default function AbilitiesPage() {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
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

  // Handle delete ability
  const handleDeleteClick = async (ability: Ability) => {
    if (!window.confirm(`Are you sure you want to delete ${ability.name}?`)) {
      return;
    }

    try {
      await apiRequest(`/api/abilities/${ability.id}`, 
        "DELETE"
      );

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

  // Filter abilities based on search query
  const filteredAbilities = abilities.filter((ability) => {
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      ability.name.toLowerCase().includes(query) ||
      ability.description.toLowerCase().includes(query) ||
      ability.type.toLowerCase().includes(query) ||
      String(ability.duration).includes(query)
    );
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
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Classes</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAbilities.map((ability) => (
                    <TableRow key={ability.id}>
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
                        <Badge variant="outline">
                          {ability.duration || 1} {ability.duration === 1 ? "round" : "rounds"}
                        </Badge>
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
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              navigate(`/abilities/${ability.id}`)
                            }
                          >
                            <Edit className="h-4 w-4" />
                            <span className="sr-only">Edit</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteClick(ability)}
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