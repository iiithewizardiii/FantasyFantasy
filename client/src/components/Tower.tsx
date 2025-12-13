import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import type { Character, TowerRun, TowerLevel, TowerSettings, Npc, Image as RpgImage } from "@shared/schema";
import { 
  Swords, 
  Compass, 
  ArrowUp, 
  DoorOpen, 
  Heart, 
  Shield, 
  Sword, 
  Trophy,
  Skull,
  Loader2,
  Building2,
  Star,
  Scroll,
  ChevronUp,
  ChevronDown,
  LogIn
} from "lucide-react";

interface TowerProps {
  character: Character;
}

export function Tower({ character }: TowerProps) {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [showMathLog, setShowMathLog] = useState(false);

  const { data: settings } = useQuery<TowerSettings>({
    queryKey: ["/api/tower/settings"],
  });

  const { data: activeRun, isLoading: loadingRun } = useQuery<TowerRun | null>({
    queryKey: ["/api/tower/runs/active"],
    enabled: isAuthenticated,
  });

  const { data: currentLevel } = useQuery<TowerLevel>({
    queryKey: [`/api/tower/levels/${activeRun?.currentLevel}`],
    enabled: isAuthenticated && !!activeRun?.currentLevel,
  });

  const { data: npc } = useQuery<Npc>({
    queryKey: [`/api/npcs/${currentLevel?.npcId}`],
    enabled: isAuthenticated && !!currentLevel?.npcId,
  });

  const { data: images = [] } = useQuery<RpgImage[]>({
    queryKey: ["/api/images"],
  });

  const towerImage = images.find(img => img.id === settings?.towerImageId);

  const startRunMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/tower/runs", {
        characterId: character.id,
        currentHp: character.currentHp,
        maxHp: character.maxHp,
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tower/runs/active"] });
      toast({ title: "Tower Run Started!", description: "Begin your ascent!" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Failed to start", 
        description: error.message || "Could not start tower run",
        variant: "destructive" 
      });
    },
  });

  const exploreMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/tower/runs/${activeRun!.id}/explore`);
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/tower/runs/active"] });
      toast({ 
        title: "Explored!", 
        description: `Found +${data.result.amount} ${data.result.stat.toUpperCase()}` 
      });
    },
    onError: (error: any) => {
      toast({ 
        title: "Exploration failed", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const battleMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/tower/runs/${activeRun!.id}/battle`);
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/tower/runs/active"] });
      if (data.result.victory) {
        toast({ 
          title: "Victory!", 
          description: `Healed ${data.result.healAmount} HP, gained ${data.result.influenceGain} Influence` 
        });
      } else {
        toast({ 
          title: "Defeated!", 
          description: "Your tower run has ended.",
          variant: "destructive" 
        });
      }
    },
    onError: (error: any) => {
      toast({ 
        title: "Battle failed", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const ascendMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/tower/runs/${activeRun!.id}/ascend`);
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/tower/runs/active"] });
      if (data.victory) {
        toast({ title: "Victory!", description: "You have conquered The Tower!" });
      } else {
        toast({ title: "Ascended!", description: `Now on level ${data.run.currentLevel}` });
      }
    },
    onError: (error: any) => {
      toast({ 
        title: "Ascension failed", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const exitMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/tower/runs/${activeRun!.id}/end`, {
        status: 'exit'
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tower/runs/active"] });
      toast({ title: "Exited Tower", description: "You have safely exited the tower." });
    },
    onError: (error: any) => {
      toast({ 
        title: "Exit failed", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const isLoading = exploreMutation.isPending || battleMutation.isPending || 
                    ascendMutation.isPending || exitMutation.isPending;

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Card className="relative overflow-hidden">
        <CardContent className="flex flex-col items-center justify-center py-16 relative z-10">
          <Building2 className="h-24 w-24 text-muted-foreground mb-4" />
          <h2 className="text-4xl font-bold font-medieval text-primary mb-2">The Tower</h2>
          <p className="text-muted-foreground mb-6 text-center max-w-md">
            Sign in to begin your ascent through 100 levels of danger and adventure.
          </p>
          <Link href="/auth">
            <Button size="lg" data-testid="button-login-tower">
              <LogIn className="h-5 w-5 mr-2" />
              Sign In to Play
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (loadingRun) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!activeRun || activeRun.status !== 'active') {
    return <TowerStartScreen character={character} onStart={() => startRunMutation.mutate()} isStarting={startRunMutation.isPending} />;
  }

  const hpPercent = (activeRun.currentHp / activeRun.maxHp) * 100;
  const mathLog = (activeRun.mathLog as Array<{ timestamp: number; action: string; details: string }>) || [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        <Card className="col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <img 
                src={character.portrait || '/placeholder-portrait.png'} 
                alt={character.name}
                className="w-12 h-12 rounded-full object-cover border-2 border-primary"
              />
              <div>
                <div className="font-medieval">{character.name}</div>
                <div className="text-sm text-muted-foreground">Level {character.level}</div>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-1">
                  <Heart className="h-4 w-4 text-red-500" />
                  HP
                </span>
                <span data-testid="text-tower-hp">{activeRun.currentHp} / {activeRun.maxHp}</span>
              </div>
              <Progress value={hpPercent} className="h-2" />
            </div>

            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex items-center gap-2 bg-muted/50 p-2 rounded">
                <Sword className="h-4 w-4 text-orange-500" />
                <div>
                  <div className="text-muted-foreground text-xs">AF</div>
                  <div className="font-bold" data-testid="text-tower-af">{activeRun.af}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-muted/50 p-2 rounded">
                <Shield className="h-4 w-4 text-blue-500" />
                <div>
                  <div className="text-muted-foreground text-xs">DF</div>
                  <div className="font-bold" data-testid="text-tower-df">{activeRun.df}</div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-muted/50 p-2 rounded text-sm">
              <Star className="h-4 w-4 text-yellow-500" />
              <div>
                <div className="text-muted-foreground text-xs">Influence</div>
                <div className="font-bold" data-testid="text-tower-influence">{activeRun.influence}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-1 relative overflow-hidden">
          {towerImage?.imageData && (
            <div 
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage: `url(${towerImage.imageData})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            />
          )}
          <CardContent className="flex flex-col items-center justify-center h-full relative z-10 pt-6">
            <Building2 className="h-16 w-16 text-primary mb-2" />
            <div className="text-6xl font-bold font-medieval text-primary" data-testid="text-tower-level">
              {activeRun.currentLevel}
            </div>
            <div className="text-muted-foreground">of 100</div>
            {currentLevel?.name && (
              <div className="text-lg font-medieval mt-2">{currentLevel.name}</div>
            )}
            {npc && (
              <Badge variant="destructive" className="mt-2">
                <Skull className="h-3 w-3 mr-1" />
                {npc.name}
              </Badge>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => exitMutation.mutate()}
              disabled={isLoading}
              data-testid="button-exit-tower"
            >
              <DoorOpen className="h-4 w-4 mr-2" />
              Exit Tower
            </Button>
          </CardContent>
        </Card>
      </div>

      {npc && (
        <Card className="border-destructive">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <Skull className="h-5 w-5 text-destructive" />
                Enemy: {npc.name}
              </CardTitle>
              <Badge variant="outline">Level {npc.level}</Badge>
            </div>
            <CardDescription>{npc.class} • {npc.race}</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-4">
            {npc.portrait && (
              <img 
                src={npc.portrait} 
                alt={npc.name}
                className="w-16 h-16 rounded-full object-cover border-2 border-destructive"
              />
            )}
            <div className="grid grid-cols-3 gap-2 flex-1 text-sm">
              <div className="bg-muted/50 p-2 rounded text-center">
                <div className="text-muted-foreground text-xs">HP</div>
                <div className="font-bold">{npc.currentHp}</div>
              </div>
              <div className="bg-muted/50 p-2 rounded text-center">
                <div className="text-muted-foreground text-xs">AF</div>
                <div className="font-bold">{currentLevel?.statAmount || 10}</div>
              </div>
              <div className="bg-muted/50 p-2 rounded text-center">
                <div className="text-muted-foreground text-xs">DF</div>
                <div className="font-bold">{Math.floor((currentLevel?.statAmount || 10) / 2)}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-3 gap-4">
            <Button
              size="lg"
              variant="secondary"
              className="h-24 flex-col"
              onClick={() => exploreMutation.mutate()}
              disabled={isLoading}
              data-testid="button-explore"
            >
              {exploreMutation.isPending ? (
                <Loader2 className="h-8 w-8 mb-2 animate-spin" />
              ) : (
                <Compass className="h-8 w-8 mb-2" />
              )}
              <span>Explore</span>
              <span className="text-xs text-muted-foreground">Find stat boost</span>
            </Button>

            <Button
              size="lg"
              variant="destructive"
              className="h-24 flex-col"
              onClick={() => battleMutation.mutate()}
              disabled={isLoading || !npc}
              data-testid="button-battle"
            >
              {battleMutation.isPending ? (
                <Loader2 className="h-8 w-8 mb-2 animate-spin" />
              ) : (
                <Swords className="h-8 w-8 mb-2" />
              )}
              <span>Battle</span>
              <span className="text-xs">{npc ? npc.name : 'No enemy'}</span>
            </Button>

            <Button
              size="lg"
              variant="default"
              className="h-24 flex-col"
              onClick={() => ascendMutation.mutate()}
              disabled={isLoading || activeRun.currentLevel >= 100}
              data-testid="button-ascend"
            >
              {ascendMutation.isPending ? (
                <Loader2 className="h-8 w-8 mb-2 animate-spin" />
              ) : (
                <ArrowUp className="h-8 w-8 mb-2" />
              )}
              <span>Ascend</span>
              <span className="text-xs text-muted-foreground">Next level</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2 cursor-pointer" onClick={() => setShowMathLog(!showMathLog)}>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Scroll className="h-5 w-5" />
              Battle Log
            </CardTitle>
            {showMathLog ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
          </div>
        </CardHeader>
        {showMathLog && (
          <CardContent>
            <ScrollArea className="h-48">
              {mathLog.length === 0 ? (
                <p className="text-muted-foreground text-sm">No actions yet</p>
              ) : (
                <div className="space-y-1">
                  {[...mathLog].reverse().map((entry, idx) => (
                    <div key={idx} className="text-sm p-2 bg-muted/50 rounded">
                      <Badge variant="outline" className="mr-2 text-xs">
                        {entry.action}
                      </Badge>
                      {entry.details}
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        )}
      </Card>
    </div>
  );
}

interface TowerStartScreenProps {
  character: Character;
  onStart: () => void;
  isStarting: boolean;
}

function TowerStartScreen({ character, onStart, isStarting }: TowerStartScreenProps) {
  const { data: settings } = useQuery<TowerSettings>({
    queryKey: ["/api/tower/settings"],
  });

  const { data: images = [] } = useQuery<RpgImage[]>({
    queryKey: ["/api/images"],
  });

  const towerImage = images.find(img => img.id === settings?.towerImageId);

  return (
    <Card className="relative overflow-hidden">
      {towerImage?.imageData && (
        <div 
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `url(${towerImage.imageData})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      )}
      <CardContent className="flex flex-col items-center justify-center py-16 relative z-10">
        <Building2 className="h-24 w-24 text-primary mb-4" />
        <h2 className="text-4xl font-bold font-medieval text-primary mb-2">The Tower</h2>
        <p className="text-muted-foreground mb-6 text-center max-w-md">
          Ascend 100 levels of increasing danger. Explore for stat boosts, 
          battle enemies for influence, and try to reach the top!
        </p>

        <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
          <div className="bg-muted/50 p-3 rounded text-center">
            <div className="text-muted-foreground">Starting AF</div>
            <div className="font-bold text-lg">{settings?.defaultAf || 10}</div>
          </div>
          <div className="bg-muted/50 p-3 rounded text-center">
            <div className="text-muted-foreground">Starting DF</div>
            <div className="font-bold text-lg">{settings?.defaultDf || 5}</div>
          </div>
        </div>

        <div className="flex items-center gap-4 mb-6">
          <img 
            src={character.portrait || '/placeholder-portrait.png'} 
            alt={character.name}
            className="w-12 h-12 rounded-full object-cover border-2 border-primary"
          />
          <div>
            <div className="font-bold">{character.name}</div>
            <div className="text-sm text-muted-foreground">
              HP: {character.currentHp}/{character.maxHp}
            </div>
          </div>
        </div>

        <Button
          size="lg"
          onClick={onStart}
          disabled={isStarting}
          data-testid="button-start-tower"
        >
          {isStarting ? (
            <Loader2 className="h-5 w-5 mr-2 animate-spin" />
          ) : (
            <Building2 className="h-5 w-5 mr-2" />
          )}
          Begin Ascent
        </Button>
      </CardContent>
    </Card>
  );
}
