import { useQuery, useMutation } from "@tanstack/react-query";
import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Upload, Image as ImageIcon, Check } from "lucide-react";
import type { Image } from "@shared/schema";
import { Textarea } from "@/components/ui/textarea";

interface ImageSelectorProps {
  value: string;
  onChange: (imageData: string) => void;
  category?: string;
  label?: string;
  allowUpload?: boolean; // Controls whether upload functionality is available
  useImageRef?: boolean; // If true, returns "imageref:{id}" instead of data URL for optimized loading
}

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

export function ImageSelector({ value, onChange, category, label = "Portrait", allowUpload = true, useImageRef = false }: ImageSelectorProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState<Image | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Convert value to a displayable URL
  // If it's an imageref, convert to the file endpoint URL
  const getDisplayUrl = (val: string | undefined): string | undefined => {
    if (!val) return undefined;
    if (val.startsWith("imageref:")) {
      const imageId = val.replace("imageref:", "");
      return `/api/images/${imageId}/file`;
    }
    return val;
  };

  const displayUrl = getDisplayUrl(value);

  // New image upload state
  const [newImageName, setNewImageName] = useState("");
  const [newImageDescription, setNewImageDescription] = useState("");
  const [newImageCategory, setNewImageCategory] = useState(category || "");
  const [newImageData, setNewImageData] = useState("");

  // Query images - filtered by category if specified for faster loading
  const {
    data: images = [],
    isLoading,
  } = useQuery<Image[]>({
    queryKey: category ? ["/api/images", { category }] : ["/api/images"],
    queryFn: async () => {
      const url = category ? `/api/images?category=${encodeURIComponent(category)}` : "/api/images";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch images");
      return res.json();
    },
    enabled: isDialogOpen,
    staleTime: 1000 * 60,
  });

  // Create image mutation
  const createImageMutation = useMutation<
    Image,
    Error,
    {
      name: string;
      description: string;
      category: string;
      imageData: string;
    }
  >({
    mutationFn: async (imageData) => {
      const response = await apiRequest("POST", "/api/images", imageData);
      return await response.json();
    },
    onSuccess: (newImage) => {
      // Invalidate both the category-specific and all-images queries
      queryClient.invalidateQueries({ queryKey: ["/api/images"] });
      if (category) {
        queryClient.invalidateQueries({ queryKey: ["/api/images", { category }] });
      }
      toast({
        title: "Image uploaded",
        description: "Image has been added to library.",
      });
      // Select the newly uploaded image - use imageref format if useImageRef is true
      if (useImageRef) {
        onChange(`imageref:${newImage.id}`);
      } else {
        onChange(newImage.imageData);
      }
      setIsDialogOpen(false);
      // Reset form
      setNewImageName("");
      setNewImageDescription("");
      setNewImageCategory(category || "");
      setNewImageData("");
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

  // Handle file selection for direct upload
  const handleDirectUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file",
        description: "Please select an image file.",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      
      // If useImageRef is true, upload to library first to get an image reference
      if (useImageRef) {
        const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
        createImageMutation.mutate({
          name: nameWithoutExt,
          description: "",
          category: category || "Other",
          imageData: base64,
        });
      } else {
        onChange(base64);
      }
    };
    reader.readAsDataURL(file);
  };

  // Handle file selection for library upload
  const handleLibraryFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file",
        description: "Please select an image file.",
        variant: "destructive",
      });
      return;
    }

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

  // Handle selecting an image from library
  const handleSelectFromLibrary = (image: Image) => {
    // If useImageRef is true, return an image reference for optimized loading
    // The backend will convert "imageref:123" to "/api/images/123/file"
    if (useImageRef) {
      onChange(`imageref:${image.id}`);
    } else {
      onChange(image.imageData);
    }
    setIsDialogOpen(false);
  };

  // Handle uploading to library
  const handleUploadToLibrary = () => {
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

  // Images are already filtered by category server-side when category prop is provided
  const filteredImages = images;

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex gap-2 items-start">
        {/* Current Image Display */}
        <div className="flex-shrink-0">
          {displayUrl ? (
            <img
              src={displayUrl}
              alt="Selected"
              className="w-32 h-32 object-cover rounded border cursor-pointer"
              onClick={() => setIsDialogOpen(true)}
              data-testid="img-current-portrait"
            />
          ) : (
            <div
              className="w-32 h-32 bg-muted rounded border flex items-center justify-center cursor-pointer"
              onClick={() => setIsDialogOpen(true)}
              data-testid="div-empty-portrait"
            >
              <ImageIcon className="h-12 w-12 text-muted-foreground" />
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2">
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" data-testid="button-choose-image">
                <ImageIcon className="mr-2 h-4 w-4" />
                Choose from Library
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[700px]">
              <DialogHeader>
                <DialogTitle>Select Image</DialogTitle>
                <DialogDescription>
                  Choose an existing image from the library or upload a new one.
                </DialogDescription>
              </DialogHeader>

              <Tabs defaultValue="library" className="w-full">
                {allowUpload ? (
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="library">From Library</TabsTrigger>
                    <TabsTrigger value="upload">Upload New</TabsTrigger>
                  </TabsList>
                ) : (
                  <TabsList className="grid w-full grid-cols-1">
                    <TabsTrigger value="library">From Library</TabsTrigger>
                  </TabsList>
                )}

                <TabsContent value="library" className="space-y-4">
                  {isLoading ? (
                    <div className="text-center py-10">
                      <p className="text-muted-foreground">Loading images...</p>
                    </div>
                  ) : filteredImages.length === 0 ? (
                    <div className="text-center py-10">
                      <p className="text-muted-foreground">
                        No images found{category ? ` in ${category} category` : ""}.
                        Upload a new image to get started.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-3 max-h-[400px] overflow-y-auto">
                      {filteredImages.map((image) => (
                        <Card
                          key={image.id}
                          className="cursor-pointer overflow-hidden hover:ring-2 hover:ring-primary transition-all relative"
                          onClick={() => handleSelectFromLibrary(image)}
                          data-testid={`card-select-image-${image.id}`}
                        >
                          {(value === image.imageData || value === `imageref:${image.id}`) && (
                            <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full p-1">
                              <Check className="h-4 w-4" />
                            </div>
                          )}
                          <div className="aspect-square relative bg-muted">
                            <img
                              src={image.imageData}
                              alt={image.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="p-2">
                            <h4 className="text-sm font-medium truncate">{image.name}</h4>
                            <Badge variant="secondary" className="text-xs mt-1">
                              {image.category}
                            </Badge>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </TabsContent>

                {allowUpload && (
                  <TabsContent value="upload" className="space-y-4">
                  <div className="space-y-4 pt-4">
                    <div className="space-y-2">
                      <Label htmlFor="library-image-file">Image File</Label>
                      <Input
                        id="library-image-file"
                        type="file"
                        accept="image/*"
                        onChange={handleLibraryFileSelect}
                        data-testid="input-library-image-file"
                      />
                      {newImageData && (
                        <img
                          src={newImageData}
                          alt="Preview"
                          className="mt-2 max-h-40 rounded border"
                        />
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="library-image-name">Name</Label>
                      <Input
                        id="library-image-name"
                        value={newImageName}
                        onChange={(e) => setNewImageName(e.target.value)}
                        placeholder="Enter image name"
                        data-testid="input-library-image-name"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="library-image-category">Category</Label>
                      <Select value={newImageCategory} onValueChange={setNewImageCategory}>
                        <SelectTrigger id="library-image-category" data-testid="select-library-image-category">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {IMAGE_CATEGORIES.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="library-image-description">Description (Optional)</Label>
                      <Textarea
                        id="library-image-description"
                        value={newImageDescription}
                        onChange={(e) => setNewImageDescription(e.target.value)}
                        placeholder="Enter image description"
                        rows={3}
                        data-testid="input-library-image-description"
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-4">
                      <Button
                        variant="outline"
                        onClick={() => setIsDialogOpen(false)}
                        data-testid="button-cancel-library-upload"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleUploadToLibrary}
                        disabled={createImageMutation.isPending}
                        data-testid="button-save-library-image"
                      >
                        {createImageMutation.isPending ? "Uploading..." : "Upload & Select"}
                      </Button>
                    </div>
                  </div>
                </TabsContent>
                )}
              </Tabs>
            </DialogContent>
          </Dialog>

          {allowUpload && (
            <div className="relative">
              <Input
                type="file"
                accept="image/*"
                ref={fileInputRef}
                onChange={handleDirectUpload}
                className="hidden"
                data-testid="input-direct-upload"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                data-testid="button-upload-direct"
              >
                <Upload className="mr-2 h-4 w-4" />
                Upload Directly
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
