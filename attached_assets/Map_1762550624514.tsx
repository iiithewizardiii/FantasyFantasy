import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Settings, Images, History, Book, Map as MapIcon, Grid, MapPin, MapPinned, Pencil, Trash2 } from "lucide-react";
import { Scroll } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient, getQueryFn } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ImagePicker } from "@/components/ImagePicker";
import type { User as UserType, MapPin as MapPinType, Location } from "@shared/schema";

export default function Map() {
  const [location] = useLocation();
  const [gridVisible, setGridVisible] = useState(false);
  const [pinPlacementMode, setPinPlacementMode] = useState(false);
  const [locationPlacementMode, setLocationPlacementMode] = useState(false);
  const [moveLocationMode, setMoveLocationMode] = useState(false);
  const [movePinMode, setMovePinMode] = useState(false);
  const [draggingLocation, setDraggingLocation] = useState<Location | null>(null);
  const [draggingPin, setDraggingPin] = useState<MapPinType | null>(null);
  const [dragOffset, setDragOffset] = useState<{x: number, y: number} | null>(null);
  const [locationsVisible, setLocationsVisible] = useState(true);
  const [hoveredPin, setHoveredPin] = useState<number | null>(null);
  const [hoveredLocation, setHoveredLocation] = useState<number | null>(null);
  const [locationDialogOpen, setLocationDialogOpen] = useState(false);
  const [pendingLocationCoords, setPendingLocationCoords] = useState<{x: number, y: number} | null>(null);
  const [locationName, setLocationName] = useState("");
  const [locationDescription, setLocationDescription] = useState("");
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [editLocationName, setEditLocationName] = useState("");
  const [editLocationDescription, setEditLocationDescription] = useState("");
  const [editLocationX, setEditLocationX] = useState("");
  const [editLocationY, setEditLocationY] = useState("");
  const [pinName, setPinName] = useState("");
  const [pinDescription, setPinDescription] = useState("");
  const [pinImageUrl, setPinImageUrl] = useState<string | null>(null);
  const [pinDialogOpen, setPinDialogOpen] = useState(false);
  const [pendingPinCoords, setPendingPinCoords] = useState<{x: number, y: number} | null>(null);
  const [locationImageUrl, setLocationImageUrl] = useState<string | null>(null);
  const [editLocationImageUrl, setEditLocationImageUrl] = useState<string | null>(null);
  const [editingPin, setEditingPin] = useState<MapPinType | null>(null);
  const [editPinName, setEditPinName] = useState("");
  const [editPinDescription, setEditPinDescription] = useState("");
  const [editPinImageUrl, setEditPinImageUrl] = useState<string | null>(null);
  const [clickedPin, setClickedPin] = useState<MapPinType | null>(null);
  const [clickedLocation, setClickedLocation] = useState<Location | null>(null);
  const [showPinActions, setShowPinActions] = useState(false);
  const [showLocationActions, setShowLocationActions] = useState(false);
  const [showPinDetails, setShowPinDetails] = useState(false);
  const [showLocationDetails, setShowLocationDetails] = useState(false);
  const mapImageRef = useRef<HTMLImageElement>(null);
  const { toast } = useToast();

  // Check authentication status
  const userQuery = useQuery<UserType | null>({
    queryKey: ['/api/user'],
    queryFn: getQueryFn({ on401: 'returnNull' }),
    retry: false,
    staleTime: 0, // Always fresh
    refetchOnMount: 'always', // Force refetch on mount
    refetchOnWindowFocus: false,
  });

  const isAdmin = userQuery.data?.is_admin || false;

  // Fetch the current map image
  const { data: mapImageData, isLoading } = useQuery<{ image_url: string; image_name: string } | null>({
    queryKey: ['/api/map-image'],
  });

  // Fetch map pins
  const { data: pins = [] } = useQuery<MapPinType[]>({
    queryKey: ['/api/map-pins'],
  });

  // Fetch locations
  const { data: locations = [] } = useQuery<Location[]>({
    queryKey: ['/api/locations'],
  });

  const mapImage = mapImageData?.image_url;

  // Create pin mutation
  const createPinMutation = useMutation({
    mutationFn: async ({ name, description, x, y, image_url }: { name: string; description?: string; x: number; y: number; image_url?: string | null }) => {
      const body: any = { name, x, y };
      if (description) body.description = description;
      if (image_url) body.image_url = image_url;
      const response = await apiRequest('POST', '/api/map-pins', body);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/map-pins'] });
      toast({
        title: "Pin Added",
        description: "Map pin has been placed successfully",
      });
      setPinDialogOpen(false);
      setPinPlacementMode(false);
      setPendingPinCoords(null);
      setPinName("");
      setPinDescription("");
      setPinImageUrl(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add pin",
        variant: "destructive",
      });
    },
  });

  // Update pin mutation
  const updatePinMutation = useMutation({
    mutationFn: async ({ id, name, description, x, y, image_url }: { id: number; name: string; description?: string; x?: number; y?: number; image_url?: string | null }) => {
      const body: any = { name };
      if (description !== undefined) body.description = description;
      if (x !== undefined) body.x = x;
      if (y !== undefined) body.y = y;
      if (image_url !== undefined) body.image_url = image_url;
      const response = await apiRequest('PATCH', `/api/map-pins/${id}`, body);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/map-pins'] });
      toast({
        title: "Pin Updated",
        description: "Map pin has been updated successfully",
      });
      setEditingPin(null);
      setEditPinName("");
      setEditPinDescription("");
      setEditPinImageUrl(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update pin",
        variant: "destructive",
      });
    },
  });

  // Move pin mutation (update coordinates)
  const movePinMutation = useMutation({
    mutationFn: async ({ id, x, y }: { id: number; x: number; y: number }) => {
      const response = await apiRequest('PATCH', `/api/map-pins/${id}`, { x, y });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/map-pins'] });
      toast({
        title: "Pin Moved",
        description: "Pin position has been updated successfully",
      });
      setDraggingPin(null);
      setDragOffset(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to move pin",
        variant: "destructive",
      });
      setDraggingPin(null);
      setDragOffset(null);
    },
  });

  // Delete pin mutation
  const deletePinMutation = useMutation({
    mutationFn: async (pinId: number) => {
      await apiRequest('DELETE', `/api/map-pins/${pinId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/map-pins'] });
      toast({
        title: "Pin Deleted",
        description: "Map pin has been removed successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete pin",
        variant: "destructive",
      });
    },
  });

  // Create location mutation
  const createLocationMutation = useMutation({
    mutationFn: async ({ name, description, x, y, image_url }: { name: string; description?: string; x: number; y: number; image_url?: string | null }) => {
      const body: any = { name, x, y };
      if (description) body.description = description;
      if (image_url) body.image_url = image_url;
      const response = await apiRequest('POST', '/api/locations', body);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/locations'] });
      toast({
        title: "Location Added",
        description: "Location has been created successfully",
      });
      setLocationDialogOpen(false);
      setLocationPlacementMode(false);
      setPendingLocationCoords(null);
      setLocationName("");
      setLocationDescription("");
      setLocationImageUrl(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create location",
        variant: "destructive",
      });
    },
  });

  // Update location mutation
  const updateLocationMutation = useMutation({
    mutationFn: async ({ id, name, description, x, y, image_url }: { id: number; name: string; description?: string; x?: number; y?: number; image_url?: string | null }) => {
      const body: any = { name };
      if (description !== undefined) body.description = description;
      if (x !== undefined) body.x = x;
      if (y !== undefined) body.y = y;
      if (image_url !== undefined) body.image_url = image_url;
      const response = await apiRequest('PATCH', `/api/locations/${id}`, body);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/locations'] });
      toast({
        title: "Location Updated",
        description: "Location has been updated successfully",
      });
      setEditingLocation(null);
      setEditLocationName("");
      setEditLocationDescription("");
      setEditLocationX("");
      setEditLocationY("");
      setEditLocationImageUrl(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update location",
        variant: "destructive",
      });
    },
  });

  // Move location mutation (update coordinates)
  const moveLocationMutation = useMutation({
    mutationFn: async ({ id, x, y }: { id: number; x: number; y: number }) => {
      const response = await apiRequest('PATCH', `/api/locations/${id}`, { x, y });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/locations'] });
      toast({
        title: "Location Moved",
        description: "Location position has been updated successfully",
      });
      setDraggingLocation(null);
      setDragOffset(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to move location",
        variant: "destructive",
      });
      setDraggingLocation(null);
      setDragOffset(null);
    },
  });

  // Delete location mutation
  const deleteLocationMutation = useMutation({
    mutationFn: async (locationId: number) => {
      await apiRequest('DELETE', `/api/locations/${locationId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/locations'] });
      toast({
        title: "Location Deleted",
        description: "Location has been removed successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete location",
        variant: "destructive",
      });
    },
  });

  // Handle Add Pin button click
  const handleAddPinClick = () => {
    if (!gridVisible) {
      setGridVisible(true);
    }
    setPinPlacementMode(true);
    setLocationPlacementMode(false);
  };

  // Handle Add Location button click
  const handleAddLocationClick = () => {
    if (!gridVisible) {
      setGridVisible(true);
    }
    setLocationPlacementMode(true);
    setPinPlacementMode(false);
    setMoveLocationMode(false);
  };

  // Handle Move Location button click
  const handleMoveLocationClick = () => {
    if (!gridVisible) {
      setGridVisible(true);
    }
    // Clear drag state when toggling off move mode
    if (moveLocationMode) {
      setDraggingLocation(null);
      setDragOffset(null);
    }
    setMoveLocationMode(!moveLocationMode);
    setPinPlacementMode(false);
    setLocationPlacementMode(false);
    setMovePinMode(false);
  };

  // Handle Move Pin button click
  const handleMovePinClick = () => {
    if (!gridVisible) {
      setGridVisible(true);
    }
    // Clear drag state when toggling off move mode
    if (movePinMode) {
      setDraggingPin(null);
      setDragOffset(null);
    }
    setMovePinMode(!movePinMode);
    setPinPlacementMode(false);
    setLocationPlacementMode(false);
    setMoveLocationMode(false);
  };

  // Handle location mouse down for dragging
  const handleLocationMouseDown = (e: React.MouseEvent, loc: Location) => {
    if (!moveLocationMode || !isAdmin) return;
    e.stopPropagation();
    
    // Use the SVG element to get coordinates, not the image
    const mapElement = document.getElementById('map-svg');
    if (!mapElement) return;

    const rect = mapElement.getBoundingClientRect();

    // Calculate offset from click position to location center
    const clickX = Math.round(((e.clientX - rect.left) / rect.width) * 2560);
    const clickY = Math.round(((e.clientY - rect.top) / rect.height) * 2560);
    
    setDraggingLocation(loc);
    setDragOffset({
      x: clickX - loc.x,
      y: clickY - loc.y
    });
  };

  // Handle pin mouse down for dragging
  const handlePinMouseDown = (e: React.MouseEvent, pin: MapPinType) => {
    if (!movePinMode || !isAdmin) return;
    e.stopPropagation();
    
    // Use the SVG element to get coordinates
    const mapElement = document.getElementById('map-svg');
    if (!mapElement) return;

    const rect = mapElement.getBoundingClientRect();

    // Calculate offset from click position to pin center
    const clickX = Math.round(((e.clientX - rect.left) / rect.width) * 2560);
    const clickY = Math.round(((e.clientY - rect.top) / rect.height) * 2560);
    
    setDraggingPin(pin);
    setDragOffset({
      x: clickX - pin.x,
      y: clickY - pin.y
    });
  };

  // Handle map mouse move for dragging
  const handleMapMouseMove = (e: React.MouseEvent) => {
    if ((!draggingLocation && !draggingPin) || !dragOffset) return;

    // Use the same SVG element for consistent coordinates
    const mapElement = document.getElementById('map-svg');
    if (!mapElement) return;

    const rect = mapElement.getBoundingClientRect();

    // Calculate new coordinates
    const mouseX = Math.round(((e.clientX - rect.left) / rect.width) * 2560);
    const mouseY = Math.round(((e.clientY - rect.top) / rect.height) * 2560);
    
    const newX = Math.max(0, Math.min(2560, mouseX - dragOffset.x));
    const newY = Math.max(0, Math.min(2560, mouseY - dragOffset.y));
    
    // Update the dragging location or pin position temporarily
    if (draggingLocation) {
      setDraggingLocation({
        ...draggingLocation,
        x: newX,
        y: newY
      });
    } else if (draggingPin) {
      setDraggingPin({
        ...draggingPin,
        x: newX,
        y: newY
      });
    }
  };

  // Handle map click for pin/location placement
  const handleMapClick = (e: React.MouseEvent<HTMLImageElement>) => {
    if (!pinPlacementMode && !locationPlacementMode) return;

    const rect = mapImageRef.current?.getBoundingClientRect();
    if (!rect) return;

    // Calculate coordinates relative to the map (0-2560 range)
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 2560);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 2560);

    if (pinPlacementMode) {
      console.log('Pin placement clicked at:', { x, y, clientX: e.clientX, clientY: e.clientY, rect });
      setPendingPinCoords({ x, y });
      setPinDialogOpen(true);
    } else if (locationPlacementMode) {
      console.log('Location placement clicked at:', { x, y });
      setPendingLocationCoords({ x, y });
      setLocationDialogOpen(true);
    }
  };

  // Handle pin click
  const handlePinClick = (e: React.MouseEvent, pin: MapPinType) => {
    e.stopPropagation();
    // Don't handle clicks during placement/move modes
    if (pinPlacementMode || locationPlacementMode || moveLocationMode || movePinMode) return;
    
    setClickedPin(pin);
    if (isAdmin) {
      setShowPinActions(true);
    } else {
      setShowPinDetails(true);
    }
  };

  // Handle location click
  const handleLocationClick = (e: React.MouseEvent, loc: Location) => {
    e.stopPropagation();
    // Don't handle clicks during placement/move modes
    if (pinPlacementMode || locationPlacementMode || moveLocationMode) return;
    
    setClickedLocation(loc);
    if (isAdmin) {
      setShowLocationActions(true);
    } else {
      setShowLocationDetails(true);
    }
  };

  // Handle edit pin
  const handleEditPin = () => {
    if (!clickedPin) return;
    setEditingPin(clickedPin);
    setEditPinName(clickedPin.name);
    setEditPinDescription(clickedPin.description || "");
    setEditPinImageUrl(clickedPin.image_url || null);
    setShowPinActions(false);
  };

  // Handle save pin edit
  const handleSavePinEdit = () => {
    if (!editingPin) return;

    if (!editPinName.trim()) {
      toast({
        title: "Validation Error",
        description: "Pin name is required",
        variant: "destructive",
      });
      return;
    }

    updatePinMutation.mutate({
      id: editingPin.id,
      name: editPinName.trim(),
      description: editPinDescription.trim() || undefined,
      image_url: editPinImageUrl,
    });
  };

  // Handle delete pin from actions
  const handleDeletePin = () => {
    if (!clickedPin) return;
    deletePinMutation.mutate(clickedPin.id);
    setShowPinActions(false);
  };

  // Handle delete location from actions
  const handleDeleteLocationFromActions = () => {
    if (!clickedLocation) return;
    deleteLocationMutation.mutate(clickedLocation.id);
    setShowLocationActions(false);
  };

  // Handle edit location
  const handleEditLocationFromActions = () => {
    if (!clickedLocation) return;
    setEditingLocation(clickedLocation);
    setEditLocationName(clickedLocation.name);
    setEditLocationDescription(clickedLocation.description || "");
    setEditLocationX(clickedLocation.x.toString());
    setEditLocationY(clickedLocation.y.toString());
    setEditLocationImageUrl(clickedLocation.image_url || null);
    setShowLocationActions(false);
  };

  // Handle location creation
  const handleCreateLocation = () => {
    if (!locationName.trim()) {
      toast({
        title: "Validation Error",
        description: "Location name is required",
        variant: "destructive",
      });
      return;
    }

    if (!pendingLocationCoords) {
      toast({
        title: "Error",
        description: "Location coordinates not set",
        variant: "destructive",
      });
      return;
    }

    createLocationMutation.mutate({
      name: locationName.trim(),
      description: locationDescription.trim() || undefined,
      x: pendingLocationCoords.x,
      y: pendingLocationCoords.y,
      image_url: locationImageUrl,
    });
  };

  // Handle location dialog cancel
  const handleLocationDialogCancel = () => {
    setLocationDialogOpen(false);
    setLocationPlacementMode(false);
    setPendingLocationCoords(null);
    setLocationName("");
    setLocationImageUrl(null);
  };

  // Handle edit location
  const handleEditLocation = (location: Location) => {
    setEditingLocation(location);
    setEditLocationName(location.name);
    setEditLocationDescription(location.description || "");
    setEditLocationX(location.x.toString());
    setEditLocationY(location.y.toString());
    setEditLocationImageUrl(location.image_url || null);
  };

  // Handle save location edit
  const handleSaveLocationEdit = () => {
    if (!editingLocation) return;

    if (!editLocationName.trim()) {
      toast({
        title: "Validation Error",
        description: "Location name is required",
        variant: "destructive",
      });
      return;
    }

    // Validate X coordinate - must be a valid integer string
    const xTrimmed = editLocationX.trim();
    if (!/^\d+$/.test(xTrimmed)) {
      toast({
        title: "Validation Error",
        description: "X coordinate must be a whole number between 0 and 2560",
        variant: "destructive",
      });
      return;
    }
    const x = parseInt(xTrimmed, 10);
    if (x < 0 || x > 2560) {
      toast({
        title: "Validation Error",
        description: "X coordinate must be between 0 and 2560",
        variant: "destructive",
      });
      return;
    }

    // Validate Y coordinate - must be a valid integer string
    const yTrimmed = editLocationY.trim();
    if (!/^\d+$/.test(yTrimmed)) {
      toast({
        title: "Validation Error",
        description: "Y coordinate must be a whole number between 0 and 2560",
        variant: "destructive",
      });
      return;
    }
    const y = parseInt(yTrimmed, 10);
    if (y < 0 || y > 2560) {
      toast({
        title: "Validation Error",
        description: "Y coordinate must be between 0 and 2560",
        variant: "destructive",
      });
      return;
    }

    updateLocationMutation.mutate({
      id: editingLocation.id,
      name: editLocationName.trim(),
      description: editLocationDescription.trim() || undefined,
      x,
      y,
      image_url: editLocationImageUrl,
    });
  };

  // Handle delete location from table
  const handleDeleteLocation = (locationId: number) => {
    if (confirm("Delete this location?")) {
      deleteLocationMutation.mutate(locationId);
    }
  };

  // Handle pin creation
  const handleCreatePin = () => {
    if (!pinName.trim()) {
      toast({
        title: "Validation Error",
        description: "Pin name is required",
        variant: "destructive",
      });
      return;
    }

    if (!pendingPinCoords) {
      toast({
        title: "Error",
        description: "Pin coordinates not set",
        variant: "destructive",
      });
      return;
    }

    createPinMutation.mutate({
      name: pinName.trim(),
      description: pinDescription.trim() || undefined,
      x: pendingPinCoords.x,
      y: pendingPinCoords.y,
      image_url: pinImageUrl,
    });
  };

  // Handle pin dialog cancel
  const handlePinDialogCancel = () => {
    setPinDialogOpen(false);
    setPinPlacementMode(false);
    setPendingPinCoords(null);
    setPinName("");
    setPinImageUrl(null);
  };

  // Exit placement modes on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pinPlacementMode) {
          setPinPlacementMode(false);
          setPinDialogOpen(false);
          setPendingPinCoords(null);
          setPinName("");
        }
        if (locationPlacementMode) {
          setLocationPlacementMode(false);
          setLocationDialogOpen(false);
          setPendingLocationCoords(null);
          setLocationName("");
        }
        if (moveLocationMode) {
          setMoveLocationMode(false);
          setDraggingLocation(null);
          setDragOffset(null);
        }
        if (movePinMode) {
          setMovePinMode(false);
          setDraggingPin(null);
          setDragOffset(null);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pinPlacementMode, locationPlacementMode, moveLocationMode, movePinMode]);

  // Handle global mouseup for dragging locations (fixes release outside map surface)
  useEffect(() => {
    if (!moveLocationMode) return;

    const handleGlobalMouseUp = () => {
      setDraggingLocation((currentDragging) => {
        if (!currentDragging) {
          return currentDragging; // No change if not dragging
        }

        // The draggingLocation state already contains normalized 0-2560 coordinates
        // (updated by handleMapMouseMove), so we use them directly without re-normalizing
        const finalX = Math.max(0, Math.min(2560, currentDragging.x));
        const finalY = Math.max(0, Math.min(2560, currentDragging.y));

        // Save the new position
        moveLocationMutation.mutate({
          id: currentDragging.id,
          x: finalX,
          y: finalY,
        });

        return null; // Clear dragging state after mutation
      });
      setDragOffset(null);
    };

    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, [moveLocationMode, moveLocationMutation]);

  // Handle global mouseup for dragging pins (fixes release outside map surface)
  useEffect(() => {
    if (!movePinMode) return;

    const handleGlobalMouseUp = () => {
      setDraggingPin((currentDragging) => {
        if (!currentDragging) {
          return currentDragging; // No change if not dragging
        }

        // The draggingPin state already contains normalized 0-2560 coordinates
        // (updated by handleMapMouseMove), so we use them directly without re-normalizing
        const finalX = Math.max(0, Math.min(2560, currentDragging.x));
        const finalY = Math.max(0, Math.min(2560, currentDragging.y));

        // Save the new position
        movePinMutation.mutate({
          id: currentDragging.id,
          x: finalX,
          y: finalY,
        });

        return null; // Clear dragging state after mutation
      });
      setDragOffset(null);
    };

    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, [movePinMode, movePinMutation]);

  const mapCursor = pinPlacementMode 
    ? 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'%23ef4444\'%3E%3Cpath d=\'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z\'/%3E%3C/svg%3E") 12 24, pointer'
    : locationPlacementMode
    ? 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'%2322c55e\'%3E%3Cpath d=\'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z\'/%3E%3C/svg%3E") 12 24, pointer'
    : moveLocationMode || movePinMode
    ? 'move'
    : 'default';

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Scroll className="text-primary text-2xl" />
              <h1 className="text-xl font-bold">Lore Engine</h1>
            </div>
            <div className="hidden md:flex items-center space-x-6">
              <Link href="/timeline">
                <Button 
                  variant={location === "/timeline" ? "default" : "ghost"}
                  className="flex items-center"
                  data-testid="button-player-timeline"
                >
                  <History className="mr-2 h-4 w-4" />
                  Player Timeline
                </Button>
              </Link>
              <Link href="/map">
                <Button 
                  variant={location === "/map" ? "default" : "ghost"}
                  className="flex items-center"
                  data-testid="button-map"
                >
                  <MapIcon className="mr-2 h-4 w-4" />
                  Map
                </Button>
              </Link>
              <Link href="/guide">
                <Button 
                  variant={location === "/guide" ? "default" : "ghost"}
                  className="flex items-center"
                  data-testid="button-user-guide"
                >
                  <Book className="mr-2 h-4 w-4" />
                  User Guide
                </Button>
              </Link>
              <Link href="/admin">
                <Button 
                  variant={location === "/admin" || location === "/" ? "default" : "ghost"}
                  className="flex items-center"
                  data-testid="button-admin-dashboard"
                >
                  <Settings className="mr-2 h-4 w-4" />
                  Admin Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <Tabs defaultValue="map" className="w-full">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="text-3xl font-bold text-primary" data-testid="text-page-title">
              Map of Thornveil
            </h1>
            <TabsList data-testid="tabs-map-locations">
              <TabsTrigger value="map" data-testid="tab-map-view">Map View</TabsTrigger>
              <TabsTrigger value="locations" data-testid="tab-locations">Locations</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="map" className="space-y-4">
            <div className="flex items-center gap-2">
              <Button
                onClick={() => setGridVisible(!gridVisible)}
                variant={gridVisible ? "default" : "outline"}
                className="flex items-center"
                data-testid="button-toggle-grid"
              >
                <Grid className="mr-2 h-4 w-4" />
                {gridVisible ? "Hide Grid" : "Show Grid"}
              </Button>
              <Button
                onClick={() => setLocationsVisible(!locationsVisible)}
                variant={locationsVisible ? "default" : "outline"}
                className="flex items-center"
                data-testid="button-toggle-locations"
              >
                <MapPinned className="mr-2 h-4 w-4" />
                {locationsVisible ? "Hide Locations" : "Show Locations"}
              </Button>
              {isAdmin && (
                <>
                  <Button
                    onClick={handleAddPinClick}
                    variant={pinPlacementMode ? "default" : "outline"}
                    className="flex items-center"
                    data-testid="button-add-pin"
                    disabled={pins.length >= 50}
                  >
                    <MapPin className="mr-2 h-4 w-4" />
                    {pinPlacementMode ? "Placing Pin..." : "Add Pin"}
                  </Button>
                  <Button
                    onClick={handleAddLocationClick}
                    variant={locationPlacementMode ? "default" : "outline"}
                    className="flex items-center"
                    data-testid="button-add-location"
                  >
                    <MapPinned className="mr-2 h-4 w-4" />
                    {locationPlacementMode ? "Placing Location..." : "Add Location"}
                  </Button>
                  <Button
                    onClick={handleMoveLocationClick}
                    variant={moveLocationMode ? "default" : "outline"}
                    className="flex items-center"
                    data-testid="button-move-location"
                  >
                    <Pencil className="mr-2 h-4 w-4" />
                    {moveLocationMode ? "Moving..." : "Move Location"}
                  </Button>
                </>
              )}
            </div>

            {(pinPlacementMode || locationPlacementMode || moveLocationMode) && (
              <div className="p-3 bg-primary/10 border border-primary rounded-lg text-sm" data-testid="text-placement-hint">
                {moveLocationMode 
                  ? 'Click and drag a location to move it. Press ESC to cancel.'
                  : `Click on the map to place a ${pinPlacementMode ? 'pin' : 'location'}. Press ESC to cancel.`
                }
              </div>
            )}

            {/* Map Display */}
            <div 
              className="relative w-full max-w-full overflow-auto bg-muted/20 rounded-lg border border-border" 
              data-testid="container-map"
            >
              {isLoading ? (
                <div className="flex items-center justify-center w-full h-96">
                  <p className="text-muted-foreground">Loading map...</p>
                </div>
              ) : (
                <div className="relative inline-block min-w-full">
                  {/* Map Image */}
                  <img
                    ref={mapImageRef}
                    src={mapImage || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='2560' height='2560'%3E%3Crect width='2560' height='2560' fill='%23808080'/%3E%3C/svg%3E"}
                    alt="Map of Thornveil"
                    className="w-full h-auto max-w-none"
                    style={{
                      maxWidth: '2560px',
                      aspectRatio: '1/1',
                      cursor: mapCursor
                    }}
                    onClick={handleMapClick}
                    onMouseMove={handleMapMouseMove}
                    data-testid="img-map"
                  />

                  {/* Grid Overlay */}
                  {gridVisible && (
                    <svg
                      className="absolute top-0 left-0 w-full h-full pointer-events-none"
                      viewBox="0 0 2560 2560"
                      preserveAspectRatio="none"
                      data-testid="svg-grid-overlay"
                    >
                      <defs>
                        <pattern
                          id="grid"
                          width="25.6"
                          height="25.6"
                          patternUnits="userSpaceOnUse"
                        >
                          <path
                            d="M 25.6 0 L 0 0 0 25.6"
                            fill="none"
                            stroke="black"
                            strokeWidth="0.5"
                            opacity="1"
                          />
                        </pattern>
                      </defs>
                      <rect width="2560" height="2560" fill="url(#grid)" />
                    </svg>
                  )}

                  {/* Map Pins Overlay */}
                  <svg
                    id="map-svg"
                    className="absolute top-0 left-0 w-full h-full"
                    viewBox="0 0 2560 2560"
                    preserveAspectRatio="none"
                    style={{ pointerEvents: (pinPlacementMode || locationPlacementMode || moveLocationMode || movePinMode) ? 'none' : 'auto' }}
                  >
                    {pins.map((pin) => {
                      // Use dragging position if this pin is being dragged
                      const displayPin = (draggingPin && draggingPin.id === pin.id) ? draggingPin : pin;
                      return (
                      <g key={pin.id}>
                        {/* Pin */}
                        <path
                          d={`M ${displayPin.x} ${displayPin.y - 30} C ${displayPin.x - 10} ${displayPin.y - 30} ${displayPin.x - 15} ${displayPin.y - 20} ${displayPin.x - 15} ${displayPin.y - 10} C ${displayPin.x - 15} ${displayPin.y} ${displayPin.x} ${displayPin.y + 10} ${displayPin.x} ${displayPin.y + 10} C ${displayPin.x} ${displayPin.y + 10} ${displayPin.x + 15} ${displayPin.y} ${displayPin.x + 15} ${displayPin.y - 10} C ${displayPin.x + 15} ${displayPin.y - 20} ${displayPin.x + 10} ${displayPin.y - 30} ${displayPin.x} ${displayPin.y - 30} Z`}
                          fill="#ef4444"
                          stroke="#991b1b"
                          strokeWidth="2"
                          style={{ 
                            pointerEvents: 'auto',
                            cursor: (pinPlacementMode || locationPlacementMode || moveLocationMode) ? 'inherit' : movePinMode ? 'move' : 'pointer'
                          }}
                          onClick={(e) => handlePinClick(e as any, pin)}
                          onMouseDown={(e) => handlePinMouseDown(e as any, pin)}
                          onMouseEnter={() => !pinPlacementMode && !locationPlacementMode && !moveLocationMode && !movePinMode && setHoveredPin(pin.id)}
                          onMouseLeave={() => setHoveredPin(null)}
                          data-testid={`pin-${pin.id}`}
                        />
                        
                        {/* Pin Name Label */}
                        <text
                          x={displayPin.x + 15}
                          y={displayPin.y - 15}
                          fill="#dc2626"
                          stroke="#000000"
                          strokeWidth="0.5"
                          fontSize="24"
                          fontWeight="600"
                          textAnchor="start"
                          style={{ pointerEvents: 'none' }}
                          data-testid={`pin-label-${pin.id}`}
                        >
                          {displayPin.name}
                        </text>
                        
                        {/* Tooltip on hover */}
                        {hoveredPin === pin.id && (
                          <>
                            <rect
                              x={displayPin.x + 20}
                              y={displayPin.y - (displayPin.image_url ? 470 : 70)}
                              width={displayPin.image_url ? 620 : 250}
                              height={displayPin.image_url ? 450 : 50}
                              fill="black"
                              opacity="0.9"
                              rx="4"
                              style={{ pointerEvents: 'none' }}
                            />
                            {displayPin.image_url && (
                              <>
                                {/* 16:9 Image centered - 50% larger */}
                                <image
                                  href={displayPin.image_url}
                                  x={displayPin.x + 30}
                                  y={displayPin.y - 457.5}
                                  width="600"
                                  height="337.5"
                                  style={{ pointerEvents: 'none' }}
                                  preserveAspectRatio="xMidYMid meet"
                                />
                                {/* Title below image, left-aligned to image edge */}
                                <text
                                  x={displayPin.x + 30}
                                  y={displayPin.y - 95}
                                  fill="white"
                                  fontSize="28"
                                  fontWeight="600"
                                  textAnchor="start"
                                  style={{ pointerEvents: 'none' }}
                                >
                                  {displayPin.name}
                                </text>
                                {/* Description below title (if exists) */}
                                {displayPin.description && (
                                  <text
                                    x={displayPin.x + 30}
                                    y={displayPin.y - 65}
                                    fill="white"
                                    fontSize="26"
                                    textAnchor="start"
                                    style={{ pointerEvents: 'none' }}
                                  >
                                    {displayPin.description}
                                  </text>
                                )}
                                {/* Coordinates below description/title */}
                                <text
                                  x={displayPin.x + 30}
                                  y={displayPin.y - (displayPin.description ? 38 : 65)}
                                  fill="white"
                                  fontSize="20"
                                  textAnchor="start"
                                  style={{ pointerEvents: 'none' }}
                                >
                                  X: {displayPin.x}, Y: {displayPin.y}
                                </text>
                              </>
                            )}
                            {!displayPin.image_url && (
                              <>
                                <text
                                  x={displayPin.x + 145}
                                  y={displayPin.y - 50}
                                  fill="white"
                                  fontSize="20"
                                  fontWeight="600"
                                  textAnchor="middle"
                                  style={{ pointerEvents: 'none' }}
                                >
                                  {displayPin.name}
                                </text>
                                {displayPin.description && (
                                  <text
                                    x={displayPin.x + 145}
                                    y={displayPin.y - 28}
                                    fill="white"
                                    fontSize="21"
                                    textAnchor="middle"
                                    style={{ pointerEvents: 'none' }}
                                  >
                                    {displayPin.description}
                                  </text>
                                )}
                                <text
                                  x={displayPin.x + 145}
                                  y={displayPin.y - (displayPin.description ? 8 : 32)}
                                  fill="white"
                                  fontSize="14"
                                  textAnchor="middle"
                                  style={{ pointerEvents: 'none' }}
                                >
                                  X: {displayPin.x}, Y: {displayPin.y}
                                </text>
                              </>
                            )}
                          </>
                        )}
                      </g>
                      );
                    })}

                    {/* Locations Overlay */}
                    {locationsVisible && locations.map((loc) => {
                      // Use dragging location's coordinates if currently being dragged
                      const displayLoc = draggingLocation?.id === loc.id ? draggingLocation : loc;
                      return (
                      <g key={loc.id}>
                        {/* Location Dot */}
                        <circle
                          cx={displayLoc.x}
                          cy={displayLoc.y}
                          r="8"
                          fill="#16a34a"
                          stroke="#166534"
                          strokeWidth="2"
                          style={{ 
                            pointerEvents: 'auto',
                            cursor: moveLocationMode ? 'move' : 'pointer'
                          }}
                          onClick={(e) => !moveLocationMode && handleLocationClick(e as any, loc)}
                          onMouseDown={(e) => moveLocationMode && handleLocationMouseDown(e as any, loc)}
                          onMouseEnter={() => !pinPlacementMode && !locationPlacementMode && !moveLocationMode && setHoveredLocation(loc.id)}
                          onMouseLeave={() => setHoveredLocation(null)}
                          data-testid={`location-${loc.id}`}
                        />
                        
                        {/* Location Name Label */}
                        <text
                          x={displayLoc.x + 15}
                          y={displayLoc.y + 5}
                          fill="#16a34a"
                          stroke="#000000"
                          strokeWidth="0.5"
                          fontSize="24"
                          fontWeight="600"
                          textAnchor="start"
                          style={{ pointerEvents: 'none' }}
                          data-testid={`location-label-${loc.id}`}
                        >
                          {loc.name}
                        </text>
                        
                        {/* Tooltip on hover */}
                        {hoveredLocation === loc.id && (
                          <>
                            <rect
                              x={displayLoc.x + 15}
                              y={displayLoc.y - (loc.image_url ? 450 : 50)}
                              width={loc.image_url ? 620 : 250}
                              height={loc.image_url ? 450 : 50}
                              fill="black"
                              opacity="0.9"
                              rx="4"
                              style={{ pointerEvents: 'none' }}
                            />
                            {loc.image_url && (
                              <>
                                {/* 16:9 Image centered - 50% larger */}
                                <image
                                  href={loc.image_url}
                                  x={displayLoc.x + 25}
                                  y={displayLoc.y - 437.5}
                                  width="600"
                                  height="337.5"
                                  style={{ pointerEvents: 'none' }}
                                  preserveAspectRatio="xMidYMid meet"
                                />
                                {/* Title below image, left-aligned to image edge */}
                                <text
                                  x={displayLoc.x + 25}
                                  y={displayLoc.y - 75}
                                  fill="white"
                                  fontSize="28"
                                  fontWeight="600"
                                  textAnchor="start"
                                  style={{ pointerEvents: 'none' }}
                                  data-testid={`location-tooltip-${loc.id}`}
                                >
                                  {loc.name}
                                </text>
                                {/* Description below title (if exists) */}
                                {loc.description && (
                                  <text
                                    x={displayLoc.x + 25}
                                    y={displayLoc.y - 45}
                                    fill="white"
                                    fontSize="26"
                                    textAnchor="start"
                                    style={{ pointerEvents: 'none' }}
                                  >
                                    {loc.description}
                                  </text>
                                )}
                                {/* Coordinates below description/title */}
                                <text
                                  x={displayLoc.x + 25}
                                  y={displayLoc.y - (loc.description ? 18 : 45)}
                                  fill="white"
                                  fontSize="20"
                                  textAnchor="start"
                                  style={{ pointerEvents: 'none' }}
                                >
                                  X: {displayLoc.x}, Y: {displayLoc.y}
                                </text>
                              </>
                            )}
                            {!loc.image_url && (
                              <>
                                <text
                                  x={displayLoc.x + 140}
                                  y={displayLoc.y - 30}
                                  fill="white"
                                  fontSize="20"
                                  fontWeight="600"
                                  textAnchor="middle"
                                  style={{ pointerEvents: 'none' }}
                                  data-testid={`location-tooltip-${loc.id}`}
                                >
                                  {loc.name}
                                </text>
                                {loc.description && (
                                  <text
                                    x={displayLoc.x + 140}
                                    y={displayLoc.y - 8}
                                    fill="white"
                                    fontSize="21"
                                    textAnchor="middle"
                                    style={{ pointerEvents: 'none' }}
                                  >
                                    {loc.description}
                                  </text>
                                )}
                                <text
                                  x={displayLoc.x + 140}
                                  y={displayLoc.y - (loc.description ? -12 : 12)}
                                  fill="white"
                                  fontSize="14"
                                  textAnchor="middle"
                                  style={{ pointerEvents: 'none' }}
                                >
                                  X: {displayLoc.x}, Y: {displayLoc.y}
                                </text>
                              </>
                            )}
                          </>
                        )}
                      </g>
                    )})}
                  </svg>
                </div>
              )}
            </div>

            <div className="mt-4 text-sm text-muted-foreground text-center" data-testid="text-map-info">
              {mapImage ? (
                <p>
                  Current map image loaded from Image Manager
                  {pins.length > 0 && ` • ${pins.length}/50 pins placed`}
                  {locations.length > 0 && ` • ${locations.length} locations`}
                </p>
              ) : (
                <p>No map image set. Use the Image Manager to set a map image.</p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="locations" className="space-y-4">
            <div className="rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead data-testid="table-header-name">Name</TableHead>
                    <TableHead data-testid="table-header-x">X</TableHead>
                    <TableHead data-testid="table-header-y">Y</TableHead>
                    {isAdmin && <TableHead data-testid="table-header-actions">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {locations.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={isAdmin ? 4 : 3} className="text-center text-muted-foreground" data-testid="text-no-locations">
                        No locations added yet. {isAdmin && "Click 'Add Location' in the Map View to add one."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    locations.map((loc) => (
                      <TableRow key={loc.id} data-testid={`location-row-${loc.id}`}>
                        <TableCell data-testid={`location-name-${loc.id}`}>
                          {loc.name}
                        </TableCell>
                        <TableCell data-testid={`location-x-${loc.id}`}>
                          {loc.x}
                        </TableCell>
                        <TableCell data-testid={`location-y-${loc.id}`}>
                          {loc.y}
                        </TableCell>
                        {isAdmin && (
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                onClick={() => handleEditLocation(loc)}
                                size="sm"
                                variant="outline"
                                data-testid={`button-edit-location-${loc.id}`}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                onClick={() => handleDeleteLocation(loc.id)}
                                size="sm"
                                variant="destructive"
                                data-testid={`button-delete-location-${loc.id}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Location Name Dialog */}
      <Dialog open={locationDialogOpen} onOpenChange={setLocationDialogOpen}>
        <DialogContent data-testid="dialog-location-name" className="max-w-md">
          <DialogHeader>
            <DialogTitle data-testid="dialog-title">Create Location</DialogTitle>
            <DialogDescription>
              Enter a name and optionally select an image for this location at X: {pendingLocationCoords?.x}, Y: {pendingLocationCoords?.y}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Location Name</label>
              <Input
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="Enter location name..."
                data-testid="input-location-name"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleCreateLocation();
                  }
                }}
                autoFocus
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Description (Optional)</label>
              <Input
                value={locationDescription}
                onChange={(e) => setLocationDescription(e.target.value)}
                placeholder="Enter description..."
                data-testid="input-location-description"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Location Image (Optional)</label>
              <ImagePicker
                onImageSelect={(image) => setLocationImageUrl(image.url)}
                selectedImageId={locationImageUrl || undefined}
                triggerClassName="w-full"
              />
              {locationImageUrl && (
                <div className="mt-2 flex items-center justify-between p-2 border rounded">
                  <span className="text-sm text-muted-foreground">Image selected</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setLocationImageUrl(null)}
                    data-testid="button-clear-location-image"
                  >
                    Clear
                  </Button>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={handleLocationDialogCancel}
              variant="outline"
              data-testid="button-cancel-location"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateLocation}
              data-testid="button-create-location"
              disabled={createLocationMutation.isPending}
            >
              {createLocationMutation.isPending ? "Creating..." : "Create Location"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Pin Create Dialog */}
      <Dialog open={pinDialogOpen} onOpenChange={setPinDialogOpen}>
        <DialogContent data-testid="dialog-pin-name" className="max-w-md">
          <DialogHeader>
            <DialogTitle data-testid="dialog-title-pin">Create Pin</DialogTitle>
            <DialogDescription>
              Enter a name and optionally select an image for this pin at X: {pendingPinCoords?.x}, Y: {pendingPinCoords?.y}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Pin Name</label>
              <Input
                value={pinName}
                onChange={(e) => setPinName(e.target.value)}
                placeholder="Enter pin name..."
                data-testid="input-pin-name"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleCreatePin();
                  }
                }}
                autoFocus
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Description (Optional)</label>
              <Input
                value={pinDescription}
                onChange={(e) => setPinDescription(e.target.value)}
                placeholder="Enter description..."
                data-testid="input-pin-description"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Pin Image (Optional)</label>
              <ImagePicker
                onImageSelect={(image) => setPinImageUrl(image.url)}
                selectedImageId={pinImageUrl || undefined}
                triggerClassName="w-full"
              />
              {pinImageUrl && (
                <div className="mt-2 flex items-center justify-between p-2 border rounded">
                  <span className="text-sm text-muted-foreground">Image selected</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setPinImageUrl(null)}
                    data-testid="button-clear-pin-image"
                  >
                    Clear
                  </Button>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={handlePinDialogCancel}
              variant="outline"
              data-testid="button-cancel-pin"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreatePin}
              data-testid="button-create-pin"
              disabled={createPinMutation.isPending}
            >
              {createPinMutation.isPending ? "Creating..." : "Create Pin"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Pin Edit Dialog */}
      <Dialog open={editingPin !== null} onOpenChange={(open) => !open && setEditingPin(null)}>
        <DialogContent data-testid="dialog-edit-pin" className="max-w-md">
          <DialogHeader>
            <DialogTitle data-testid="dialog-title-edit-pin">Edit Pin</DialogTitle>
            <DialogDescription>
              Update the pin name and image
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Pin Name</label>
              <Input
                value={editPinName}
                onChange={(e) => setEditPinName(e.target.value)}
                placeholder="Enter pin name..."
                data-testid="input-edit-pin-name"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSavePinEdit();
                  }
                }}
                autoFocus
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Description (Optional)</label>
              <Input
                value={editPinDescription}
                onChange={(e) => setEditPinDescription(e.target.value)}
                placeholder="Enter description..."
                data-testid="input-edit-pin-description"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Pin Image (Optional)</label>
              <ImagePicker
                onImageSelect={(image) => setEditPinImageUrl(image.url)}
                selectedImageId={editPinImageUrl || undefined}
                triggerClassName="w-full"
              />
              {editPinImageUrl && (
                <div className="mt-2 flex items-center justify-between p-2 border rounded">
                  <img src={editPinImageUrl} alt="Selected" className="h-16 w-16 object-cover rounded" />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditPinImageUrl(null)}
                    data-testid="button-clear-edit-pin-image"
                  >
                    Clear
                  </Button>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={() => {
                setEditingPin(null);
                setEditPinName("");
                setEditPinImageUrl(null);
              }}
              variant="outline"
              data-testid="button-cancel-edit-pin"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSavePinEdit}
              data-testid="button-save-pin"
              disabled={updatePinMutation.isPending}
            >
              {updatePinMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Location Edit Dialog */}
      <Dialog open={editingLocation !== null} onOpenChange={(open) => {
        if (!open) {
          setEditingLocation(null);
          setEditLocationName("");
          setEditLocationX("");
          setEditLocationY("");
          setEditLocationImageUrl(null);
        }
      }}>
        <DialogContent data-testid="dialog-edit-location" className="max-w-md">
          <DialogHeader>
            <DialogTitle data-testid="dialog-title-edit-location">Edit Location</DialogTitle>
            <DialogDescription>
              Update the location name, coordinates, and image
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Location Name</label>
              <Input
                value={editLocationName}
                onChange={(e) => setEditLocationName(e.target.value)}
                placeholder="Enter location name..."
                data-testid="input-edit-location-name"
                autoFocus
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Description (Optional)</label>
              <Input
                value={editLocationDescription}
                onChange={(e) => setEditLocationDescription(e.target.value)}
                placeholder="Enter description..."
                data-testid="input-edit-location-description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">X Coordinate</label>
                <Input
                  type="number"
                  value={editLocationX}
                  onChange={(e) => setEditLocationX(e.target.value)}
                  placeholder="X"
                  data-testid="input-edit-location-x"
                  min="0"
                  max="2560"
                  step="1"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Y Coordinate</label>
                <Input
                  type="number"
                  value={editLocationY}
                  onChange={(e) => setEditLocationY(e.target.value)}
                  placeholder="Y"
                  data-testid="input-edit-location-y"
                  min="0"
                  max="2560"
                  step="1"
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Location Image (Optional)</label>
              <ImagePicker
                onImageSelect={(image) => setEditLocationImageUrl(image.url)}
                selectedImageId={editLocationImageUrl || undefined}
                triggerClassName="w-full"
              />
              {editLocationImageUrl && (
                <div className="mt-2 flex items-center justify-between p-2 border rounded">
                  <img src={editLocationImageUrl} alt="Selected" className="h-16 w-16 object-cover rounded" />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditLocationImageUrl(null)}
                    data-testid="button-clear-edit-location-image"
                  >
                    Clear
                  </Button>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={() => {
                setEditingLocation(null);
                setEditLocationName("");
                setEditLocationX("");
                setEditLocationY("");
                setEditLocationImageUrl(null);
              }}
              variant="outline"
              data-testid="button-cancel-edit-location-dialog"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveLocationEdit}
              data-testid="button-save-location"
              disabled={updateLocationMutation.isPending}
            >
              {updateLocationMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Admin Pin Actions AlertDialog */}
      <AlertDialog open={showPinActions} onOpenChange={setShowPinActions}>
        <AlertDialogContent data-testid="alert-pin-actions">
          <AlertDialogHeader>
            <AlertDialogTitle>Pin: {clickedPin?.name}</AlertDialogTitle>
            <AlertDialogDescription>
              What would you like to do with this pin?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-pin-actions">Cancel</AlertDialogCancel>
            <Button
              onClick={handleEditPin}
              variant="outline"
              data-testid="button-action-edit-pin"
            >
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Button>
            <Button
              onClick={() => {
                setShowPinActions(false);
                handleMovePinClick();
              }}
              variant="outline"
              data-testid="button-action-move-pin"
            >
              <MapPin className="mr-2 h-4 w-4" />
              Move
            </Button>
            <AlertDialogAction
              onClick={handleDeletePin}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-action-delete-pin"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Admin Location Actions AlertDialog */}
      <AlertDialog open={showLocationActions} onOpenChange={setShowLocationActions}>
        <AlertDialogContent data-testid="alert-location-actions">
          <AlertDialogHeader>
            <AlertDialogTitle>Location: {clickedLocation?.name}</AlertDialogTitle>
            <AlertDialogDescription>
              What would you like to do with this location?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-location-actions">Cancel</AlertDialogCancel>
            <Button
              onClick={handleEditLocationFromActions}
              variant="outline"
              data-testid="button-action-edit-location"
            >
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </Button>
            <AlertDialogAction
              onClick={handleDeleteLocationFromActions}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-action-delete-location"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* User Pin Details Dialog */}
      <Dialog open={showPinDetails} onOpenChange={setShowPinDetails}>
        <DialogContent data-testid="dialog-pin-details" className="max-w-md">
          <DialogHeader>
            <DialogTitle data-testid="dialog-title-pin-details">{clickedPin?.name}</DialogTitle>
            <DialogDescription>Pin Details</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {clickedPin?.image_url && (
              <div className="flex justify-center">
                <img
                  src={clickedPin.image_url}
                  alt={clickedPin.name}
                  className="max-w-full h-48 object-contain rounded-lg border"
                  data-testid="img-pin-details"
                />
              </div>
            )}
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="font-medium">Name:</span>
                <span data-testid="text-pin-name">{clickedPin?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">X Coordinate:</span>
                <span data-testid="text-pin-x">{clickedPin?.x}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">Y Coordinate:</span>
                <span data-testid="text-pin-y">{clickedPin?.y}</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowPinDetails(false)} data-testid="button-close-pin-details">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* User Location Details Dialog */}
      <Dialog open={showLocationDetails} onOpenChange={setShowLocationDetails}>
        <DialogContent data-testid="dialog-location-details" className="max-w-md">
          <DialogHeader>
            <DialogTitle data-testid="dialog-title-location-details">{clickedLocation?.name}</DialogTitle>
            <DialogDescription>Location Details</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {clickedLocation?.image_url && (
              <div className="flex justify-center">
                <img
                  src={clickedLocation.image_url}
                  alt={clickedLocation.name}
                  className="max-w-full h-48 object-contain rounded-lg border"
                  data-testid="img-location-details"
                />
              </div>
            )}
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="font-medium">Name:</span>
                <span data-testid="text-location-name">{clickedLocation?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">X Coordinate:</span>
                <span data-testid="text-location-x">{clickedLocation?.x}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-medium">Y Coordinate:</span>
                <span data-testid="text-location-y">{clickedLocation?.y}</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowLocationDetails(false)} data-testid="button-close-location-details">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
