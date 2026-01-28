import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChevronDown, ChevronUp, Play, Calendar, Trophy, Clock, Filter, History, Swords, Users, Target, AlertCircle, BarChart3, Skull, Heart, Shield, ArrowRight } from "lucide-react";
import type { Scenario, Event, Faction, RpgImage } from "@shared/schema";

interface ExecutionListItem {
  id: number;
  scenarioId: number;
  eventId: number | null;
  seasonId: number | null;
  executionType: 'test' | 'event';
  isScored: boolean;
  executedAt: string;
  executedById: number | null;
  summaryWinner: string | null;
  summaryTotalRounds: number | null;
  summaryMatchCount: number | null;
  summarySide1Points: number | null;
  summarySide2Points: number | null;
}

interface ScenarioExecution extends ExecutionListItem {
  results: any;
}

interface ExecutionWithDetails extends ScenarioExecution {
  scenario?: Scenario;
  event?: Event;
}

export function AdminExecutionHistory() {
  const [executionTypeFilter, setExecutionTypeFilter] = useState<'all' | 'test' | 'event'>('all');
  const [scenarioFilter, setScenarioFilter] = useState<string>('all');
  const [selectedExecutionId, setSelectedExecutionId] = useState<number | null>(null);
  const [showResultsDialog, setShowResultsDialog] = useState(false);
  const [expandedMatches, setExpandedMatches] = useState<Set<string>>(new Set());

  const { data: executions, isLoading: executionsLoading } = useQuery<ExecutionListItem[]>({
    queryKey: ['/api/scenario-executions/list', executionTypeFilter, scenarioFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (executionTypeFilter !== 'all') {
        params.append('executionType', executionTypeFilter);
      }
      if (scenarioFilter !== 'all') {
        params.append('scenarioId', scenarioFilter);
      }
      params.append('limit', '50');
      const response = await fetch(`/api/scenario-executions/list?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch executions');
      return response.json();
    },
  });

  const { data: selectedExecution, isLoading: executionDetailsLoading } = useQuery<ScenarioExecution>({
    queryKey: ['/api/scenario-executions', selectedExecutionId],
    queryFn: async () => {
      const response = await fetch(`/api/scenario-executions/${selectedExecutionId}`);
      if (!response.ok) throw new Error('Failed to fetch execution details');
      return response.json();
    },
    enabled: !!selectedExecutionId && showResultsDialog,
  });

  const { data: scenarios } = useQuery<Scenario[]>({
    queryKey: ['/api/scenarios'],
  });

  const { data: events } = useQuery<Event[]>({
    queryKey: ['/api/lore-engine/events'],
  });

  const { data: factions } = useQuery<Faction[]>({
    queryKey: ['/api/factions'],
  });

  const { data: images } = useQuery<RpgImage[]>({
    queryKey: ['/api/images'],
  });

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

  const getScenarioById = (scenarioId: number) => {
    return scenarios?.find(s => s.id === scenarioId);
  };

  const getScenarioName = (scenarioId: number) => {
    const scenario = scenarios?.find(s => s.id === scenarioId);
    return scenario?.name || `Scenario #${scenarioId}`;
  };

  const getEventName = (eventId: number | null) => {
    if (!eventId) return null;
    const event = events?.find(e => e.id === eventId);
    return event?.title || `Event #${eventId}`;
  };

  const formatDate = (dateString: string | Date | null | undefined) => {
    if (!dateString) return 'Unknown';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Unknown';
      return date.toLocaleString();
    } catch (error) {
      return 'Unknown';
    }
  };

  const getResultsSummaryFromList = (execution: ExecutionListItem) => {
    return {
      winner: execution.summaryWinner || 'Unknown',
      rounds: execution.summaryTotalRounds || 0,
      matches: execution.summaryMatchCount || 0,
      side1Points: execution.summarySide1Points || 0,
      side2Points: execution.summarySide2Points || 0,
    };
  };

  const getResultsSummary = (results: any) => {
    if (!results) return { winner: 'Unknown', rounds: 0, matches: 0 };
    return {
      winner: results.overallWinner === 'side1' ? 'Side 1' : results.overallWinner === 'side2' ? 'Side 2' : 'Tie',
      rounds: results.matches?.reduce((acc: number, m: any) => acc + (m.rounds || 0), 0) || 0,
      matches: results.matches?.length || 0,
      side1Wins: results.side1Wins || 0,
      side2Wins: results.side2Wins || 0,
    };
  };

  const isFactionBasedScenario = (scenario: Scenario | undefined) => {
    if (!scenario?.config) return false;
    const config = scenario.config as any;
    return config.assignmentMode === 'faction';
  };

  const isFreeForAllScenario = (scenario: Scenario | undefined) => {
    if (!scenario?.type || scenario.type !== 'pvp') return false;
    const config = scenario.config as any;
    return config?.battleType === 'freeForAll';
  };

  const getScenarioFactionIds = (scenario: Scenario | undefined) => {
    if (!scenario?.config) return { side1: [], side2: [] };
    const config = scenario.config as any;
    return {
      side1: config.side1Factions || [],
      side2: config.side2Factions || [],
    };
  };

  const getFactionThumbnail = (factionId: number) => {
    const faction = factions?.find(f => f.id === factionId);
    if (!faction?.thumbnailId) return null;
    const image = images?.find(img => img.id === faction.thumbnailId);
    return image?.url || null;
  };

  const handleExecutionClick = (executionId: number) => {
    setSelectedExecutionId(executionId);
    setShowResultsDialog(true);
    setExpandedMatches(new Set());
  };

  const selectedScenario = selectedExecution ? getScenarioById(selectedExecution.scenarioId) : null;
  const executionResult = selectedExecution?.results;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-medieval text-primary flex items-center gap-2">
            <History className="h-8 w-8" />
            Execution History
          </h1>
          <p className="text-muted-foreground mt-1">
            View and analyze all scenario test and event executions
          </p>
        </div>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <div className="w-48">
              <label className="text-sm text-muted-foreground mb-1 block">Execution Type</label>
              <Select value={executionTypeFilter} onValueChange={(v) => setExecutionTypeFilter(v as 'all' | 'test' | 'event')}>
                <SelectTrigger data-testid="select-execution-type-filter">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="test">Test Only</SelectItem>
                  <SelectItem value="event">Event Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-48">
              <label className="text-sm text-muted-foreground mb-1 block">Scenario</label>
              <Select value={scenarioFilter} onValueChange={setScenarioFilter}>
                <SelectTrigger data-testid="select-scenario-filter">
                  <SelectValue placeholder="All Scenarios" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Scenarios</SelectItem>
                  {scenarios?.map(s => (
                    <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {executionsLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : executions?.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg text-muted-foreground">No executions found</p>
            <p className="text-sm text-muted-foreground mt-1">
              Run scenario tests or trigger events to see execution history here
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {executions?.map((execution) => {
            const summary = getResultsSummaryFromList(execution);
            const eventName = getEventName(execution.eventId);

            return (
              <Card 
                key={execution.id} 
                className="cursor-pointer hover:bg-muted/50 transition-colors" 
                data-testid={`execution-card-${execution.id}`}
                onClick={() => handleExecutionClick(execution.id)}
              >
                <CardHeader className="py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <Badge 
                        variant={execution.executionType === 'test' ? 'secondary' : 'default'}
                        className="font-mono"
                        data-testid={`badge-execution-type-${execution.id}`}
                      >
                        {execution.executionType === 'test' ? (
                          <><Play className="h-3 w-3 mr-1" /> Test</>
                        ) : (
                          <><Calendar className="h-3 w-3 mr-1" /> Event</>
                        )}
                      </Badge>
                      <div>
                        <CardTitle className="text-lg">{getScenarioName(execution.scenarioId)}</CardTitle>
                        {eventName && (
                          <p className="text-sm text-muted-foreground">
                            Triggered by: {eventName}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right text-sm">
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {formatDate(execution.executedAt)}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-primary font-semibold">{summary.matches} matches</span>
                          <span>•</span>
                          <span className={summary.winner === 'Tie' ? 'text-muted-foreground' : 'text-green-500'}>
                            Winner: {summary.winner}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      )}

      {/* Results Dialog */}
      <Dialog open={showResultsDialog} onOpenChange={(open) => {
        setShowResultsDialog(open);
        if (!open) {
          setSelectedExecutionId(null);
          setExpandedMatches(new Set());
        }
      }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5" />
              Execution Results: {selectedScenario?.name || `Scenario #${selectedExecution?.scenarioId}`}
              {selectedExecution?.executionType === 'test' && (
                <Badge variant="secondary" className="ml-2">Test</Badge>
              )}
              {selectedExecution?.executionType === 'event' && (
                <Badge variant="default" className="ml-2">Event</Badge>
              )}
            </DialogTitle>
          </DialogHeader>
          
          {executionDetailsLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <span className="ml-3 text-muted-foreground">Loading execution details...</span>
            </div>
          ) : executionResult ? (
            <ScrollArea className="flex-1 pr-4">
              <Tabs defaultValue="summary" className="w-full">
                <TabsList className="mb-4">
                  <TabsTrigger value="summary" data-testid="tab-summary">Summary</TabsTrigger>
                  <TabsTrigger value="battlelog" data-testid="tab-battlelog">Battle Log ({executionResult.ffaResult?.roundLogs?.length ?? executionResult.teamBattleResult?.roundLogs?.length ?? 0} rounds)</TabsTrigger>
                  <TabsTrigger value="scores" data-testid="tab-scores">Scores</TabsTrigger>
                  <TabsTrigger value="matches" data-testid="tab-matches">Matches ({executionResult.matches?.length ?? 0})</TabsTrigger>
                </TabsList>

                <TabsContent value="summary" className="space-y-4">
                  {/* Overall Result */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <Trophy className="h-5 w-5" />
                        Overall Winner
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-center gap-8">
                        {/* Side 1 */}
                        <div className={`text-center p-4 rounded-lg ${executionResult.overallWinner === 'side1' ? 'bg-green-600 text-white' : 'bg-muted'}`}>
                          {/* Thumbnail */}
                          {(() => {
                            const isFactionBased = isFactionBasedScenario(selectedScenario);
                            const factionIds = getScenarioFactionIds(selectedScenario);
                            const thumbnail = isFactionBased && factionIds.side1.length > 0
                              ? getFactionThumbnail(factionIds.side1[0])
                              : executionResult.side1?.[0]?.portrait;
                            
                            return thumbnail ? (
                              <div className="mb-2 flex justify-center">
                                <img 
                                  src={thumbnail} 
                                  alt="Side 1" 
                                  className="w-16 h-16 rounded-full object-cover border-2 border-white/50"
                                  data-testid="img-side1-thumbnail"
                                />
                              </div>
                            ) : null;
                          })()}
                          <div className="text-3xl font-bold">{executionResult.side1Wins ?? 0}</div>
                          <div className={`text-sm ${executionResult.overallWinner === 'side1' ? 'text-green-100' : 'text-muted-foreground'}`}>{executionResult.overallWinner === 'side1' ? 'Side 1 Wins' : 'Side 1'}</div>
                          <div className={`text-xs mt-1 ${executionResult.overallWinner === 'side1' ? 'text-green-100' : ''}`}>
                            {(() => {
                              const isFactionBased = isFactionBasedScenario(selectedScenario);
                              const factionIds = getScenarioFactionIds(selectedScenario);
                              if (isFactionBased && factionIds.side1.length > 0) {
                                return factionIds.side1.map((id: number) => factions?.find(f => f.id === id)?.name).filter(Boolean).join(', ') || 'No factions';
                              }
                              return (executionResult.side1 ?? []).map((c: any) => c.name).join(', ') || 'No combatants';
                            })()}
                          </div>
                        </div>
                        <div className="text-2xl font-bold text-muted-foreground">VS</div>
                        {/* Side 2 */}
                        <div className={`text-center p-4 rounded-lg ${executionResult.overallWinner === 'side2' ? 'bg-green-600 text-white' : 'bg-muted'}`}>
                          {/* Thumbnail */}
                          {(() => {
                            const isFactionBased = isFactionBasedScenario(selectedScenario);
                            const factionIds = getScenarioFactionIds(selectedScenario);
                            const thumbnail = isFactionBased && factionIds.side2.length > 0
                              ? getFactionThumbnail(factionIds.side2[0])
                              : executionResult.side2?.[0]?.portrait;
                            
                            return thumbnail ? (
                              <div className="mb-2 flex justify-center">
                                <img 
                                  src={thumbnail} 
                                  alt="Side 2" 
                                  className="w-16 h-16 rounded-full object-cover border-2 border-white/50"
                                  data-testid="img-side2-thumbnail"
                                />
                              </div>
                            ) : null;
                          })()}
                          <div className="text-3xl font-bold">{executionResult.side2Wins ?? 0}</div>
                          <div className={`text-sm ${executionResult.overallWinner === 'side2' ? 'text-green-100' : 'text-muted-foreground'}`}>{executionResult.overallWinner === 'side2' ? 'Side 2 Wins' : 'Side 2'}</div>
                          <div className={`text-xs mt-1 ${executionResult.overallWinner === 'side2' ? 'text-green-100' : ''}`}>
                            {(() => {
                              const isFactionBased = isFactionBasedScenario(selectedScenario);
                              const factionIds = getScenarioFactionIds(selectedScenario);
                              if (isFactionBased && factionIds.side2.length > 0) {
                                return factionIds.side2.map((id: number) => factions?.find(f => f.id === id)?.name).filter(Boolean).join(', ') || 'No factions';
                              }
                              return (executionResult.side2 ?? []).map((c: any) => c.name).join(', ') || 'No combatants';
                            })()}
                          </div>
                        </div>
                      </div>
                      <div className="text-center mt-4">
                        <Badge variant={executionResult.overallWinner === 'tie' ? 'secondary' : 'default'} className="text-lg px-4 py-1">
                          {executionResult.overallWinner === 'tie' ? 'TIE' : executionResult.overallWinner === 'side1' ? 'Side 1 Wins!' : 'Side 2 Wins!'}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Scores Summary - FFA or Team */}
                  {executionResult.scoringSummary && (
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="flex items-center gap-2 text-lg">
                          <Target className="h-5 w-5" />
                          {executionResult.ffaResult ? 'Character Scores' : 'Team Scores'}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {executionResult.ffaResult ? (
                          <div className="space-y-2">
                            {[...executionResult.scoringSummary.combatantScores]
                              .sort((a: any, b: any) => b.totalPoints - a.totalPoints)
                              .slice(0, 5)
                              .map((score: any, index: number) => (
                                <div 
                                  key={score.combatantId}
                                  className={`flex items-center justify-between p-2 rounded ${
                                    index === 0 ? 'bg-yellow-500 text-white' :
                                    index === 1 ? 'bg-slate-400 text-white' :
                                    index === 2 ? 'bg-orange-500 text-white' :
                                    'bg-muted'
                                  }`}
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold">#{index + 1}</span>
                                    <span className="font-semibold">{score.combatantName}</span>
                                  </div>
                                  <span className="font-bold">{score.totalPoints} pts</span>
                                </div>
                              ))}
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-8">
                            <div className={`text-center p-4 rounded-lg ${executionResult.scoringSummary.side1TotalPoints > executionResult.scoringSummary.side2TotalPoints ? 'bg-purple-600 text-white' : 'bg-muted'}`}>
                              <div className="text-3xl font-bold">{executionResult.scoringSummary.side1TotalPoints}</div>
                              <div className={`text-sm ${executionResult.scoringSummary.side1TotalPoints > executionResult.scoringSummary.side2TotalPoints ? 'text-purple-100' : 'text-muted-foreground'}`}>Side 1 Points</div>
                            </div>
                            <div className="text-2xl font-bold text-muted-foreground">VS</div>
                            <div className={`text-center p-4 rounded-lg ${executionResult.scoringSummary.side2TotalPoints > executionResult.scoringSummary.side1TotalPoints ? 'bg-purple-600 text-white' : 'bg-muted'}`}>
                              <div className="text-3xl font-bold">{executionResult.scoringSummary.side2TotalPoints}</div>
                              <div className={`text-sm ${executionResult.scoringSummary.side2TotalPoints > executionResult.scoringSummary.side1TotalPoints ? 'text-purple-100' : 'text-muted-foreground'}`}>Side 2 Points</div>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {/* Stats */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <Clock className="h-5 w-5" />
                        Execution Stats
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div>
                          <div className="text-2xl font-bold">{executionResult.matches?.length ?? 0}</div>
                          <div className="text-sm text-muted-foreground">Total Matches</div>
                        </div>
                        <div>
                          <div className="text-2xl font-bold">
                            {(executionResult.matches ?? []).reduce((sum: number, m: any) => sum + m.rounds, 0)}
                          </div>
                          <div className="text-sm text-muted-foreground">Total Rounds</div>
                        </div>
                        <div>
                          <div className="text-2xl font-bold">{executionResult.executionTime ?? 0}ms</div>
                          <div className="text-sm text-muted-foreground">Execution Time</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Execution Info */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <History className="h-5 w-5" />
                        Execution Details
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Execution ID:</span>
                          <span className="ml-2 font-medium">#{selectedExecution?.id}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Type:</span>
                          <span className="ml-2 font-medium capitalize">{selectedExecution?.executionType}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Executed At:</span>
                          <span className="ml-2 font-medium">{formatDate(selectedExecution?.executedAt)}</span>
                        </div>
                        {selectedExecution?.eventId && (
                          <div>
                            <span className="text-muted-foreground">Triggered By Event:</span>
                            <span className="ml-2 font-medium">{getEventName(selectedExecution.eventId)}</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Battle Log Tab */}
                <TabsContent value="battlelog" className="space-y-4">
                  {/* FFA Battle Log */}
                  {executionResult.ffaResult?.roundLogs && executionResult.ffaResult.roundLogs.length > 0 ? (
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
                              <div className="text-2xl font-bold">{executionResult.ffaResult.totalRounds}</div>
                              <div className="text-sm text-muted-foreground">Total Rounds</div>
                            </div>
                            <div className="p-3 rounded-lg bg-purple-500/20 border border-purple-400">
                              <div className="text-2xl font-bold">{executionResult.ffaResult.participants?.length ?? 0}</div>
                              <div className="text-sm text-muted-foreground">Combatants</div>
                            </div>
                            <div className="p-3 rounded-lg bg-green-500/20 border border-green-400">
                              <div className="text-2xl font-bold">{executionResult.ffaResult.survivors?.length ?? 0}</div>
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
                              {executionResult.ffaResult.roundLogs.map((roundLog: any, roundIndex: number) => (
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
                      {executionResult.ffaResult.placements && executionResult.ffaResult.placements.length > 0 && (
                        <Card>
                          <CardHeader className="pb-2">
                            <CardTitle className="flex items-center gap-2 text-lg">
                              <Trophy className="h-5 w-5" />
                              Final Placements
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="space-y-2">
                              {executionResult.ffaResult.placements.map((placement: any) => {
                                const participant = executionResult.ffaResult?.participants?.find((p: any) => p.id === placement.participantId);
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
                  ) : executionResult.teamBattleResult?.roundLogs && executionResult.teamBattleResult.roundLogs.length > 0 ? (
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
                              <div className="text-2xl font-bold">{executionResult.teamBattleResult.totalRounds}</div>
                              <div className="text-sm text-muted-foreground">Total Rounds</div>
                            </div>
                            <div className="p-3 rounded-lg bg-green-500/20 border border-green-400">
                              <div className="text-2xl font-bold">{executionResult.teamBattleResult.side1Stats?.survivors ?? 0}</div>
                              <div className="text-sm text-muted-foreground">Side 1 Survivors</div>
                            </div>
                            <div className="p-3 rounded-lg bg-red-500/20 border border-red-400">
                              <div className="text-2xl font-bold">{executionResult.teamBattleResult.side2Stats?.survivors ?? 0}</div>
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
                              {executionResult.teamBattleResult.roundLogs.map((roundLog: any, roundIndex: number) => (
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
                  {executionResult.scoringSummary ? (
                    <>
                      {/* Leaderboard */}
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="flex items-center gap-2 text-lg">
                            <Trophy className="h-5 w-5" />
                            Character Leaderboard
                          </CardTitle>
                          <CardDescription>
                            Points earned by each combatant across all matches
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {[...(executionResult.scoringSummary.combatantScores || [])].sort((a: any, b: any) => b.totalPoints - a.totalPoints).map((score: any, index: number) => (
                              <div 
                                key={`${score.combatantId}-${score.side}`}
                                className={`p-4 rounded-lg border-2 ${
                                  index === 0 ? 'bg-yellow-400 dark:bg-yellow-500 border-yellow-500 dark:border-yellow-600' :
                                  index === 1 ? 'bg-slate-400 dark:bg-slate-500 border-slate-500 dark:border-slate-600' :
                                  index === 2 ? 'bg-orange-400 dark:bg-orange-500 border-orange-500 dark:border-orange-600' :
                                  'bg-slate-300 dark:bg-slate-600 border-slate-400'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-4">
                                  <div className="flex items-center gap-3 flex-1 min-w-0">
                                    <span className={`font-black text-3xl w-10 flex-shrink-0 ${index === 0 || index === 2 ? 'text-white drop-shadow-sm' : 'text-slate-800 dark:text-white'}`}>
                                      #{index + 1}
                                    </span>
                                    <div className="min-w-0">
                                      <div className={`text-lg font-bold truncate ${index === 0 || index === 2 ? 'text-white drop-shadow-sm' : 'text-slate-800 dark:text-white'}`}>{score.combatantName}</div>
                                      <div className={`text-sm font-semibold ${index === 0 || index === 2 ? 'text-white/90 drop-shadow-sm' : 'text-slate-600 dark:text-white/90'}`}>
                                        Side {score.side} • {score.damageDealt} dmg • {score.kills} {score.kills === 1 ? 'kill' : 'kills'}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="text-right flex-shrink-0">
                                    <div className={`text-5xl font-black ${index === 0 || index === 2 ? 'text-white drop-shadow-sm' : 'text-slate-800 dark:text-white'}`}>{score.totalPoints}</div>
                                    <div className={`text-sm font-bold ${index === 0 || index === 2 ? 'text-white/90 drop-shadow-sm' : 'text-slate-600 dark:text-white/90'}`}>pts</div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>

                      {/* Round-by-Round Score Breakdown - Team Battle Format */}
                      {executionResult.teamBattleResult?.roundLogs && executionResult.teamBattleResult.roundLogs.length > 0 && (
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
                                    {[...(executionResult.teamBattleResult?.side1Participants || []), ...(executionResult.teamBattleResult?.side2Participants || [])].map((p: any) => (
                                      <th key={p.id} className="text-center py-2 px-2 font-medium text-xs bg-card">
                                        <div>{p.name}</div>
                                        <div className="text-muted-foreground font-normal">Dmg / Pts</div>
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {executionResult.teamBattleResult.roundLogs.map((roundLog: any, roundIdx: number) => {
                                    const allParticipants = [...(executionResult.teamBattleResult?.side1Participants || []), ...(executionResult.teamBattleResult?.side2Participants || [])];
                                    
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
                                    {[...(executionResult.teamBattleResult?.side1Participants || []), ...(executionResult.teamBattleResult?.side2Participants || [])].map((p: any) => {
                                      let totalDmg = 0;
                                      let totalPts = 0;
                                      
                                      executionResult.teamBattleResult?.roundLogs?.forEach((roundLog: any) => {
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
                                      
                                      if (!executionResult.teamBattleResult?.roundLogs?.some((r: any) => r.roundScoring)) {
                                        // Extract numeric ID from participant id (e.g., "character-17" -> 17)
                                        const numericId = typeof p.id === 'string' ? parseInt(p.id.split('-').pop() || '0') : p.id;
                                        const combatantScore = executionResult.scoringSummary?.combatantScores?.find((s: any) => 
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
                      {!executionResult.teamBattleResult?.roundLogs && !executionResult.ffaResult?.roundLogs && (executionResult.matches ?? []).length > 0 && (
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
                              {(executionResult.matches ?? []).map((match: any, matchIndex: number) => (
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
                      {executionResult.scoringSummary.scoringEntriesUsed && (
                        <Card>
                          <CardHeader className="pb-2">
                            <CardTitle className="text-lg">Scoring Rules Applied</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="flex flex-wrap gap-2">
                              {executionResult.scoringSummary.scoringEntriesUsed.map((entry: any) => (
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
                      <CardContent className="py-8 text-center text-muted-foreground">
                        No scoring data available for this execution
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>

                {/* Matches Tab */}
                <TabsContent value="matches" className="space-y-2">
                  {(executionResult.matches ?? []).map((match: any, index: number) => (
                    <Collapsible
                      key={match.matchId || index}
                      open={expandedMatches.has(match.matchId)}
                      onOpenChange={() => toggleMatchExpanded(match.matchId)}
                    >
                      <Card>
                        <CollapsibleTrigger asChild>
                          <CardHeader className="cursor-pointer hover:bg-muted/50 py-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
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
                                  <Badge variant="secondary" className="bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300">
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

                            {/* Battle Log */}
                            {match.battleLog && match.battleLog.length > 0 && (
                              <div>
                                <h4 className="font-medium mb-2 text-sm">Battle Log</h4>
                                <ScrollArea className="h-32 border rounded p-2">
                                  <div className="space-y-1 text-xs font-mono">
                                    {match.battleLog.map((log: string, logIndex: number) => (
                                      <div key={logIndex} className="text-muted-foreground">{log}</div>
                                    ))}
                                  </div>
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
            </ScrollArea>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              No detailed results available for this execution
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default AdminExecutionHistory;
