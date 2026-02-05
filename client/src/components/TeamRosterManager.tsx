import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { Position, Character, TeamRoster } from "@shared/schema";
import { Shield, Swords, Target, Crosshair, Heart, UserPlus, Users, User } from "lucide-react";
import CharacterPreviewModal from "@/components/character/CharacterPreviewModal";

interface CharacterScores {
  [characterId: number]: {
    lastScore: number | null;
    seasonTotal: number;
  };
}

interface BattleCounts {
  [characterId: number]: {
    season: number;
    total: number;
  };
}

// Define the position order and slots
const POSITION_ORDER = [
  { slug: "leader", slots: 1, icon: Shield },
  { slug: "tank", slots: 1, icon: Shield },
  { slug: "striker", slots: 1, icon: Swords },
  { slug: "slinger", slots: 1, icon: Crosshair },
  { slug: "support", slots: 1, icon: Heart },
  { slug: "optional", slots: 1, icon: UserPlus },
  { slug: "bench", slots: 2, icon: Users },
];

interface RosterWithCharacter extends TeamRoster {
  character?: Character;
}

export function TeamRosterManager() {
  const { toast } = useToast();
  const [selectedCharacterId, setSelectedCharacterId] = useState<number | null>(null);

  // Fetch active positions
  const { data: positions = [], isLoading: positionsLoading } = useQuery<Position[]>({
    queryKey: ["/api/positions"],
  });

  // Fetch user's current roster
  const { data: roster = [], isLoading: rosterLoading } = useQuery<RosterWithCharacter[]>({
    queryKey: ["/api/team-roster"],
  });

  // Fetch character scores for Last and Season columns
  const { data: characterScores = {} } = useQuery<CharacterScores>({
    queryKey: ["/api/team-roster/character-scores"],
  });

  // Fetch character battle counts for Battles column
  const { data: battleCounts = {} } = useQuery<BattleCounts>({
    queryKey: ["/api/team-roster/battle-counts"],
  });

  // Update roster mutation
  const updateRosterMutation = useMutation({
    mutationFn: async ({
      positionSlug,
      slotIndex,
      characterId,
    }: {
      positionSlug: string;
      slotIndex: number;
      characterId: number | null;
    }) => {
      return await apiRequest("PUT", "/api/team-roster", {
        positionSlug,
        slotIndex,
        characterId,
      });
    },
    onSuccess: () => {
      // Invalidate roster to refresh displayed assignments
      queryClient.invalidateQueries({ queryKey: ["/api/team-roster"] });
      
      // Invalidate character scores to refresh Last/Season columns
      queryClient.invalidateQueries({ queryKey: ["/api/team-roster/character-scores"] });
      
      // Invalidate battle counts to refresh Battles column
      queryClient.invalidateQueries({ queryKey: ["/api/team-roster/battle-counts"] });
      
      // Invalidate all eligible-characters queries so dropdowns refresh
      // This ensures assigned characters disappear and unassigned ones reappear
      queryClient.invalidateQueries({ 
        predicate: (query) => 
          typeof query.queryKey[0] === 'string' && 
          query.queryKey[0].startsWith('/api/team-roster/eligible-characters')
      });
      
      toast({
        title: "Success",
        description: "Team roster updated",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update roster",
        variant: "destructive",
      });
    },
  });

  // Get active positions and order them
  const activePositions = positions.filter((p) => p.active);

  // Build ordered position list with slots
  const orderedPositions = POSITION_ORDER.map((orderItem) => {
    const position = activePositions.find((p) => p.slug === orderItem.slug);
    return position ? { ...orderItem, position } : null;
  }).filter((item): item is NonNullable<typeof item> => item !== null);

  // Get character assigned to a specific position slot
  const getAssignedCharacter = (positionSlug: string, slotIndex: number) => {
    const rosterEntry = roster.find(
      (r) => r.positionSlug === positionSlug && r.slotIndex === slotIndex
    );
    return rosterEntry?.character;
  };

  if (positionsLoading || rosterLoading) {
    return (
      <div className="space-y-4">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 flex-1" />
          </div>
        ))}
      </div>
    );
  }

  if (orderedPositions.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">
          No positions available. Contact an admin to set up team positions.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Column headers */}
      <div className="flex items-center gap-4 text-sm font-medium text-muted-foreground border-b pb-2">
        <div className="w-40">Position</div>
        <div className="w-8" /> {/* Avatar placeholder */}
        <div className="w-72">Name</div>
        <div className="w-14 text-center">Battles</div>
        <div className="w-14 text-center">Total</div>
        <div className="w-12 text-center">Last</div>
        <div className="w-14 text-center">Season</div>
      </div>
      
      {orderedPositions.map(({ slug, slots, position, icon: Icon }, positionIndex) => {
        // Render multiple slots if needed (e.g., 2 bench positions)
        const positionSlots = Array.from({ length: slots }).map((_, slotIndex) => {
          const assignedCharacter = getAssignedCharacter(slug, slotIndex);
          const displayName = slots > 1 ? `${position.name} ${slotIndex + 1}` : position.name;
          const scores = assignedCharacter?.id ? characterScores[assignedCharacter.id] : null;

          return (
            <div key={`${slug}-${slotIndex}`} className="flex items-center gap-4">
              {assignedCharacter ? (
                <button
                  onClick={() => setSelectedCharacterId(assignedCharacter.id)}
                  className="flex items-center gap-2 w-40 hover:text-primary transition-colors text-left"
                >
                  <Icon className="h-5 w-5 text-muted-foreground" />
                  <span className="font-medium">{displayName}</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 w-40">
                  <Icon className="h-5 w-5 text-muted-foreground" />
                  <span className="font-medium">{displayName}</span>
                </div>
              )}
              {assignedCharacter ? (
                <button 
                  onClick={() => setSelectedCharacterId(assignedCharacter.id)}
                  className="hover:ring-2 hover:ring-primary rounded-full transition-all"
                >
                  <Avatar className="h-8 w-8" data-testid={`avatar-${slug}-${slotIndex}`}>
                    <AvatarImage src={assignedCharacter.portrait || undefined} alt={assignedCharacter.name} />
                    <AvatarFallback>
                      <User className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                </button>
              ) : (
                <div className="w-8" />
              )}
              <div className="w-72">
                <PositionCharacterSelect
                  positionSlug={slug}
                  slotIndex={slotIndex}
                  currentCharacterId={assignedCharacter?.id}
                  onValueChange={(characterId) => {
                    updateRosterMutation.mutate({
                      positionSlug: slug,
                      slotIndex,
                      characterId: characterId === null ? null : Number(characterId),
                    });
                  }}
                  disabled={updateRosterMutation.isPending}
                />
              </div>
              <div className="w-14 text-center text-sm" data-testid={`battles-${slug}-${slotIndex}`}>
                {assignedCharacter ? (battleCounts[assignedCharacter.id]?.season ?? 0) : ''}
              </div>
              <div className="w-14 text-center text-sm" data-testid={`total-battles-${slug}-${slotIndex}`}>
                {assignedCharacter ? (battleCounts[assignedCharacter.id]?.total ?? 0) : ''}
              </div>
              <div className="w-12 text-center text-sm" data-testid={`score-last-${slug}-${slotIndex}`}>
                {assignedCharacter ? (scores?.lastScore ?? '-') : ''}
              </div>
              <div className="w-14 text-center text-sm font-medium" data-testid={`score-season-${slug}-${slotIndex}`}>
                {assignedCharacter ? (scores?.seasonTotal ?? 0) : ''}
              </div>
            </div>
          );
        });

        // Add separator after Optional position (before Bench)
        if (slug === "optional") {
          return (
            <div key={`${slug}-group`}>
              {positionSlots}
              <Separator className="my-6" />
            </div>
          );
        }

        return <div key={`${slug}-group`}>{positionSlots}</div>;
      })}

      <CharacterPreviewModal
        characterId={selectedCharacterId}
        isOpen={selectedCharacterId !== null}
        onClose={() => setSelectedCharacterId(null)}
      />
    </div>
  );
}

interface PositionCharacterSelectProps {
  positionSlug: string;
  slotIndex: number;
  currentCharacterId?: number;
  onValueChange: (value: number | null) => void;
  disabled?: boolean;
}

function PositionCharacterSelect({
  positionSlug,
  slotIndex,
  currentCharacterId,
  onValueChange,
  disabled,
}: PositionCharacterSelectProps) {
  // Fetch eligible characters for this position
  // Include slotIndex so backend knows which slot is being edited
  const { data: eligibleCharacters = [], isLoading } = useQuery<Character[]>({
    queryKey: [`/api/team-roster/eligible-characters/${positionSlug}?slotIndex=${slotIndex}`],
  });

  if (isLoading) {
    return <Skeleton className="h-10 w-full" />;
  }

  return (
    <Select
      value={currentCharacterId?.toString() || "empty"}
      onValueChange={(value) => {
        if (value === "empty") {
          onValueChange(null);
        } else {
          onValueChange(parseInt(value));
        }
      }}
      disabled={disabled}
    >
      <SelectTrigger data-testid={`select-character-${positionSlug}`}>
        <SelectValue placeholder="Select a character..." />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="empty" data-testid="option-empty">
          (No character)
        </SelectItem>
        {eligibleCharacters.length === 0 ? (
          <div className="px-2 py-1.5 text-sm text-muted-foreground">
            No eligible characters
          </div>
        ) : (
          eligibleCharacters.map((character) => (
            <SelectItem
              key={character.id}
              value={character.id.toString()}
              data-testid={`option-character-${character.id}`}
            >
              {character.name} (Lvl {character.level} {character.class})
            </SelectItem>
          ))
        )}
      </SelectContent>
    </Select>
  );
}
