import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sparkles, Save, ImageIcon, Upload, Edit, Eye, RefreshCw } from "lucide-react";
import type { ChaseConfig, ChaseRuneConfig, Image } from "@shared/schema";

const RUNE_CATEGORIES = ['pursuit', 'evasion', 'elemental', 'agent'] as const;

const getCategoryColor = (category: string) => {
  switch (category) {
    case 'pursuit': return 'bg-green-500/20 text-green-400 border-green-500';
    case 'evasion': return 'bg-red-500/20 text-red-400 border-red-500';
    case 'elemental': return 'bg-blue-500/20 text-blue-400 border-blue-500';
    case 'agent': return 'bg-purple-500/20 text-purple-400 border-purple-500';
    default: return 'bg-gray-500/20 text-gray-400 border-gray-500';
  }
};

const DEFAULT_RUNES: ChaseRuneConfig[] = [
  { name: "Fehu's Horn", symbol: "ᚠ", category: 'pursuit', description: "The Prize", rulesDescription: "Pursuit rune. Two Pursuit runes = Capture (instant win)." },
  { name: "Wunjo's Embrace", symbol: "ᚹ", category: 'pursuit', description: "Closing In", rulesDescription: "Pursuit rune. Two Pursuit runes = Capture (instant win)." },
  { name: "Gebo's Gift", symbol: "ᚷ", category: 'pursuit', description: "Opportunity", rulesDescription: "Pursuit rune. Two Pursuit runes = Capture (instant win)." },
  { name: "Sowilo's Sun", symbol: "ᛋ", category: 'pursuit', description: "Clarity", rulesDescription: "Pursuit rune. Two Pursuit runes = Capture (instant win)." },
  { name: "Berkano's Growth", symbol: "ᛒ", category: 'pursuit', description: "Binding", rulesDescription: "Pursuit rune. Two Pursuit runes = Capture (instant win)." },
  { name: "Jera's Harvest", symbol: "ᛃ", category: 'pursuit', description: "Patience Rewarded", rulesDescription: "Pursuit rune. Two Pursuit runes = Capture (instant win)." },
  { name: "Ansuz's Whisper", symbol: "ᚫ", category: 'pursuit', description: "Insight", rulesDescription: "Pursuit rune. Two Pursuit runes = Capture (instant win)." },
  { name: "Ehwaz's Steed", symbol: "ᛖ", category: 'pursuit', description: "Swiftness", rulesDescription: "Pursuit rune. Two Pursuit runes = Capture (instant win)." },
  { name: "Hagalaz's Fury", symbol: "ᚺ", category: 'evasion', description: "Magical Storm", rulesDescription: "Evasion rune. Two Evasion runes = Escape (instant loss)." },
  { name: "Thurisaz's Thorn", symbol: "ᚦ", category: 'evasion', description: "Counter-Attack", rulesDescription: "Evasion rune. Two Evasion runes = Escape (instant loss)." },
  { name: "Nauthiz's Need", symbol: "ᚾ", category: 'evasion', description: "Exhaustion", rulesDescription: "Evasion rune. Two Evasion runes = Escape (instant loss)." },
  { name: "Isa's Ice", symbol: "ᛁ", category: 'evasion', description: "Illusion", rulesDescription: "Evasion rune. Two Evasion runes = Escape (instant loss)." },
  { name: "Dragon's Heart", symbol: "🐉", category: 'elemental', description: "The Quarry", rulesDescription: "Elemental rune representing the dragon being hunted." },
  { name: "Kraken's Coil", symbol: "🦑", category: 'elemental', description: "Over the Sea", rulesDescription: "Elemental rune representing pursuit across the ocean." },
  { name: "Gryphon's Wing", symbol: "🦅", category: 'elemental', description: "Into the Sky", rulesDescription: "Elemental rune representing aerial pursuit." },
  { name: "Golem's Fist", symbol: "🗿", category: 'elemental', description: "Through the Mountains", rulesDescription: "Elemental rune representing pursuit through rocky terrain." },
  { name: "The Wizard's Eye", symbol: "🔮", category: 'agent', description: "Focus", rulesDescription: "Agent rune representing magical focus and tracking." },
  { name: "The Warrior's Shield", symbol: "🛡️", category: 'agent', description: "Magical Ward", rulesDescription: "Agent rune representing defensive magic." },
  { name: "The Elf's Arrow", symbol: "🏹", category: 'agent', description: "Seeking Spell", rulesDescription: "Agent rune representing a targeting spell." },
  { name: "The Rogue's Coin", symbol: "🪙", category: 'agent', description: "A Cunning Ploy", rulesDescription: "Agent rune representing trickery and misdirection." },
];

const GAME_RULES = `
## Chase - Game Rules

### Overview
Chase is a rune-based dice game where you track and capture a cunning dragon using magical runes. Two 20-sided dice (d20) are rolled, each corresponding to one of 20 magical runes.

### The Casting (First Roll)
Place your Ante Bet and roll to begin. The first roll determines your Trail or triggers an instant outcome:
- **Capture** (2 Pursuit runes): Instant win! 1:1 payout
- **Escape** (2 Evasion runes): Instant loss. Ante forfeited.
- **Trail Established** (any other combo): Your target to match

### The Chase
After the Trail is established:
1. **Focus Bet** (Optional): Place a 0% house edge bet on matching your exact Trail
2. **Roll** to try matching your Trail runes
3. Keep rolling until you match the Trail or Trail Goes Cold

### Outcomes
- **Cornered!**: Match your Trail = Win (Ante 1:1 + Focus Bet at true odds)
- **Trail Goes Cold**: One Pursuit + One Evasion = Loss (all bets forfeited)
- **Continue**: Any other roll = Keep chasing

### Rune Categories (20 total)
- **Pursuit (8)**: Green runes representing the hunter's magic
- **Evasion (4)**: Red runes representing the dragon's counter-magic
- **Elemental (4)**: Blue runes representing terrain/environment
- **Agent (4)**: Purple runes representing magical entities

### Focus Bet Payouts (True Odds)
- Non-matching Trail (e.g., Dragon + Wizard): 32:1
- Matching Trail (e.g., Dragon + Dragon): 64:1
`;

export function AdminChaseConfig() {
  const { toast } = useToast();
  const [runes, setRunes] = useState<ChaseRuneConfig[]>(DEFAULT_RUNES);
  const [tableImageId, setTableImageId] = useState<number | null>(null);
  const [imagePickerOpen, setImagePickerOpen] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [newImageName, setNewImageName] = useState("");
  const [newImageData, setNewImageData] = useState("");
  const [hasChanges, setHasChanges] = useState(false);

  const { data: config, isLoading } = useQuery<ChaseConfig>({
    queryKey: ['/api/chase/config'],
  });

  const { data: images = [] } = useQuery<Image[]>({
    queryKey: ['/api/images'],
  });

  useEffect(() => {
    if (config) {
      if (config.runes && Array.isArray(config.runes) && config.runes.length > 0) {
        setRunes(config.runes);
      }
      if (config.tableImageId) {
        setTableImageId(config.tableImageId);
      }
    }
  }, [config]);

  const updateConfigMutation = useMutation({
    mutationFn: async (data: { tableImageId: number | null; runes: ChaseRuneConfig[] }) => {
      return apiRequest("PUT", "/api/chase/config", data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['/api/chase/config'] });
      toast({ title: "Success", description: "Chase configuration saved" });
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
        description: "Chase table background",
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
    updateConfigMutation.mutate({ tableImageId, runes });
  };

  const handleRuneUpdate = (index: number, updates: Partial<ChaseRuneConfig>) => {
    const newRunes = [...runes];
    newRunes[index] = { ...newRunes[index], ...updates };
    setRunes(newRunes);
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
    setRunes(DEFAULT_RUNES);
    setHasChanges(true);
    toast({ title: "Reset", description: "Runes reset to defaults. Save to apply changes." });
  };

  const selectedImage = images.find(img => img.id === tableImageId);

  const runesByCategory = {
    pursuit: runes.filter(r => r.category === 'pursuit'),
    evasion: runes.filter(r => r.category === 'evasion'),
    elemental: runes.filter(r => r.category === 'elemental'),
    agent: runes.filter(r => r.category === 'agent'),
  };

  if (isLoading) {
    return <div className="p-6">Loading Chase configuration...</div>;
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
            <Sparkles className="h-8 w-8 text-purple-500" />
            Chase Configuration
          </h1>
          <p className="text-muted-foreground">
            Configure the Chase tavern game table and rune settings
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
          <TabsTrigger value="runes" data-testid="tab-runes">Rune Configuration</TabsTrigger>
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
                Set the wooden tavern table background for the Chase game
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
                        Upload a new image for the Chase table background
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="imageName">Image Name</Label>
                        <Input
                          id="imageName"
                          value={newImageName}
                          onChange={(e) => setNewImageName(e.target.value)}
                          placeholder="Chase Table Background"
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

        <TabsContent value="runes" className="space-y-6">
          {RUNE_CATEGORIES.map((category) => (
            <Card key={category}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 capitalize">
                  <Badge className={getCategoryColor(category)}>{category}</Badge>
                  Runes ({runesByCategory[category].length})
                </CardTitle>
                <CardDescription>
                  {category === 'pursuit' && "Green runes representing the hunter's magic. Two Pursuit runes = Capture (instant win)."}
                  {category === 'evasion' && "Red runes representing the dragon's counter-magic. Two Evasion runes = Escape (instant loss)."}
                  {category === 'elemental' && "Blue runes representing terrain and environment."}
                  {category === 'agent' && "Purple runes representing magical entities and abilities."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3">
                  {runes.map((rune, index) => {
                    if (rune.category !== category) return null;
                    return (
                      <div 
                        key={index}
                        className="flex items-center gap-4 p-3 rounded-lg border bg-card"
                        data-testid={`rune-row-${index}`}
                      >
                        <div className="text-3xl w-12 text-center">{rune.symbol}</div>
                        <div className="flex-1 grid grid-cols-3 gap-4">
                          <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">Name</Label>
                            <Input
                              value={rune.name}
                              onChange={(e) => handleRuneUpdate(index, { name: e.target.value })}
                              className="font-medium"
                              data-testid={`input-rune-name-${index}`}
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">Symbol</Label>
                            <Input
                              value={rune.symbol}
                              onChange={(e) => handleRuneUpdate(index, { symbol: e.target.value })}
                              data-testid={`input-rune-symbol-${index}`}
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">Description</Label>
                            <Input
                              value={rune.description}
                              onChange={(e) => handleRuneUpdate(index, { description: e.target.value })}
                              data-testid={`input-rune-description-${index}`}
                            />
                          </div>
                        </div>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="outline" size="sm" data-testid={`button-edit-rules-${index}`}>
                              <Edit className="h-4 w-4 mr-2" />
                              Rules
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Edit Rules for {rune.name}</DialogTitle>
                              <DialogDescription>
                                Describe the rules and mechanics for this rune
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div className="space-y-2">
                                <Label>Category</Label>
                                <Select
                                  value={rune.category}
                                  onValueChange={(value: 'pursuit' | 'evasion' | 'elemental' | 'agent') => 
                                    handleRuneUpdate(index, { category: value })
                                  }
                                >
                                  <SelectTrigger data-testid={`select-category-${index}`}>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {RUNE_CATEGORIES.map((cat) => (
                                      <SelectItem key={cat} value={cat}>
                                        <span className="capitalize">{cat}</span>
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-2">
                                <Label>Rules Description</Label>
                                <Textarea
                                  value={rune.rulesDescription}
                                  onChange={(e) => handleRuneUpdate(index, { rulesDescription: e.target.value })}
                                  placeholder="Enter rules description..."
                                  rows={4}
                                  data-testid={`textarea-rules-${index}`}
                                />
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="rules" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Game Rules Reference
              </CardTitle>
              <CardDescription>
                Reference documentation for Chase game rules (read-only)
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
              <CardTitle>Current Rune Rules Summary</CardTitle>
              <CardDescription>
                Quick reference of all configured rune rules organized by category
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {RUNE_CATEGORIES.map((category) => (
                  <div key={category}>
                    <h3 className="font-semibold capitalize mb-2 flex items-center gap-2">
                      <Badge className={getCategoryColor(category)}>{category}</Badge>
                    </h3>
                    <div className="space-y-2">
                      {runes.filter(r => r.category === category).map((rune, i) => (
                        <div key={i} className="flex gap-4 p-2 rounded-lg bg-muted/50">
                          <div className="text-xl w-8">{rune.symbol}</div>
                          <div className="font-medium min-w-[150px]">{rune.name}</div>
                          <div className="text-sm text-muted-foreground flex-1">
                            {rune.rulesDescription || "No rules description"}
                          </div>
                        </div>
                      ))}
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

export default AdminChaseConfig;
