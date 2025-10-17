import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { MapSettings } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, MapIcon } from "lucide-react";

export function AdminMapSettings() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const { data: mapSettings, isLoading } = useQuery<MapSettings | null>({
    queryKey: ['/api/map-settings'],
  });

  const updateMutation = useMutation({
    mutationFn: async (mapImage: string) => {
      return apiRequest("POST", "/api/map-settings", { mapImage });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/map-settings'] });
      toast({ title: "Success", description: "Map updated successfully" });
      setPreviewImage(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      setPreviewImage(base64String);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleSave = () => {
    if (previewImage) {
      updateMutation.mutate(previewImage);
    }
  };

  const handleCancel = () => {
    setPreviewImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (isLoading) {
    return <div className="p-6">Loading map settings...</div>;
  }

  const currentMap = previewImage || mapSettings?.mapImage;

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <MapIcon className="h-8 w-8" />
          World Map Settings
        </h1>
        <p className="text-muted-foreground">
          Upload and manage the world map image for the AI RPG
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Current World Map</CardTitle>
          <CardDescription>
            Upload a new map image to replace the current world map. The image will be used in the AI RPG map view and admin location placement.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-900">
            {currentMap ? (
              <div className="space-y-4">
                <img 
                  src={currentMap} 
                  alt="World Map" 
                  className="w-full h-auto rounded-lg"
                  data-testid="current-map-image"
                />
                {previewImage && (
                  <div className="text-sm text-amber-600 dark:text-amber-400">
                    Preview - Click "Save Map" to apply changes
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                No map image uploaded yet
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
              data-testid="file-input"
            />
            <Button 
              onClick={handleUploadClick} 
              variant="outline"
              data-testid="button-upload-map"
            >
              <Upload className="mr-2 h-4 w-4" />
              Choose New Map
            </Button>
            
            {previewImage && (
              <>
                <Button 
                  onClick={handleSave}
                  disabled={updateMutation.isPending}
                  data-testid="button-save-map"
                >
                  {updateMutation.isPending ? "Saving..." : "Save Map"}
                </Button>
                <Button 
                  onClick={handleCancel}
                  variant="outline"
                  data-testid="button-cancel-map"
                >
                  Cancel
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
