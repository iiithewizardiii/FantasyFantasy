import { useState, useRef } from "react";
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
import { EventDetailDialog, type EventWithCategory } from "./EventDetailDialog";
import { ActiveBattleCountdown, useActiveBattleState } from "./ActiveBattleCountdown";

// Component to show battle status with Active Battle countdown support
function LocationEventBattleStatus({ event }: { event: Event }) {
  const eventAny = event as any;
  const { isActive } = useActiveBattleState(
    eventAny.scenarioExecutedAt,
    eventAny.scenarioDurationMinutes
  );

  if (!event.scenarioExecutedAt) {
    return (
      <Badge variant="outline" className="mt-1 text-amber-600 border-amber-600 text-[10px] px-1.5 py-0" data-testid={`badge-pending-${event.id}`}>
        Pending
      </Badge>
    );
  }

  if (isActive) {
    return (
      <div className="mt-1">
        <ActiveBattleCountdown
          executedAt={eventAny.scenarioExecutedAt}
          durationMinutes={eventAny.scenarioDurationMinutes}
          size="sm"
        />
      </div>
    );
  }

  return (
    <>
      <Badge className="mt-1 bg-green-600 text-white text-[10px] px-1.5 py-0" data-testid={`badge-executed-${event.id}`}>
        Battle Concluded
      </Badge>
      {eventAny.scenarioResults?.overallWinner && (
        <div className="mt-1 flex items-center gap-1 text-green-600">
          <Trophy className="h-3 w-3" />
          <span className="font-medium">Winner: {eventAny.scenarioResults.overallWinner}</span>
        </div>
      )}
    </>
  );
}

// Component to display published events for a location
function LocationEvents({ locationId, onEventClick }: { locationId: number; onEventClick?: (event: Event) => void }) {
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
                className="text-xs p-2 rounded-md bg-muted/50 hover:bg-muted transition-colors cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  onEventClick?.(event);
                }}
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
                    
                    {/* Show execution status with Active Battle support */}
                    <LocationEventBattleStatus event={event} />
                  </div>
                )}
                <div className="mt-1.5 text-[10px] text-muted-foreground italic text-right">Click for Details</div>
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
  const [zoom, setZoom] = useState(1);
  const [selectedEvent, setSelectedEvent] = useState<EventWithCategory | null>(null);
  
  // Fetch the location ID of the most recently published event
  const { data: latestEventData } = useQuery<{ locationId: number | null }>({
    queryKey: ["/api/latest-event-location"],
  });
  const latestEventLocationId = latestEventData?.locationId;
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const prevZoomRef = useRef(1);

  const MIN_ZOOM = 1; // 100% - don't allow zoom out below original size
  const MAX_ZOOM = 3;
  const ZOOM_STEP = 0.15;
  const INITIAL_PAN_OFFSET = { x: 0, y: 0 };

  // Scroll wheel zoom - zooms toward cursor position
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!containerRef.current) return;
    
    const containerRect = containerRef.current.getBoundingClientRect();
    
    // Mouse position relative to container
    const mouseX = e.clientX - containerRect.left;
    const mouseY = e.clientY - containerRect.top;
    
    // Calculate new zoom level
    const delta = e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP;
    const newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom + delta));
    
    if (newZoom === zoom) return;
    
    // If zooming back to 100%, reset pan to initial position
    if (newZoom === MIN_ZOOM && prevZoomRef.current > MIN_ZOOM) {
      setZoom(newZoom);
      setPanOffset(INITIAL_PAN_OFFSET);
      prevZoomRef.current = newZoom;
      return;
    }
    
    // Calculate the point on the map under the cursor before zoom
    const mapPointX = (mouseX - panOffset.x) / zoom;
    const mapPointY = (mouseY - panOffset.y) / zoom;
    
    // Calculate new offset so the same map point stays under cursor
    const newOffsetX = mouseX - mapPointX * newZoom;
    const newOffsetY = mouseY - mapPointY * newZoom;
    
    setZoom(newZoom);
    setPanOffset({ x: newOffsetX, y: newOffsetY });
    prevZoomRef.current = newZoom;
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button === 0) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDragging) {
      const newX = e.clientX - dragStart.x;
      const newY = e.clientY - dragStart.y;
      
      // Clamp panning to scaled image boundaries
      if (containerRef.current && imageRef.current) {
        const containerRect = containerRef.current.getBoundingClientRect();
        // Use the image's rendered dimensions (which respects object-contain)
        const imageRect = imageRef.current.getBoundingClientRect();
        // Get the base rendered size (before current zoom/pan transform)
        const baseWidth = imageRect.width / zoom;
        const baseHeight = imageRect.height / zoom;
        // Calculate scaled dimensions
        const scaledWidth = baseWidth * zoom;
        const scaledHeight = baseHeight * zoom;

        // If scaled image is smaller than container, allow centering
        // If scaled image is larger, clamp to edges
        let minX, maxX, minY, maxY;
        
        if (scaledWidth <= containerRect.width) {
          // Image fits horizontally - center it
          const centerX = (containerRect.width - scaledWidth) / 2;
          minX = centerX;
          maxX = centerX;
        } else {
          // Image is wider than container - allow panning
          minX = containerRect.width - scaledWidth;
          maxX = 0;
        }
        
        if (scaledHeight <= containerRect.height) {
          // Image fits vertically - center it
          const centerY = (containerRect.height - scaledHeight) / 2;
          minY = centerY;
          maxY = centerY;
        } else {
          // Image is taller than container - allow panning
          minY = containerRect.height - scaledHeight;
          maxY = 0;
        }

        const clampedX = Math.max(minX, Math.min(maxX, newX));
        const clampedY = Math.max(minY, Math.min(maxY, newY));

        setPanOffset({ x: clampedX, y: clampedY });
      } else {
        setPanOffset({ x: newX, y: newY });
      }
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
  };

  return (
    <div
      ref={containerRef}
      className={`relative border-2 border-dashed rounded-lg overflow-hidden ${className}`}
      style={{
        width: '100%',
        minHeight: '400px',
      }}
      data-testid="world-map-viewer"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
    >
      <div
        className={`${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        style={{
          transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
          transition: isDragging ? 'none' : 'transform 0.1s ease-out',
        }}
      >
        <img
          ref={imageRef}
          src={map.imageData}
          alt={map.name}
          className="w-full h-full object-contain pointer-events-none select-none"
          draggable={false}
        />

      {/* Render location pins */}
      <TooltipProvider>
        {locations.map((location: Location) => {
          const isLatestEvent = location.id === latestEventLocationId;
          const pinColor = isLatestEvent ? 'text-orange-500' : 'text-green-500';
          const pinShadow = isLatestEvent 
            ? 'drop-shadow-[0_2px_8px_rgba(249,115,22,0.6)]' 
            : 'drop-shadow-[0_2px_8px_rgba(34,197,94,0.6)]';
          const bgColor = isLatestEvent ? 'bg-orange-500' : 'bg-green-500';
          
          return (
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
                      <MapPinIcon className={`h-8 w-8 ${pinColor} ${pinShadow} group-hover:scale-110 transition-transform`} />
                      <div className={`mt-1 ${bgColor} text-white text-xs px-2 py-1 rounded font-semibold shadow-lg whitespace-nowrap`}>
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
                    <MapPinIcon className={`h-3 w-3 ${pinColor}`} />
                    <span>X: {location.x.toFixed(2)}%, Y: {location.y.toFixed(2)}%</span>
                  </div>
                  <LocationEvents locationId={location.id} onEventClick={(event) => setSelectedEvent(event as EventWithCategory)} />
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
                  <MapPinIcon className={`h-3 w-3 ${pinColor}`} />
                  <span>X: {location.x.toFixed(2)}%, Y: {location.y.toFixed(2)}%</span>
                </div>
                <LocationEvents locationId={location.id} onEventClick={(event) => setSelectedEvent(event as EventWithCategory)} />
              </div>
            </PopoverContent>
          </Popover>
        );})}
      </TooltipProvider>
      </div>
      
      {/* Zoom indicator */}
      <div className="absolute bottom-2 left-2 bg-black/80 text-white px-3 py-1 rounded text-xs pointer-events-none">
        Drag to pan • Scroll to zoom ({Math.round(zoom * 100)}%)
      </div>
      
      {/* Event Detail Dialog */}
      <EventDetailDialog
        event={selectedEvent}
        open={!!selectedEvent}
        onOpenChange={(open) => !open && setSelectedEvent(null)}
      />
    </div>
  );
}
