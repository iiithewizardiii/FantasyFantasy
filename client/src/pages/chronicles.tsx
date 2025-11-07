import { useState } from "react";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, MapPin as MapPinIcon, Users, Scroll } from "lucide-react";
import { type Event, type EventCategory } from "@shared/schema";

export default function ChroniclesPage() {
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);

  const { data: categories = [] } = useQuery({
    queryKey: ["/api/event-categories"],
  });

  const { data: allEvents = [] } = useQuery({
    queryKey: ["/api/world-events"],
  });

  const publishedEvents = allEvents.filter((event: Event) => event.status === "published");

  const groupedByYear = publishedEvents.reduce((acc: Record<number, Event[]>, event: Event) => {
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
    <div className="container mx-auto py-8 px-4" data-testid="page-chronicles">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <Scroll className="h-16 w-16 text-primary" />
          </div>
          <h1 className="text-4xl font-bold mb-4" data-testid="heading-chronicles">The Chronicles</h1>
          <p className="text-xl text-muted-foreground">
            Explore the rich history and epic events that shaped our world
          </p>
        </div>

        {publishedEvents.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">No events have been published yet</p>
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
                  {groupedByYear[parseInt(year)]
                    .sort((a, b) => {
                      if (a.month !== b.month) return b.month - a.month;
                      return b.day - a.day;
                    })
                    .map((event) => {
                      const category = getCategoryById(event.categoryId);
                      return (
                        <Card
                          key={event.id}
                          className="cursor-pointer hover:shadow-lg transition-shadow"
                          onClick={() => setSelectedEvent(event)}
                          data-testid={`event-card-${event.id}`}
                        >
                          <CardHeader>
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <CardTitle className="mb-2">{event.title}</CardTitle>
                                <CardDescription className="flex items-center gap-2 mb-2">
                                  <Calendar className="h-4 w-4" />
                                  {event.month}/{event.day}/{event.year}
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
                            <p className="text-muted-foreground">{event.description}</p>
                            {event.aiGenerated && (
                              <Badge variant="outline" className="mt-2">
                                AI Generated
                              </Badge>
                            )}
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
              <div>
                <h3 className="font-semibold mb-2">Description</h3>
                <p className="text-muted-foreground">{selectedEvent.description}</p>
              </div>

              {selectedEvent.longDescription && (
                <div>
                  <h3 className="font-semibold mb-2">Full Account</h3>
                  <p className="text-muted-foreground whitespace-pre-wrap">
                    {selectedEvent.longDescription}
                  </p>
                </div>
              )}

              {selectedEvent.effects && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedEvent.effects.characters && selectedEvent.effects.characters.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm flex items-center gap-2">
                          <Users className="h-4 w-4" />
                          Character Impact
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-1 text-sm">
                          {selectedEvent.effects.characters.map((effect: string, idx: number) => (
                            <li key={idx} className="text-muted-foreground">
                              • {effect}
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  )}

                  {selectedEvent.effects.realms && selectedEvent.effects.realms.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm flex items-center gap-2">
                          <MapPinIcon className="h-4 w-4" />
                          Realm Impact
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-1 text-sm">
                          {selectedEvent.effects.realms.map((effect: string, idx: number) => (
                            <li key={idx} className="text-muted-foreground">
                              • {effect}
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  )}

                  {selectedEvent.effects.races && selectedEvent.effects.races.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">Race Impact</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-1 text-sm">
                          {selectedEvent.effects.races.map((effect: string, idx: number) => (
                            <li key={idx} className="text-muted-foreground">
                              • {effect}
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  )}

                  {selectedEvent.effects.factions && selectedEvent.effects.factions.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">Faction Impact</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-1 text-sm">
                          {selectedEvent.effects.factions.map((effect: string, idx: number) => (
                            <li key={idx} className="text-muted-foreground">
                              • {effect}
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {selectedEvent.participants && selectedEvent.participants.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-2">Participants</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedEvent.participants.map((participant, idx) => (
                      <Badge key={idx} variant="secondary">
                        {participant}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {selectedEvent.locations && selectedEvent.locations.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-2">Locations</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedEvent.locations.map((location, idx) => (
                      <Badge key={idx} variant="outline">
                        <MapPinIcon className="h-3 w-3 mr-1" />
                        {location}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {selectedEvent.aiGenerated && (
                <div className="pt-4 border-t">
                  <Badge variant="outline">
                    This event was generated by AI
                  </Badge>
                  {selectedEvent.aiPrompt && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Prompt: {selectedEvent.aiPrompt}
                    </p>
                  )}
                </div>
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
