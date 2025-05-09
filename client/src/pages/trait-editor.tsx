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
import { ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { traitSchema, type TraitFormValues } from "@shared/schema";

export default function TraitEditorPage() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const isEditing = Boolean(params.id);

  // Set up the form
  const form = useForm<TraitFormValues>({
    resolver: zodResolver(traitSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  // Fetch existing trait if editing
  const { data: existingTrait, isLoading: isLoadingTrait } = useQuery({
    queryKey: ["/api/traits", params.id],
    queryFn: async () => {
      if (!params.id) return null;
      console.log(`Fetching trait with ID: ${params.id}`);
      const response = await fetch(`/api/traits/${params.id}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch trait with ID ${params.id}`);
      }
      return response.json();
    },
    enabled: isEditing,
  });

  // Set form values when editing an existing trait
  useEffect(() => {
    if (isEditing && existingTrait) {
      console.log('Setting form data for existing trait:', existingTrait);
      
      const formData = {
        id: existingTrait.id,
        name: existingTrait.name || '',
        description: existingTrait.description || '',
      };
      
      console.log('Final form data being set:', formData);
      form.reset(formData);
    }
  }, [isEditing, existingTrait, form]);

  // Create trait mutation
  const createTraitMutation = useMutation({
    mutationFn: async (data: TraitFormValues) => {
      const response = await apiRequest("POST", "/api/traits", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/traits"] });
      toast({
        title: "Trait created",
        description: "Your new trait has been created successfully.",
      });
      navigate("/traits");
    },
    onError: (error) => {
      console.error("Error creating trait:", error);
      toast({
        title: "Error",
        description: "There was a problem creating the trait. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update trait mutation
  const updateTraitMutation = useMutation({
    mutationFn: async (data: TraitFormValues) => {
      await apiRequest("PATCH", `/api/traits/${params.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/traits"] });
      toast({
        title: "Trait updated",
        description: "Your trait has been updated successfully.",
      });
      navigate("/traits");
    },
    onError: (error) => {
      console.error("Error updating trait:", error);
      toast({
        title: "Error",
        description: "There was a problem updating the trait. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle form submission
  const onSubmit = (data: TraitFormValues) => {
    if (isEditing) {
      updateTraitMutation.mutate(data);
    } else {
      createTraitMutation.mutate(data);
    }
  };

  if (isEditing && isLoadingTrait) {
    return (
      <div className="text-center py-10">
        <p className="text-muted-foreground">Loading trait...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/traits")}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Traits
        </Button>
        <h1 className="text-3xl font-bold tracking-tight">
          {isEditing ? "Edit Trait" : "Create Trait"}
        </h1>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Trait Information</CardTitle>
              <CardDescription>
                Basic information about this trait.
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
                        placeholder="Enter trait name"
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
                        placeholder="Describe what this trait represents"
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
                <div>
                  <FormLabel>Rules (Game)</FormLabel>
                  <div className="p-3 border rounded-md mt-2 text-muted-foreground text-center">
                    Coming Soon
                  </div>
                </div>
                
                <div>
                  <FormLabel>Rules (Interact)</FormLabel>
                  <div className="p-3 border rounded-md mt-2 text-muted-foreground text-center">
                    Coming Soon
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/traits")}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                createTraitMutation.isPending || updateTraitMutation.isPending
              }
            >
              {isEditing ? "Update Trait" : "Create Trait"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}