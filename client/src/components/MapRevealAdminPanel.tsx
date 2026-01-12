import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Settings, ChevronDown, ChevronUp, Upload, RotateCcw } from "lucide-react";
import type { MapRevealSettings, Image } from "@shared/schema";

const LOCAL_STORAGE_KEY = "mapRevealSelection";

interface MapRevealAdminPanelProps {
  onSettingsChange?: (settings: Partial<MapRevealSettings>) => void;
}

export function MapRevealAdminPanel({ onSettingsChange }: MapRevealAdminPanelProps) {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(true);
  const [revealRadius, setRevealRadius] = useState(150);
  const [edgeSoftness, setEdgeSoftness] = useState(50);
  const [baseImageId, setBaseImageId] = useState<number | null>(null);
  const [topImageId, setTopImageId] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  
  const { data: settings, isLoading } = useQuery<MapRevealSettings>({
    queryKey: ["/api/map-reveal-settings"],
  });
  
  const { data: images = [] } = useQuery<Image[]>({
    queryKey: ["/api/images"],
  });
  
  const mapImages = images.filter((img) => img.category === "map" || img.category === "MapReveal");
  
  useEffect(() => {
    if (settings) {
      setRevealRadius(settings.revealRadius || 150);
      setEdgeSoftness(settings.edgeSoftness || 50);
      setBaseImageId(settings.baseImageId);
      setTopImageId(settings.topImageId);
    }
  }, [settings]);
  
  useEffect(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.baseImageId) setBaseImageId(parsed.baseImageId);
        if (parsed.topImageId) setTopImageId(parsed.topImageId);
      }
    } catch {
    }
  }, []);
  
  const saveLocalSelection = (base: number | null, top: number | null) => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({
        baseImageId: base,
        topImageId: top,
      }));
    } catch {
    }
  };
  
  const saveMutation = useMutation({
    mutationFn: async (data: Partial<MapRevealSettings>) => {
      return await apiRequest("POST", "/api/map-reveal-settings", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/map-reveal-settings"] });
      toast({ title: "Settings saved" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to save settings", description: error.message, variant: "destructive" });
    },
  });
  
  const uploadImageMutation = useMutation({
    mutationFn: async (data: { name: string; imageData: string; category: string }) => {
      return await apiRequest("POST", "/api/images", {
        name: data.name,
        imageData: data.imageData,
        category: data.category,
        description: "Map reveal image",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/images"] });
      toast({ title: "Image uploaded" });
    },
    onError: (error: Error) => {
      toast({ title: "Upload failed", description: error.message, variant: "destructive" });
    },
  });
  
  const handleRadiusChange = (value: number[]) => {
    const newRadius = value[0];
    setRevealRadius(newRadius);
    onSettingsChange?.({ revealRadius: newRadius });
  };
  
  const handleSoftnessChange = (value: number[]) => {
    const newSoftness = value[0];
    setEdgeSoftness(newSoftness);
    onSettingsChange?.({ edgeSoftness: newSoftness });
  };
  
  const handleBaseImageChange = (value: string) => {
    const newId = value === "none" ? null : parseInt(value);
    setBaseImageId(newId);
    saveLocalSelection(newId, topImageId);
    onSettingsChange?.({ baseImageId: newId });
  };
  
  const handleTopImageChange = (value: string) => {
    const newId = value === "none" ? null : parseInt(value);
    setTopImageId(newId);
    saveLocalSelection(baseImageId, newId);
    onSettingsChange?.({ topImageId: newId });
  };
  
  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
    type: "base" | "top"
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "File too large", description: "Max size is 10MB", variant: "destructive" });
      return;
    }
    
    if (!file.type.startsWith("image/")) {
      toast({ title: "Invalid file", description: "Please upload an image", variant: "destructive" });
      return;
    }
    
    setIsUploading(true);
    
    const reader = new FileReader();
    reader.onload = async (e) => {
      const dataUrl = e.target?.result as string;
      const timestamp = Date.now();
      const name = `MapReveal_${type}_${timestamp}`;
      
      try {
        const result = await uploadImageMutation.mutateAsync({
          name,
          imageData: dataUrl,
          category: "MapReveal",
        });
        
        if (type === "base") {
          setBaseImageId(result.id);
          saveLocalSelection(result.id, topImageId);
          onSettingsChange?.({ baseImageId: result.id });
        } else {
          setTopImageId(result.id);
          saveLocalSelection(baseImageId, result.id);
          onSettingsChange?.({ topImageId: result.id });
        }
      } finally {
        setIsUploading(false);
      }
    };
    
    reader.readAsDataURL(file);
  };
  
  const handleSave = () => {
    saveMutation.mutate({
      baseImageId,
      topImageId,
      revealRadius,
      edgeSoftness,
    });
  };
  
  const handleReset = () => {
    setRevealRadius(150);
    setEdgeSoftness(50);
    setBaseImageId(null);
    setTopImageId(null);
    saveLocalSelection(null, null);
    onSettingsChange?.({
      revealRadius: 150,
      edgeSoftness: 50,
      baseImageId: null,
      topImageId: null,
    });
    toast({ title: "Reset to defaults" });
  };
  
  if (isLoading) {
    return null;
  }
  
  return (
    <div className="absolute top-4 right-4 z-20">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <Card className="w-72 shadow-lg bg-background/95 backdrop-blur">
          <CollapsibleTrigger asChild>
            <CardHeader className="cursor-pointer py-3 px-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  Map Reveal Settings
                </CardTitle>
                {isOpen ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </div>
            </CardHeader>
          </CollapsibleTrigger>
          
          <CollapsibleContent>
            <CardContent className="space-y-4 pt-0">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Reveal Radius</Label>
                  <span className="text-xs text-muted-foreground">{revealRadius}px</span>
                </div>
                <Slider
                  value={[revealRadius]}
                  onValueChange={handleRadiusChange}
                  min={50}
                  max={500}
                  step={10}
                  className="w-full"
                />
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Edge Softness</Label>
                  <span className="text-xs text-muted-foreground">{edgeSoftness}%</span>
                </div>
                <Slider
                  value={[edgeSoftness]}
                  onValueChange={handleSoftnessChange}
                  min={0}
                  max={100}
                  step={5}
                  className="w-full"
                />
              </div>
              
              <div className="space-y-2">
                <Label className="text-xs">Base Image</Label>
                <div className="flex gap-2">
                  <Select
                    value={baseImageId?.toString() || "none"}
                    onValueChange={handleBaseImageChange}
                  >
                    <SelectTrigger className="flex-1 h-8 text-xs">
                      <SelectValue placeholder="Select base image" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Default Map</SelectItem>
                      {mapImages.map((img) => (
                        <SelectItem key={img.id} value={img.id.toString()}>
                          {img.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Label className="cursor-pointer">
                    <Input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e, "base")}
                      disabled={isUploading}
                    />
                    <Button size="sm" variant="outline" className="h-8 px-2" asChild disabled={isUploading}>
                      <span>
                        <Upload className="h-3 w-3" />
                      </span>
                    </Button>
                  </Label>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label className="text-xs">Top (Reveal) Image</Label>
                <div className="flex gap-2">
                  <Select
                    value={topImageId?.toString() || "none"}
                    onValueChange={handleTopImageChange}
                  >
                    <SelectTrigger className="flex-1 h-8 text-xs">
                      <SelectValue placeholder="Select top image" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Same as Base</SelectItem>
                      {mapImages.map((img) => (
                        <SelectItem key={img.id} value={img.id.toString()}>
                          {img.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Label className="cursor-pointer">
                    <Input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e, "top")}
                      disabled={isUploading}
                    />
                    <Button size="sm" variant="outline" className="h-8 px-2" asChild disabled={isUploading}>
                      <span>
                        <Upload className="h-3 w-3" />
                      </span>
                    </Button>
                  </Label>
                </div>
              </div>
              
              <div className="text-xs text-muted-foreground">
                Scroll to zoom (1x-5x) when viewing
              </div>
              
              <div className="flex gap-2 pt-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  onClick={handleReset}
                >
                  <RotateCcw className="h-3 w-3 mr-1" />
                  Reset
                </Button>
                <Button
                  size="sm"
                  className="flex-1"
                  onClick={handleSave}
                  disabled={saveMutation.isPending}
                >
                  {saveMutation.isPending ? "Saving..." : "Save"}
                </Button>
              </div>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    </div>
  );
}
