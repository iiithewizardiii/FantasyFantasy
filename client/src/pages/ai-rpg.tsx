import { useState, useEffect, useRef } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { InteractiveMap } from "@/components/InteractiveMap";
import { 
  Sword, Shield, Map, Package, ScrollText, User, Sparkles, 
  Heart, Zap, Brain, Eye, Users, Target, Star, Activity,
  Plus, Play, Save, Trophy, ArrowRight, Swords, MapPin, 
  Clock, ChevronRight, X, Circle, Skull, Bot, Loader2, Send, Settings
} from "lucide-react";
import type { Character, PlayerProgress, Ability, Trait, GameLocation, GameQuest, PlayerInventory, GameEncounter } from "@shared/schema";

interface CombatState {
  id: string;
  encounterId: number;
  round: number;
  turn: number;
  phase: 'player' | 'enemy' | 'victory' | 'defeat';
  playerFormation: (Combatant | null)[];
  enemyFormation: (Combatant | null)[];
  turnOrder: string[];
  currentActorId: string;
  log: CombatLogEntry[];
}

interface Combatant {
  id: string;
  name: string;
  position: number;
  portrait?: string | null;
  currentHp: number;
  baseStats: {
    maxHp: number;
    strength: number;
    intelligence: number;
    speed: number;
  };
  abilities: number[];
  initiative: number;
}

interface CombatLogEntry {
  turn: number;
  message: string;
}

export default function AiRpgPage() {
  const { toast } = useToast();
  const { isAdmin } = useAuth();
  const [selectedCharacterId, setSelectedCharacterId] = useState<number | null>(null);
  const [showCharacterSelect, setShowCharacterSelect] = useState(true);
  const [showCharacterCreate, setShowCharacterCreate] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");

  useEffect(() => {
    document.title = "AI RPG - Fantasy CMS";
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', 'Embark on epic adventures in this AI-powered tactical RPG with turn-based combat, character progression, and world exploration.');
    } else {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = 'Embark on epic adventures in this AI-powered tactical RPG with turn-based combat, character progression, and world exploration.';
      document.head.appendChild(meta);
    }
  }, []);

  const { data: characters, isLoading: loadingCharacters } = useQuery<Character[]>({
    queryKey: ["/api/characters"],
    refetchOnMount: 'always', // Always fetch fresh data when component mounts
    staleTime: 0, // Consider data immediately stale
  });

  const { data: characterData, isLoading: loadingCharacter } = useQuery<Character & { progress?: PlayerProgress }>({
    queryKey: [`/api/characters/${selectedCharacterId}`],
    enabled: !!selectedCharacterId,
    refetchOnMount: 'always', // Always fetch fresh data when component mounts
    staleTime: 0, // Consider data immediately stale
    select: (data) => {
      // Ensure abilities and traits are arrays of the correct type
      return {
        ...data,
        abilities: Array.isArray(data.abilities) 
          ? data.abilities
              .map(id => typeof id === 'string' ? parseInt(id) : id)
              .filter(id => !isNaN(id))
          : [],
        traits: Array.isArray(data.traits) 
          ? data.traits
              .map(id => typeof id === 'string' ? parseInt(id) : id)
              .filter(id => !isNaN(id))
          : [],
      };
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!characterData) return;
      const response = await apiRequest("POST", `/api/ai-rpg/saves`, {
        playerId: characterData.id,
        saveName: `${characterData.name} - ${new Date().toLocaleString()}`,
        gold: 0,
        playTime: 0,
        lastSaved: Math.floor(Date.now() / 1000),
        gameState: {},
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Game Saved",
        description: "Your progress has been saved successfully",
      });
    },
  });

  const handleCharacterSelect = (character: Character) => {
    setSelectedCharacterId(character.id);
    setShowCharacterSelect(false);
  };

  if (showCharacterSelect || !selectedCharacterId) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto p-6">
          <div className="mb-6 flex items-start justify-between">
            <div>
              <h1 className="text-4xl font-bold text-primary mb-2">AI RPG</h1>
              <p className="text-muted-foreground">Select or create your character to begin your adventure</p>
            </div>
            {isAdmin && (
              <Link href="/admin">
                <Button variant="outline" data-testid="button-cms-admin">
                  <Settings className="h-4 w-4 mr-2" />
                  CMS Admin
                </Button>
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {loadingCharacters ? (
              Array(3).fill(0).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <Skeleton className="h-32 w-full" />
                  </CardContent>
                </Card>
              ))
            ) : (
              <>
                {characters?.map((char) => (
                  <Card 
                    key={char.id} 
                    className="cursor-pointer hover:border-primary transition-colors"
                    onClick={() => handleCharacterSelect(char)}
                    data-testid={`card-character-${char.id}`}
                  >
                    {char.portrait && (
                      <div className="aspect-square w-full overflow-hidden rounded-t-lg">
                        <img 
                          src={char.portrait} 
                          alt={char.name}
                          className="w-full h-full object-cover"
                          data-testid={`img-character-${char.id}`}
                        />
                      </div>
                    )}
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        {char.name}
                        <Badge variant="outline">Level {char.level}</Badge>
                      </CardTitle>
                      <CardDescription>{char.race} {char.class}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>HP</span>
                          <span>{char.currentHp}/{char.maxHp}</span>
                        </div>
                        <Progress value={(char.currentHp / char.maxHp) * 100} />
                      </div>
                    </CardContent>
                  </Card>
                ))}
                <Link href="/characters/new">
                  <Card 
                    className="cursor-pointer hover:border-primary transition-colors border-dashed"
                    data-testid="button-create-character"
                  >
                    <CardContent className="flex flex-col items-center justify-center h-full min-h-[200px] p-6">
                      <Plus className="h-12 w-12 text-muted-foreground mb-2" />
                      <p className="text-muted-foreground">Create New Character</p>
                    </CardContent>
                  </Card>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (loadingCharacter || !characterData) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto p-6">
          <div className="space-y-4">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-card">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              {characterData.portrait ? (
                <img 
                  src={characterData.portrait} 
                  alt={characterData.name}
                  className="w-16 h-16 rounded-full object-cover border-2 border-primary"
                  data-testid="img-dashboard-portrait"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center border-2 border-primary">
                  <User className="h-8 w-8 text-muted-foreground" />
                </div>
              )}
              <div>
                <h1 className="text-2xl font-bold text-primary">{characterData.name}</h1>
                <p className="text-sm text-muted-foreground">
                  Level {characterData.level} {characterData.race} {characterData.class}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Heart className="h-4 w-4 text-red-500" />
                <span className="text-sm">{characterData.currentHp}/{characterData.maxHp}</span>
              </div>
              {characterData?.progress && (
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-yellow-500" />
                  <span className="text-sm">XP: {characterData.progress.currentXp ?? 0}</span>
                </div>
              )}
              <Button size="sm" variant="outline" onClick={() => saveMutation.mutate()} data-testid="button-save-game">
                <Save className="h-4 w-4 mr-2" />
                Save
              </Button>
              {isAdmin && (
                <Link href="/admin">
                  <Button size="sm" variant="outline" data-testid="button-cms-admin">
                    <Settings className="h-4 w-4 mr-2" />
                    CMS Admin
                  </Button>
                </Link>
              )}
            </div>
          </div>
          
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="dashboard" data-testid="tab-dashboard">
                <Activity className="h-4 w-4 mr-2" />
                Dashboard
              </TabsTrigger>
              <TabsTrigger value="character" data-testid="tab-character">
                <User className="h-4 w-4 mr-2" />
                Character
              </TabsTrigger>
              <TabsTrigger value="combat" data-testid="tab-combat">
                <Swords className="h-4 w-4 mr-2" />
                Combat
              </TabsTrigger>
              <TabsTrigger value="map" data-testid="tab-map">
                <MapPin className="h-4 w-4 mr-2" />
                Map
              </TabsTrigger>
              <TabsTrigger value="inventory" data-testid="tab-inventory">
                <Package className="h-4 w-4 mr-2" />
                Inventory
              </TabsTrigger>
              <TabsTrigger value="quests" data-testid="tab-quests">
                <ScrollText className="h-4 w-4 mr-2" />
                Quest Log
              </TabsTrigger>
            </TabsList>

            <div className="container mx-auto p-6">
              <TabsContent value="dashboard" className="mt-0">
                <DashboardView character={characterData} progress={characterData?.progress} onTabChange={setActiveTab} />
              </TabsContent>
              
              <TabsContent value="character" className="mt-0">
                <CharacterView character={characterData} progress={characterData?.progress} />
              </TabsContent>
              
              <TabsContent value="combat" className="mt-0">
                <CombatView character={characterData} onResurrect={() => setActiveTab("dashboard")} />
              </TabsContent>
              
              <TabsContent value="map" className="mt-0">
                <MapView character={characterData} />
              </TabsContent>
              
              <TabsContent value="inventory" className="mt-0">
                <InventoryView character={characterData} />
              </TabsContent>
              
              <TabsContent value="quests" className="mt-0">
                <QuestLogView character={characterData} />
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

function DashboardView({ character, progress, onTabChange }: { character: Character; progress?: PlayerProgress; onTabChange?: (tab: string) => void }) {
  const { toast } = useToast();
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: assistantInfo } = useQuery<{ hasAssistant: boolean; assistantId: string | null }>({
    queryKey: ["/api/characters", character.id, "assistant"],
    queryFn: async () => {
      const response = await fetch(`/api/characters/${character.id}/assistant`);
      if (!response.ok) throw new Error("Failed to fetch assistant info");
      return response.json();
    },
  });

  const { data: messages = [] } = useQuery<Array<{ id: number; playerId: number; role: "user" | "assistant"; content: string; timestamp: number }>>({
    queryKey: ["/api/ai-rpg/chat", character.id],
    queryFn: async () => {
      const response = await fetch(`/api/ai-rpg/chat/${character.id}`);
      if (!response.ok) throw new Error("Failed to fetch chat messages");
      return response.json();
    },
  });

  const [streamingMessage, setStreamingMessage] = useState<{ role: "assistant"; content: string } | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingMessage]);

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setIsLoading(true);

    try {
      // Save user message to database
      await apiRequest("POST", "/api/ai-rpg/chat", {
        playerId: character.id,
        role: "user",
        content: userMessage,
        timestamp: Math.floor(Date.now() / 1000),
      });

      // Invalidate to show user message immediately
      await queryClient.invalidateQueries({ queryKey: ["/api/ai-rpg/chat", character.id] });

      const response = await fetch(`/api/characters/${character.id}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage,
          conversationHistory: messages.map(m => ({ role: m.role, content: m.content })),
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to get response");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let assistantMessage = "";

      setStreamingMessage({ role: "assistant", content: "" });

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6);
              if (data === "[DONE]") {
                break;
              }
              try {
                const parsed = JSON.parse(data);
                assistantMessage += parsed.content;
                setStreamingMessage({ role: "assistant", content: assistantMessage });
              } catch (e) {
                console.error("Failed to parse chunk:", e);
              }
            }
          }
        }
      }

      // Save assistant message to database
      if (assistantMessage) {
        await apiRequest("POST", "/api/ai-rpg/chat", {
          playerId: character.id,
          role: "assistant",
          content: assistantMessage,
          timestamp: Math.floor(Date.now() / 1000),
        });

        // Invalidate to refresh with saved message
        await queryClient.invalidateQueries({ queryKey: ["/api/ai-rpg/chat", character.id] });
      }

      setStreamingMessage(null);
    } catch (error) {
      console.error("Error sending message:", error);
      setStreamingMessage({
        role: "assistant",
        content: "I apologize, but I'm having trouble responding right now. Please try again.",
      });
      setTimeout(() => setStreamingMessage(null), 3000);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card data-testid="card-stats-overview">
          <CardHeader>
            <CardTitle>Stats Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <StatBar icon={<Sword className="h-4 w-4" />} label="Strength" value={character.strength} />
            <StatBar icon={<Brain className="h-4 w-4" />} label="Intelligence" value={character.intelligence} />
            <StatBar icon={<Eye className="h-4 w-4" />} label="Awareness" value={character.awareness} />
            <StatBar icon={<Zap className="h-4 w-4" />} label="Speed" value={character.speed} />
          </CardContent>
        </Card>

        <Card data-testid="card-progress">
          <CardHeader>
            <CardTitle>Progress</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Experience</span>
                <span data-testid="text-xp">{progress?.currentXp ?? 0} XP</span>
              </div>
              <Progress value={((progress?.currentXp ?? 0) % 100)} />
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Kills</p>
                <p className="text-xl font-bold" data-testid="text-kills">{progress?.killCount ?? 0}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Quests</p>
                <p className="text-xl font-bold" data-testid="text-quests">{progress?.questsCompleted ?? 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-quick-actions">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button 
              className="w-full" 
              variant="outline" 
              onClick={() => onTabChange?.('quests')}
              data-testid="button-start-quest"
            >
              <ScrollText className="h-4 w-4 mr-2" />
              Start Quest
            </Button>
            <Button 
              className="w-full" 
              variant="outline" 
              onClick={() => onTabChange?.('combat')}
              data-testid="button-find-encounter"
            >
              <Swords className="h-4 w-4 mr-2" />
              Find Encounter
            </Button>
            <Button 
              className="w-full" 
              variant="outline" 
              onClick={() => {
                toast({
                  title: "Coming Soon",
                  description: "Shop system will be available in a future update!",
                });
              }}
              data-testid="button-visit-shop"
            >
              <Package className="h-4 w-4 mr-2" />
              Visit Shop
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Character Chat Section */}
      <Card className="h-[500px] flex flex-col" data-testid="card-character-chat">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-primary" />
            Chat with {character.name}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col space-y-4 overflow-hidden">
          {assistantInfo?.hasAssistant ? (
            <>
              <ScrollArea className="flex-1 pr-4">
                <div className="space-y-4">
                  {messages.length === 0 && !streamingMessage && (
                    <div className="text-center text-muted-foreground py-8">
                      <Bot className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p className="text-lg font-medium">Start a conversation with {character.name}</p>
                      <p className="text-sm mt-2">
                        Ask about their background, abilities, or anything else!
                      </p>
                    </div>
                  )}
                  {messages.map((message, index) => (
                    <div
                      key={index}
                      className={`flex gap-3 ${
                        message.role === "user" ? "justify-end" : "justify-start"
                      }`}
                      data-testid={`message-${message.role}-${index}`}
                    >
                      {message.role === "assistant" && (
                        character.portrait ? (
                          <img 
                            src={character.portrait} 
                            alt={character.name}
                            className="w-8 h-8 rounded-full object-cover flex-shrink-0 border-2 border-primary"
                            data-testid="assistant-avatar"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                            <Bot className="h-5 w-5 text-primary-foreground" />
                          </div>
                        )
                      )}
                      <div
                        className={`rounded-lg px-4 py-2 max-w-[80%] ${
                          message.role === "user"
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">{message.content}</p>
                      </div>
                      {message.role === "user" && (
                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                          <User className="h-5 w-5" />
                        </div>
                      )}
                    </div>
                  ))}
                  {streamingMessage && (
                    <div className="flex gap-3 justify-start" data-testid="message-streaming">
                      {character.portrait ? (
                        <img 
                          src={character.portrait} 
                          alt={character.name}
                          className="w-8 h-8 rounded-full object-cover flex-shrink-0 border-2 border-primary"
                          data-testid="assistant-avatar"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                          <Bot className="h-5 w-5 text-primary-foreground" />
                        </div>
                      )}
                      <div className="rounded-lg px-4 py-2 max-w-[80%] bg-muted">
                        <p className="whitespace-pre-wrap break-words">{streamingMessage.content}</p>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>

              <div className="flex gap-2">
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder={`Send a message to ${character.name}...`}
                  className="resize-none"
                  rows={2}
                  disabled={isLoading}
                  data-testid="input-chat-message"
                />
                <Button
                  onClick={handleSendMessage}
                  disabled={!input.trim() || isLoading}
                  size="lg"
                  className="px-6"
                  data-testid="button-send-message"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-center text-muted-foreground">
              <div>
                <Bot className="h-16 w-16 mx-auto mb-4 opacity-30" />
                <p className="text-lg font-medium">No Character Chat configured</p>
                <p className="text-sm mt-2">
                  Configure an OpenAI Assistant for this character in Settings to enable chat.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function CharacterView({ character, progress }: { character: Character; progress?: PlayerProgress }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <Card className="lg:col-span-2" data-testid="card-character-sheet">
        <CardHeader>
          <CardTitle>Character Sheet</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="stats">
            <TabsList>
              <TabsTrigger value="stats" data-testid="tab-stats">Stats</TabsTrigger>
              <TabsTrigger value="abilities" data-testid="tab-abilities">Abilities</TabsTrigger>
              <TabsTrigger value="traits" data-testid="tab-traits">Traits</TabsTrigger>
            </TabsList>
            
            <TabsContent value="stats" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-3">
                  <StatDisplay icon={<Sword />} label="Strength" value={character.strength} />
                  <StatDisplay icon={<Brain />} label="Intelligence" value={character.intelligence} />
                  <StatDisplay icon={<Eye />} label="Awareness" value={character.awareness} />
                  <StatDisplay icon={<Zap />} label="Speed" value={character.speed} />
                </div>
                <div className="space-y-3">
                  <StatDisplay icon={<Users />} label="Charisma" value={character.charisma} />
                  <StatDisplay icon={<Target />} label="Accuracy" value={character.accuracy} />
                  <StatDisplay icon={<Star />} label="X-Factor" value={character.xFactor} />
                  <StatDisplay icon={<Shield />} label="Constitution" value={character.constitution} />
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="abilities" className="mt-4">
              <AbilitiesPanel characterId={character.id} abilities={(character.abilities ?? []) as number[]} />
            </TabsContent>
            
            <TabsContent value="traits" className="mt-4">
              <TraitsPanel characterId={character.id} traits={(character.traits ?? []) as number[]} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card data-testid="card-character-info">
        <CardHeader>
          <CardTitle>Character Info</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm text-muted-foreground">Race</p>
            <p className="font-medium">{character.race}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Class</p>
            <p className="font-medium">{character.class}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Faction</p>
            <p className="font-medium">{character.faction}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Level</p>
            <p className="text-2xl font-bold">{character.level}</p>
          </div>
          {progress && (progress.unspentStatPoints ?? 0) > 0 && (
            <Button className="w-full" data-testid="button-spend-points">
              <Sparkles className="h-4 w-4 mr-2" />
              Spend {progress.unspentStatPoints ?? 0} Stat Points
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function CombatView({ character, onResurrect }: { character: Character; onResurrect: () => void }) {
  const { toast } = useToast();
  const [activeCombat, setActiveCombat] = useState<CombatState | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null);
  const [selectedAbility, setSelectedAbility] = useState<Ability | null>(null);

  const { data: encounters } = useQuery<GameEncounter[]>({
    queryKey: ["/api/ai-rpg/encounters"],
  });

  const { data: abilities } = useQuery<Ability[]>({
    queryKey: ["/api/abilities"],
  });

  const startCombatMutation = useMutation({
    mutationFn: async (encounterId: number) => {
      const response = await apiRequest("POST", `/api/ai-rpg/combat/start`, {
        playerId: character.id,
        encounterId,
      });
      return response.json();
    },
    onSuccess: (data: any) => {
      setActiveCombat(data.combatState);
      toast({
        title: "Combat Started!",
        description: "The battle begins!",
      });
    },
  });

  const executeCombatActionMutation = useMutation({
    mutationFn: async (action: { type: string; abilityId?: number; targetId?: string }) => {
      if (!activeCombat) return;
      const response = await apiRequest("POST", `/api/ai-rpg/combat/action`, {
        combatStateId: activeCombat.id,
        action,
      });
      return response.json();
    },
    onSuccess: (data: any) => {
      setActiveCombat(data.updatedCombatState);
      if (data.combatEnded) {
        endCombatMutation.mutate({ victory: data.victory ?? false });
      }
    },
  });

  const endCombatMutation = useMutation({
    mutationFn: async ({ victory }: { victory: boolean }) => {
      if (!activeCombat) return;
      const response = await apiRequest("POST", `/api/ai-rpg/combat/end`, {
        combatStateId: activeCombat.id,
        playerId: character.id,
        victory,
      });
      return response.json();
    },
    onSuccess: (data: any) => {
      if (data.victory) {
        toast({
          title: "Victory!",
          description: `Gained ${data.xpGained} XP and ${data.goldGained} Gold!`,
        });
        setActiveCombat(null);
        queryClient.invalidateQueries({ queryKey: ["/api/characters", character.id] });
      } else {
        toast({
          title: "Defeat",
          description: "You have been defeated...",
          variant: "destructive",
        });
        // Keep activeCombat so defeat screen shows
        queryClient.invalidateQueries({ queryKey: ["/api/characters", character.id] });
      }
    },
  });

  const resurrectMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/ai-rpg/combat/resurrect`, {
        playerId: character.id,
      });
      return response.json();
    },
    onSuccess: async () => {
      toast({
        title: "Resurrected!",
        description: "Your HP has been fully restored.",
      });
      
      // Refetch character data before navigating
      await queryClient.refetchQueries({ queryKey: ["/api/characters", character.id] });
      
      setActiveCombat(null);
      onResurrect();
    },
  });

  const handleResurrect = () => {
    resurrectMutation.mutate();
  };

  const handleAbilityUse = () => {
    if (!selectedAbility || !selectedTarget) {
      toast({
        title: "Invalid Action",
        description: "Please select an ability and a target",
        variant: "destructive",
      });
      return;
    }
    
    executeCombatActionMutation.mutate({
      type: "ability",
      abilityId: selectedAbility.id,
      targetId: selectedTarget,
    });
    
    setSelectedAbility(null);
    setSelectedTarget(null);
  };

  const characterAbilities = abilities?.filter(a => 
    ((character.abilities ?? []) as number[]).includes(a.id!)
  ) ?? [];

  if (!activeCombat) {
    return (
      <div className="space-y-4">
        <Card data-testid="card-combat-arena">
          <CardHeader>
            <CardTitle>Combat Arena</CardTitle>
            <CardDescription>Engage in tactical turn-based combat</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-12">
              <Swords className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">No active combat</p>
              <Dialog>
                <DialogTrigger asChild>
                  <Button data-testid="button-start-combat">
                    <Play className="h-4 w-4 mr-2" />
                    Start Combat
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Select Encounter</DialogTitle>
                    <DialogDescription>Choose an encounter to begin combat</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-2 mt-4">
                    {encounters?.map((encounter) => (
                      <Button
                        key={encounter.id}
                        variant="outline"
                        className="w-full justify-start"
                        onClick={() => startCombatMutation.mutate(encounter.id!)}
                        data-testid={`button-encounter-${encounter.id}`}
                      >
                        <Badge variant="outline" className="mr-2">{encounter.difficulty}</Badge>
                        {encounter.name}
                      </Button>
                    ))}
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentActor = [...activeCombat.playerFormation, ...activeCombat.enemyFormation]
    .filter(c => c !== null)
    .find(c => c?.id === activeCombat.currentActorId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <Card className="lg:col-span-2 relative" data-testid="card-combat-battlefield">
        {executeCombatActionMutation.isPending && (
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center rounded-lg" data-testid="combat-loading-overlay">
            <div className="text-center space-y-4">
              <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
              <div className="space-y-2">
                <p className="text-lg font-semibold">Processing Combat Round...</p>
                <p className="text-sm text-muted-foreground">Please wait while the action is executed</p>
              </div>
            </div>
          </div>
        )}
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Battlefield - Round {activeCombat.round}</CardTitle>
            <Badge variant={activeCombat.phase === 'player' ? 'default' : 'destructive'}>
              {activeCombat.phase} Turn
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm text-muted-foreground mb-2">Player Formation</p>
            <div className="grid grid-cols-6 gap-2 mb-6">
              {activeCombat.playerFormation.map((combatant, i) => (
                <div
                  key={i}
                  className={`aspect-square border-2 rounded-lg overflow-hidden cursor-pointer transition-colors ${
                    combatant ? 'border-green-500 bg-green-500/10' : 'border-dashed border-border'
                  } ${selectedTarget === combatant?.id ? 'ring-2 ring-primary' : ''}`}
                  onClick={() => combatant && setSelectedTarget(combatant.id)}
                  data-testid={`grid-player-${i}`}
                >
                  {combatant ? (
                    <div className="relative w-full h-full">
                      {combatant.portrait ? (
                        <img 
                          src={combatant.portrait} 
                          alt={combatant.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-muted">
                          <User className="h-8 w-8 text-muted-foreground" />
                        </div>
                      )}
                      <div className="absolute bottom-0 left-0 right-0 bg-black/70 p-1">
                        <p className="text-xs font-bold truncate text-center text-white">{combatant.name}</p>
                        <Progress value={(combatant.currentHp / combatant.baseStats.maxHp) * 100} className="h-1 mt-1" />
                        <p className="text-xs text-center text-white">{combatant.currentHp}/{combatant.baseStats.maxHp}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Circle className="h-6 w-6 text-muted-foreground" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <Separator />

          <div>
            <p className="text-sm text-muted-foreground mb-2">Enemy Formation</p>
            <div className="grid grid-cols-6 gap-2">
              {activeCombat.enemyFormation.map((combatant, i) => (
                <div
                  key={i}
                  className={`aspect-square border-2 rounded-lg overflow-hidden cursor-pointer transition-colors ${
                    combatant ? 'border-red-500 bg-red-500/10' : 'border-dashed border-border'
                  } ${selectedTarget === combatant?.id ? 'ring-2 ring-primary' : ''}`}
                  onClick={() => combatant && setSelectedTarget(combatant.id)}
                  data-testid={`grid-enemy-${i}`}
                >
                  {combatant ? (
                    <div className="relative w-full h-full">
                      {combatant.portrait ? (
                        <img 
                          src={combatant.portrait} 
                          alt={combatant.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-muted">
                          <Skull className="h-8 w-8 text-muted-foreground" />
                        </div>
                      )}
                      <div className="absolute bottom-0 left-0 right-0 bg-black/70 p-1">
                        <p className="text-xs font-bold truncate text-center text-white">{combatant.name}</p>
                        <Progress value={(combatant.currentHp / combatant.baseStats.maxHp) * 100} className="h-1 mt-1" />
                        <p className="text-xs text-center text-white">{combatant.currentHp}/{combatant.baseStats.maxHp}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Circle className="h-6 w-6 text-muted-foreground" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {activeCombat.phase === 'player' && currentActor?.id.startsWith('player') && (
            <div className="border rounded-lg p-4 bg-card">
              <p className="text-sm font-semibold mb-3">Action Bar</p>
              <div className="grid grid-cols-4 gap-2 mb-3">
                {characterAbilities.map((ability) => (
                  <Button
                    key={ability.id}
                    variant={selectedAbility?.id === ability.id ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedAbility(ability)}
                    data-testid={`button-ability-${ability.id}`}
                  >
                    {ability.name}
                  </Button>
                ))}
              </div>
              {selectedAbility && !selectedTarget && (
                <div className="mb-2 p-2 bg-yellow-500/10 border border-yellow-500/20 rounded text-sm text-yellow-600 dark:text-yellow-400">
                  <Target className="h-4 w-4 inline mr-1" />
                  Click an enemy to target them
                </div>
              )}
              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  onClick={handleAbilityUse}
                  disabled={!selectedAbility || !selectedTarget || executeCombatActionMutation.isPending}
                  data-testid="button-use-ability"
                >
                  {executeCombatActionMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    !selectedAbility ? 'Select Ability' : !selectedTarget ? 'Select Target' : 'Use Ability'
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => executeCombatActionMutation.mutate({ type: 'pass' })}
                  disabled={executeCombatActionMutation.isPending}
                  data-testid="button-pass-turn"
                >
                  {executeCombatActionMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    'Pass'
                  )}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card data-testid="card-turn-order">
          <CardHeader>
            <CardTitle className="text-base">Turn Order</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {activeCombat.turnOrder.map((combatantId, index) => {
                const combatant = [...activeCombat.playerFormation, ...activeCombat.enemyFormation]
                  .filter(c => c !== null)
                  .find(c => c?.id === combatantId);
                
                if (!combatant) return null;
                
                return (
                  <div
                    key={combatantId}
                    className={`flex items-center gap-2 p-2 rounded ${
                      combatantId === activeCombat.currentActorId ? 'bg-primary/20 border border-primary' : 'bg-muted'
                    }`}
                    data-testid={`turn-order-${index}`}
                  >
                    <div className={`w-2 h-2 rounded-full ${
                      combatantId.startsWith('player') ? 'bg-green-500' : 'bg-red-500'
                    }`} />
                    <span className="text-sm flex-1 truncate">{combatant.name}</span>
                    <span className="text-xs text-muted-foreground">{combatant.initiative}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-combat-log">
          <CardHeader>
            <CardTitle className="text-base">Combat Log</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px]">
              <div className="space-y-1">
                {activeCombat.log.map((entry, i) => (
                  <div key={i} className="text-sm p-2 rounded bg-muted" data-testid={`log-entry-${i}`}>
                    <span className="text-muted-foreground mr-2">[T{entry.turn}]</span>
                    {entry.message}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {activeCombat.phase === 'defeat' && (
          <Card className="border-destructive bg-destructive/10" data-testid="card-defeat">
            <CardContent className="pt-6 text-center">
              <Skull className="h-16 w-16 mx-auto text-destructive mb-4" />
              <h3 className="text-2xl font-bold text-destructive mb-2">You have been defeated!</h3>
              <p className="text-muted-foreground mb-6">Your journey ends here, but you can rise again.</p>
              <Button 
                onClick={handleResurrect} 
                className="w-full" 
                disabled={resurrectMutation.isPending}
                data-testid="button-resurrect"
              >
                {resurrectMutation.isPending ? "Resurrecting..." : "Resurrect"}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function MapView({ character }: { character: Character }) {
  const { toast } = useToast();
  const [selectedLocation, setSelectedLocation] = useState<GameLocation | null>(null);

  const { data: locations, isLoading } = useQuery<GameLocation[]>({
    queryKey: ["/api/ai-rpg/locations"],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const { data: locationDetails } = useQuery<any>({
    queryKey: ["/api/ai-rpg/locations", selectedLocation?.id],
    enabled: !!selectedLocation,
  });

  return (
    <div className="space-y-4">
      <Card data-testid="card-world-map">
        <CardHeader>
          <CardTitle>World Map</CardTitle>
          <CardDescription>Explore locations and travel the world</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-[750px] w-full" />
          ) : (
            <>
              <div className="mb-4 flex justify-center gap-[10px]">
                <InteractiveMap
                  mode="view"
                  locations={locations || []}
                  onLocationClick={(location) => {
                    const fullLocation = locations?.find(l => l.id === location.id);
                    if (fullLocation) setSelectedLocation(fullLocation);
                  }}
                  selectedLocationId={selectedLocation?.id}
                />
                <InteractiveMap
                  mode="view"
                  locations={locations || []}
                  onLocationClick={(location) => {
                    const fullLocation = locations?.find(l => l.id === location.id);
                    if (fullLocation) setSelectedLocation(fullLocation);
                  }}
                  selectedLocationId={selectedLocation?.id}
                />
                <InteractiveMap
                  mode="view"
                  locations={locations || []}
                  onLocationClick={(location) => {
                    const fullLocation = locations?.find(l => l.id === location.id);
                    if (fullLocation) setSelectedLocation(fullLocation);
                  }}
                  selectedLocationId={selectedLocation?.id}
                />
              </div>
              {locations?.filter(loc => loc.mapX == null || loc.mapY == null).length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-semibold mb-2 text-muted-foreground">Unmapped Locations:</h4>
                  <div className="flex flex-wrap gap-2">
                    {locations?.filter(loc => loc.mapX == null || loc.mapY == null).map((location) => (
                      <Badge 
                        key={location.id}
                        variant={selectedLocation?.id === location.id ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => setSelectedLocation(location)}
                        data-testid={`badge-unmapped-location-${location.id}`}
                      >
                        {location.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {selectedLocation && (
        <Card data-testid="card-location-details">
          <CardHeader>
            <CardTitle>{selectedLocation.name}</CardTitle>
            <CardDescription>{selectedLocation.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Badge>{selectedLocation.type}</Badge>
              {selectedLocation.hasShop && <Badge variant="secondary">Shop</Badge>}
              {selectedLocation.hasInn && <Badge variant="secondary">Inn</Badge>}
            </div>
            
            {locationDetails?.connections && locationDetails.connections.length > 0 && (
              <div>
                <p className="text-sm font-semibold mb-2">Connected Locations</p>
                <div className="space-y-2">
                  {locationDetails.connections.map((conn: any) => (
                    <div key={conn.id} className="flex items-center justify-between p-2 bg-muted rounded">
                      <span className="text-sm">{conn.toLocationName}</span>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {conn.travelTime}h
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {locationDetails?.encounters && locationDetails.encounters.length > 0 && (
              <div>
                <p className="text-sm font-semibold mb-2">Encounters</p>
                <div className="space-y-2">
                  {locationDetails.encounters.map((enc: GameEncounter) => (
                    <div key={enc.id} className="p-2 bg-muted rounded" data-testid={`encounter-${enc.id}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{enc.name}</span>
                        <Badge variant="outline">{enc.difficulty}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function InventoryView({ character }: { character: Character }) {
  const { data: inventory, isLoading } = useQuery<PlayerInventory[]>({
    queryKey: ["/api/ai-rpg/inventory", character.id],
  });

  const equippedItems = inventory?.filter(item => item.isEquipped) ?? [];
  const unequippedItems = inventory?.filter(item => !item.isEquipped) ?? [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card data-testid="card-equipment">
        <CardHeader>
          <CardTitle>Equipment</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <EquipmentSlot slot="Weapon" item={equippedItems.find(i => i.itemType === 'weapon')} />
            <EquipmentSlot slot="Armor" item={equippedItems.find(i => i.itemType === 'armor')} />
            <EquipmentSlot slot="Accessory" item={equippedItems.find(i => i.itemType === 'consumable')} />
          </div>
        </CardContent>
      </Card>

      <Card data-testid="card-inventory-items">
        <CardHeader>
          <CardTitle>Inventory</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {unequippedItems.map((item) => (
                <div
                  key={item.id}
                  className="border rounded p-2 cursor-pointer hover:border-primary transition-colors"
                  data-testid={`item-${item.id}`}
                >
                  <p className="text-sm font-medium truncate">{item.itemName}</p>
                  <div className="flex items-center justify-between mt-1">
                    <Badge variant="outline" className="text-xs">{item.itemRarity}</Badge>
                    <span className="text-xs text-muted-foreground">{item.quantity}x</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function QuestLogView({ character }: { character: Character }) {
  const { data: quests, isLoading } = useQuery<GameQuest[]>({
    queryKey: ["/api/ai-rpg/quests"],
  });

  const activeQuests = quests?.filter(q => q.type !== 'daily') ?? [];
  const dailyQuests = quests?.filter(q => q.type === 'daily') ?? [];

  return (
    <div className="space-y-4">
      <Card data-testid="card-quest-log">
        <CardHeader>
          <CardTitle>Quest Log</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : (
            <Tabs defaultValue="active">
              <TabsList>
                <TabsTrigger value="active">Active Quests</TabsTrigger>
                <TabsTrigger value="daily">Daily Quests</TabsTrigger>
              </TabsList>
              
              <TabsContent value="active" className="space-y-2 mt-4">
                {(activeQuests || []).map((quest) => (
                  <div
                    key={quest.id}
                    className="border rounded p-4 cursor-pointer hover:border-primary transition-colors"
                    data-testid={`quest-${quest.id}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold">{quest.name}</h3>
                        <p className="text-sm text-muted-foreground mt-1">{quest.description}</p>
                      </div>
                      <Badge variant={quest.type === 'main' ? 'default' : 'secondary'}>{quest.type}</Badge>
                    </div>
                    <div className="flex items-center gap-4 mt-3 text-sm">
                      <div className="flex items-center gap-1">
                        <Sparkles className="h-3 w-3 text-yellow-500" />
                        <span className="text-muted-foreground">{quest.xpReward} XP</span>
                      </div>
                      {(quest.goldReward ?? 0) > 0 && (
                        <div className="flex items-center gap-1">
                          <Trophy className="h-3 w-3 text-yellow-500" />
                          <span className="text-yellow-500">{quest.goldReward} Gold</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </TabsContent>
              
              <TabsContent value="daily" className="space-y-2 mt-4">
                {(dailyQuests || []).map((quest) => (
                  <div
                    key={quest.id}
                    className="border rounded p-4 cursor-pointer hover:border-primary transition-colors"
                    data-testid={`daily-quest-${quest.id}`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold">{quest.name}</h3>
                        <p className="text-sm text-muted-foreground mt-1">{quest.description}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </TabsContent>
            </Tabs>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatBar({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="text-muted-foreground">{icon}</div>
      <div className="flex-1">
        <div className="flex justify-between text-sm mb-1">
          <span>{label}</span>
          <span>{value}</span>
        </div>
        <Progress value={value * 5} />
      </div>
    </div>
  );
}

function StatDisplay({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
      <div className="flex items-center gap-2">
        <div className="text-primary">{icon}</div>
        <span className="text-sm">{label}</span>
      </div>
      <span className="text-lg font-bold">{value}</span>
    </div>
  );
}

function AbilitiesPanel({ characterId, abilities }: { characterId: number; abilities: number[] }) {
  const { data: abilitiesList, isLoading } = useQuery<Ability[]>({
    queryKey: ["/api/abilities"],
  });

  const characterAbilities = abilitiesList?.filter(a => (abilities || []).includes(a.id!)) ?? [];

  if (isLoading) return <Skeleton className="h-32 w-full" />;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {characterAbilities.map((ability) => (
        <div
          key={ability.id}
          className="border rounded-lg p-3 hover:border-primary transition-colors"
          data-testid={`ability-${ability.id}`}
        >
          <div className="flex items-start gap-3">
            {ability.thumbnail && (
              <img 
                src={ability.thumbnail} 
                alt={ability.name}
                className="w-12 h-12 rounded object-cover flex-shrink-0"
              />
            )}
            <div className="flex-1">
              <div className="flex items-start justify-between">
                <h4 className="font-semibold">{ability.name}</h4>
                <Badge variant={ability.type === 'melee' ? 'destructive' : 'default'}>{ability.type}</Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-1">{ability.description}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function TraitsPanel({ characterId, traits }: { characterId: number; traits: number[] }) {
  const { data: traitsList, isLoading } = useQuery<Trait[]>({
    queryKey: ["/api/traits"],
  });

  const characterTraits = traitsList?.filter(t => (traits || []).includes(t.id!)) ?? [];

  if (isLoading) return <Skeleton className="h-32 w-full" />;

  if (characterTraits.length === 0) {
    return <p className="text-sm text-muted-foreground">No traits assigned</p>;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {characterTraits.map((trait) => (
        <Badge 
          key={trait.id} 
          variant="secondary"
          data-testid={`trait-${trait.id}`}
        >
          {trait.name}
        </Badge>
      ))}
    </div>
  );
}

function EquipmentSlot({ slot, item }: { slot: string; item?: PlayerInventory }) {
  return (
    <div
      className="flex items-center gap-3 p-3 bg-muted rounded-lg"
      data-testid={`slot-${slot.toLowerCase()}`}
    >
      <div className="w-12 h-12 border-2 border-dashed border-border rounded flex items-center justify-center">
        <Package className="h-6 w-6 text-muted-foreground" />
      </div>
      <div className="flex-1">
        <p className="text-sm text-muted-foreground">{slot}</p>
        <p className="text-sm">{item?.itemName ?? 'Empty'}</p>
      </div>
    </div>
  );
}
