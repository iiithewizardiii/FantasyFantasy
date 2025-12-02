import { useQuery } from "@tanstack/react-query";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { MapPin as MapPinIcon, Calendar, Swords, Trophy } from "lucide-react";
import { type Image, type Location, type Event, type Scenario } from "@shared/schema";

// Component to display published events for a location
function LocationEvents({ locationId }: { locationId: number }) {
  const { data: events = [], isLoading } = useQuery<Event[]>({
    queryKey: [`/api/locations/${locationId}/events`],
  });

  const { data: scenarios = [] } = useQuery<Scenario[]>({
    queryKey: ["/api/scenarios"],
  });

  const getScenarioById = (id: number | null) => {
    if (!id) return null;
    return scenarios.find((s: Scenario) => s.id === id);
  };

  if (isLoading) {
    return <div className="text-xs text-muted-foreground">Loading events...</div>;
  }

  if (events.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <Separator />
      <div>
        <h4 className="text-sm font-semibold flex items-center gap-1 mb-2">
          <Calendar className="h-3 w-3" />
          Published Events ({events.length})
        </h4>
        <div className="space-y-1.5">
          {events.map((event) => {
            const scenario = getScenarioById(event.scenarioId);
            const eventAny = event as any;
            
            return (
              <div 
                key={event.id} 
                className="text-xs p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors"
                data-testid={`event-item-${event.id}`}
              >
                <div className="font-semibold text-foreground">{event.title}</div>
                <div className="text-muted-foreground">
                  Year {event.year}
                  {event.month && event.day && `, ${event.month}/${event.day}`}
                </div>
                
                {/* Scenario Information */}
                {scenario && (
                  <div className="mt-2 pt-2 border-t border-border/50">
                    <div className="flex items-center gap-1 mb-1">
                      <Swords className="h-3 w-3 text-amber-500" />
                      <span className="font-medium text-amber-600">{scenario.name}</span>
                    </div>
                    <div className="text-muted-foreground text-[10px]">
                      Type: {scenario.type}
                    </div>
                    
                    {/* Show execution status */}
                    {event.scenarioExecutedAt ? (
                      <Badge className="mt-1 bg-green-600 text-white text-[10px] px-1.5 py-0" data-testid={`badge-executed-${event.id}`}>
                        Battle Concluded
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="mt-1 text-amber-600 border-amber-600 text-[10px] px-1.5 py-0" data-testid={`badge-pending-${event.id}`}>
                        Pending
                      </Badge>
                    )}
                    
                    {/* Show winner if executed and results available */}
                    {event.scenarioExecutedAt && eventAny.scenarioResults?.overallWinner && (
                      <div className="mt-1 flex items-center gap-1 text-green-600">
                        <Trophy className="h-3 w-3" />
                        <span className="font-medium">Winner: {eventAny.scenarioResults.overallWinner}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface WorldMapViewerProps {
  map: Image;
  locations: Location[];
  showAdminControls?: boolean;
  onEditLocation?: (location: Location) => void;
  onDeleteLocation?: (locationId: number) => void;
  className?: string;
}

export function WorldMapViewer({
  map,
  locations,
  showAdminControls = false,
  onEditLocation,
  onDeleteLocation,
  className = "",
}: WorldMapViewerProps) {
  return (
    <div
      className={`relative border-2 border-dashed rounded-lg overflow-hidden ${className}`}
      style={{
        width: '100%',
        minHeight: '400px',
      }}
      data-testid="world-map-viewer"
    >
      <img
        src={map.imageData}
        alt={map.name}
        className="w-full h-full object-contain"
      />

      {/* Render location pins */}
      <TooltipProvider>
        {locations.map((location: Location) => (
          <Popover key={location.id}>
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <div
                    className="absolute transform -translate-x-1/2 -translate-y-full cursor-pointer group"
                    style={{ left: `${location.x}%`, top: `${location.y}%` }}
                    data-testid={`location-pin-${location.id}`}
                  >
                    <div className="flex flex-col items-center">
                      <MapPinIcon className="h-8 w-8 text-green-500 drop-shadow-[0_2px_8px_rgba(34,197,94,0.6)] group-hover:scale-110 transition-transform" />
                      <div className="mt-1 bg-green-500 text-white text-xs px-2 py-1 rounded font-semibold shadow-lg whitespace-nowrap">
                        {location.name}
                      </div>
                    </div>
                  </div>
                </PopoverTrigger>
              </TooltipTrigger>
              <TooltipContent
                side="top"
                className="w-80 p-0 overflow-hidden"
                data-testid={`location-tooltip-${location.id}`}
              >
                {location.imageUrl && (
                  <div className="w-full h-48 bg-black">
                    <img
                      src={location.imageUrl}
                      alt={location.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-4 space-y-2">
                  <div>
                    <h3 className="font-bold text-lg">{location.name}</h3>
                    {location.description && (
                      <p className="text-sm text-muted-foreground mt-1">{location.description}</p>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                    <MapPinIcon className="h-3 w-3 text-green-500" />
                    <span>X: {location.x.toFixed(2)}%, Y: {location.y.toFixed(2)}%</span>
                  </div>
                  <LocationEvents locationId={location.id} />
                </div>
              </TooltipContent>
            </Tooltip>
            <PopoverContent
              className="w-80 p-0 overflow-hidden"
              side="top"
              data-testid={`location-popover-${location.id}`}
            >
              {location.imageUrl && (
                <div className="w-full h-48 bg-black">
                  <img
                    src={location.imageUrl}
                    alt={location.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-4 space-y-3">
                <div>
                  <h3 className="font-bold text-lg">{location.name}</h3>
                  {location.description && (
                    <p className="text-sm text-muted-foreground mt-1">{location.description}</p>
                  )}
                </div>
                <div className="text-xs text-muted-foreground flex items-center gap-1">
                  <MapPinIcon className="h-3 w-3 text-green-500" />
                  <span>X: {location.x.toFixed(2)}%, Y: {location.y.toFixed(2)}%</span>
                </div>
                <LocationEvents locationId={location.id} />
              </div>
            </PopoverContent>
          </Popover>
        ))}
      </TooltipProvider>
    </div>
  );
}
