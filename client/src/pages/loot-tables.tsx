import React, { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Plus, Edit, Trash2, Copy, Package, Eye } from "lucide-react";
import { LootTable } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function LootTablesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch loot tables
  const { data: lootTables = [], isLoading } = useQuery<LootTable[]>({
    queryKey: ["/api/loot-tables"],
  });

  // Delete loot table mutation
  const deleteLootTableMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/loot-tables/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/loot-tables"] });
      toast({
        title: "Loot table deleted",
        description: "The loot table has been successfully deleted.",
      });
    },
    onError: () => {
      toast({
        title: "Delete failed",
        description: "Failed to delete the loot table. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Duplicate loot table mutation
  const duplicateLootTableMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/loot-tables/${id}/duplicate`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/loot-tables"] });
      toast({
        title: "Loot table duplicated",
        description: "The loot table has been successfully duplicated.",
      });
    },
    onError: () => {
      toast({
        title: "Duplicate failed",
        description: "Failed to duplicate the loot table. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Toggle active status mutation
  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      apiRequest(`/api/loot-tables/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/loot-tables"] });
    },
    onError: () => {
      toast({
        title: "Update failed",
        description: "Failed to update the loot table status.",
        variant: "destructive",
      });
    },
  });

  // Filter loot tables based on search
  const filteredLootTables = lootTables.filter(table => 
    table.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (table.description && table.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleDeleteLootTable = (table: LootTable) => {
    if (window.confirm(`Are you sure you want to delete "${table.name}"? This will also delete all associated rewards.`)) {
      deleteLootTableMutation.mutate(table.id);
    }
  };

  const handleDuplicateLootTable = (table: LootTable) => {
    duplicateLootTableMutation.mutate(table.id);
  };

  const handleToggleActive = (table: LootTable) => {
    toggleActiveMutation.mutate({ id: table.id, isActive: !table.isActive });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-medieval text-secondary">Loot Tables Management</h1>
        <Link href="/loot-table-editor">
          <Button className="bg-primary text-primary-foreground hover:bg-primary/80">
            <Plus className="h-4 w-4 mr-2" />
            Create Loot Table
          </Button>
        </Link>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search loot tables..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {isLoading ? "Loading..." : `${filteredLootTables.length} loot table${filteredLootTables.length !== 1 ? 's' : ''} found`}
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="space-y-3">
                    <div className="h-4 bg-muted rounded w-3/4"></div>
                    <div className="h-3 bg-muted rounded w-1/2"></div>
                    <div className="h-8 bg-muted rounded w-16"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredLootTables.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Package className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No loot tables found</h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery 
                  ? "Try adjusting your search query" 
                  : "Get started by creating your first loot table"}
              </p>
              <Link href="/loot-table-editor">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create First Loot Table
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLootTables.map((table) => (
              <Card key={table.id} className="fantasy-border p-[2px] hover:scale-[1.02] transition-transform">
                <div className="bg-background rounded-lg">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="font-medieval text-lg truncate">{table.name}</CardTitle>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant={table.isActive ? "default" : "secondary"}>
                            {table.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex gap-1 ml-2">
                        <Link href={`/loot-table-editor/${table.id}`}>
                          <Button variant="ghost" size="icon">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </Link>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => handleDuplicateLootTable(table)}
                          disabled={duplicateLootTableMutation.isPending}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => handleDeleteLootTable(table)}
                          disabled={deleteLootTableMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    {table.description && (
                      <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                        {table.description}
                      </p>
                    )}
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={table.isActive}
                          onCheckedChange={() => handleToggleActive(table)}
                          disabled={toggleActiveMutation.isPending}
                        />
                        <span className="text-sm text-muted-foreground">
                          {table.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                      
                      <Link href={`/loot-table-editor/${table.id}`}>
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}