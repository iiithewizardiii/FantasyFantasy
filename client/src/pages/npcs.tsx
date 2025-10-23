import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CLASSES, FACTIONS } from "@/lib/constants";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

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
  npcs: Npc[]; 
  onEdit: (id: number) => void; 
  onDelete: (npc: Npc) => void;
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
              <div className="flex items-center gap-2 mt-1">
                <span className="px-2 py-0.5 bg-primary/20 rounded text-primary text-xs font-ui">
                  {npc.faction || "Independent"}
                </span>
                <span className="px-2 py-0.5 bg-red-500/20 rounded text-red-500 text-xs font-ui" data-testid={`npc-hp-${npc.id}`}>
                  HP: {npc.currentHp || 0}/{npc.maxHp || 0}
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
                onDelete(npc);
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
  const [classFilter, setClassFilter] = useState("");
  const [factionFilter, setFactionFilter] = useState("");
  const [sexFilter, setSexFilter] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [npcToDelete, setNpcToDelete] = useState<Npc | null>(null);

  // Fetch NPCs
  const { data: npcs = [], isLoading, isError } = useQuery<Npc[]>({
    queryKey: ['/api/npcs'],
    staleTime: 60000, // 1 minute
  });

  // Handle delete NPC
  const handleDeleteClick = (npc: Npc) => {
    setNpcToDelete(npc);
    setDeleteDialogOpen(true);
  };

  // Confirm delete NPC
  const confirmDelete = async () => {
    if (npcToDelete) {
      try {
        await apiRequest("DELETE", `/api/npcs/${npcToDelete.id}`, undefined);
        
        // Refresh data
        queryClient.invalidateQueries({ queryKey: ['/api/npcs'] });
        
        toast({
          title: "NPC Deleted",
          description: `${npcToDelete.name} has been deleted successfully.`,
        });
      } catch (error) {
        toast({
          title: "Error",
          description: `Failed to delete NPC: ${error instanceof Error ? error.message : "Unknown error"}`,
          variant: "destructive",
        });
      }
      setDeleteDialogOpen(false);
      setNpcToDelete(null);
    }
  };

  // Filter and sort NPCs
  const filteredNpcs = npcs
    .filter((npc) => {
      const matchesSearch = 
        npc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (npc.race && npc.race.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (npc.class && npc.class.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (npc.sex && npc.sex.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesClass = classFilter && classFilter !== "all" ? npc.class === classFilter : true;
      const matchesFaction = factionFilter && factionFilter !== "all" ? npc.faction === factionFilter : true;
      const matchesSex = sexFilter && sexFilter !== "all" ? (npc.sex || "Male") === sexFilter : true;
      
      return matchesSearch && matchesClass && matchesFaction && matchesSex;
    })
    .sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "level") return b.level - a.level;
      return 0;
    });

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-medieval text-secondary">NPCs</h1>
        <Button 
          className="bg-primary text-primary-foreground hover:bg-primary/80 transition"
          onClick={() => navigate("/npc-editor")}
        >
          <i className="fas fa-plus mr-2"></i> Create NPC
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="p-4 mb-6 border-b border-primary/30">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-grow">
            <Input 
              type="text" 
              placeholder="Search NPCs..." 
              className="w-full pl-10 pr-4 py-2 rounded fantasy-input font-ui"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-foreground/60"></i>
          </div>
          <div className="flex gap-3 flex-wrap md:flex-nowrap">
            <Select value={classFilter} onValueChange={setClassFilter}>
              <SelectTrigger className="px-3 py-2 rounded fantasy-input fantasy-select font-ui min-w-[120px]">
                <SelectValue placeholder="All Classes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classes</SelectItem>
                {CLASSES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={factionFilter} onValueChange={setFactionFilter}>
              <SelectTrigger className="px-3 py-2 rounded fantasy-input fantasy-select font-ui min-w-[120px]">
                <SelectValue placeholder="All Factions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Factions</SelectItem>
                {FACTIONS.map((f) => (
                  <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={sexFilter} onValueChange={setSexFilter}>
              <SelectTrigger className="px-3 py-2 rounded fantasy-input fantasy-select font-ui min-w-[120px]">
                <SelectValue placeholder="All Sexes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sexes</SelectItem>
                <SelectItem value="Male">Male</SelectItem>
                <SelectItem value="Female">Female</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="px-3 py-2 rounded fantasy-input fantasy-select font-ui min-w-[120px]">
                <SelectValue placeholder="Sort by Name" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">Sort by Name</SelectItem>
                <SelectItem value="level">Sort by Level</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="p-6 text-center">
          <div className="animate-pulse text-xl text-foreground/60 font-medieval">Loading NPCs...</div>
        </div>
      ) : isError ? (
        <div className="p-6 text-center">
          <div className="text-xl text-destructive font-medieval">Error loading NPCs</div>
          <p className="text-foreground/60 mt-2">Please try again later</p>
        </div>
      ) : filteredNpcs.length === 0 ? (
        <div className="p-6 text-center border border-dashed border-primary/30 rounded-lg">
          <div className="text-xl text-foreground/60 font-medieval mb-4">No NPCs found</div>
          <p className="text-foreground/60 mb-4">No NPCs match your search criteria.</p>
          <Button onClick={() => navigate("/npc-editor")} className="bg-primary text-primary-foreground">
            <i className="fas fa-plus mr-2"></i>Create New NPC
          </Button>
        </div>
      ) : (
        <NpcList 
          npcs={filteredNpcs} 
          onEdit={(id) => navigate(`/npc-editor/${id}`)} 
          onDelete={(npc) => handleDeleteClick(npc)} 
        />
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete NPC</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {npcToDelete?.name}? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}