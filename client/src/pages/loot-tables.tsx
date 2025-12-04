import React, { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, Plus, Edit, Trash2, Copy, Package, Eye, Dice6, Trophy, Coins, Beaker } from "lucide-react";
import { LootTable } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function LootTablesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isRollDialogOpen, setIsRollDialogOpen] = useState(false);
  const [selectedLootTableId, setSelectedLootTableId] = useState<number | null>(null);
  const [rollResult, setRollResult] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch loot tables
  const { data: lootTables = [], isLoading } = useQuery<LootTable[]>({
    queryKey: ["/api/loot-tables"],
  });

  // Delete loot table mutation
  const deleteLootTableMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/loot-tables/${id}`),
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
    mutationFn: (id: number) => apiRequest("POST", `/api/loot-tables/${id}/duplicate`),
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

  // Roll loot table mutation
  const rollLootTableMutation = useMutation({
    mutationFn: (id: number) => apiRequest("POST", `/api/loot-tables/${id}/roll`),
    onSuccess: (response) => {
      response.json().then((data) => {
        setRollResult(data);
        toast({
          title: "Loot table rolled!",
          description: data.result 
            ? `You won: ${data.result.quantity}x ${data.result.reward.name}` 
            : "No reward won this time.",
        });
      });
    },
    onError: () => {
      toast({
        title: "Roll failed",
        description: "Failed to roll on the loot table. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Toggle active status mutation
  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      apiRequest("PATCH", `/api/loot-tables/${id}`, { isActive }),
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

  const handleRoll = () => {
    if (!selectedLootTableId) {
      toast({
        title: "No loot table selected",
        description: "Please select a loot table to roll on.",
        variant: "destructive",
      });
      return;
    }
    rollLootTableMutation.mutate(selectedLootTableId);
  };

  const getRewardTypeIcon = (type: string) => {
    switch (type) {
      case 'currency': return <Coins className="h-4 w-4" />;
      case 'consumable': return <Beaker className="h-4 w-4" />;
      case 'xp': return <Trophy className="h-4 w-4" />;
      default: return <Package className="h-4 w-4" />;
    }
  };

  const getRewardTypeColor = (type: string) => {
    switch (type) {
      case 'currency': return 'bg-yellow-100 text-yellow-800';
      case 'consumable': return 'bg-green-100 text-green-800';
      case 'item': return 'bg-blue-100 text-blue-800';
      case 'xp': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-medieval text-secondary">Loot Tables Management</h1>
        <div className="flex gap-2">
          <Dialog open={isRollDialogOpen} onOpenChange={setIsRollDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="border-orange-500 text-orange-600 hover:bg-orange-50">
                <Dice6 className="h-4 w-4 mr-2" />
                Roll Loot Table
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle className="font-medieval">Roll on Loot Table</DialogTitle>
              </DialogHeader>
              
              <div className="space-y-6">
                {/* Loot Table Selection */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Select Loot Table</label>
                  <Select value={selectedLootTableId?.toString() || ""} onValueChange={(value) => setSelectedLootTableId(parseInt(value))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a loot table to roll on..." />
                    </SelectTrigger>
                    <SelectContent>
                      {lootTables.filter(table => table.isActive).map((table) => (
                        <SelectItem key={table.id} value={table.id.toString()}>
                          {table.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Roll Results */}
                {rollResult && (
                  <div className="space-y-4 p-4 bg-muted rounded-lg">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold">Roll Results</h3>
                      <Badge variant="outline">
                        Rolled: {rollResult.roll} / {rollResult.maxRoll}
                      </Badge>
                    </div>

                    {/* Winning Result */}
                    {rollResult.result ? (
                      <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                        <div className="flex items-center gap-3">
                          {rollResult.result.reward.thumbnail ? (
                            <img 
                              src={rollResult.result.reward.thumbnail}
                              alt={rollResult.result.reward.name}
                              className="w-12 h-12 rounded object-cover"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded bg-green-200 flex items-center justify-center">
                              {getRewardTypeIcon(rollResult.result.reward.type)}
                            </div>
                          )}
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold text-green-800">🎉 You Won!</h4>
                              <Badge className={getRewardTypeColor(rollResult.result.reward.type)}>
                                {rollResult.result.reward.type}
                              </Badge>
                            </div>
                            <p className="text-green-700">
                              {rollResult.result.quantity}x {rollResult.result.reward.name}
                            </p>
                            {/* Display actual items received from distribution */}
                            {rollResult.result.distribution?.itemsGranted && rollResult.result.distribution.itemsGranted.length > 0 && (
                              <div className="mt-2 p-2 bg-green-100 rounded border border-green-300">
                                <p className="text-sm font-medium text-green-800">Received:</p>
                                <ul className="text-sm text-green-700">
                                  {rollResult.result.distribution.itemsGranted.map((item: any, idx: number) => (
                                    <li key={idx} className="flex items-center gap-1">
                                      <span>•</span>
                                      {item.type === 'fishing' && item.details?.name && (
                                        <span>{item.details.name} ({item.details.section})</span>
                                      )}
                                      {item.type === 'gear' && item.details?.name && (
                                        <span>{item.details.name}</span>
                                      )}
                                      {item.type === 'treasure' && item.details?.name && (
                                        <span>{item.details.name}</span>
                                      )}
                                      {item.type === 'crafting_material' && item.details?.name && (
                                        <span>{item.details.name}</span>
                                      )}
                                      {item.type === 'currency' && (
                                        <span>
                                          {item.details.currencyType === 'gold' && `${item.details.amount} Gold`}
                                          {item.details.currencyType === 'element' && `${item.details.amount} Element`}
                                        </span>
                                      )}
                                      {item.type === 'xp' && (
                                        <span>{item.details.amount} XP</span>
                                      )}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            <p className="text-sm text-green-600 mt-1">
                              Range: {rollResult.result.range.start} - {rollResult.result.range.end}
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                        <p className="text-gray-600">No reward won this time. Better luck next roll!</p>
                      </div>
                    )}

                    {/* Probability Breakdown */}
                    <div className="space-y-2">
                      <h4 className="font-medium text-sm">Probability Breakdown</h4>
                      <div className="space-y-1">
                        {rollResult.ranges.map((range: any, index: number) => (
                          <div key={index} className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 rounded bg-gray-200 flex items-center justify-center">
                                {getRewardTypeIcon(range.reward.type)}
                              </div>
                              <span>{range.quantity}x {range.reward.name}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-muted-foreground">
                                {range.start} - {range.end}
                              </span>
                              <Badge variant="outline" className="text-xs">
                                {range.dropChance}%
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setRollResult(null);
                      setSelectedLootTableId(null);
                      setIsRollDialogOpen(false);
                    }}
                  >
                    Close
                  </Button>
                  <Button
                    onClick={handleRoll}
                    disabled={!selectedLootTableId || rollLootTableMutation.isPending}
                    className="bg-orange-500 hover:bg-orange-600"
                  >
                    <Dice6 className="h-4 w-4 mr-2" />
                    {rollLootTableMutation.isPending ? "Rolling..." : "Roll!"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          
          <Link href="/loot-table-editor">
            <Button className="bg-primary text-primary-foreground hover:bg-primary/80">
              <Plus className="h-4 w-4 mr-2" />
              Create Loot Table
            </Button>
          </Link>
        </div>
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