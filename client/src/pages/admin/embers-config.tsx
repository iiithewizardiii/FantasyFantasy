import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Flame, Save, ImageIcon, Upload, Edit, Eye, RefreshCw } from "lucide-react";
import type { EmbersConfig, EmbersCardConfig, Image } from "@shared/schema";

const DEFAULT_CARDS: EmbersCardConfig[] = [
  { name: "Knight", value: 1, suit: "All", rulesDescription: "Basic card worth 1 point. Appears in all suits." },
  { name: "Dwarf", value: 2, suit: "All", rulesDescription: "Basic card worth 2 points. Appears in all suits." },
  { name: "Elf", value: 3, suit: "All", rulesDescription: "Basic card worth 3 points. Appears in all suits." },
  { name: "Ogre", value: 4, suit: "All", rulesDescription: "Basic card worth 4 points. Appears in all suits." },
  { name: "Black Dragon", value: 5, suit: "All", rulesDescription: "Worth 5 points. No special ability." },
  { name: "Red Dragon", value: 6, suit: "All", rulesDescription: "Worth 6 points. Adds bonus equal to number of Red Dragons in hand." },
  { name: "Blue Dragon", value: 7, suit: "All", rulesDescription: "Worth 7 points. Reveals the top card of the deck before recruiting." },
  { name: "Green Dragon", value: 8, suit: "All", rulesDescription: "Worth 8 points. Lets you swap one card from your hand with the top deck card." },
  { name: "Golden Dragon", value: 9, suit: "All", rulesDescription: "Worth 9 points. Can trigger Dragon's Hoard (instant win with a 10-point card)." },
  { name: "Orange Dragon", value: 11, suit: "All", rulesDescription: "Wild Card worth 1 or 11 points (player's choice). Value can be changed at any time." },
];

const GAME_RULES = `
## Embers - Game Rules

### Objective
Get as close to 21 points as possible without going over ("scorching").

### Card Values
- Knight (1), Dwarf (2), Elf (3), Ogre (4)
- Black Dragon (5), Red Dragon (6), Blue Dragon (7), Green Dragon (8), Golden Dragon (9)
- Orange Dragon: Wild card worth 1 OR 11 (player's choice)

### Suits
- of Thorns, of Gold, of Embers

### Special Dragon Abilities
- **Red Dragon**: +1 bonus for each Red Dragon in your hand
- **Blue Dragon**: Reveals top deck card before recruiting
- **Green Dragon**: Swap one of your cards with top deck card
- **Golden Dragon**: Can trigger Dragon's Hoard win condition
- **Orange Dragon**: Choose value of 1 or 11 (changeable)

### Win Conditions
- **Dragon's Hoard**: Golden Dragon + any 10-point card = Instant Win (3:2 payout)
- **Five Card Party**: 5 cards totaling ≤21 = Automatic Win (2:1 payout)
- **Standard Win**: Higher score than House without scorching (1:1 payout)

### House Rules
- House must stand on 17 or higher
- House plays automatically after player holds
`;

export function AdminEmbersConfig() {
  const { toast } = useToast();
  const [cards, setCards] = useState<EmbersCardConfig[]>(DEFAULT_CARDS);
  const [tableImageId, setTableImageId] = useState<number | null>(null);
  const [imagePickerOpen, setImagePickerOpen] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [editingCardIndex, setEditingCardIndex] = useState<number | null>(null);
  const [newImageName, setNewImageName] = useState("");
  const [newImageData, setNewImageData] = useState("");
  const [hasChanges, setHasChanges] = useState(false);

  const { data: config, isLoading } = useQuery<EmbersConfig>({
    queryKey: ['/api/embers/config'],
  });

  const { data: images = [] } = useQuery<Image[]>({
    queryKey: ['/api/images'],
  });

  useEffect(() => {
    if (config) {
      if (config.cards && Array.isArray(config.cards) && config.cards.length > 0) {
        setCards(config.cards);
      }
      if (config.tableImageId) {
        setTableImageId(config.tableImageId);
      }
    }
  }, [config]);

  const updateConfigMutation = useMutation({
    mutationFn: async (data: { tableImageId: number | null; cards: EmbersCardConfig[] }) => {
      return apiRequest("PUT", "/api/embers/config", data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/embers/config'] });
      toast({ title: "Success", description: "Embers configuration saved" });
      setHasChanges(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const uploadImageMutation = useMutation({
    mutationFn: async (data: { name: string; imageData: string }) => {
      return apiRequest("POST", "/api/images", {
        name: data.name,
        description: "Embers table background",
        imageData: data.imageData,
        category: "Tavern Games",
      });
    },
    onSuccess: async (response) => {
      const newImage = await response.json();
      await queryClient.invalidateQueries({ queryKey: ['/api/images'] });
      setTableImageId(newImage.id);
      setHasChanges(true);
      setUploadDialogOpen(false);
      setNewImageName("");
      setNewImageData("");
      toast({ title: "Success", description: "Image uploaded successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleSave = () => {
    updateConfigMutation.mutate({ tableImageId, cards });
  };

  const handleCardUpdate = (index: number, updates: Partial<EmbersCardConfig>) => {
    const newCards = [...cards];
    newCards[index] = { ...newCards[index], ...updates };
    setCards(newCards);
    setHasChanges(true);
  };

  const handleImageSelect = (imageId: number) => {
    setTableImageId(imageId);
    setHasChanges(true);
    setImagePickerOpen(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setNewImageData(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadSubmit = () => {
    if (!newImageName || !newImageData) {
      toast({ title: "Error", description: "Please provide a name and image", variant: "destructive" });
      return;
    }
    uploadImageMutation.mutate({ name: newImageName, imageData: newImageData });
  };

  const handleResetToDefaults = () => {
    setCards(DEFAULT_CARDS);
    setHasChanges(true);
    toast({ title: "Reset", description: "Cards reset to defaults. Save to apply changes." });
  };

  const selectedImage = images.find(img => img.id === tableImageId);

  if (isLoading) {
    return <div className="p-6">Loading Embers configuration...</div>;
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
            <Flame className="h-8 w-8 text-orange-500" />
            Embers Configuration
          </h1>
          <p className="text-muted-foreground">
            Configure the Embers tavern game table and card settings
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={handleResetToDefaults}
            data-testid="button-reset-defaults"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Reset to Defaults
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={!hasChanges || updateConfigMutation.isPending}
            data-testid="button-save"
          >
            <Save className="h-4 w-4 mr-2" />
            {updateConfigMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      <Tabs defaultValue="table" className="space-y-6">
        <TabsList>
          <TabsTrigger value="table" data-testid="tab-table">Table Image</TabsTrigger>
          <TabsTrigger value="cards" data-testid="tab-cards">Card Configuration</TabsTrigger>
          <TabsTrigger value="rules" data-testid="tab-rules">Game Rules</TabsTrigger>
        </TabsList>

        <TabsContent value="table" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5" />
                Table Background Image
              </CardTitle>
              <CardDescription>
                Set the wooden tavern table background for the Embers game
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedImage ? (
                <div className="space-y-4">
                  <div className="relative aspect-video max-w-2xl rounded-lg overflow-hidden border">
                    <img 
                      src={selectedImage.imageData} 
                      alt={selectedImage.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{selectedImage.name}</Badge>
                    <span className="text-sm text-muted-foreground">ID: {selectedImage.id}</span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-48 bg-muted rounded-lg border-2 border-dashed">
                  <div className="text-center text-muted-foreground">
                    <ImageIcon className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>No table image selected</p>
                    <p className="text-sm">Using default wooden table background</p>
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Dialog open={imagePickerOpen} onOpenChange={setImagePickerOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" data-testid="button-select-image">
                      <ImageIcon className="h-4 w-4 mr-2" />
                      Select from Images
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[80vh]">
                    <DialogHeader>
                      <DialogTitle>Select Table Image</DialogTitle>
                      <DialogDescription>Choose an image from the Images library</DialogDescription>
                    </DialogHeader>
                    <ScrollArea className="h-[60vh]">
                      <div className="grid grid-cols-3 gap-4 p-4">
                        {images.map((image) => (
                          <div
                            key={image.id}
                            className={`cursor-pointer rounded-lg overflow-hidden border-2 transition-all hover:scale-105 ${
                              tableImageId === image.id ? 'border-primary ring-2 ring-primary' : 'border-transparent'
                            }`}
                            onClick={() => handleImageSelect(image.id)}
                            data-testid={`image-option-${image.id}`}
                          >
                            <div className="aspect-video">
                              <img 
                                src={image.imageData} 
                                alt={image.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="p-2 bg-background">
                              <p className="text-sm font-medium truncate">{image.name}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </DialogContent>
                </Dialog>

                <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" data-testid="button-upload-image">
                      <Upload className="h-4 w-4 mr-2" />
                      Upload New Image
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Upload Table Image</DialogTitle>
                      <DialogDescription>
                        Upload a new image for the Embers table background
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="imageName">Image Name</Label>
                        <Input
                          id="imageName"
                          value={newImageName}
                          onChange={(e) => setNewImageName(e.target.value)}
                          placeholder="Embers Table Background"
                          data-testid="input-image-name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="imageFile">Image File</Label>
                        <Input
                          id="imageFile"
                          type="file"
                          accept="image/*"
                          onChange={handleFileUpload}
                          data-testid="input-image-file"
                        />
                      </div>
                      {newImageData && (
                        <div className="aspect-video max-w-md rounded-lg overflow-hidden border">
                          <img 
                            src={newImageData} 
                            alt="Preview"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <Button 
                        onClick={handleUploadSubmit}
                        disabled={!newImageName || !newImageData || uploadImageMutation.isPending}
                        data-testid="button-upload-submit"
                      >
                        {uploadImageMutation.isPending ? "Uploading..." : "Upload & Select"}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>

                {tableImageId && (
                  <Button 
                    variant="ghost" 
                    onClick={() => { setTableImageId(null); setHasChanges(true); }}
                    data-testid="button-clear-image"
                  >
                    Clear Selection
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cards" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Card Configuration</CardTitle>
              <CardDescription>
                Configure the name, value, and rules description for each card type
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                {cards.map((card, index) => (
                  <div 
                    key={index} 
                    className="flex items-center gap-4 p-4 rounded-lg border bg-card"
                    data-testid={`card-row-${index}`}
                  >
                    <div className="flex-1 grid grid-cols-4 gap-4">
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Name</Label>
                        <Input
                          value={card.name}
                          onChange={(e) => handleCardUpdate(index, { name: e.target.value })}
                          className="font-medium"
                          data-testid={`input-card-name-${index}`}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Value</Label>
                        <Input
                          type="number"
                          value={card.value}
                          onChange={(e) => handleCardUpdate(index, { value: parseInt(e.target.value) || 0 })}
                          data-testid={`input-card-value-${index}`}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Suit</Label>
                        <Input
                          value={card.suit}
                          onChange={(e) => handleCardUpdate(index, { suit: e.target.value })}
                          data-testid={`input-card-suit-${index}`}
                        />
                      </div>
                      <div className="space-y-1 col-span-1">
                        <Label className="text-xs text-muted-foreground">Rules</Label>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="w-full"
                              onClick={() => setEditingCardIndex(index)}
                              data-testid={`button-edit-rules-${index}`}
                            >
                              <Edit className="h-4 w-4 mr-2" />
                              Edit Rules
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Edit Rules for {card.name}</DialogTitle>
                              <DialogDescription>
                                Describe the rules and special abilities for this card
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <Textarea
                                value={card.rulesDescription}
                                onChange={(e) => handleCardUpdate(index, { rulesDescription: e.target.value })}
                                placeholder="Enter rules description..."
                                rows={4}
                                data-testid={`textarea-rules-${index}`}
                              />
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rules" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Game Rules Reference
              </CardTitle>
              <CardDescription>
                Reference documentation for Embers game rules (read-only)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <pre className="whitespace-pre-wrap font-sans text-sm bg-muted p-4 rounded-lg">
                  {GAME_RULES}
                </pre>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Current Card Rules Summary</CardTitle>
              <CardDescription>
                Quick reference of all configured card rules
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {cards.map((card, index) => (
                  <div key={index} className="flex gap-4 p-3 rounded-lg bg-muted/50">
                    <div className="font-medium min-w-[120px]">
                      {card.name} ({card.value})
                    </div>
                    <div className="text-sm text-muted-foreground flex-1">
                      {card.rulesDescription || "No rules description"}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default AdminEmbersConfig;
