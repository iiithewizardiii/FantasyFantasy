import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { Flame, Coins, User, Sparkles, Settings, Send, MessageCircle, Loader2 } from "lucide-react";
import type { AuthUser, Image, ChatNpc } from "@shared/schema";
import { useState, useRef, useEffect } from "react";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export default function TavernGamesPage() {
  const { isAdmin } = useAuth();
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Fetch authenticated user for gold balance
  const { data: currentUser, isLoading: loadingUser } = useQuery<AuthUser>({
    queryKey: ["/api/auth/session"],
  });

  // Fetch active chat NPCs to find the Barkeep
  const { data: chatNpcs } = useQuery<ChatNpc[]>({
    queryKey: ["/api/chat-npcs/active"],
  });

  // Find the Barkeep NPC (or first active NPC)
  const barkeepNpc = chatNpcs?.find(npc => npc.name.toLowerCase().includes('barkeep')) || chatNpcs?.[0];

  // Fetch header image from database (using fast single-image endpoint)
  const { data: headerImage } = useQuery<Image>({
    queryKey: ["/api/images/by-name", "Tavern Games Header"],
    queryFn: async () => {
      const response = await fetch(`/api/images/by-name/${encodeURIComponent("Tavern Games Header")}`, {
        credentials: 'include'
      });
      if (!response.ok) return null;
      return response.json();
    },
  });

  const tavernHeaderImage = headerImage?.imageData;

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatMessages]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isStreaming || !barkeepNpc) return;

    const userMessage: ChatMessage = { role: 'user', content: inputMessage };
    setChatMessages(prev => [...prev, userMessage]);
    setInputMessage("");
    setIsStreaming(true);

    // Add placeholder for assistant response
    const assistantMessage: ChatMessage = { role: 'assistant', content: '' };
    setChatMessages(prev => [...prev, assistantMessage]);

    try {
      const response = await fetch(`/api/chat-npcs/${barkeepNpc.id}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: inputMessage,
          conversationId,
        }),
        credentials: 'include',
      });

      if (!response.ok) throw new Error('Chat failed');

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullResponse = '';
      let newConversationId = conversationId;

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              if (data === '[DONE]') continue;

              try {
                const parsed = JSON.parse(data);
                if (parsed.conversationId) {
                  newConversationId = parsed.conversationId;
                }
                if (parsed.content) {
                  fullResponse += parsed.content;
                  setChatMessages(prev => {
                    const updated = [...prev];
                    updated[updated.length - 1] = { role: 'assistant', content: fullResponse };
                    return updated;
                  });
                }
              } catch {}
            }
          }
        }
      }

      setConversationId(newConversationId);
    } catch (error) {
      console.error('Chat error:', error);
      setChatMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = { 
          role: 'assistant', 
          content: "Sorry, I couldn't hear you over the noise of the tavern. Try again?" 
        };
        return updated;
      });
    } finally {
      setIsStreaming(false);
    }
  };

  if (loadingUser) {
    return (
      <div className="container mx-auto p-6">
        <div className="mb-6">
          <Skeleton className="h-12 w-64 mb-2" />
          <Skeleton className="h-6 w-96" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array(2).fill(0).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-32 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-primary mb-2">Tavern Games</h1>
          <p className="text-muted-foreground">Test your luck and skill with these tavern favorites</p>
        </div>
        <div className="flex items-start gap-4">
          {isAdmin && (
            <Link href="/admin">
              <Button variant="outline" data-testid="button-cms-admin">
                <Settings className="h-4 w-4 mr-2" />
                CMS Admin
              </Button>
            </Link>
          )}
          <div className="text-right">
            <div className="flex items-center gap-2 mb-2">
              <User className="h-5 w-5" />
              <span className="font-semibold" data-testid="text-current-username">
                {currentUser?.username}
              </span>
            </div>
            <div className="flex items-center gap-2 justify-end">
              <Coins className="h-6 w-6 text-yellow-500" />
              <span className="text-3xl font-bold" data-testid="text-current-gold">
                {currentUser?.gold}
              </span>
              <span className="text-muted-foreground">gold</span>
            </div>
          </div>
        </div>
      </div>

      {/* Games Row: Embers Card - Tavern Image - Chase Card */}
      <div className="flex flex-col md:flex-row items-stretch justify-center gap-4 mb-6">
        {/* Embers Card - Left */}
        <Card className="flex flex-col justify-between flex-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-orange-500" />
              Embers
            </CardTitle>
            <CardDescription>
              A fantasy card game where you recruit a party to beat the House without exceeding 21
            </CardDescription>
          </CardHeader>
          <CardContent className="mt-auto">
            <Link href="/tavern-games/embers">
              <Button className="w-full" data-testid="button-play-embers">
                Play Embers
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Header Image - Center (scaled down, maintain aspect ratio) */}
        {tavernHeaderImage && (
          <div className="flex-shrink-0 flex items-center justify-center">
            <img 
              src={tavernHeaderImage} 
              alt="Tavern Games Header" 
              className="rounded-lg max-h-64 w-auto object-contain"
              data-testid="img-tavern-header"
            />
          </div>
        )}

        {/* Chase Card - Right */}
        <Card className="flex flex-col justify-between flex-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-purple-500" />
              Chase
            </CardTitle>
            <CardDescription>
              A high-fantasy dice game where you track and capture a cunning dragon using magical runes
            </CardDescription>
          </CardHeader>
          <CardContent className="mt-auto">
            <Link href="/tavern-games/chase">
              <Button className="w-full" data-testid="button-play-chase">
                Play Chase
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Barkeep Chat - Full width matching dashboard content */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            {barkeepNpc?.portrait ? (
              <Avatar className="h-16 w-16">
                <AvatarImage src={barkeepNpc.portrait} alt={barkeepNpc.name} />
                <AvatarFallback>{barkeepNpc.name.charAt(0)}</AvatarFallback>
              </Avatar>
            ) : (
              <div className="h-16 w-16 rounded-full bg-amber-100 flex items-center justify-center">
                <MessageCircle className="h-8 w-8 text-amber-600" />
              </div>
            )}
            <div>
              <CardTitle className="flex items-center gap-2">
                Chat with {barkeepNpc?.name || 'the Barkeep'}
              </CardTitle>
              <CardDescription>
                {barkeepNpc?.description || 'Ask the tavern keeper about rumors, games, or just have a friendly chat'}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {!barkeepNpc ? (
            <div className="text-center py-8 text-muted-foreground">
              <MessageCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No barkeep available. Please check Admin CMS &gt; Chat &gt; NPCs to create one.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Messages Display */}
              <ScrollArea className="h-[400px] w-full rounded-md border p-4" ref={scrollRef} data-testid="chat-messages-area">
                {chatMessages.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    <p>Start a conversation with {barkeepNpc.name}...</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {chatMessages.map((msg, index) => (
                      <div
                        key={index}
                        className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                        data-testid={`chat-message-${msg.role}-${index}`}
                      >
                        {msg.role === "assistant" && (
                          <Avatar className="h-8 w-8 mr-2 flex-shrink-0">
                            <AvatarImage src={barkeepNpc.portrait || undefined} />
                            <AvatarFallback>{barkeepNpc.name.charAt(0)}</AvatarFallback>
                          </Avatar>
                        )}
                        <div
                          className={`rounded-lg px-4 py-2 max-w-[80%] ${
                            msg.role === "user"
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted"
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{msg.content || (isStreaming && index === chatMessages.length - 1 ? '...' : '')}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>

              {/* Input Area */}
              <div className="flex gap-2">
                <Input
                  placeholder={`Say something to ${barkeepNpc.name}...`}
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter" && !isStreaming) {
                      handleSendMessage();
                    }
                  }}
                  disabled={isStreaming}
                  data-testid="input-chat-message"
                />
                <Button
                  onClick={handleSendMessage}
                  disabled={!inputMessage.trim() || isStreaming}
                  data-testid="button-send-message"
                >
                  {isStreaming ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
