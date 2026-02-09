import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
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
import { MapPin as MapPinIcon, Upload, X, Pencil, Trash2, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { insertImageSchema, insertLocationSchema, type InsertImage, type InsertLocation, type Image, type Location, type MapSettings, type Event, type MapRevealSettings } from "@shared/schema";
import { ImageSelector } from "@/components/ImageSelector";
import { MapRevealCanvas } from "@/components/MapRevealCanvas";
import { MapRevealAdminPanel } from "@/components/MapRevealAdminPanel";

// Component to display published events for a location
function LocationEvents({ locationId }: { locationId: number }) {
  const { data: events = [], isLoading } = useQuery<Event[]>({
    queryKey: [`/api/locations/${locationId}/events`],
  });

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
          {events.map((event) => (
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
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function WorldMapPage() {
  const { toast } = useToast();
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapImageDialogOpen, setMapImageDialogOpen] = useState(false);
  const [locationDialogOpen, setLocationDialogOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [selectedMapId, setSelectedMapId] = useState<number | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [placementMode, setPlacementMode] = useState(false);
  const [hoveredLocation, setHoveredLocation] = useState<Location | null>(null);
  const [draggingLocation, setDraggingLocation] = useState<Location | null>(null);
  const [dragPosition, setDragPosition] = useState<{ x: number; y: number } | null>(null);

  // Fetch map settings to get the current configured map
  const { data: mapSettings, isLoading: mapSettingsLoading } = useQuery<MapSettings | null>({
    queryKey: ["/api/map-settings"],
  });

  const { data: locations = [], isLoading: locationsLoading } = useQuery({
    queryKey: ["/api/locations"],
  });

  // Fetch map reveal settings for the reveal effect
  const { data: mapRevealSettings } = useQuery<MapRevealSettings>({
    queryKey: ["/api/map-reveal-settings"],
  });

  // Fetch images to get URLs for base and top images
  const { data: images = [] } = useQuery<Image[]>({
    queryKey: ["/api/images"],
  });

  // Get URLs for base and top images from reveal settings
  const baseRevealImageUrl = mapRevealSettings?.baseImageId
    ? images.find((img) => img.id === mapRevealSettings.baseImageId)?.imageUrl
    : mapSettings?.mapImage;
  
  const topRevealImageUrl = mapRevealSettings?.topImageId
    ? images.find((img) => img.id === mapRevealSettings.topImageId)?.imageUrl
    : undefined;

  // Use the map image from settings - this ensures we show the same map as Dashboard
  const currentMapImageUrl = mapSettings?.mapImage || null;
  const mapsLoading = mapSettingsLoading;

  // Handle ESC key to cancel placement mode or drag
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (draggingLocation) {
          setDraggingLocation(null);
          setDragPosition(null);
          toast({ title: "Location drag cancelled" });
        } else if (placementMode) {
          setPlacementMode(false);
          toast({ title: "Location placement cancelled" });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [placementMode, draggingLocation, toast]);

  // Handle drag events for location repositioning
  useEffect(() => {
    if (!draggingLocation) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!mapRef.current || !draggingLocation) return;
      
      const rect = mapRef.current.getBoundingClientRect();
      const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
      
      setDragPosition({ x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 });
    };

    const handleMouseUp = () => {
      if (draggingLocation && dragPosition) {
        // Round coordinates to integers as the database expects integer values
        const roundedX = Math.round(dragPosition.x);
        const roundedY = Math.round(dragPosition.y);
        // Save the new position
        updateLocationMutation.mutate({
          id: draggingLocation.id,
          data: { x: roundedX, y: roundedY }
        });
        toast({ 
          title: "Location moved", 
          description: `${draggingLocation.name} moved to (${roundedX}%, ${roundedY}%)` 
        });
      }
      setDraggingLocation(null);
      setDragPosition(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [draggingLocation, dragPosition, toast]);

  // Handle starting a drag on a location pin
  const handleLocationDragStart = (e: React.MouseEvent, location: Location) => {
    e.preventDefault();
    e.stopPropagation();
    setDraggingLocation(location);
    setDragPosition({ x: location.x, y: location.y });
  };

  const mapImageForm = useForm<InsertImage>({
    resolver: zodResolver(insertImageSchema),
    defaultValues: {
      name: "",
      description: "",
      imageData: "",
      category: "map",
    },
  });

  const locationForm = useForm<InsertLocation>({
    resolver: zodResolver(insertLocationSchema),
    defaultValues: {
      name: "",
      description: "",
      x: 0,
      y: 0,
      imageUrl: null,
      visible: true,
      clickable: true,
    },
  });

  const createMapImageMutation = useMutation({
    mutationFn: async (data: InsertImage) => {
      return await apiRequest("POST", "/api/images", data);
    },
    onSuccess: (newMap) => {
      queryClient.invalidateQueries({ queryKey: ["/api/images", { category: "map" }] });
      queryClient.invalidateQueries({ queryKey: ["/api/images"] });
      setMapImageDialogOpen(false);
      setSelectedMapId(newMap.id);
      mapImageForm.reset();
      setImagePreview('');
      toast({ title: "Map uploaded successfully" });
    },
    onError: () => {
      toast({ title: "Failed to upload map", variant: "destructive" });
    },
  });

  const deleteMapImageMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/images/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/images", { category: "map" }] });
      queryClient.invalidateQueries({ queryKey: ["/api/images"] });
      setSelectedMapId(null);
      toast({ title: "Map deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete map", variant: "destructive" });
    },
  });

  const createLocationMutation = useMutation({
    mutationFn: async (data: InsertLocation) => {
      return await apiRequest("POST", "/api/locations", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
      setLocationDialogOpen(false);
      locationForm.reset();
      toast({ title: "Location created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create location", variant: "destructive" });
    },
  });

  const updateLocationMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertLocation> }) => {
      return await apiRequest("PATCH", `/api/locations/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
      setLocationDialogOpen(false);
      setEditingLocation(null);
      locationForm.reset();
      toast({ title: "Location updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update location", variant: "destructive" });
    },
  });

  const deleteLocationMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/locations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
      toast({ title: "Location deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete location", variant: "destructive" });
    },
  });

  const handleMapImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Map image should not exceed 5MB",
        variant: "destructive",
      });
      return;
    }

    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please upload an image file",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setImagePreview(dataUrl);
      mapImageForm.setValue('imageData', dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleMapClick = (event: React.MouseEvent<HTMLElement>) => {
    if (!currentMapImageUrl || !placementMode) return;

    const rect = mapRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;

    // Set coordinates in form and open dialog
    locationForm.setValue('x', Math.round(x * 100) / 100);
    locationForm.setValue('y', Math.round(y * 100) / 100);
    setPlacementMode(false);
    setLocationDialogOpen(true);
  };

  const startLocationPlacement = () => {
    if (!currentMapImageUrl) {
      toast({ 
        title: "No map available", 
        description: "Please configure a map in General Settings first",
        variant: "destructive" 
      });
      return;
    }
    setPlacementMode(true);
    toast({ title: "Click on the map to place location", description: "Press ESC to cancel" });
  };

  const openLocationDialog = (location?: Location) => {
    if (location) {
      setEditingLocation(location);
      locationForm.reset({
        name: location.name,
        description: location.description || "",
        x: location.x,
        y: location.y,
        imageUrl: location.imageUrl || null,
        visible: location.visible ?? true,
        clickable: location.clickable ?? true,
      });
    } else {
      setEditingLocation(null);
      locationForm.reset({
        name: "",
        description: "",
        x: 0,
        y: 0,
        imageUrl: null,
        visible: true,
        clickable: true,
      });
    }
    setLocationDialogOpen(true);
  };

  const getCursorStyle = () => {
    if (draggingLocation) {
      return 'grabbing';
    }
    if (placementMode) {
      return 'crosshair';
    }
    return 'default';
  };

  return (
    <div className="container mx-auto py-8 space-y-8" data-testid="page-world-map">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold" data-testid="heading-world-map">World Map</h1>
          <p className="text-muted-foreground">Manage your fantasy world's geography and locations</p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={startLocationPlacement}
            variant={placementMode ? "destructive" : "default"}
            data-testid="button-add-location"
          >
            {placementMode ? (
              <>
                <X className="mr-2 h-4 w-4" />
                Cancel Placement
              </>
            ) : (
              <>
                <MapPinIcon className="mr-2 h-4 w-4" />
                Add Location
              </>
            )}
          </Button>
        </div>
      </div>

      {placementMode && (
        <Card className="bg-green-500/10 border-green-500">
          <CardContent className="py-4">
            <p className="text-green-700 dark:text-green-300 font-medium">
              📍 Location Placement Mode Active - Click on the map to place a location or press ESC to cancel
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {currentMapImageUrl && (
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>World Map</CardTitle>
                </div>
                <CardDescription>
                  {placementMode ? "Click on the map to place a location" : `${locations.length} locations placed`}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div
                  ref={mapRef}
                  className="relative border-2 border-dashed rounded-lg overflow-hidden"
                  style={{ 
                    width: '100%', 
                    cursor: getCursorStyle()
                  }}
                  data-testid="interactive-map"
                >
                  <MapRevealCanvas
                    baseImageUrl={baseRevealImageUrl || currentMapImageUrl}
                    topImageUrl={topRevealImageUrl}
                    settings={mapRevealSettings}
                    showAdminPanel={true}
                    className="w-full"
                    onCanvasClick={handleMapClick}
                  >
                    {/* Render location pins as children for proper positioning */}
                    <TooltipProvider>
                      {locations.map((location: Location) => {
                        const isDragging = draggingLocation?.id === location.id;
                        const pinX = isDragging && dragPosition ? dragPosition.x : location.x;
                        const pinY = isDragging && dragPosition ? dragPosition.y : location.y;
                        
                        return (
                        <Popover key={location.id} open={isDragging ? false : undefined}>
                          <Tooltip open={isDragging ? false : undefined}>
                            <TooltipTrigger asChild>
                              <PopoverTrigger asChild>
                                <div
                                  className={`absolute transform -translate-x-1/2 -translate-y-full group pointer-events-auto ${isDragging ? 'cursor-grabbing z-50' : 'cursor-grab'}`}
                                  style={{ left: `${pinX}%`, top: `${pinY}%` }}
                                  data-testid={`location-pin-${location.id}`}
                                  onMouseDown={(e) => handleLocationDragStart(e, location)}
                                >
                                  <div className="flex flex-col items-center">
                                    <MapPinIcon className={`h-8 w-8 drop-shadow-[0_2px_8px_rgba(34,197,94,0.6)] group-hover:scale-110 transition-transform ${isDragging ? 'text-amber-500 scale-125' : 'text-green-500'}`} />
                                    <div className={`mt-1 text-white text-xs px-2 py-1 rounded font-semibold shadow-lg whitespace-nowrap ${isDragging ? 'bg-amber-500' : 'bg-green-500'}`}>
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
                              <div className="flex gap-2 pt-2 border-t">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="flex-1"
                                  onClick={() => openLocationDialog(location)}
                                  data-testid={`button-edit-location-${location.id}`}
                                >
                                  <Pencil className="h-3 w-3 mr-1" />
                                  Edit
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  className="flex-1"
                                  onClick={() => deleteLocationMutation.mutate(location.id)}
                                  data-testid={`button-delete-location-${location.id}`}
                                >
                                  <Trash2 className="h-3 w-3 mr-1" />
                                  Delete
                                </Button>
                              </div>
                            </div>
                          </PopoverContent>
                        </Popover>
                        );
                      })}
                    </TooltipProvider>
                  </MapRevealCanvas>
                  
                  <MapRevealAdminPanel />
                </div>
              </CardContent>
            </Card>
          )}
          {!currentMapImageUrl && !mapsLoading && (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground mb-4">No map configured</p>
                <p className="text-sm text-muted-foreground">
                  Please configure a map in General Settings first
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Locations</CardTitle>
              <CardDescription>{locations.length} locations</CardDescription>
            </CardHeader>
            <CardContent>
              {locationsLoading ? (
                <p>Loading locations...</p>
              ) : (
                <div className="space-y-2 max-h-[600px] overflow-y-auto">
                  {locations.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No locations yet. Click "Add Location" to get started.
                    </p>
                  ) : (
                    locations.map((location: Location) => (
                      <div
                        key={location.id}
                        className="flex items-start justify-between p-3 border rounded hover:bg-accent transition-colors"
                        data-testid={`location-item-${location.id}`}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <MapPinIcon className="h-4 w-4 text-green-500 flex-shrink-0" />
                            <div className="font-medium truncate">{location.name}</div>
                          </div>
                          {location.description && (
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                              {location.description}
                            </p>
                          )}
                          <div className="text-xs text-muted-foreground mt-1">
                            {location.x.toFixed(1)}%, {location.y.toFixed(1)}%
                          </div>
                        </div>
                        <div className="flex gap-1 ml-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openLocationDialog(location)}
                            data-testid={`button-edit-location-sidebar-${location.id}`}
                          >
                            <Pencil className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => deleteLocationMutation.mutate(location.id)}
                            data-testid={`button-delete-location-sidebar-${location.id}`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={mapImageDialogOpen} onOpenChange={setMapImageDialogOpen}>
        <DialogContent data-testid="dialog-map-upload">
          <DialogHeader>
            <DialogTitle>Upload World Map</DialogTitle>
            <DialogDescription>Upload an image of your fantasy world</DialogDescription>
          </DialogHeader>
          <Form {...mapImageForm}>
            <form
              onSubmit={mapImageForm.handleSubmit((data) => {
                createMapImageMutation.mutate(data);
              })}
              className="space-y-4"
            >
              <FormField
                control={mapImageForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Map Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g., World of Eldoria" data-testid="input-map-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={mapImageForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value || ""} placeholder="e.g., Main world map" data-testid="input-map-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormItem>
                <FormLabel>Map Image</FormLabel>
                <FormControl>
                  <Input type="file" accept="image/*" onChange={handleMapImageUpload} data-testid="input-map-file" />
                </FormControl>
                {imagePreview && (
                  <img src={imagePreview} alt="Preview" className="mt-2 w-full rounded border" />
                )}
              </FormItem>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setMapImageDialogOpen(false)} data-testid="button-cancel-map">
                  Cancel
                </Button>
                <Button type="submit" disabled={createMapImageMutation.isPending} data-testid="button-save-map">
                  Upload
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={locationDialogOpen} onOpenChange={setLocationDialogOpen}>
        <DialogContent data-testid="dialog-location">
          <DialogHeader>
            <DialogTitle>{editingLocation ? "Edit Location" : "Add Location"}</DialogTitle>
            <DialogDescription>
              {editingLocation ? "Update" : "Create a new"} location on your world map
            </DialogDescription>
          </DialogHeader>
          <Form {...locationForm}>
            <form
              onSubmit={locationForm.handleSubmit((data) => {
                if (editingLocation) {
                  updateLocationMutation.mutate({ id: editingLocation.id, data });
                } else {
                  createLocationMutation.mutate(data);
                }
              })}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={locationForm.control}
                  name="x"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>X Position (%)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01" 
                          {...field} 
                          onChange={e => field.onChange(parseFloat(e.target.value))} 
                          data-testid="input-location-x" 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={locationForm.control}
                  name="y"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Y Position (%)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01" 
                          {...field} 
                          onChange={e => field.onChange(parseFloat(e.target.value))} 
                          data-testid="input-location-y" 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={locationForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Location name" data-testid="input-location-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={locationForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea {...field} value={field.value || ""} placeholder="Location description" rows={3} data-testid="input-location-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={locationForm.control}
                name="imageUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Thumbnail Image (Optional)</FormLabel>
                    <FormControl>
                      <ImageSelector
                        value={field.value || ""}
                        onChange={field.onChange}
                        category="Location"
                        label="Location Thumbnail"
                        allowUpload={true}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={locationForm.control}
                name="visible"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Visible on Map</FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Show this location on the World Map for all players
                      </div>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-location-visible"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={locationForm.control}
                name="clickable"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Clickable</FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Allow players to click this location for details. Clickable but not visible locations act as hidden secrets on the map.
                      </div>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-location-clickable"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setLocationDialogOpen(false)} data-testid="button-cancel-location">
                  Cancel
                </Button>
                <Button type="submit" disabled={createLocationMutation.isPending || updateLocationMutation.isPending} data-testid="button-save-location">
                  {editingLocation ? "Update" : "Create"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
