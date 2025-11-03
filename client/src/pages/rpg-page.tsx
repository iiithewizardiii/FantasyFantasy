import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useState } from "react";
import { Edit2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import type { RpgPageSettings, Image } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import wolfImage from "@assets/thewizard_httpss.mj.runKJu9qN7GFgM_this_--ar_916_--profile_zep1_55ba77ee-c09d-4752-8136-ec1a7dc93b4f_1761947487132.png";

export default function RpgPage() {
  const { toast } = useToast();
  const { isAdmin } = useAuth();
  const [isImageSelectorOpen, setIsImageSelectorOpen] = useState(false);
  const [selectedImageId, setSelectedImageId] = useState<number | null>(null);

  // Fetch RPG page settings
  const {
    data: settings,
    isLoading: settingsLoading,
  } = useQuery<RpgPageSettings | null>({
    queryKey: ["/api/rpg-page-settings"],
  });

  // Fetch all images
  const {
    data: images = [],
  } = useQuery<Image[]>({
    queryKey: ["/api/images"],
  });

  // Find the current image
  const currentImage = images.find(img => img.id === settings?.imageId);

  // Update settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (imageId: number) => {
      return await apiRequest("POST", "/api/rpg-page-settings", { imageId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rpg-page-settings"] });
      toast({
        title: "Image updated",
        description: "The RPG page image has been updated successfully.",
      });
      setIsImageSelectorOpen(false);
    },
    onError: (error) => {
      console.error("Failed to update RPG page image:", error);
      toast({
        title: "Error",
        description: "Failed to update image. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleImageUpdate = () => {
    if (selectedImageId !== null) {
      updateSettingsMutation.mutate(selectedImageId);
    }
  };

  if (settingsLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-4xl font-bold">RPG</h1>
        {isAdmin && (
          <Button
            onClick={() => {
              setSelectedImageId(settings?.imageId || null);
              setIsImageSelectorOpen(true);
            }}
            variant="outline"
            data-testid="button-edit-rpg-image"
          >
            <Edit2 className="h-4 w-4 mr-2" />
            Change Image
          </Button>
        )}
      </div>

      {/* 9:16 Portrait Image Display - 3 images centered with buttons below */}
      <div className="flex justify-center">
        <div className="flex justify-center gap-[10px] max-w-full">
          {/* Column 1: Left Frame (two stacked squares) + Button A */}
          <div className="flex flex-col gap-[10px]" style={{ width: '300px' }}>
            <div className="flex flex-col gap-[10px]">
              {/* Top square */}
              <Card className="overflow-hidden" style={{ width: 'auto', maxWidth: '100%' }}>
                <div className="relative" style={{ aspectRatio: '1/1' }}>
                  <svg
                    className="w-full h-full"
                    viewBox="0 0 1 1"
                    xmlns="http://www.w3.org/2000/svg"
                    preserveAspectRatio="none"
                    data-testid="blank-frame-left"
                  >
                    <rect width="1" height="1" fill="transparent" />
                  </svg>
                  {/* STR, INT, SPD buttons */}
                  <div className="absolute inset-0 flex flex-col items-center justify-evenly py-8">
                    <Button
                      className="aspect-square w-16 h-16 text-sm font-bold"
                      data-testid="button-str"
                      onClick={() => {}}
                    >
                      STR
                    </Button>
                    <Button
                      className="aspect-square w-16 h-16 text-sm font-bold"
                      data-testid="button-int"
                      onClick={() => {}}
                    >
                      INT
                    </Button>
                    <Button
                      className="aspect-square w-16 h-16 text-sm font-bold"
                      data-testid="button-spd"
                      onClick={() => {}}
                    >
                      SPD
                    </Button>
                  </div>
                </div>
              </Card>
              {/* Bottom square (blank) */}
              <Card className="overflow-hidden" style={{ width: 'auto', maxWidth: '100%' }}>
                <div className="relative" style={{ aspectRatio: '1/1' }}>
                  <svg
                    className="w-full h-full"
                    viewBox="0 0 1 1"
                    xmlns="http://www.w3.org/2000/svg"
                    preserveAspectRatio="none"
                  >
                    <rect width="1" height="1" fill="transparent" />
                  </svg>
                </div>
              </Card>
            </div>
            <Button 
              className="w-full text-lg font-semibold h-24"
              data-testid="button-a"
              onClick={() => {}}
            >
              A
            </Button>
          </div>

          {/* Column 2: Two 4:4 Images + Button B */}
          <div className="flex flex-col gap-[10px]" style={{ width: '300px' }}>
            {/* First 4:4 Image with overlays */}
            <Card className="overflow-hidden" style={{ width: 'auto', maxWidth: '100%' }}>
              <div className="relative" style={{ aspectRatio: '1/1' }}>
                {currentImage ? (
                  <img
                    src={currentImage.imageData}
                    alt={currentImage.name}
                    className="w-full h-full object-contain"
                    data-testid="img-rpg-portrait-2"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800">
                    <p className="text-gray-500 dark:text-gray-400" data-testid="text-no-image-2">
                      No image selected
                    </p>
                  </div>
                )}
                {/* Top-left: Level */}
                <div className="absolute top-2 left-2 bg-purple-600 px-2 py-1 rounded" data-testid="lvl-overlay-center">
                  <span className="text-white text-sm font-semibold">Lvl: 1</span>
                </div>
                {/* Top-right: HP */}
                <div className="absolute top-2 right-2 bg-blue-600 px-2 py-1 rounded" data-testid="hp-overlay-center">
                  <span className="text-white text-sm font-semibold">HP: 100</span>
                </div>
                {/* Bottom-left: Gold */}
                <div className="absolute bottom-2 left-2 bg-yellow-600 px-2 py-1 rounded" data-testid="gold-overlay-center">
                  <span className="text-white text-sm font-semibold">Gold: 100</span>
                </div>
                {/* Bottom-right: Element */}
                <div className="absolute bottom-2 right-2 bg-green-600 px-2 py-1 rounded" data-testid="ele-overlay-center">
                  <span className="text-white text-sm font-semibold">Ele: 100</span>
                </div>
              </div>
            </Card>

            {/* Second 4:4 Image (placeholder) */}
            <Card className="overflow-hidden" style={{ width: 'auto', maxWidth: '100%' }}>
              <div className="relative" style={{ aspectRatio: '1/1' }}>
                <div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800">
                  <p className="text-gray-500 dark:text-gray-400" data-testid="text-placeholder-image">
                    Placeholder
                  </p>
                </div>
              </div>
            </Card>

            <Button 
              className="w-full text-lg font-semibold h-24"
              data-testid="button-b"
              onClick={() => {}}
            >
              B
            </Button>
          </div>

          {/* Column 3: Right Frame (two stacked squares) + Button C */}
          <div className="flex flex-col gap-[10px]" style={{ width: '300px' }}>
            <div className="flex flex-col gap-[10px]">
              {/* Top square */}
              <Card className="overflow-hidden" style={{ width: 'auto', maxWidth: '100%' }}>
                <div className="relative" style={{ aspectRatio: '1/1' }}>
                  <svg
                    className="w-full h-full"
                    viewBox="0 0 1 1"
                    xmlns="http://www.w3.org/2000/svg"
                    preserveAspectRatio="none"
                    data-testid="blank-frame-right"
                  >
                    <rect width="1" height="1" fill="transparent" />
                  </svg>
                  {/* WEAP, ARM, GEAR buttons */}
                  <div className="absolute inset-0 flex flex-col items-center justify-evenly py-8">
                    <Button
                      className="aspect-square w-16 h-16 text-sm font-bold"
                      data-testid="button-weap"
                      onClick={() => {}}
                    >
                      WEAP
                    </Button>
                    <Button
                      className="aspect-square w-16 h-16 text-sm font-bold"
                      data-testid="button-arm"
                      onClick={() => {}}
                    >
                      ARM
                    </Button>
                    <Button
                      className="aspect-square w-16 h-16 text-sm font-bold"
                      data-testid="button-gear"
                      onClick={() => {}}
                    >
                      GEAR
                    </Button>
                  </div>
                </div>
              </Card>
              {/* Bottom square (blank) */}
              <Card className="overflow-hidden" style={{ width: 'auto', maxWidth: '100%' }}>
                <div className="relative" style={{ aspectRatio: '1/1' }}>
                  <svg
                    className="w-full h-full"
                    viewBox="0 0 1 1"
                    xmlns="http://www.w3.org/2000/svg"
                    preserveAspectRatio="none"
                  >
                    <rect width="1" height="1" fill="transparent" />
                  </svg>
                </div>
              </Card>
            </div>
            <Button 
              className="w-full text-lg font-semibold h-24"
              data-testid="button-c"
              onClick={() => {}}
            >
              C
            </Button>
          </div>
        </div>
      </div>

      {/* Action Text Feed */}
      <div className="flex justify-center mt-[10px]">
        <div className="w-full" style={{ maxWidth: 'calc((calc(50vh - 100px) * 9 / 16) * 3 + 20px)' }}>
          <Card className="p-4">
            <ScrollArea className="h-40" data-testid="scrollarea-action-feed">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Action feed will appear here...</p>
              </div>
            </ScrollArea>
          </Card>
        </div>
      </div>

      {/* Image Selector Dialog (Admin Only) */}
      <Dialog open={isImageSelectorOpen} onOpenChange={setIsImageSelectorOpen}>
        <DialogContent data-testid="dialog-rpg-image-selector">
          <DialogHeader>
            <DialogTitle>Select RPG Page Image</DialogTitle>
            <DialogDescription>
              Choose an image from your library to display on the RPG page.
              The image will be displayed in a 9:16 portrait format.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="image-select">Select Image</Label>
              <Select
                value={selectedImageId?.toString() || ""}
                onValueChange={(value) => setSelectedImageId(parseInt(value))}
              >
                <SelectTrigger id="image-select" data-testid="select-image">
                  <SelectValue placeholder="Choose an image..." />
                </SelectTrigger>
                <SelectContent>
                  {images.map((image) => (
                    <SelectItem
                      key={image.id}
                      value={image.id.toString()}
                      data-testid={`select-item-${image.id}`}
                    >
                      {image.name} ({image.category})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Preview of selected image */}
            {selectedImageId && images.find(img => img.id === selectedImageId) && (
              <div className="mt-4">
                <Label>Preview</Label>
                <div className="relative w-full max-w-xs mx-auto mt-2" style={{ paddingBottom: '177.78%' }}>
                  <img
                    src={images.find(img => img.id === selectedImageId)?.imageData}
                    alt="Preview"
                    className="absolute top-0 left-0 w-full h-full object-cover rounded-md"
                    data-testid="img-preview"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 mt-4">
              <Button
                variant="outline"
                onClick={() => setIsImageSelectorOpen(false)}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button
                onClick={handleImageUpdate}
                disabled={selectedImageId === null || updateSettingsMutation.isPending}
                data-testid="button-save-image"
              >
                {updateSettingsMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
