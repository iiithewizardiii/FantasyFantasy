import { useState, useRef, useEffect } from 'react';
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
  centerOn?: { x: number; y: number } | null;
}

export function InteractiveMap({
  locations = [],
  onLocationClick,
  onMapClick,
  selectedLocationId,
  mode = 'view',
  centerOn = null
}: InteractiveMapProps) {
  const [hoveredLocation, setHoveredLocation] = useState<number | null>(null);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapImageRef = useRef<HTMLImageElement>(null);
  const hasDraggedRef = useRef(false);
  const prevZoomRef = useRef(1);
  
  const MIN_ZOOM = 1; // 100% - don't allow zoom out below original size
  const MAX_ZOOM = 3;
  const ZOOM_STEP = 0.15;
  const INITIAL_PAN_OFFSET = { x: 0, y: 0 };

  const { data: mapSettings } = useQuery<MapSettings | null>({
    queryKey: ['/api/map-settings'],
    staleTime: Infinity, // Cache forever - map rarely changes
    gcTime: Infinity,     // Keep in memory
  });

  // Use database map if available, otherwise static fallback
  // Simplified: no loading checks to prevent image switching
  const currentMapImage = mapSettings?.mapImage || mapImage;

  const MAP_SCALE = 2;

  // Center map on a specific position when centerOn prop changes
  useEffect(() => {
    if (centerOn && mapContainerRef.current) {
      const containerRect = mapContainerRef.current.getBoundingClientRect();
      
      // Calculate offset to center the position in the viewport (accounting for zoom)
      const offsetX = (containerRect.width / 2) - centerOn.x * zoom;
      const offsetY = (containerRect.height / 2) - centerOn.y * zoom;
      
      setPanOffset({ x: offsetX, y: offsetY });
    }
  }, [centerOn, zoom]);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button === 0) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
      hasDraggedRef.current = false;
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDragging) {
      const newX = e.clientX - dragStart.x;
      const newY = e.clientY - dragStart.y;

      const deltaX = Math.abs(newX - panOffset.x);
      const deltaY = Math.abs(newY - panOffset.y);
      
      if (deltaX > 3 || deltaY > 3) {
        hasDraggedRef.current = true;
      }

      // Clamp panning to scaled image boundaries
      if (mapContainerRef.current && mapImageRef.current) {
        const containerRect = mapContainerRef.current.getBoundingClientRect();
        const imgWidth = (mapImageRef.current.naturalWidth || mapImageRef.current.width) * zoom;
        const imgHeight = (mapImageRef.current.naturalHeight || mapImageRef.current.height) * zoom;

        // Calculate boundaries: map can't pan beyond its edges
        const maxX = 0;
        const minX = Math.min(0, containerRect.width - imgWidth);
        const maxY = 0;
        const minY = Math.min(0, containerRect.height - imgHeight);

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

  // Scroll wheel zoom - zooms toward cursor position
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!mapContainerRef.current) return;
    
    const containerRect = mapContainerRef.current.getBoundingClientRect();
    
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

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (hasDraggedRef.current) {
      return;
    }
    
    if (mode === 'edit' && onMapClick && mapContainerRef.current) {
      const rect = mapContainerRef.current.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;
      
      // Convert screen coordinates to map coordinates (accounting for zoom)
      const actualX = Math.round((clickX - panOffset.x) / zoom);
      const actualY = Math.round((clickY - panOffset.y) / zoom);
      
      onMapClick(actualX, actualY);
    }
  };

  const handleLocationMarkerClick = (e: React.MouseEvent, location: Location) => {
    e.stopPropagation();
    if (hasDraggedRef.current) {
      return;
    }
    
    if (onLocationClick) {
      onLocationClick(location);
    }
  };

  return (
    <div 
      ref={mapContainerRef}
      className="relative w-full h-[750px] bg-gray-900 rounded-lg overflow-hidden"
      data-testid="interactive-map-container"
      onWheel={handleWheel}
    >
      <div 
        className={`absolute ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        style={{ 
          transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
          transition: isDragging ? 'none' : 'transform 0.1s ease-out'
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onClick={handleMapClick}
        data-testid="interactive-map"
      >
        <img 
          ref={mapImageRef}
          src={currentMapImage} 
          alt="World Map" 
          className="pointer-events-none select-none"
          style={{ maxWidth: 'none', height: 'auto' }}
          draggable={false}
        />
        {locations.filter(loc => loc.mapX != null && loc.mapY != null).map((location) => (
          <div
            key={location.id}
            className={`absolute flex items-center gap-2 cursor-pointer transition-all ${
              selectedLocationId === location.id
                ? 'scale-125 z-20'
                : hoveredLocation === location.id
                ? 'scale-110 z-10'
                : 'z-0'
            }`}
            style={{
              left: `${location.mapX}px`,
              top: `${location.mapY}px`,
              transform: 'translate(-12px, -12px)', // Center the pip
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
            } shadow-lg flex-shrink-0`} />
            <div className="whitespace-nowrap bg-black/80 text-white px-2 py-1 rounded text-sm pointer-events-none shadow-lg">
              {location.name}
            </div>
          </div>
        ))}
        {mode === 'edit' && (
          <div className="absolute top-4 right-4 bg-black/80 text-white px-4 py-2 rounded-lg text-sm pointer-events-none">
            Click on map to place location marker
          </div>
        )}
      </div>
      
      <div className="absolute bottom-4 left-4 bg-black/80 text-white px-3 py-1 rounded text-xs pointer-events-none">
        Drag to pan • Scroll to zoom ({Math.round(zoom * 100)}%)
      </div>
    </div>
  );
}
