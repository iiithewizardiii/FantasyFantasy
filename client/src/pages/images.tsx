import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState, useRef, useEffect, useCallback } from "react";
import { PlusCircle, Search, Trash2, Upload, RefreshCw, Pencil, ImageIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Image } from "@shared/schema";

// Metadata-only type for fast list loading
type ImageMetadata = {
  id: number;
  name: string;
  description: string | null;
  category: string;
};

// Lazy loading image component with intersection observer
function LazyImage({ 
  imageId, 
  alt, 
  className,
  onClick,
  testId
}: { 
  imageId: number; 
  alt: string; 
  className?: string;
  onClick?: () => void;
  testId?: string;
}) {
  const [imageData, setImageData] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const imgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '100px' }
    );

    if (imgRef.current) {
      observer.observe(imgRef.current);
    }

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (isVisible && !imageData && !isLoading) {
      setIsLoading(true);
      fetch(`/api/images/${imageId}`)
        .then(res => res.json())
        .then(data => {
          setImageData(data.imageData);
          setIsLoading(false);
        })
        .catch(() => {
          setIsLoading(false);
        });
    }
  }, [isVisible, imageId, imageData, isLoading]);

  return (
    <div 
      ref={imgRef} 
      className={`${className} flex items-center justify-center bg-muted`}
      onClick={onClick}
    >
      {imageData ? (
        <img
          src={imageData}
          alt={alt}
          className="w-full h-full object-cover"
          data-testid={testId}
        />
      ) : (
        <div className="flex flex-col items-center justify-center text-muted-foreground">
          <ImageIcon className="h-8 w-8 mb-1" />
          {isLoading && <span className="text-xs">Loading...</span>}
        </div>
      )}
    </div>
  );
}
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const IMAGE_CATEGORIES = [
  "Background",
  "Character",
  "NPC",
  "Item",
  "Location",
  "Faction",
  "Header",
  "Scene",
  "Other"
];

const IMAGES_PER_PAGE = 24;

export default function ImagesPage() {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const { toast } = useToast();

  // New image dialog state
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newImageName, setNewImageName] = useState("");
  const [newImageDescription, setNewImageDescription] = useState("");
  const [newImageCategory, setNewImageCategory] = useState("");
  const [newImageData, setNewImageData] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Replace image dialog state
  const [isReplaceDialogOpen, setIsReplaceDialogOpen] = useState(false);
  const [imageToReplace, setImageToReplace] = useState<ImageMetadata | null>(null);
  const [replaceImageData, setReplaceImageData] = useState("");
  const replaceFileInputRef = useRef<HTMLInputElement>(null);

  // Full view dialog state
  const [isFullViewOpen, setIsFullViewOpen] = useState(false);
  const [imageToView, setImageToView] = useState<ImageMetadata | null>(null);

  // Edit image dialog state
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [imageToEdit, setImageToEdit] = useState<ImageMetadata | null>(null);
  const [editImageName, setEditImageName] = useState("");
  const [editImageCategory, setEditImageCategory] = useState("");
  const [editImageDescription, setEditImageDescription] = useState("");

  // Query image metadata only (fast - no image data)
  const {
    data: images = [],
    isLoading,
    isError,
    error,
  } = useQuery<ImageMetadata[]>({
    queryKey: ["/api/images/list"],
    staleTime: 1000 * 60, // 1 minute
  });

  // Get the current active image ID for dialog fetching
  const activeImageId = imageToView?.id || imageToReplace?.id || imageToEdit?.id;

  // Fetch full image data for dialogs
  const { data: fullImageData } = useQuery<Image>({
    queryKey: [`/api/images/${activeImageId}`],
    enabled: !!activeImageId,
  });

  // Create image mutation
  const createImageMutation = useMutation({
    mutationFn: async (imageData: {
      name: string;
      description: string;
      category: string;
      imageData: string;
    }) => {
      return await apiRequest("POST", "/api/images", imageData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/images/list"] });
      toast({
        title: "Image uploaded",
        description: "Image has been added successfully.",
      });
      // Reset form
      setNewImageName("");
      setNewImageDescription("");
      setNewImageCategory("");
      setNewImageData("");
      setIsDialogOpen(false);
    },
    onError: (error) => {
      console.error("Failed to upload image:", error);
      toast({
        title: "Error",
        description: "Failed to upload image. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Replace image mutation
  const replaceImageMutation = useMutation({
    mutationFn: async ({ id, imageData }: { id: number; imageData: string }) => {
      return await apiRequest("PATCH", `/api/images/${id}`, { imageData });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/images/list"] });
      toast({
        title: "Image replaced",
        description: "Image has been updated successfully. All references will show the new image.",
      });
      // Reset form
      setReplaceImageData("");
      setImageToReplace(null);
      setIsReplaceDialogOpen(false);
    },
    onError: (error) => {
      console.error("Failed to replace image:", error);
      toast({
        title: "Error",
        description: "Failed to replace image. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Edit image metadata mutation
  const editImageMutation = useMutation({
    mutationFn: async ({ id, name, category, description }: { 
      id: number; 
      name: string; 
      category: string; 
      description: string;
    }) => {
      return await apiRequest("PATCH", `/api/images/${id}`, { name, category, description });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/images/list"] });
      toast({
        title: "Image updated",
        description: "Image details have been updated successfully.",
      });
      // Reset form
      setEditImageName("");
      setEditImageCategory("");
      setEditImageDescription("");
      setImageToEdit(null);
      setIsEditDialogOpen(false);
    },
    onError: (error) => {
      console.error("Failed to update image:", error);
      toast({
        title: "Error",
        description: "Failed to update image. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle file selection
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type (images and videos)
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      toast({
        title: "Invalid file",
        description: "Please select an image or video file.",
        variant: "destructive",
      });
      return;
    }

    // Convert to base64
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      setNewImageData(base64);
      
      // Auto-fill name from filename if empty
      if (!newImageName && file.name) {
        const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
        setNewImageName(nameWithoutExt);
      }
    };
    reader.readAsDataURL(file);
  };

  // Handle create image
  const handleCreateImage = () => {
    if (!newImageName.trim()) {
      toast({
        title: "Name required",
        description: "Please enter a name for the image.",
        variant: "destructive",
      });
      return;
    }

    if (!newImageCategory) {
      toast({
        title: "Category required",
        description: "Please select a category for the image.",
        variant: "destructive",
      });
      return;
    }

    if (!newImageData) {
      toast({
        title: "Image required",
        description: "Please select an image file.",
        variant: "destructive",
      });
      return;
    }

    createImageMutation.mutate({
      name: newImageName,
      description: newImageDescription,
      category: newImageCategory,
      imageData: newImageData,
    });
  };

  // Handle replace image click
  const handleReplaceClick = (image: ImageMetadata) => {
    // Clear other dialog states to ensure correct image data is fetched
    setImageToView(null);
    setImageToEdit(null);
    setImageToReplace(image);
    setReplaceImageData("");
    setIsReplaceDialogOpen(true);
  };

  // Handle replace file selection
  const handleReplaceFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type (images and videos)
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      toast({
        title: "Invalid file",
        description: "Please select an image or video file.",
        variant: "destructive",
      });
      return;
    }

    // Convert to base64
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      setReplaceImageData(base64);
    };
    reader.readAsDataURL(file);
  };

  // Handle replace image submission
  const handleReplaceImage = () => {
    if (!imageToReplace) {
      toast({
        title: "Error",
        description: "No image selected to replace.",
        variant: "destructive",
      });
      return;
    }

    if (!replaceImageData) {
      toast({
        title: "Image required",
        description: "Please select a new image file.",
        variant: "destructive",
      });
      return;
    }

    replaceImageMutation.mutate({
      id: imageToReplace.id,
      imageData: replaceImageData,
    });
  };

  // Handle delete image
  const handleDeleteClick = async (image: ImageMetadata) => {
    if (!window.confirm(`Are you sure you want to delete ${image.name}?`)) {
      return;
    }

    try {
      await apiRequest("DELETE", `/api/images/${image.id}`);

      // Invalidate query cache to refresh the list
      queryClient.invalidateQueries({ queryKey: ["/api/images/list"] });

      toast({
        title: "Image deleted",
        description: `${image.name} has been removed.`,
      });
    } catch (error) {
      console.error("Failed to delete image:", error);
      toast({
        title: "Error",
        description: "Failed to delete image. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Handle full view click
  const handleFullViewClick = (image: ImageMetadata) => {
    // Clear other dialog states to ensure correct image data is fetched
    setImageToReplace(null);
    setImageToEdit(null);
    setImageToView(image);
    setIsFullViewOpen(true);
  };

  // Handle edit click
  const handleEditClick = (image: ImageMetadata) => {
    // Clear other dialog states to ensure correct image data is fetched
    setImageToView(null);
    setImageToReplace(null);
    setImageToEdit(image);
    setEditImageName(image.name);
    setEditImageCategory(image.category);
    setEditImageDescription(image.description || "");
    setIsEditDialogOpen(true);
  };

  // Handle edit image submission
  const handleEditImage = () => {
    if (!imageToEdit) {
      toast({
        title: "Error",
        description: "No image selected to edit.",
        variant: "destructive",
      });
      return;
    }

    if (!editImageName.trim()) {
      toast({
        title: "Name required",
        description: "Please enter a name for the image.",
        variant: "destructive",
      });
      return;
    }

    if (!editImageCategory) {
      toast({
        title: "Category required",
        description: "Please select a category for the image.",
        variant: "destructive",
      });
      return;
    }

    editImageMutation.mutate({
      id: imageToEdit.id,
      name: editImageName,
      category: editImageCategory,
      description: editImageDescription,
    });
  };

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, categoryFilter]);

  // Filter images based on search query and category
  const filteredImages = images.filter((image) => {
    // Category filter
    if (categoryFilter !== "all" && image.category !== categoryFilter) {
      return false;
    }

    // Search query filter
    if (!searchQuery) return true;

    const query = searchQuery.toLowerCase();
    return (
      image.name.toLowerCase().includes(query) ||
      (image.description && image.description.toLowerCase().includes(query)) ||
      image.category.toLowerCase().includes(query)
    );
  });

  // Pagination
  const totalPages = Math.ceil(filteredImages.length / IMAGES_PER_PAGE);
  const startIndex = (currentPage - 1) * IMAGES_PER_PAGE;
  const paginatedImages = filteredImages.slice(startIndex, startIndex + IMAGES_PER_PAGE);

  if (isError) {
    return (
      <div className="text-center py-10">
        <h2 className="text-xl text-destructive">Error loading images</h2>
        <p className="text-muted-foreground">{String(error)}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Images</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-upload-image">
              <Upload className="mr-2 h-4 w-4" />
              Upload Image
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Upload New Image</DialogTitle>
              <DialogDescription>
                Add a new image to your library for use across the application.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="image-file">Image File</Label>
                <div className="flex gap-2">
                  <Input
                    id="image-file"
                    type="file"
                    accept="image/*,video/*"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    data-testid="input-image-file"
                  />
                </div>
                {newImageData && (
                  /^data:video\//i.test(newImageData) ? (
                    <video
                      src={newImageData}
                      controls
                      autoPlay
                      muted
                      loop
                      className="mt-2 max-h-40 rounded border"
                    />
                  ) : (
                    <img
                      src={newImageData}
                      alt="Preview"
                      className="mt-2 max-h-40 rounded border"
                    />
                  )
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="image-name">Name</Label>
                <Input
                  id="image-name"
                  value={newImageName}
                  onChange={(e) => setNewImageName(e.target.value)}
                  placeholder="Enter image name"
                  data-testid="input-image-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="image-category">Category</Label>
                <Select value={newImageCategory} onValueChange={setNewImageCategory}>
                  <SelectTrigger id="image-category" data-testid="select-image-category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {IMAGE_CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="image-description">Description (Optional)</Label>
                <Textarea
                  id="image-description"
                  value={newImageDescription}
                  onChange={(e) => setNewImageDescription(e.target.value)}
                  placeholder="Enter image description"
                  rows={3}
                  data-testid="input-image-description"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                  data-testid="button-cancel-upload"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleCreateImage}
                  disabled={createImageMutation.isPending}
                  data-testid="button-save-image"
                >
                  {createImageMutation.isPending ? "Uploading..." : "Upload"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Replace Image Dialog */}
      <Dialog open={isReplaceDialogOpen} onOpenChange={setIsReplaceDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Replace Image</DialogTitle>
            <DialogDescription>
              Upload a new image to replace "{imageToReplace?.name}". All places this image appears will be updated.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            {imageToReplace && (
              <div className="space-y-2">
                <Label>Current Image</Label>
                <div className="border rounded p-2 bg-muted">
                  {fullImageData?.imageData ? (
                    <img
                      src={fullImageData.imageData}
                      alt={imageToReplace.name}
                      className="max-h-40 mx-auto rounded"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-4 text-muted-foreground">
                      <ImageIcon className="h-8 w-8 mb-1" />
                      <span className="text-xs">Loading...</span>
                    </div>
                  )}
                  <p className="text-sm text-center mt-2 font-medium">{imageToReplace.name}</p>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="replace-image-file">New Image/Video File</Label>
              <div className="flex gap-2">
                <Input
                  id="replace-image-file"
                  type="file"
                  accept="image/*,video/*"
                  ref={replaceFileInputRef}
                  onChange={handleReplaceFileSelect}
                  data-testid="input-replace-image-file"
                />
              </div>
              {replaceImageData && (
                <div className="border rounded p-2 bg-muted">
                  {/^data:video\//i.test(replaceImageData) ? (
                    <video
                      src={replaceImageData}
                      controls
                      autoPlay
                      muted
                      loop
                      className="max-h-40 mx-auto rounded"
                    />
                  ) : (
                    <img
                      src={replaceImageData}
                      alt="New preview"
                      className="max-h-40 mx-auto rounded"
                    />
                  )}
                  <p className="text-sm text-center mt-2 text-muted-foreground">New media preview</p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setIsReplaceDialogOpen(false)}
                data-testid="button-cancel-replace"
              >
                Cancel
              </Button>
              <Button
                onClick={handleReplaceImage}
                disabled={replaceImageMutation.isPending || !replaceImageData}
                data-testid="button-confirm-replace"
              >
                {replaceImageMutation.isPending ? "Replacing..." : "Replace Image"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Full View Dialog */}
      <Dialog open={isFullViewOpen} onOpenChange={setIsFullViewOpen}>
        <DialogContent className="sm:max-w-[90vw] max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>{imageToView?.name}</DialogTitle>
            {imageToView?.description && (
              <DialogDescription>
                {imageToView.description}
              </DialogDescription>
            )}
          </DialogHeader>
          <div className="pt-4">
            {imageToView && (
              <div className="flex justify-center">
                {fullImageData?.imageData ? (
                  <img
                    src={fullImageData.imageData}
                    alt={imageToView.name}
                    className="max-w-full h-auto rounded"
                    data-testid="img-full-view"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center p-8 text-muted-foreground">
                    <ImageIcon className="h-12 w-12 mb-2" />
                    <span>Loading image...</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Image Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Image Details</DialogTitle>
            <DialogDescription>
              Update the name, category, and description for "{imageToEdit?.name}".
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            {imageToEdit && (
              <div className="space-y-2">
                <Label>Current Image</Label>
                <div className="border rounded p-2 bg-muted">
                  {fullImageData?.imageData ? (
                    <img
                      src={fullImageData.imageData}
                      alt={imageToEdit.name}
                      className="max-h-40 mx-auto rounded"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-4 text-muted-foreground">
                      <ImageIcon className="h-8 w-8 mb-1" />
                      <span className="text-xs">Loading...</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="edit-image-name">Name</Label>
              <Input
                id="edit-image-name"
                value={editImageName}
                onChange={(e) => setEditImageName(e.target.value)}
                placeholder="Enter image name"
                data-testid="input-edit-image-name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-image-category">Category</Label>
              <Select value={editImageCategory} onValueChange={setEditImageCategory}>
                <SelectTrigger id="edit-image-category" data-testid="select-edit-image-category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {IMAGE_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-image-description">Description (Optional)</Label>
              <Textarea
                id="edit-image-description"
                value={editImageDescription}
                onChange={(e) => setEditImageDescription(e.target.value)}
                placeholder="Enter image description"
                rows={3}
                data-testid="input-edit-image-description"
              />
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setIsEditDialogOpen(false)}
                data-testid="button-cancel-edit"
              >
                Cancel
              </Button>
              <Button
                onClick={handleEditImage}
                disabled={editImageMutation.isPending}
                data-testid="button-save-edit"
              >
                {editImageMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader>
          <CardTitle>Manage Images</CardTitle>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 flex-1">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search images..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="max-w-sm"
                data-testid="input-search-images"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[180px]" data-testid="select-filter-category">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {IMAGE_CATEGORIES.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground">Loading images...</p>
            </div>
          ) : images.length === 0 ? (
            <div className="text-center py-10">
              <h3 className="text-lg font-medium">No images found</h3>
              <p className="text-muted-foreground mt-2">
                Upload your first image to get started.
              </p>
              <Button
                onClick={() => setIsDialogOpen(true)}
                className="mt-4"
                data-testid="button-upload-first-image"
              >
                <Upload className="mr-2 h-4 w-4" />
                Upload Image
              </Button>
            </div>
          ) : filteredImages.length === 0 ? (
            <div className="text-center py-10">
              <h3 className="text-lg font-medium">No images match your search</h3>
              <p className="text-muted-foreground mt-2">
                Try adjusting your search or filter criteria.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm text-muted-foreground">
                  Showing {startIndex + 1}-{Math.min(startIndex + IMAGES_PER_PAGE, filteredImages.length)} of {filteredImages.length} images
                </p>
                {totalPages > 1 && (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      data-testid="button-prev-page"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-sm">
                      Page {currentPage} of {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      data-testid="button-next-page"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {paginatedImages.map((image) => (
                  <Card key={image.id} className="overflow-hidden" data-testid={`card-image-${image.id}`}>
                    <LazyImage
                      imageId={image.id}
                      alt={image.name}
                      className="aspect-square relative cursor-pointer hover:opacity-90 transition-opacity"
                      onClick={() => handleFullViewClick(image)}
                      testId={`img-image-${image.id}`}
                    />
                    <CardContent className="p-3">
                      <div className="space-y-2">
                        <div>
                          <h3 className="font-medium truncate" data-testid={`text-image-name-${image.id}`}>
                            {image.name}
                          </h3>
                          {image.description !== null && image.description !== '' && (
                            <p className="text-sm text-muted-foreground line-clamp-2" data-testid={`text-image-description-${image.id}`}>
                              {image.description}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <Badge variant="secondary" data-testid={`badge-image-category-${image.id}`}>
                            {image.category}
                          </Badge>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditClick(image)}
                              data-testid={`button-edit-image-${image.id}`}
                              title="Edit image details"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleReplaceClick(image)}
                              data-testid={`button-replace-image-${image.id}`}
                              title="Replace this image"
                            >
                              <RefreshCw className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteClick(image)}
                              data-testid={`button-delete-image-${image.id}`}
                              title="Delete this image"
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
