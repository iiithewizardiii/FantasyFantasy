import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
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
import { MapPin as MapPinIcon, Users, Clock, Swords, Trophy, Loader2, Check, ChevronDown, ChevronUp, Target } from "lucide-react";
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
            <CardTitle className="text-lg">Chronicles Feed</CardTitle>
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
                  <img
                    src={fullEventData.imageUrl}
                    alt={fullEventData.imageAltText || selectedEvent.title}
                    className="w-full aspect-[16/9] object-cover"
                  />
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
                            <TabsList className="mb-4">
                              <TabsTrigger value="summary">Active Battle</TabsTrigger>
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
                          <TabsList className="mb-4">
                            <TabsTrigger value="summary">Summary</TabsTrigger>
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
                                      {(executionResults.matches ?? []).reduce((sum: number, m: any) => sum + m.rounds, 0)}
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
