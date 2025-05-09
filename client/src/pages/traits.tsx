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
import type { Trait } from "@shared/schema";

export default function TraitsPage() {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();

  // Query all traits
  const {
    data: traits = [],
    isLoading,
    isError,
    error,
  } = useQuery<Trait[]>({
    queryKey: ["/api/traits"],
    staleTime: 1000 * 60, // 1 minute
  });

  // Handle delete trait
  const handleDeleteClick = async (trait: Trait) => {
    if (!window.confirm(`Are you sure you want to delete ${trait.name}?`)) {
      return;
    }

    try {
      await apiRequest("DELETE", `/api/traits/${trait.id}`);

      // Invalidate query cache to refresh the list
      queryClient.invalidateQueries({ queryKey: ["/api/traits"] });

      toast({
        title: "Trait deleted",
        description: `${trait.name} has been removed.`,
      });
    } catch (error) {
      console.error("Failed to delete trait:", error);
      toast({
        title: "Error",
        description: "Failed to delete trait. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Filter traits based on search query
  const filteredTraits = traits.filter((trait) => {
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      trait.name.toLowerCase().includes(query) ||
      trait.description.toLowerCase().includes(query)
    );
  });

  if (isError) {
    return (
      <div className="text-center py-10">
        <h2 className="text-xl text-destructive">Error loading traits</h2>
        <p className="text-muted-foreground">{String(error)}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Traits</h1>
        <Button onClick={() => navigate("/traits/new")}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Create Trait
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Manage Traits</CardTitle>
          <div className="flex items-center gap-2">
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
            <div className="text-center py-10">
              <p className="text-muted-foreground">Loading traits...</p>
            </div>
          ) : traits.length === 0 ? (
            <div className="text-center py-10">
              <h3 className="text-lg font-medium">No traits found</h3>
              <p className="text-muted-foreground mt-2">
                Create your first trait to get started.
              </p>
              <Button
                onClick={() => navigate("/traits/new")}
                className="mt-4"
              >
                <PlusCircle className="mr-2 h-4 w-4" />
                Create Trait
              </Button>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Rules (Game)</TableHead>
                    <TableHead>Rules (Interact)</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTraits.map((trait) => (
                    <TableRow key={trait.id}>
                      <TableCell className="font-medium">
                        {trait.name}
                      </TableCell>
                      <TableCell>
                        {truncateText(trait.description, 40)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">Coming Soon</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">Coming Soon</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              navigate(`/traits/${trait.id}`)
                            }
                          >
                            <Edit className="h-4 w-4" />
                            <span className="sr-only">Edit</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteClick(trait)}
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