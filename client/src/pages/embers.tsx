import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Flame, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

type CardType = {
  name: string;
  suit: string;
  value: number;
  ability?: string;
};

type GameState = 'betting' | 'player-turn' | 'house-turn' | 'resolved';

export default function EmbersPage() {
  const { toast } = useToast();
  const [gameState, setGameState] = useState<GameState>('betting');
  const [bet, setBet] = useState<number>(10);
  const [playerHand, setPlayerHand] = useState<CardType[]>([]);
  const [houseHand, setHouseHand] = useState<CardType[]>([]);
  const [playerTotal, setPlayerTotal] = useState<number>(0);
  const [houseTotal, setHouseTotal] = useState<number>(0);
  const [outcome, setOutcome] = useState<string>('');
  const [payout, setPayout] = useState<number>(0);
  const [houseCardRevealed, setHouseCardRevealed] = useState<boolean>(false);

  const startGameMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/embers/start', { bet });
      return await res.json();
    },
    onSuccess: (data: any) => {
      setPlayerHand(data.playerHand);
      setHouseHand(data.houseHand);
      setPlayerTotal(data.playerTotal);
      setHouseTotal(data.houseTotal);
      setGameState('player-turn');
      setHouseCardRevealed(false);
      setOutcome('');
      setPayout(0);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to start game",
        variant: "destructive"
      });
    }
  });

  const recruitMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/embers/recruit', { playerHand });
      return await res.json();
    },
    onSuccess: (data: any) => {
      const newHand = [...playerHand, data.card];
      setPlayerHand(newHand);
      setPlayerTotal(data.playerTotal);
      
      if (data.busted) {
        setGameState('resolved');
        setOutcome('Player Busted!');
        setPayout(-bet);
      }
    }
  });

  const holdMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/embers/hold', { playerHand, houseHand, bet });
      return await res.json();
    },
    onSuccess: (data: any) => {
      setHouseHand(data.houseHand);
      setHouseTotal(data.houseTotal);
      setOutcome(data.outcome);
      setPayout(data.payout);
      setGameState('resolved');
      setHouseCardRevealed(true);
    }
  });

  const handleStartGame = () => {
    if (bet <= 0) {
      toast({
        title: "Invalid Bet",
        description: "Bet must be greater than 0",
        variant: "destructive"
      });
      return;
    }
    startGameMutation.mutate();
  };

  const handleRecruit = () => {
    recruitMutation.mutate();
  };

  const handleHold = () => {
    holdMutation.mutate();
  };

  const handleNewGame = () => {
    setGameState('betting');
    setPlayerHand([]);
    setHouseHand([]);
    setPlayerTotal(0);
    setHouseTotal(0);
    setOutcome('');
    setPayout(0);
  };

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-6 flex items-center gap-4">
        <Link href="/tavern-games">
          <Button variant="ghost" size="sm" data-testid="button-back">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Tavern Games
          </Button>
        </Link>
      </div>

      <div className="mb-6">
        <h1 className="text-4xl font-bold text-primary mb-2 flex items-center gap-3">
          <Flame className="h-8 w-8 text-orange-500" />
          Embers
        </h1>
        <p className="text-muted-foreground">Beat the House without exceeding 21</p>
      </div>

      {/* Betting Phase */}
      {gameState === 'betting' && (
        <Card>
          <CardHeader>
            <CardTitle>Place Your Bet</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <Input
                type="number"
                value={bet}
                onChange={(e) => setBet(parseInt(e.target.value) || 0)}
                min={1}
                className="w-32"
                data-testid="input-bet"
              />
              <span className="text-sm text-muted-foreground">coins</span>
            </div>
            <Button onClick={handleStartGame} data-testid="button-start-game">
              Start Game
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Game Phase */}
      {(gameState === 'player-turn' || gameState === 'house-turn' || gameState === 'resolved') && (
        <div className="space-y-6">
          {/* House Hand */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>House's Party</span>
                <Badge variant="secondary" data-testid="text-house-total">
                  Total: {houseCardRevealed ? houseTotal : '?'}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2 flex-wrap">
                {houseHand.map((card, idx) => (
                  <div key={idx} className="border rounded p-3 min-w-[120px]" data-testid={`card-house-${idx}`}>
                    {(idx === 0 || houseCardRevealed) ? (
                      <>
                        <div className="font-bold text-lg">{card.name}</div>
                        <div className="text-sm text-muted-foreground">{card.suit}</div>
                        <div className="text-sm mt-1">Value: {card.value}</div>
                      </>
                    ) : (
                      <div className="font-bold text-lg text-muted-foreground">???</div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Player Hand */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Your Party</span>
                <Badge data-testid="text-player-total">Total: {playerTotal}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2 flex-wrap">
                {playerHand.map((card, idx) => (
                  <div key={idx} className="border rounded p-3 min-w-[120px]" data-testid={`card-player-${idx}`}>
                    <div className="font-bold text-lg">{card.name}</div>
                    <div className="text-sm text-muted-foreground">{card.suit}</div>
                    <div className="text-sm mt-1">Value: {card.value}</div>
                    {card.ability && (
                      <div className="text-xs text-primary mt-1">{card.ability}</div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          {gameState === 'player-turn' && (
            <Card>
              <CardContent className="pt-6">
                <div className="flex gap-4">
                  <Button onClick={handleRecruit} data-testid="button-recruit">
                    Recruit (Hit)
                  </Button>
                  <Button onClick={handleHold} variant="outline" data-testid="button-hold">
                    Hold (Stand)
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Results */}
          {gameState === 'resolved' && (
            <Card className={payout > 0 ? 'border-green-500' : payout < 0 ? 'border-red-500' : 'border-yellow-500'}>
              <CardHeader>
                <CardTitle data-testid="text-outcome">{outcome}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-lg" data-testid="text-payout">
                  {payout > 0 ? `You won ${payout} coins!` : payout < 0 ? `You lost ${Math.abs(payout)} coins` : 'Push - Bet returned'}
                </div>
                <Button onClick={handleNewGame} data-testid="button-new-game">
                  New Game
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
