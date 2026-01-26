import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { CharacterForm } from "@/components/character/CharacterForm";
import { Character } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";

export default function CharacterEditorPage() {
  const params = useParams<{ id: string }>();
  const isEditing = Boolean(params?.id);
  const [location] = useLocation();
  const { isAdmin } = useAuth();
  
  const { data: character, isLoading, isError } = useQuery<Character>({
    queryKey: [isEditing ? `/api/characters/${params.id}` : null],
    enabled: isEditing,
    // Add logging and data preprocessing
    select: (data) => {
      console.log('Character loaded from API:', data);
      console.log('Abilities in loaded character:', data.abilities);
      
      // Ensure abilities is an array of strings
      const processedData = {
        ...data,
        abilities: Array.isArray(data.abilities) 
          ? data.abilities.map(String) 
          : [],
        traits: Array.isArray(data.traits) 
          ? data.traits.map(String) 
          : []
      };
      
      console.log('Processed character abilities:', processedData.abilities);
      return processedData;
    }
  });

  // Character is already processed in the query select function
  const processedCharacter = character;

  const title = isEditing ? "Edit Character" : "Create New Character";

  if (isEditing && isLoading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-pulse text-xl text-foreground/60 font-medieval">Loading character data...</div>
      </div>
    );
  }

  if (isEditing && isError) {
    return (
      <div className="p-8 text-center">
        <div className="text-xl text-destructive font-medieval mb-4">Error loading character</div>
        <p className="text-foreground/60 mb-6">This character may not exist or there was an error fetching the data.</p>
        {isAdmin ? (
          <Link href="/characters-admin">
            <Button>Return to CharactersAdmin</Button>
          </Link>
        ) : (
          <Button onClick={() => window.history.back()}>Go Back</Button>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        {isAdmin ? (
          <Link href="/characters-admin">
            <Button variant="outline" className="border-secondary text-secondary hover:bg-secondary/10">
              <i className="fas fa-arrow-left mr-2"></i> Back to CharactersAdmin
            </Button>
          </Link>
        ) : (
          <Button 
            variant="outline" 
            className="border-secondary text-secondary hover:bg-secondary/10"
            onClick={() => window.history.back()}
            data-testid="button-back"
          >
            <i className="fas fa-arrow-left mr-2"></i> Back
          </Button>
        )}
        <div className="flex-1">
          <h1 className="text-3xl font-medieval text-secondary">{title}</h1>
          {/* Show creator username for player-created characters (admin view only) */}
          {isAdmin && isEditing && (character as any)?.createdByUsername && (
            <p className="text-sm text-foreground/60 mt-1">
              <i className="fas fa-user mr-1"></i>
              Created by: {(character as any).createdByUsername}
            </p>
          )}
        </div>
      </div>
      
      <CharacterForm 
        defaultValues={processedCharacter as any} 
        isEditing={isEditing} 
      />
    </div>
  );
}
