import { useState, useRef } from "react";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { PlusCircle, Trash2, Pencil, MapPin as MapPinIcon, Upload } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { insertImageSchema, insertMapPinSchema, insertLocationSchema, type InsertImage, type InsertMapPin, type InsertLocation, type Image, type MapPin, type Location } from "@shared/schema";

export default function WorldMapPage() {
  const { toast } = useToast();
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapImageDialogOpen, setMapImageDialogOpen] = useState(false);
  const [pinDialogOpen, setPinDialogOpen] = useState(false);
  const [locationDialogOpen, setLocationDialogOpen] = useState(false);
  const [editingPin, setEditingPin] = useState<MapPin | null>(null);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [selectedMapId, setSelectedMapId] = useState<number | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');

  const { data: mapImages = [], isLoading: mapsLoading } = useQuery({
    queryKey: ["/api/images", { category: "map" }],
  });

  const { data: pins = [], isLoading: pinsLoading } = useQuery({
    queryKey: ["/api/map-pins"],
  });

  const { data: locations = [], isLoading: locationsLoading } = useQuery({
    queryKey: ["/api/locations"],
  });

  const currentMap = selectedMapId ? mapImages.find((m: Image) => m.id === selectedMapId) : mapImages[0];

  const mapImageForm = useForm<InsertImage>({
    resolver: zodResolver(insertImageSchema),
    defaultValues: {
      name: "",
      description: "",
      imageData: "",
      category: "map",
    },
  });

  const pinForm = useForm<InsertMapPin>({
    resolver: zodResolver(insertMapPinSchema),
    defaultValues: {
      x: 0,
      y: 0,
      label: "",
      description: "",
      locationId: null,
    },
  });

  const locationForm = useForm<InsertLocation>({
    resolver: zodResolver(insertLocationSchema),
    defaultValues: {
      name: "",
      description: "",
      type: "",
      region: null,
      coordinates: null,
      population: null,
      ruler: null,
    },
  });

  const createMapImageMutation = useMutation({
    mutationFn: async (data: InsertImage) => {
      console.log('Mutation starting with data:', { ...data, imageData: data.imageData?.substring(0, 50) + '...' });
      try {
        const result = await apiRequest("/api/images", "POST", data);
        console.log('Mutation success:', result);
        return result;
      } catch (error) {
        console.error('Mutation error:', error);
        throw error;
      }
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
    onError: (error: any) => {
      console.error('Mutation onError:', error);
      toast({ 
        title: "Failed to upload map", 
        description: error?.message || "Unknown error occurred",
        variant: "destructive" 
      });
    },
  });

  const deleteMapImageMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/images/${id}`, "DELETE");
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

  const createPinMutation = useMutation({
    mutationFn: async (data: InsertMapPin) => {
      return await apiRequest("/api/map-pins", "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/map-pins"] });
      setPinDialogOpen(false);
      pinForm.reset();
      toast({ title: "Pin created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create pin", variant: "destructive" });
    },
  });

  const updatePinMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertMapPin> }) => {
      return await apiRequest(`/api/map-pins/${id}`, "PATCH", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/map-pins"] });
      setPinDialogOpen(false);
      setEditingPin(null);
      pinForm.reset();
      toast({ title: "Pin updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update pin", variant: "destructive" });
    },
  });

  const deletePinMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/map-pins/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/map-pins"] });
      toast({ title: "Pin deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete pin", variant: "destructive" });
    },
  });

  const createLocationMutation = useMutation({
    mutationFn: async (data: InsertLocation) => {
      return await apiRequest("/api/locations", "POST", data);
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
      return await apiRequest(`/api/locations/${id}`, "PATCH", data);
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
      return await apiRequest(`/api/locations/${id}`, "DELETE");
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

  const handleMapClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!currentMap || editingPin) return;

    const rect = mapRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;

    pinForm.setValue('x', Math.round(x * 100) / 100);
    pinForm.setValue('y', Math.round(y * 100) / 100);
    setPinDialogOpen(true);
  };

  const openPinDialog = (pin?: MapPin) => {
    if (pin) {
      setEditingPin(pin);
      pinForm.reset(pin);
    } else {
      setEditingPin(null);
      pinForm.reset({
        x: 0,
        y: 0,
        label: "",
        description: "",
        locationId: null,
      });
    }
    setPinDialogOpen(true);
  };

  const openLocationDialog = (location?: Location) => {
    if (location) {
      setEditingLocation(location);
      locationForm.reset(location);
    } else {
      setEditingLocation(null);
      locationForm.reset({
        name: "",
        description: "",
        type: "",
        region: null,
        coordinates: null,
        population: null,
        ruler: null,
      });
    }
    setLocationDialogOpen(true);
  };

  return (
    <div className="container mx-auto py-8 space-y-8" data-testid="page-world-map">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold" data-testid="heading-world-map">World Map</h1>
          <p className="text-muted-foreground">Manage your fantasy world's geography and locations</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setMapImageDialogOpen(true)} data-testid="button-upload-map">
            <Upload className="mr-2 h-4 w-4" />
            Upload Map
          </Button>
          <Button onClick={() => openLocationDialog()} data-testid="button-add-location">
            <PlusCircle className="mr-2 h-4 w-4" />
            Add Location
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {currentMap && (
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>{currentMap.name}</CardTitle>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => deleteMapImageMutation.mutate(currentMap.id)}
                    data-testid="button-delete-map"
                  >
                    Delete Map
                  </Button>
                </div>
                <CardDescription>Click on the map to add pins</CardDescription>
              </CardHeader>
              <CardContent>
                <div
                  ref={mapRef}
                  className="relative cursor-crosshair border-2 border-dashed rounded-lg overflow-hidden"
                  onClick={handleMapClick}
                  style={{ width: '100%', aspectRatio: `${currentMap.width}/${currentMap.height}` }}
                  data-testid="interactive-map"
                >
                  <img
                    src={currentMap.imageData}
                    alt={currentMap.name}
                    className="w-full h-full object-contain"
                  />
                  {pins.map((pin: MapPin) => {
                    const location = pin.locationId ? locations.find((l: Location) => l.id === pin.locationId) : null;
                    return (
                      <div
                        key={pin.id}
                        className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group"
                        style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                        onClick={(e) => {
                          e.stopPropagation();
                          openPinDialog(pin);
                        }}
                        data-testid={`map-pin-${pin.id}`}
                      >
                        <MapPinIcon className="h-6 w-6 text-red-500 drop-shadow-lg" />
                        <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-1 bg-black text-white text-xs px-2 py-1 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                          {pin.label}
                          {location && <div className="text-xs text-gray-300">{location.name}</div>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
          {!currentMap && !mapsLoading && (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground mb-4">No map uploaded yet</p>
                <Button onClick={() => setMapImageDialogOpen(true)} data-testid="button-upload-first-map">
                  <Upload className="mr-2 h-4 w-4" />
                  Upload Your First Map
                </Button>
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
                <div className="space-y-2 max-h-[400px] overflow-y-auto">
                  {locations.map((location: Location) => (
                    <div
                      key={location.id}
                      className="flex items-center justify-between p-2 border rounded"
                      data-testid={`location-${location.id}`}
                    >
                      <div>
                        <div className="font-medium">{location.name}</div>
                        <div className="text-xs text-muted-foreground">{location.type}</div>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openLocationDialog(location)}
                          data-testid={`button-edit-location-${location.id}`}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => deleteLocationMutation.mutate(location.id)}
                          data-testid={`button-delete-location-${location.id}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Map Pins</CardTitle>
              <CardDescription>{pins.length} pins placed</CardDescription>
            </CardHeader>
            <CardContent>
              {pinsLoading ? (
                <p>Loading pins...</p>
              ) : (
                <div className="space-y-2 max-h-[400px] overflow-y-auto">
                  {pins.map((pin: MapPin) => {
                    const location = pin.locationId ? locations.find((l: Location) => l.id === pin.locationId) : null;
                    return (
                      <div
                        key={pin.id}
                        className="flex items-center justify-between p-2 border rounded"
                        data-testid={`pin-item-${pin.id}`}
                      >
                        <div>
                          <div className="font-medium">{pin.label}</div>
                          {location && (
                            <Badge variant="secondary" className="text-xs">{location.name}</Badge>
                          )}
                        </div>
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openPinDialog(pin)}
                            data-testid={`button-edit-pin-${pin.id}`}
                          >
                            <Pencil className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => deletePinMutation.mutate(pin.id)}
                            data-testid={`button-delete-pin-${pin.id}`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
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
              onSubmit={mapImageForm.handleSubmit(
                (data) => {
                  console.log('Form data:', data);
                  createMapImageMutation.mutate(data);
                },
                (errors) => {
                  console.error('Form validation errors:', errors);
                  toast({
                    title: "Validation Error",
                    description: "Please fill in all required fields and upload an image",
                    variant: "destructive",
                  });
                }
              )}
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

      <Dialog open={pinDialogOpen} onOpenChange={setPinDialogOpen}>
        <DialogContent data-testid="dialog-pin">
          <DialogHeader>
            <DialogTitle>{editingPin ? "Edit Pin" : "Add Pin"}</DialogTitle>
            <DialogDescription>
              {editingPin ? "Update" : "Place a new"} map pin
            </DialogDescription>
          </DialogHeader>
          <Form {...pinForm}>
            <form
              onSubmit={pinForm.handleSubmit((data) => {
                if (editingPin) {
                  updatePinMutation.mutate({ id: editingPin.id, data });
                } else {
                  createPinMutation.mutate(data);
                }
              })}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={pinForm.control}
                  name="x"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>X Position (%)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} onChange={e => field.onChange(parseFloat(e.target.value))} data-testid="input-pin-x" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={pinForm.control}
                  name="y"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Y Position (%)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} onChange={e => field.onChange(parseFloat(e.target.value))} data-testid="input-pin-y" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={pinForm.control}
                name="label"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Label</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Pin label" data-testid="input-pin-label" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={pinForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea {...field} value={field.value || ""} rows={2} data-testid="input-pin-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setPinDialogOpen(false)} data-testid="button-cancel-pin">
                  Cancel
                </Button>
                <Button type="submit" disabled={createPinMutation.isPending || updatePinMutation.isPending} data-testid="button-save-pin">
                  {editingPin ? "Update" : "Create"}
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
              {editingLocation ? "Update" : "Create a new"} location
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
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g., City, Forest, Mountain" data-testid="input-location-type" />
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
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="Location description" rows={3} data-testid="input-location-description" />
                    </FormControl>
                    <FormMessage />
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
