import { useRef, useEffect, useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Progress } from "@/components/ui/progress";
import type { MapRevealSettings, Image } from "@shared/schema";

interface MapRevealCanvasProps {
  className?: string;
  showAdminPanel?: boolean;
  enableZoom?: boolean;
  onSettingsChange?: (settings: Partial<MapRevealSettings>) => void;
  settings?: MapRevealSettings | null;
  baseImageUrl?: string | null;
  topImageUrl?: string | null;
  children?: React.ReactNode;
  onCanvasClick?: (e: React.MouseEvent<HTMLCanvasElement>) => void;
}

const LOCAL_STORAGE_KEY = "mapRevealSelection";

export function MapRevealCanvas({
  className = "",
  showAdminPanel = false,
  enableZoom = false,
  onSettingsChange,
  settings: propSettings,
  baseImageUrl: propBaseUrl,
  topImageUrl: propTopUrl,
  children,
  onCanvasClick,
}: MapRevealCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number>(0);
  const needsRenderRef = useRef(true);
  
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const [baseImage, setBaseImage] = useState<HTMLImageElement | null>(null);
  const [topImage, setTopImage] = useState<HTMLImageElement | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  
  const { data: fetchedSettings } = useQuery<MapRevealSettings>({
    queryKey: ["/api/map-reveal-settings"],
    enabled: !propSettings,
  });
  
  const { data: mapSettings } = useQuery<{ mapImage: string } | null>({
    queryKey: ["/api/map-settings"],
  });
  
  // Only load images for admin panel (local storage selections need image lookup)
  const { data: images = [] } = useQuery<Image[]>({
    queryKey: ["/api/images"],
    enabled: showAdminPanel, // Only needed for admin panel image selection
  });
  
  const mapImages = images.filter((img) => img.category === "map" || img.category === "MapReveal");
  
  const settings = propSettings || fetchedSettings;
  
  const getLocalSelection = useCallback(() => {
    if (!showAdminPanel) return null; // Only use local storage for admin
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {
    }
    return null;
  }, [showAdminPanel]);
  
  // Optimized URL resolution: use stored URLs directly, fall back to image lookup only for admin
  const baseImageUrl = propBaseUrl || (() => {
    // Priority 1: Local admin selection (admin only)
    const localSelection = getLocalSelection();
    if (localSelection?.baseImageId && mapImages.length > 0) {
      const img = mapImages.find((i) => i.id === localSelection.baseImageId);
      if (img) return img.imageData;
    }
    // Priority 2: Stored URL from settings (fast path - no image query needed)
    if (settings?.baseImageUrl) {
      return settings.baseImageUrl;
    }
    // Priority 3: Fall back to map settings
    return mapSettings?.mapImage || null;
  })();
  
  const topImageUrl = propTopUrl || (() => {
    // Priority 1: Local admin selection (admin only)
    const localSelection = getLocalSelection();
    if (localSelection?.topImageId && mapImages.length > 0) {
      const img = mapImages.find((i) => i.id === localSelection.topImageId);
      if (img) return img.imageData;
    }
    // Priority 2: Stored URL from settings (fast path - no image query needed)
    if (settings?.topImageUrl) {
      return settings.topImageUrl;
    }
    // Priority 3: Fall back to map settings
    return mapSettings?.mapImage || null;
  })();
  
  const revealRadius = settings?.revealRadius || 150;
  const edgeSoftness = settings?.edgeSoftness || 50;
  
  useEffect(() => {
    if (!baseImageUrl) {
      setIsLoading(false);
      setLoadProgress(100);
      return;
    }
    
    setIsLoading(true);
    setLoadProgress(0);
    
    let loadedCount = 0;
    const totalImages = topImageUrl && topImageUrl !== baseImageUrl ? 2 : 1;
    
    const updateProgress = () => {
      loadedCount++;
      setLoadProgress((loadedCount / totalImages) * 100);
      if (loadedCount >= totalImages) {
        setIsLoading(false);
      }
    };
    
    const baseImg = new window.Image();
    baseImg.crossOrigin = "anonymous";
    baseImg.onload = () => {
      setBaseImage(baseImg);
      updateProgress();
      needsRenderRef.current = true;
    };
    baseImg.onerror = () => {
      console.error("Failed to load base image");
      updateProgress();
    };
    baseImg.src = baseImageUrl;
    
    if (topImageUrl && topImageUrl !== baseImageUrl) {
      const topImg = new window.Image();
      topImg.crossOrigin = "anonymous";
      topImg.onload = () => {
        setTopImage(topImg);
        updateProgress();
        needsRenderRef.current = true;
      };
      topImg.onerror = () => {
        console.error("Failed to load top image");
        updateProgress();
      };
      topImg.src = topImageUrl;
    } else {
      setTopImage(null);
    }
  }, [baseImageUrl, topImageUrl]);
  
  useEffect(() => {
    if (!offscreenCanvasRef.current) {
      offscreenCanvasRef.current = document.createElement("canvas");
    }
  }, []);
  
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        const newWidth = Math.floor(width);
        const newHeight = Math.floor(height);
        if (newWidth !== canvasSize.width || newHeight !== canvasSize.height) {
          setCanvasSize({ width: newWidth, height: newHeight });
          needsRenderRef.current = true;
        }
      }
    });
    
    observer.observe(container);
    return () => observer.disconnect();
  }, [canvasSize.width, canvasSize.height]);
  
  useEffect(() => {
    needsRenderRef.current = true;
  }, [mousePos, zoom, panOffset, revealRadius, edgeSoftness, baseImage, topImage]);
  
  const render = useCallback(() => {
    if (!needsRenderRef.current) {
      animationFrameRef.current = requestAnimationFrame(render);
      return;
    }
    
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !baseImage) {
      animationFrameRef.current = requestAnimationFrame(render);
      return;
    }
    
    needsRenderRef.current = false;
    
    const dpr = window.devicePixelRatio || 1;
    const displayWidth = canvasSize.width;
    const displayHeight = canvasSize.height;
    
    if (canvas.width !== displayWidth * dpr || canvas.height !== displayHeight * dpr) {
      canvas.width = displayWidth * dpr;
      canvas.height = displayHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    
    ctx.clearRect(0, 0, displayWidth, displayHeight);
    
    if (displayWidth <= 0 || displayHeight <= 0) {
      animationFrameRef.current = requestAnimationFrame(render);
      return;
    }
    
    const imageAspect = baseImage.naturalWidth / baseImage.naturalHeight;
    const containerAspect = displayWidth / displayHeight;
    
    let drawWidth: number, drawHeight: number;
    if (imageAspect > containerAspect) {
      drawWidth = displayWidth;
      drawHeight = displayWidth / imageAspect;
    } else {
      drawHeight = displayHeight;
      drawWidth = displayHeight * imageAspect;
    }
    
    const scaledWidth = drawWidth * zoom;
    const scaledHeight = drawHeight * zoom;
    const offsetX = (displayWidth - drawWidth) / 2 + panOffset.x;
    const offsetY = (displayHeight - drawHeight) / 2 + panOffset.y;
    
    ctx.drawImage(baseImage, offsetX, offsetY, scaledWidth, scaledHeight);
    
    if (topImage && mousePos) {
      const offscreen = offscreenCanvasRef.current;
      if (offscreen) {
        offscreen.width = displayWidth * dpr;
        offscreen.height = displayHeight * dpr;
        const offCtx = offscreen.getContext("2d");
        
        if (offCtx) {
          offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          offCtx.clearRect(0, 0, displayWidth, displayHeight);
          
          offCtx.drawImage(topImage, offsetX, offsetY, scaledWidth, scaledHeight);
          
          offCtx.globalCompositeOperation = "destination-in";
          
          const softnessRatio = Math.max(0.01, edgeSoftness / 100);
          const innerRadius = revealRadius * (1 - softnessRatio);
          const outerRadius = revealRadius;
          
          const gradient = offCtx.createRadialGradient(
            mousePos.x,
            mousePos.y,
            innerRadius,
            mousePos.x,
            mousePos.y,
            outerRadius
          );
          gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
          gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
          
          offCtx.fillStyle = gradient;
          offCtx.beginPath();
          offCtx.arc(mousePos.x, mousePos.y, outerRadius, 0, Math.PI * 2);
          offCtx.fill();
          
          ctx.drawImage(offscreen, 0, 0, displayWidth, displayHeight);
        }
      }
    }
    
    animationFrameRef.current = requestAnimationFrame(render);
  }, [baseImage, topImage, mousePos, canvasSize, zoom, panOffset, revealRadius, edgeSoftness]);
  
  useEffect(() => {
    if (isLoading || !baseImage) return;
    
    animationFrameRef.current = requestAnimationFrame(render);
    
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isLoading, baseImage, render]);
  
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    if (isDragging) {
      const newX = e.clientX - dragStart.x;
      const newY = e.clientY - dragStart.y;
      setPanOffset({ x: newX, y: newY });
    } else {
      setMousePos({ x, y });
    }
  }, [isDragging, dragStart]);
  
  const handleMouseLeave = useCallback(() => {
    setMousePos(null);
    setIsDragging(false);
  }, []);
  
  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button === 0 && zoom > 1) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
    }
  }, [zoom, panOffset]);
  
  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);
  
  const handleWheel = useCallback((e: React.WheelEvent<HTMLCanvasElement>) => {
    if (!showAdminPanel && !enableZoom) return;
    
    e.preventDefault();
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    const newZoom = Math.max(1, Math.min(5, zoom + delta));
    
    if (newZoom === zoom) return;
    
    if (newZoom === 1) {
      setZoom(1);
      setPanOffset({ x: 0, y: 0 });
      return;
    }
    
    const mapPointX = (mouseX - panOffset.x) / zoom;
    const mapPointY = (mouseY - panOffset.y) / zoom;
    
    const newOffsetX = mouseX - mapPointX * newZoom;
    const newOffsetY = mouseY - mapPointY * newZoom;
    
    setZoom(newZoom);
    setPanOffset({ x: newOffsetX, y: newOffsetY });
    
    if (onSettingsChange) {
      onSettingsChange({ defaultZoom: newZoom });
    }
  }, [showAdminPanel, enableZoom, zoom, panOffset, onSettingsChange]);
  
  if (!baseImageUrl) {
    return (
      <div className={`relative flex items-center justify-center bg-muted/20 border-2 border-dashed rounded-lg ${className}`}>
        <div className="text-center text-muted-foreground p-8">
          <p className="mb-2">No map image configured</p>
          <p className="text-sm">Please configure a map in General Settings</p>
        </div>
        {children}
      </div>
    );
  }
  
  const cursorClass = isDragging ? "cursor-grabbing" : zoom > 1 ? "cursor-grab" : "cursor-crosshair";
  
  // Calculate container height based on image aspect ratio to prevent shrinking
  const containerStyle: React.CSSProperties = {};
  if (baseImage && canvasSize.width > 0) {
    const imageAspect = baseImage.naturalWidth / baseImage.naturalHeight;
    containerStyle.height = canvasSize.width / imageAspect;
  }
  
  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${cursorClass} ${className}`}
      style={containerStyle}
    >
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/80 z-10">
          <div className="w-64 space-y-4">
            <div className="text-center text-sm text-muted-foreground mb-2">
              Loading map images...
            </div>
            <Progress value={loadProgress} className="h-2" />
            <div className="text-center text-xs text-muted-foreground">
              {Math.round(loadProgress)}%
            </div>
          </div>
        </div>
      )}
      
      <canvas
        ref={canvasRef}
        className={`w-full h-full ${isDragging ? "cursor-grabbing" : zoom > 1 ? "cursor-grab" : "cursor-crosshair"}`}
        style={{
          width: canvasSize.width || "100%",
          height: canvasSize.height || "100%",
        }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        onClick={onCanvasClick}
      />
      
      {(showAdminPanel || enableZoom) && zoom > 1 && (
        <div className="absolute bottom-2 left-2 bg-black/80 text-white px-3 py-1 rounded text-xs pointer-events-none">
          Zoom: {Math.round(zoom * 100)}% • Drag to pan
        </div>
      )}
      
      {children}
    </div>
  );
}
