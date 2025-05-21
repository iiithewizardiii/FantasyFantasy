import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { PlusCircle, Search } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CLASSES, FACTIONS } from "@/lib/constants";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// NPC interface
interface Npc {
  id: number;
  name: string;
  portrait?: string;
  race: string;
  age: number;
  sex: string;
  class: string;
  faction: string;
  level: number;
  currentHp: number;
  maxHp: number;
}

const DEFAULT_PORTRAIT = "https://images.unsplash.com/photo-1589656966895-2f33e7653819?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=200";

// NPC list component
function NpcList({ npcs, onEdit, onDelete }: { 
  npcs: any[]; 
  onEdit: (id: number) => void; 
  onDelete: (id: number) => void;
}) {
  console.log("NPC List received npcs:", npcs);
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {npcs && npcs.length > 0 ? npcs.map((npc) => (
        <div 
          key={npc.id} 
          className="bg-background/50 border border-primary/20 rounded-lg overflow-hidden hover:border-primary/70 transition cursor-pointer"
          onClick={() => onEdit(npc.id)}
          role="button"
          aria-label={`Edit ${npc.name}`}
        >
          <div className="flex p-3">
            <img 
              className="w-16 h-16 rounded object-cover" 
              src={npc.portrait || DEFAULT_PORTRAIT} 
              alt={`${npc.name} portrait`}
              onError={(e) => {
                (e.target as HTMLImageElement).src = DEFAULT_PORTRAIT;
              }}
            />
            <div className="ml-3">
              <h3 className="text-foreground font-medieval">{npc.name}</h3>
              <div className="flex items-center text-xs text-foreground/80 font-ui">
                <span>{npc.race || "Unknown"}</span>
                <span className="mx-1">•</span>
                <span>{npc.sex || "Male"}</span>
                <span className="mx-1">•</span>
                <span>{npc.class || "Unknown"}</span>
                <span className="mx-1">•</span>
                <span>Lvl {npc.level || 1}</span>
              </div>
              <div className="mt-1">
                <span className="px-2 py-0.5 bg-primary/20 rounded text-primary text-xs font-ui">
                  {npc.faction || "Independent"}
                </span>
              </div>
            </div>
          </div>
          <div className="px-3 pb-3 flex justify-end gap-2">
            <Button 
              variant="ghost" 
              className="p-1.5 text-secondary hover:text-primary transition"
              onClick={(e) => {
                e.stopPropagation(); // Prevent triggering the parent onClick
                onEdit(npc.id);
              }}
            >
              <i className="fas fa-edit"></i>
            </Button>
            <Button 
              variant="ghost" 
              className="p-1.5 text-secondary hover:text-destructive transition"
              onClick={(e) => {
                e.stopPropagation(); // Prevent triggering the parent onClick
                onDelete(npc.id);
              }}
            >
              <i className="fas fa-trash"></i>
            </Button>
          </div>
        </div>
      )) : (
        <p>No NPCs to display</p>
      )}
    </div>
  );
}

export default function NpcsPage() {
  const [_, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedNpcId, setSelectedNpcId] = useState<number | null>(null);

  // Fetch NPCs
  const { data: apiNpcs = [], isLoading } = useQuery({
    queryKey: ['/api/npcs'],
    queryFn: async () => {
      const res = await fetch('/api/npcs');
      if (!res.ok) {
        if (res.status === 404) {
          return []; // Return empty array if endpoint not found
        }
        throw new Error("Failed to fetch NPCs");
      }
      const data = await res.json();
      return data;
    },
    staleTime: 60000, // 1 minute
  });
  
  // Just use the NPCs from the API
  const npcs = apiNpcs;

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
      (npc.race && npc.race.toLowerCase().includes(query)) ||
      (npc.class && npc.class.toLowerCase().includes(query)) ||
      (npc.faction && npc.faction.toLowerCase().includes(query))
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