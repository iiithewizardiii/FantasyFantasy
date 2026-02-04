import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { useForm } from "react-hook-form";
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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Image as ImageIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { factionSchema, type FactionFormValues, type Image } from "@shared/schema";

export default function FactionEditorPage() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const isEditing = Boolean(params.id);

  // Set up the form
  const form = useForm<FactionFormValues>({
    resolver: zodResolver(factionSchema),
    defaultValues: {
      name: "",
      description: "",
      thumbnailId: undefined,
    },
  });

  // Query images for the Faction category directly
  const { data: factionImages = [], isLoading: imagesLoading } = useQuery<Image[]>({
    queryKey: ["/api/images/category/Faction"],
    queryFn: async () => {
      const res = await fetch("/api/images/category/Faction", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch Faction images");
      return res.json();
    },
  });

  // Fetch existing faction if editing
  const { data: existingFaction, isLoading: isLoadingFaction } = useQuery({
    queryKey: ["/api/factions", params.id],
    queryFn: async () => {
      if (!params.id) return null;
      console.log(`Fetching faction with ID: ${params.id}`);
      const response = await fetch(`/api/factions/${params.id}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch faction with ID ${params.id}`);
      }
      return response.json();
    },
    enabled: isEditing,
  });

  // Set form values when editing an existing faction
  useEffect(() => {
    if (isEditing && existingFaction) {
      console.log('Setting form data for existing faction:', existingFaction);
      
      const formData = {
        id: existingFaction.id,
        name: existingFaction.name || '',
        description: existingFaction.description || '',
        thumbnailId: existingFaction.thumbnailId || undefined,
      };
      
      console.log('Final form data being set:', formData);
      form.reset(formData);
    }
  }, [isEditing, existingFaction, form]);

  // Create faction mutation
  const createFactionMutation = useMutation({
    mutationFn: async (data: FactionFormValues) => {
      const response = await apiRequest("POST", "/api/factions", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/factions"] });
      toast({
        title: "Faction created",
        description: "Your new faction has been created successfully.",
      });
      navigate("/factions");
    },
    onError: (error) => {
      console.error("Error creating faction:", error);
      toast({
        title: "Error",
        description: "There was a problem creating the faction. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update faction mutation
  const updateFactionMutation = useMutation({
    mutationFn: async (data: FactionFormValues) => {
      await apiRequest("PATCH", `/api/factions/${params.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/factions"] });
      toast({
        title: "Faction updated",
        description: "Your faction has been updated successfully.",
      });
      navigate("/factions");
    },
    onError: (error) => {
      console.error("Error updating faction:", error);
      toast({
        title: "Error",
        description: "There was a problem updating the faction. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle form submission
  const onSubmit = (data: FactionFormValues) => {
    if (isEditing) {
      updateFactionMutation.mutate(data);
    } else {
      createFactionMutation.mutate(data);
    }
  };

  if (isEditing && isLoadingFaction) {
    return (
      <div className="text-center py-10">
        <p className="text-muted-foreground">Loading faction...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/factions")}
          data-testid="button-back-to-factions"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Factions
        </Button>
        <h1 className="text-3xl font-bold tracking-tight">
          {isEditing ? "Edit Faction" : "Create Faction"}
        </h1>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Faction Information</CardTitle>
              <CardDescription>
                Basic information about this faction.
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
                        placeholder="Enter faction name"
                        {...field}
                        maxLength={50}
                        data-testid="input-faction-name"
                      />
                    </FormControl>
                    <FormDescription>
                      Maximum 50 characters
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
                        placeholder="Describe what this faction represents"
                        {...field}
                        maxLength={200}
                        data-testid="input-faction-description"
                      />
                    </FormControl>
                    <FormDescription>
                      Maximum 200 characters
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="thumbnailId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Thumbnail</FormLabel>
                    <div className="flex gap-4 items-start">
                      {/* Display selected thumbnail */}
                      <div className="flex-shrink-0">
                        {field.value && factionImages.find(img => img.id === field.value) ? (
                          <img
                            src={factionImages.find(img => img.id === field.value)?.imageData}
                            alt="Faction thumbnail"
                            className="w-24 h-24 object-cover rounded border"
                            data-testid="img-faction-thumbnail"
                          />
                        ) : (
                          <div
                            className="w-24 h-24 bg-muted rounded border flex items-center justify-center"
                            data-testid="div-empty-thumbnail"
                          >
                            <ImageIcon className="h-8 w-8 text-muted-foreground" />
                          </div>
                        )}
                      </div>

                      {/* Select thumbnail */}
                      <div className="flex-1">
                        <FormControl>
                          <Select
                            value={field.value?.toString() || "none"}
                            onValueChange={(value) => field.onChange(value === "none" ? null : parseInt(value))}
                            data-testid="select-faction-thumbnail"
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select a thumbnail from Faction images" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">No thumbnail</SelectItem>
                              {factionImages.map((image) => (
                                <SelectItem key={image.id} value={image.id!.toString()}>
                                  {image.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormDescription>
                          Select a thumbnail from the Faction category in the Images library.
                          {imagesLoading && (
                            <span className="text-muted-foreground">
                              {" "}Loading images...
                            </span>
                          )}
                          {!imagesLoading && factionImages.length === 0 && (
                            <span className="text-orange-500">
                              {" "}No Faction images available. Upload images in the Images page first.
                            </span>
                          )}
                        </FormDescription>
                        <FormMessage />
                      </div>
                    </div>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/factions")}
              data-testid="button-cancel-faction"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                createFactionMutation.isPending || updateFactionMutation.isPending
              }
              data-testid="button-submit-faction"
            >
              {isEditing ? "Update Faction" : "Create Faction"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
