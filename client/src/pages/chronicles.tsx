import { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { MapPin as MapPinIcon, Users, Filter, Swords, Trophy, Check, Loader2 } from "lucide-react";
import { type Event, type EventCategory, type EventEffect, type Scenario } from "@shared/schema";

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

export default function ChroniclesPage() {
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [locationFilter, setLocationFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("date");
  const [searchQuery, setSearchQuery] = useState("");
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

  const publishedEvents = allEvents.filter((event: Event) => event.status === "published");

  const getScenarioById = (id: number | null) => {
    if (!id) return null;
    return scenarios.find((s: Scenario) => s.id === id);
  };

  useEffect(() => {
    const fetchExecutionResults = async () => {
      if (!selectedEvent) {
        setExecutionResults(null);
        return;
      }

      if ((selectedEvent as any).scenarioExecutionId) {
        setLoadingExecution(true);
        try {
          const response = await fetch(`/api/scenario-executions/${(selectedEvent as any).scenarioExecutionId}`);
          if (response.ok) {
            const execution: ScenarioExecution = await response.json();
            setExecutionResults(execution.results);
          } else {
            setExecutionResults((selectedEvent as any).scenarioResults || null);
          }
        } catch (error) {
          console.error('Error fetching execution results:', error);
          setExecutionResults((selectedEvent as any).scenarioResults || null);
        } finally {
          setLoadingExecution(false);
        }
      } else if ((selectedEvent as any).scenarioResults) {
        setExecutionResults((selectedEvent as any).scenarioResults);
      } else {
        setExecutionResults(null);
      }
    };

    fetchExecutionResults();
  }, [selectedEvent]);

  const uniqueLocations = useMemo(() => {
    const locations = new Set<string>();
    publishedEvents.forEach((event: Event) => {
      if (event.location) {
        locations.add(event.location);
      }
    });
    return Array.from(locations).sort();
  }, [publishedEvents]);

  const filteredEvents = useMemo(() => {
    let filtered = [...publishedEvents];

    if (categoryFilter !== "all") {
      filtered = filtered.filter((event: Event) => event.categoryId === parseInt(categoryFilter));
    }

    if (locationFilter !== "all") {
      filtered = filtered.filter((event: Event) => event.location === locationFilter);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((event: Event) => 
        event.title.toLowerCase().includes(query) || 
        event.description.toLowerCase().includes(query)
      );
    }

    if (sortBy === "date") {
      filtered.sort((a: Event, b: Event) => {
        if (a.year !== b.year) return b.year - a.year;
        if ((a.month || 0) !== (b.month || 0)) return (b.month || 0) - (a.month || 0);
        return (b.day || 0) - (a.day || 0);
      });
    } else if (sortBy === "title") {
      filtered.sort((a: Event, b: Event) => a.title.localeCompare(b.title));
    }

    return filtered;
  }, [publishedEvents, categoryFilter, locationFilter, searchQuery, sortBy]);

  const getCategoryById = (id: number) => {
    return categories.find((c: EventCategory) => c.id === id);
  };

  const getEffectBadges = (effects: EventEffect[] | null) => {
    if (!effects || effects.length === 0) return [];
    
    return effects.map((effect: EventEffect, idx: number) => ({
      id: effect.id || `effect-${idx}`,
      text: `${effect.target_type === 'character' ? 'Unknown Target' : effect.target_type} +${effect.value} influence`,
      type: effect.target_type
    }));
  };

  return (
    <div className="min-h-screen bg-background" data-testid="page-chronicles">
      <div className="container mx-auto py-8 px-6">
        {/* Card-wrapped Header and Filters */}
        <Card className="mb-8 overflow-hidden">
          {/* Gradient Header */}
          <div className="bg-gradient-to-r from-purple-600 via-purple-500 to-orange-400 px-6 py-8">
            <h1 className="text-3xl font-bold text-white mb-1">Chronicles of Thornveil</h1>
            <p className="text-white/90 text-sm">Live lore feed • Updated in real-time</p>
          </div>

          {/* Filter Controls */}
          <div className="bg-slate-900 px-6 py-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-slate-400" />
                <span className="text-sm text-slate-400">Filter by:</span>
              </div>

              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[180px] bg-slate-800 border-slate-700">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((cat: EventCategory) => (
                    <SelectItem key={cat.id} value={cat.id.toString()}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={locationFilter} onValueChange={setLocationFilter}>
                <SelectTrigger className="w-[180px] bg-slate-800 border-slate-700">
                  <SelectValue placeholder="All Locations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  {uniqueLocations.map((location: string) => (
                    <SelectItem key={location} value={location}>
                      {location}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-400">Sort by:</span>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-[140px] bg-slate-800 border-slate-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="date">Date/Time</SelectItem>
                    <SelectItem value="title">Title</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex-1 min-w-[200px]">
                <Input
                  placeholder="Search events..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-slate-800 border-slate-700"
                  data-testid="input-search-events"
                />
              </div>

              <div className="flex items-center gap-2 text-sm text-slate-400">
                <span>Live updates</span>
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              </div>
            </div>
          </div>
        </Card>

        {/* Historical Timeline Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-2">Historical Timeline</h2>
          <p className="text-muted-foreground">The complete chronological record of Thornveil's evolving saga</p>
        </div>

        {/* Timeline Events */}
        {filteredEvents.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">
                {publishedEvents.length === 0 
                  ? "No events have been published yet" 
                  : "No events match your filters"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="relative">
            {/* Timeline vertical line */}
            <div className="absolute left-[19px] top-0 bottom-0 w-0.5 bg-purple-500/30" />
            
            <div className="space-y-8">
              {filteredEvents.map((event, index) => {
                const category = getCategoryById(event.categoryId);
                const effectBadges = getEffectBadges(event.effects);
                
                return (
                  <div key={event.id} className="relative pl-12" data-testid={`event-timeline-${event.id}`}>
                    {/* Timeline dot */}
                    <div 
                      className="absolute left-1 top-2 w-2.5 h-2.5 rounded-full ring-4 ring-background" 
                      style={{ backgroundColor: category?.color || '#a855f7' }}
                    />
                    
                    <Card 
                      className="cursor-pointer hover:shadow-lg transition-shadow"
                      onClick={() => setSelectedEvent(event)}
                    >
                      <CardContent className="p-6">
                        {/* Header with title, category, and date */}
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex-1 flex items-start gap-3">
                            <h3 className="text-xl font-bold">{event.title}</h3>
                            {category && (
                              <Badge style={{ backgroundColor: category.color }}>
                                {category.name}
                              </Badge>
                            )}
                          </div>
                          <span className="text-sm text-muted-foreground whitespace-nowrap ml-4">
                            {formatEventDate(event)}
                          </span>
                        </div>

                        {/* Description */}
                        <p className="text-muted-foreground mb-4">{event.description}</p>

                        {/* Event Image */}
                        {event.imageUrl && (
                          <div className="mb-4 rounded-lg overflow-hidden max-w-sm">
                            <img
                              src={event.imageUrl}
                              alt={event.imageAltText || event.title}
                              className="w-full aspect-[16/9] object-cover"
                            />
                          </div>
                        )}

                        {/* Effect Badges */}
                        {effectBadges.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-4">
                            {effectBadges.map((badge) => (
                              <Badge key={badge.id} variant="secondary" className="text-xs">
                                {badge.text}
                              </Badge>
                            ))}
                          </div>
                        )}

                        {/* Location */}
                        {event.location && (
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <MapPinIcon className="h-3 w-3" />
                            {event.location}
                          </div>
                        )}

                        {/* Scenario Badge */}
                        {event.scenarioId && event.scenarioExecutedAt && (
                          <div className="mt-3 pt-3 border-t">
                            <Badge className="bg-amber-600 hover:bg-amber-700 text-white">
                              <Swords className="h-3 w-3 mr-1" />
                              Scenario Battle Concluded
                            </Badge>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Event Detail Dialog */}
      <Dialog open={!!selectedEvent} onOpenChange={() => setSelectedEvent(null)}>
        {selectedEvent && (
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" data-testid="dialog-event-detail">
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
              {selectedEvent.scenarioId && selectedEvent.scenarioExecutedAt && (
                <div className="pt-4 border-t">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <Swords className="h-4 w-4" />
                    Battle Scenario Results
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
                        Scenario: {scenario.name} ({scenario.type})
                      </div>
                    );
                  })()}

                  {loadingExecution ? (
                    <div className="flex items-center gap-2 py-4 text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading execution results...
                    </div>
                  ) : executionResults ? (
                    <>
                      {/* Leaderboard */}
                      {executionResults?.leaderboard && (
                        <div className="space-y-2">
                          <h4 className="text-sm font-medium flex items-center gap-1">
                            <Trophy className="h-4 w-4 text-amber-500" />
                            Final Standings
                          </h4>
                          <div className="grid gap-2">
                            {(executionResults.leaderboard || []).slice(0, 5).map((entry: any, index: number) => (
                              <div 
                                key={index}
                                className={`flex items-center justify-between p-3 rounded-lg border ${
                                  index === 0 ? 'bg-yellow-400 text-white' :
                                  index === 1 ? 'bg-slate-400 text-white' :
                                  index === 2 ? 'bg-orange-400 text-white' :
                                  'bg-muted'
                                }`}
                                data-testid={`chronicle-result-entry-${index}`}
                              >
                                <div className="flex items-center gap-3">
                                  <span className="text-xl font-bold drop-shadow-sm">#{index + 1}</span>
                                  <span className="font-medium drop-shadow-sm">
                                    {entry.characterName || entry.character?.name || `Character ${entry.characterId}`}
                                  </span>
                                </div>
                                <span className="text-2xl font-bold drop-shadow-sm">{entry.points} pts</span>
                              </div>
                            ))}
                          </div>
                          
                          {(executionResults.leaderboard || []).length > 5 && (
                            <p className="text-sm text-muted-foreground text-center mt-2">
                              +{executionResults.leaderboard.length - 5} more participants
                            </p>
                          )}
                        </div>
                      )}

                      {/* Scenario Execution Summary with Thumbnails */}
                      {executionResults?.matches && executionResults.overallWinner && (
                        <div className="mt-4 space-y-3">
                          <h4 className="text-sm font-medium">Battle Results</h4>
                          
                          {/* Side-by-Side with Thumbnails */}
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
                          
                          <div className="text-sm text-muted-foreground">
                            Total matches: {executionResults.matches.length}
                          </div>
                        </div>
                      )}

                      {/* Legacy Battle Summary */}
                      {executionResults?.battles && !executionResults?.matches && (
                        <div className="mt-4 space-y-2">
                          <h4 className="text-sm font-medium">Battle Summary</h4>
                          <div className="text-sm text-muted-foreground">
                            Total battles: {executionResults.battles.length}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground py-2">No detailed results available</p>
                  )}

                  <div className="mt-3 text-xs text-muted-foreground flex items-center gap-1">
                    <Check className="h-3 w-3" />
                    Executed {new Date(selectedEvent.scenarioExecutedAt).toLocaleDateString()}
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
