import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { Flame, Coins, User, Sparkles, Settings, Send, MessageCircle } from "lucide-react";
import type { AuthUser, Image } from "@shared/schema";
import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export default function TavernGamesPage() {
  const { isAdmin } = useAuth();
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [threadId, setThreadId] = useState<string | null>(null);

  // Use authenticated user for gold balance
  const { data: currentUser, isLoading: loadingUser } = useQuery<AuthUser>({
    queryKey: ["/api/auth/session"],
  });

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

  // Chat mutation
  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await apiRequest("POST", "/api/barkeep/chat", {
        message,
        threadId,
      });
      return await response.json();
    },
    onSuccess: (data) => {
      // Add assistant's response to chat
      setChatMessages(prev => [...prev, { role: "assistant", content: data.response }]);
      setThreadId(data.threadId);
    },
    onError: (error) => {
      // Remove the pending user message and show error
      setChatMessages(prev => prev.slice(0, -1));
      console.error("Chat error:", error);
      // Note: In a production app, you'd want to show a toast notification here
    },
  });

  const handleSendMessage = () => {
    if (!inputMessage.trim()) return;

    // Add user message to chat immediately
    setChatMessages(prev => [...prev, { role: "user", content: inputMessage }]);
    
    // Send to API
    chatMutation.mutate(inputMessage);
    
    // Clear input
    setInputMessage("");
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
        <Card className="flex flex-col justify-between md:w-48 lg:w-56">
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

        {/* Header Image - Center (50% width) */}
        {tavernHeaderImage && (
          <div className="flex-shrink-0 rounded-lg overflow-hidden" style={{ width: '50%', maxWidth: '400px' }}>
            <img 
              src={tavernHeaderImage} 
              alt="Tavern Games Header" 
              className="w-full h-full object-cover"
              data-testid="img-tavern-header"
            />
          </div>
        )}

        {/* Chase Card - Right */}
        <Card className="flex flex-col justify-between md:w-48 lg:w-56">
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

      {/* Barkeep Chat - Full width matching above row */}
      <Card className="max-w-[calc(50%+400px+2rem)] mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-amber-600" />
            Chat with the Barkeep
          </CardTitle>
          <CardDescription>
            Ask the tavern's barkeep about rumors, games, or just have a friendly chat
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Messages Display */}
            <ScrollArea className="h-[400px] w-full rounded-md border p-4" data-testid="chat-messages-area">
              {chatMessages.length === 0 ? (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <p>Start a conversation with the Barkeep...</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {chatMessages.map((msg, index) => (
                    <div
                      key={index}
                      className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                      data-testid={`chat-message-${msg.role}-${index}`}
                    >
                      <div
                        className={`rounded-lg px-4 py-2 max-w-[80%] ${
                          msg.role === "user"
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted"
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    </div>
                  ))}
                  {chatMutation.isPending && (
                    <div className="flex justify-start">
                      <div className="rounded-lg px-4 py-2 bg-muted">
                        <p className="text-muted-foreground">Barkeep is typing...</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </ScrollArea>

            {/* Input Area */}
            <div className="flex gap-2">
              <Input
                placeholder="Type your message..."
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter" && !chatMutation.isPending) {
                    handleSendMessage();
                  }
                }}
                disabled={chatMutation.isPending}
                data-testid="input-chat-message"
              />
              <Button
                onClick={handleSendMessage}
                disabled={!inputMessage.trim() || chatMutation.isPending}
                data-testid="button-send-message"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
