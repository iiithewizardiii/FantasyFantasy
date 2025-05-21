import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { type Npc } from "@shared/schema";
import { 
  Search, 
  Plus, 
  Pencil, 
  Trash2, 
  ArrowUpDown,
  UserIcon
} from "lucide-react";
import { truncateText, calculateHpPercentage } from "@/lib/utils";
import { NpcList } from "@/components/npc/NpcList";

export default function NpcsPage() {
  const [_, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  
  // Fetch NPCs
  const { data: npcs = [], isLoading } = useQuery({
    queryKey: ["/api/npcs"],
    queryFn: async () => {
      const res = await fetch("/api/npcs");
      return res.json();
    }
  });

  // Delete NPC mutation
  const deleteNpcMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/npcs/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/npcs"] });
      toast({
        title: "NPC deleted",
        description: "The NPC has been deleted successfully."
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "There was a problem deleting the NPC. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Handle delete button click
  const handleDeleteClick = (npc: Npc) => {
    if (window.confirm(`Are you sure you want to delete the NPC "${npc.name}"?`)) {
      deleteNpcMutation.mutate(npc.id);
    }
  };

  // Handle search input change
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  // Filter NPCs by search query
  const filteredNpcs = npcs.filter((npc: Npc) => {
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
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">NPCs</h1>
        <Button onClick={() => navigate("/npc-editor")}>
          <Plus className="mr-2 h-4 w-4" /> New NPC
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search NPCs..."
          className="pl-10"
          value={searchQuery}
          onChange={handleSearchChange}
        />
      </div>

      {isLoading ? (
        <div className="text-center py-8">
          <p>Loading NPCs...</p>
        </div>
      ) : filteredNpcs.length > 0 ? (
        <NpcList npcs={filteredNpcs} onDeleteClick={handleDeleteClick} />
      ) : (
        <Card>
          <CardContent className="py-10 text-center">
            <UserIcon className="h-12 w-12 mx-auto text-muted-foreground" />
            <p className="mt-4 text-lg font-medium">No NPCs Found</p>
            <p className="text-muted-foreground mb-6">
              {searchQuery ? 
                "No NPCs match your search criteria." : 
                "You haven't created any NPCs yet."}
            </p>
            <Button onClick={() => navigate("/npc-editor")}>
              <Plus className="mr-2 h-4 w-4" /> Create a New NPC
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}