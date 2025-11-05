import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Npc } from "@shared/schema";
import { useState, useMemo } from "react";
import { Loader2, Check, X, Pencil } from "lucide-react";

export function AdminNpcs() {
  const { toast } = useToast();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState<string>("");

  // Fetch all NPCs
  const { data: npcsData = [], isLoading } = useQuery<Npc[]>({
    queryKey: ["/api/npcs"],
  });

  // Sort NPCs alphabetically by name
  const npcs = useMemo(() => {
    return [...npcsData].sort((a, b) => a.name.localeCompare(b.name));
  }, [npcsData]);

  // Update NPC mutation
  const updateNpcMutation = useMutation({
    mutationFn: async ({ id, xpReward }: { id: number; xpReward: number }) => {
      const response = await apiRequest("PATCH", `/api/npcs/${id}`, { xpReward });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/npcs"] });
      toast({
        title: "NPC updated",
        description: "XP reward has been updated successfully.",
      });
      setEditingId(null);
      setEditValue("");
    },
    onError: (error: any) => {
      toast({
        title: "Update failed",
        description: error.message || "Failed to update NPC. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleEdit = (npc: Npc) => {
    setEditingId(npc.id);
    setEditValue(npc.xpReward?.toString() || "1");
  };

  const handleSave = (id: number) => {
    const xpReward = parseInt(editValue);
    if (isNaN(xpReward) || xpReward < 0) {
      toast({
        title: "Invalid value",
        description: "XP reward must be a positive number.",
        variant: "destructive",
      });
      return;
    }

    updateNpcMutation.mutate({ id, xpReward });
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditValue("");
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">NPC XP Rewards</h1>
        <p className="text-muted-foreground mt-2">
          Manage the XP awarded when each NPC is defeated. Click the XP value to edit.
        </p>
      </div>

      {npcs.length === 0 ? (
        <Card className="p-6">
          <p className="text-center text-muted-foreground">
            No NPCs found. Create NPCs to manage their XP rewards.
          </p>
        </Card>
      ) : (
        <Card className="p-6">
          <div className="space-y-1">
            {/* Header */}
            <div className="grid grid-cols-4 gap-4 pb-3 border-b font-semibold">
              <div>Name</div>
              <div>Class</div>
              <div>Level</div>
              <div>XP Reward</div>
            </div>

            {/* NPC rows */}
            {npcs.map((npc) => (
              <div
                key={npc.id}
                className="grid grid-cols-4 gap-4 py-3 border-b items-center hover:bg-muted/50"
                data-testid={`npc-row-${npc.id}`}
              >
                <div className="font-medium" data-testid={`npc-name-${npc.id}`}>
                  {npc.name}
                </div>

                <div className="text-muted-foreground" data-testid={`npc-class-${npc.id}`}>
                  {npc.class}
                </div>

                <div className="text-muted-foreground" data-testid={`npc-level-${npc.id}`}>
                  {npc.level}
                </div>

                <div className="flex gap-2 items-center">
                  {editingId === npc.id ? (
                    <>
                      <Input
                        type="number"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        className="w-24"
                        autoFocus
                        data-testid={`input-xp-${npc.id}`}
                      />
                      <Button
                        size="sm"
                        onClick={() => handleSave(npc.id)}
                        disabled={updateNpcMutation.isPending}
                        data-testid={`button-save-${npc.id}`}
                      >
                        {updateNpcMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Check className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleCancel}
                        disabled={updateNpcMutation.isPending}
                        data-testid={`button-cancel-${npc.id}`}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </>
                  ) : (
                    <>
                      <span
                        className="cursor-pointer hover:text-primary"
                        onClick={() => handleEdit(npc)}
                        data-testid={`xp-value-${npc.id}`}
                      >
                        {npc.xpReward || 1} XP
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleEdit(npc)}
                        data-testid={`button-edit-${npc.id}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="mt-4 text-sm text-muted-foreground">
        <p>
          <strong>Note:</strong> The XP reward is granted to players when they defeat this NPC in combat.
        </p>
      </div>
    </div>
  );
}
