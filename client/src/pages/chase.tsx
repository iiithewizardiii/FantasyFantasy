import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { Sparkles, ArrowLeft, Coins, Settings } from "lucide-react";
import { Link } from "wouter";
import type { User } from "@shared/schema";

type Rune = {
  name: string;
  symbol: string;
  category: 'pursuit' | 'evasion' | 'elemental' | 'agent';
  description: string;
};

type GameState = 'betting' | 'bet-placed' | 'trail-established' | 'chasing' | 'resolved';

export default function ChasePage() {
  const { toast } = useToast();
  const { isAdmin } = useAuth();
  const urlParams = new URLSearchParams(window.location.search);
  const userIdParam = urlParams.get('userId');
  const userId = parseInt(userIdParam || '0');
  
  const [gameState, setGameState] = useState<GameState>('betting');
  const [anteBet, setAnteBet] = useState<number>(10);
  const [focusBet, setFocusBet] = useState<number>(0);
  const [focusBetPlaced, setFocusBetPlaced] = useState<boolean>(false);
  const [trail, setTrail] = useState<[Rune, Rune] | null>(null);
  const [lastRoll, setLastRoll] = useState<[Rune, Rune] | null>(null);
  const [outcome, setOutcome] = useState<string>('');
  const [payout, setPayout] = useState<number>(0);
  const [message, setMessage] = useState<string>('');
  const [rollHistory, setRollHistory] = useState<[Rune, Rune][]>([]);
  const [rollCount, setRollCount] = useState<number>(0);

  const { data: user, isLoading: loadingUser } = useQuery<User>({
    queryKey: [`/api/users/${userId}`],
    enabled: !!userId && userId > 0,
  });

  const placeBetMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/chase/bet', { anteBet, userId });
      return await res.json();
    },
    onSuccess: () => {
      setGameState('bet-placed');
      queryClient.invalidateQueries({ queryKey: [`/api/users/${userId}`] });
      toast({
        title: "Bet Placed",
        description: `Ante bet of ${anteBet} gold placed. Roll to begin!`
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to place bet",
        variant: "destructive"
      });
    }
  });

  const startGameMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/chase/start', { userId });
      return await res.json();
    },
    onSuccess: (data: any) => {
      setLastRoll([data.rune1, data.rune2]);
      setMessage(data.message);
      setRollHistory([[data.rune1, data.rune2]]);
      setRollCount(1);
      
      if (data.outcome === 'capture') {
        setOutcome('win');
        setPayout(data.payout);
        setGameState('resolved');
      } else if (data.outcome === 'escape') {
        setOutcome('loss');
        setPayout(0);
        setGameState('resolved');
      } else if (data.outcome === 'trail') {
        setTrail([data.rune1, data.rune2]);
        setGameState('trail-established');
      }
      
      queryClient.invalidateQueries({ queryKey: [`/api/users/${userId}`] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to start game",
        variant: "destructive"
      });
    }
  });

  const focusBetMutation = useMutation({
    mutationFn: async (focusAmount: number) => {
      const res = await apiRequest('POST', '/api/chase/focus-bet', { focusBet: focusAmount, userId });
      return await res.json();
    },
    onSuccess: () => {
      setFocusBetPlaced(true);
      setGameState('chasing');
      queryClient.invalidateQueries({ queryKey: [`/api/users/${userId}`] });
      toast({
        title: "Focus Bet Placed",
        description: `You placed a Focus Bet of ${focusBet} gold`
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to place Focus Bet",
        variant: "destructive"
      });
    }
  });

  const rollMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/chase/roll', {
        userId
      });
      return await res.json();
    },
    onSuccess: (data: any) => {
      setLastRoll([data.rune1, data.rune2]);
      setMessage(data.message);
      setRollHistory(prev => [...prev, [data.rune1, data.rune2]]);
      setRollCount(prev => prev + 1);
      
      if (data.outcome === 'cornered') {
        setOutcome('win');
        setPayout(data.payout);
        setGameState('resolved');
      } else if (data.outcome === 'trail-cold') {
        setOutcome('loss');
        setPayout(0);
        setGameState('resolved');
      }
      
      queryClient.invalidateQueries({ queryKey: [`/api/users/${userId}`] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to roll",
        variant: "destructive"
      });
    }
  });

  const handlePlaceBet = () => {
    if (!user) {
      toast({
        title: "Error",
        description: "User not found",
        variant: "destructive"
      });
      return;
    }
    if (user.gold < anteBet) {
      toast({
        title: "Insufficient Gold",
        description: `You only have ${user.gold} gold. Lower your bet.`,
        variant: "destructive"
      });
      return;
    }
    placeBetMutation.mutate();
  };

  const handleFirstRoll = () => {
    startGameMutation.mutate();
  };

  const handlePlaceFocusBet = () => {
    if (focusBet <= 0) {
      toast({
        title: "Invalid Bet",
        description: "Focus bet must be greater than 0",
        variant: "destructive"
      });
      return;
    }
    if (!user || user.gold < focusBet) {
      toast({
        title: "Insufficient Gold",
        description: `You only have ${user?.gold || 0} gold`,
        variant: "destructive"
      });
      return;
    }
    focusBetMutation.mutate(focusBet);
  };

  const handleSkipFocusBet = () => {
    setGameState('chasing');
  };

  const handleRoll = () => {
    rollMutation.mutate();
  };

  const handleNewGame = () => {
    setGameState('betting');
    setTrail(null);
    setLastRoll(null);
    setOutcome('');
    setPayout(0);
    setMessage('');
    setFocusBet(0);
    setFocusBetPlaced(false);
    setRollHistory([]);
    setRollCount(0);
  };

  const getRuneColor = (category: string) => {
    switch (category) {
      case 'pursuit': return 'text-green-600 dark:text-green-400';
      case 'evasion': return 'text-red-600 dark:text-red-400';
      case 'elemental': return 'text-blue-600 dark:text-blue-400';
      case 'agent': return 'text-purple-600 dark:text-purple-400';
      default: return '';
    }
  };

  if (!userId || loadingUser || !user) {
    return (
      <div className="container mx-auto p-6">
        <div className="mb-6">
          <Link href="/tavern-games">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Tavern Games
            </Button>
          </Link>
        </div>
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground">
              {loadingUser ? "Loading user..." : "Please select a user from the Tavern Games page."}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-6 flex items-center justify-between">
        <Link href="/tavern-games">
          <Button variant="ghost" size="sm" data-testid="button-back">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Tavern Games
          </Button>
        </Link>
        <div className="flex items-center gap-2">
          <Coins className="h-6 w-6 text-yellow-500" />
          <span className="text-2xl font-bold" data-testid="text-user-gold">
            {user?.gold ?? 0}
          </span>
          <span className="text-muted-foreground">gold</span>
        </div>
      </div>

      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-4xl font-bold text-primary mb-2 flex items-center gap-3">
            <Sparkles className="h-8 w-8 text-purple-500" />
            Chase
          </h1>
          <p className="text-muted-foreground">Track and capture the cunning dragon using your magical runes</p>
        </div>
        {isAdmin && (
          <Link href="/admin">
            <Button variant="outline" data-testid="button-cms-admin">
              <Settings className="h-4 w-4 mr-2" />
              CMS Admin
            </Button>
          </Link>
        )}
      </div>

      {gameState === 'betting' && (
        <Card>
          <CardHeader>
            <CardTitle>Place Your Ante Bet</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <Input
                type="number"
                min="1"
                value={anteBet}
                onChange={(e) => setAnteBet(parseInt(e.target.value) || 0)}
                className="w-32"
                data-testid="input-ante-bet"
              />
              <span className="text-sm text-muted-foreground">coins</span>
            </div>
            <Button onClick={handlePlaceBet} data-testid="button-place-bet" disabled={placeBetMutation.isPending}>
              {placeBetMutation.isPending ? "Placing Bet..." : "Bet"}
            </Button>
          </CardContent>
        </Card>
      )}

      {gameState === 'bet-placed' && (
        <Card>
          <CardHeader>
            <CardTitle>Ready to Roll</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Ante bet of {anteBet} gold placed. Click Roll to begin The Casting!
            </p>
            <Button onClick={handleFirstRoll} data-testid="button-start-game" disabled={startGameMutation.isPending}>
              {startGameMutation.isPending ? "Rolling..." : "Roll"}
            </Button>
          </CardContent>
        </Card>
      )}

      {(gameState === 'trail-established' || gameState === 'chasing' || gameState === 'resolved') && (
        <div className="space-y-6">
          {message && (
            <Alert data-testid="alert-message">
              <AlertDescription className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                {message}
              </AlertDescription>
            </Alert>
          )}

          {trail && (
            <Card>
              <CardHeader>
                <CardTitle>The Trail</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 items-center">
                  <div className="text-6xl">{trail[0].symbol}</div>
                  <div className="text-6xl">{trail[1].symbol}</div>
                  <div className="ml-4">
                    <p className="font-semibold">{trail[0].name} + {trail[1].name}</p>
                    <p className="text-sm text-muted-foreground">Match this combination to corner the Dragon!</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {lastRoll && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Last Roll</span>
                  {rollCount > 0 && (
                    <Badge variant="secondary" className="text-black dark:text-black" data-testid="text-roll-count">
                      Roll #{rollCount}
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-6">
                  <div className="border rounded-lg p-4 flex-1 text-center">
                    <div className="text-6xl mb-2">{lastRoll[0].symbol}</div>
                    <div className={`font-semibold ${getRuneColor(lastRoll[0].category)}`}>
                      {lastRoll[0].name}
                    </div>
                    <div className="text-sm text-muted-foreground">{lastRoll[0].description}</div>
                    <Badge variant="outline" className="mt-2">{lastRoll[0].category}</Badge>
                  </div>
                  <div className="border rounded-lg p-4 flex-1 text-center">
                    <div className="text-6xl mb-2">{lastRoll[1].symbol}</div>
                    <div className={`font-semibold ${getRuneColor(lastRoll[1].category)}`}>
                      {lastRoll[1].name}
                    </div>
                    <div className="text-sm text-muted-foreground">{lastRoll[1].description}</div>
                    <Badge variant="outline" className="mt-2">{lastRoll[1].category}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {gameState === 'trail-established' && (
            <Card>
              <CardHeader>
                <CardTitle>Place a Focus Bet (Optional)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  The Focus Bet has 0% house edge! It pays true odds based on your trail.
                </p>
                <div className="flex items-center gap-4">
                  <Input
                    type="number"
                    min="0"
                    value={focusBet}
                    onChange={(e) => setFocusBet(parseInt(e.target.value) || 0)}
                    className="w-32"
                    data-testid="input-focus-bet"
                  />
                  <span className="text-sm text-muted-foreground">coins</span>
                </div>
                <div className="flex gap-2">
                  <Button 
                    onClick={handlePlaceFocusBet} 
                    disabled={focusBet <= 0}
                    data-testid="button-place-focus"
                  >
                    Place Focus Bet
                  </Button>
                  <Button 
                    onClick={handleSkipFocusBet} 
                    variant="outline"
                    data-testid="button-skip-focus"
                  >
                    Skip Focus Bet
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {gameState === 'chasing' && (
            <Card>
              <CardContent className="pt-6">
                <Button onClick={handleRoll} data-testid="button-roll">
                  Cast Your Spell (Roll {rollCount + 1})
                </Button>
              </CardContent>
            </Card>
          )}

          {gameState === 'resolved' && (
            <Card>
              <CardHeader>
                <CardTitle className={outcome === 'win' ? 'text-green-600' : 'text-red-600'}>
                  {outcome === 'win' ? 'Victory!' : 'Defeated!'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-xl">
                  {outcome === 'win' ? (
                    <>
                      <p className="text-green-600">You cornered the Dragon! Won: +{payout - anteBet - (focusBetPlaced ? focusBet : 0)} gold</p>
                      <p className="text-sm text-muted-foreground mt-2">Chase completed in {rollCount} {rollCount === 1 ? 'roll' : 'rolls'}</p>
                    </>
                  ) : (
                    <>
                      <p className="text-red-600">The Dragon escaped! Bets forfeited (already deducted)</p>
                      <p className="text-sm text-muted-foreground mt-2">Chase ended after {rollCount} {rollCount === 1 ? 'roll' : 'rolls'}</p>
                    </>
                  )}
                </div>
                <Button onClick={handleNewGame} data-testid="button-new-game">
                  New Game
                </Button>
              </CardContent>
            </Card>
          )}

          {rollHistory.length > 1 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Roll History</span>
                  <Badge variant="secondary" className="text-black dark:text-black" data-testid="text-total-rolls">
                    {rollCount} {rollCount === 1 ? 'Roll' : 'Rolls'}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {rollHistory.map((roll, idx) => (
                    <div key={idx} className="flex gap-2 items-center text-sm">
                      <span className="font-mono text-muted-foreground">#{idx + 1}</span>
                      <span className="text-xl">{roll[0].symbol}</span>
                      <span className="text-xl">{roll[1].symbol}</span>
                      <span className="text-muted-foreground">
                        {roll[0].name} + {roll[1].name}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
