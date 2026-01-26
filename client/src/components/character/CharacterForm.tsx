import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { characterSchema, CharacterFormValues, InsertCharacter } from "@shared/schema";
import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { IdentityTab } from "./IdentityTab";
import { StatsTab } from "./StatsTab";
import { AbilitiesTab } from "./AbilitiesTab";
import { TraitsTab } from "./TraitsTab";
import { ImagesTab } from "./ImagesTab";
import { BackstoryTab } from "./BackstoryTab";
import { CharacterChatTab } from "./CharacterChatTab";
import CharacterPreview from "./CharacterPreview";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient, refreshCharacterData } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";

type TabType = "identity" | "stats" | "abilities" | "traits" | "images" | "backstory" | "chat";

interface CharacterFormProps {
  defaultValues?: CharacterFormValues;
  isEditing?: boolean;
}

export function CharacterForm({ defaultValues, isEditing = false }: CharacterFormProps) {
  const [activeTab, setActiveTab] = useState<TabType>("identity");
  const [portraitPreview, setPortraitPreview] = useState<string>(defaultValues?.portrait || '');
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const { isAdmin } = useAuth();

  const form = useForm<CharacterFormValues>({
    resolver: zodResolver(characterSchema),
    defaultValues: defaultValues || {
      id: 0,
      name: "",
      portrait: "",
      race: "",
      age: undefined,
      class: "",
      faction: "",
      level: 1,
      currentHp: 10,
      maxHp: 10,
      strength: 10,
      intelligence: 10,
      awareness: 10,
      speed: 10,
      charisma: 10,
      accuracy: 10,
      xFactor: 10,
      constitution: 10,
      abilities: [],
      traits: [],
      backstory: "",
      headerImage: "",
      characterType: 'player',
    },
  });

  const onSubmit = async (data: CharacterFormValues) => {
    try {
      // Ensure abilities and traits are always arrays (even if empty)
      const formattedData = {
        ...data,
        abilities: data.abilities || [],
        traits: data.traits || []
      };
      
      console.log('Submitting character data:', formattedData);
      
      if (isEditing && defaultValues?.id) {
        // Update existing character
        await apiRequest("PATCH", `/api/characters/${defaultValues.id}`, formattedData);
        toast({
          title: "Character Updated",
          description: "Character has been successfully updated!",
        });
        
        // Use our helper function to properly refresh character data
        await refreshCharacterData(defaultValues.id);
        
      } else {
        // Create new character
        const response = await apiRequest("POST", "/api/characters", formattedData as InsertCharacter);
        const newCharacter = await response.json();
        toast({
          title: "Character Created",
          description: "Character has been successfully created!",
        });
        
        // Refresh all characters data
        await refreshCharacterData();
      }
      
      // Redirect based on user role
      if (isAdmin) {
        navigate("/characters");
      } else {
        navigate("/");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to save character: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    }
  };

  const handleClearForm = () => {
    form.reset();
    setPortraitPreview('');
  };

  return (
    <div className="flex flex-col md:flex-row gap-6">
      <div className="flex flex-col md:w-2/3">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-medieval text-secondary">Character Creator</h2>
          <div className="flex space-x-2">
            <Button onClick={form.handleSubmit(onSubmit)} className="bg-primary text-primary-foreground hover:bg-primary/80 transition font-ui">
              <i className="fas fa-save mr-2"></i>
              {isEditing ? "Update Character" : "Save Character"}
            </Button>
            <Button 
              variant="outline" 
              onClick={handleClearForm} 
              className="bg-background border border-secondary text-secondary hover:bg-secondary/10 transition font-ui"
            >
              <i className="fas fa-undo mr-2"></i>Clear Form
            </Button>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="fantasy-border p-[2px] rounded-lg mb-6">
              <div className="bg-background rounded-lg p-1">
                <div className="flex border-b border-primary/30 px-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab("identity")}
                    className={`px-4 py-3 font-medieval focus:outline-none ${
                      activeTab === "identity" ? "text-primary" : "text-foreground"
                    }`}
                  >
                    <i className="fas fa-user mr-2"></i>Identity
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("stats")}
                    className={`px-4 py-3 font-medieval focus:outline-none ${
                      activeTab === "stats" ? "text-primary" : "text-foreground"
                    }`}
                  >
                    <i className="fas fa-chart-bar mr-2"></i>Stats
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("abilities")}
                    className={`px-4 py-3 font-medieval focus:outline-none ${
                      activeTab === "abilities" ? "text-primary" : "text-foreground"
                    }`}
                  >
                    <i className="fas fa-bolt mr-2"></i>Abilities
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("traits")}
                    className={`px-4 py-3 font-medieval focus:outline-none ${
                      activeTab === "traits" ? "text-primary" : "text-foreground"
                    }`}
                  >
                    <i className="fas fa-scroll mr-2"></i>Traits
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("images")}
                    className={`px-4 py-3 font-medieval focus:outline-none ${
                      activeTab === "images" ? "text-primary" : "text-foreground"
                    }`}
                  >
                    <i className="fas fa-image mr-2"></i>Images
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("backstory")}
                    className={`px-4 py-3 font-medieval focus:outline-none ${
                      activeTab === "backstory" ? "text-primary" : "text-foreground"
                    }`}
                  >
                    <i className="fas fa-book mr-2"></i>Backstory
                  </button>
                  {isEditing && defaultValues?.id && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("chat")}
                      className={`px-4 py-3 font-medieval focus:outline-none ${
                        activeTab === "chat" ? "text-primary" : "text-foreground"
                      }`}
                      data-testid="tab-chat"
                    >
                      <i className="fas fa-comments mr-2"></i>AI Chat
                    </button>
                  )}
                </div>

                <div className="p-4">
                  {activeTab === "identity" && (
                    <IdentityTab form={form} portraitPreview={portraitPreview} setPortraitPreview={setPortraitPreview} />
                  )}
                  {activeTab === "stats" && <StatsTab form={form} />}
                  {activeTab === "abilities" && <AbilitiesTab form={form} />}
                  {activeTab === "traits" && <TraitsTab form={form} />}
                  {activeTab === "images" && <ImagesTab form={form} />}
                  {activeTab === "backstory" && <BackstoryTab form={form} />}
                  {activeTab === "chat" && isEditing && defaultValues?.id && (
                    <CharacterChatTab character={defaultValues as any} />
                  )}
                </div>
              </div>
            </div>
          </form>
        </Form>
      </div>

      <div className="md:w-1/3">
        <CharacterPreview character={form.watch()} portraitUrl={portraitPreview} />
      </div>
    </div>
  );
}
