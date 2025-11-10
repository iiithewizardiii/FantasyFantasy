import { useAuth } from "@/lib/auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { WorldMapViewer } from "@/components/WorldMapViewer";
import { 
  Castle, 
  Swords, 
  Beer, 
  Waves, 
  Package, 
  Hammer,
  User,
  Shield,
  Check
} from "lucide-react";
import { type Image, type Location, type Character } from "@shared/schema";
import { useState } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function DashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isPortraitDialogOpen, setIsPortraitDialogOpen] = useState(false);
  const [isFactionPortraitDialogOpen, setIsFactionPortraitDialogOpen] = useState(false);
  const [isActiveKeepersDialogOpen, setIsActiveKeepersDialogOpen] = useState(false);

  // Fetch characters
  const { data: characters = [] } = useQuery<Character[]>({
    queryKey: ["/api/characters"],
  });

  // Get primary character (first one for now)
  const primaryCharacter = characters.find((c) => c.createdBy === user?.id) || characters[0];

  // Fetch all images once and cache them
  const { data: cachedImages = [] } = useQuery<Image[]>({
    queryKey: ["/api/images"],
  });

  // Filter map images from cache
  const mapImages = cachedImages.filter((img) => img.category === "map");
  const mapsLoading = false;

  // Fetch locations
  const { data: locations = [], isLoading: locationsLoading } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  // Filter Character images from cache
  const characterImages = cachedImages.filter((img) => img.category === "Character");

  // Filter Faction images from cache
  const factionImages = cachedImages.filter((img) => img.category === "Faction");

  // Fetch active keepers count
  const { data: activeKeepersData } = useQuery<{ count: number }>({
    queryKey: ["/api/auth/active-keepers"],
    refetchInterval: 60000, // Refetch every minute
  });

  const activeKeepersCount = activeKeepersData?.count;

  // Fetch active keepers details (admin only, only when dialog is open)
  const { data: activeKeepersDetails = [] } = useQuery<Array<{ id: number; username: string; lastActiveAt: string | null }>>({
    queryKey: ["/api/auth/active-keepers/details"],
    enabled: user?.role === "admin" && isActiveKeepersDialogOpen,
    refetchInterval: isActiveKeepersDialogOpen ? 60000 : false, // Refetch every minute if dialog open
  });

  // Mutation to update character portrait
  const updatePortraitMutation = useMutation({
    mutationFn: async ({ characterId, portrait }: { characterId: number; portrait: string }) => {
      const response = await apiRequest("PATCH", `/api/characters/${characterId}`, { portrait });
      return await response.json();
    },
    onSuccess: async () => {
      // Wait for refetch to complete before closing dialog
      await queryClient.refetchQueries({ queryKey: ["/api/characters"] });
      toast({
        title: "Portrait updated",
        description: "Your character portrait has been changed successfully.",
      });
      setIsPortraitDialogOpen(false);
    },
    onError: (error) => {
      console.error("Failed to update portrait:", error);
      toast({
        title: "Error",
        description: "Failed to update portrait. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Mutation to update user's faction portrait
  const updateFactionPortraitMutation = useMutation({
    mutationFn: async ({ factionPortrait }: { factionPortrait: string }) => {
      const response = await apiRequest("PATCH", "/api/auth/user/faction-portrait", { factionPortrait });
      return await response.json();
    },
    onSuccess: async () => {
      // Refetch session to get updated user data
      await queryClient.refetchQueries({ queryKey: ["/api/auth/session"] });
      toast({
        title: "Faction portrait updated",
        description: "Your faction portrait has been changed successfully.",
      });
      setIsFactionPortraitDialogOpen(false);
    },
    onError: (error) => {
      console.error("Failed to update faction portrait:", error);
      toast({
        title: "Error",
        description: "Failed to update faction portrait. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handlePortraitSelect = (imageData: string, imageName: string, imageId: number) => {
    if (primaryCharacter?.id) {
      // Debug: Log what we're sending
      console.log("=== PORTRAIT SELECTION DEBUG ===");
      console.log("Image name clicked:", imageName);
      console.log("Image ID clicked:", imageId);
      console.log("Image data length:", imageData.length);
      console.log("Image data prefix (first 100 chars):", imageData.substring(0, 100));
      console.log("Character ID being updated:", primaryCharacter.id);
      console.log("================================");
      
      updatePortraitMutation.mutate({ characterId: primaryCharacter.id, portrait: imageData });
    }
  };

  const handleFactionPortraitSelect = (imageData: string) => {
    updateFactionPortraitMutation.mutate({ factionPortrait: imageData });
  };

  const formatRelativeTime = (date: Date) => {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) {
      return `${diffInSeconds} second${diffInSeconds !== 1 ? 's' : ''} ago`;
    }
    
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
      return `${diffInMinutes} minute${diffInMinutes !== 1 ? 's' : ''} ago`;
    }
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours !== 1 ? 's' : ''} ago`;
    }
    
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} day${diffInDays !== 1 ? 's' : ''} ago`;
  };

  const currentMap = mapImages[0];
  const defaultPortrait = "https://images.unsplash.com/photo-1589656966895-2f33e7653819?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=200";

  return (
    <div className="space-y-6">
      {/* Sticky Stats Bar */}
      <div className="sticky top-0 z-20 bg-background/80 backdrop-blur-md border-b pb-4">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 items-center">
          {/* Gold */}
          <div className="text-center" data-testid="stat-gold">
            <p className="text-sm text-muted-foreground">Gold</p>
            <p className="text-2xl font-bold text-yellow-500">{user?.gold || 100}</p>
          </div>

          {/* Portrait */}
          <div className="flex flex-col items-center" data-testid="stat-portrait">
            <Dialog open={isPortraitDialogOpen} onOpenChange={setIsPortraitDialogOpen}>
              <DialogTrigger asChild>
                <button
                  className="w-16 h-16 rounded-lg border-2 border-primary overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all"
                  disabled={!primaryCharacter}
                  data-testid="button-change-portrait"
                >
                  {primaryCharacter?.portrait ? (
                    <img 
                      src={primaryCharacter.portrait} 
                      alt={primaryCharacter.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-primary/10 flex items-center justify-center">
                      <User className="h-8 w-8 text-primary" />
                    </div>
                  )}
                </button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[80vh]">
                <DialogHeader>
                  <DialogTitle>Change Portrait</DialogTitle>
                  <DialogDescription>
                    Select a new portrait for {primaryCharacter?.name || "your character"} from the Character images.
                  </DialogDescription>
                </DialogHeader>
                <ScrollArea className="h-[500px] pr-4">
                  {characterImages.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No character images available. Ask an admin to upload some!
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 md:grid-cols-4 gap-4">
                      {characterImages.map((image) => {
                        // Compare first 100 chars of base64 to avoid issues with full string comparison
                        const portraitPrefix = primaryCharacter?.portrait?.substring(0, 100) || "";
                        const imagePrefix = image.imageData.substring(0, 100);
                        const isSelected = portraitPrefix === imagePrefix && portraitPrefix.length > 0;
                        return (
                          <button
                            key={image.id}
                            onClick={() => handlePortraitSelect(image.imageData, image.name, image.id)}
                            className="relative aspect-square rounded-lg border-2 border-border overflow-hidden hover:border-primary transition-all group"
                            disabled={updatePortraitMutation.isPending}
                            data-testid={`image-select-${image.id}`}
                          >
                            <img
                              src={image.imageData}
                              alt={image.name}
                              className="w-full h-full object-cover"
                            />
                            {isSelected && (
                              <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                                <Check className="h-8 w-8 text-primary" data-testid="icon-current-portrait" />
                              </div>
                            )}
                            <div className="absolute inset-x-0 bottom-0 bg-black/70 p-2 text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity">
                              {image.name}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </ScrollArea>
              </DialogContent>
            </Dialog>
            <p className="text-xs text-muted-foreground mt-1">
              {primaryCharacter?.name || "No Character"}
            </p>
          </div>

          {/* Username / Level / XP */}
          <div className="text-center col-span-2 md:col-span-1" data-testid="stat-player">
            <p className="text-lg font-bold">{user?.username || "Player"}</p>
            <p className="text-sm text-muted-foreground">Level {user?.level || 1}</p>
            <div className="w-full bg-secondary/20 rounded-full h-2 mt-1">
              <div 
                className="bg-primary h-2 rounded-full transition-all" 
                style={{ width: `${Math.min(((user?.xp || 0) % 100), 100)}%` }}
                data-testid="xp-bar"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">{user?.xp || 0} XP</p>
          </div>

          {/* Faction */}
          <div className="flex flex-col items-center" data-testid="stat-faction">
            <Dialog open={isFactionPortraitDialogOpen} onOpenChange={setIsFactionPortraitDialogOpen}>
              <DialogTrigger asChild>
                <button
                  className="w-16 h-16 rounded-lg border-2 border-muted overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all"
                  data-testid="button-change-faction-portrait"
                >
                  {user?.factionPortrait ? (
                    <img 
                      src={user.factionPortrait} 
                      alt="Faction"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-muted/10 flex items-center justify-center">
                      <Shield className="h-8 w-8 text-muted-foreground" />
                    </div>
                  )}
                </button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Change Faction Portrait</DialogTitle>
                  <DialogDescription>
                    Select a new faction portrait from the Faction images.
                  </DialogDescription>
                </DialogHeader>
                <ScrollArea className="h-[400px] pr-4">
                  {factionImages.length === 0 ? (
                    <div className="text-center text-muted-foreground py-8">
                      No faction images available. Ask an admin to upload some!
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 md:grid-cols-4 gap-4">
                      {factionImages.map((image) => {
                        const factionPortraitPrefix = user?.factionPortrait?.substring(0, 100) || "";
                        const imagePrefix = image.imageData.substring(0, 100);
                        const isSelected = factionPortraitPrefix === imagePrefix && factionPortraitPrefix.length > 0;
                        return (
                          <button
                            key={image.id}
                            onClick={() => handleFactionPortraitSelect(image.imageData)}
                            className="relative aspect-square rounded-lg border-2 border-border overflow-hidden hover:border-primary transition-all group"
                            disabled={updateFactionPortraitMutation.isPending}
                            data-testid={`faction-image-select-${image.id}`}
                          >
                            <img
                              src={image.imageData}
                              alt={image.name}
                              className="w-full h-full object-cover"
                            />
                            {isSelected && (
                              <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                                <Check className="h-8 w-8 text-primary" data-testid="icon-current-faction-portrait" />
                              </div>
                            )}
                            <div className="absolute inset-x-0 bottom-0 bg-black/70 p-2 text-xs text-white opacity-0 group-hover:opacity-100 transition-opacity">
                              {image.name}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </ScrollArea>
              </DialogContent>
            </Dialog>
            <p className="text-xs text-muted-foreground mt-1">
              {primaryCharacter?.faction || "Unaffiliated"}
            </p>
          </div>

          {/* Element */}
          <div className="text-center" data-testid="stat-element">
            <p className="text-sm text-muted-foreground">Element</p>
            <p className="text-2xl font-bold text-blue-500">{user?.element || 100}</p>
          </div>
        </div>
      </div>

      {/* Main Dashboard Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-[280px_1fr_320px] gap-6">
        {/* Left Sidebar - Navigation */}
        <aside className="space-y-3">
          <Button 
            variant="outline" 
            className="w-full justify-start h-auto py-4"
            data-testid="nav-stronghold"
            asChild
          >
            <Link href="/stronghold">
              <Castle className="mr-3 h-5 w-5" />
              <span className="text-lg">Stronghold</span>
            </Link>
          </Button>
          
          <Button 
            variant="outline" 
            className="w-full justify-start h-auto py-4"
            data-testid="nav-rpg"
            asChild
          >
            <Link href="/ai-rpg">
              <Swords className="mr-3 h-5 w-5" />
              <span className="text-lg">RPG</span>
            </Link>
          </Button>

          <Button 
            variant="outline" 
            className="w-full justify-start h-auto py-4"
            data-testid="nav-tavern"
            asChild
          >
            <Link href="/tavern-games">
              <Beer className="mr-3 h-5 w-5" />
              <span className="text-lg">Tavern Games</span>
            </Link>
          </Button>

          <Button 
            variant="outline" 
            className="w-full justify-start h-auto py-4"
            data-testid="nav-pool"
            asChild
          >
            <Link href="/pool">
              <Waves className="mr-3 h-5 w-5" />
              <span className="text-lg">The Pool</span>
            </Link>
          </Button>
        </aside>

        {/* Main Content - Tabbed Area */}
        <main>
          <Tabs defaultValue="world-map" className="w-full">
            <TabsList className="w-full" data-testid="tabs-main">
              <TabsTrigger value="world-map" className="flex-1" data-testid="tab-world-map">
                World Map
              </TabsTrigger>
              <TabsTrigger value="fantasy" className="flex-1" data-testid="tab-fantasy">
                Fantasy
              </TabsTrigger>
            </TabsList>

            <TabsContent value="world-map" className="mt-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>World Map</CardTitle>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span className="font-semibold">Active Keepers:</span>
                      {user?.role === "admin" ? (
                        <Dialog open={isActiveKeepersDialogOpen} onOpenChange={setIsActiveKeepersDialogOpen}>
                          <DialogTrigger asChild>
                            <button 
                              className="text-foreground font-bold hover:text-primary cursor-pointer transition-colors"
                              data-testid="button-active-keepers"
                            >
                              {activeKeepersCount ?? '...'}
                            </button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Active Keepers</DialogTitle>
                              <DialogDescription>
                                Users active within the last 30 minutes
                              </DialogDescription>
                            </DialogHeader>
                            <ScrollArea className="h-[400px] pr-4">
                              <div className="space-y-2">
                                {activeKeepersDetails.length === 0 ? (
                                  <p className="text-sm text-muted-foreground text-center py-8">
                                    No active keepers
                                  </p>
                                ) : (
                                  activeKeepersDetails.map((keeper) => (
                                    <div 
                                      key={keeper.id}
                                      className="flex items-center justify-between p-3 rounded-lg border"
                                      data-testid={`keeper-${keeper.username}`}
                                    >
                                      <span className="font-medium">{keeper.username}</span>
                                      <span className="text-sm text-muted-foreground">
                                        {keeper.lastActiveAt 
                                          ? formatRelativeTime(new Date(keeper.lastActiveAt))
                                          : 'Never'
                                        }
                                      </span>
                                    </div>
                                  ))
                                )}
                              </div>
                            </ScrollArea>
                          </DialogContent>
                        </Dialog>
                      ) : (
                        <span className="text-foreground font-bold" data-testid="text-active-keepers">
                          {activeKeepersCount ?? '...'}
                        </span>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {mapsLoading || locationsLoading ? (
                    <div className="h-96 flex items-center justify-center">
                      <p className="text-muted-foreground">Loading map...</p>
                    </div>
                  ) : currentMap ? (
                    <WorldMapViewer 
                      map={currentMap} 
                      locations={locations}
                    />
                  ) : (
                    <div className="h-96 flex items-center justify-center border-2 border-dashed rounded-lg">
                      <p className="text-muted-foreground">No map available yet</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="fantasy" className="mt-6">
              <Card className="h-[500px]">
                <CardContent className="flex items-center justify-center h-full">
                  <div className="text-center space-y-2">
                    <p className="text-2xl font-bold text-muted-foreground">
                      Fantasy Tab: Coming Soon
                    </p>
                    <p className="text-sm text-muted-foreground">
                      (the fantasy sports)
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>

        {/* Right Sidebar - Collections & Forge */}
        <aside className="space-y-4">
          {/* Collection Cards */}
          <Card data-testid="card-collection-1">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Package className="h-4 w-4" />
                Collection
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Your collected items will appear here
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-collection-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Package className="h-4 w-4" />
                Collection
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Your collected items will appear here
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-collection-3">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Package className="h-4 w-4" />
                Collection
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Your collected items will appear here
              </p>
            </CardContent>
          </Card>

          {/* The Forge */}
          <Card data-testid="card-forge">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Hammer className="h-4 w-4" />
                The Forge
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Craft and upgrade your gear
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
