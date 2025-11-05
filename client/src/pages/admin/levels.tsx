import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Level } from "@shared/schema";
import { useState } from "react";
import { Loader2, Check, X } from "lucide-react";

export default function LevelsPage() {
  const { toast } = useToast();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState<string>("");

  // Fetch all levels
  const { data: levels = [], isLoading } = useQuery<Level[]>({
    queryKey: ["/api/levels"],
  });

  // Update level mutation
  const updateLevelMutation = useMutation({
    mutationFn: async ({ id, xpNeeded }: { id: number; xpNeeded: number }) => {
      const response = await apiRequest("PATCH", `/api/levels/${id}`, { xpNeeded });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/levels"] });
      toast({
        title: "Level updated",
        description: "XP requirement has been updated successfully.",
      });
      setEditingId(null);
      setEditValue("");
    },
    onError: (error: any) => {
      toast({
        title: "Update failed",
        description: error.message || "Failed to update level. Please check the XP value.",
        variant: "destructive",
      });
    },
  });

  const handleEdit = (level: Level) => {
    setEditingId(level.id);
    setEditValue(level.xpNeeded.toString());
  };

  const handleSave = (id: number) => {
    const xpNeeded = parseInt(editValue);
    if (isNaN(xpNeeded) || xpNeeded < 0) {
      toast({
        title: "Invalid value",
        description: "XP must be a positive number.",
        variant: "destructive",
      });
      return;
    }

    updateLevelMutation.mutate({ id, xpNeeded });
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
        <h1 className="text-3xl font-bold">Level XP Requirements</h1>
        <p className="text-muted-foreground mt-2">
          Manage the XP needed to reach each level. Click the XP value to edit.
        </p>
      </div>

      <Card className="p-6">
        <div className="space-y-1">
          {/* Header */}
          <div className="grid grid-cols-3 gap-4 pb-3 border-b font-semibold">
            <div>Level</div>
            <div>XP Needed</div>
            <div>Actions</div>
          </div>

          {/* Level rows */}
          {levels.map((level) => (
            <div
              key={level.id}
              className="grid grid-cols-3 gap-4 py-3 border-b items-center hover:bg-muted/50"
              data-testid={`level-row-${level.level}`}
            >
              <div className="font-medium" data-testid={`level-number-${level.level}`}>
                Level {level.level}
              </div>

              <div>
                {editingId === level.id ? (
                  <Input
                    type="number"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="w-40"
                    autoFocus
                    data-testid={`input-xp-${level.level}`}
                  />
                ) : (
                  <span
                    className="cursor-pointer hover:text-primary"
                    onClick={() => handleEdit(level)}
                    data-testid={`xp-value-${level.level}`}
                  >
                    {level.xpNeeded.toLocaleString()} XP
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                {editingId === level.id ? (
                  <>
                    <Button
                      size="sm"
                      onClick={() => handleSave(level.id)}
                      disabled={updateLevelMutation.isPending}
                      data-testid={`button-save-${level.level}`}
                    >
                      {updateLevelMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Check className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCancel}
                      disabled={updateLevelMutation.isPending}
                      data-testid={`button-cancel-${level.level}`}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleEdit(level)}
                    data-testid={`button-edit-${level.level}`}
                  >
                    Edit
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="mt-4 text-sm text-muted-foreground">
        <p>
          <strong>Note:</strong> Each level's XP must be greater than the previous level and less than the next level.
        </p>
        <p className="mt-1">
          Default formula: XP = 500 × Level × (Level - 1)
        </p>
      </div>
    </div>
  );
}
