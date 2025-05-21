import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { NpcForm } from "@/components/npc/NpcForm";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { NpcFormValues } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function NpcEditorPage() {
  const params = useParams();
  const [_, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(!!params.id);

  // Fetch NPC data if editing an existing NPC
  const { data: existingNpc, isLoading: isLoadingNpc } = useQuery({
    queryKey: ["/api/npcs", params.id],
    queryFn: async () => {
      if (!params.id) return null;
      const res = await fetch(`/api/npcs/${params.id}`);
      return res.json();
    },
    enabled: !!params.id,
  });

  // Create NPC mutation
  const createNpcMutation = useMutation({
    mutationFn: async (data: NpcFormValues) => {
      return apiRequest("POST", "/api/npcs", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/npcs"] });
      toast({
        title: "NPC created",
        description: "Your NPC has been created successfully.",
      });
      navigate("/npcs");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "There was a problem creating the NPC. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update NPC mutation
  const updateNpcMutation = useMutation({
    mutationFn: async (data: NpcFormValues) => {
      return apiRequest("PATCH", `/api/npcs/${params.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/npcs"] });
      toast({
        title: "NPC updated",
        description: "Your NPC has been updated successfully.",
      });
      navigate("/npcs");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "There was a problem updating the NPC. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle form submission
  const onSubmit = (data: NpcFormValues) => {
    if (isEditing) {
      updateNpcMutation.mutate(data);
    } else {
      createNpcMutation.mutate(data);
    }
  };

  return (
    <div className="container py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/npcs")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-3xl font-bold">
            {isEditing ? "Edit NPC" : "Create NPC"}
          </h1>
        </div>
      </div>

      {isLoadingNpc && isEditing ? (
        <div className="flex justify-center py-12">
          <p>Loading NPC data...</p>
        </div>
      ) : (
        <NpcForm 
          defaultValues={existingNpc} 
          isEditing={isEditing}
          onSubmit={onSubmit}
          isSubmitting={createNpcMutation.isPending || updateNpcMutation.isPending}
        />
      )}
    </div>
  );
}