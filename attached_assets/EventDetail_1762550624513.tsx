import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { eventsApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Calendar, MapPin, User, Tag } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";

export default function EventDetail() {
  const { id } = useParams<{ id: string }>();
  
  const { data: event, isLoading, error } = useQuery({
    queryKey: ["/api/events", id],
    queryFn: async () => {
      if (!id) throw new Error("Event ID is required");
      return eventsApi.getEvent(id);
    },
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-400 mx-auto mb-4"></div>
          <p className="text-slate-300">Loading event...</p>
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-red-400 mb-4">Event Not Found</h1>
          <p className="text-slate-300 mb-6">The event you're looking for doesn't exist or has been removed.</p>
          <Link href="/timeline">
            <Button variant="outline" className="border-purple-500 text-purple-300 hover:bg-purple-500/20">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Timeline
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link href="/timeline">
            <Button variant="ghost" className="text-slate-300 hover:text-white hover:bg-slate-800">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Timeline
            </Button>
          </Link>
          <div className="h-6 w-px bg-slate-600"></div>
          <h1 className="text-3xl font-bold text-white">Event Details</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <CardTitle className="text-2xl font-bold text-white mb-2">{event.title}</CardTitle>
                  <Badge 
                    variant={event.status === 'published' ? 'default' : 'secondary'}
                    className={event.status === 'published' 
                      ? 'bg-green-500/20 text-green-300 border-green-500' 
                      : 'bg-slate-600/20 text-slate-300 border-slate-600'
                    }
                  >
                    {event.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Event Image */}
                {event.image_url && (
                  <div className="rounded-lg overflow-hidden bg-slate-700">
                    <img
                      src={event.image_url}
                      alt={event.image_alt_text || event.title}
                      className="w-full h-64 object-cover"
                      data-testid="event-detail-image"
                    />
                    {event.image_alt_text && (
                      <p className="text-sm text-slate-400 p-3 border-t border-slate-600">
                        {event.image_alt_text}
                      </p>
                    )}
                  </div>
                )}

                {/* Event Description */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-3">Event Details</h3>
                  <div className="prose prose-invert prose-sm max-w-none">
                    <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {event.description}
                    </p>
                  </div>
                </div>

                {/* Effects */}
                {event.effects && Array.isArray(event.effects) && event.effects.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-3">Effects</h3>
                    <div className="space-y-3">
                      {(event.effects as any[]).map((effect: any, index: number) => (
                        <div
                          key={index}
                          className="bg-slate-700/50 border border-slate-600 rounded-lg p-4"
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="outline" className="text-xs">
                              {effect.target_type || 'Unknown'}
                            </Badge>
                            <span className="text-slate-300 text-sm font-medium">
                              {effect.target_name || 'Unknown Target'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-purple-300 text-sm font-medium">
                              {effect.effect_type || 'Unknown Effect'}:
                            </span>
                            <span className="text-slate-300 text-sm">
                              {effect.value || 'N/A'}
                            </span>
                          </div>
                          {effect.description && (
                            <p className="text-slate-400 text-sm">
                              {effect.description}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Event Metadata */}
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="text-lg text-white">Event Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-purple-400" />
                  <div>
                    <p className="text-sm text-slate-400">Date</p>
                    <p className="text-slate-200">
                      {format(new Date(event.event_date), "PPP")}
                    </p>
                  </div>
                </div>

                {event.location && (
                  <div className="flex items-center gap-3">
                    <MapPin className="h-5 w-5 text-purple-400" />
                    <div>
                      <p className="text-sm text-slate-400">Location</p>
                      <p className="text-slate-200">{event.location}</p>
                    </div>
                  </div>
                )}

                {event.category_id && (
                  <div className="flex items-center gap-3">
                    <Tag className="h-5 w-5 text-purple-400" />
                    <div>
                      <p className="text-sm text-slate-400">Category ID</p>
                      <Badge
                        variant="outline"
                        className="border-slate-600 text-slate-300"
                      >
                        {event.category_id}
                      </Badge>
                    </div>
                  </div>
                )}

                {event.participants && Array.isArray(event.participants) && event.participants.length > 0 && (
                  <div className="flex items-start gap-3">
                    <User className="h-5 w-5 text-purple-400 mt-0.5" />
                    <div>
                      <p className="text-sm text-slate-400">Participants</p>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {(event.participants as string[]).map((participant, index) => (
                          <Badge
                            key={index}
                            variant="outline"
                            className="border-slate-600 text-slate-300"
                          >
                            {participant}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}