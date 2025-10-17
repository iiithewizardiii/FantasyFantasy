import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapSettings } from '@shared/schema';
import mapImage from '@assets/FF_Map6sm_1760662868755.png';

interface Location {
  id: number;
  name: string;
  mapX?: number | null;
  mapY?: number | null;
}

interface InteractiveMapProps {
  locations?: Location[];
  onLocationClick?: (location: Location) => void;
  onMapClick?: (x: number, y: number) => void;
  selectedLocationId?: number;
  mode?: 'view' | 'edit';
}

export function InteractiveMap({
  locations = [],
  onLocationClick,
  onMapClick,
  selectedLocationId,
  mode = 'view'
}: InteractiveMapProps) {
  const [hoveredLocation, setHoveredLocation] = useState<number | null>(null);

  // Fetch map settings from the backend
  const { data: mapSettings, isLoading: isLoadingMap } = useQuery<MapSettings | null>({
    queryKey: ['/api/map-settings'],
  });

  // Use custom map if available, otherwise use default
  // Important: Always use the static import as fallback to ensure map is always visible
  const currentMapImage = (mapSettings?.mapImage && !isLoadingMap) ? mapSettings.mapImage : mapImage;

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (mode === 'edit' && onMapClick) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = Math.round(e.clientX - rect.left);
      const y = Math.round(e.clientY - rect.top);
      onMapClick(x, y);
    }
  };

  const handleLocationMarkerClick = (e: React.MouseEvent, location: Location) => {
    e.stopPropagation();
    if (onLocationClick) {
      onLocationClick(location);
    }
  };

  return (
    <div className="relative w-full h-[500px] bg-gray-900 rounded-lg overflow-hidden">
      <div 
        className="relative w-full h-full cursor-crosshair"
        onClick={handleMapClick}
        style={{ backgroundImage: `url(${currentMapImage})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
        data-testid="interactive-map"
      >
        {locations.filter(loc => loc.mapX != null && loc.mapY != null).map((location) => (
          <div
            key={location.id}
            className={`absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-all ${
              selectedLocationId === location.id
                ? 'scale-125 z-20'
                : hoveredLocation === location.id
                ? 'scale-110 z-10'
                : 'z-0'
            }`}
            style={{
              left: `${location.mapX}px`,
              top: `${location.mapY}px`,
            }}
            onClick={(e) => handleLocationMarkerClick(e, location)}
            onMouseEnter={() => setHoveredLocation(location.id)}
            onMouseLeave={() => setHoveredLocation(null)}
            data-testid={`map-marker-${location.id}`}
          >
            <div className={`w-6 h-6 rounded-full border-2 ${
              selectedLocationId === location.id
                ? 'bg-yellow-500 border-yellow-300'
                : 'bg-red-500 border-red-300'
            } shadow-lg`} />
            {(hoveredLocation === location.id || selectedLocationId === location.id) && (
              <div className="absolute top-8 left-1/2 transform -translate-x-1/2 whitespace-nowrap bg-black/90 text-white px-2 py-1 rounded text-sm">
                {location.name}
              </div>
            )}
          </div>
        ))}
        {mode === 'edit' && (
          <div className="absolute top-4 right-4 bg-black/80 text-white px-4 py-2 rounded-lg text-sm">
            Click on map to place location marker
          </div>
        )}
      </div>
    </div>
  );
}
