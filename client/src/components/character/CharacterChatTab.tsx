import { useState, useRef, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Character, AiChatConfig } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Send, Bot, User, Loader2, Volume2, VolumeX, Phone, PhoneOff } from "lucide-react";
import { useGrokVoice, GrokVoiceState } from "@/hooks/use-grok-voice";
import { useToast } from "@/hooks/use-toast";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface CharacterChatTabProps {
  character: Character;
}

const AUTO_VOICE_STORAGE_KEY = "characterChatAutoVoice";

export function CharacterChatTab({ character }: CharacterChatTabProps) {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [autoPlayVoice, setAutoPlayVoice] = useState(() => {
    try {
      const stored = localStorage.getItem(AUTO_VOICE_STORAGE_KEY);
      return stored === "true";
    } catch {
      return false;
    }
  });
  const [grokTranscript, setGrokTranscript] = useState("");
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const { data: chatConfig, isLoading: isLoadingConfig } = useQuery<AiChatConfig>({
    queryKey: ['/api/ai-chat-config'],
    staleTime: 0,
  });

  const isGrokProvider = chatConfig?.voiceProvider === 'grok';
  
  console.log('[CharacterChatTab] Voice provider:', chatConfig?.voiceProvider, 'isGrok:', isGrokProvider);

  const handleGrokTranscript = useCallback((text: string, isFinal: boolean) => {
    if (isFinal) {
      setMessages(prev => [...prev, { role: 'user', content: text }]);
      setGrokTranscript("");
    } else {
      setGrokTranscript(text);
    }
  }, []);

  const handleGrokAudioResponse = useCallback((text: string) => {
    setMessages(prev => {
      const lastMessage = prev[prev.length - 1];
      if (lastMessage?.role === 'assistant') {
        const updated = [...prev];
        updated[updated.length - 1] = { role: 'assistant', content: lastMessage.content + text };
        return updated;
      }
      return [...prev, { role: 'assistant', content: text }];
    });
  }, []);

  const handleGrokStateChange = useCallback((state: GrokVoiceState) => {
    console.log('[CharacterChat] Grok state:', state);
    if (state === 'speaking') {
      setIsPlayingAudio(true);
    } else if (state === 'listening' || state === 'connected') {
      setIsPlayingAudio(false);
    }
  }, []);

  const handleGrokError = useCallback((error: string) => {
    toast({ 
      title: "Voice Error", 
      description: error, 
      variant: "destructive" 
    });
  }, [toast]);

  const grokVoice = useGrokVoice({
    characterId: character.id,
    onTranscript: handleGrokTranscript,
    onAudioResponse: handleGrokAudioResponse,
    onStateChange: handleGrokStateChange,
    onError: handleGrokError,
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    try {
      localStorage.setItem(AUTO_VOICE_STORAGE_KEY, autoPlayVoice.toString());
    } catch {
    }
  }, [autoPlayVoice]);

  const audioQueueRef = useRef<string[]>([]);
  const isProcessingQueueRef = useRef(false);
  
  const processAudioQueue = useCallback(async () => {
    if (isProcessingQueueRef.current || audioQueueRef.current.length === 0) return;
    
    isProcessingQueueRef.current = true;
    setIsPlayingAudio(true);
    
    while (audioQueueRef.current.length > 0) {
      const text = audioQueueRef.current.shift();
      if (!text?.trim()) continue;
      
      try {
        const response = await fetch("/api/voice/text-to-speech", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, voice: character.voice || "nova" }),
        });

        if (!response.ok) continue;

        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        
        await new Promise<void>((resolve) => {
          const audio = new Audio(audioUrl);
          audioRef.current = audio;
          
          audio.onended = () => {
            URL.revokeObjectURL(audioUrl);
            resolve();
          };
          
          audio.onerror = () => {
            URL.revokeObjectURL(audioUrl);
            resolve();
          };
          
          audio.play().catch(() => resolve());
        });
      } catch (error) {
        console.error("Error playing TTS chunk:", error);
      }
    }
    
    isProcessingQueueRef.current = false;
    setIsPlayingAudio(false);
  }, [character.voice]);
  
  const queueTextForSpeech = useCallback((text: string) => {
    audioQueueRef.current.push(text);
    processAudioQueue();
  }, [processAudioQueue]);

  const playTextToSpeech = useCallback(async (text: string) => {
    if (!text.trim()) return;
    
    try {
      setIsPlayingAudio(true);
      const response = await fetch("/api/voice/text-to-speech", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice: character.voice || "nova" }),
      });

      if (!response.ok) {
        throw new Error("TTS request failed");
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      
      if (audioRef.current) {
        audioRef.current.pause();
        URL.revokeObjectURL(audioRef.current.src);
      }
      
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      
      audio.onended = () => {
        setIsPlayingAudio(false);
        URL.revokeObjectURL(audioUrl);
      };
      
      audio.onerror = () => {
        setIsPlayingAudio(false);
        URL.revokeObjectURL(audioUrl);
      };
      
      await audio.play();
    } catch (error) {
      console.error("Error playing TTS:", error);
      setIsPlayingAudio(false);
    }
  }, [character.voice]);

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    
    const newUserMessage: Message = { role: "user", content: userMessage };
    setMessages(prev => [...prev, newUserMessage]);
    setIsLoading(true);

    try {
      const response = await fetch(`/api/characters/${character.id}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage,
          conversationHistory: messages,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to get response");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let assistantMessage = "";
      let pendingSentence = "";
      const sentenceEndRegex = /[.!?]+\s*/;

      setMessages(prev => [...prev, { role: "assistant", content: "" }]);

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
                pendingSentence += parsed.content;
                
                setMessages(prev => {
                  const newMessages = [...prev];
                  newMessages[newMessages.length - 1] = {
                    role: "assistant",
                    content: assistantMessage,
                  };
                  return newMessages;
                });
                
                // Check for complete sentences and queue them for TTS (sentence-level chunking)
                if (autoPlayVoice) {
                  const match = pendingSentence.match(sentenceEndRegex);
                  if (match) {
                    const splitIndex = pendingSentence.search(sentenceEndRegex) + match[0].length;
                    const completeSentence = pendingSentence.slice(0, splitIndex).trim();
                    pendingSentence = pendingSentence.slice(splitIndex);
                    
                    if (completeSentence.length > 10) {
                      queueTextForSpeech(completeSentence);
                    }
                  }
                }
              } catch (e) {
                console.error("Failed to parse chunk:", e);
              }
            }
          }
        }
        
        // Queue any remaining text that didn't end with punctuation
        if (autoPlayVoice && pendingSentence.trim().length > 10) {
          queueTextForSpeech(pendingSentence.trim());
        }
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: "I apologize, but I'm having trouble responding right now. Please try again.",
        },
      ]);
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
    <div className="space-y-4 h-[600px] flex flex-col">
      <Card className="flex-1 flex flex-col">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" />
              Chat with {character.name}
            </CardTitle>
            <div className="flex items-center gap-2">
              {isPlayingAudio && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Volume2 className="h-3 w-3 animate-pulse" />
                  <span>Playing...</span>
                </div>
              )}
              
              {isGrokProvider ? (
                <Button
                  variant={grokVoice.isConnected ? "destructive" : "default"}
                  size="sm"
                  onClick={() => grokVoice.isConnected ? grokVoice.disconnect() : grokVoice.connect()}
                  className="gap-2"
                  data-testid="button-grok-voice"
                >
                  {grokVoice.state === 'connecting' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : grokVoice.isConnected ? (
                    <PhoneOff className="h-4 w-4" />
                  ) : (
                    <Phone className="h-4 w-4" />
                  )}
                  {grokVoice.isConnected ? 'End Call' : 'Voice Call'}
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <Switch
                    id="auto-voice"
                    checked={autoPlayVoice}
                    onCheckedChange={setAutoPlayVoice}
                    data-testid="switch-auto-voice"
                  />
                  <Label htmlFor="auto-voice" className="text-sm flex items-center gap-1 cursor-pointer">
                    {autoPlayVoice ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                    <span className="hidden sm:inline">Voice</span>
                  </Label>
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col space-y-4">
          <ScrollArea className="flex-1 pr-4" ref={scrollAreaRef}>
            <div className="space-y-4">
              {messages.length === 0 && (
                <div className="text-center text-muted-foreground py-8">
                  <Bot className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">Start a conversation with {character.name}</p>
                  <p className="text-sm mt-2">
                    {isGrokProvider 
                      ? "Click 'Voice Call' for real-time voice chat or type a message below!"
                      : "Ask about their background, abilities, or anything else!"}
                  </p>
                </div>
              )}
              
              {grokVoice.isConnected && grokTranscript && (
                <div className="flex gap-3 justify-end opacity-60">
                  <div className="rounded-lg px-4 py-2 max-w-[80%] bg-primary/50 text-primary-foreground">
                    <p className="whitespace-pre-wrap break-words italic">{grokTranscript}...</p>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                    <User className="h-5 w-5" />
                  </div>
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
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                      <Bot className="h-5 w-5 text-primary-foreground" />
                    </div>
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
        </CardContent>
      </Card>
    </div>
  );
}
