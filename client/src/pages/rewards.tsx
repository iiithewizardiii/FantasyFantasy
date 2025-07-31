import React, { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Search, Plus, Edit, Trash2, Package, Coins, Beaker, Trophy } from "lucide-react";
import { Reward, rewardSchema, type RewardFormValues } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const REWARD_TYPES = [
  { value: 'all', label: 'All Types', icon: Package },
  { value: 'currency', label: 'Currency', icon: Coins },
  { value: 'consumable', label: 'Consumable', icon: Beaker },
  { value: 'item', label: 'Item', icon: Package },
  { value: 'xp', label: 'Experience', icon: Trophy }
];

export default function RewardsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedReward, setSelectedReward] = useState<Reward | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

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

  // Fetch rewards
  const { data: rewards = [], isLoading } = useQuery<Reward[]>({
    queryKey: ["/api/rewards"],
  });

  // Delete reward mutation
  const deleteRewardMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/rewards/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rewards"] });
      toast({
        title: "Reward deleted",
        description: "The reward has been successfully deleted.",
      });
    },
    onError: () => {
      toast({
        title: "Delete failed",
        description: "Failed to delete the reward. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update reward mutation
  const updateRewardMutation = useMutation({
    mutationFn: ({ rewardId, data }: { rewardId: number; data: RewardFormValues }) =>
      apiRequest("PATCH", `/api/rewards/${rewardId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rewards"] });
      setIsEditDialogOpen(false);
      setSelectedReward(null);
      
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

  // Filter rewards based on search and type
  const filteredRewards = rewards.filter(reward => {
    const matchesSearch = reward.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         (reward.description && reward.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesType = selectedType === "all" || reward.type === selectedType;
    return matchesSearch && matchesType;
  });

  const handleDeleteReward = (reward: Reward) => {
    if (window.confirm(`Are you sure you want to delete "${reward.name}"?`)) {
      deleteRewardMutation.mutate(reward.id);
    }
  };

  const handleEditReward = (reward: Reward) => {
    setSelectedReward(reward);
    rewardForm.reset({
      name: reward.name,
      description: reward.description || "",
      type: reward.type as "item" | "currency" | "consumable" | "xp",
      thumbnail: reward.thumbnail || "",
    });
    setIsEditDialogOpen(true);
  };

  const handleRewardFormSubmit = (data: RewardFormValues) => {
    if (!selectedReward) return;
    
    updateRewardMutation.mutate({
      rewardId: selectedReward.id,
      data
    });
  };

  const getTypeIcon = (type: string) => {
    const typeConfig = REWARD_TYPES.find(t => t.value === type);
    const IconComponent = typeConfig?.icon || Package;
    return <IconComponent className="h-4 w-4" />;
  };

  const getTypeColor = (type: string) => {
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
        <h1 className="text-3xl font-medieval text-secondary">Rewards Management</h1>
        <Link href="/reward-editor">
          <Button className="bg-primary text-primary-foreground hover:bg-primary/80">
            <Plus className="h-4 w-4 mr-2" />
            Create Reward
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search rewards..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="w-full md:w-48">
              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {REWARD_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      <div className="flex items-center gap-2">
                        {React.createElement(type.icon, { className: "h-4 w-4" })}
                        {type.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {isLoading ? "Loading..." : `${filteredRewards.length} reward${filteredRewards.length !== 1 ? 's' : ''} found`}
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
        ) : filteredRewards.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Package className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No rewards found</h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery || selectedType !== "all" 
                  ? "Try adjusting your search or filters" 
                  : "Get started by creating your first reward"}
              </p>
              <Link href="/reward-editor">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create First Reward
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRewards.map((reward) => (
              <Card key={reward.id} className="fantasy-border p-[2px] hover:scale-[1.02] transition-transform">
                <div className="bg-background rounded-lg">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        {reward.thumbnail ? (
                          <img 
                            src={reward.thumbnail} 
                            alt={reward.name}
                            className="w-10 h-10 rounded-lg object-cover border border-secondary"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center border border-secondary">
                            {getTypeIcon(reward.type)}
                          </div>
                        )}
                        <div>
                          <CardTitle className="font-medieval text-lg">{reward.name}</CardTitle>
                          <Badge className={`${getTypeColor(reward.type)} text-xs mt-1`}>
                            {reward.type.charAt(0).toUpperCase() + reward.type.slice(1)}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => handleEditReward(reward)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => handleDeleteReward(reward)}
                          disabled={deleteRewardMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    {reward.description && (
                      <p className="text-sm text-muted-foreground mb-3">
                        {reward.description}
                      </p>
                    )}
                    {reward.value && (
                      <div className="text-sm">
                        <span className="font-medium text-primary">Value: </span>
                        <span className="text-foreground">{reward.value}</span>
                      </div>
                    )}
                  </CardContent>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
      
      {/* Edit Reward Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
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
                  onClick={() => setIsEditDialogOpen(false)}
                  disabled={updateRewardMutation.isPending}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={updateRewardMutation.isPending}
                >
                  {updateRewardMutation.isPending ? "Updating..." : "Update Reward"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}