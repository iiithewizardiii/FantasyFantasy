import React, { useState, useRef } from "react";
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
import { ArrowLeft, Upload, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { rewardSchema, type RewardFormValues, type Reward } from "@shared/schema";

const REWARD_TYPES = [
  { value: 'currency', label: 'Currency' },
  { value: 'consumable', label: 'Consumable' },
  { value: 'item', label: 'Item' },
  { value: 'xp', label: 'Experience' }
];

export default function RewardEditor() {
  const [, setLocation] = useLocation();
  const [thumbnail, setThumbnail] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get reward ID from URL if editing
  const currentPath = window.location.pathname;
  const rewardId = currentPath.includes('/reward-editor/') 
    ? parseInt(currentPath.split('/reward-editor/')[1]) 
    : null;

  // Fetch existing reward if editing
  const { data: existingReward, isLoading: isLoadingReward } = useQuery<Reward>({
    queryKey: ["/api/rewards", rewardId],
    enabled: !!rewardId,
  });

  // Form setup
  const form = useForm<RewardFormValues>({
    resolver: zodResolver(rewardSchema),
    defaultValues: {
      name: "",
      description: "",
      type: "item",
      value: undefined,
      thumbnail: "",
    },
  });

  // Update form when existing reward loads
  React.useEffect(() => {
    if (existingReward) {
      form.reset({
        name: existingReward.name,
        description: existingReward.description || "",
        type: existingReward.type as "currency" | "consumable" | "item" | "xp",
        value: existingReward.value || undefined,
        thumbnail: existingReward.thumbnail || "",
      });
      setThumbnail(existingReward.thumbnail || "");
    }
  }, [existingReward, form]);

  // Create reward mutation
  const createRewardMutation = useMutation({
    mutationFn: (data: RewardFormValues) =>
      apiRequest("/api/rewards", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rewards"] });
      toast({
        title: "Reward created",
        description: "The reward has been successfully created.",
      });
      setLocation("/rewards");
    },
    onError: () => {
      toast({
        title: "Creation failed",
        description: "Failed to create the reward. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update reward mutation
  const updateRewardMutation = useMutation({
    mutationFn: (data: RewardFormValues) =>
      apiRequest(`/api/rewards/${rewardId}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rewards"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rewards", rewardId] });
      toast({
        title: "Reward updated",
        description: "The reward has been successfully updated.",
      });
      setLocation("/rewards");
    },
    onError: () => {
      toast({
        title: "Update failed",
        description: "Failed to update the reward. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setThumbnail(result);
        form.setValue("thumbnail", result);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeThumbnail = () => {
    setThumbnail("");
    form.setValue("thumbnail", "");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const onSubmit = (data: RewardFormValues) => {
    const formData = {
      ...data,
      thumbnail: thumbnail || undefined,
    };

    if (rewardId) {
      updateRewardMutation.mutate(formData);
    } else {
      createRewardMutation.mutate(formData);
    }
  };

  const selectedType = form.watch("type");
  const showValueField = selectedType === "currency" || selectedType === "xp";

  if (isLoadingReward) {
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
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={() => setLocation("/rewards")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-3xl font-medieval text-secondary">
          {rewardId ? "Edit Reward" : "Create New Reward"}
        </h1>
      </div>

      {/* Form */}
      <Card className="fantasy-border p-[2px]">
        <div className="bg-background rounded-lg">
          <CardHeader>
            <CardTitle className="font-medieval">
              {rewardId ? "Update Reward Details" : "Reward Details"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Basic Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name *</FormLabel>
                        <FormControl>
                          <Input placeholder="Reward name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Type *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select reward type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {REWARD_TYPES.map((type) => (
                              <SelectItem key={type.value} value={type.value}>
                                {type.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {showValueField && (
                  <FormField
                    control={form.control}
                    name="value"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Value {selectedType === "currency" ? "(Amount)" : "(XP Points)"}
                        </FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder={selectedType === "currency" ? "100" : "50"}
                            {...field}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Describe this reward..."
                          className="min-h-[100px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Thumbnail Upload */}
                <div className="space-y-4">
                  <label className="text-sm font-medium">Thumbnail</label>
                  
                  {thumbnail ? (
                    <div className="relative inline-block">
                      <img 
                        src={thumbnail} 
                        alt="Reward thumbnail"
                        className="w-24 h-24 rounded-lg object-cover border-2 border-secondary"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute -top-2 -right-2 h-6 w-6"
                        onClick={removeThumbnail}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center">
                      <Upload className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground mb-2">
                        Upload a thumbnail image
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Choose File
                      </Button>
                    </div>
                  )}
                  
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-4 pt-4">
                  <Button 
                    type="button" 
                    variant="outline"
                    onClick={() => setLocation("/rewards")}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit"
                    disabled={createRewardMutation.isPending || updateRewardMutation.isPending}
                    className="bg-primary text-primary-foreground hover:bg-primary/80"
                  >
                    {rewardId ? "Update Reward" : "Create Reward"}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </div>
      </Card>
    </div>
  );
}