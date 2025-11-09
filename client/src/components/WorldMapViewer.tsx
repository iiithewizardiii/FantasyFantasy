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
import { MapPin as MapPinIcon } from "lucide-react";
import { type Image, type Location } from "@shared/schema";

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
        aspectRatio: `${map.width}/${map.height}`,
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
              </div>
            </PopoverContent>
          </Popover>
        ))}
      </TooltipProvider>
    </div>
  );
}
