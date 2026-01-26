import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowUpDown, ArrowUp, ArrowDown, Users } from "lucide-react";
import CharacterPreviewModal from "@/components/character/CharacterPreviewModal";

type CharacterPublic = {
  id: number;
  name: string;
  portrait: string;
  class: string;
  faction: string;
  position: string;
  positionSlug: string;
  battles: number;
  moments: number;
  lastScore: number;
  seasonScore: number;
  posRank: number;
};

type SortField = 'name' | 'position' | 'posRank' | 'battles' | 'moments' | 'lastScore' | 'seasonScore';
type SortDirection = 'asc' | 'desc';

const POSITION_FILTERS = [
  { slug: 'all', label: 'All Positions' },
  { slug: 'tank', label: 'Tank' },
  { slug: 'striker', label: 'Striker' },
  { slug: 'slinger', label: 'Slinger' },
  { slug: 'support', label: 'Support' },
];

export default function CharactersListPage() {
  const [positionFilter, setPositionFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<SortField>('seasonScore');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [selectedCharacterId, setSelectedCharacterId] = useState<number | null>(null);

  const { data: characters = [], isLoading } = useQuery<CharacterPublic[]>({
    queryKey: ['/api/characters-public'],
    staleTime: 30000,
  });

  const filteredAndSortedCharacters = useMemo(() => {
    let filtered = [...characters];
    
    if (positionFilter !== 'all') {
      filtered = characters.filter(c => c.positionSlug === positionFilter);
    }
    
    filtered.sort((a, b) => {
      let aVal: string | number;
      let bVal: string | number;
      
      switch (sortField) {
        case 'name':
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
          break;
        case 'position':
          aVal = a.position.toLowerCase();
          bVal = b.position.toLowerCase();
          break;
        case 'posRank':
          aVal = a.posRank;
          bVal = b.posRank;
          break;
        case 'battles':
          aVal = a.battles;
          bVal = b.battles;
          break;
        case 'moments':
          aVal = a.moments;
          bVal = b.moments;
          break;
        case 'lastScore':
          aVal = a.lastScore;
          bVal = b.lastScore;
          break;
        case 'seasonScore':
          aVal = a.seasonScore;
          bVal = b.seasonScore;
          break;
        default:
          return 0;
      }
      
      if (typeof aVal === 'string') {
        const comparison = aVal.localeCompare(bVal as string);
        return sortDirection === 'asc' ? comparison : -comparison;
      }
      
      return sortDirection === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
    });
    
    return filtered;
  }, [characters, positionFilter, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-4 w-4 ml-1 opacity-50" />;
    }
    return sortDirection === 'asc' 
      ? <ArrowUp className="h-4 w-4 ml-1" />
      : <ArrowDown className="h-4 w-4 ml-1" />;
  };

  const SortableHeader = ({ field, children, className = '' }: { field: SortField; children: React.ReactNode; className?: string }) => (
    <button
      onClick={() => handleSort(field)}
      className={`flex items-center hover:text-primary transition-colors ${className}`}
    >
      {children}
      <SortIcon field={field} />
    </button>
  );

  if (isLoading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-pulse text-xl text-foreground/60 font-medieval">Loading characters...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <Users className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-medieval text-secondary">Characters</h1>
        </div>
        
        <Select value={positionFilter} onValueChange={setPositionFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by Position" />
          </SelectTrigger>
          <SelectContent>
            {POSITION_FILTERS.map(pos => (
              <SelectItem key={pos.slug} value={pos.slug}>
                {pos.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-ui">
            {filteredAndSortedCharacters.length} Character{filteredAndSortedCharacters.length !== 1 ? 's' : ''}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border text-left text-sm font-ui text-muted-foreground">
                  <th className="pb-3 pr-4 w-16"></th>
                  <th className="pb-3 pr-4">
                    <SortableHeader field="name">Name</SortableHeader>
                  </th>
                  <th className="pb-3 pr-4">
                    <SortableHeader field="position">Position</SortableHeader>
                  </th>
                  <th className="pb-3 pr-4 text-center">
                    <SortableHeader field="posRank" className="justify-center">Pos Rank</SortableHeader>
                  </th>
                  <th className="pb-3 pr-4 text-center">
                    <SortableHeader field="battles" className="justify-center">Battles</SortableHeader>
                  </th>
                  <th className="pb-3 pr-4 text-center">
                    <SortableHeader field="moments" className="justify-center">Moments</SortableHeader>
                  </th>
                  <th className="pb-3 pr-4 text-center">
                    <SortableHeader field="lastScore" className="justify-center">Last</SortableHeader>
                  </th>
                  <th className="pb-3 text-center">
                    <SortableHeader field="seasonScore" className="justify-center">Season</SortableHeader>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredAndSortedCharacters.map((character, index) => (
                  <tr 
                    key={character.id} 
                    className={`border-b border-border/50 hover:bg-muted/50 transition-colors ${index % 2 === 0 ? 'bg-background' : 'bg-muted/20'}`}
                  >
                    <td className="py-3 pr-4">
                      <img 
                        src={character.portrait || 'https://images.unsplash.com/photo-1589656966895-2f33e7653819?ixlib=rb-4.0.3&auto=format&fit=crop&w=100&h=100'} 
                        alt={character.name}
                        className="w-12 h-12 rounded-full object-cover border-2 border-primary/30"
                      />
                    </td>
                    <td className="py-3 pr-4">
                      <button 
                        onClick={() => setSelectedCharacterId(character.id)}
                        className="text-left hover:text-primary transition-colors"
                      >
                        <div className="font-medieval text-foreground hover:text-primary">{character.name}</div>
                        <div className="text-xs text-muted-foreground">{character.class} • {character.faction}</div>
                      </button>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="px-2 py-1 bg-primary/10 text-primary text-sm rounded">
                        {character.position || 'Unassigned'}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-center font-ui">
                      {character.posRank > 0 ? `#${character.posRank}` : '-'}
                    </td>
                    <td className="py-3 pr-4 text-center font-ui">
                      {character.battles}
                    </td>
                    <td className="py-3 pr-4 text-center font-ui">
                      {character.moments}
                    </td>
                    <td className="py-3 pr-4 text-center font-ui">
                      <span className={character.lastScore > 0 ? 'text-green-600' : character.lastScore < 0 ? 'text-red-600' : ''}>
                        {character.lastScore > 0 ? '+' : ''}{character.lastScore}
                      </span>
                    </td>
                    <td className="py-3 text-center font-ui font-semibold">
                      <span className={character.seasonScore > 0 ? 'text-primary' : ''}>
                        {character.seasonScore}
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredAndSortedCharacters.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-muted-foreground">
                      No characters found matching the filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <CharacterPreviewModal
        characterId={selectedCharacterId}
        isOpen={selectedCharacterId !== null}
        onClose={() => setSelectedCharacterId(null)}
      />
    </div>
  );
}
