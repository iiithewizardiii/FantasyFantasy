import { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Character, Ability, Trait, CharacterLogEntry } from "@shared/schema";
import { Shield, Swords, Crosshair, Heart, Trophy, X, ChevronDown, Send, Loader2, MessageCircle } from "lucide-react";

interface CharacterPreviewModalProps {
  characterId: number | null;
  isOpen: boolean;
  onClose: () => void;
}

interface CharacterModalStats {
  position: string;
  positionSlug: string;
  posRank: number;
  battles: number;
  seasonPts: number;
  avgPts: number;
  rosterPercentage: number;
}

type ModalTab = 'overview' | 'news' | 'stats' | 'log' | 'projections' | 'chat';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const POSITION_ICONS: Record<string, typeof Shield> = {
  tank: Shield,
  striker: Swords,
  slinger: Crosshair,
  support: Heart,
};

interface CharacterLogResponse {
  logs: CharacterLogEntry[];
  seasons: { id: number; name: string; isActive: boolean }[];
  currentSeasonId: number | null;
  currentSeasonName: string | null;
}

export default function CharacterPreviewModal({ characterId, isOpen, onClose }: CharacterPreviewModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('overview');
  const [selectedSeasonFilter, setSelectedSeasonFilter] = useState<string>('current');
  const [selectedLogEntry, setSelectedLogEntry] = useState<CharacterLogEntry | null>(null);
  
  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const { data: character, isLoading, isError } = useQuery<Character>({
    queryKey: [`/api/characters/${characterId}`],
    enabled: isOpen && characterId !== null,
    staleTime: 30000,
  });

  const { data: modalStats } = useQuery<CharacterModalStats>({
    queryKey: [`/api/characters/${characterId}/modal-stats`],
    enabled: isOpen && characterId !== null,
    staleTime: 30000,
  });

  const { data: abilities = [] } = useQuery<Ability[]>({
    queryKey: ["/api/abilities"],
    enabled: isOpen,
    staleTime: 60000,
  });

  const { data: traits = [] } = useQuery<Trait[]>({
    queryKey: ["/api/traits"],
    enabled: isOpen,
    staleTime: 60000,
  });

  // Build the log API URL based on season selection
  const getLogUrl = (): string => {
    const base = `/api/characters/${characterId}/log`;
    if (selectedSeasonFilter === 'all') return `${base}?seasonId=all`;
    if (selectedSeasonFilter === 'current') return base;
    return `${base}?seasonId=${selectedSeasonFilter}`;
  };

  const { data: logData, isLoading: logLoading } = useQuery<CharacterLogResponse>({
    queryKey: [getLogUrl()],
    enabled: isOpen && characterId !== null && activeTab === 'log',
    staleTime: 30000,
  });

  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getAbilityName = (abilityId: string | number) => {
    const id = typeof abilityId === 'string' ? parseInt(abilityId, 10) : abilityId;
    const ability = abilities.find(a => a.id === id);
    return ability ? ability.name : `Ability #${id}`;
  };

  const getTraitName = (traitId: string | number) => {
    const id = typeof traitId === 'string' ? parseInt(traitId, 10) : traitId;
    const trait = traits.find(t => t.id === id);
    return trait ? trait.name : `Trait #${id}`;
  };

  const defaultPortrait = "https://images.unsplash.com/photo-1589656966895-2f33e7653819?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=200";
  const defaultBackgroundImage = "https://images.unsplash.com/photo-1518562180175-34a163b1a9a6?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=200";
  
  const getDisplayUrl = (val: string | undefined): string | undefined => {
    if (!val) return undefined;
    if (val.startsWith("imageref:")) {
      const imageId = val.replace("imageref:", "");
      return `/api/images/${imageId}/file`;
    }
    return val;
  };
  
  const backgroundImage = getDisplayUrl(character?.headerImage) || defaultBackgroundImage;

  const hpPercentage = character && character.maxHp > 0 
    ? Math.max(0, Math.min(100, (character.currentHp / character.maxHp) * 100)) 
    : 0;

  const PositionIcon = modalStats?.positionSlug ? POSITION_ICONS[modalStats.positionSlug] : null;

  const tabs: { id: ModalTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'news', label: 'News' },
    { id: 'stats', label: 'Stats' },
    { id: 'log', label: 'Log' },
    { id: 'projections', label: 'Projections' },
    { id: 'chat', label: 'Chat' },
  ];
  
  // Scroll chat to bottom when messages update
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages]);
  
  // Clear chat when character changes or modal closes
  useEffect(() => {
    if (!isOpen) {
      setChatMessages([]);
      setNewMessage('');
    }
  }, [isOpen, characterId]);
  
  // Handle sending chat message
  const handleSendMessage = async () => {
    if (!newMessage.trim() || isStreaming || !characterId) return;
    
    const userMessage: ChatMessage = { role: 'user', content: newMessage };
    setChatMessages(prev => [...prev, userMessage]);
    setNewMessage('');
    setIsStreaming(true);
    
    const assistantMessage: ChatMessage = { role: 'assistant', content: '' };
    setChatMessages(prev => [...prev, assistantMessage]);
    
    try {
      const response = await fetch(`/api/characters/${characterId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          message: userMessage.content,
          conversationHistory: chatMessages,
        }),
      });
      
      if (!response.ok) throw new Error('Chat request failed');
      
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      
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
                if (parsed.content) {
                  setChatMessages(prev => {
                    const updated = [...prev];
                    const lastMsg = updated[updated.length - 1];
                    if (lastMsg?.role === 'assistant') {
                      lastMsg.content += parsed.content;
                    }
                    return updated;
                  });
                }
              } catch {}
            }
          }
        }
      }
    } catch (error) {
      console.error('Chat error:', error);
      setChatMessages(prev => {
        const updated = [...prev];
        const lastMsg = updated[updated.length - 1];
        if (lastMsg?.role === 'assistant' && !lastMsg.content) {
          lastMsg.content = 'Sorry, I encountered an error. Please try again.';
        }
        return updated;
      });
    } finally {
      setIsStreaming(false);
    }
  };
  
  const handleChatKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) { onClose(); setActiveTab('overview'); } }}>
      <DialogContent className="max-w-md w-full min-h-[810px] h-[810px] max-h-[90vh] p-0 overflow-hidden bg-background border-2 border-secondary/50 flex flex-col">
        {isLoading ? (
          <div className="p-8 flex items-center justify-center">
            <div className="animate-pulse text-foreground/60 font-medieval">Loading character...</div>
          </div>
        ) : isError || !character ? (
          <div className="p-8 flex items-center justify-center">
            <div className="text-destructive font-ui">Failed to load character</div>
          </div>
        ) : (
          <div className="fantasy-border-inner flex flex-col h-full">
            {/* Fixed Header Section */}
            <div className="flex-shrink-0">
              <div className="relative">
                <div className="h-28 bg-cover bg-center" style={{ backgroundImage: `url('${backgroundImage}')` }}></div>
                
                <div className="absolute bottom-0 left-0 w-full p-3 bg-gradient-to-t from-background to-transparent">
                  <div className="flex items-end space-x-3">
                    <img 
                      className="w-16 h-16 rounded-lg border-2 border-secondary object-cover" 
                      src={character.portrait || defaultPortrait} 
                      alt="Character portrait" 
                    />
                    <div>
                      <h3 className="text-xl font-medieval text-foreground">
                        {character.name || "Unnamed Character"}
                      </h3>
                      <div className="flex items-center text-sm text-foreground/80 font-ui">
                        <span>{character.race || "Unknown"}</span>
                        <span className="mx-1">•</span>
                        <span>{character.sex || "Unknown"}</span>
                        <span className="mx-1">•</span>
                        <span>{character.class || "Unknown"}</span>
                        <span className="mx-1">•</span>
                        <span>Lvl {character.level || 1}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="px-4 pt-4">
                <div className="mb-4 flex items-center gap-2 flex-wrap">
                  {character.faction && (
                    <span className="px-2 py-1 bg-primary/20 rounded text-primary text-xs font-ui">
                      <i className="fas fa-crown mr-1"></i>
                      {character.faction}
                    </span>
                  )}
                  {modalStats?.position && (
                    <span className="px-2 py-1 bg-secondary/20 rounded text-secondary text-xs font-ui flex items-center gap-1">
                      {PositionIcon && <PositionIcon className="w-3 h-3" />}
                      {modalStats.position}
                    </span>
                  )}
                </div>

                <div className="mb-4 p-3 border border-border/50 rounded-lg bg-muted/20">
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div>
                      <div className="text-lg font-bold text-primary">
                        {modalStats?.posRank || '-'}
                      </div>
                      <div className="text-xs text-muted-foreground uppercase">Pos Rank</div>
                    </div>
                    <div>
                      <div className="text-lg font-bold text-primary">
                        {modalStats?.avgPts || '0'}
                      </div>
                      <div className="text-xs text-muted-foreground uppercase">Avg Pts</div>
                    </div>
                    <div>
                      <div className="text-lg font-bold text-primary">
                        {modalStats?.seasonPts || '0'}
                      </div>
                      <div className="text-xs text-muted-foreground uppercase">Season Pts</div>
                    </div>
                    <div>
                      <div className="text-lg font-bold text-primary">
                        {modalStats?.rosterPercentage || '0'}%
                      </div>
                      <div className="text-xs text-muted-foreground uppercase">% Rost</div>
                    </div>
                  </div>
                </div>

                <div className="flex border-b border-border overflow-x-auto">
                  {tabs.map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3 py-2 text-sm font-ui whitespace-nowrap transition-colors ${
                        activeTab === tab.id 
                          ? 'text-primary border-b-2 border-primary' 
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Scrollable Content Section */}
            <div className="flex-1 overflow-y-auto px-4 pb-4 pt-[5px]">
              {activeTab === 'log' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-ui text-foreground">
                      {selectedSeasonFilter === 'current' 
                        ? logData?.currentSeasonName || 'Current Season'
                        : selectedSeasonFilter === 'all'
                        ? 'All Seasons'
                        : logData?.seasons.find(s => s.id.toString() === selectedSeasonFilter)?.name || 'Season'}
                    </span>
                    <Select value={selectedSeasonFilter} onValueChange={setSelectedSeasonFilter}>
                      <SelectTrigger className="w-32 h-8 text-xs">
                        <SelectValue placeholder="Season" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="current">Current</SelectItem>
                        <SelectItem value="all">All Seasons</SelectItem>
                        {logData?.seasons.filter(s => !s.isActive).map(s => (
                          <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {logLoading ? (
                    <div className="py-8 text-center text-muted-foreground text-sm">Loading log...</div>
                  ) : logData?.logs.length === 0 ? (
                    <div className="py-8 text-center text-muted-foreground text-sm">No events found for this season.</div>
                  ) : (
                    <div className="border border-border rounded overflow-hidden">
                      <table className="w-full text-xs">
                        <thead className="bg-muted/50">
                          <tr>
                            <th className="text-left px-2 py-1.5 font-medium text-muted-foreground">Date</th>
                            <th className="text-left px-2 py-1.5 font-medium text-muted-foreground">Event</th>
                            <th className="text-center px-2 py-1.5 font-medium text-muted-foreground">W/L</th>
                            <th className="text-right px-2 py-1.5 font-medium text-muted-foreground">Pts</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {logData?.logs.map((log, idx) => (
                            <tr key={`${log.type}-${log.id}`} className="hover:bg-muted/30">
                              <td className="px-2 py-1.5 text-muted-foreground">{formatDate(log.date)}</td>
                              <td className="px-2 py-1.5 text-foreground truncate max-w-[120px]" title={log.eventName}>
                                <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 ${log.type === 'moment' ? 'bg-purple-500' : 'bg-blue-500'}`}></span>
                                {log.eventName}
                              </td>
                              <td className="px-2 py-1.5 text-center">
                                <span className={`font-medium ${log.won ? 'text-green-500' : 'text-red-500'}`}>
                                  {log.won ? 'W' : 'L'}
                                </span>
                              </td>
                              <td className="px-2 py-1.5 text-right">
                                <button 
                                  onClick={() => setSelectedLogEntry(log)}
                                  className={`font-medium cursor-pointer hover:underline ${log.points >= 0 ? 'text-green-500' : 'text-red-500'}`}
                                >
                                  {log.points >= 0 ? '+' : ''}{log.points}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : activeTab === 'overview' ? (
                <>
                  <div className="mb-4">
                    <div className="flex justify-between items-center text-xs font-ui mb-1">
                      <span className="text-foreground/80">HP</span>
                      <span className="text-foreground">
                        {character.currentHp || 0}/{character.maxHp || 0}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-background/50 rounded-full overflow-hidden border border-foreground/20">
                      <div className="h-full bg-accent" style={{ width: `${hpPercentage}%` }}></div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-2 mb-3">
                    <div className="text-center">
                      <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                        <span className="text-primary font-medieval text-sm">{character.strength}</span>
                      </div>
                      <span className="text-foreground/80 text-xs font-ui">STR</span>
                    </div>
                    <div className="text-center">
                      <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                        <span className="text-primary font-medieval text-sm">{character.intelligence}</span>
                      </div>
                      <span className="text-foreground/80 text-xs font-ui">INT</span>
                    </div>
                    <div className="text-center">
                      <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                        <span className="text-primary font-medieval text-sm">{character.awareness}</span>
                      </div>
                      <span className="text-foreground/80 text-xs font-ui">AWR</span>
                    </div>
                    <div className="text-center">
                      <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                        <span className="text-primary font-medieval text-sm">{character.speed}</span>
                      </div>
                      <span className="text-foreground/80 text-xs font-ui">SPD</span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-2 mb-4">
                    <div className="text-center">
                      <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                        <span className="text-primary font-medieval text-sm">{character.charisma}</span>
                      </div>
                      <span className="text-foreground/80 text-xs font-ui">CHA</span>
                    </div>
                    <div className="text-center">
                      <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                        <span className="text-primary font-medieval text-sm">{character.accuracy}</span>
                      </div>
                      <span className="text-foreground/80 text-xs font-ui">ACC</span>
                    </div>
                    <div className="text-center">
                      <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                        <span className="text-primary font-medieval text-sm">{character.xFactor}</span>
                      </div>
                      <span className="text-foreground/80 text-xs font-ui">XF</span>
                    </div>
                    <div className="text-center">
                      <div className="w-10 h-10 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                        <span className="text-primary font-medieval text-sm">{character.constitution}</span>
                      </div>
                      <span className="text-foreground/80 text-xs font-ui">CON</span>
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <h4 className="text-secondary font-medieval text-sm mb-2">Abilities</h4>
                    {character.abilities && character.abilities.length > 0 ? (
                      <div className="space-y-1.5 max-h-32 overflow-y-auto">
                        {character.abilities.map((abilityId, index) => (
                          <div key={index} className="p-1.5 bg-primary/10 rounded flex items-center">
                            <i className="fas fa-bolt text-primary mr-2 text-xs"></i>
                            <span className="text-foreground text-sm font-ui">{getAbilityName(abilityId)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-1.5 bg-primary/10 rounded flex items-center opacity-50">
                        <span className="text-foreground text-sm font-ui">No abilities</span>
                      </div>
                    )}
                  </div>
                  
                  <div>
                    <h4 className="text-secondary font-medieval text-sm mb-2">Traits</h4>
                    {character.traits && character.traits.length > 0 ? (
                      <div className="space-y-1.5 max-h-32 overflow-y-auto">
                        {character.traits.map((traitId, index) => (
                          <div key={index} className="p-1.5 bg-primary/10 rounded flex items-center">
                            <i className="fas fa-scroll text-primary mr-2 text-xs"></i>
                            <span className="text-foreground text-sm font-ui">{getTraitName(traitId)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-1.5 bg-primary/10 rounded flex items-center opacity-50">
                        <span className="text-foreground text-sm font-ui">No traits</span>
                      </div>
                    )}
                  </div>
                </>
              ) : activeTab === 'chat' ? (
                <div className="flex flex-col h-full -mt-1">
                  {/* Chat messages area */}
                  <div 
                    ref={chatScrollRef}
                    className="flex-1 overflow-y-auto space-y-3 pb-3 min-h-[280px] max-h-[280px]"
                  >
                    {chatMessages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full text-center py-8">
                        <MessageCircle className="w-12 h-12 text-muted-foreground/30 mb-3" />
                        <p className="text-muted-foreground text-sm">No messages yet.</p>
                        <p className="text-muted-foreground/60 text-xs mt-1">
                          Start a conversation with {character?.name || 'this character'}!
                        </p>
                      </div>
                    ) : (
                      chatMessages.map((msg, idx) => (
                        <div
                          key={idx}
                          className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                          {msg.role === 'assistant' && (
                            <img
                              src={character?.portrait || defaultPortrait}
                              alt={character?.name}
                              className="w-8 h-8 rounded-full object-cover flex-shrink-0 border border-secondary/50"
                            />
                          )}
                          <div
                            className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${
                              msg.role === 'user'
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-muted text-foreground'
                            }`}
                          >
                            {msg.content || (isStreaming && idx === chatMessages.length - 1 ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : null)}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  
                  {/* Chat input */}
                  <div className="flex gap-2 pt-2 border-t border-border">
                    <Input
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyDown={handleChatKeyDown}
                      placeholder={`Message ${character?.name || 'character'}...`}
                      disabled={isStreaming}
                      className="flex-1 text-sm"
                    />
                    <Button
                      onClick={handleSendMessage}
                      disabled={!newMessage.trim() || isStreaming}
                      size="icon"
                    >
                      {isStreaming ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center">
                  <div className="text-muted-foreground font-ui text-lg mb-2">Coming Soon</div>
                  <div className="text-muted-foreground/60 text-sm">
                    The {tabs.find(t => t.id === activeTab)?.label} section is under development.
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>

      {/* Points Breakdown Overlay */}
      {selectedLogEntry && (
        <Dialog open={true} onOpenChange={() => setSelectedLogEntry(null)}>
          <DialogContent className="max-w-sm p-0 overflow-hidden bg-background border-2 border-secondary/50">
            <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-medieval text-lg text-foreground">Points Breakdown</h3>
                <button 
                  onClick={() => setSelectedLogEntry(null)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Event:</span>
                  <span className="text-foreground font-medium">{selectedLogEntry.eventName}</span>
                </div>
                
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Type:</span>
                  <span className={`px-2 py-0.5 rounded text-xs ${selectedLogEntry.type === 'moment' ? 'bg-purple-500/20 text-purple-400' : 'bg-blue-500/20 text-blue-400'}`}>
                    {selectedLogEntry.type === 'moment' ? 'Moment' : 'Battle'}
                  </span>
                </div>
                
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Result:</span>
                  <span className={`font-medium ${selectedLogEntry.won ? 'text-green-500' : 'text-red-500'}`}>
                    {selectedLogEntry.won ? 'Win' : 'Loss'}
                  </span>
                </div>
                
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Date:</span>
                  <span className="text-foreground">{new Date(selectedLogEntry.date).toLocaleDateString()}</span>
                </div>
                
                {selectedLogEntry.seasonName && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Season:</span>
                    <span className="text-foreground">{selectedLogEntry.seasonName}</span>
                  </div>
                )}
                
                <div className="border-t border-border pt-3 mt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground font-medium">Total Points:</span>
                    <span className={`text-xl font-bold ${selectedLogEntry.points >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {selectedLogEntry.points >= 0 ? '+' : ''}{selectedLogEntry.points}
                    </span>
                  </div>
                </div>
                
                {/* Details for Moments */}
                {selectedLogEntry.type === 'moment' && selectedLogEntry.checkDetails && (
                  <div className="border-t border-border pt-3 mt-3 space-y-2">
                    <div className="text-xs text-muted-foreground font-medium uppercase">Check Details</div>
                    <div className="bg-muted/30 rounded p-2 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Check Type:</span>
                        <span className="text-foreground capitalize">{selectedLogEntry.checkDetails.checkType}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Target:</span>
                        <span className="text-foreground capitalize">{selectedLogEntry.checkDetails.checkTarget}</span>
                      </div>
                      {selectedLogEntry.checkDetails.rollResult !== undefined && (
                        <>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Roll:</span>
                            <span className="text-foreground">
                              {selectedLogEntry.checkDetails.rollResult} ({selectedLogEntry.checkDetails.rollMin}-{selectedLogEntry.checkDetails.rollMax})
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Stat Value:</span>
                            <span className="text-foreground">{String(selectedLogEntry.checkDetails.actualValue)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Total vs Threshold:</span>
                            <span className="text-foreground">
                              {selectedLogEntry.checkDetails.totalValue} vs {selectedLogEntry.checkDetails.checkThreshold}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}
                
                {/* Details for Battles - Points Breakdown */}
                {selectedLogEntry.type === 'battle' && selectedLogEntry.metadata?.breakdown && Array.isArray(selectedLogEntry.metadata.breakdown) && selectedLogEntry.metadata.breakdown.length > 0 && (
                  <div className="border-t border-border pt-3 mt-3 space-y-2">
                    <div className="text-xs text-muted-foreground font-medium uppercase">Points Breakdown</div>
                    <div className="bg-muted/30 rounded p-2 text-xs space-y-2">
                      {selectedLogEntry.metadata.breakdown.map((entry: { scoringEntryName: string; amount: number; pointsPerUnit: number; totalPoints: number }, idx: number) => (
                        <div key={idx} className="flex justify-between items-center">
                          <span className="text-muted-foreground">{entry.scoringEntryName}:</span>
                          <span className="text-foreground">
                            {entry.amount} × {entry.pointsPerUnit} = <span className="text-green-500 font-medium">+{entry.totalPoints}</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* Battle Stats */}
                {selectedLogEntry.type === 'battle' && selectedLogEntry.metadata?.stats && (
                  <div className="border-t border-border pt-3 mt-3 space-y-2">
                    <div className="text-xs text-muted-foreground font-medium uppercase">Battle Stats</div>
                    <div className="bg-muted/30 rounded p-2 text-xs space-y-1">
                      {selectedLogEntry.metadata.stats.damageDealt !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Damage Dealt:</span>
                          <span className="text-foreground">{selectedLogEntry.metadata.stats.damageDealt}</span>
                        </div>
                      )}
                      {selectedLogEntry.metadata.stats.kills !== undefined && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Kills:</span>
                          <span className="text-foreground">{selectedLogEntry.metadata.stats.kills}</span>
                        </div>
                      )}
                      {selectedLogEntry.metadata.stats.healingDone !== undefined && selectedLogEntry.metadata.stats.healingDone > 0 && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Healing Done:</span>
                          <span className="text-foreground">{selectedLogEntry.metadata.stats.healingDone}</span>
                        </div>
                      )}
                      {selectedLogEntry.metadata.stats.healingReceived !== undefined && selectedLogEntry.metadata.stats.healingReceived > 0 && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Healing Received:</span>
                          <span className="text-foreground">{selectedLogEntry.metadata.stats.healingReceived}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </Dialog>
  );
}
