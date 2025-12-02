import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ChevronDown, ChevronUp, Play, Calendar, Trophy, Clock, Filter, History, Swords, Users, Target, AlertCircle } from "lucide-react";
import type { Scenario, Event } from "@shared/schema";

interface ScenarioExecution {
  id: number;
  scenarioId: number;
  eventId: number | null;
  executionType: 'test' | 'event';
  results: any;
  executedAt: string;
  executedById: number | null;
}

interface ExecutionWithDetails extends ScenarioExecution {
  scenario?: Scenario;
  event?: Event;
}

export function AdminExecutionHistory() {
  const [executionTypeFilter, setExecutionTypeFilter] = useState<'all' | 'test' | 'event'>('all');
  const [scenarioFilter, setScenarioFilter] = useState<string>('all');
  const [selectedExecution, setSelectedExecution] = useState<ExecutionWithDetails | null>(null);
  const [expandedExecutions, setExpandedExecutions] = useState<Set<number>>(new Set());

  const { data: executions, isLoading: executionsLoading } = useQuery<ScenarioExecution[]>({
    queryKey: ['/api/scenario-executions', executionTypeFilter, scenarioFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (executionTypeFilter !== 'all') {
        params.append('executionType', executionTypeFilter);
      }
      if (scenarioFilter !== 'all') {
        params.append('scenarioId', scenarioFilter);
      }
      params.append('limit', '50');
      const response = await fetch(`/api/scenario-executions?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch executions');
      return response.json();
    },
  });

  const { data: scenarios } = useQuery<Scenario[]>({
    queryKey: ['/api/scenarios'],
  });

  const { data: events } = useQuery<Event[]>({
    queryKey: ['/api/lore-engine/events'],
  });

  const toggleExpand = (id: number) => {
    setExpandedExecutions(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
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
        <div className="space-y-4">
          {executions?.map((execution) => {
            const summary = getResultsSummary(execution.results);
            const isExpanded = expandedExecutions.has(execution.id);
            const eventName = getEventName(execution.eventId);

            return (
              <Card key={execution.id} className="overflow-hidden" data-testid={`execution-card-${execution.id}`}>
                <Collapsible open={isExpanded} onOpenChange={() => toggleExpand(execution.id)}>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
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
                          {isExpanded ? (
                            <ChevronUp className="h-5 w-5 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="h-5 w-5 text-muted-foreground" />
                          )}
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="border-t bg-muted/20">
                      {execution.results ? (
                        <div className="space-y-6">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <Card className="bg-background">
                              <CardContent className="p-4">
                                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                                  <Users className="h-4 w-4" />
                                  <span className="text-sm font-medium">Side 1</span>
                                </div>
                                <p className="text-2xl font-bold text-primary">{summary.side1Wins} Wins</p>
                                <p className="text-sm text-muted-foreground">
                                  {execution.results.side1?.length || 0} combatants
                                </p>
                              </CardContent>
                            </Card>
                            <Card className="bg-background">
                              <CardContent className="p-4">
                                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                                  <Swords className="h-4 w-4" />
                                  <span className="text-sm font-medium">Matches</span>
                                </div>
                                <p className="text-2xl font-bold">{summary.matches}</p>
                                <p className="text-sm text-muted-foreground">
                                  {summary.rounds} total rounds
                                </p>
                              </CardContent>
                            </Card>
                            <Card className="bg-background">
                              <CardContent className="p-4">
                                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                                  <Users className="h-4 w-4" />
                                  <span className="text-sm font-medium">Side 2</span>
                                </div>
                                <p className="text-2xl font-bold text-destructive">{summary.side2Wins} Wins</p>
                                <p className="text-sm text-muted-foreground">
                                  {execution.results.side2?.length || 0} combatants
                                </p>
                              </CardContent>
                            </Card>
                          </div>

                          {execution.results.scoringSummary && (
                            <div className="mt-4">
                              <h4 className="font-semibold flex items-center gap-2 mb-3">
                                <Trophy className="h-4 w-4 text-yellow-500" />
                                Scoring Summary
                              </h4>
                              <div className="grid grid-cols-2 gap-4">
                                <Card className="bg-primary/5 border-primary/20">
                                  <CardContent className="p-3">
                                    <p className="text-sm text-muted-foreground">Side 1 Total</p>
                                    <p className="text-xl font-bold text-primary">
                                      {execution.results.scoringSummary.side1TotalPoints} pts
                                    </p>
                                  </CardContent>
                                </Card>
                                <Card className="bg-destructive/5 border-destructive/20">
                                  <CardContent className="p-3">
                                    <p className="text-sm text-muted-foreground">Side 2 Total</p>
                                    <p className="text-xl font-bold text-destructive">
                                      {execution.results.scoringSummary.side2TotalPoints} pts
                                    </p>
                                  </CardContent>
                                </Card>
                              </div>
                            </div>
                          )}

                          {execution.results.matches && execution.results.matches.length > 0 && (
                            <div className="mt-4">
                              <h4 className="font-semibold flex items-center gap-2 mb-3">
                                <Target className="h-4 w-4" />
                                Match Details
                              </h4>
                              <ScrollArea className="h-48">
                                <div className="space-y-2">
                                  {execution.results.matches.map((match: any, idx: number) => (
                                    <div 
                                      key={match.matchId || idx} 
                                      className="flex items-center justify-between p-3 bg-background rounded-lg border"
                                    >
                                      <div className="flex items-center gap-3">
                                        <span className="text-xs text-muted-foreground">#{idx + 1}</span>
                                        <span className="font-medium">{match.side1Combatant?.name}</span>
                                        <span className="text-muted-foreground">vs</span>
                                        <span className="font-medium">{match.side2Combatant?.name}</span>
                                      </div>
                                      <div className="flex items-center gap-3">
                                        <Badge variant="outline">{match.rounds} rounds</Badge>
                                        <Badge 
                                          variant={match.winner?.side === 1 ? 'default' : 'destructive'}
                                        >
                                          {match.winner?.name || 'Draw'}
                                        </Badge>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </ScrollArea>
                            </div>
                          )}

                          {execution.results.summary && execution.results.summary.length > 0 && (
                            <div className="mt-4">
                              <h4 className="font-semibold mb-2">Summary</h4>
                              <ul className="text-sm text-muted-foreground space-y-1">
                                {execution.results.summary.map((line: string, idx: number) => (
                                  <li key={idx}>{line}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-muted-foreground py-4">No detailed results available</p>
                      )}
                    </CardContent>
                  </CollapsibleContent>
                </Collapsible>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default AdminExecutionHistory;
