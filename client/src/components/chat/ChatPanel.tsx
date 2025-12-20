import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/lib/auth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageCircle, Send, Users, ChevronDown, AlertCircle, X, Reply } from "lucide-react";
import { type ChatMessage } from "@shared/schema";
import { format } from "date-fns";
import { apiRequest } from "@/lib/queryClient";

interface ChatPanelProps {
  minimized?: boolean;
  onToggleMinimize?: () => void;
}

interface ReplyTo {
  id: number;
  username: string;
  message: string;
}

export function ChatPanel({ minimized = false, onToggleMinimize }: ChatPanelProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [onlineCount, setOnlineCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [replyTo, setReplyTo] = useState<ReplyTo | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const scrollViewportRef = useRef<HTMLDivElement | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isConnectingRef = useRef(false);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const { data: initialMessages = [] } = useQuery<ChatMessage[]>({
    queryKey: ["/api/chat/messages"],
    enabled: !!user,
    refetchInterval: connectionError ? 5000 : false,
  });

  const { data: onlineData } = useQuery<{ count: number }>({
    queryKey: ["/api/chat/online"],
    enabled: !!user && connectionError,
    refetchInterval: connectionError ? 10000 : false,
  });

  useEffect(() => {
    if (onlineData?.count !== undefined && connectionError) {
      setOnlineCount(onlineData.count);
    }
  }, [onlineData, connectionError]);

  useEffect(() => {
    if (initialMessages.length > 0) {
      setMessages(prev => {
        const existingIds = new Set(prev.map(m => m.id));
        const newMessages = initialMessages.filter(m => !existingIds.has(m.id));
        if (newMessages.length === 0) return prev;
        return [...prev, ...newMessages].sort((a, b) => 
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      });
    }
  }, [initialMessages]);

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      if (scrollViewportRef.current) {
        scrollViewportRef.current.scrollTop = scrollViewportRef.current.scrollHeight;
      }
    });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const clearReconnectTimeout = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
  }, []);

  const connectWebSocket = useCallback(() => {
    if (!user || isConnectingRef.current) return;
    
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      return;
    }

    isConnectingRef.current = true;
    clearReconnectTimeout();

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.host;
    
    try {
      const ws = new WebSocket(`${protocol}//${host}/ws/chat`);

      ws.onopen = () => {
        isConnectingRef.current = false;
        setIsConnected(true);
        setConnectionError(false);
        clearReconnectTimeout();
        
        ws.send(JSON.stringify({
          type: "auth",
          userId: user.id,
          username: user.username
        }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === "message") {
            setMessages(prev => {
              if (prev.some(m => m.id === data.data.id)) return prev;
              return [...prev, data.data];
            });
          } else if (data.type === "online") {
            setOnlineCount(data.count);
          }
        } catch (e) {
          console.error("Failed to parse WebSocket message:", e);
        }
      };

      ws.onclose = () => {
        isConnectingRef.current = false;
        setIsConnected(false);
        wsRef.current = null;
        
        clearReconnectTimeout();
        reconnectTimeoutRef.current = setTimeout(() => {
          connectWebSocket();
        }, 3000);
      };

      ws.onerror = () => {
        isConnectingRef.current = false;
        setConnectionError(true);
        ws.close();
      };

      wsRef.current = ws;
    } catch (e) {
      isConnectingRef.current = false;
      setConnectionError(true);
    }
  }, [user, clearReconnectTimeout]);

  useEffect(() => {
    connectWebSocket();
    
    return () => {
      clearReconnectTimeout();
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [connectWebSocket, clearReconnectTimeout]);

  const handleReply = (msg: ChatMessage) => {
    setReplyTo({
      id: msg.id,
      username: msg.username,
      message: msg.message.length > 50 ? msg.message.substring(0, 50) + '...' : msg.message
    });
    inputRef.current?.focus();
  };

  const cancelReply = () => {
    setReplyTo(null);
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isSending) return;

    const messageText = inputValue.trim();
    const currentReply = replyTo;
    setInputValue("");
    setReplyTo(null);
    setIsSending(true);

    const messagePayload = {
      message: messageText,
      replyToId: currentReply?.id || null,
      replyToUsername: currentReply?.username || null,
      replyToMessage: currentReply?.message || null
    };

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: "message",
        text: messageText,
        replyToId: currentReply?.id,
        replyToUsername: currentReply?.username,
        replyToMessage: currentReply?.message
      }));
      setIsSending(false);
    } else {
      try {
        const response = await apiRequest("POST", "/api/chat/messages", messagePayload);
        const newMessage = await response.json();
        setMessages(prev => {
          if (prev.some(m => m.id === newMessage.id)) return prev;
          return [...prev, newMessage];
        });
      } catch (error) {
        console.error("Failed to send message:", error);
        setInputValue(messageText);
        setReplyTo(currentReply);
      } finally {
        setIsSending(false);
      }
    }
  };

  if (!user) return null;

  if (minimized) {
    return (
      <Button
        onClick={onToggleMinimize}
        className="fixed bottom-4 right-4 rounded-full h-14 w-14 shadow-lg z-50"
        data-testid="button-expand-chat"
      >
        <MessageCircle className="h-6 w-6" />
        {onlineCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-green-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
            {onlineCount}
          </span>
        )}
      </Button>
    );
  }

  return (
    <Card className="fixed bottom-4 right-4 w-[40rem] h-96 flex flex-col shadow-xl z-50" data-testid="card-chat-panel">
      <CardHeader className="py-2 px-3 border-b flex flex-row items-center justify-between space-y-0">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-4 w-4" />
          <CardTitle className="text-sm font-medium">Live Chat</CardTitle>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Users className="h-3 w-3" />
            <span data-testid="text-online-count">{onlineCount}</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {connectionError && (
            <AlertCircle className="h-3 w-3 text-yellow-500" title="Using fallback mode" />
          )}
          <div 
            className={`h-2 w-2 rounded-full ${isConnected ? 'bg-green-500' : connectionError ? 'bg-yellow-500' : 'bg-red-500'}`}
            title={isConnected ? 'Connected' : connectionError ? 'Fallback mode' : 'Connecting...'}
          />
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6"
            onClick={onToggleMinimize}
            data-testid="button-minimize-chat"
          >
            <ChevronDown className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="flex-1 p-0 flex flex-col overflow-hidden">
        <ScrollArea className="flex-1">
          <div 
            ref={scrollViewportRef}
            className="p-2 space-y-2 h-full overflow-y-auto"
            style={{ maxHeight: 'calc(24rem - 8rem)' }}
          >
            {messages.length === 0 && (
              <div className="text-center text-sm text-muted-foreground py-8">
                No messages yet. Start the conversation!
              </div>
            )}
            {messages.map((msg) => (
              <div 
                key={msg.id} 
                className={`text-sm ${msg.userId === user.id ? 'text-right' : ''}`}
                data-testid={`chat-message-${msg.id}`}
              >
                <div 
                  className={`inline-block max-w-[85%] rounded-lg px-3 py-1.5 cursor-pointer hover:opacity-90 transition-opacity ${
                    msg.userId === user.id 
                      ? 'bg-primary text-primary-foreground' 
                      : 'bg-muted'
                  }`}
                  onClick={() => handleReply(msg)}
                  title="Click to reply"
                >
                  {msg.replyToId && (
                    <div className={`text-[10px] mb-1 px-2 py-0.5 rounded border-l-2 ${
                      msg.userId === user.id 
                        ? 'bg-primary-foreground/10 border-primary-foreground/50' 
                        : 'bg-background/50 border-muted-foreground/50'
                    }`}>
                      <span className="font-semibold">@{msg.replyToUsername}</span>
                      <span className="opacity-70 ml-1">{msg.replyToMessage}</span>
                    </div>
                  )}
                  {msg.userId !== user.id && (
                    <div className="font-semibold text-xs opacity-70">{msg.username}</div>
                  )}
                  <div className="break-words">{msg.message}</div>
                  <div className="text-[10px] opacity-50 mt-0.5 flex items-center gap-1 justify-end">
                    <Reply className="h-2.5 w-2.5" />
                    {format(new Date(msg.createdAt), 'HH:mm')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
        
        {replyTo && (
          <div className="px-2 py-1.5 border-t bg-muted/50 flex items-center gap-2">
            <Reply className="h-3 w-3 text-muted-foreground" />
            <div className="flex-1 text-xs truncate">
              <span className="font-semibold">@{replyTo.username}</span>
              <span className="text-muted-foreground ml-1">{replyTo.message}</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-5 w-5"
              onClick={cancelReply}
              data-testid="button-cancel-reply"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        )}
        
        <form onSubmit={sendMessage} className="p-2 border-t flex gap-2">
          <Input
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={replyTo ? `Reply to @${replyTo.username}...` : "Type a message..."}
            className="flex-1 h-8 text-sm"
            disabled={isSending}
            data-testid="input-chat-message"
          />
          <Button 
            type="submit" 
            size="icon" 
            className="h-8 w-8"
            disabled={isSending || !inputValue.trim()}
            data-testid="button-send-message"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
