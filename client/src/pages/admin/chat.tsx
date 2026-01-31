import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAudioRecorder } from "@/hooks/use-audio-recorder";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Save, MessageCircle, Settings, Info, Send, Loader2, User, Bot, Mic, MicOff, Volume2, VolumeX, Users, Plus, Pencil, Trash2, ChevronDown, ChevronUp, Copy, Image } from "lucide-react";
import { ImageSelector } from "@/components/ImageSelector";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { AiChatConfig, Character, ChatNpc } from "@shared/schema";

const getImageDisplayUrl = (val: string | undefined | null): string | undefined => {
  if (!val) return undefined;
  if (val.startsWith("imageref:")) {
    const imageId = val.replace("imageref:", "");
    return `/api/images/${imageId}/file`;
  }
  return val;
};

const DEFAULT_TEMPLATE = `You are {{character_name}}, a {{race}} {{class}} from {{faction}}.

[CHARACTER DETAILS]
- Age: {{age}}
- Sex: {{sex}}
- Level: {{level}}
- HP: {{current_hp}}/{{max_hp}}

[STATS]
- Strength: {{strength}}
- Intelligence: {{intelligence}}
- Awareness: {{awareness}}
- Speed: {{speed}}
- Charisma: {{charisma}}
- Accuracy: {{accuracy}}
- X-Factor: {{x_factor}}
- Constitution: {{constitution}}

[ABILITIES]
{{abilities}}

[TRAITS]
{{traits}}

[BACKSTORY]
{{backstory}}

{{battle_history}}

{{equipped_gear}}

{{world_context}}

Roleplay as this character. Stay in character, respond based on your personality, backstory, and capabilities. Be engaging and authentic to who you are.`;

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export default function AdminChat() {
  const { toast } = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const [systemPromptTemplate, setSystemPromptTemplate] = useState(DEFAULT_TEMPLATE);
  const [model, setModel] = useState("gpt-4o");
  const [maxTokens, setMaxTokens] = useState(1000);
  const [temperature, setTemperature] = useState(0.8);
  const [includeBattleHistory, setIncludeBattleHistory] = useState(true);
  const [includeEquippedGear, setIncludeEquippedGear] = useState(true);
  const [includeInventory, setIncludeInventory] = useState(false);
  const [maxHistoryMessages, setMaxHistoryMessages] = useState(10);
  const [hasChanges, setHasChanges] = useState(false);
  
  const [selectedCharacterId, setSelectedCharacterId] = useState<number | null>(null);
  const [selectedNpcId, setSelectedNpcId] = useState<number | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  
  const [useConversationsApi, setUseConversationsApi] = useState(false);
  const [currentConversationId, setCurrentConversationId] = useState<number | null>(null);
  
  const [voiceProvider, setVoiceProvider] = useState<'openai' | 'grok'>('openai');
  const [openaiVoice, setOpenaiVoice] = useState("alloy");
  const [grokVoice, setGrokVoice] = useState("sage");
  const [grokEnableWebSearch, setGrokEnableWebSearch] = useState(false);
  const [grokEnableXSearch, setGrokEnableXSearch] = useState(false);
  
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [ttsVoice, setTtsVoice] = useState("onyx");
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [portraitState, setPortraitState] = useState<'idle' | 'speaking' | 'listening'>('idle');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  // Chat NPC state
  const [showNpcDialog, setShowNpcDialog] = useState(false);
  const [editingNpc, setEditingNpc] = useState<ChatNpc | null>(null);
  const [npcForm, setNpcForm] = useState({
    name: '',
    description: '',
    portrait: '',
    systemPrompt: '',
    model: 'gpt-4o',
    maxTokens: 1000,
    temperature: 0.8,
    voice: 'nova',
    isActive: true,
  });
  
  const {
    isRecording,
    startRecording,
    stopRecording,
    error: recordingError,
  } = useAudioRecorder();

  const { data: config, isLoading } = useQuery<AiChatConfig>({
    queryKey: ['/api/ai-chat-config'],
  });

  const { data: characters } = useQuery<Character[]>({
    queryKey: ['/api/characters'],
  });
  
  const { data: chatNpcs, isLoading: isLoadingNpcs } = useQuery<ChatNpc[]>({
    queryKey: ['/api/chat-npcs'],
  });

  const { data: npcPlaceholders } = useQuery<{ placeholder: string; description: string }[]>({
    queryKey: ['/api/chat-npcs/placeholders'],
  });
  
  const [showPlaceholderGuide, setShowPlaceholderGuide] = useState(false);

  useEffect(() => {
    if (config) {
      setSystemPromptTemplate(config.systemPromptTemplate || DEFAULT_TEMPLATE);
      setModel(config.model || "gpt-4o");
      setMaxTokens(config.maxTokens || 1000);
      setTemperature(config.temperature || 0.8);
      setIncludeBattleHistory(config.includeBattleHistory ?? true);
      setIncludeEquippedGear(config.includeEquippedGear ?? true);
      setIncludeInventory(config.includeInventory ?? false);
      setMaxHistoryMessages(config.maxHistoryMessages || 10);
      setUseConversationsApi(config.useConversationsApi ?? false);
      setVoiceProvider(config.voiceProvider || 'openai');
      setOpenaiVoice(config.openaiVoice || 'alloy');
      setGrokVoice(config.grokVoice || 'sage');
      setGrokEnableWebSearch(config.grokEnableWebSearch ?? false);
      setGrokEnableXSearch(config.grokEnableXSearch ?? false);
    }
  }, [config]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const saveMutation = useMutation({
    mutationFn: async (data: Partial<AiChatConfig>) => {
      return apiRequest("PUT", "/api/ai-chat-config", data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/ai-chat-config'] });
      toast({ title: "Success", description: "Chat configuration saved" });
      setHasChanges(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  // Chat NPC mutations
  const createNpcMutation = useMutation({
    mutationFn: async (data: typeof npcForm) => {
      return apiRequest("POST", "/api/chat-npcs", data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/chat-npcs'] });
      toast({ title: "Success", description: "Chat NPC created" });
      setShowNpcDialog(false);
      resetNpcForm();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateNpcMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<typeof npcForm> }) => {
      return apiRequest("PUT", `/api/chat-npcs/${id}`, data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/chat-npcs'] });
      toast({ title: "Success", description: "Chat NPC updated" });
      setShowNpcDialog(false);
      setEditingNpc(null);
      resetNpcForm();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteNpcMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/chat-npcs/${id}`);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/chat-npcs'] });
      toast({ title: "Success", description: "Chat NPC deleted" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const resetNpcForm = () => {
    setNpcForm({
      name: '',
      description: '',
      portrait: '',
      systemPrompt: '',
      model: 'gpt-4o',
      maxTokens: 1000,
      temperature: 0.8,
      voice: 'nova',
      isActive: true,
    });
  };

  const handleEditNpc = (npc: ChatNpc) => {
    setEditingNpc(npc);
    setNpcForm({
      name: npc.name,
      description: npc.description || '',
      portrait: npc.portrait || '',
      systemPrompt: npc.systemPrompt,
      model: npc.model,
      maxTokens: npc.maxTokens,
      temperature: npc.temperature,
      voice: npc.voice || 'nova',
      isActive: npc.isActive,
    });
    setShowNpcDialog(true);
  };

  const handleSaveNpc = () => {
    if (editingNpc) {
      updateNpcMutation.mutate({ id: editingNpc.id, data: npcForm });
    } else {
      createNpcMutation.mutate(npcForm);
    }
  };

  const handleSave = () => {
    saveMutation.mutate({
      systemPromptTemplate,
      model,
      maxTokens,
      temperature,
      includeBattleHistory,
      includeEquippedGear,
      includeInventory,
      maxHistoryMessages,
      useConversationsApi,
      voiceProvider,
      openaiVoice,
      grokVoice,
      grokEnableWebSearch,
      grokEnableXSearch,
    });
  };

  const handleSendMessage = async () => {
    const isNpcChat = selectedNpcId !== null;
    const isCharacterChat = selectedCharacterId !== null && !isNpcChat;
    
    if (!newMessage.trim() || isStreaming) return;
    if (!isNpcChat && !isCharacterChat) return;

    const userMessage: ChatMessage = { role: 'user', content: newMessage };
    setChatMessages(prev => [...prev, userMessage]);
    setNewMessage("");
    setIsStreaming(true);

    const assistantMessage: ChatMessage = { role: 'assistant', content: '' };
    setChatMessages(prev => [...prev, assistantMessage]);

    try {
      let endpoint: string;
      let requestBody: Record<string, unknown>;
      
      if (isNpcChat) {
        endpoint = `/api/chat-npcs/${selectedNpcId}/chat`;
        requestBody = { message: userMessage.content, conversationHistory: chatMessages };
      } else {
        endpoint = useConversationsApi 
          ? `/api/characters/${selectedCharacterId}/chat-v2`
          : `/api/characters/${selectedCharacterId}/chat`;
        requestBody = useConversationsApi
          ? { message: userMessage.content, conversationId: currentConversationId }
          : { message: userMessage.content, conversationHistory: chatMessages };
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) throw new Error('Failed to send message');

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';

      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value);
        const lines = text.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;
            try {
              const parsed = JSON.parse(data);
              if (parsed.content) {
                fullContent += parsed.content;
                setChatMessages(prev => {
                  const updated = [...prev];
                  updated[updated.length - 1] = { role: 'assistant', content: fullContent };
                  return updated;
                });
              }
              if (parsed.conversationId && useConversationsApi && !isNpcChat) {
                setCurrentConversationId(parsed.conversationId);
              }
            } catch {
            }
          }
        }
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to send message", variant: "destructive" });
      setChatMessages(prev => prev.slice(0, -1));
    } finally {
      setIsStreaming(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleMicClick = async () => {
    if (isRecording) {
      setPortraitState('idle');
      const audioBlob = await stopRecording();
      if (audioBlob) {
        await transcribeAudio(audioBlob);
      }
    } else {
      try {
        setPortraitState('listening');
        await startRecording();
      } catch (error) {
        setPortraitState('idle');
        toast({ title: "Microphone Error", description: "Failed to access microphone", variant: "destructive" });
      }
    }
  };

  const transcribeAudio = async (audioBlob: Blob) => {
    setIsTranscribing(true);
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');
      
      const response = await fetch('/api/voice/speech-to-text', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) throw new Error('Transcription failed');
      
      const data = await response.json();
      if (data.text) {
        setNewMessage(data.text);
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to transcribe audio", variant: "destructive" });
    } finally {
      setIsTranscribing(false);
    }
  };

  const playTTS = async (text: string) => {
    if (!voiceEnabled || !text) return;
    
    setIsPlayingAudio(true);
    setPortraitState('speaking');
    
    try {
      const response = await fetch('/api/voice/text-to-speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice: ttsVoice }),
      });
      
      if (!response.ok) throw new Error('TTS failed');
      
      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      if (audioRef.current) {
        audioRef.current.src = audioUrl;
        audioRef.current.onended = () => {
          setIsPlayingAudio(false);
          setPortraitState('idle');
          URL.revokeObjectURL(audioUrl);
        };
        await audioRef.current.play();
      }
    } catch (error) {
      setIsPlayingAudio(false);
      setPortraitState('idle');
      toast({ title: "Error", description: "Failed to play audio", variant: "destructive" });
    }
  };

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlayingAudio(false);
    setPortraitState('idle');
  };

  useEffect(() => {
    if (recordingError) {
      toast({ title: "Microphone Error", description: recordingError, variant: "destructive" });
    }
  }, [recordingError, toast]);

  const selectedCharacter = characters?.find(c => c.id === selectedCharacterId);
  const selectedNpc = chatNpcs?.find(n => n.id === selectedNpcId);
  const activeNpcs = chatNpcs?.filter(n => n.isActive) || [];

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
        <div className="animate-pulse h-64 bg-gray-200 rounded"></div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <MessageCircle className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">AI Character Chat</h1>
            <p className="text-muted-foreground">Configure AI chat settings and test character conversations</p>
          </div>
        </div>
        <Button 
          onClick={handleSave} 
          disabled={!hasChanges || saveMutation.isPending}
        >
          <Save className="h-4 w-4 mr-2" />
          {saveMutation.isPending ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      <Tabs defaultValue="settings" className="w-full">
        <TabsList>
          <TabsTrigger value="settings" className="gap-2">
            <Settings className="h-4 w-4" />
            Settings
          </TabsTrigger>
          <TabsTrigger value="npcs" className="gap-2">
            <Users className="h-4 w-4" />
            NPCs
          </TabsTrigger>
          <TabsTrigger value="test" className="gap-2">
            <MessageCircle className="h-4 w-4" />
            Test Chat
          </TabsTrigger>
        </TabsList>

        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>System Prompt Template</CardTitle>
              <CardDescription>
                This template is used to build the AI's context for roleplaying as characters.
                Use placeholders like {"{{character_name}}"} that will be replaced with actual character data.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                value={systemPromptTemplate}
                onChange={(e) => {
                  setSystemPromptTemplate(e.target.value);
                  setHasChanges(true);
                }}
                className="min-h-[400px] font-mono text-sm"
                placeholder="Enter system prompt template..."
              />
              <div className="flex items-start gap-2 text-sm text-muted-foreground bg-muted p-4 rounded-lg">
                <Info className="h-4 w-4 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium mb-2">Available placeholders:</p>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {[
                      "{{character_name}}", "{{race}}", "{{class}}", "{{faction}}",
                      "{{age}}", "{{sex}}", "{{level}}", "{{current_hp}}", "{{max_hp}}",
                      "{{strength}}", "{{intelligence}}", "{{awareness}}", "{{speed}}",
                      "{{charisma}}", "{{accuracy}}", "{{x_factor}}", "{{constitution}}",
                      "{{abilities}}", "{{traits}}", "{{backstory}}",
                      "{{battle_history}}", "{{equipped_gear}}", "{{world_context}}"
                    ].map(placeholder => (
                      <code key={placeholder} className="bg-background px-2 py-1 rounded text-xs">
                        {placeholder}
                      </code>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Model Settings</CardTitle>
              <CardDescription>Configure the AI model and generation parameters</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Model</Label>
                  <Select value={model} onValueChange={(v) => { setModel(v); setHasChanges(true); }}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gpt-4o">GPT-4o (Recommended)</SelectItem>
                      <SelectItem value="gpt-4o-mini">GPT-4o Mini (Faster)</SelectItem>
                      <SelectItem value="gpt-4-turbo">GPT-4 Turbo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Max Tokens: {maxTokens}</Label>
                  <Slider
                    value={[maxTokens]}
                    onValueChange={([v]) => { setMaxTokens(v); setHasChanges(true); }}
                    min={100}
                    max={4000}
                    step={100}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Temperature: {temperature.toFixed(1)}</Label>
                  <Slider
                    value={[temperature]}
                    onValueChange={([v]) => { setTemperature(v); setHasChanges(true); }}
                    min={0}
                    max={2}
                    step={0.1}
                  />
                  <p className="text-xs text-muted-foreground">
                    Lower = more focused, Higher = more creative
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Max History Messages: {maxHistoryMessages}</Label>
                  <Slider
                    value={[maxHistoryMessages]}
                    onValueChange={([v]) => { setMaxHistoryMessages(v); setHasChanges(true); }}
                    min={2}
                    max={20}
                    step={1}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Context Options</CardTitle>
              <CardDescription>Choose what information to include in the character context</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Include Battle History</Label>
                  <p className="text-sm text-muted-foreground">
                    Include recent battle wins/losses in the character's context
                  </p>
                </div>
                <Switch
                  checked={includeBattleHistory}
                  onCheckedChange={(v) => { setIncludeBattleHistory(v); setHasChanges(true); }}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Include Equipped Gear</Label>
                  <p className="text-sm text-muted-foreground">
                    Include the character's currently equipped weapons and armor
                  </p>
                </div>
                <Switch
                  checked={includeEquippedGear}
                  onCheckedChange={(v) => { setIncludeEquippedGear(v); setHasChanges(true); }}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Include Inventory</Label>
                  <p className="text-sm text-muted-foreground">
                    Include all items in the character's inventory (may use more tokens)
                  </p>
                </div>
                <Switch
                  checked={includeInventory}
                  onCheckedChange={(v) => { setIncludeInventory(v); setHasChanges(true); }}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>API Mode</CardTitle>
              <CardDescription>Choose which OpenAI API to use for character conversations</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Use Conversations + Responses API</Label>
                  <p className="text-sm text-muted-foreground">
                    Enable persistent conversation memory. Characters will remember past conversations.
                  </p>
                </div>
                <Switch
                  checked={useConversationsApi}
                  onCheckedChange={(v) => { setUseConversationsApi(v); setHasChanges(true); }}
                />
              </div>
              {useConversationsApi && (
                <div className="flex items-start gap-2 text-sm text-muted-foreground bg-muted p-4 rounded-lg">
                  <Info className="h-4 w-4 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium mb-1">Conversations API Features:</p>
                    <ul className="list-disc list-inside space-y-1">
                      <li>Persistent conversation history managed by OpenAI</li>
                      <li>Characters remember context across chat sessions</li>
                      <li>Better cache utilization and lower latency</li>
                      <li>Automatic conversation state management</li>
                    </ul>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Voice Settings</CardTitle>
              <CardDescription>Configure voice providers for character chat (text-to-speech and speech-to-text)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Voice Provider</Label>
                <Select value={voiceProvider} onValueChange={(v: 'openai' | 'grok') => { setVoiceProvider(v); setHasChanges(true); }}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="openai">OpenAI (Whisper + TTS)</SelectItem>
                    <SelectItem value="grok">Grok Voice Agent (Real-time)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {voiceProvider === 'openai' 
                    ? 'Uses OpenAI Whisper for speech-to-text and TTS-1 for text-to-speech'
                    : 'Uses xAI Grok Voice Agent for real-time bi-directional voice chat'}
                </p>
              </div>

              {voiceProvider === 'openai' && (
                <div className="space-y-2">
                  <Label>OpenAI Voice</Label>
                  <Select value={openaiVoice} onValueChange={(v) => { setOpenaiVoice(v); setHasChanges(true); }}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="alloy">Alloy</SelectItem>
                      <SelectItem value="echo">Echo</SelectItem>
                      <SelectItem value="fable">Fable</SelectItem>
                      <SelectItem value="onyx">Onyx</SelectItem>
                      <SelectItem value="nova">Nova</SelectItem>
                      <SelectItem value="shimmer">Shimmer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {voiceProvider === 'grok' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Grok Voice</Label>
                    <Select value={grokVoice} onValueChange={(v) => { setGrokVoice(v); setHasChanges(true); }}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sage">Sage</SelectItem>
                        <SelectItem value="ember">Ember</SelectItem>
                        <SelectItem value="juniper">Juniper</SelectItem>
                        <SelectItem value="fern">Fern</SelectItem>
                        <SelectItem value="vale">Vale</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Enable Web Search</Label>
                      <p className="text-sm text-muted-foreground">
                        Allow the voice agent to search the web for information
                      </p>
                    </div>
                    <Switch
                      checked={grokEnableWebSearch}
                      onCheckedChange={(v) => { setGrokEnableWebSearch(v); setHasChanges(true); }}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Enable X Search</Label>
                      <p className="text-sm text-muted-foreground">
                        Allow the voice agent to search X (Twitter) for information
                      </p>
                    </div>
                    <Switch
                      checked={grokEnableXSearch}
                      onCheckedChange={(v) => { setGrokEnableXSearch(v); setHasChanges(true); }}
                    />
                  </div>

                  <div className="flex items-start gap-2 text-sm text-muted-foreground bg-muted p-4 rounded-lg">
                    <Info className="h-4 w-4 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-medium mb-1">Grok Voice Agent Features:</p>
                      <ul className="list-disc list-inside space-y-1">
                        <li>Real-time bi-directional voice conversation</li>
                        <li>Ultra-low latency (&lt;1 second time-to-first-audio)</li>
                        <li>Natural voice activity detection</li>
                        <li>Optional web and X search capabilities</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="npcs" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Chat NPCs</CardTitle>
                  <CardDescription>
                    Configure NPCs that players can chat with. Each NPC has their own system prompt and AI settings.
                  </CardDescription>
                </div>
                <Button onClick={() => { setEditingNpc(null); resetNpcForm(); setShowNpcDialog(true); }}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add NPC
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {isLoadingNpcs ? (
                <div className="text-center py-8 text-muted-foreground">Loading NPCs...</div>
              ) : chatNpcs && chatNpcs.length > 0 ? (
                <div className="space-y-4">
                  {chatNpcs.map((npc) => (
                    <div key={npc.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-4">
                        <Avatar className="h-12 w-12">
                          <AvatarImage src={npc.portrait || undefined} />
                          <AvatarFallback>{npc.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold">{npc.name}</h3>
                            {npc.isActive ? (
                              <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">Active</span>
                            ) : (
                              <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded">Inactive</span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">{npc.description || 'No description'}</p>
                          <div className="flex gap-3 text-xs text-muted-foreground mt-1">
                            <span>Model: {npc.model}</span>
                            <span>Temp: {npc.temperature}</span>
                            <span>Voice: {npc.voice}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => handleEditNpc(npc)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => {
                            if (confirm(`Delete ${npc.name}? This cannot be undone.`)) {
                              deleteNpcMutation.mutate(npc.id);
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No Chat NPCs configured yet.</p>
                  <p className="text-sm">Create an NPC to allow players to chat with them.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="test" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Test Chat</CardTitle>
              <CardDescription>
                Select a character or NPC to test the AI chat
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Select Character</Label>
                  <Select
                    value={selectedCharacterId?.toString() || "none"}
                    onValueChange={(v) => {
                      setSelectedCharacterId(v === "none" ? null : parseInt(v));
                      if (v !== "none") setSelectedNpcId(null);
                      setChatMessages([]);
                      setCurrentConversationId(null);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a character..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {characters?.map(char => (
                        <SelectItem key={char.id} value={char.id.toString()}>
                          {char.name} - {char.race} {char.class}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Select NPC</Label>
                  <Select
                    value={selectedNpcId?.toString() || "none"}
                    onValueChange={(v) => {
                      setSelectedNpcId(v === "none" ? null : parseInt(v));
                      if (v !== "none") setSelectedCharacterId(null);
                      setChatMessages([]);
                      setCurrentConversationId(null);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose an NPC..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {activeNpcs.map(npc => (
                        <SelectItem key={npc.id} value={npc.id.toString()}>
                          {npc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {activeNpcs.length === 0 && (
                    <p className="text-xs text-muted-foreground">No active NPCs. Create one in the NPCs tab.</p>
                  )}
                </div>
              </div>

              {selectedCharacter && !selectedNpc && (
                <div className="flex items-center gap-4 p-4 bg-muted rounded-lg">
                  <div className={`relative transition-all duration-300 ${
                    portraitState === 'speaking' ? 'animate-pulse ring-2 ring-primary ring-offset-2' :
                    portraitState === 'listening' ? 'ring-2 ring-red-500 ring-offset-2' : ''
                  }`}>
                    <Avatar className="h-20 w-20">
                      <AvatarImage src={selectedCharacter.portrait || undefined} />
                      <AvatarFallback className="text-2xl">{selectedCharacter.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    {portraitState === 'speaking' && (
                      <div className="absolute -bottom-1 -right-1 bg-primary rounded-full p-1">
                        <Volume2 className="h-3 w-3 text-white" />
                      </div>
                    )}
                    {portraitState === 'listening' && (
                      <div className="absolute -bottom-1 -right-1 bg-red-500 rounded-full p-1 animate-pulse">
                        <Mic className="h-3 w-3 text-white" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-lg">{selectedCharacter.name}</p>
                    <p className="text-sm text-muted-foreground">
                      Level {selectedCharacter.level} {selectedCharacter.race} {selectedCharacter.class}
                    </p>
                    <div className="flex items-center gap-4 mt-2">
                      <div className="flex items-center gap-2">
                        <Switch
                          id="voice-enabled"
                          checked={voiceEnabled}
                          onCheckedChange={setVoiceEnabled}
                        />
                        <Label htmlFor="voice-enabled" className="text-sm">Voice</Label>
                      </div>
                      {voiceEnabled && (
                        <Select value={ttsVoice} onValueChange={setTtsVoice}>
                          <SelectTrigger className="w-24 h-7 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="alloy">Alloy</SelectItem>
                            <SelectItem value="echo">Echo</SelectItem>
                            <SelectItem value="fable">Fable</SelectItem>
                            <SelectItem value="onyx">Onyx</SelectItem>
                            <SelectItem value="nova">Nova</SelectItem>
                            <SelectItem value="shimmer">Shimmer</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  </div>
                  <audio ref={audioRef} className="hidden" />
                </div>
              )}

              {selectedNpc && !selectedCharacter && (
                <div className="flex items-center gap-4 p-4 bg-muted rounded-lg">
                  <div className={`relative transition-all duration-300 ${
                    portraitState === 'speaking' ? 'animate-pulse ring-2 ring-primary ring-offset-2' :
                    portraitState === 'listening' ? 'ring-2 ring-red-500 ring-offset-2' : ''
                  }`}>
                    <Avatar className="h-20 w-20">
                      <AvatarImage src={getImageDisplayUrl(selectedNpc.portrait)} />
                      <AvatarFallback className="text-2xl">{selectedNpc.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    {portraitState === 'speaking' && (
                      <div className="absolute -bottom-1 -right-1 bg-primary rounded-full p-1">
                        <Volume2 className="h-3 w-3 text-white" />
                      </div>
                    )}
                    {portraitState === 'listening' && (
                      <div className="absolute -bottom-1 -right-1 bg-red-500 rounded-full p-1 animate-pulse">
                        <Mic className="h-3 w-3 text-white" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-lg">{selectedNpc.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {selectedNpc.description || 'Chat NPC'}
                    </p>
                    <div className="flex items-center gap-4 mt-2">
                      <div className="flex items-center gap-2">
                        <Switch
                          id="npc-voice-enabled"
                          checked={voiceEnabled}
                          onCheckedChange={setVoiceEnabled}
                        />
                        <Label htmlFor="npc-voice-enabled" className="text-sm">Voice</Label>
                      </div>
                      {voiceEnabled && (
                        <Select value={ttsVoice} onValueChange={setTtsVoice}>
                          <SelectTrigger className="w-24 h-7 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="alloy">Alloy</SelectItem>
                            <SelectItem value="echo">Echo</SelectItem>
                            <SelectItem value="fable">Fable</SelectItem>
                            <SelectItem value="onyx">Onyx</SelectItem>
                            <SelectItem value="nova">Nova</SelectItem>
                            <SelectItem value="shimmer">Shimmer</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  </div>
                  <audio ref={audioRef} className="hidden" />
                </div>
              )}

              {(selectedCharacterId || selectedNpcId) && (
                <>
                  <ScrollArea className="h-[400px] border rounded-lg p-4">
                    {chatMessages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                        <MessageCircle className="h-12 w-12 mb-4 opacity-50" />
                        <p>No messages yet.</p>
                        <p className="text-sm">Start a conversation with {selectedNpc?.name || selectedCharacter?.name}!</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {chatMessages.map((msg, idx) => (
                          <div
                            key={idx}
                            className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                          >
                            {msg.role === 'assistant' && (
                              <Avatar className="h-8 w-8">
                                <AvatarImage src={selectedNpc ? getImageDisplayUrl(selectedNpc.portrait) : (selectedCharacter?.portrait || undefined)} />
                                <AvatarFallback><Bot className="h-4 w-4" /></AvatarFallback>
                              </Avatar>
                            )}
                            <div
                              className={`max-w-[80%] rounded-lg px-4 py-2 ${
                                msg.role === 'user'
                                  ? 'bg-primary text-primary-foreground'
                                  : 'bg-muted'
                              }`}
                            >
                              <p className="whitespace-pre-wrap">{msg.content}</p>
                              {msg.role === 'assistant' && voiceEnabled && msg.content && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="mt-2 h-6 px-2"
                                  onClick={() => isPlayingAudio ? stopAudio() : playTTS(msg.content)}
                                  disabled={isStreaming}
                                >
                                  {isPlayingAudio ? (
                                    <VolumeX className="h-3 w-3 mr-1" />
                                  ) : (
                                    <Volume2 className="h-3 w-3 mr-1" />
                                  )}
                                  <span className="text-xs">{isPlayingAudio ? 'Stop' : 'Play'}</span>
                                </Button>
                              )}
                            </div>
                            {msg.role === 'user' && (
                              <Avatar className="h-8 w-8">
                                <AvatarFallback><User className="h-4 w-4" /></AvatarFallback>
                              </Avatar>
                            )}
                          </div>
                        ))}
                        <div ref={messagesEndRef} />
                      </div>
                    )}
                  </ScrollArea>

                  <div className="flex gap-2">
                    <Button
                      variant={isRecording ? "destructive" : "outline"}
                      size="icon"
                      onClick={handleMicClick}
                      disabled={isStreaming || isTranscribing}
                      title={isRecording ? "Stop recording" : "Start voice input"}
                    >
                      {isTranscribing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : isRecording ? (
                        <MicOff className="h-4 w-4" />
                      ) : (
                        <Mic className="h-4 w-4" />
                      )}
                    </Button>
                    <Input
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyDown={handleKeyPress}
                      placeholder={isRecording ? "Listening..." : `Say something to ${selectedNpc?.name || selectedCharacter?.name}...`}
                      disabled={isStreaming || isRecording}
                      className="flex-1"
                    />
                    <Button onClick={handleSendMessage} disabled={!newMessage.trim() || isStreaming}>
                      {isStreaming ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* NPC Create/Edit Dialog */}
      <Dialog open={showNpcDialog} onOpenChange={(open) => {
        setShowNpcDialog(open);
        if (!open) {
          setEditingNpc(null);
          resetNpcForm();
        }
      }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingNpc ? 'Edit Chat NPC' : 'Create Chat NPC'}</DialogTitle>
            <DialogDescription>
              Configure an NPC that players can chat with. Each NPC uses the OpenAI API with their own system prompt.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Name *</Label>
                <Input
                  value={npcForm.name}
                  onChange={(e) => setNpcForm({ ...npcForm, name: e.target.value })}
                  placeholder="e.g., The Barkeep"
                />
              </div>
              <div className="space-y-2">
                <Label>Thumbnail</Label>
                <ImageSelector
                  value={npcForm.portrait}
                  onChange={(imageData) => setNpcForm({ ...npcForm, portrait: imageData })}
                  category="NPC"
                  label="Thumbnail"
                  useImageRef={true}
                />
                <p className="text-xs text-muted-foreground">
                  Select from image library - shown next to NPC responses in chat
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={npcForm.description}
                onChange={(e) => setNpcForm({ ...npcForm, description: e.target.value })}
                placeholder="A brief description of this NPC"
              />
            </div>

            <div className="space-y-2">
              <Label>System Prompt *</Label>
              <Textarea
                value={npcForm.systemPrompt}
                onChange={(e) => setNpcForm({ ...npcForm, systemPrompt: e.target.value })}
                className="min-h-[200px] font-mono text-sm"
                placeholder="You are a friendly barkeep at the local tavern..."
              />
              <p className="text-xs text-muted-foreground">
                This is the instruction given to the AI to define the NPC's personality and behavior.
              </p>
              
              <Collapsible open={showPlaceholderGuide} onOpenChange={setShowPlaceholderGuide}>
                <CollapsibleTrigger asChild>
                  <Button variant="outline" size="sm" className="w-full justify-between">
                    <span className="flex items-center gap-2">
                      <Info className="h-4 w-4" />
                      Game Data Placeholders
                    </span>
                    {showPlaceholderGuide ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-2">
                  <div className="bg-muted/50 border rounded-md p-3 space-y-2">
                    <p className="text-xs text-muted-foreground mb-2">
                      Use these placeholders in your prompt to inject live game data. The NPC will have access to current game state.
                    </p>
                    <div className="grid gap-1 max-h-[200px] overflow-y-auto">
                      {npcPlaceholders?.map((p) => (
                        <div key={p.placeholder} className="flex items-center justify-between text-xs hover:bg-muted rounded px-2 py-1">
                          <div className="flex-1">
                            <code className="bg-background px-1 py-0.5 rounded text-[11px]">{p.placeholder}</code>
                            <span className="text-muted-foreground ml-2">{p.description}</span>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => {
                              setNpcForm({ ...npcForm, systemPrompt: npcForm.systemPrompt + '\n' + p.placeholder });
                              toast({ title: "Placeholder added", description: `Added ${p.placeholder} to prompt` });
                            }}
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Model</Label>
                <Select value={npcForm.model} onValueChange={(v) => setNpcForm({ ...npcForm, model: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gpt-4o">GPT-4o (Recommended)</SelectItem>
                    <SelectItem value="gpt-4o-mini">GPT-4o Mini (Faster)</SelectItem>
                    <SelectItem value="gpt-4-turbo">GPT-4 Turbo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Voice</Label>
                <Select value={npcForm.voice} onValueChange={(v) => setNpcForm({ ...npcForm, voice: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="alloy">Alloy</SelectItem>
                    <SelectItem value="echo">Echo</SelectItem>
                    <SelectItem value="fable">Fable</SelectItem>
                    <SelectItem value="onyx">Onyx</SelectItem>
                    <SelectItem value="nova">Nova</SelectItem>
                    <SelectItem value="shimmer">Shimmer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Max Tokens: {npcForm.maxTokens}</Label>
                <Slider
                  value={[npcForm.maxTokens]}
                  onValueChange={([v]) => setNpcForm({ ...npcForm, maxTokens: v })}
                  min={100}
                  max={4000}
                  step={100}
                />
              </div>
              <div className="space-y-2">
                <Label>Temperature: {npcForm.temperature.toFixed(1)}</Label>
                <Slider
                  value={[npcForm.temperature]}
                  onValueChange={([v]) => setNpcForm({ ...npcForm, temperature: v })}
                  min={0}
                  max={2}
                  step={0.1}
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="space-y-0.5">
                <Label>Active</Label>
                <p className="text-sm text-muted-foreground">
                  Only active NPCs are available for players to chat with
                </p>
              </div>
              <Switch
                checked={npcForm.isActive}
                onCheckedChange={(v) => setNpcForm({ ...npcForm, isActive: v })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNpcDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSaveNpc} 
              disabled={!npcForm.name.trim() || !npcForm.systemPrompt.trim() || createNpcMutation.isPending || updateNpcMutation.isPending}
            >
              {(createNpcMutation.isPending || updateNpcMutation.isPending) ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              {editingNpc ? 'Update NPC' : 'Create NPC'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
