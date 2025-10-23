import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { GameLocation, gameLocationSchema, GameLocationFormValues, LocationConnection, locationConnectionSchema, LocationConnectionFormValues } from "@shared/schema";
import { adminQueryKeys, invalidateAdminCaches } from "@/lib/admin-helpers";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { CampaignPicker } from "@/components/admin/CampaignPicker";
import { LocationPicker } from "@/components/admin/LocationPicker";
import { InteractiveMap } from "@/components/InteractiveMap";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Edit, Trash2, Link as LinkIcon } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";

export function AdminLocations() {
  const [selectedCampaign, setSelectedCampaign] = useState<number | undefined>();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<GameLocation | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<number | null>(null);
  const [isConnectionModalOpen, setIsConnectionModalOpen] = useState(false);
  const { toast } = useToast();

  const { data: locations, isLoading } = useQuery<GameLocation[]>({
    queryKey: adminQueryKeys.locations(selectedCampaign),
    queryFn: async () => {
      const url = selectedCampaign 
        ? `/api/ai-rpg/locations?campaignId=${selectedCampaign}` 
        : '/api/ai-rpg/locations';
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch locations');
      return res.json();
    },
  });

  const { data: locationDetails } = useQuery<GameLocation & { connections: any[], encounters: any[] }>({
    queryKey: adminQueryKeys.location(selectedLocation!),
    enabled: !!selectedLocation,
  });

  const form = useForm<GameLocationFormValues>({
    resolver: zodResolver(gameLocationSchema),
    defaultValues: {
      name: "",
      description: "",
      type: "town",
      campaignId: selectedCampaign,
      hasShop: false,
      hasInn: false,
      mapX: undefined,
      mapY: undefined,
    },
  });

  const handleMapClick = (x: number, y: number) => {
    form.setValue('mapX', x);
    form.setValue('mapY', y);
  };

  const connectionForm = useForm<LocationConnectionFormValues>({
    resolver: zodResolver(locationConnectionSchema),
    defaultValues: {
      fromLocationId: selectedLocation!,
      toLocationId: 0,
      travelTime: 1,
      requiredLevel: 1,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: GameLocationFormValues) => {
      return apiRequest("POST", "/api/ai-rpg/locations", data);
    },
    onSuccess: async () => {
      await invalidateAdminCaches(queryClient, ['locations']);
      toast({ title: "Success", description: "Location created successfully" });
      setIsFormOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: GameLocationFormValues) => {
      return apiRequest("PUT", `/api/ai-rpg/locations/${editingLocation!.id}`, data);
    },
    onSuccess: async () => {
      await invalidateAdminCaches(queryClient, ['locations']);
      toast({ title: "Success", description: "Location updated successfully" });
      setIsFormOpen(false);
      setEditingLocation(null);
      form.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/ai-rpg/locations/${id}`);
    },
    onSuccess: async () => {
      await invalidateAdminCaches(queryClient, ['locations']);
      toast({ title: "Success", description: "Location deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const addConnectionMutation = useMutation({
    mutationFn: async (data: LocationConnectionFormValues) => {
      return apiRequest("POST", `/api/ai-rpg/locations/${data.fromLocationId}/connections`, data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.location(selectedLocation!) });
      toast({ title: "Success", description: "Connection added successfully" });
      setIsConnectionModalOpen(false);
      connectionForm.reset();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const onSubmit = (data: GameLocationFormValues) => {
    if (editingLocation) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (location: GameLocation) => {
    setEditingLocation(location);
    form.reset({
      ...location,
      type: location.type as "town" | "dungeon" | "wilderness" | "camp",
      thumbnail: location.thumbnail ?? undefined,
      campaignId: location.campaignId ?? undefined,
      hasShop: location.hasShop ?? false,
      hasInn: location.hasInn ?? false,
      mapX: location.mapX ?? undefined,
      mapY: location.mapY ?? undefined,
    });
    setIsFormOpen(true);
  };

  const handleCreate = () => {
    setEditingLocation(null);
    form.reset({
      name: "",
      description: "",
      type: "town",
      campaignId: selectedCampaign,
      hasShop: false,
      hasInn: false,
    });
    setIsFormOpen(true);
  };

  const handleAddConnection = () => {
    if (!selectedLocation) return;
    connectionForm.reset({
      fromLocationId: selectedLocation,
      toLocationId: 0,
      travelTime: 1,
      requiredLevel: 1,
    });
    setIsConnectionModalOpen(true);
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-medieval text-primary">Locations</h1>
          <p className="text-muted-foreground">Manage game locations and travel connections</p>
        </div>
        <Button onClick={handleCreate} data-testid="button-create-location">
          <Plus className="h-4 w-4 mr-2" />
          Create Location
        </Button>
      </div>

      <div className="mb-4">
        <CampaignPicker
          value={selectedCampaign}
          onValueChange={setSelectedCampaign}
          placeholder="Filter by campaign (optional)"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          {isLoading ? (
            <>
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-32 w-full" />
            </>
          ) : (
            locations?.map((location) => (
              <Card 
                key={location.id} 
                className={selectedLocation === location.id ? "border-primary" : ""}
                onClick={() => setSelectedLocation(location.id)}
              >
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle>{location.name}</CardTitle>
                      <CardDescription className="capitalize">{location.type}</CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(location);
                        }}
                        data-testid={`button-edit-location-${location.id}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteMutation.mutate(location.id);
                        }}
                        data-testid={`button-delete-location-${location.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{location.description}</p>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <div>
          {selectedLocation && locationDetails && (
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Connections</CardTitle>
                  <Button onClick={handleAddConnection} size="sm" data-testid="button-add-connection">
                    <LinkIcon className="h-4 w-4 mr-2" />
                    Add Connection
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {locationDetails.connections?.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No connections yet</p>
                ) : (
                  locationDetails.connections?.map((conn) => (
                    <div key={conn.id} className="flex justify-between items-center p-2 border rounded">
                      <div>
                        <p className="font-medium">{conn.toLocationName}</p>
                        <p className="text-xs text-muted-foreground">
                          Travel time: {conn.travelTime} | Level: {conn.requiredLevel}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingLocation ? "Edit Location" : "Create Location"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-location-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-location-type">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="town">Town</SelectItem>
                        <SelectItem value="dungeon">Dungeon</SelectItem>
                        <SelectItem value="wilderness">Wilderness</SelectItem>
                        <SelectItem value="camp">Camp</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={4} data-testid="input-location-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="campaignId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Campaign (Optional)</FormLabel>
                    <FormControl>
                      <CampaignPicker
                        value={field.value}
                        onValueChange={field.onChange}
                        placeholder="Select campaign"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-4">
                <FormField
                  control={form.control}
                  name="hasShop"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="checkbox-has-shop"
                        />
                      </FormControl>
                      <FormLabel className="!mt-0">Has Shop</FormLabel>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="hasInn"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="checkbox-has-inn"
                        />
                      </FormControl>
                      <FormLabel className="!mt-0">Has Inn</FormLabel>
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-2">
                <FormLabel>Map Position (Optional)</FormLabel>
                <div className="h-[400px] border rounded-lg overflow-hidden">
                  <InteractiveMap
                    mode="edit"
                    onMapClick={handleMapClick}
                    locations={form.watch('mapX') !== undefined && form.watch('mapY') !== undefined ? [{
                      id: editingLocation?.id || 0,
                      name: form.watch('name') || 'New Location',
                      mapX: form.watch('mapX'),
                      mapY: form.watch('mapY')
                    }] : []}
                    centerOn={
                      form.watch('mapX') !== undefined && form.watch('mapY') !== undefined
                        ? { x: form.watch('mapX')!, y: form.watch('mapY')! }
                        : null
                    }
                  />
                </div>
                {form.watch('mapX') !== undefined && form.watch('mapY') !== undefined && (
                  <p className="text-sm text-muted-foreground">
                    Position: X={form.watch('mapX')}, Y={form.watch('mapY')}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save-location"
                >
                  {editingLocation ? "Update" : "Create"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isConnectionModalOpen} onOpenChange={setIsConnectionModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Connection</DialogTitle>
          </DialogHeader>
          <Form {...connectionForm}>
            <form onSubmit={connectionForm.handleSubmit((data) => addConnectionMutation.mutate(data))} className="space-y-4">
              <FormField
                control={connectionForm.control}
                name="toLocationId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>To Location</FormLabel>
                    <FormControl>
                      <LocationPicker
                        value={field.value}
                        onValueChange={field.onChange}
                        campaignId={selectedCampaign}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={connectionForm.control}
                name="travelTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Travel Time</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={e => field.onChange(parseInt(e.target.value))}
                        data-testid="input-travel-time"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={connectionForm.control}
                name="requiredLevel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Required Level</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={e => field.onChange(parseInt(e.target.value))}
                        data-testid="input-required-level"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsConnectionModalOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={addConnectionMutation.isPending}
                  data-testid="button-save-connection"
                >
                  Add Connection
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
