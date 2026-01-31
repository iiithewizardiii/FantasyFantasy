import { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { MapPin as MapPinIcon, Users, Filter, Swords, Trophy, Check, Loader2, Clock, Target, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Images, Shield, ArrowRight, Skull, Heart, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type Event, type EventEffect, type Scenario, type EventHighlight } from "@shared/schema";
import { ActiveBattleCountdown, useActiveBattleState } from "@/components/ActiveBattleCountdown";

interface ScenarioExecution {
  id: number;
  scenarioId: number;
  eventId: number | null;
  executionType: 'test' | 'event';
  results: any;
  executedAt: string;
  executedById: number | null;
}

interface FeedEvent extends Event {
  category: { id: number; name: string; color: string } | null;
  hasImage?: boolean;
  imageAltText?: string | null;
  scenarioDurationMinutes?: number | null;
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

function ChroniclesScenarioBadge({ event }: { event: FeedEvent }) {
  const { isActive } = useActiveBattleState(
    event.scenarioExecutedAt,
    event.scenarioDurationMinutes
  );

  if (isActive) {
    return (
      <div className="mt-3 pt-3 border-t">
        <ActiveBattleCountdown
          executedAt={event.scenarioExecutedAt!}
          durationMinutes={event.scenarioDurationMinutes!}
        />
      </div>
    );
  }

  return (
    <div className="mt-3 pt-3 border-t">
      <Badge className="bg-amber-600 hover:bg-amber-700 text-white">
        <Swords className="h-3 w-3 mr-1" />
        Scenario Battle Concluded
      </Badge>
    </div>
  );
}

function DialogActiveBattleCheck({ event, children }: { event: FeedEvent; children: React.ReactNode }) {
  const { isActive, timeRemaining } = useActiveBattleState(
    event.scenarioExecutedAt,
    event.scenarioDurationMinutes
  );

  if (isActive) {
    return (
      <div className="pt-4 border-t">
        <h3 className="font-semibold mb-3 flex items-center gap-2">
          <Swords className="h-4 w-4" />
          Battle In Progress
        </h3>
        <Card className="bg-green-900/20 border-green-600">
          <CardContent className="py-6 text-center">
            <ActiveBattleCountdown
              executedAt={event.scenarioExecutedAt!}
              durationMinutes={event.scenarioDurationMinutes!}
            />
            <p className="mt-4 text-muted-foreground">
              Results will be revealed when the battle concludes.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}

export default function ChroniclesPage() {
  const [selectedEvent, setSelectedEvent] = useState<FeedEvent | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [locationFilter, setLocationFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("date");
  const [searchQuery, setSearchQuery] = useState("");
  const [executionResults, setExecutionResults] = useState<any>(null);
  const [loadingExecution, setLoadingExecution] = useState(false);
  const [expandedMatches, setExpandedMatches] = useState<Set<string>>(new Set());
  const [highlightIndex, setHighlightIndex] = useState(0);
  const [eventImageData, setEventImageData] = useState<{ imageUrl?: string; highlights?: EventHighlight[] } | null>(null);
  const [loadingImage, setLoadingImage] = useState(false);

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

  // Pagination state for infinite scroll
  const [currentPage, setCurrentPage] = useState(0);
  const PAGE_SIZE = 20;

  // Use optimized feed endpoint - single request with inline category data
  // Start with 20 events for fast initial load
  const { data: feedData, isLoading, isFetching } = useQuery<FeedResponse>({
    queryKey: ["/api/feed", { limit: PAGE_SIZE * (currentPage + 1), offset: 0 }],
    staleTime: 0, // Fresh data always - no stale data served
    refetchOnWindowFocus: true, // Refresh when user returns to tab
  });

  // Lazy load more events
  const loadMore = () => {
    if (feedData?.hasMore && !isFetching) {
      setCurrentPage(prev => prev + 1);
    }
  };

  const publishedEvents = feedData?.events || [];
  
  // Extract unique categories from events for filter dropdown
  const categories = useMemo(() => {
    const categoryMap = new Map<number, { id: number; name: string; color: string }>();
    publishedEvents.forEach(event => {
      if (event.category) {
        categoryMap.set(event.category.id, event.category);
      }
    });
    return Array.from(categoryMap.values());
  }, [publishedEvents]);

  // Scenario data is now fetched lazily in the event detail dialog
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(null);

  useEffect(() => {
    setHighlightIndex(0);
    setEventImageData(null);
    setSelectedScenario(null);
    
    const fetchEventDetails = async () => {
      if (!selectedEvent) {
        setExecutionResults(null);
        return;
      }

      // Fetch image data and scenario data in parallel for selected event
      setLoadingImage(true);
      setLoadingExecution(true);
      
      let imageDataResult: { imageUrl?: string; highlights?: EventHighlight[]; scenarioResults?: any } | null = null;
      let executionResultsFromApi: any = null;
      
      const promises: Promise<void>[] = [];
      
      // Fetch image data on demand (includes scenarioResults for legacy fallback)
      promises.push(
        fetch(`/api/events/${selectedEvent.id}/image`)
          .then(async (response) => {
            if (response.ok) {
              imageDataResult = await response.json();
              setEventImageData(imageDataResult);
            }
          })
          .catch((error) => console.error('Error fetching event image:', error))
          .finally(() => setLoadingImage(false))
      );

      // Fetch scenario data lazily if event has a scenario
      if ((selectedEvent as any).scenarioId) {
        promises.push(
          fetch(`/api/scenarios/${(selectedEvent as any).scenarioId}`)
            .then(async (response) => {
              if (response.ok) {
                const scenario = await response.json();
                setSelectedScenario(scenario);
              }
            })
            .catch((error) => console.error('Error fetching scenario:', error))
        );
      }

      // Fetch execution results if available
      if ((selectedEvent as any).scenarioExecutionId) {
        promises.push(
          fetch(`/api/scenario-executions/${(selectedEvent as any).scenarioExecutionId}`)
            .then(async (response) => {
              if (response.ok) {
                const execution: ScenarioExecution = await response.json();
                executionResultsFromApi = execution.results;
              }
            })
            .catch((error) => console.error('Error fetching execution results:', error))
        );
      }

      await Promise.all(promises);
      
      // After all fetches complete, set execution results with fallback to lazy-loaded scenarioResults
      if (executionResultsFromApi) {
        setExecutionResults(executionResultsFromApi);
      } else if (imageDataResult?.scenarioResults) {
        // Legacy fallback: use scenarioResults from image data
        setExecutionResults(imageDataResult.scenarioResults);
      } else {
        setExecutionResults(null);
      }
      setLoadingExecution(false);
    };

    fetchEventDetails();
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
                  {categories.map((cat) => (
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
        {isLoading ? (
          <Card>
            <CardContent className="py-12 text-center">
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                <span className="text-muted-foreground">Loading chronicles...</span>
              </div>
            </CardContent>
          </Card>
        ) : filteredEvents.length === 0 ? (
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
                const effectBadges = getEffectBadges(event.effects);
                
                return (
                  <div key={event.id} className="relative pl-12" data-testid={`event-timeline-${event.id}`}>
                    {/* Timeline dot */}
                    <div 
                      className="absolute left-1 top-2 w-2.5 h-2.5 rounded-full ring-4 ring-background" 
                      style={{ backgroundColor: event.category?.color || '#a855f7' }}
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
                            {event.category && (
                              <Badge style={{ backgroundColor: event.category.color }}>
                                {event.category.name}
                              </Badge>
                            )}
                          </div>
                          <span className="text-sm text-muted-foreground whitespace-nowrap ml-4">
                            {formatEventDate(event)}
                          </span>
                        </div>

                        {/* Description */}
                        <p className="text-muted-foreground mb-4">{event.description}</p>

                        {/* Event Thumbnail - uses dedicated endpoint with browser caching for optimization */}
                        {event.hasImage && (
                          <div className="mb-4 rounded-lg overflow-hidden max-w-sm bg-muted">
                            <img
                              src={`/api/events/${event.id}/thumbnail`}
                              alt={event.imageAltText || event.title}
                              className="w-full aspect-[16/9] object-cover"
                              loading="lazy"
                              decoding="async"
                              onError={(e) => {
                                // Hide image if loading fails
                                (e.target as HTMLImageElement).style.display = 'none';
                              }}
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

                        {/* Scenario Badge with Active Battle support */}
                        {event.scenarioId && event.scenarioExecutedAt && (
                          <ChroniclesScenarioBadge event={event} />
                        )}
                      </CardContent>
                    </Card>
                  </div>
                );
              })}
            </div>
            
            {/* Load More Button */}
            {feedData?.hasMore && (
              <div className="flex justify-center mt-8">
                <Button 
                  onClick={loadMore}
                  disabled={isFetching}
                  variant="outline"
                  className="min-w-[200px]"
                >
                  {isFetching ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Loading...
                    </>
                  ) : (
                    `Load More Events (${feedData.events.length} of ${feedData.total})`
                  )}
                </Button>
              </div>
            )}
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
                {selectedEvent.category && (
                  <Badge style={{ backgroundColor: selectedEvent.category.color }}>
                    {selectedEvent.category.name}
                  </Badge>
                )}
              </div>
            </DialogHeader>

            <div className="space-y-6 mt-4">
              {loadingImage ? (
                <div className="rounded-lg bg-muted/30 aspect-[16/9] flex items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : eventImageData?.imageUrl && (
                <div className="rounded-lg overflow-hidden">
                  <img
                    src={eventImageData.imageUrl}
                    alt={selectedEvent.imageAltText || selectedEvent.title}
                    className="w-full aspect-[16/9] object-cover"
                  />
                </div>
              )}

              <div>
                <h3 className="font-semibold mb-2">Description</h3>
                <p className="text-muted-foreground">{selectedEvent.description}</p>
              </div>

              {/* Highlights Slideshow - shows text from feed, images loaded on demand */}
              {selectedEvent.highlights && selectedEvent.highlights.length > 0 && (
                <div className="border rounded-lg p-4 bg-muted/30">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <Images className="h-4 w-4" />
                    Highlights
                  </h3>
                  <div className="space-y-4">
                    {(() => {
                      // Use feed highlights for text (immediately available), merge in imageUrl from lazy-loaded data
                      const feedHighlights = [...(selectedEvent.highlights as EventHighlight[])].sort((a, b) => a.order - b.order);
                      const lazyHighlightsMap = new Map(
                        (eventImageData?.highlights || []).map((h: EventHighlight) => [h.id, h])
                      );
                      
                      const currentFeedHighlight = feedHighlights[highlightIndex];
                      if (!currentFeedHighlight) return null;
                      
                      // Get imageUrl from lazy-loaded data if available
                      const lazyHighlight = lazyHighlightsMap.get(currentFeedHighlight.id);
                      const imageUrl = lazyHighlight?.imageUrl;
                      
                      return (
                        <>
                          {loadingImage && currentFeedHighlight.imageId ? (
                            <div className="rounded-lg bg-muted/50 aspect-[16/9] flex items-center justify-center">
                              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                            </div>
                          ) : imageUrl && (
                            <div className="rounded-lg overflow-hidden">
                              <img
                                src={imageUrl}
                                alt={`Highlight ${highlightIndex + 1}`}
                                className="w-full aspect-[16/9] object-cover"
                                data-testid={`img-highlight-${highlightIndex}`}
                              />
                            </div>
                          )}
                          <p className="text-muted-foreground" data-testid={`text-highlight-${highlightIndex}`}>
                            {currentFeedHighlight.text}
                          </p>
                          
                          {feedHighlights.length > 1 && (
                            <div className="flex items-center justify-between">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setHighlightIndex(prev => Math.max(0, prev - 1))}
                                disabled={highlightIndex === 0}
                                data-testid="button-highlight-prev"
                              >
                                <ChevronLeft className="h-4 w-4 mr-1" />
                                Previous
                              </Button>
                              <span className="text-sm text-muted-foreground">
                                {highlightIndex + 1} / {feedHighlights.length}
                              </span>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setHighlightIndex(prev => Math.min(feedHighlights.length - 1, prev + 1))}
                                disabled={highlightIndex === feedHighlights.length - 1}
                                data-testid="button-highlight-next"
                              >
                                Next
                                <ChevronRight className="h-4 w-4 ml-1" />
                              </Button>
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}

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
                <DialogActiveBattleCheck event={selectedEvent}>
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
                    
                    {selectedScenario && (
                      <div className="mb-3 text-sm text-muted-foreground">
                        Scenario: {selectedScenario.name} ({selectedScenario.type})
                      </div>
                    )}

                    {loadingExecution ? (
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
                                      data-testid={`chronicle-result-entry-${index}`}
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
                      <p className="text-sm text-muted-foreground py-2">No detailed results available</p>
                    )}

                    <div className="mt-3 text-xs text-muted-foreground flex items-center gap-1">
                      <Check className="h-3 w-3" />
                      Executed {new Date(selectedEvent.scenarioExecutedAt).toLocaleDateString()}
                    </div>
                  </div>
                </DialogActiveBattleCheck>
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
