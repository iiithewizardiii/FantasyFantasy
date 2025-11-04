import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { RpgPageSettings, Image } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ImageIcon, Sparkles } from "lucide-react";

export function AdminRpgImages() {
  const { toast } = useToast();
  const [isTreasureDialogOpen, setIsTreasureDialogOpen] = useState(false);
  const [selectedTreasureId, setSelectedTreasureId] = useState<number | null>(null);

  const { data: rpgSettings, isLoading: settingsLoading } = useQuery<RpgPageSettings | null>({
    queryKey: ['/api/rpg-page-settings'],
  });

  const { data: images = [], isLoading: imagesLoading } = useQuery<Image[]>({
    queryKey: ['/api/images'],
  });

  const updateTreasureMutation = useMutation({
    mutationFn: async (treasureImageId: number) => {
      return apiRequest("POST", "/api/rpg-page-settings", { treasureImageId });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/rpg-page-settings'] });
      toast({ title: "Success", description: "Treasure image updated successfully" });
      setIsTreasureDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleTreasureImageSelect = (imageId: number) => {
    setSelectedTreasureId(imageId);
    updateTreasureMutation.mutate(imageId);
  };

  const currentTreasureImage = images.find(img => img.id === rpgSettings?.treasureImageId);

  if (settingsLoading || imagesLoading) {
    return <div className="p-6">Loading RPG settings...</div>;
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <ImageIcon className="h-8 w-8" />
          RPG Images
        </h1>
        <p className="text-muted-foreground">
          Manage images displayed in the RPG game for various events and scenarios
        </p>
      </div>

      {/* Treasure Image */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-yellow-500" />
            Treasure Discovery
          </CardTitle>
          <CardDescription>
            Select an image to display when a player discovers treasure in the RPG game
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-900">
            {currentTreasureImage ? (
              <div className="space-y-2">
                <img 
                  src={currentTreasureImage.imageData} 
                  alt={currentTreasureImage.name} 
                  className="w-full max-w-md h-auto rounded-lg mx-auto"
                  data-testid="current-treasure-image"
                />
                <div className="text-center text-sm text-muted-foreground">
                  {currentTreasureImage.name}
                  {currentTreasureImage.description && ` - ${currentTreasureImage.description}`}
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                No treasure image selected yet
              </div>
            )}
          </div>

          <Button 
            onClick={() => setIsTreasureDialogOpen(true)} 
            variant="outline"
            data-testid="button-select-treasure-image"
          >
            <ImageIcon className="mr-2 h-4 w-4" />
            Select Treasure Image
          </Button>
        </CardContent>
      </Card>

      {/* Treasure Image Selector Dialog */}
      <Dialog open={isTreasureDialogOpen} onOpenChange={setIsTreasureDialogOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Select Treasure Image</DialogTitle>
            <DialogDescription>
              Choose an image from your collection to display when players discover treasure
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="h-96">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-4">
              {images.length === 0 ? (
                <div className="col-span-full text-center py-8 text-muted-foreground">
                  No images available. Please add images in the Image Manager first.
                </div>
              ) : (
                images.map((image) => (
                  <Card
                    key={image.id}
                    className={`cursor-pointer hover:border-primary transition-colors ${
                      selectedTreasureId === image.id ? 'border-primary border-2' : ''
                    }`}
                    onClick={() => handleTreasureImageSelect(image.id)}
                    data-testid={`image-card-${image.id}`}
                  >
                    <CardContent className="p-3">
                      <img
                        src={image.imageData}
                        alt={image.name}
                        className="w-full h-32 object-cover rounded mb-2"
                      />
                      <p className="text-sm font-medium truncate">{image.name}</p>
                      {image.category && (
                        <p className="text-xs text-muted-foreground">{image.category}</p>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}
