import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Character, AuthUser, Season, SeasonCharacterScore } from "@shared/schema";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { CLASSES, FACTIONS } from "@/lib/constants";
import { apiRequest, queryClient, refreshCharacterData } from "@/lib/queryClient";
import { Link, useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Trophy } from "lucide-react";

const DEFAULT_PORTRAIT = "https://images.unsplash.com/photo-1589656966895-2f33e7653819?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=200";

interface CharacterListProps {
  filterByType?: "admin" | "player";
}

export function CharacterList({ filterByType }: CharacterListProps = {}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [factionFilter, setFactionFilter] = useState("");
  const [sexFilter, setSexFilter] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [characterToDelete, setCharacterToDelete] = useState<Character | null>(null);
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const { data: user } = useQuery<AuthUser>({
    queryKey: ["/api/auth/session"],
  });

  const { data: characters = [], isLoading, isError } = useQuery<Character[]>({
    queryKey: ["/api/characters"],
  });

  const { data: activeSeason } = useQuery<Season>({
    queryKey: ["/api/seasons/active"],
  });

  const { data: characterScores = [] } = useQuery<SeasonCharacterScore[]>({
    queryKey: [`/api/seasons/${activeSeason?.id}/leaderboard/characters`],
    enabled: !!activeSeason?.id,
  });

  const getCharacterPoints = (characterId: number): number => {
    const score = characterScores.find((s: any) => s.characterId === characterId);
    return score?.totalPoints ?? 0;
  };

  const handleDeleteClick = (character: Character) => {
    setCharacterToDelete(character);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (characterToDelete) {
      try {
        await apiRequest("DELETE", `/api/characters/${characterToDelete.id}`, undefined);
        
        // Use our helper to refresh characters data
        await refreshCharacterData();
        
        toast({
          title: "Character Deleted",
          description: `${characterToDelete.name} has been deleted successfully.`,
        });
      } catch (error) {
        toast({
          title: "Error",
          description: `Failed to delete character: ${error instanceof Error ? error.message : "Unknown error"}`,
          variant: "destructive",
        });
      }
      setDeleteDialogOpen(false);
      setCharacterToDelete(null);
    }
  };

  // Filter and sort characters
  const filteredCharacters = characters
    .filter((character) => {
      // Filter by character type (admin vs player)
      if (filterByType) {
        const characterType = (character as any).characterType || 'player'; // Default to player if not set
        if (filterByType !== characterType) return false;
      }
      
      const matchesSearch = 
        character.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        character.race.toLowerCase().includes(searchQuery.toLowerCase()) ||
        character.class.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (character.sex && character.sex.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesClass = classFilter && classFilter !== "all" ? character.class === classFilter : true;
      const matchesFaction = factionFilter && factionFilter !== "all" ? character.faction === factionFilter : true;
      const matchesSex = sexFilter && sexFilter !== "all" ? (character.sex || "Male") === sexFilter : true;
      
      return matchesSearch && matchesClass && matchesFaction && matchesSex;
    })
    .sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "level") return b.level - a.level;
      return 0;
    });

  if (isLoading) {
    return (
      <div className="p-6 text-center">
        <div className="animate-pulse text-xl text-foreground/60 font-medieval">Loading characters...</div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-6 text-center">
        <div className="text-xl text-destructive font-medieval">Error loading characters</div>
        <p className="text-foreground/60 mt-2">Please try again later</p>
      </div>
    );
  }

  return (
    <div>
      {/* Search and Filters */}
      <div className="p-4 mb-6 border-b border-primary/30">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-grow">
            <Input 
              type="text" 
              placeholder="Search characters..." 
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
      
      {/* Character Grid */}
      {filteredCharacters.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCharacters.map((character) => (
            <div 
              key={character.id} 
              className="bg-background/50 border border-primary/20 rounded-lg overflow-hidden hover:border-primary/70 transition cursor-pointer"
              onClick={() => navigate(`/characters/${character.id}`)}
              role="button"
              aria-label={`Edit ${character.name}`}
            >
              <div className="flex p-3">
                <img 
                  className="w-16 h-16 rounded object-cover" 
                  src={character.portrait || DEFAULT_PORTRAIT} 
                  alt={`${character.name} portrait`}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = DEFAULT_PORTRAIT;
                  }}
                />
                <div className="ml-3">
                  <h3 className="text-foreground font-medieval">{character.name}</h3>
                  <div className="flex items-center text-xs text-foreground/80 font-ui">
                    <span>{character.race}</span>
                    <span className="mx-1">•</span>
                    <span>{character.sex || "Male"}</span>
                    <span className="mx-1">•</span>
                    <span>{character.class}</span>
                    <span className="mx-1">•</span>
                    <span>Lvl {character.level}</span>
                  </div>
                  <div className="mt-1 flex gap-2 flex-wrap items-center">
                    <span className="px-2 py-0.5 bg-primary/20 rounded text-primary text-xs font-ui">
                      {character.faction}
                    </span>
                    {/* Character type badge */}
                    {(character as any).characterType && (
                      <span className={`px-2 py-0.5 rounded text-xs font-ui ${
                        (character as any).characterType === 'admin' 
                          ? 'bg-purple-500/20 text-purple-500' 
                          : 'bg-blue-500/20 text-blue-500'
                      }`} data-testid={`badge-character-type-${character.id}`}>
                        {(character as any).characterType === 'admin' ? 'Admin Character' : 'Player Character'}
                      </span>
                    )}
                    {/* Season points */}
                    {activeSeason && (
                      <span className="px-2 py-0.5 bg-amber-500/20 rounded text-amber-400 text-xs font-ui flex items-center gap-1">
                        <Trophy className="w-3 h-3" />
                        {getCharacterPoints(character.id)} pts
                      </span>
                    )}
                  </div>
                  {/* Show creator username for player-created characters (admin view only) */}
                  {user?.role === 'admin' && (character as any).createdByUsername && (
                    <div className="mt-1">
                      <span className="text-xs text-foreground/60 font-ui">
                        <i className="fas fa-user mr-1"></i>
                        {(character as any).createdByUsername}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <div className="px-3 pb-3 flex justify-end gap-2">
                <Button 
                  variant="ghost" 
                  className="p-1.5 text-secondary hover:text-primary transition"
                  onClick={(e) => {
                    e.stopPropagation(); // Prevent triggering the parent onClick
                    navigate(`/characters/${character.id}`);
                  }}
                >
                  <i className="fas fa-edit"></i>
                </Button>
                <Button 
                  variant="ghost" 
                  className="p-1.5 text-secondary hover:text-destructive transition"
                  onClick={(e) => {
                    e.stopPropagation(); // Prevent triggering the parent onClick
                    handleDeleteClick(character);
                  }}
                >
                  <i className="fas fa-trash"></i>
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-6 text-center border border-dashed border-primary/30 rounded-lg">
          <div className="text-xl text-foreground/60 font-medieval mb-4">No characters found</div>
          <p className="text-foreground/60 mb-4">No characters match your search criteria.</p>
          <Button onClick={() => navigate("/characters/new")} className="bg-primary text-primary-foreground">
            <i className="fas fa-plus mr-2"></i>Create New Character
          </Button>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Character</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {characterToDelete?.name}? This action cannot be undone.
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
