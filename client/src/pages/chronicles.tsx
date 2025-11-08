import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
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
import { Calendar, MapPin as MapPinIcon, Users, Filter } from "lucide-react";
import { type Event, type EventCategory } from "@shared/schema";

export default function ChroniclesPage() {
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [locationFilter, setLocationFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("date");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: categories = [] } = useQuery<EventCategory[]>({
    queryKey: ["/api/event-categories"],
  });

  const { data: allEvents = [] } = useQuery<Event[]>({
    queryKey: ["/api/world-events"],
  });

  const publishedEvents = allEvents.filter((event: Event) => event.status === "published");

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

  const groupedByYear = filteredEvents.reduce((acc: Record<number, Event[]>, event: Event) => {
    if (!acc[event.year]) {
      acc[event.year] = [];
    }
    acc[event.year].push(event);
    return acc;
  }, {});

  const sortedYears = Object.keys(groupedByYear).sort((a, b) => parseInt(b) - parseInt(a));

  const getCategoryById = (id: number) => {
    return categories.find((c: EventCategory) => c.id === id);
  };

  return (
    <div className="min-h-screen" data-testid="page-chronicles">
      {/* Gradient Header */}
      <div className="bg-gradient-to-r from-purple-600 via-purple-500 to-orange-400 px-6 py-12">
        <div className="container mx-auto">
          <h1 className="text-4xl font-bold text-white mb-2">Chronicles of Thornveil</h1>
          <p className="text-white/90">Live lore feed • Updated in real-time</p>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="bg-slate-900 border-b border-slate-800">
        <div className="container mx-auto px-6 py-4">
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
      </div>

      {/* Events Content */}
      <div className="container mx-auto py-8 px-6">
        <div className="max-w-4xl mx-auto">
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
            <div className="space-y-8">
              {sortedYears.map((year) => (
                <div key={year} data-testid={`year-${year}`}>
                  <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                    <Calendar className="h-6 w-6" />
                    Year {year}
                  </h2>
                  <div className="space-y-4">
                    {groupedByYear[parseInt(year)].map((event) => {
                      const category = getCategoryById(event.categoryId);
                      return (
                        <Card
                          key={event.id}
                          className="cursor-pointer hover:shadow-lg transition-shadow"
                          onClick={() => setSelectedEvent(event)}
                          data-testid={`event-card-${event.id}`}
                        >
                          <CardHeader>
                            <div className="flex justify-between items-start gap-4">
                              <div className="flex-1">
                                <CardTitle className="mb-2">{event.title}</CardTitle>
                                <CardDescription className="flex items-center gap-2 mb-2">
                                  <Calendar className="h-4 w-4" />
                                  {event.month}/{event.day}/{event.year}
                                  {event.location && (
                                    <>
                                      <span className="mx-1">•</span>
                                      <MapPinIcon className="h-4 w-4" />
                                      {event.location}
                                    </>
                                  )}
                                </CardDescription>
                              </div>
                              {category && (
                                <Badge style={{ backgroundColor: category.color }}>
                                  {category.name}
                                </Badge>
                              )}
                            </div>
                          </CardHeader>
                          <CardContent>
                            <p className="text-muted-foreground line-clamp-3">{event.description}</p>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Event Detail Dialog */}
      <Dialog open={!!selectedEvent} onOpenChange={() => setSelectedEvent(null)}>
        {selectedEvent && (
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" data-testid="dialog-event-detail">
            <DialogHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <DialogTitle className="text-2xl mb-2">{selectedEvent.title}</DialogTitle>
                  <DialogDescription className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    {selectedEvent.month}/{selectedEvent.day}/{selectedEvent.year}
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
                    className="w-full h-64 object-cover"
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
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
