import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { MapPin as MapPinIcon, Users, Clock, Swords, Trophy, Loader2, Check, ChevronDown, ChevronUp, Target, Shield, ArrowRight, Skull, Heart, BarChart3 } from "lucide-react";
import { type Event, type Scenario } from "@shared/schema";
import { ActiveBattleCountdown, ActiveBattlePlaceholder, isScenarioBattleActive, useActiveBattleState } from "@/components/ActiveBattleCountdown";

interface ScenarioExecution {
  id: number;
  scenarioId: number;
  eventId: number | null;
  executionType: 'test' | 'event';
  results: any;
  executedAt: string;
  executedById: number | null;
}

// Feed event with inline category data from optimized endpoint
interface FeedEvent extends Event {
  category: { id: number; name: string; color: string } | null;
}

interface FeedResponse {
  events: FeedEvent[];
  total: number;
  hasMore: boolean;
}

const formatEventDate = (event: Event): string => {
  if (!event.month || !event.day) return `Year ${event.year}`;
  
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  
  return `${monthNames[event.month - 1]} ${event.day}, ${event.year}`;
};

interface FeedProps {
  variant?: 'full' | 'dashboard';
}

export function Feed({ variant = 'full' }: FeedProps) {
  const [selectedEvent, setSelectedEvent] = useState<FeedEvent | null>(null);
  const [fullEventData, setFullEventData] = useState<Event | null>(null);
  const [loadingFullEvent, setLoadingFullEvent] = useState(false);
  const [executionResults, setExecutionResults] = useState<any>(null);
  const [loadingExecution, setLoadingExecution] = useState(false);
  const [expandedMatches, setExpandedMatches] = useState<Set<string>>(new Set());
  
  const { isActive: isBattleActive } = useActiveBattleState(
    selectedEvent?.scenarioExecutedAt,
    (selectedEvent as any)?.scenarioDurationMinutes
  );
  
  // Use slim endpoint for dashboard, full endpoint otherwise
  const feedEndpoint = variant === 'dashboard' ? '/api/feed/dashboard' : '/api/feed';

  const toggleMatchExpanded = (matchId: string) => {
    setExpandedMatches(prev => {
      const next = new Set(prev);
      if (next.has(matchId)) {
        next.delete(matchId);
      } else {
        next.add(matchId);
      }
      return next;
    });
  };

  // Use optimized feed endpoint - single request with inline category data
  // Dashboard uses slim endpoint with longer cache, full uses regular endpoint
  const { data: feedData, isLoading } = useQuery<FeedResponse>({
    queryKey: [feedEndpoint],
    staleTime: variant === 'dashboard' ? 120000 : 60000, // 2 min for dashboard, 1 min for full
  });

  // Scenarios only needed when viewing event details with scenario data
  // Lazy loaded with longer staleTime since scenarios rarely change
  const { data: scenarios = [] } = useQuery<Scenario[]>({
    queryKey: ["/api/scenarios"],
    staleTime: 300000, // 5 minutes
  });

  const publishedEvents = feedData?.events || [];

  const getScenarioById = (id: number | null) => {
    if (!id) return null;
    return scenarios.find((s: Scenario) => s.id === id);
  };

  // Fetch full event data (including imageUrl) when dialog opens
  useEffect(() => {
    const fetchFullEvent = async () => {
      if (!selectedEvent) {
        setFullEventData(null);
        return;
      }

      setLoadingFullEvent(true);
      try {
        const response = await fetch(`/api/world-events/${selectedEvent.id}`);
        if (response.ok) {
          const event = await response.json();
          setFullEventData(event);
        }
      } catch (error) {
        console.error('Error fetching full event data:', error);
      } finally {
        setLoadingFullEvent(false);
      }
    };

    fetchFullEvent();
  }, [selectedEvent]);

  // Fetch execution results when a scenario event is selected
  useEffect(() => {
    const fetchExecutionResults = async () => {
      if (!selectedEvent) {
        setExecutionResults(null);
        return;
      }

      const eventAny = selectedEvent as any;
      if (eventAny.scenarioExecutionId) {
        setLoadingExecution(true);
        try {
          const response = await fetch(`/api/scenario-executions/${eventAny.scenarioExecutionId}`);
          if (response.ok) {
            const execution: ScenarioExecution = await response.json();
            setExecutionResults(execution.results);
          } else {
            setExecutionResults(eventAny.scenarioResults || null);
          }
        } catch (error) {
          console.error('Error fetching execution results:', error);
          setExecutionResults(eventAny.scenarioResults || null);
        } finally {
          setLoadingExecution(false);
        }
      } else if (eventAny.scenarioResults) {
        setExecutionResults(eventAny.scenarioResults);
      } else {
        setExecutionResults(null);
      }
    };

    fetchExecutionResults();
  }, [selectedEvent]);

  return (
    <>
      <Card className="flex flex-col h-full" data-testid="feed-panel">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <Link href="/chronicles" className="hover:text-primary transition-colors">
              <CardTitle className="text-lg cursor-pointer hover:underline">Chronicles Feed</CardTitle>
            </Link>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
              <span className="text-xs text-muted-foreground">Live</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 flex-1 min-h-0">
          <ScrollArea className="h-full">
            <div className="px-4 pb-4 space-y-3">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : publishedEvents.length === 0 ? (
                <div className="text-sm text-muted-foreground text-center py-8">
                  No events have been published yet
                </div>
              ) : (
                publishedEvents.map((event) => (
                    <div
                      key={event.id}
                      className="border rounded-lg p-3 cursor-pointer hover:bg-accent transition-colors"
                      onClick={() => setSelectedEvent(event)}
                      data-testid={`feed-event-${event.id}`}
                    >
                      <div className="flex items-start gap-2 mb-2">
                        {event.category && (
                          <Badge 
                            className="text-xs px-1.5 py-0.5 flex-shrink-0"
                            style={{ backgroundColor: event.category.color }}
                          >
                            {event.category.name}
                          </Badge>
                        )}
                        {isScenarioBattleActive(event.scenarioExecutedAt, (event as any).scenarioDurationMinutes) && (
                          <ActiveBattleCountdown 
                            scenarioExecutedAt={event.scenarioExecutedAt} 
                            scenarioDurationMinutes={(event as any).scenarioDurationMinutes}
                          />
                        )}
                        <h4 className="text-sm font-semibold leading-tight flex-1">
                          {event.title}
                        </h4>
                      </div>
                      
                      <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                        {event.description}
                      </p>
                      
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatEventDate(event)}
                        </div>
                        {event.location && (
                          <div className="flex items-center gap-1">
                            <MapPinIcon className="h-3 w-3" />
                            <span className="truncate max-w-[100px]">{event.location}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Event Detail Dialog */}
      <Dialog open={!!selectedEvent} onOpenChange={() => setSelectedEvent(null)}>
        {selectedEvent && (
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" data-testid="dialog-feed-event-detail">
            <DialogHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <DialogTitle className="text-2xl mb-2">{selectedEvent.title}</DialogTitle>
                  <DialogDescription>
                    {formatEventDate(selectedEvent)}
                    {selectedEvent.hour !== null && selectedEvent.minute !== null && (
                      <span> at {selectedEvent.hour}:{selectedEvent.minute.toString().padStart(2, '0')}</span>
                    )}
                  </DialogDescription>
                </div>
                {selectedEvent.category && (
                  <Badge style={{ backgroundColor: selectedEvent.category.color }}>
                    {selectedEvent.category.name}
                  </Badge>
                )}
              </div>
            </DialogHeader>

            <div className="space-y-6 mt-4">
              {/* Load image on-demand from full event data */}
              {loadingFullEvent ? (
                <div className="rounded-lg overflow-hidden bg-muted aspect-[16/9] flex items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : fullEventData?.imageUrl ? (
                <div className="rounded-lg overflow-hidden">
                  {/\.(mp4|webm|ogg|mov)$/i.test(fullEventData.imageUrl) || /^data:video\//i.test(fullEventData.imageUrl) ? (
                    <video
                      src={fullEventData.imageUrl}
                      controls
                      autoPlay
                      muted
                      loop
                      className="w-full aspect-[16/9] object-cover"
                    />
                  ) : (
                    <img
                      src={fullEventData.imageUrl}
                      alt={fullEventData.imageAltText || selectedEvent.title}
                      className="w-full aspect-[16/9] object-cover"
                    />
                  )}
                </div>
              ) : null}

              <div>
                <h3 className="font-semibold mb-2">Description</h3>
                <p className="text-muted-foreground">{selectedEvent.description}</p>
              </div>

              {selectedEvent.location && (
                <div>
                  <h3 className="font-semibold mb-2 flex items-center gap-2">
                    <MapPinIcon className="h-4 w-4" />
                    Location
                  </h3>
                  <p className="text-muted-foreground">{selectedEvent.location}</p>
                </div>
              )}

              {fullEventData?.participants && fullEventData.participants.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-2 flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Participants
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {fullEventData.participants.map((participant: string, idx: number) => (
                      <Badge key={idx} variant="secondary">
                        {participant}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {fullEventData?.aiAssistance && (
                <div className="pt-4 border-t">
                  <Badge variant="outline">
                    AI Generated Event
                  </Badge>
                </div>
              )}

              {/* Scenario Results Section */}
              {selectedEvent.scenarioId && (
                <div className="pt-4 border-t">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <Swords className="h-4 w-4" />
                    Battle Scenario
                    {(selectedEvent as any).scenarioExecutionId && (
                      <Badge variant="outline" className="text-xs">
                        Execution #{(selectedEvent as any).scenarioExecutionId}
                      </Badge>
                    )}
                  </h3>
                  
                  {(() => {
                    const scenario = getScenarioById(selectedEvent.scenarioId);
                    return scenario && (
                      <div className="mb-3 text-sm text-muted-foreground">
                        <span className="font-medium text-foreground">{scenario.name}</span>
                        <span className="ml-2">({scenario.type})</span>
                      </div>
                    );
                  })()}

                  {selectedEvent.scenarioExecutedAt ? (
                    <>
                      {isBattleActive ? (
                        <div className="space-y-4">
                          <ActiveBattleCountdown 
                            scenarioExecutedAt={selectedEvent.scenarioExecutedAt} 
                            scenarioDurationMinutes={(selectedEvent as any).scenarioDurationMinutes}
                            className="mb-2"
                          />
                          <Tabs defaultValue="summary" className="w-full">
                            <TabsList className="mb-4 flex-wrap h-auto gap-1">
                              <TabsTrigger value="summary">Active Battle</TabsTrigger>
                              <TabsTrigger value="battlelog" disabled>Battle Log</TabsTrigger>
                              <TabsTrigger value="scores" disabled>Scores</TabsTrigger>
                              <TabsTrigger value="matches" disabled>Matches</TabsTrigger>
                            </TabsList>
                            <TabsContent value="summary">
                              <ActiveBattlePlaceholder />
                            </TabsContent>
                          </Tabs>
                        </div>
                      ) : loadingExecution ? (
                        <div className="flex items-center gap-2 py-4 text-muted-foreground">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Loading execution results...
                        </div>
                      ) : executionResults ? (
                        <Tabs defaultValue="summary" className="w-full">
                          <TabsList className="mb-4 flex-wrap h-auto gap-1">
                            <TabsTrigger value="summary">Summary</TabsTrigger>
                            <TabsTrigger value="battlelog">Battle Log ({executionResults.ffaResult?.roundLogs?.length ?? executionResults.teamBattleResult?.roundLogs?.length ?? 0} rounds)</TabsTrigger>
                            <TabsTrigger value="scores">Scores</TabsTrigger>
                            <TabsTrigger value="matches">Matches ({executionResults.matches?.length ?? 0})</TabsTrigger>
                          </TabsList>

                          {/* Summary Tab */}
                          <TabsContent value="summary" className="space-y-4">
                            {/* Overall Winner */}
                            <Card>
                              <CardHeader className="pb-2">
                                <CardTitle className="flex items-center gap-2 text-lg">
                                  <Trophy className="h-5 w-5" />
                                  Overall Winner
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="flex items-center justify-center gap-6">
                                  {/* Side 1 */}
                                  <div className={`text-center p-3 rounded-lg ${executionResults.overallWinner === 'side1' ? 'bg-green-600 text-white' : 'bg-muted'}`}>
                                    {executionResults.side1?.[0]?.portrait && (
                                      <div className="mb-2 flex justify-center">
                                        <img 
                                          src={executionResults.side1[0].portrait} 
                                          alt="Side 1" 
                                          className="w-14 h-14 rounded-full object-cover border-2 border-white/50"
                                        />
                                      </div>
                                    )}
                                    <div className="text-2xl font-bold">{executionResults.side1Wins ?? 0}</div>
                                    <div className={`text-sm ${executionResults.overallWinner === 'side1' ? 'text-green-100' : 'text-muted-foreground'}`}>{executionResults.overallWinner === 'side1' ? 'Side 1 Wins' : 'Side 1'}</div>
                                    <div className={`text-xs mt-1 ${executionResults.overallWinner === 'side1' ? 'text-green-100' : ''}`}>
                                      {(executionResults.side1 ?? []).map((c: any) => c.name).join(', ') || 'No combatants'}
                                    </div>
                                  </div>
                                  <div className="text-xl font-bold text-muted-foreground">VS</div>
                                  {/* Side 2 */}
                                  <div className={`text-center p-3 rounded-lg ${executionResults.overallWinner === 'side2' ? 'bg-green-600 text-white' : 'bg-muted'}`}>
                                    {executionResults.side2?.[0]?.portrait && (
                                      <div className="mb-2 flex justify-center">
                                        <img 
                                          src={executionResults.side2[0].portrait} 
                                          alt="Side 2" 
                                          className="w-14 h-14 rounded-full object-cover border-2 border-white/50"
                                        />
                                      </div>
                                    )}
                                    <div className="text-2xl font-bold">{executionResults.side2Wins ?? 0}</div>
                                    <div className={`text-sm ${executionResults.overallWinner === 'side2' ? 'text-green-100' : 'text-muted-foreground'}`}>{executionResults.overallWinner === 'side2' ? 'Side 2 Wins' : 'Side 2'}</div>
                                    <div className={`text-xs mt-1 ${executionResults.overallWinner === 'side2' ? 'text-green-100' : ''}`}>
                                      {(executionResults.side2 ?? []).map((c: any) => c.name).join(', ') || 'No combatants'}
                                    </div>
                                  </div>
                                </div>
                                <div className="text-center mt-3">
                                  <Badge variant={executionResults.overallWinner === 'tie' ? 'secondary' : 'default'} className="text-base px-3 py-1">
                                    {executionResults.overallWinner === 'tie' ? 'TIE' : executionResults.overallWinner === 'side1' ? 'Side 1 Wins!' : 'Side 2 Wins!'}
                                  </Badge>
                                </div>
                              </CardContent>
                            </Card>

                            {/* Team Scores Summary */}
                            {executionResults.scoringSummary && (
                              <Card>
                                <CardHeader className="pb-2">
                                  <CardTitle className="flex items-center gap-2 text-lg">
                                    <Target className="h-5 w-5" />
                                    Team Scores
                                  </CardTitle>
                                </CardHeader>
                                <CardContent>
                                  <div className="flex items-center justify-center gap-6">
                                    <div className={`text-center p-3 rounded-lg ${executionResults.scoringSummary.side1TotalPoints > executionResults.scoringSummary.side2TotalPoints ? 'bg-purple-600 text-white' : 'bg-muted'}`}>
                                      <div className="text-2xl font-bold">{executionResults.scoringSummary.side1TotalPoints}</div>
                                      <div className={`text-sm ${executionResults.scoringSummary.side1TotalPoints > executionResults.scoringSummary.side2TotalPoints ? 'text-purple-100' : 'text-muted-foreground'}`}>Side 1 Points</div>
                                    </div>
                                    <div className="text-xl font-bold text-muted-foreground">VS</div>
                                    <div className={`text-center p-3 rounded-lg ${executionResults.scoringSummary.side2TotalPoints > executionResults.scoringSummary.side1TotalPoints ? 'bg-purple-600 text-white' : 'bg-muted'}`}>
                                      <div className="text-2xl font-bold">{executionResults.scoringSummary.side2TotalPoints}</div>
                                      <div className={`text-sm ${executionResults.scoringSummary.side2TotalPoints > executionResults.scoringSummary.side1TotalPoints ? 'text-purple-100' : 'text-muted-foreground'}`}>Side 2 Points</div>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            )}

                            {/* Stats */}
                            <Card>
                              <CardHeader className="pb-2">
                                <CardTitle className="flex items-center gap-2 text-lg">
                                  <Clock className="h-5 w-5" />
                                  Battle Stats
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="grid grid-cols-3 gap-3 text-center">
                                  <div>
                                    <div className="text-xl font-bold">{executionResults.matches?.length ?? 0}</div>
                                    <div className="text-sm text-muted-foreground">Total Matches</div>
                                  </div>
                                  <div>
                                    <div className="text-xl font-bold">
                                      {executionResults.ffaResult?.totalRounds ?? executionResults.teamBattleResult?.totalRounds ?? (executionResults.matches ?? []).reduce((sum: number, m: any) => sum + (m.rounds ?? 0), 0)}
                                    </div>
                                    <div className="text-sm text-muted-foreground">Total Rounds</div>
                                  </div>
                                  <div>
                                    <div className="text-xl font-bold">{executionResults.executionTime ?? 0}ms</div>
                                    <div className="text-sm text-muted-foreground">Execution Time</div>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          </TabsContent>

                          {/* Battle Log Tab */}
                          <TabsContent value="battlelog" className="space-y-4">
                            {/* FFA Battle Log */}
                            {executionResults.ffaResult?.roundLogs && executionResults.ffaResult.roundLogs.length > 0 ? (
                              <>
                                {/* FFA Battle Stats Overview */}
                                <Card>
                                  <CardHeader className="pb-2">
                                    <CardTitle className="flex items-center gap-2 text-lg">
                                      <Swords className="h-5 w-5" />
                                      Free-For-All Battle Overview
                                    </CardTitle>
                                  </CardHeader>
                                  <CardContent>
                                    <div className="grid grid-cols-3 gap-4 text-center">
                                      <div className="p-3 rounded-lg bg-blue-500/20 border border-blue-400">
                                        <div className="text-2xl font-bold">{executionResults.ffaResult.totalRounds}</div>
                                        <div className="text-sm text-muted-foreground">Total Rounds</div>
                                      </div>
                                      <div className="p-3 rounded-lg bg-purple-500/20 border border-purple-400">
                                        <div className="text-2xl font-bold">{executionResults.ffaResult.participants?.length ?? 0}</div>
                                        <div className="text-sm text-muted-foreground">Combatants</div>
                                      </div>
                                      <div className="p-3 rounded-lg bg-green-500/20 border border-green-400">
                                        <div className="text-2xl font-bold">{executionResults.ffaResult.survivors?.length ?? 0}</div>
                                        <div className="text-sm text-muted-foreground">Survivors</div>
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>

                                {/* FFA Round-by-Round Battle Log */}
                                <Card>
                                  <CardHeader className="pb-3">
                                    <CardTitle className="flex items-center gap-2 text-lg">
                                      <Shield className="h-5 w-5" />
                                      Round-by-Round Combat Log
                                    </CardTitle>
                                  </CardHeader>
                                  <CardContent>
                                    <ScrollArea className="max-h-[400px]">
                                      <div className="space-y-3">
                                        {executionResults.ffaResult.roundLogs.map((roundLog: any, roundIndex: number) => (
                                          <Collapsible key={roundLog.roundNumber ?? roundIndex} defaultOpen={roundIndex < 3}>
                                            <Card className="border">
                                              <CollapsibleTrigger asChild>
                                                <CardHeader className="cursor-pointer hover:bg-muted/50 py-2 px-3">
                                                  <div className="flex items-center justify-between">
                                                    <span className="font-medium text-sm flex items-center gap-2">
                                                      <Shield className="h-4 w-4" />
                                                      Round {roundLog.roundNumber ?? roundIndex + 1}
                                                    </span>
                                                    <div className="flex items-center gap-2">
                                                      <Badge variant="outline" className="text-xs">
                                                        {roundLog.actions?.length ?? 0} actions
                                                      </Badge>
                                                      <Badge className="bg-green-600 text-white text-xs">
                                                        {roundLog.remainingAlive} alive
                                                      </Badge>
                                                      {roundLog.deaths?.length > 0 && (
                                                        <Badge variant="destructive" className="text-xs">
                                                          {roundLog.deaths.length} eliminated
                                                        </Badge>
                                                      )}
                                                      <ChevronDown className="h-4 w-4" />
                                                    </div>
                                                  </div>
                                                </CardHeader>
                                              </CollapsibleTrigger>
                                              <CollapsibleContent>
                                                <CardContent className="pt-0 pb-2 px-3 space-y-1">
                                                  {(roundLog.actions ?? []).map((action: any, actionIndex: number) => (
                                                    <div 
                                                      key={actionIndex} 
                                                      className={`p-2 rounded text-sm ${action.killed ? 'bg-red-500/20 border border-red-500' : 'bg-muted/50'}`}
                                                    >
                                                      <div className="flex items-center justify-between flex-wrap gap-1">
                                                        <div className="flex items-center gap-1">
                                                          <span className="font-semibold text-blue-400">{action.attackerName}</span>
                                                          <ArrowRight className="h-3 w-3 text-muted-foreground" />
                                                          <span className={action.killed ? 'text-red-400 line-through' : ''}>{action.targetName}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1">
                                                          <Badge variant="outline" className="text-xs">
                                                            -{action.damage} HP
                                                          </Badge>
                                                          <span className="text-xs text-muted-foreground">
                                                            ({action.targetHpAfter} HP left)
                                                          </span>
                                                          {action.killed && (
                                                            <Badge variant="destructive" className="text-xs">
                                                              <Skull className="h-3 w-3 mr-1" />
                                                              ELIMINATED
                                                            </Badge>
                                                          )}
                                                        </div>
                                                      </div>
                                                    </div>
                                                  ))}
                                                </CardContent>
                                              </CollapsibleContent>
                                            </Card>
                                          </Collapsible>
                                        ))}
                                      </div>
                                    </ScrollArea>
                                  </CardContent>
                                </Card>

                                {/* FFA Placements */}
                                {executionResults.ffaResult.placements && executionResults.ffaResult.placements.length > 0 && (
                                  <Card>
                                    <CardHeader className="pb-2">
                                      <CardTitle className="flex items-center gap-2 text-lg">
                                        <Trophy className="h-5 w-5" />
                                        Final Placements
                                      </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                      <div className="space-y-2">
                                        {executionResults.ffaResult.placements.map((placement: any) => {
                                          const participant = executionResults.ffaResult?.participants?.find((p: any) => p.id === placement.participantId);
                                          return (
                                            <div 
                                              key={placement.participantId}
                                              className={`flex items-center justify-between p-3 rounded ${
                                                placement.placement === 1 ? 'bg-yellow-500 text-white' :
                                                placement.placement === 2 ? 'bg-slate-400 text-white' :
                                                placement.placement === 3 ? 'bg-orange-500 text-white' :
                                                'bg-muted'
                                              }`}
                                            >
                                              <div className="flex items-center gap-3">
                                                <span className="font-bold text-lg">#{placement.placement}</span>
                                                <span className="font-semibold">{placement.name}</span>
                                              </div>
                                              <div className="flex items-center gap-4 text-sm">
                                                <span>{participant?.kills ?? 0} kills</span>
                                                <span>{participant?.damageDealt ?? 0} dmg</span>
                                                {participant?.isAlive ? (
                                                  <Badge variant="outline" className="bg-green-500/20 border-green-400">
                                                    <Heart className="h-3 w-3 mr-1" />
                                                    Survived
                                                  </Badge>
                                                ) : (
                                                  <span className="opacity-80">Round {participant?.eliminatedRound}</span>
                                                )}
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </CardContent>
                                  </Card>
                                )}
                              </>
                            ) : executionResults.teamBattleResult?.roundLogs && executionResults.teamBattleResult.roundLogs.length > 0 ? (
                              <>
                                {/* Team Battle Stats Overview */}
                                <Card>
                                  <CardHeader className="pb-2">
                                    <CardTitle className="flex items-center gap-2 text-lg">
                                      <Swords className="h-5 w-5" />
                                      Team Battle Overview
                                    </CardTitle>
                                  </CardHeader>
                                  <CardContent>
                                    <div className="grid grid-cols-3 gap-4 text-center">
                                      <div className="p-3 rounded-lg bg-blue-500/20 border border-blue-400">
                                        <div className="text-2xl font-bold">{executionResults.teamBattleResult.totalRounds}</div>
                                        <div className="text-sm text-muted-foreground">Total Rounds</div>
                                      </div>
                                      <div className="p-3 rounded-lg bg-green-500/20 border border-green-400">
                                        <div className="text-2xl font-bold">{executionResults.teamBattleResult.side1Stats?.survivors ?? 0}</div>
                                        <div className="text-sm text-muted-foreground">Side 1 Survivors</div>
                                      </div>
                                      <div className="p-3 rounded-lg bg-red-500/20 border border-red-400">
                                        <div className="text-2xl font-bold">{executionResults.teamBattleResult.side2Stats?.survivors ?? 0}</div>
                                        <div className="text-sm text-muted-foreground">Side 2 Survivors</div>
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>

                                {/* Team Round-by-Round Battle Log */}
                                <Card>
                                  <CardHeader className="pb-3">
                                    <CardTitle className="flex items-center gap-2 text-lg">
                                      <Shield className="h-5 w-5" />
                                      Round-by-Round Combat Log
                                    </CardTitle>
                                  </CardHeader>
                                  <CardContent>
                                    <ScrollArea className="max-h-[400px]">
                                      <div className="space-y-3">
                                        {executionResults.teamBattleResult.roundLogs.map((roundLog: any, roundIndex: number) => (
                                          <Collapsible key={roundLog.roundNumber ?? roundIndex} defaultOpen={roundIndex < 3}>
                                            <Card className="border">
                                              <CollapsibleTrigger asChild>
                                                <CardHeader className="cursor-pointer hover:bg-muted/50 py-2 px-3">
                                                  <div className="flex items-center justify-between">
                                                    <span className="font-medium text-sm flex items-center gap-2">
                                                      <Shield className="h-4 w-4" />
                                                      Round {roundLog.roundNumber ?? roundIndex + 1}
                                                    </span>
                                                    <div className="flex items-center gap-2">
                                                      <Badge variant="outline" className="text-xs">
                                                        {roundLog.actions?.length ?? 0} actions
                                                      </Badge>
                                                      <ChevronDown className="h-4 w-4" />
                                                    </div>
                                                  </div>
                                                </CardHeader>
                                              </CollapsibleTrigger>
                                              <CollapsibleContent>
                                                <CardContent className="pt-0 pb-2 px-3 space-y-1">
                                                  {(roundLog.actions ?? []).map((action: any, actionIndex: number) => (
                                                    <div 
                                                      key={actionIndex} 
                                                      className="p-2 rounded text-sm bg-muted/50"
                                                    >
                                                      <div className="flex items-center justify-between flex-wrap gap-1">
                                                        <div className="flex items-center gap-1">
                                                          <span className="font-semibold text-blue-400">{action.attackerName}</span>
                                                          <ArrowRight className="h-3 w-3 text-muted-foreground" />
                                                          <span>{action.targetName}</span>
                                                        </div>
                                                        <Badge variant="outline" className="text-xs">
                                                          {action.damage} damage
                                                        </Badge>
                                                      </div>
                                                    </div>
                                                  ))}
                                                </CardContent>
                                              </CollapsibleContent>
                                            </Card>
                                          </Collapsible>
                                        ))}
                                      </div>
                                    </ScrollArea>
                                  </CardContent>
                                </Card>
                              </>
                            ) : (
                              <Card>
                                <CardContent className="py-8 text-center text-muted-foreground">
                                  No detailed battle log available for this execution.
                                </CardContent>
                              </Card>
                            )}
                          </TabsContent>

                          {/* Scores Tab */}
                          <TabsContent value="scores" className="space-y-4">
                            {executionResults.scoringSummary ? (
                              <>
                                {/* Leaderboard */}
                                <Card>
                                  <CardHeader className="pb-3">
                                    <CardTitle className="flex items-center gap-2 text-lg">
                                      <Trophy className="h-5 w-5" />
                                      Character Leaderboard
                                    </CardTitle>
                                    <CardDescription>
                                      Points earned by each combatant
                                    </CardDescription>
                                  </CardHeader>
                                  <CardContent>
                                    <div className="space-y-2">
                                      {[...(executionResults.scoringSummary.combatantScores || [])].sort((a: any, b: any) => b.totalPoints - a.totalPoints).map((score: any, index: number) => (
                                        <div 
                                          key={`${score.combatantId}-${score.side}`}
                                          className={`p-3 rounded-lg border-2 ${
                                            index === 0 ? 'bg-yellow-400 dark:bg-yellow-500 border-yellow-500 dark:border-yellow-600' :
                                            index === 1 ? 'bg-slate-400 dark:bg-slate-500 border-slate-500 dark:border-slate-600' :
                                            index === 2 ? 'bg-orange-400 dark:bg-orange-500 border-orange-500 dark:border-orange-600' :
                                            'bg-slate-300 dark:bg-slate-600 border-slate-400'
                                          }`}
                                        >
                                          <div className="flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-2 flex-1 min-w-0">
                                              <span className={`font-black text-2xl w-8 flex-shrink-0 ${index === 0 || index === 2 ? 'text-white drop-shadow-sm' : 'text-slate-800 dark:text-white'}`}>
                                                #{index + 1}
                                              </span>
                                              <div className="min-w-0">
                                                <div className={`text-base font-bold truncate ${index === 0 || index === 2 ? 'text-white drop-shadow-sm' : 'text-slate-800 dark:text-white'}`}>{score.combatantName}</div>
                                                <div className={`text-xs font-semibold ${index === 0 || index === 2 ? 'text-white/90 drop-shadow-sm' : 'text-slate-600 dark:text-white/90'}`}>
                                                  Side {score.side} • {score.damageDealt} dmg • {score.kills} {score.kills === 1 ? 'kill' : 'kills'}
                                                </div>
                                              </div>
                                            </div>
                                            <div className="text-right flex-shrink-0">
                                              <div className={`text-3xl font-black ${index === 0 || index === 2 ? 'text-white drop-shadow-sm' : 'text-slate-800 dark:text-white'}`}>{score.totalPoints}</div>
                                              <div className={`text-xs font-bold ${index === 0 || index === 2 ? 'text-white/90 drop-shadow-sm' : 'text-slate-600 dark:text-white/90'}`}>pts</div>
                                            </div>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </CardContent>
                                </Card>

                                {/* Round-by-Round Score Breakdown - Team Battle Format */}
                                {executionResults.teamBattleResult?.roundLogs && executionResults.teamBattleResult.roundLogs.length > 0 && (
                                  <Card>
                                    <CardHeader className="pb-3">
                                      <CardTitle className="flex items-center gap-2 text-lg">
                                        <BarChart3 className="h-5 w-5" />
                                        Round-by-Round Breakdown
                                      </CardTitle>
                                      <CardDescription>
                                        Damage dealt and points scored per round
                                      </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                      <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
                                        <table className="w-full text-sm">
                                          <thead className="sticky top-0 bg-card z-10">
                                            <tr className="border-b">
                                              <th className="text-left py-2 px-2 font-medium text-muted-foreground bg-card">Round</th>
                                              {[...(executionResults.teamBattleResult?.side1Participants || []), ...(executionResults.teamBattleResult?.side2Participants || [])].map((p: any) => (
                                                <th key={p.id} className="text-center py-2 px-2 font-medium text-xs bg-card">
                                                  <div>{p.name}</div>
                                                  <div className="text-muted-foreground font-normal">Dmg / Pts</div>
                                                </th>
                                              ))}
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {executionResults.teamBattleResult.roundLogs.map((roundLog: any, roundIdx: number) => {
                                              const allParticipants = [...(executionResults.teamBattleResult?.side1Participants || []), ...(executionResults.teamBattleResult?.side2Participants || [])];
                                              
                                              const roundScoringMap = new Map<string, { damage: number; points: number; breakdown: any[] }>();
                                              
                                              if (roundLog.roundScoring && roundLog.roundScoring.length > 0) {
                                                roundLog.roundScoring.forEach((score: any) => {
                                                  roundScoringMap.set(score.participantId, {
                                                    damage: score.damageDealt || 0,
                                                    points: score.points || 0,
                                                    breakdown: score.breakdown || [],
                                                  });
                                                });
                                              } else {
                                                allParticipants.forEach((p: any) => {
                                                  roundScoringMap.set(p.id, { damage: 0, points: 0, breakdown: [] });
                                                });
                                                
                                                (roundLog.actions || []).forEach((action: any) => {
                                                  if (action.attackerId && action.damage > 0) {
                                                    const existing = roundScoringMap.get(action.attackerId) || { damage: 0, points: 0, breakdown: [] };
                                                    roundScoringMap.set(action.attackerId, {
                                                      damage: existing.damage + action.damage,
                                                      points: existing.points,
                                                      breakdown: existing.breakdown,
                                                    });
                                                  }
                                                });
                                              }
                                              
                                              return (
                                                <tr key={roundIdx} className="border-b hover:bg-muted/50">
                                                  <td className="py-2 px-2 font-medium">R{roundLog.roundNumber || roundIdx + 1}</td>
                                                  {allParticipants.map((p: any) => {
                                                    const scoring = roundScoringMap.get(p.id) || { damage: 0, points: 0, breakdown: [] };
                                                    const hasBreakdown = scoring.breakdown && scoring.breakdown.length > 0;
                                                    
                                                    return (
                                                      <td key={p.id} className="text-center py-2 px-2">
                                                        <span className={`font-medium ${scoring.damage > 0 ? 'text-red-500' : 'text-muted-foreground'}`}>
                                                          {scoring.damage}
                                                        </span>
                                                        <span className="text-muted-foreground mx-1">/</span>
                                                        {hasBreakdown ? (
                                                          <span 
                                                            className={`font-medium cursor-help underline decoration-dotted ${scoring.points > 0 ? 'text-amber-500' : 'text-muted-foreground'}`}
                                                            title={`Points Breakdown:\n${scoring.breakdown.map((item: any) => `${item.actionType.replace(/_/g, ' ')}: +${item.points}`).join('\n')}`}
                                                          >
                                                            {scoring.points}
                                                          </span>
                                                        ) : (
                                                          <span className={`font-medium ${scoring.points > 0 ? 'text-amber-500' : 'text-muted-foreground'}`}>
                                                            {scoring.points}
                                                          </span>
                                                        )}
                                                      </td>
                                                    );
                                                  })}
                                                </tr>
                                              );
                                            })}
                                            {/* Totals row */}
                                            <tr className="bg-muted/30 font-bold sticky bottom-0">
                                              <td className="py-2 px-2 bg-muted/30">Total</td>
                                              {[...(executionResults.teamBattleResult?.side1Participants || []), ...(executionResults.teamBattleResult?.side2Participants || [])].map((p: any) => {
                                                let totalDmg = 0;
                                                let totalPts = 0;
                                                
                                                executionResults.teamBattleResult?.roundLogs?.forEach((roundLog: any) => {
                                                  if (roundLog.roundScoring) {
                                                    const score = roundLog.roundScoring.find((s: any) => s.participantId === p.id);
                                                    if (score) {
                                                      totalDmg += score.damageDealt || 0;
                                                      totalPts += score.points || 0;
                                                    }
                                                  } else {
                                                    (roundLog.actions || []).forEach((action: any) => {
                                                      if (action.attackerId === p.id && action.damage > 0) {
                                                        totalDmg += action.damage;
                                                      }
                                                    });
                                                  }
                                                });
                                                
                                                if (!executionResults.teamBattleResult?.roundLogs?.some((r: any) => r.roundScoring)) {
                                                  const numericId = typeof p.id === 'string' ? parseInt(p.id.split('-').pop() || '0') : p.id;
                                                  const combatantScore = executionResults.scoringSummary?.combatantScores?.find((s: any) => 
                                                    s.combatantId === p.id || s.combatantId === numericId || s.combatantId === p.sourceId
                                                  );
                                                  totalPts = combatantScore?.totalPoints || 0;
                                                }
                                                
                                                return (
                                                  <td key={p.id} className="text-center py-2 px-2 bg-muted/30">
                                                    <span className="text-red-500">{totalDmg}</span>
                                                    <span className="text-muted-foreground mx-1">/</span>
                                                    <span className="text-amber-500">{totalPts} pts</span>
                                                  </td>
                                                );
                                              })}
                                            </tr>
                                          </tbody>
                                        </table>
                                      </div>
                                    </CardContent>
                                  </Card>
                                )}

                                {/* Fallback: Match-based Round-by-Round for non-team battles */}
                                {!executionResults.teamBattleResult?.roundLogs && !executionResults.ffaResult?.roundLogs && (executionResults.matches ?? []).length > 0 && (
                                  <Card>
                                    <CardHeader className="pb-3">
                                      <CardTitle className="flex items-center gap-2 text-lg">
                                        <BarChart3 className="h-5 w-5" />
                                        Round-by-Round Breakdown
                                      </CardTitle>
                                      <CardDescription>
                                        Points earned by each character per round
                                      </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                      <div className="space-y-6">
                                        {(executionResults.matches ?? []).map((match: any, matchIndex: number) => (
                                          <div key={match.matchId || matchIndex} className="space-y-3">
                                            <div className="flex items-center gap-2 text-sm font-medium">
                                              <span className="text-muted-foreground">Match {matchIndex + 1}:</span>
                                              <span className={match.winner?.name === match.side1Combatant?.name ? 'text-green-600 font-bold' : ''}>
                                                {match.side1Combatant?.name}
                                              </span>
                                              <span className="text-muted-foreground">vs</span>
                                              <span className={match.winner?.name === match.side2Combatant?.name ? 'text-green-600 font-bold' : ''}>
                                                {match.side2Combatant?.name}
                                              </span>
                                            </div>
                                            
                                            {match.scoring?.roundScores?.length > 0 ? (
                                              <div className="overflow-x-auto">
                                                <table className="w-full text-sm">
                                                  <thead>
                                                    <tr className="border-b">
                                                      <th className="text-left py-2 px-2 font-medium text-muted-foreground">Round</th>
                                                      <th className="text-center py-2 px-2 font-medium" style={{ color: 'var(--chart-1)' }}>
                                                        {match.side1Combatant?.name} Dmg
                                                      </th>
                                                      <th className="text-center py-2 px-2 font-medium" style={{ color: 'var(--chart-1)' }}>
                                                        Pts
                                                      </th>
                                                      <th className="text-center py-2 px-2 font-medium" style={{ color: 'var(--chart-2)' }}>
                                                        {match.side2Combatant?.name} Dmg
                                                      </th>
                                                      <th className="text-center py-2 px-2 font-medium" style={{ color: 'var(--chart-2)' }}>
                                                        Pts
                                                      </th>
                                                    </tr>
                                                  </thead>
                                                  <tbody>
                                                    {match.scoring.roundScores.map((rs: any) => (
                                                      <tr key={rs.round} className="border-b border-border/50 hover:bg-muted/30">
                                                        <td className="py-2 px-2 font-medium">R{rs.round}</td>
                                                        <td className="text-center py-2 px-2">{rs.side1DamageDealt}</td>
                                                        <td className="text-center py-2 px-2 font-semibold text-amber-600 dark:text-amber-400">
                                                          +{rs.side1PointsEarned.toFixed(1)}
                                                        </td>
                                                        <td className="text-center py-2 px-2">{rs.side2DamageDealt}</td>
                                                        <td className="text-center py-2 px-2 font-semibold text-amber-600 dark:text-amber-400">
                                                          +{rs.side2PointsEarned.toFixed(1)}
                                                        </td>
                                                      </tr>
                                                    ))}
                                                    <tr className="bg-muted/50 font-bold">
                                                      <td className="py-2 px-2">Total</td>
                                                      <td className="text-center py-2 px-2">
                                                        {match.scoring.roundScores.reduce((sum: number, rs: any) => sum + rs.side1DamageDealt, 0)}
                                                      </td>
                                                      <td className="text-center py-2 px-2 text-amber-600 dark:text-amber-400">
                                                        {match.scoring.roundScores.reduce((sum: number, rs: any) => sum + rs.side1PointsEarned, 0).toFixed(1)}
                                                      </td>
                                                      <td className="text-center py-2 px-2">
                                                        {match.scoring.roundScores.reduce((sum: number, rs: any) => sum + rs.side2DamageDealt, 0)}
                                                      </td>
                                                      <td className="text-center py-2 px-2 text-amber-600 dark:text-amber-400">
                                                        {match.scoring.roundScores.reduce((sum: number, rs: any) => sum + rs.side2PointsEarned, 0).toFixed(1)}
                                                      </td>
                                                    </tr>
                                                  </tbody>
                                                </table>
                                              </div>
                                            ) : (
                                              <p className="text-sm text-muted-foreground italic">No round-by-round data available</p>
                                            )}
                                          </div>
                                        ))}
                                      </div>
                                    </CardContent>
                                  </Card>
                                )}

                                {/* Scoring Rules */}
                                {executionResults.scoringSummary.scoringEntriesUsed && (
                                  <Card>
                                    <CardHeader className="pb-2">
                                      <CardTitle className="text-base">Scoring Rules Applied</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                      <div className="flex flex-wrap gap-2">
                                        {executionResults.scoringSummary.scoringEntriesUsed.map((entry: any) => (
                                          <Badge key={entry.id} variant="outline" className="py-1">
                                            {entry.name}: {entry.points} pts/{entry.pointsPer.replace('per_', '')}
                                          </Badge>
                                        ))}
                                      </div>
                                    </CardContent>
                                  </Card>
                                )}
                              </>
                            ) : (
                              <Card>
                                <CardContent className="py-6 text-center text-muted-foreground">
                                  No scoring data available
                                </CardContent>
                              </Card>
                            )}
                          </TabsContent>

                          {/* Matches Tab */}
                          <TabsContent value="matches" className="space-y-2">
                            {(executionResults.matches ?? []).map((match: any, index: number) => (
                              <Collapsible
                                key={match.matchId || index}
                                open={expandedMatches.has(match.matchId)}
                                onOpenChange={() => toggleMatchExpanded(match.matchId)}
                              >
                                <Card>
                                  <CollapsibleTrigger asChild>
                                    <CardHeader className="cursor-pointer hover:bg-muted/50 py-3">
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                          <span className="text-muted-foreground">#{index + 1}</span>
                                          <span className={match.winner?.side === 1 ? 'font-bold text-green-600' : ''}>
                                            {match.side1Combatant?.name}
                                          </span>
                                          <span className="text-muted-foreground">vs</span>
                                          <span className={match.winner?.side === 2 ? 'font-bold text-green-600' : ''}>
                                            {match.side2Combatant?.name}
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <Badge variant="outline">{match.rounds} rounds</Badge>
                                          {match.scoring && (
                                            <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                                              {match.scoring.side1Score?.totalPoints ?? 0} vs {match.scoring.side2Score?.totalPoints ?? 0} pts
                                            </Badge>
                                          )}
                                          <Badge variant={match.winner ? 'default' : 'secondary'}>
                                            {match.winner ? `${match.winner.name} wins` : 'Draw'}
                                          </Badge>
                                          {expandedMatches.has(match.matchId) ? (
                                            <ChevronUp className="h-4 w-4" />
                                          ) : (
                                            <ChevronDown className="h-4 w-4" />
                                          )}
                                        </div>
                                      </div>
                                    </CardHeader>
                                  </CollapsibleTrigger>
                                  <CollapsibleContent>
                                    <CardContent className="pt-0 space-y-4">
                                      {/* Match Scoring Summary */}
                                      {match.scoring && (
                                        <div className="grid grid-cols-2 gap-4">
                                          <div className={`p-3 rounded-lg ${(match.scoring.side1Score?.totalPoints ?? 0) >= (match.scoring.side2Score?.totalPoints ?? 0) ? 'bg-purple-500/20 border border-purple-400' : 'bg-muted/50 border border-border'}`}>
                                            <div className="font-semibold text-sm mb-2 text-foreground">{match.side1Combatant?.name}</div>
                                            <div className="grid grid-cols-3 gap-2 text-center text-xs">
                                              <div>
                                                <div className="font-bold text-lg text-foreground">{match.scoring.side1Score?.damageDealt ?? 0}</div>
                                                <div className="text-foreground/60">Damage</div>
                                              </div>
                                              <div>
                                                <div className="font-bold text-lg text-foreground">{match.scoring.side1Score?.kills ?? 0}</div>
                                                <div className="text-foreground/60">Kills</div>
                                              </div>
                                              <div>
                                                <div className="font-bold text-lg text-amber-500">{match.scoring.side1Score?.totalPoints ?? 0}</div>
                                                <div className="text-foreground/60">Points</div>
                                              </div>
                                            </div>
                                          </div>
                                          <div className={`p-3 rounded-lg ${(match.scoring.side2Score?.totalPoints ?? 0) > (match.scoring.side1Score?.totalPoints ?? 0) ? 'bg-purple-500/20 border border-purple-400' : 'bg-muted/50 border border-border'}`}>
                                            <div className="font-semibold text-sm mb-2 text-foreground">{match.side2Combatant?.name}</div>
                                            <div className="grid grid-cols-3 gap-2 text-center text-xs">
                                              <div>
                                                <div className="font-bold text-lg text-foreground">{match.scoring.side2Score?.damageDealt ?? 0}</div>
                                                <div className="text-foreground/60">Damage</div>
                                              </div>
                                              <div>
                                                <div className="font-bold text-lg text-foreground">{match.scoring.side2Score?.kills ?? 0}</div>
                                                <div className="text-foreground/60">Kills</div>
                                              </div>
                                              <div>
                                                <div className="font-bold text-lg text-amber-500">{match.scoring.side2Score?.totalPoints ?? 0}</div>
                                                <div className="text-foreground/60">Points</div>
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      )}

                                      {/* Round-by-Round Scoring */}
                                      {match.scoring?.roundScores && match.scoring.roundScores.length > 0 && (
                                        <div className="rounded border border-border p-3 bg-card">
                                          <div className="text-sm font-semibold mb-3 text-foreground">Round-by-Round Scoring</div>
                                          <div className="overflow-x-auto">
                                            <table className="w-full text-sm">
                                              <thead>
                                                <tr className="border-b border-border">
                                                  <th className="text-left py-2 px-3 font-semibold text-foreground">Round</th>
                                                  <th className="text-right py-2 px-3 font-semibold text-foreground">{match.side1Combatant?.name} Dmg</th>
                                                  <th className="text-right py-2 px-3 font-semibold text-foreground">{match.side1Combatant?.name} Pts</th>
                                                  <th className="text-right py-2 px-3 font-semibold text-foreground">{match.side2Combatant?.name} Dmg</th>
                                                  <th className="text-right py-2 px-3 font-semibold text-foreground">{match.side2Combatant?.name} Pts</th>
                                                </tr>
                                              </thead>
                                              <tbody>
                                                {match.scoring.roundScores.map((rs: any) => (
                                                  <tr key={rs.round} className="border-b border-border/50">
                                                    <td className="py-2 px-3 font-medium text-foreground">R{rs.round}</td>
                                                    <td className="text-right py-2 px-3 text-foreground">{rs.side1DamageDealt}</td>
                                                    <td className="text-right py-2 px-3 text-amber-500 font-semibold">+{rs.side1PointsEarned}</td>
                                                    <td className="text-right py-2 px-3 text-foreground">{rs.side2DamageDealt}</td>
                                                    <td className="text-right py-2 px-3 text-amber-500 font-semibold">+{rs.side2PointsEarned}</td>
                                                  </tr>
                                                ))}
                                              </tbody>
                                            </table>
                                          </div>
                                        </div>
                                      )}

                                      {/* Battle Log */}
                                      {match.log && match.log.length > 0 && (
                                        <div>
                                          <h4 className="font-medium mb-2 text-sm">Battle Log</h4>
                                          <ScrollArea className="h-32 border rounded p-2 bg-muted/30">
                                            <pre className="text-xs font-mono whitespace-pre-wrap">
                                              {match.log.join('\n')}
                                            </pre>
                                          </ScrollArea>
                                        </div>
                                      )}
                                    </CardContent>
                                  </CollapsibleContent>
                                </Card>
                              </Collapsible>
                            ))}
                          </TabsContent>
                        </Tabs>
                      ) : (
                        <div className="text-sm text-muted-foreground">
                          Battle concluded but detailed results are not available.
                        </div>
                      )}

                      <div className="mt-3 text-xs text-muted-foreground flex items-center gap-1">
                        <Check className="h-3 w-3" />
                        Executed {new Date(selectedEvent.scenarioExecutedAt).toLocaleDateString()}
                      </div>
                    </>
                  ) : (
                    <Badge variant="outline" className="text-amber-600 border-amber-600">
                      Pending Execution
                    </Badge>
                  )}
                </div>
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
