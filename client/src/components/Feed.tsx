import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MapPin as MapPinIcon, Users, Clock, Swords, Trophy, Loader2, Check } from "lucide-react";
import { type Event, type EventCategory, type Scenario } from "@shared/schema";

interface ScenarioExecution {
  id: number;
  scenarioId: number;
  eventId: number | null;
  executionType: 'test' | 'event';
  results: any;
  executedAt: string;
  executedById: number | null;
}

const formatEventDate = (event: Event): string => {
  if (!event.month || !event.day) return `Year ${event.year}`;
  
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  
  return `${monthNames[event.month - 1]} ${event.day}, ${event.year}`;
};

export function Feed() {
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [executionResults, setExecutionResults] = useState<any>(null);
  const [loadingExecution, setLoadingExecution] = useState(false);

  const { data: categories = [] } = useQuery<EventCategory[]>({
    queryKey: ["/api/event-categories"],
  });

  const { data: allEvents = [] } = useQuery<Event[]>({
    queryKey: ["/api/world-events"],
  });

  const { data: scenarios = [] } = useQuery<Scenario[]>({
    queryKey: ["/api/scenarios"],
  });

  const publishedEvents = allEvents
    .filter((event: Event) => event.status === "published")
    .sort((a: Event, b: Event) => {
      if (a.year !== b.year) return b.year - a.year;
      if ((a.month || 0) !== (b.month || 0)) return (b.month || 0) - (a.month || 0);
      return (b.day || 0) - (a.day || 0);
    });

  const getCategoryById = (id: number) => {
    return categories.find((c: EventCategory) => c.id === id);
  };

  const getScenarioById = (id: number | null) => {
    if (!id) return null;
    return scenarios.find((s: Scenario) => s.id === id);
  };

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
              {publishedEvents.length === 0 ? (
                <div className="text-sm text-muted-foreground text-center py-8">
                  No events have been published yet
                </div>
              ) : (
                publishedEvents.map((event) => {
                  const category = getCategoryById(event.categoryId);
                  
                  return (
                    <div
                      key={event.id}
                      className="border rounded-lg p-3 cursor-pointer hover:bg-accent transition-colors"
                      onClick={() => setSelectedEvent(event)}
                      data-testid={`feed-event-${event.id}`}
                    >
                      <div className="flex items-start gap-2 mb-2">
                        {category && (
                          <Badge 
                            className="text-xs px-1.5 py-0.5 flex-shrink-0"
                            style={{ backgroundColor: category.color }}
                          >
                            {category.name}
                          </Badge>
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
                  );
                })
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
                {(() => {
                  const category = getCategoryById(selectedEvent.categoryId);
                  return category ? (
                    <Badge style={{ backgroundColor: category.color }}>
                      {category.name}
                    </Badge>
                  ) : null;
                })()}
              </div>
            </DialogHeader>

            <div className="space-y-6 mt-4">
              {selectedEvent.imageUrl && (
                <div className="rounded-lg overflow-hidden">
                  <img
                    src={selectedEvent.imageUrl}
                    alt={selectedEvent.imageAltText || selectedEvent.title}
                    className="w-full aspect-[16/9] object-cover"
                  />
                </div>
              )}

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

              {selectedEvent.participants && selectedEvent.participants.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-2 flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Participants
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedEvent.participants.map((participant: string, idx: number) => (
                      <Badge key={idx} variant="secondary">
                        {participant}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {selectedEvent.aiAssistance && (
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
                      {loadingExecution ? (
                        <div className="flex items-center gap-2 py-4 text-muted-foreground">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Loading execution results...
                        </div>
                      ) : executionResults ? (
                        <div className="space-y-3">
                          {/* Overall Winner with Thumbnails */}
                          {executionResults.overallWinner && (
                            <div className="bg-muted/50 p-3 rounded-lg">
                              <div className="flex items-center justify-center gap-4">
                                {/* Side 1 */}
                                <div className={`flex flex-col items-center p-2 rounded-lg ${executionResults.overallWinner === 'side1' ? 'bg-green-600 text-white' : ''}`}>
                                  {executionResults.side1?.[0]?.portrait && (
                                    <img 
                                      src={executionResults.side1[0].portrait} 
                                      alt="Side 1" 
                                      className="w-12 h-12 rounded-full object-cover border-2 border-white/50 mb-1"
                                    />
                                  )}
                                  <div className="text-lg font-bold">{executionResults.side1Wins ?? 0}</div>
                                  <div className="text-xs">{executionResults.side1?.[0]?.name || 'Side 1'}</div>
                                </div>
                                
                                <div className="text-muted-foreground font-bold">VS</div>
                                
                                {/* Side 2 */}
                                <div className={`flex flex-col items-center p-2 rounded-lg ${executionResults.overallWinner === 'side2' ? 'bg-green-600 text-white' : ''}`}>
                                  {executionResults.side2?.[0]?.portrait && (
                                    <img 
                                      src={executionResults.side2[0].portrait} 
                                      alt="Side 2" 
                                      className="w-12 h-12 rounded-full object-cover border-2 border-white/50 mb-1"
                                    />
                                  )}
                                  <div className="text-lg font-bold">{executionResults.side2Wins ?? 0}</div>
                                  <div className="text-xs">{executionResults.side2?.[0]?.name || 'Side 2'}</div>
                                </div>
                              </div>
                              
                              <div className="text-center mt-2">
                                <Badge className={executionResults.overallWinner === 'tie' ? 'bg-muted-foreground' : 'bg-green-600'}>
                                  <Trophy className="h-3 w-3 mr-1" />
                                  {executionResults.overallWinner === 'tie' ? 'TIE' : executionResults.overallWinner === 'side1' ? 'Side 1 Wins!' : 'Side 2 Wins!'}
                                </Badge>
                              </div>
                            </div>
                          )}

                          {/* Battle Summary */}
                          {executionResults.matches && (
                            <div className="space-y-2">
                              <h4 className="text-sm font-medium">Battle Summary</h4>
                              <div className="text-sm text-muted-foreground space-y-1">
                                <p>Total matches: {executionResults.matches.length}</p>
                              </div>
                            </div>
                          )}
                        </div>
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
