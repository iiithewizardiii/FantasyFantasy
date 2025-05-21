import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle, Search, Trash2 } from "lucide-react";
import { NpcList } from "@/components/npc/NpcList";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function NpcsPage() {
  const [_, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedNpcId, setSelectedNpcId] = useState<number | null>(null);

  // Fetch NPCs
  const { data: npcs = [], isLoading } = useQuery({
    queryKey: ['/api/npcs'],
    queryFn: async () => {
      const res = await fetch('/api/npcs');
      return res.json();
    },
    staleTime: 60000, // 1 minute
  });

  // Delete NPC mutation
  const deleteNpcMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/npcs/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/npcs'] });
      toast({
        title: "NPC deleted",
        description: "The NPC has been deleted successfully.",
      });
      setSelectedNpcId(null);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "There was a problem deleting the NPC. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle create new NPC
  const handleCreateClick = () => {
    navigate("/npc-editor");
  };

  // Handle edit NPC
  const handleEditClick = (id: number) => {
    navigate(`/npc-editor/${id}`);
  };

  // Handle delete NPC
  const handleDeleteClick = (id: number) => {
    setSelectedNpcId(id);
  };

  // Confirm delete NPC
  const confirmDelete = () => {
    if (selectedNpcId) {
      deleteNpcMutation.mutate(selectedNpcId);
    }
  };

  // Filter NPCs based on search query
  const filteredNpcs = npcs.filter((npc: any) => {
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    return (
      npc.name.toLowerCase().includes(query) ||
      npc.race.toLowerCase().includes(query) ||
      npc.class.toLowerCase().includes(query) ||
      npc.faction.toLowerCase().includes(query)
    );
  });

  return (
    <div className="container py-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">NPCs</h1>
        <Button onClick={handleCreateClick}>
          <PlusCircle className="mr-2 h-4 w-4" /> New NPC
        </Button>
      </div>

      <div className="flex items-center space-x-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search NPCs..."
            className="pl-8"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <p>Loading NPCs...</p>
        </div>
      ) : filteredNpcs.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center">
            <p className="text-muted-foreground">
              {searchQuery
                ? "No NPCs match your search."
                : "No NPCs found. Create your first NPC to get started."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <NpcList 
          npcs={filteredNpcs} 
          onEdit={handleEditClick} 
          onDelete={handleDeleteClick} 
        />
      )}

      <AlertDialog open={!!selectedNpcId} onOpenChange={(open) => !open && setSelectedNpcId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete NPC</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this NPC? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}