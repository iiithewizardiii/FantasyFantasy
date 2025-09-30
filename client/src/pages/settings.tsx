import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Loader2, Bot, User } from "lucide-react";

interface OpenAIAssistant {
  id: string;
  name: string;
  model: string;
  instructions?: string;
}

interface CharacterAssistantMapping {
  characterId: number;
  assistantId: string | null;
}

export default function SettingsPage() {
  const { toast } = useToast();

  // Fetch all characters
  const { data: characters = [], isLoading: loadingCharacters } = useQuery({
    queryKey: ["/api/characters"],
  });

  // Fetch available OpenAI Assistants
  const { data: assistants = [], isLoading: loadingAssistants } = useQuery<OpenAIAssistant[]>({
    queryKey: ["/api/openai/assistants"],
  });

  // Fetch current character-assistant mappings
  const { data: mappings = [], isLoading: loadingMappings } = useQuery<CharacterAssistantMapping[]>({
    queryKey: ["/api/character-assistants"],
  });

  // Mutation to update character-assistant mapping
  const updateMapping = useMutation({
    mutationFn: async ({ characterId, assistantId }: { characterId: number; assistantId: string | null }) => {
      await apiRequest("POST", "/api/character-assistants", { characterId, assistantId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/character-assistants"] });
      toast({
        title: "Success",
        description: "Character assistant mapping updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update character assistant mapping",
        variant: "destructive",
      });
    },
  });

  const getAssistantForCharacter = (characterId: number): string | null => {
    const mapping = mappings.find(m => m.characterId === characterId);
    return mapping?.assistantId || null;
  };

  const handleAssistantChange = (characterId: number, assistantId: string) => {
    const value = assistantId === "none" ? null : assistantId;
    updateMapping.mutate({ characterId, assistantId: value });
  };

  const isLoading = loadingCharacters || loadingAssistants || loadingMappings;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-medieval text-secondary mb-2">Settings</h1>
        <p className="text-muted-foreground">Configure your application settings</p>
      </div>

      {/* OpenAI Assistant Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-primary" />
            OpenAI Assistant Configuration
          </CardTitle>
          <CardDescription>
            Connect your characters to specific OpenAI Assistants for customized chat experiences.
            Multiple characters can use the same Assistant.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-4">
              {characters.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">
                  No characters found. Create a character first to configure assistants.
                </p>
              ) : (
                <div className="space-y-3">
                  {characters.map((character: any) => (
                    <div
                      key={character.id}
                      className="flex items-center justify-between p-4 border border-primary/20 rounded-lg hover:border-primary/40 transition"
                    >
                      <div className="flex items-center gap-3">
                        <User className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">{character.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {character.race} {character.class}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Select
                          value={getAssistantForCharacter(character.id) || "none"}
                          onValueChange={(value) => handleAssistantChange(character.id, value)}
                          disabled={updateMapping.isPending}
                        >
                          <SelectTrigger className="w-[300px]" data-testid={`select-assistant-${character.id}`}>
                            <SelectValue placeholder="Select an assistant" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">No Assistant (Use Default Chat)</SelectItem>
                            {assistants.map((assistant) => (
                              <SelectItem key={assistant.id} value={assistant.id}>
                                {assistant.name} ({assistant.model})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {assistants.length === 0 && characters.length > 0 && (
                <div className="mt-4 p-4 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    <strong>No OpenAI Assistants found.</strong> Create assistants in your OpenAI account to use them here.
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
