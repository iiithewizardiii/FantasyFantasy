import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, Plus, Trash2, Package, Coins, Beaker, Trophy, AlertTriangle, Edit, Check, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  lootTableSchema, 
  type LootTableFormValues, 
  type LootTable, 
  type Reward,
  type LootTableReward,
  rewardSchema,
  type RewardFormValues
} from "@shared/schema";

interface LootTableWithRewards {
  lootTable: LootTable;
  rewards: (LootTableReward & { reward: Reward })[];
}

export default function LootTableEditor() {
  const [, setLocation] = useLocation();
  const [isAddRewardOpen, setIsAddRewardOpen] = useState(false);
  const [selectedRewardId, setSelectedRewardId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [dropChance, setDropChance] = useState(10);
  const [editingRewardId, setEditingRewardId] = useState<number | null>(null);
  const [editingQuantity, setEditingQuantity] = useState<number>(1);
  const [editingDropChance, setEditingDropChance] = useState<number>(10);
  const [inlineEditDropChanceId, setInlineEditDropChanceId] = useState<number | null>(null);
  const [inlineDropChanceValue, setInlineDropChanceValue] = useState<number>(0);
  const [isInlineSaving, setIsInlineSaving] = useState(false);
  const [isEditRewardOpen, setIsEditRewardOpen] = useState(false);
  const [currentReward, setCurrentReward] = useState<Reward | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get loot table ID from URL if editing
  const currentPath = window.location.pathname;
  const lootTableId = currentPath.includes('/loot-table-editor/') 
    ? parseInt(currentPath.split('/loot-table-editor/')[1]) 
    : null;

  // Fetch existing loot table if editing
  const [refetchTimestamp, setRefetchTimestamp] = useState(Date.now());
  const { data: lootTableData, isLoading: isLoadingLootTable, refetch } = useQuery<LootTableWithRewards>({
    queryKey: ["/api/loot-tables", lootTableId, refetchTimestamp],
    queryFn: async () => {
      if (!lootTableId) return null;
      const response = await fetch(`/api/loot-tables/${lootTableId}`, {
        credentials: "include",
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache'
        }
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    },
    enabled: !!lootTableId,
    staleTime: 0, // Always fetch fresh data
    gcTime: 0, // Don't cache this query
  });

  // Fetch all rewards for adding to table
  const { data: allRewards = [] } = useQuery<Reward[]>({
    queryKey: ["/api/rewards"],
  });

  // Form setup
  const form = useForm<LootTableFormValues>({
    resolver: zodResolver(lootTableSchema),
    defaultValues: {
      name: "",
      description: "",
      isActive: true,
    },
  });

  // Reward editing form
  const rewardForm = useForm<RewardFormValues>({
    resolver: zodResolver(rewardSchema),
    defaultValues: {
      name: "",
      description: "",
      type: "item",
      thumbnail: "",
    },
  });

  // Update form when existing loot table loads
  React.useEffect(() => {
    if (lootTableData?.lootTable) {
      form.reset({
        name: lootTableData.lootTable.name,
        description: lootTableData.lootTable.description || "",
        isActive: lootTableData.lootTable.isActive,
      });
    }
  }, [lootTableData, form]);

  // Create loot table mutation
  const createLootTableMutation = useMutation({
    mutationFn: (data: LootTableFormValues) =>
      apiRequest("POST", "/api/loot-tables", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/loot-tables"] });
      toast({
        title: "Loot table created",
        description: "The loot table has been successfully created.",
      });
      setLocation("/admin/loot-tables");
    },
    onError: () => {
      toast({
        title: "Creation failed",
        description: "Failed to create the loot table. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update loot table mutation
  const updateLootTableMutation = useMutation({
    mutationFn: (data: LootTableFormValues) =>
      apiRequest("PATCH", `/api/loot-tables/${lootTableId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/loot-tables"] });
      queryClient.invalidateQueries({ queryKey: ["/api/loot-tables", lootTableId] });
      toast({
        title: "Loot table updated",
        description: "The loot table has been successfully updated.",
      });
    },
    onError: () => {
      toast({
        title: "Update failed",
        description: "Failed to update the loot table. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Add reward to loot table mutation
  const addRewardMutation = useMutation({
    mutationFn: (data: { rewardId: number; quantity: number; dropChance: number }) =>
      apiRequest("POST", "/api/loot-table-rewards", {
        lootTableId,
        rewardId: data.rewardId,
        quantity: data.quantity,
        dropChance: data.dropChance.toString(),
      }),
    onSuccess: async () => {
      // Force cache bust and refetch by updating timestamp
      setRefetchTimestamp(Date.now());
      
      setIsAddRewardOpen(false);
      setSelectedRewardId(null);
      setQuantity(1);
      setDropChance(10);
      toast({
        title: "Reward added",
        description: "The reward has been added to the loot table.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to add reward",
        description: "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Remove reward from loot table mutation
  const removeRewardMutation = useMutation({
    mutationFn: (rewardEntryId: number) =>
      apiRequest("DELETE", `/api/loot-table-rewards/${rewardEntryId}`),
    onSuccess: async () => {
      // Force cache bust and refetch by updating timestamp
      setRefetchTimestamp(Date.now());
      
      toast({
        title: "Reward removed",
        description: "The reward has been removed from the loot table.",
      });
    },
    onError: () => {
      toast({
        title: "Failed to remove reward",
        description: "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update reward entry mutation
  const updateRewardMutation = useMutation({
    mutationFn: ({ rewardEntryId, quantity, dropChance }: { rewardEntryId: number; quantity: number; dropChance: number }) =>
      apiRequest("PATCH", `/api/loot-table-rewards/${rewardEntryId}`, {
        quantity,
        dropChance: dropChance.toString()
      }),
    onSuccess: async () => {
      // Force cache bust and refetch by updating timestamp
      setRefetchTimestamp(Date.now());
      setEditingRewardId(null);
      
      toast({
        title: "Reward updated",
        description: "The reward has been successfully updated.",
      });
    },
    onError: () => {
      toast({
        title: "Update failed",
        description: "Failed to update the reward. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update actual reward (name, description, type, etc.) mutation
  const updateRewardDataMutation = useMutation({
    mutationFn: ({ rewardId, data }: { rewardId: number; data: RewardFormValues }) =>
      apiRequest("PATCH", `/api/rewards/${rewardId}`, data),
    onSuccess: async () => {
      // Invalidate both rewards and loot table data
      queryClient.invalidateQueries({ queryKey: ["/api/rewards"] });
      setRefetchTimestamp(Date.now());
      setIsEditRewardOpen(false);
      setCurrentReward(null);
      
      toast({
        title: "Reward updated",
        description: "The reward has been successfully updated.",
      });
    },
    onError: () => {
      toast({
        title: "Update failed",
        description: "Failed to update the reward. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: LootTableFormValues) => {
    if (lootTableId) {
      updateLootTableMutation.mutate(data);
    } else {
      createLootTableMutation.mutate(data);
    }
  };

  const handleAddReward = () => {
    if (!selectedRewardId || !lootTableId) return;
    
    addRewardMutation.mutate({
      rewardId: selectedRewardId,
      quantity,
      dropChance,
    });
  };

  const handleRemoveReward = (rewardEntryId: number) => {
    if (window.confirm("Are you sure you want to remove this reward from the loot table?")) {
      removeRewardMutation.mutate(rewardEntryId);
    }
  };

  const handleEditReward = (rewardEntry: any) => {
    setEditingRewardId(rewardEntry.id);
    setEditingQuantity(rewardEntry.quantity);
    setEditingDropChance(parseFloat(rewardEntry.dropChance.toString()));
  };

  const handleCancelEdit = () => {
    setEditingRewardId(null);
    setEditingQuantity(1);
    setEditingDropChance(10);
  };

  const handleSaveEdit = () => {
    if (!editingRewardId) return;
    
    updateRewardMutation.mutate({
      rewardEntryId: editingRewardId,
      quantity: editingQuantity,
      dropChance: editingDropChance
    });
  };

  const handleInlineDropChanceClick = (rewardEntry: any) => {
    if (editingRewardId !== null) return; // Don't allow if already in full edit mode
    setInlineEditDropChanceId(rewardEntry.id);
    setInlineDropChanceValue(parseFloat(rewardEntry.dropChance.toString()));
  };

  const handleInlineDropChanceSave = (rewardEntryId: number, currentQuantity: number) => {
    if (isInlineSaving) return; // Prevent double-submit
    setIsInlineSaving(true);
    
    updateRewardMutation.mutate({
      rewardEntryId,
      quantity: currentQuantity,
      dropChance: inlineDropChanceValue
    }, {
      onSuccess: () => {
        setInlineEditDropChanceId(null);
        setIsInlineSaving(false);
      },
      onError: () => {
        setIsInlineSaving(false);
      }
    });
  };

  const handleInlineDropChanceCancel = () => {
    setInlineEditDropChanceId(null);
    setInlineDropChanceValue(0);
    setIsInlineSaving(false);
  };

  const handleInlineDropChanceKeyDown = (e: React.KeyboardEvent, rewardEntryId: number, currentQuantity: number) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleInlineDropChanceSave(rewardEntryId, currentQuantity);
    } else if (e.key === 'Escape') {
      handleInlineDropChanceCancel();
    }
  };

  const handleOpenRewardEditor = (reward: Reward) => {
    setCurrentReward(reward);
    rewardForm.reset({
      name: reward.name,
      description: reward.description || "",
      type: reward.type as "item" | "currency" | "consumable" | "xp",
      thumbnail: reward.thumbnail || "",
    });
    setIsEditRewardOpen(true);
  };

  const handleRewardFormSubmit = (data: RewardFormValues) => {
    if (!currentReward) return;
    
    updateRewardDataMutation.mutate({
      rewardId: currentReward.id,
      data
    });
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

  // Calculate total drop chance
  const totalDropChance = lootTableData?.rewards?.reduce((sum, reward) => 
    sum + parseFloat(reward.dropChance.toString()), 0
  ) || 0;

  const isOverMaxChance = totalDropChance > 100;

  if (isLoadingLootTable && lootTableId) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded w-64 mb-6"></div>
          <div className="space-y-4">
            <div className="h-32 bg-muted rounded"></div>
            <div className="h-20 bg-muted rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={() => setLocation("/admin/loot-tables")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-3xl font-medieval text-secondary">
          {lootTableId ? "Edit Loot Table" : "Create New Loot Table"}
        </h1>
      </div>

      {/* Basic Info Form */}
      <Card className="fantasy-border p-[2px]">
        <div className="bg-background rounded-lg">
          <CardHeader>
            <CardTitle className="font-medieval">
              {lootTableId ? "Update Loot Table Details" : "Loot Table Details"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name *</FormLabel>
                        <FormControl>
                          <Input placeholder="Loot table name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="isActive"
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-between">
                        <FormLabel>Active Status</FormLabel>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Describe this loot table..."
                          className="min-h-[100px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end gap-4">
                  <Button 
                    type="button" 
                    variant="outline"
                    onClick={() => setLocation("/admin/loot-tables")}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit"
                    disabled={createLootTableMutation.isPending || updateLootTableMutation.isPending}
                    className="bg-primary text-primary-foreground hover:bg-primary/80"
                  >
                    {lootTableId ? "Update Details" : "Create Loot Table"}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </div>
      </Card>

      {/* Rewards Management (only show when editing existing table) */}
      {lootTableId && lootTableData && (
        <Card className="fantasy-border p-[2px]">
          <div className="bg-background rounded-lg">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="font-medieval">Rewards & Drop Chances</CardTitle>
                <Dialog open={isAddRewardOpen} onOpenChange={setIsAddRewardOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Reward
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Reward to Loot Table</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium mb-2 block">Select Reward</label>
                        <Select value={selectedRewardId?.toString() || ""} onValueChange={(value) => setSelectedRewardId(parseInt(value))}>
                          <SelectTrigger>
                            <SelectValue placeholder="Choose a reward" />
                          </SelectTrigger>
                          <SelectContent>
                            {allRewards.map((reward) => (
                              <SelectItem key={reward.id} value={reward.id.toString()}>
                                <div className="flex items-center gap-2">
                                  {getRewardTypeIcon(reward.type)}
                                  {reward.name}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium mb-2 block">Quantity</label>
                          <Input
                            type="number"
                            min="1"
                            value={quantity}
                            onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-2 block">Drop Chance (%)</label>
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            step="0.1"
                            value={dropChance}
                            onChange={(e) => setDropChance(parseFloat(e.target.value) || 0)}
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-4">
                        <Button variant="outline" onClick={() => setIsAddRewardOpen(false)}>
                          Cancel
                        </Button>
                        <Button 
                          onClick={handleAddReward}
                          disabled={!selectedRewardId || addRewardMutation.isPending}
                        >
                          Add Reward
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
              
              {/* Drop Chance Summary */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Total Drop Chance:</span>
                  <span className={`font-medium ${isOverMaxChance ? 'text-red-600' : 'text-green-600'}`}>
                    {totalDropChance.toFixed(1)}%
                  </span>
                </div>
                <Progress value={Math.min(totalDropChance, 100)} className="h-2" />
                {isOverMaxChance && (
                  <div className="flex items-center gap-2 text-sm text-red-600">
                    <AlertTriangle className="h-4 w-4" />
                    <span>Warning: Total drop chance exceeds 100%</span>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {!lootTableData?.rewards || lootTableData.rewards.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Package className="mx-auto h-12 w-12 mb-3 opacity-50" />
                  <p>No rewards added to this loot table yet.</p>
                  <p className="text-sm">Click "Add Reward" to start building your loot table.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Reward</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Drop Chance</TableHead>
                      <TableHead>Visual</TableHead>
                      <TableHead className="w-[100px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lootTableData?.rewards?.map((rewardEntry) => (
                      <TableRow key={rewardEntry.id}>
                        <TableCell>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              {rewardEntry.reward.thumbnail ? (
                                <img 
                                  src={rewardEntry.reward.thumbnail}
                                  alt={rewardEntry.reward.name}
                                  className="w-8 h-8 rounded object-cover"
                                />
                              ) : (
                                <div className="w-8 h-8 rounded bg-primary/20 flex items-center justify-center">
                                  {getRewardTypeIcon(rewardEntry.reward.type)}
                                </div>
                              )}
                              <span className="font-medium">{rewardEntry.reward.name}</span>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleOpenRewardEditor(rewardEntry.reward)}
                              className="text-xs text-muted-foreground hover:text-foreground"
                            >
                              Edit Reward
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={`${getRewardTypeColor(rewardEntry.reward.type)} text-xs`}>
                            {rewardEntry.reward.type.charAt(0).toUpperCase() + rewardEntry.reward.type.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {editingRewardId === rewardEntry.id ? (
                            <Input
                              type="number"
                              value={editingQuantity}
                              onChange={(e) => setEditingQuantity(parseInt(e.target.value) || 1)}
                              min="1"
                              className="w-20"
                            />
                          ) : (
                            <span>{rewardEntry.quantity}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {editingRewardId === rewardEntry.id ? (
                            <div className="flex items-center gap-1">
                              <Input
                                type="number"
                                value={editingDropChance}
                                onChange={(e) => setEditingDropChance(parseFloat(e.target.value) || 0)}
                                min="0"
                                max="100"
                                step="0.1"
                                className="w-20"
                              />
                              <span className="text-sm">%</span>
                            </div>
                          ) : inlineEditDropChanceId === rewardEntry.id ? (
                            <div className="flex items-center gap-1">
                              <Input
                                type="number"
                                value={inlineDropChanceValue}
                                onChange={(e) => setInlineDropChanceValue(parseFloat(e.target.value) || 0)}
                                onKeyDown={(e) => handleInlineDropChanceKeyDown(e, rewardEntry.id, rewardEntry.quantity)}
                                onBlur={() => handleInlineDropChanceSave(rewardEntry.id, rewardEntry.quantity)}
                                autoFocus
                                min="0"
                                max="100"
                                step="0.1"
                                className="w-20"
                                data-testid={`input-drop-chance-${rewardEntry.id}`}
                              />
                              <span className="text-sm">%</span>
                            </div>
                          ) : (
                            <span 
                              onClick={() => handleInlineDropChanceClick(rewardEntry)}
                              className="cursor-pointer hover:bg-muted px-2 py-1 rounded transition-colors"
                              title="Click to edit drop chance"
                              data-testid={`text-drop-chance-${rewardEntry.id}`}
                            >
                              {parseFloat(rewardEntry.dropChance.toString()).toFixed(1)}%
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="w-16">
                            <Progress value={parseFloat(rewardEntry.dropChance.toString())} className="h-2" />
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {editingRewardId === rewardEntry.id ? (
                              <>
                                <Button 
                                  variant="ghost" 
                                  size="icon"
                                  onClick={handleSaveEdit}
                                  disabled={updateRewardMutation.isPending}
                                  className="text-green-600 hover:text-green-700"
                                >
                                  <Check className="h-4 w-4" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="icon"
                                  onClick={handleCancelEdit}
                                  disabled={updateRewardMutation.isPending}
                                  className="text-gray-600 hover:text-gray-700"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button 
                                  variant="ghost" 
                                  size="icon"
                                  onClick={() => handleEditReward(rewardEntry)}
                                  disabled={editingRewardId !== null}
                                  className="text-blue-600 hover:text-blue-700"
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="icon"
                                  onClick={() => handleRemoveReward(rewardEntry.id)}
                                  disabled={removeRewardMutation.isPending || editingRewardId !== null}
                                  className="text-red-600 hover:text-red-700"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </div>
        </Card>
      )}
      
      {/* Reward Editing Dialog */}
      <Dialog open={isEditRewardOpen} onOpenChange={setIsEditRewardOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Reward</DialogTitle>
          </DialogHeader>
          <Form {...rewardForm}>
            <form onSubmit={rewardForm.handleSubmit(handleRewardFormSubmit)} className="space-y-4">
              <FormField
                control={rewardForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reward Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter reward name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={rewardForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea 
                        {...field} 
                        placeholder="Enter reward description" 
                        rows={3}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={rewardForm.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select reward type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="item">Item</SelectItem>
                        <SelectItem value="currency">Currency</SelectItem>
                        <SelectItem value="consumable">Consumable</SelectItem>
                        <SelectItem value="xp">Experience Points</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={rewardForm.control}
                name="thumbnail"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Thumbnail URL (Optional)</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="https://example.com/image.png" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex justify-end gap-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsEditRewardOpen(false)}
                  disabled={updateRewardDataMutation.isPending}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={updateRewardDataMutation.isPending}
                >
                  {updateRewardDataMutation.isPending ? "Updating..." : "Update Reward"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}