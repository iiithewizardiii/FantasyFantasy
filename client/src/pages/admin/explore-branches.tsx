import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ExploreBranch, ExploreOption, ExploreSubOption, Image, Npc } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, Edit2, Trash2, GitBranch, Map, Sparkles } from "lucide-react";

export function AdminExploreBranches() {
  const { toast } = useToast();
  const [selectedBranch, setSelectedBranch] = useState<ExploreBranch | null>(null);
  const [selectedOption, setSelectedOption] = useState<ExploreOption | null>(null);
  const [isBranchDialogOpen, setIsBranchDialogOpen] = useState(false);
  const [isOptionDialogOpen, setIsOptionDialogOpen] = useState(false);
  const [isSubOptionDialogOpen, setIsSubOptionDialogOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<ExploreBranch | null>(null);
  const [editingOption, setEditingOption] = useState<ExploreOption | null>(null);
  const [editingSubOption, setEditingSubOption] = useState<ExploreSubOption | null>(null);

  // Branch form state
  const [branchName, setBranchName] = useState("");
  const [branchCategory, setBranchCategory] = useState<string>("city");
  const [branchIsActive, setBranchIsActive] = useState(true);

  // Option form state
  const [optionName, setOptionName] = useState("");
  const [optionOrder, setOptionOrder] = useState(0);

  // Sub-option form state
  const [subOptionName, setSubOptionName] = useState("");
  const [subOptionOrder, setSubOptionOrder] = useState(0);
  const [outcomeType, setOutcomeType] = useState<string>("encounter");
  const [encounterType, setEncounterType] = useState<string>("random");
  const [selectedNpcId, setSelectedNpcId] = useState<number | null>(null);
  const [discoveryType, setDiscoveryType] = useState<string>("item");
  const [discoveryDesc, setDiscoveryDesc] = useState("");
  const [eventType, setEventType] = useState<string>("natural");
  const [eventEffect, setEventEffect] = useState("");
  const [selectedImageId, setSelectedImageId] = useState<number | null>(null);
  const [actionText, setActionText] = useState("");
  
  // Item discovery state (when discoveryType is 'item')
  const [itemType, setItemType] = useState<string>("currency");
  const [currencyType, setCurrencyType] = useState<string>("gold");
  const [currencyAmount, setCurrencyAmount] = useState<number>(100);
  const [gearSource, setGearSource] = useState<string>("specific");
  const [specificGearId, setSpecificGearId] = useState<number | null>(null);
  const [gearDropId, setGearDropId] = useState<number | null>(null);

  const { data: branches = [], isLoading: branchesLoading } = useQuery<ExploreBranch[]>({
    queryKey: ['/api/explore-branches'],
  });

  const { data: options = [] } = useQuery<ExploreOption[]>({
    queryKey: ['/api/explore-branches', selectedBranch?.id, 'options'],
    queryFn: async () => {
      if (!selectedBranch) return [];
      const response = await fetch(`/api/explore-branches/${selectedBranch.id}/options`);
      if (!response.ok) throw new Error("Failed to fetch options");
      return response.json();
    },
    enabled: !!selectedBranch,
  });

  const { data: subOptions = [] } = useQuery<ExploreSubOption[]>({
    queryKey: ['/api/explore-options', selectedOption?.id, 'sub-options'],
    queryFn: async () => {
      if (!selectedOption) return [];
      const response = await fetch(`/api/explore-options/${selectedOption.id}/sub-options`);
      if (!response.ok) throw new Error("Failed to fetch sub-options");
      return response.json();
    },
    enabled: !!selectedOption,
  });

  const { data: images = [] } = useQuery<Image[]>({
    queryKey: ['/api/images'],
  });

  const { data: npcs = [] } = useQuery<Npc[]>({
    queryKey: ['/api/npcs'],
  });

  const { data: gearDrops = [] } = useQuery<any[]>({
    queryKey: ['/api/gear-drops'],
  });

  const { data: allGearInventory = [] } = useQuery<any[]>({
    queryKey: ['/api/inventory/all-gear'],
    queryFn: async () => {
      const response = await fetch('/api/inventory/all-gear');
      if (!response.ok) throw new Error('Failed to fetch gear inventory');
      return response.json();
    },
  });

  // Auto-populate image when specific NPC is selected
  useEffect(() => {
    if (outcomeType === "encounter" && encounterType === "specific" && selectedNpcId) {
      const selectedNpc = npcs.find(npc => npc.id === selectedNpcId);
      if (selectedNpc && selectedNpc.portrait) {
        // Find an image that matches the NPC's portrait
        const matchingImage = images.find(img => img.imageData === selectedNpc.portrait);
        if (matchingImage) {
          setSelectedImageId(matchingImage.id);
        }
      }
    }
  }, [selectedNpcId, npcs, images, outcomeType, encounterType]);

  const createBranchMutation = useMutation({
    mutationFn: async (data: { name: string; category: string; isActive: boolean }) => {
      return apiRequest("POST", "/api/explore-branches", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/explore-branches'] });
      toast({ title: "Success", description: "Branch created successfully" });
      setIsBranchDialogOpen(false);
      resetBranchForm();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create branch", variant: "destructive" });
    },
  });

  const updateBranchMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<ExploreBranch> }) => {
      return apiRequest("PATCH", `/api/explore-branches/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/explore-branches'] });
      toast({ title: "Success", description: "Branch updated successfully" });
      setIsBranchDialogOpen(false);
      resetBranchForm();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update branch", variant: "destructive" });
    },
  });

  const deleteBranchMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/explore-branches/${id}`, {});
    },
    onSuccess: (_data, deletedId) => {
      queryClient.invalidateQueries({ queryKey: ['/api/explore-branches'] });
      toast({ title: "Success", description: "Branch deleted successfully" });
      if (selectedBranch?.id === deletedId) {
        setSelectedBranch(null);
      }
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete branch", variant: "destructive" });
    },
  });

  const createOptionMutation = useMutation({
    mutationFn: async (data: { branchId: number; name: string; orderIndex: number }) => {
      return apiRequest("POST", "/api/explore-options", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/explore-branches', selectedBranch?.id, 'options'] });
      toast({ title: "Success", description: "Option created successfully" });
      setIsOptionDialogOpen(false);
      resetOptionForm();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create option", variant: "destructive" });
    },
  });

  const deleteOptionMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/explore-options/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/explore-branches', selectedBranch?.id, 'options'] });
      toast({ title: "Success", description: "Option deleted successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete option", variant: "destructive" });
    },
  });

  const createSubOptionMutation = useMutation({
    mutationFn: async (data: {
      optionId: number;
      name: string;
      outcomeType: string;
      outcomeData: any;
      imageId: number | null;
      actionText: string;
      orderIndex: number;
    }) => {
      return apiRequest("POST", "/api/explore-sub-options", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/explore-options', selectedOption?.id, 'sub-options'] });
      toast({ title: "Success", description: "Sub-option created successfully" });
      setIsSubOptionDialogOpen(false);
      resetSubOptionForm();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create sub-option", variant: "destructive" });
    },
  });

  const updateSubOptionMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      return apiRequest("PATCH", `/api/explore-sub-options/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/explore-options', selectedOption?.id, 'sub-options'] });
      toast({ title: "Success", description: "Sub-option updated successfully" });
      setIsSubOptionDialogOpen(false);
      resetSubOptionForm();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update sub-option", variant: "destructive" });
    },
  });

  const deleteSubOptionMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/explore-sub-options/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/explore-options', selectedOption?.id, 'sub-options'] });
      toast({ title: "Success", description: "Sub-option deleted successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete sub-option", variant: "destructive" });
    },
  });

  const resetBranchForm = () => {
    setBranchName("");
    setBranchCategory("city");
    setBranchIsActive(true);
    setEditingBranch(null);
  };

  const resetOptionForm = () => {
    setOptionName("");
    setOptionOrder(0);
    setEditingOption(null);
  };

  const resetSubOptionForm = () => {
    setSubOptionName("");
    setSubOptionOrder(0);
    setOutcomeType("encounter");
    setEncounterType("random");
    setSelectedNpcId(null);
    setDiscoveryType("item");
    setDiscoveryDesc("");
    setEventType("natural");
    setEventEffect("");
    setSelectedImageId(null);
    setActionText("");
    setEditingSubOption(null);
  };

  const handleBranchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingBranch) {
      updateBranchMutation.mutate({
        id: editingBranch.id,
        data: { name: branchName, category: branchCategory, isActive: branchIsActive },
      });
    } else {
      createBranchMutation.mutate({ name: branchName, category: branchCategory, isActive: branchIsActive });
    }
  };

  const handleOptionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBranch) return;
    createOptionMutation.mutate({
      branchId: selectedBranch.id,
      name: optionName,
      orderIndex: optionOrder,
    });
  };

  const handleSubOptionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOption) return;

    // Normalize gearSource from UI value to backend value
    const normalizedGearSource = gearSource === "gearDrop" ? "drop" : gearSource;

    let outcomeData: any = {};
    if (outcomeType === "encounter") {
      outcomeData = { battleType: encounterType, npcId: encounterType === "specific" ? selectedNpcId : null };
    } else if (outcomeType === "discovery") {
      outcomeData = { discoveryType, description: discoveryDesc };
      
      // Add item payload if discovery type is "item"
      if (discoveryType === "item") {
        if (itemType === "currency") {
          outcomeData.itemPayload = {
            itemType: "currency",
            currencyType,
            currencyAmount
          };
        } else if (itemType === "gear") {
          if (normalizedGearSource === "specific") {
            if (!specificGearId) {
              toast({ title: "Error", description: "Please select a specific gear item", variant: "destructive" });
              return;
            }
            outcomeData.itemPayload = {
              itemType: "gear",
              gearSource: "specific",
              specificGearId,
              gearDropId: null
            };
          } else if (normalizedGearSource === "drop") {
            if (!gearDropId) {
              toast({ title: "Error", description: "Please select a gear drop", variant: "destructive" });
              return;
            }
            outcomeData.itemPayload = {
              itemType: "gear",
              gearSource: "drop",
              specificGearId: null,
              gearDropId
            };
          }
        } else if (itemType === "treasure") {
          outcomeData.itemPayload = {
            itemType: "treasure",
            treasureId: null // Placeholder for future treasure implementation
          };
        }
      }
    } else if (outcomeType === "event") {
      outcomeData = { eventType, effect: eventEffect };
    }

    if (editingSubOption) {
      updateSubOptionMutation.mutate({
        id: editingSubOption.id,
        data: {
          name: subOptionName,
          outcomeType,
          outcomeData,
          imageId: selectedImageId,
          actionText,
          orderIndex: subOptionOrder,
        },
      });
    } else {
      createSubOptionMutation.mutate({
        optionId: selectedOption.id,
        name: subOptionName,
        outcomeType,
        outcomeData,
        imageId: selectedImageId,
        actionText,
        orderIndex: subOptionOrder,
      });
    }
  };

  const openEditBranchDialog = (branch: ExploreBranch) => {
    setEditingBranch(branch);
    setBranchName(branch.name);
    setBranchCategory(branch.category || "city");
    setBranchIsActive(branch.isActive);
    setIsBranchDialogOpen(true);
  };

  const openEditSubOptionDialog = (subOption: ExploreSubOption) => {
    setEditingSubOption(subOption);
    setSubOptionName(subOption.name);
    setSubOptionOrder(subOption.orderIndex);
    setOutcomeType(subOption.outcomeType);
    setSelectedImageId(subOption.imageId);
    setActionText(subOption.actionText);

    // Parse outcome data based on type
    const outcomeData = subOption.outcomeData as any;
    if (subOption.outcomeType === "encounter") {
      setEncounterType(outcomeData?.battleType || "random");
      setSelectedNpcId(outcomeData?.npcId || null);
    } else if (subOption.outcomeType === "discovery") {
      setDiscoveryType(outcomeData?.discoveryType || "item");
      setDiscoveryDesc(outcomeData?.description || "");
      
      // Parse item payload if exists
      const itemPayload = outcomeData?.itemPayload;
      if (itemPayload) {
        setItemType(itemPayload.itemType || "currency");
        
        if (itemPayload.itemType === "currency") {
          setCurrencyType(itemPayload.currencyType || "gold");
          setCurrencyAmount(itemPayload.currencyAmount || 100);
        } else if (itemPayload.itemType === "gear") {
          // Convert backend "drop" value to UI "gearDrop" sentinel
          const uiGearSource = itemPayload.gearSource === "drop" ? "gearDrop" : itemPayload.gearSource;
          setGearSource(uiGearSource || "specific");
          
          if (itemPayload.gearSource === "specific") {
            setSpecificGearId(itemPayload.specificGearId || null);
          } else if (itemPayload.gearSource === "drop") {
            setGearDropId(itemPayload.gearDropId || null);
          }
        }
      }
    } else if (subOption.outcomeType === "event") {
      setEventType(outcomeData?.eventType || "natural");
      setEventEffect(outcomeData?.effect || "");
    }

    setIsSubOptionDialogOpen(true);
  };

  if (branchesLoading) {
    return <div className="p-6">Loading explore branches...</div>;
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <GitBranch className="h-8 w-8" />
          Explore Branches
        </h1>
        <p className="text-muted-foreground">
          Manage exploration paths with multiple outcomes and branches
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Branches List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Branches</CardTitle>
            <CardDescription>Active exploration branches</CardDescription>
            <Dialog open={isBranchDialogOpen} onOpenChange={setIsBranchDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="mt-2" onClick={resetBranchForm} data-testid="button-create-branch">
                  <Plus className="mr-2 h-4 w-4" />
                  New Branch
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingBranch ? "Edit" : "Create"} Branch</DialogTitle>
                  <DialogDescription>
                    Define a new exploration branch with unique outcomes
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleBranchSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="branchName">Branch Name</Label>
                    <Input
                      id="branchName"
                      value={branchName}
                      onChange={(e) => setBranchName(e.target.value)}
                      placeholder="e.g., Ancient Forest Path"
                      required
                      data-testid="input-branch-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="branchCategory">Category</Label>
                    <Select value={branchCategory} onValueChange={setBranchCategory}>
                      <SelectTrigger id="branchCategory" data-testid="select-branch-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="city">City</SelectItem>
                        <SelectItem value="wilderness">Wilderness</SelectItem>
                        <SelectItem value="dungeon">Dungeon</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="branchActive"
                      checked={branchIsActive}
                      onCheckedChange={setBranchIsActive}
                      data-testid="switch-branch-active"
                    />
                    <Label htmlFor="branchActive">Active</Label>
                  </div>
                  <Button type="submit" className="w-full" data-testid="button-submit-branch">
                    {editingBranch ? "Update" : "Create"} Branch
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-96">
              {branches.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No branches yet. Create one to get started.
                </p>
              ) : (
                <div className="space-y-4">
                  {/* City Branches */}
                  <div>
                    <h3 className="text-sm font-semibold mb-2 text-blue-600 dark:text-blue-400">City</h3>
                    <div className="space-y-2">
                      {branches.filter(b => b.category === 'city').length === 0 ? (
                        <p className="text-xs text-muted-foreground italic">No city branches</p>
                      ) : (
                        branches.filter(b => b.category === 'city').map((branch) => (
                          <Card
                            key={branch.id}
                            className={`cursor-pointer hover:border-primary transition-colors ${
                              selectedBranch?.id === branch.id ? 'border-primary border-2' : ''
                            }`}
                            onClick={() => setSelectedBranch(branch)}
                            data-testid={`branch-card-${branch.id}`}
                          >
                            <CardContent className="p-3">
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <p className="font-medium">{branch.name}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {branch.isActive ? "Active" : "Inactive"}
                                  </p>
                                </div>
                                <div className="flex gap-1">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openEditBranchDialog(branch);
                                    }}
                                    data-testid={`button-edit-branch-${branch.id}`}
                                  >
                                    <Edit2 className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (confirm("Delete this branch and all its options?")) {
                                        deleteBranchMutation.mutate(branch.id);
                                      }
                                    }}
                                    data-testid={`button-delete-branch-${branch.id}`}
                                  >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Wilderness Branches */}
                  <div>
                    <h3 className="text-sm font-semibold mb-2 text-green-600 dark:text-green-400">Wilderness</h3>
                    <div className="space-y-2">
                      {branches.filter(b => b.category === 'wilderness').length === 0 ? (
                        <p className="text-xs text-muted-foreground italic">No wilderness branches</p>
                      ) : (
                        branches.filter(b => b.category === 'wilderness').map((branch) => (
                          <Card
                            key={branch.id}
                            className={`cursor-pointer hover:border-primary transition-colors ${
                              selectedBranch?.id === branch.id ? 'border-primary border-2' : ''
                            }`}
                            onClick={() => setSelectedBranch(branch)}
                            data-testid={`branch-card-${branch.id}`}
                          >
                            <CardContent className="p-3">
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <p className="font-medium">{branch.name}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {branch.isActive ? "Active" : "Inactive"}
                                  </p>
                                </div>
                                <div className="flex gap-1">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openEditBranchDialog(branch);
                                    }}
                                    data-testid={`button-edit-branch-${branch.id}`}
                                  >
                                    <Edit2 className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (confirm("Delete this branch and all its options?")) {
                                        deleteBranchMutation.mutate(branch.id);
                                      }
                                    }}
                                    data-testid={`button-delete-branch-${branch.id}`}
                                  >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Dungeon Branches */}
                  <div>
                    <h3 className="text-sm font-semibold mb-2 text-purple-600 dark:text-purple-400">Dungeon</h3>
                    <div className="space-y-2">
                      {branches.filter(b => b.category === 'dungeon').length === 0 ? (
                        <p className="text-xs text-muted-foreground italic">No dungeon branches</p>
                      ) : (
                        branches.filter(b => b.category === 'dungeon').map((branch) => (
                          <Card
                            key={branch.id}
                            className={`cursor-pointer hover:border-primary transition-colors ${
                              selectedBranch?.id === branch.id ? 'border-primary border-2' : ''
                            }`}
                            onClick={() => setSelectedBranch(branch)}
                            data-testid={`branch-card-${branch.id}`}
                          >
                            <CardContent className="p-3">
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <p className="font-medium">{branch.name}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {branch.isActive ? "Active" : "Inactive"}
                                  </p>
                                </div>
                                <div className="flex gap-1">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openEditBranchDialog(branch);
                                    }}
                                    data-testid={`button-edit-branch-${branch.id}`}
                                  >
                                    <Edit2 className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (confirm("Delete this branch and all its options?")) {
                                        deleteBranchMutation.mutate(branch.id);
                                      }
                                    }}
                                    data-testid={`button-delete-branch-${branch.id}`}
                                  >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Options List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Options</CardTitle>
            <CardDescription>
              {selectedBranch ? `Options for ${selectedBranch.name}` : "Select a branch"}
            </CardDescription>
            {selectedBranch && (
              <Dialog open={isOptionDialogOpen} onOpenChange={setIsOptionDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="mt-2" onClick={resetOptionForm} data-testid="button-create-option">
                    <Plus className="mr-2 h-4 w-4" />
                    New Option
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Option</DialogTitle>
                    <DialogDescription>
                      Add an exploration option (e.g., City, Wilderness, Dungeon)
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleOptionSubmit} className="space-y-4">
                    <div>
                      <Label htmlFor="optionName">Option Name</Label>
                      <Input
                        id="optionName"
                        value={optionName}
                        onChange={(e) => setOptionName(e.target.value)}
                        placeholder="e.g., City, Wilderness, Dungeon"
                        required
                        data-testid="input-option-name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="optionOrder">Order</Label>
                      <Input
                        id="optionOrder"
                        type="number"
                        value={optionOrder}
                        onChange={(e) => setOptionOrder(parseInt(e.target.value))}
                        data-testid="input-option-order"
                      />
                    </div>
                    <Button type="submit" className="w-full" data-testid="button-submit-option">
                      Create Option
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-96">
              {!selectedBranch ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Select a branch to view its options
                </p>
              ) : options.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No options yet. Create one to get started.
                </p>
              ) : (
                <div className="space-y-2">
                  {options.map((option) => (
                    <Card
                      key={option.id}
                      className={`cursor-pointer hover:border-primary transition-colors ${
                        selectedOption?.id === option.id ? 'border-primary border-2' : ''
                      }`}
                      onClick={() => setSelectedOption(option)}
                      data-testid={`option-card-${option.id}`}
                    >
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <p className="font-medium">{option.name}</p>
                            <p className="text-xs text-muted-foreground">
                              Order: {option.orderIndex}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm("Delete this option and all its sub-options?")) {
                                deleteOptionMutation.mutate(option.id);
                              }
                            }}
                            data-testid={`button-delete-option-${option.id}`}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Sub-Options List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Sub-Options</CardTitle>
            <CardDescription>
              {selectedOption ? `Sub-options for ${selectedOption.name}` : "Select an option"}
            </CardDescription>
            {selectedOption && (
              <Dialog open={isSubOptionDialogOpen} onOpenChange={setIsSubOptionDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="mt-2" onClick={resetSubOptionForm} data-testid="button-create-sub-option">
                    <Plus className="mr-2 h-4 w-4" />
                    New Sub-Option
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>{editingSubOption ? "Edit" : "Create"} Sub-Option</DialogTitle>
                    <DialogDescription>
                      Define the outcome and action for this exploration path
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSubOptionSubmit} className="space-y-4">
                    <div>
                      <Label htmlFor="subOptionName">Sub-Option Name</Label>
                      <Input
                        id="subOptionName"
                        value={subOptionName}
                        onChange={(e) => setSubOptionName(e.target.value)}
                        placeholder="e.g., Enter the tavern"
                        required
                        data-testid="input-sub-option-name"
                      />
                    </div>

                    <div>
                      <Label htmlFor="outcomeType">Outcome Type</Label>
                      <Select value={outcomeType} onValueChange={setOutcomeType}>
                        <SelectTrigger data-testid="select-outcome-type">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="encounter">Encounter (Battle)</SelectItem>
                          <SelectItem value="discovery">Discovery</SelectItem>
                          <SelectItem value="event">Event</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {outcomeType === "encounter" && (
                      <div className="space-y-2 p-3 border rounded">
                        <Label>Encounter Details</Label>
                        <Select value={encounterType} onValueChange={setEncounterType}>
                          <SelectTrigger data-testid="select-encounter-type">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="random">Random NPC</SelectItem>
                            <SelectItem value="specific">Specific NPC</SelectItem>
                          </SelectContent>
                        </Select>
                        {encounterType === "specific" && (
                          <Select value={selectedNpcId?.toString() || ""} onValueChange={(v) => setSelectedNpcId(parseInt(v))}>
                            <SelectTrigger data-testid="select-npc">
                              <SelectValue placeholder="Choose NPC" />
                            </SelectTrigger>
                            <SelectContent>
                              {npcs.map((npc) => (
                                <SelectItem key={npc.id} value={npc.id.toString()}>
                                  {npc.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                    )}

                    {outcomeType === "discovery" && (
                      <div className="space-y-2 p-3 border rounded">
                        <Label>Discovery Details</Label>
                        <Select value={discoveryType} onValueChange={setDiscoveryType}>
                          <SelectTrigger data-testid="select-discovery-type">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="item">Item</SelectItem>
                            <SelectItem value="area">Area</SelectItem>
                            <SelectItem value="secret">Secret</SelectItem>
                          </SelectContent>
                        </Select>
                        <Textarea
                          value={discoveryDesc}
                          onChange={(e) => setDiscoveryDesc(e.target.value)}
                          placeholder="Describe what was discovered..."
                          data-testid="textarea-discovery-description"
                        />

                        {discoveryType === "item" && (
                          <div className="space-y-3 mt-3 p-2 border-t">
                            <Label className="text-sm font-semibold">Item Configuration</Label>
                            
                            <div>
                              <Label htmlFor="itemType">Item Type</Label>
                              <Select value={itemType} onValueChange={setItemType}>
                                <SelectTrigger data-testid="select-item-type">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="currency">Currency</SelectItem>
                                  <SelectItem value="gear">Gear</SelectItem>
                                  <SelectItem value="treasure">Treasure</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>

                            {itemType === "currency" && (
                              <div className="space-y-2 pl-2 border-l-2">
                                <div>
                                  <Label htmlFor="currencyType">Currency Type</Label>
                                  <Select value={currencyType} onValueChange={setCurrencyType}>
                                    <SelectTrigger data-testid="select-currency-type">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="gold">Gold</SelectItem>
                                      <SelectItem value="element">Element</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div>
                                  <Label htmlFor="currencyAmount">Amount</Label>
                                  <Input
                                    type="number"
                                    value={currencyAmount}
                                    onChange={(e) => setCurrencyAmount(parseInt(e.target.value) || 0)}
                                    min="1"
                                    data-testid="input-currency-amount"
                                  />
                                </div>
                              </div>
                            )}

                            {itemType === "gear" && (
                              <div className="space-y-2 pl-2 border-l-2">
                                <div>
                                  <Label htmlFor="gearSource">Gear Source</Label>
                                  <Select value={gearSource} onValueChange={setGearSource}>
                                    <SelectTrigger data-testid="select-gear-source">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="specific">Specific Gear</SelectItem>
                                      <SelectItem value="gearDrop">Gear Drop Generator</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>

                                {gearSource === "specific" && (
                                  <div>
                                    <Label htmlFor="specificGear">Select Gear</Label>
                                    <Select 
                                      value={specificGearId?.toString() || ""} 
                                      onValueChange={(v) => setSpecificGearId(v ? parseInt(v) : null)}
                                    >
                                      <SelectTrigger data-testid="select-specific-gear">
                                        <SelectValue placeholder="Choose gear item" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {allGearInventory.map((gear) => (
                                          <SelectItem key={gear.id} value={gear.id.toString()}>
                                            {gear.gearPayload?.affixes?.[0]?.name || 'Unknown Gear'} (ID: {gear.id})
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                )}

                                {gearSource === "gearDrop" && (
                                  <div>
                                    <Label htmlFor="gearDrop">Select Gear Drop</Label>
                                    <Select 
                                      value={gearDropId?.toString() || ""} 
                                      onValueChange={(v) => setGearDropId(v ? parseInt(v) : null)}
                                    >
                                      <SelectTrigger data-testid="select-gear-drop">
                                        <SelectValue placeholder="Choose gear drop" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {gearDrops.map((drop) => (
                                          <SelectItem key={drop.id} value={drop.id.toString()}>
                                            {drop.name}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                )}
                              </div>
                            )}

                            {itemType === "treasure" && (
                              <div className="pl-2 border-l-2">
                                <p className="text-sm text-muted-foreground">Treasure rewards coming soon</p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {outcomeType === "event" && (
                      <div className="space-y-2 p-3 border rounded">
                        <Label>Event Details</Label>
                        <Select value={eventType} onValueChange={setEventType}>
                          <SelectTrigger data-testid="select-event-type">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="natural">Natural</SelectItem>
                            <SelectItem value="magic">Magic</SelectItem>
                            <SelectItem value="world">World</SelectItem>
                          </SelectContent>
                        </Select>
                        <Textarea
                          value={eventEffect}
                          onChange={(e) => setEventEffect(e.target.value)}
                          placeholder="Describe the event effect..."
                          data-testid="textarea-event-effect"
                        />
                      </div>
                    )}

                    <div>
                      <Label htmlFor="imageSelect">Image</Label>
                      <Select value={selectedImageId?.toString() || "none"} onValueChange={(v) => setSelectedImageId(v === "none" ? null : parseInt(v))}>
                        <SelectTrigger data-testid="select-image">
                          <SelectValue placeholder="Select image (optional)">
                            {selectedImageId && selectedImageId !== null ? (
                              <div className="flex items-center gap-2">
                                <img 
                                  src={images.find(img => img.id === selectedImageId)?.imageData} 
                                  alt="Selected" 
                                  className="w-6 h-6 object-cover rounded"
                                />
                                <span>{images.find(img => img.id === selectedImageId)?.name}</span>
                              </div>
                            ) : (
                              "Select image (optional)"
                            )}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">
                            <span className="text-muted-foreground">None</span>
                          </SelectItem>
                          {images.map((image) => (
                            <SelectItem key={image.id} value={image.id.toString()}>
                              <div className="flex items-center gap-2">
                                <img 
                                  src={image.imageData} 
                                  alt={image.name} 
                                  className="w-8 h-8 object-cover rounded"
                                />
                                <span>{image.name}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {selectedImageId && selectedImageId !== null && (
                        <div className="mt-2 p-2 border rounded">
                          <p className="text-xs text-muted-foreground mb-1">Preview:</p>
                          <img 
                            src={images.find(img => img.id === selectedImageId)?.imageData} 
                            alt="Preview" 
                            className="w-full max-w-xs rounded"
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="actionText">Action Feed Text</Label>
                      <Textarea
                        id="actionText"
                        value={actionText}
                        onChange={(e) => setActionText(e.target.value)}
                        placeholder="Text to display in the action feed when this option is selected"
                        required
                        data-testid="textarea-action-text"
                      />
                    </div>

                    <div>
                      <Label htmlFor="subOptionOrder">Order</Label>
                      <Input
                        id="subOptionOrder"
                        type="number"
                        value={subOptionOrder}
                        onChange={(e) => setSubOptionOrder(parseInt(e.target.value))}
                        data-testid="input-sub-option-order"
                      />
                    </div>

                    <Button type="submit" className="w-full" data-testid="button-submit-sub-option">
                      {editingSubOption ? "Update" : "Create"} Sub-Option
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-96">
              {!selectedOption ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Select an option to view its sub-options
                </p>
              ) : subOptions.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No sub-options yet. Create up to 3 for this option.
                </p>
              ) : (
                <div className="space-y-2">
                  {subOptions.map((subOption) => (
                    <Card key={subOption.id} data-testid={`sub-option-card-${subOption.id}`}>
                      <CardContent className="p-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-medium">{subOption.name}</p>
                            <p className="text-xs text-muted-foreground">
                              Type: {subOption.outcomeType} | Order: {subOption.orderIndex}
                            </p>
                            <p className="text-sm mt-1 text-muted-foreground line-clamp-2">
                              {subOption.actionText}
                            </p>
                          </div>
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditSubOptionDialog(subOption);
                              }}
                              data-testid={`button-edit-sub-option-${subOption.id}`}
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm("Delete this sub-option?")) {
                                  deleteSubOptionMutation.mutate(subOption.id);
                                }
                              }}
                              data-testid={`button-delete-sub-option-${subOption.id}`}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
