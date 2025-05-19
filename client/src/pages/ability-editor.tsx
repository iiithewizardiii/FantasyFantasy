import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, PlusCircle, Trash2, Pencil } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { CLASSES } from "@/lib/constants";
import { abilitySchema, type AbilityFormValues } from "@shared/schema";

export default function AbilityEditorPage() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const isEditing = Boolean(params.id);
  const [thumbnailPreview, setThumbnailPreview] = useState<string>('');
  const [tempEffect, setTempEffect] = useState({
    effectType: "",
    effectAction: "",
    effectMin: "",
    effectMax: "",
    duration: "1", // Default duration of 1 round
    target: "enemy", // Default target is enemy
  });
  
  // Track the index of the effect being edited (-1 means adding a new effect)
  const [editingEffectIndex, setEditingEffectIndex] = useState(-1);

  // Set up the form
  const form = useForm<AbilityFormValues>({
    resolver: zodResolver(abilitySchema),
    defaultValues: {
      name: "",
      description: "",
      type: "melee",
      allowedClasses: [],
      thumbnail: "",
      effects: [],
    },
  });
  
  // Handle thumbnail image upload
  const handleThumbnailUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    // Check file size (limit to 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Image size should not exceed 2MB",
        variant: "destructive",
      });
      return;
    }
    
    // Check file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please upload an image file",
        variant: "destructive",
      });
      return;
    }
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setThumbnailPreview(dataUrl);
      form.setValue('thumbnail', dataUrl);
    };
    reader.readAsDataURL(file);
  };

  // Set up field array for effects
  const { fields, append, remove, update } = useFieldArray({
    control: form.control,
    name: "effects",
  });

  // Fetch existing ability if editing
  const { data: existingAbility, isLoading: isLoadingAbility } = useQuery({
    queryKey: ["/api/abilities", params.id],
    queryFn: async () => {
      if (!params.id) return null;
      console.log(`Fetching ability with ID: ${params.id}`);
      const response = await fetch(`/api/abilities/${params.id}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch ability with ID ${params.id}`);
      }
      return response.json();
    },
    enabled: isEditing,
  });

  // Fetch effects if editing
  const { data: abilityEffects, isLoading: isLoadingEffects } = useQuery({
    queryKey: ["/api/abilities", params.id, "effects"],
    queryFn: async () => {
      const res = await fetch(`/api/abilities/${params.id}/effects`);
      return res.json();
    },
    enabled: isEditing,
  });

  // Set form values when editing an existing ability
  useEffect(() => {
    if (isEditing && existingAbility && abilityEffects) {
      console.log('Setting form data for existing ability:', existingAbility);
      console.log('Setting effects:', abilityEffects);
      
      // Extract the actual ability data from the nested response
      // The API returns { ability: { ... } } instead of just { ... }
      const abilityData = existingAbility.ability || existingAbility;
      
      // Set thumbnail preview if available
      if (abilityData.thumbnail) {
        setThumbnailPreview(abilityData.thumbnail);
      }
      
      const formData = {
        id: abilityData.id,
        name: abilityData.name || '',
        description: abilityData.description || '',
        type: abilityData.type || 'melee',
        allowedClasses: abilityData.allowedClasses || [],
        thumbnail: abilityData.thumbnail || '',
        effects: abilityEffects.map((effect: any) => ({
          id: effect.id,
          effectType: effect.effectType,
          effectAction: effect.effectAction,
          effectMin: effect.effectMin,
          effectMax: effect.effectMax,
          duration: effect.duration || 1,
          target: effect.target || 'enemy',
        })),
      };
      
      console.log('Final form data being set:', formData);
      form.reset(formData);
    }
  }, [isEditing, existingAbility, abilityEffects, form]);

  // Create ability mutation
  const createAbilityMutation = useMutation({
    mutationFn: async (data: AbilityFormValues) => {
      const { effects, ...abilityData } = data;
      
      // Create the ability first
      const response = await apiRequest("POST", "/api/abilities", abilityData);
      
      const newAbility = await response.json();
      
      // Then create each effect
      if (effects && effects.length > 0) {
        await Promise.all(
          effects.map((effect) =>
            apiRequest("POST", "/api/ability-effects", {
              abilityId: newAbility.id,
              effectType: effect.effectType,
              effectAction: effect.effectAction,
              effectMin: effect.effectMin,
              effectMax: effect.effectMax,
              duration: effect.duration,
              target: effect.target || 'enemy', // Include the target field
            })
          )
        );
      }
      
      return newAbility;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/abilities"] });
      toast({
        title: "Ability created",
        description: "Your new ability has been created successfully.",
      });
      navigate("/abilities");
    },
    onError: (error) => {
      console.error("Error creating ability:", error);
      toast({
        title: "Error",
        description: "There was a problem creating the ability. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update ability mutation
  const updateAbilityMutation = useMutation({
    mutationFn: async (data: AbilityFormValues) => {
      const { effects, ...abilityData } = data;
      
      // Update the ability
      await apiRequest("PATCH", `/api/abilities/${params.id}`, abilityData);
      
      // Handle effects - this is more complex as we need to add, update, or delete effects
      if (effects) {
        // Get existing effects to compare
        const existingEffects = abilityEffects || [];
        
        // Create/update effects
        for (const effect of effects) {
          if (effect.id) {
            // Update existing effect
            console.log("Updating effect with ID:", effect.id, "and target:", effect.target);
            try {
              await apiRequest("PATCH", `/api/ability-effects/${effect.id}`, {
                effectType: effect.effectType,
                effectAction: effect.effectAction,
                effectMin: effect.effectMin,
                effectMax: effect.effectMax,
                duration: effect.duration,
                target: effect.target || 'enemy', // Ensure target is always defined
              });
            } catch (error) {
              // If effect update fails, try to create a new one instead
              console.log("Failed to update effect, creating new one instead");
              await apiRequest("POST", "/api/ability-effects", {
                abilityId: Number(params.id),
                effectType: effect.effectType,
                effectAction: effect.effectAction,
                effectMin: effect.effectMin,
                effectMax: effect.effectMax,
                duration: effect.duration,
                target: effect.target || 'enemy',
              });
            }
          } else {
            // Create new effect
            console.log("Creating effect with target:", effect.target);
            // Make a deep copy of the effect with explicit target handling
            const effectToCreate = {
              abilityId: Number(params.id),
              effectType: effect.effectType,
              effectAction: effect.effectAction,
              effectMin: effect.effectMin,
              effectMax: effect.effectMax,
              duration: effect.duration,
              target: effect.target || 'enemy', // Ensure target is always defined
            };
            console.log("Final effect data being sent:", effectToCreate);
            await apiRequest("POST", "/api/ability-effects", effectToCreate);
          }
        }
        
        // Delete effects that were removed
        const currentEffectIds = effects
          .filter((e) => e.id)
          .map((e) => e.id);
        
        const effectsToDelete = existingEffects
          .filter((e: any) => !currentEffectIds.includes(e.id))
          .map((e: any) => e.id);
        
        for (const effectId of effectsToDelete) {
          await apiRequest("DELETE", `/api/ability-effects/${effectId}`);
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/abilities"] });
      toast({
        title: "Ability updated",
        description: "Your ability has been updated successfully.",
      });
      navigate("/abilities");
    },
    onError: (error) => {
      console.error("Error updating ability:", error);
      toast({
        title: "Error",
        description: "There was a problem updating the ability. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle form submission
  const onSubmit = (data: AbilityFormValues) => {
    if (isEditing) {
      updateAbilityMutation.mutate(data);
    } else {
      createAbilityMutation.mutate(data);
    }
  };

  // Handle editing an effect
  const handleEditEffect = (index: number) => {
    const effect = fields[index];
    setTempEffect({
      effectType: effect.effectType,
      effectAction: effect.effectAction,
      effectMin: effect.effectMin.toString(),
      effectMax: effect.effectMax.toString(),
      duration: effect.duration.toString(),
      target: effect.target || "enemy",
    });
    setEditingEffectIndex(index);
  };
  
  // Cancel editing
  const handleCancelEdit = () => {
    setEditingEffectIndex(-1);
    setTempEffect({
      effectType: "",
      effectAction: "",
      effectMin: "",
      effectMax: "",
      duration: "1",
      target: "enemy",
    });
  };

  // Handle saving an effect (either new or edited)
  const handleSaveEffect = () => {
    // Validate temp effect data
    if (
      !tempEffect.effectType ||
      !tempEffect.effectAction ||
      !tempEffect.effectMin ||
      !tempEffect.effectMax ||
      !tempEffect.duration
    ) {
      toast({
        title: "Missing information",
        description: "Please fill in all effect fields before saving.",
        variant: "destructive",
      });
      return;
    }

    // Ensure numeric values for min/max
    const effectMin = parseInt(tempEffect.effectMin, 10);
    const effectMax = parseInt(tempEffect.effectMax, 10);

    if (isNaN(effectMin) || isNaN(effectMax)) {
      toast({
        title: "Invalid values",
        description: "Effect min and max must be valid numbers.",
        variant: "destructive",
      });
      return;
    }
    
    if (editingEffectIndex >= 0) {
      // We're editing an existing effect
      const newEffect = {
        ...fields[editingEffectIndex],
        effectType: tempEffect.effectType as any,
        effectAction: tempEffect.effectAction as any,
        effectMin: effectMin,
        effectMax: effectMax,
        duration: parseInt(tempEffect.duration, 10) || 1,
        target: tempEffect.target as 'enemy' | 'self' | 'party',
      };
      
      console.log("Updating effect with target:", newEffect.target);
      
      // Update the effect in the form
      update(editingEffectIndex, newEffect);
      
      // Set form to dirty state to enable the submit button
      form.setValue('name', form.getValues('name'), { shouldDirty: true });
      
      // Reset editing state
      setEditingEffectIndex(-1);
      
      // Show toast notification
      toast({
        title: "Effect updated",
        description: "Click 'Update Ability' to save all changes",
      });
    } else {
      // We're adding a new effect
      // Check if there are already 3 effects
      if (fields.length >= 3) {
        toast({
          title: "Maximum effects reached",
          description: "You cannot add more than 3 effects to an ability.",
          variant: "destructive",
        });
        return;
      }

      // Add the effect to the form
      append({
        effectType: tempEffect.effectType as any,
        effectAction: tempEffect.effectAction as any,
        effectMin: effectMin,
        effectMax: effectMax,
        duration: parseInt(tempEffect.duration, 10) || 1,
        target: tempEffect.target as 'enemy' | 'self' | 'party',
      });
    }

    // Reset the temp effect
    setTempEffect({
      effectType: "",
      effectAction: "",
      effectMin: "",
      effectMax: "",
      duration: "1",
      target: "enemy",
    });
  };

  if (isEditing && (isLoadingAbility || isLoadingEffects)) {
    return (
      <div className="text-center py-10">
        <p className="text-muted-foreground">Loading ability...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/abilities")}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Abilities
        </Button>
        <h1 className="text-3xl font-bold tracking-tight">
          {isEditing ? "Edit Ability" : "Create Ability"}
        </h1>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Ability Information</CardTitle>
              <CardDescription>
                Basic information about this ability.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter ability name"
                        {...field}
                        maxLength={30}
                      />
                    </FormControl>
                    <FormDescription>
                      Maximum 30 characters
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Describe what this ability does"
                        {...field}
                        maxLength={100}
                      />
                    </FormControl>
                    <FormDescription>
                      Maximum 100 characters
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select ability type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="melee">Melee</SelectItem>
                          <SelectItem value="ranged">Ranged</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {/* Duration field removed from here and moved to individual effects */}

                <FormField
                  control={form.control}
                  name="allowedClasses"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Classes</FormLabel>
                      <div>
                        {CLASSES.map((classItem) => (
                          <Button
                            key={classItem.value}
                            type="button"
                            variant={
                              field.value.includes(classItem.value)
                                ? "default"
                                : "outline"
                            }
                            size="sm"
                            className="m-1"
                            onClick={() => {
                              const currentClasses = [...field.value];
                              if (currentClasses.includes(classItem.value)) {
                                field.onChange(
                                  currentClasses.filter((c) => c !== classItem.value)
                                );
                              } else {
                                if (currentClasses.length < 5) {
                                  field.onChange([...currentClasses, classItem.value]);
                                } else {
                                  toast({
                                    title: "Maximum classes reached",
                                    description:
                                      "You cannot select more than 5 classes.",
                                    variant: "destructive",
                                  });
                                }
                              }
                            }}
                          >
                            {classItem.label}
                          </Button>
                        ))}
                      </div>
                      <FormDescription>
                        Select up to 5 classes that can use this ability
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Thumbnail Upload */}
              <div className="mt-6">
                <FormLabel>Ability Thumbnail</FormLabel>
                <div className="flex flex-col md:flex-row gap-4 mt-2">
                  <div className="flex-1">
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handleThumbnailUpload}
                      className="cursor-pointer"
                    />
                    <FormDescription>
                      Upload an image to represent this ability (max 2MB)
                    </FormDescription>
                  </div>
                  <div className="w-32 h-32 flex-shrink-0 border rounded-md overflow-hidden flex items-center justify-center bg-muted/30">
                    {thumbnailPreview ? (
                      <img 
                        src={thumbnailPreview} 
                        alt="Ability thumbnail preview" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-muted-foreground text-sm text-center p-2">
                        No thumbnail
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ability Effects</CardTitle>
              <CardDescription>
                Add up to 3 effects to this ability
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Effect creator form */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4 border rounded-md">
                <div>
                  <FormLabel>Effect</FormLabel>
                  <Select
                    value={tempEffect.effectType}
                    onValueChange={(value) =>
                      setTempEffect({ ...tempEffect, effectType: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select stat" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="strength">Strength</SelectItem>
                      <SelectItem value="intelligence">Intelligence</SelectItem>
                      <SelectItem value="awareness">Awareness</SelectItem>
                      <SelectItem value="speed">Speed</SelectItem>
                      <SelectItem value="charisma">Charisma</SelectItem>
                      <SelectItem value="accuracy">Accuracy</SelectItem>
                      <SelectItem value="xFactor">X-Factor</SelectItem>
                      <SelectItem value="constitution">Constitution</SelectItem>
                      <SelectItem value="hp">HP</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <FormLabel>HEAL or DAM</FormLabel>
                  <Select
                    value={tempEffect.effectAction}
                    onValueChange={(value) =>
                      setTempEffect({ ...tempEffect, effectAction: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select action" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="heal">Heal</SelectItem>
                      <SelectItem value="damage">Damage</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <FormLabel>Effect Min</FormLabel>
                  <Input
                    type="number"
                    value={tempEffect.effectMin}
                    onChange={(e) =>
                      setTempEffect({
                        ...tempEffect,
                        effectMin: e.target.value,
                      })
                    }
                    placeholder="Minimum value"
                  />
                </div>

                <div>
                  <FormLabel>Effect Max</FormLabel>
                  <Input
                    type="number"
                    value={tempEffect.effectMax}
                    onChange={(e) =>
                      setTempEffect({
                        ...tempEffect,
                        effectMax: e.target.value,
                      })
                    }
                    placeholder="Maximum value"
                  />
                </div>

                <div>
                  <FormLabel>Duration (rounds)</FormLabel>
                  <Input
                    type="number"
                    min="1"
                    max="99"
                    value={tempEffect.duration}
                    onChange={(e) => {
                      const value = parseInt(e.target.value, 10);
                      if (!isNaN(value) && value >= 1 && value <= 99) {
                        setTempEffect({
                          ...tempEffect,
                          duration: value.toString(),
                        });
                      }
                    }}
                    placeholder="1"
                  />
                </div>

                <div>
                  <FormLabel>Target</FormLabel>
                  <Select
                    value={tempEffect.target}
                    onValueChange={(value) =>
                      setTempEffect({ ...tempEffect, target: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select target" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="enemy">Enemy</SelectItem>
                      <SelectItem value="self">Self</SelectItem>
                      <SelectItem value="party">Party</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="md:col-span-2 lg:col-span-4 flex justify-end gap-2">
                  {editingEffectIndex >= 0 && (
                    <Button
                      type="button"
                      onClick={handleCancelEdit}
                      variant="outline"
                    >
                      Cancel
                    </Button>
                  )}
                  <Button
                    type="button"
                    onClick={handleSaveEffect}
                    variant="secondary"
                  >
                    {editingEffectIndex >= 0 ? (
                      <>Save Effect</>
                    ) : (
                      <><PlusCircle className="h-4 w-4 mr-2" />Add Effect</>
                    )}
                  </Button>
                </div>
              </div>

              {/* Existing effects table */}
              {fields.length > 0 ? (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Effect #</TableHead>
                        <TableHead>Stat</TableHead>
                        <TableHead>Action</TableHead>
                        <TableHead>Target</TableHead>
                        <TableHead>Min</TableHead>
                        <TableHead>Max</TableHead>
                        <TableHead>Duration</TableHead>
                        <TableHead></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {fields.map((field, index) => (
                        <TableRow key={field.id}>
                          <TableCell>{index + 1}</TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {field.effectType}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                field.effectAction === "heal"
                                  ? "default"
                                  : "destructive"
                              }
                            >
                              {field.effectAction}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              {field.target || "enemy"}
                            </Badge>
                          </TableCell>
                          <TableCell>{field.effectMin}</TableCell>
                          <TableCell>{field.effectMax}</TableCell>
                          <TableCell>{field.duration} rounds</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => handleEditEffect(index)}
                              >
                                <Pencil className="h-4 w-4" />
                                <span className="sr-only">Edit</span>
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => remove(index)}
                              >
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Remove</span>
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-4 border rounded-md bg-muted/20">
                  <p className="text-muted-foreground">
                    No effects added yet. Use the form above to add effects to
                    this ability.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/abilities")}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (isEditing) {
                  // When editing, directly call the mutation with current form values
                  const formData = form.getValues();
                  console.log("Submitting form data:", formData);
                  updateAbilityMutation.mutate(formData);
                } else {
                  // For new abilities, use the form's validation
                  form.handleSubmit(onSubmit)();
                }
              }}
              disabled={createAbilityMutation.isPending || updateAbilityMutation.isPending}
            >
              {isEditing ? "Update Ability" : "Create Ability"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}