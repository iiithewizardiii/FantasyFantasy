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
import { PlusCircle, Search, Trash2, Edit, ArrowDown, ArrowUp, Image as ImageIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { truncateText } from "@/lib/utils";
import type { Faction } from "@shared/schema";

// Extended Faction type to include thumbnail data
interface FactionWithThumbnail extends Faction {
  thumbnailData?: string | null;
}

// Define sort directions
type SortDirection = "asc" | "desc";
type SortField = "name" | "description";

export default function FactionsPage() {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();
  
  // Sorting state
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  // Query all factions
  const {
    data: factions = [],
    isLoading,
    isError,
    error,
  } = useQuery<FactionWithThumbnail[]>({
    queryKey: ["/api/factions"],
    staleTime: 1000 * 60, // 1 minute
  });

  // Handle column header click for sorting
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

  // Handle delete faction
  const handleDeleteClick = async (faction: Faction) => {
    if (!window.confirm(`Are you sure you want to delete ${faction.name}?`)) {
      return;
    }

    try {
      await apiRequest("DELETE", `/api/factions/${faction.id}`);

      // Invalidate query cache to refresh the list
      queryClient.invalidateQueries({ queryKey: ["/api/factions"] });

      toast({
        title: "Faction deleted",
        description: `${faction.name} has been removed.`,
      });
    } catch (error) {
      console.error("Failed to delete faction:", error);
      toast({
        title: "Error",
        description: "Failed to delete faction. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Filter factions based on search query
  const filteredFactions = factions.filter((faction) => {
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      faction.name.toLowerCase().includes(query) ||
      faction.description.toLowerCase().includes(query)
    );
  });
  
  // Sort filtered factions
  const sortedFactions = [...filteredFactions].sort((a, b) => {
    const fieldA = a[sortField].toLowerCase();
    const fieldB = b[sortField].toLowerCase();
    
    if (sortDirection === "asc") {
      return fieldA.localeCompare(fieldB);
    } else {
      return fieldB.localeCompare(fieldA);
    }
  });

  if (isError) {
    return (
      <div className="text-center py-10">
        <h2 className="text-xl text-destructive">Error loading factions</h2>
        <p className="text-muted-foreground">{String(error)}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Factions</h1>
        <Button onClick={() => navigate("/factions/new")} data-testid="button-create-faction">
          <PlusCircle className="mr-2 h-4 w-4" />
          Create Faction
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Manage Factions</CardTitle>
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search factions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="max-w-sm"
              data-testid="input-search-factions"
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground">Loading factions...</p>
            </div>
          ) : factions.length === 0 ? (
            <div className="text-center py-10">
              <h3 className="text-lg font-medium">No factions found</h3>
              <p className="text-muted-foreground mt-2">
                Create your first faction to get started.
              </p>
              <Button
                onClick={() => navigate("/factions/new")}
                className="mt-4"
                data-testid="button-create-first-faction"
              >
                <PlusCircle className="mr-2 h-4 w-4" />
                Create Faction
              </Button>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20">Thumbnail</TableHead>
                    <TableHead 
                      className="cursor-pointer select-none"
                      onClick={() => handleSortClick("name")}
                    >
                      <div className="flex items-center space-x-1">
                        <span>Name</span>
                        {sortField === "name" && (
                          sortDirection === "asc" ? 
                            <ArrowUp className="h-4 w-4" /> : 
                            <ArrowDown className="h-4 w-4" />
                        )}
                      </div>
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer select-none"
                      onClick={() => handleSortClick("description")}
                    >
                      <div className="flex items-center space-x-1">
                        <span>Description</span>
                        {sortField === "description" && (
                          sortDirection === "asc" ? 
                            <ArrowUp className="h-4 w-4" /> : 
                            <ArrowDown className="h-4 w-4" />
                        )}
                      </div>
                    </TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedFactions.map((faction) => (
                    <TableRow key={faction.id} data-testid={`row-faction-${faction.id}`}>
                      <TableCell>
                        {faction.thumbnailData ? (
                          <img
                            src={faction.thumbnailData}
                            alt={`${faction.name} thumbnail`}
                            className="w-12 h-12 object-cover rounded border"
                            data-testid={`img-faction-thumbnail-${faction.id}`}
                          />
                        ) : (
                          <div 
                            className="w-12 h-12 bg-muted rounded border flex items-center justify-center"
                            data-testid={`div-no-thumbnail-${faction.id}`}
                          >
                            <ImageIcon className="h-6 w-6 text-muted-foreground" />
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">
                        <Link href={`/factions/${faction.id}`}>
                          <span className="hover:underline cursor-pointer" data-testid={`text-faction-name-${faction.id}`}>
                            {faction.name}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell>
                        <span className="text-muted-foreground" data-testid={`text-faction-description-${faction.id}`}>
                          {truncateText(faction.description, 60)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/factions/${faction.id}`)}
                            data-testid={`button-edit-faction-${faction.id}`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteClick(faction)}
                            data-testid={`button-delete-faction-${faction.id}`}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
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
