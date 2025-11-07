import { useState, useCallback, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Scroll, Settings, History, Book, Images, Upload, SortAsc, SortDesc, Search, Trash2, Eye, Calendar, HardDrive, User, LogOut, Map as MapIcon, X } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { ObjectUploader } from "@/components/ObjectUploader";
import { LoginForm } from "@/components/LoginForm";
import { apiRequest, queryClient, getQueryFn } from "@/lib/queryClient";
import type { User as UserType } from "@shared/schema";

interface UploadedImage {
  id: string;
  name: string;
  url: string;
  size: number;
  contentType: string;
  uploadedAt: string;
  aclPolicy?: {
    owner: string;
    visibility: "public" | "private";
  };
}

interface ImageListResponse {
  images: UploadedImage[];
  pagination: {
    limit: number;
    offset: number;
    total: number;
  };
}

export default function AdminImageManager() {
  const [location] = useLocation();
  const [sortBy, setSortBy] = useState<'name' | 'date' | 'size'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedImages, setSelectedImages] = useState<Set<string>>(new Set());
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [imageToDelete, setImageToDelete] = useState<{ id: string; name: string } | null>(null);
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

  const isAuthenticated = !!userQuery.data;

  // Handle successful authentication
  const handleAuthSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['/api/user'] });
    queryClient.invalidateQueries({ queryKey: ['/api/images'] });
  };

  // Logout mutation
  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('POST', '/api/logout');
    },
    onSuccess: () => {
      // Clear all queries to reset authentication state
      queryClient.clear();
      toast({
        title: "Logged out",
        description: "You have been successfully logged out",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Logout Error",
        description: error.message || "Failed to logout",
        variant: "destructive",
      });
    },
  });

  // Fetch images with current sorting (only if authenticated)
  const { data: imageData, isLoading: imagesLoading, error: imagesError, refetch } = useQuery<ImageListResponse>({
    queryKey: ['/api/images', { sortBy, sortOrder, limit: 100, offset: 0 }],
    queryFn: getQueryFn({ on401: 'throw' }),
    enabled: isAuthenticated, // Only run query if authenticated
    placeholderData: { images: [], pagination: { limit: 100, offset: 0, total: 0 } }, // Prevent undefined transitions
  });

  // Fetch current map image
  const { data: currentMapImage, isLoading: mapImageLoading } = useQuery<{ image_url: string; image_name: string } | null>({
    queryKey: ['/api/map-image'],
    queryFn: getQueryFn({ on401: 'returnNull' }),
    enabled: isAuthenticated,
  });

  // Store objectIds for upload completion - using Map to track file to objectId mapping
  const uploadObjectIds = useRef<Map<string, string>>(new Map());

  // Upload parameters function - memoized to prevent Uppy recreation
  const getUploadParameters = useCallback(async (file: any) => {
    try {
      const response = await apiRequest("POST", "/api/objects/upload", {
        filename: file.name,
        contentType: file.type
      });
      
      // Parse the JSON from the Response object
      const responseData = await response.json();
      
      if (!responseData.uploadURL || !responseData.objectId) {
        throw new Error('Server did not return upload URL and objectId');
      }
      
      // Store the objectId for this file to use in upload completion
      uploadObjectIds.current.set(file.id, responseData.objectId);
      
      const uploadParams = {
        method: "PUT" as const,
        url: responseData.uploadURL,
        headers: {
          'Content-Type': file.type,
        },
      };
      return uploadParams;
    } catch (error) {
      // Let ObjectUploader handle the error toast to avoid duplicates
      throw error;
    }
  }, [toast]);

  // Handle image upload completion - memoized to prevent Uppy recreation
  const handleImageUpload = useCallback(async (result: any) => {
    
    if (result.successful && result.successful.length > 0) {
      // Set ACL policies for all successfully uploaded objects
      try {
        for (const file of result.successful) {
          // Get object ID from our stored mapping
          const objectId = uploadObjectIds.current.get(file.id);
          
          if (objectId) {
            await apiRequest('POST', `/api/objects/${objectId}/set-acl`);
            // Clean up the mapping after successful ACL setting
            uploadObjectIds.current.delete(file.id);
          } else {
            console.error('No objectId found for file:', file.name);
          }
        }
        
        toast({
          title: "Success",
          description: `${result.successful.length} image(s) uploaded successfully`,
        });
        
        // Invalidate and refresh the image list
        queryClient.invalidateQueries({ queryKey: ['/api/images'] });
        await refetch();
      } catch (aclError) {
        console.error('Error setting ACL policies:', aclError);
        toast({
          title: "Upload Complete",
          description: "Images uploaded but may not display properly. Please refresh the page.",
          variant: "destructive",
        });
      }
    } else if (result.failed && result.failed.length > 0) {
      toast({
        title: "Upload Failed",
        description: "One or more files failed to upload",
        variant: "destructive",
      });
    }
  }, [toast, queryClient, refetch]);

  // Delete image mutation
  const deleteImageMutation = useMutation({
    mutationFn: async (imageId: string) => {
      const url = `/api/images/${encodeURIComponent(imageId)}`;
      const response = await apiRequest('DELETE', url);
      return { imageId, response };
    },
    onMutate: (imageId: string) => {
      // Add to deleting set when mutation starts
      setDeletingIds(prev => new Set(Array.from(prev).concat(imageId)));
    },
    onSuccess: (data) => {
      const { imageId } = data;
      
      toast({
        title: "Success",
        description: "Image deleted successfully",
      });
      
      // Remove deleted image from selection using functional setState
      setSelectedImages(prev => {
        const newSelection = new Set(prev);
        newSelection.delete(imageId);
        return newSelection;
      });
      
      // Close dialog if this is the image being deleted
      if (imageToDelete?.id === imageId) {
        setDeleteDialogOpen(false);
        setImageToDelete(null);
      }
      
      // Refresh the image list
      queryClient.invalidateQueries({ queryKey: ['/api/images'] });
    },
    onError: async (error: any, imageId) => {
      console.error('Error deleting image:', error);
      
      let errorMessage = "Failed to delete image";
      
      try {
        // Handle Response objects from fetch failures
        if (error instanceof Response) {
          const errorData = await error.json();
          
          if (error.status === 403) {
            errorMessage = "You don't have permission to delete this image";
          } else if (error.status === 404) {
            errorMessage = "Image not found";
          } else if (error.status === 409) {
            errorMessage = errorData.referencingEvent 
              ? `Cannot delete image - it's being used by event: ${errorData.referencingEvent.title}`
              : "Cannot delete image - it's currently being used by an event";
          } else if (errorData.error) {
            errorMessage = errorData.error;
          }
        } else if (error.message) {
          errorMessage = error.message;
        }
      } catch (parseError) {
        // Use default message if JSON parsing fails
        console.error('Failed to parse error response:', parseError);
      }
      
      // Close dialog if this is the image being deleted
      if (imageToDelete?.id === imageId) {
        setDeleteDialogOpen(false);
        setImageToDelete(null);
      }
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    },
    onSettled: (data, error, imageId) => {
      // Remove from deleting set when mutation completes (success or error)
      setDeletingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(imageId);
        return newSet;
      });
    },
  });

  // Handle delete image - open confirmation dialog
  const handleDeleteImage = useCallback(async (imageId: string, imageName: string, event: React.MouseEvent) => {
    event.stopPropagation(); // Prevent image selection when clicking delete
    
    // Prevent double-clicks and concurrent deletions for the same image
    if (deletingIds.has(imageId)) {
      return;
    }
    
    // Open confirmation dialog
    setImageToDelete({ id: imageId, name: imageName });
    setDeleteDialogOpen(true);
  }, [deletingIds]);

  // Handle confirmed deletion
  const handleConfirmDelete = useCallback(() => {
    if (imageToDelete) {
      deleteImageMutation.mutate(imageToDelete.id);
      // Keep dialog open to show loading state - will close on success/error
    }
  }, [imageToDelete, deleteImageMutation]);

  // Set map image mutation
  const setMapImageMutation = useMutation({
    mutationFn: async ({ image_id, image_url, image_name }: { image_id: string; image_url: string; image_name: string }) => {
      return await apiRequest('POST', '/api/map-image', { image_id, image_url, image_name });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Map image set successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/map-image'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to set map image",
        variant: "destructive",
      });
    },
  });

  // Clear map image mutation
  const clearMapImageMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('DELETE', '/api/map-image');
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Map image cleared successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/map-image'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to clear map image",
        variant: "destructive",
      });
    },
  });

  // Normalize images data for safe access
  const images = imageData?.images ?? [];
  
  // Filter images based on search term with safe property access
  const filteredImages = images.filter((image: UploadedImage) =>
    (image?.name ?? '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (image?.contentType ?? '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Format file size
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Handle image selection
  const toggleImageSelection = (imageId: string) => {
    const newSelection = new Set(selectedImages);
    if (newSelection.has(imageId)) {
      newSelection.delete(imageId);
    } else {
      newSelection.add(imageId);
    }
    setSelectedImages(newSelection);
  };

  // Select all images
  const selectAllImages = () => {
    if (selectedImages.size === filteredImages.length) {
      setSelectedImages(new Set());
    } else {
      setSelectedImages(new Set(filteredImages.map((img: UploadedImage) => img.id)));
    }
  };

  // Show loading state while checking authentication
  if (userQuery.isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Show login form if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="text-center mb-6">
            <Images className="mx-auto h-12 w-12 text-primary mb-4" />
            <h1 className="text-2xl font-bold">Image Manager</h1>
            <p className="text-muted-foreground">Please log in to manage images</p>
          </div>
          <LoginForm onSuccess={handleAuthSuccess} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation Header */}
      <header className="bg-card border-b border-border px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Scroll className="text-primary text-2xl" />
              <h1 className="text-xl font-bold">Lore Engine</h1>
            </div>
            <div className="hidden md:flex items-center space-x-6">
              <Link href="/admin">
                <Button 
                  variant={location === "/admin" ? "default" : "ghost"}
                  className="flex items-center"
                  data-testid="button-admin-dashboard"
                >
                  <Settings className="mr-2 h-4 w-4" />
                  Admin Dashboard
                </Button>
              </Link>
              <Link href="/admin/images">
                <Button 
                  variant={location === "/admin/images" ? "default" : "ghost"}
                  className="flex items-center"
                  data-testid="button-image-manager"
                >
                  <Images className="mr-2 h-4 w-4" />
                  Image Manager
                </Button>
              </Link>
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
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <span className="text-sm text-muted-foreground">Thornveil Chronicles</span>
            <div className="w-2 h-2 bg-accent rounded-full animate-pulse"></div>
            
            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="flex items-center space-x-2"
                  data-testid="button-user-menu"
                >
                  <User className="h-4 w-4" />
                  <span className="hidden sm:inline text-sm">
                    {userQuery.data?.username || 'User'}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem disabled className="font-medium">
                  <User className="mr-2 h-4 w-4" />
                  {userQuery.data?.username || 'User'}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={() => logoutMutation.mutate()}
                  disabled={logoutMutation.isPending}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  data-testid="button-logout"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  {logoutMutation.isPending ? 'Logging out...' : 'Logout'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6">
        {/* Header Section */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold mb-2 flex items-center">
                  <Images className="mr-2 h-6 w-6" />
                  Image Manager
                </h2>
                <p className="text-muted-foreground">Upload and manage images for your fantasy world events</p>
              </div>
              <ObjectUploader
                maxNumberOfFiles={10}
                maxFileSize={10485760} // 10MB
                onGetUploadParameters={getUploadParameters}
                onComplete={handleImageUpload}
                buttonClassName="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                <Upload className="mr-2 h-4 w-4" />
                Upload Images
              </ObjectUploader>
            </div>
            
            {/* Summary Stats */}
            {images.length > 0 && (
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <div className="flex items-center">
                  <Images className="mr-1 h-4 w-4" />
                  {images.length} images total
                </div>
                <div className="flex items-center">
                  <HardDrive className="mr-1 h-4 w-4" />
                  {formatFileSize(images.reduce((sum: number, img: UploadedImage) => sum + (img?.size ?? 0), 0))} total size
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Controls */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
              <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search images..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 w-64"
                    data-testid="input-search-images"
                  />
                </div>

                {/* Sort controls */}
                <div className="flex gap-2">
                  <Select value={sortBy} onValueChange={(value) => setSortBy(value as 'name' | 'date' | 'size')}>
                    <SelectTrigger className="w-32" data-testid="select-sort-by">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="date">Date</SelectItem>
                      <SelectItem value="name">Name</SelectItem>
                      <SelectItem value="size">Size</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                    data-testid="button-sort-order"
                  >
                    {sortOrder === 'asc' ? <SortAsc className="h-4 w-4" /> : <SortDesc className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              {/* Selection controls */}
              {filteredImages.length > 0 && (
                <div className="flex gap-2 items-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={selectAllImages}
                    data-testid="button-select-all"
                  >
                    {selectedImages.size === filteredImages.length ? 'Deselect All' : 'Select All'}
                  </Button>
                  {selectedImages.size > 0 && (
                    <Badge variant="secondary" data-testid="text-selected-count">
                      {selectedImages.size} selected
                    </Badge>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Map Image Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <MapIcon className="mr-2 h-5 w-5" />
              Map Image
            </CardTitle>
          </CardHeader>
          <CardContent>
            {mapImageLoading ? (
              <div className="flex items-center justify-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                <span className="ml-2 text-sm text-muted-foreground">Loading map image...</span>
              </div>
            ) : currentMapImage ? (
              <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
                <div className="flex items-center space-x-4">
                  <div className="w-20 h-20 border rounded-md overflow-hidden bg-background">
                    <img
                      src={currentMapImage.image_url}
                      alt={currentMapImage.image_name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <p className="font-medium">{currentMapImage.image_name}</p>
                    <p className="text-sm text-muted-foreground">Currently set as map</p>
                  </div>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => clearMapImageMutation.mutate()}
                  disabled={clearMapImageMutation.isPending}
                  data-testid="button-clear-map"
                >
                  <X className="mr-2 h-4 w-4" />
                  {clearMapImageMutation.isPending ? 'Clearing...' : 'Clear Map'}
                </Button>
              </div>
            ) : (
              <div className="text-center py-4">
                <MapIcon className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
                <p className="text-muted-foreground mb-4">No map image set</p>
                <p className="text-sm text-muted-foreground">
                  Select an image below and click "Set as Map" to use it as the world map
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Image Grid */}
        <Card>
          <CardHeader>
            <CardTitle>Images ({filteredImages.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {imagesLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <span className="ml-2">Loading images...</span>
              </div>
            ) : imagesError ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Failed to load images</p>
                <Button onClick={() => refetch()} className="mt-2" variant="outline">
                  Try Again
                </Button>
              </div>
            ) : filteredImages.length === 0 ? (
              <div className="text-center py-8">
                <Images className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  {images.length === 0 ? 'No images uploaded yet' : 'No images match your search'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredImages.map((image: UploadedImage) => (
                  <div
                    key={image.id}
                    className={`relative group border rounded-lg overflow-hidden cursor-pointer transition-all ${
                      selectedImages.has(image.id) 
                        ? 'ring-2 ring-primary shadow-lg' 
                        : 'hover:shadow-md'
                    }`}
                    onClick={() => toggleImageSelection(image.id)}
                    data-testid={`image-card-${image.id}`}
                  >
                    {/* Image */}
                    <div className="aspect-square bg-muted">
                      <img
                        src={image.url}
                        alt={image.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        data-testid={`image-preview-${image.id}`}
                      />
                    </div>
                    
                    {/* Selection indicator */}
                    {selectedImages.has(image.id) && (
                      <div className="absolute top-2 right-2 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                        <div className="w-2 h-2 bg-primary-foreground rounded-full"></div>
                      </div>
                    )}
                    
                    {/* Info overlay */}
                    <div className="absolute inset-x-0 bottom-0 bg-black/75 text-white p-2 text-xs">
                      <p className="font-medium truncate" title={image.name}>{image.name}</p>
                      <div className="flex justify-between mt-1 text-xs opacity-75">
                        <span>{formatFileSize(image.size)}</span>
                        <span>{formatDate(image.uploadedAt)}</span>
                      </div>
                      <div className="flex justify-between mt-1">
                        <Badge 
                          variant={image.aclPolicy?.visibility === 'public' ? 'default' : 'secondary'} 
                          className="text-xs"
                        >
                          {image.aclPolicy?.visibility || 'public'}
                        </Badge>
                      </div>
                    </div>
                    
                    {/* Hover controls */}
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <div className="flex gap-2">
                        <Button size="sm" variant="secondary" asChild>
                          <a href={image.url} target="_blank" rel="noopener noreferrer" data-testid={`button-view-${image.id}`}>
                            <Eye className="h-4 w-4" />
                          </a>
                        </Button>
                        <Button 
                          size="sm" 
                          variant="default"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMapImageMutation.mutate({
                              image_id: image.id,
                              image_url: image.url,
                              image_name: image.name,
                            });
                          }}
                          disabled={setMapImageMutation.isPending}
                          data-testid={`button-set-map-${image.id}`}
                          title="Set as map"
                          aria-label={`Set ${image.name} as map`}
                        >
                          <MapIcon className="h-4 w-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="destructive" 
                          onClick={(e) => handleDeleteImage(image.id, image.name, e)}
                          disabled={deletingIds.has(image.id)}
                          data-testid={`button-delete-${image.id}`}
                          title="Delete image"
                          aria-label={`Delete image ${image.name}`}
                        >
                          {deletingIds.has(image.id) ? (
                            <div className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog 
        open={deleteDialogOpen} 
        onOpenChange={(open) => {
          // Only allow closing if not currently deleting
          if (!open && imageToDelete && deletingIds.has(imageToDelete.id)) {
            return; // Prevent closing while deletion is in progress
          }
          setDeleteDialogOpen(open);
          if (!open) setImageToDelete(null);
        }}
      >
        <AlertDialogContent
          onEscapeKeyDown={(event) => {
            // Prevent ESC key from closing dialog during deletion
            if (imageToDelete && deletingIds.has(imageToDelete.id)) {
              event.preventDefault();
            }
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Image</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{imageToDelete?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel 
              disabled={!!(imageToDelete && deletingIds.has(imageToDelete.id))}
              data-testid="button-cancel-delete"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={imageToDelete ? deletingIds.has(imageToDelete.id) : false}
              data-testid="button-confirm-delete"
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {imageToDelete && deletingIds.has(imageToDelete.id) ? (
                <>
                  <div className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                  Deleting...
                </>
              ) : (
                'Delete'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}