import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { Flame, ArrowLeft, Shield, Swords, Eye, Coins, Settings } from "lucide-react";
import { Link, useLocation } from "wouter";
import type { User } from "@shared/schema";

type CardType = {
  name: string;
  suit: string;
  value: number;
  ability?: string;
};

type GameState = 'betting' | 'player-turn' | 'black-dragon-discard' | 'blue-dragon-peek' | 'resolved';

export default function EmbersPage() {
  const { toast } = useToast();
  const { isAdmin } = useAuth();
  const urlParams = new URLSearchParams(window.location.search);
  const userIdParam = urlParams.get('userId');
  const userId = parseInt(userIdParam || '0');
  
  const [gameState, setGameState] = useState<GameState>('betting');
  const [bet, setBet] = useState<number>(10);
  const [playerHand, setPlayerHand] = useState<CardType[]>([]);
  const [houseHand, setHouseHand] = useState<CardType[]>([]);
  const [playerTotal, setPlayerTotal] = useState<number>(0);
  const [houseTotal, setHouseTotal] = useState<number>(0);
  const [outcome, setOutcome] = useState<string>('');
  const [payout, setPayout] = useState<number>(0);
  const [houseCardRevealed, setHouseCardRevealed] = useState<boolean>(false);
  const [deck, setDeck] = useState<CardType[]>([]);
  const [redDragonBonus, setRedDragonBonus] = useState<number>(0);
  const [greenDragonProtection, setGreenDragonProtection] = useState<boolean>(false);
  const [topCard, setTopCard] = useState<CardType | null>(null);
  const [abilityMessage, setAbilityMessage] = useState<string>('');
  const [selectedDiscardIndex, setSelectedDiscardIndex] = useState<number | null>(null);
  const [dealerRevealIndex, setDealerRevealIndex] = useState<number>(1);
  const [isDealerRevealing, setIsDealerRevealing] = useState<boolean>(false);
  const [finalOutcome, setFinalOutcome] = useState<string>('');
  const [finalPayout, setFinalPayout] = useState<number>(0);

  const { data: user, isLoading: loadingUser } = useQuery<User>({
    queryKey: [`/api/users/${userId}`],
    enabled: !!userId && userId > 0,
  });

  const startGameMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/embers/start', { bet, userId });
      return await res.json();
    },
    onSuccess: (data: any) => {
      setPlayerHand(data.playerHand);
      setHouseHand(data.houseHand);
      setPlayerTotal(data.playerTotal);
      setHouseTotal(data.houseTotal);
      setDeck(data.deck);
      setRedDragonBonus(data.redDragonBonus);
      setGreenDragonProtection(data.greenDragonProtection);
      setGameState('player-turn');
      setHouseCardRevealed(false);
      setOutcome('');
      setPayout(0);
      setAbilityMessage('');
      setDealerRevealIndex(1);
      setIsDealerRevealing(false);
      setFinalOutcome('');
      setFinalPayout(0);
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

  const recruitMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/embers/recruit', { 
        playerHand, 
        deck,
        redDragonBonus,
        greenDragonProtection
      });
      return await res.json();
    },
    onSuccess: (data: any) => {
      const newHand = [...playerHand, data.card];
      setPlayerHand(newHand);
      setPlayerTotal(data.playerTotal);
      setDeck(data.deck);
      
      let message = `Recruited ${data.card.name}!`;
      
      if (greenDragonProtection) {
        message += ' (Protected by Green Dragon - Cannot Bust)';
        setGreenDragonProtection(false);
      }
      
      if (redDragonBonus > 0) {
        message += ` (Red Dragon Bonus: +${redDragonBonus} value applied)`;
        setRedDragonBonus(0);
      }
      
      setAbilityMessage(message);
      
      if (data.redDragonBonus > 0) {
        setRedDragonBonus(data.redDragonBonus);
        setAbilityMessage(prev => prev + ' | Red Dragon: Next recruit gets +1 value!');
      }
      
      if (data.greenDragonProtection) {
        setGreenDragonProtection(true);
        setAbilityMessage(prev => prev + ' | Green Dragon: Next recruit cannot bust!');
      }
      
      if (data.triggerBlackDragon) {
        setGameState('black-dragon-discard');
        setAbilityMessage(prev => prev + ' | Black Dragon: Choose a non-Dragon card to discard!');
      } else if (data.triggerBlueDragon && data.topCard) {
        setTopCard(data.topCard);
        setGameState('blue-dragon-peek');
        setAbilityMessage(prev => prev + ' | Blue Dragon: Peeking at next card...');
      } else if (data.busted) {
        setGameState('resolved');
        setOutcome('Player Busted!');
        setPayout(-bet);
      }
    }
  });

  const discardMutation = useMutation({
    mutationFn: async (cardIndex: number) => {
      const res = await apiRequest('POST', '/api/embers/discard', { 
        playerHand, 
        cardIndex,
        deck
      });
      return await res.json();
    },
    onSuccess: (data: any) => {
      setPlayerHand(data.playerHand);
      setPlayerTotal(data.playerTotal);
      setDeck(data.deck);
      setGameState('player-turn');
      setAbilityMessage('Card discarded. Black Dragon ability complete.');
    }
  });

  const blueDragonMutation = useMutation({
    mutationFn: async (moveToBottom: boolean) => {
      const res = await apiRequest('POST', '/api/embers/blue-dragon', { 
        deck,
        moveToBottom
      });
      return await res.json();
    },
    onSuccess: (data: any, variables: boolean) => {
      setDeck(data.deck);
      setTopCard(null);
      setGameState('player-turn');
      setAbilityMessage(variables ? 'Card moved to bottom of deck.' : 'Kept card on top.');
    }
  });

  const holdMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/embers/hold', { 
        playerHand, 
        houseHand, 
        bet,
        deck,
        userId
      });
      return await res.json();
    },
    onSuccess: (data: any) => {
      // Store the final dealer hand and outcome, but don't reveal yet
      setHouseHand(data.houseHand);
      setHouseTotal(data.houseTotal);
      setFinalOutcome(data.outcome);
      setFinalPayout(data.payout);
      setDeck(data.deck);
      
      // Start the dealer card reveal animation
      setDealerRevealIndex(1); // First card is already shown
      setIsDealerRevealing(true);
      setHouseCardRevealed(false);
      setGameState('resolved'); // Immediately hide player action buttons
      queryClient.invalidateQueries({ queryKey: [`/api/users/${userId}`] });
    }
  });

  // Progressive dealer card reveal effect
  useEffect(() => {
    if (!isDealerRevealing || houseHand.length === 0) return;

    // If we still have cards to reveal
    if (dealerRevealIndex < houseHand.length) {
      const timer = setTimeout(() => {
        setDealerRevealIndex(prev => prev + 1);
      }, 800); // 800ms delay between each card

      return () => clearTimeout(timer);
    } else {
      // All cards revealed, show final outcome
      const finalTimer = setTimeout(() => {
        setHouseCardRevealed(true);
        setOutcome(finalOutcome);
        setPayout(finalPayout);
        setGameState('resolved');
        setIsDealerRevealing(false);
      }, 600); // Small delay before showing outcome

      return () => clearTimeout(finalTimer);
    }
  }, [isDealerRevealing, dealerRevealIndex, houseHand.length, finalOutcome, finalPayout]);

  const handleStartGame = () => {
    if (bet <= 0) {
      toast({
        title: "Invalid Bet",
        description: "Bet must be greater than 0",
        variant: "destructive"
      });
      return;
    }
    if (!user) {
      toast({
        title: "Error",
        description: "User not found",
        variant: "destructive"
      });
      return;
    }
    if (user.gold < bet) {
      toast({
        title: "Insufficient Gold",
        description: `You only have ${user.gold} gold. Lower your bet.`,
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

  const handleSelectDiscard = (index: number) => {
    setSelectedDiscardIndex(index);
  };

  const handleConfirmDiscard = () => {
    if (selectedDiscardIndex !== null) {
      discardMutation.mutate(selectedDiscardIndex);
      setSelectedDiscardIndex(null);
    }
  };

  const handleBlueDragonDecision = (moveToBottom: boolean) => {
    blueDragonMutation.mutate(moveToBottom);
  };

  const handleNewGame = () => {
    setGameState('betting');
    setPlayerHand([]);
    setHouseHand([]);
    setPlayerTotal(0);
    setHouseTotal(0);
    setOutcome('');
    setPayout(0);
    setDeck([]);
    setRedDragonBonus(0);
    setGreenDragonProtection(false);
    setTopCard(null);
    setAbilityMessage('');
    setSelectedDiscardIndex(null);
    setDealerRevealIndex(1);
    setIsDealerRevealing(false);
    setFinalOutcome('');
    setFinalPayout(0);
  };

  const nonDragonCards = playerHand
    .map((card, idx) => ({ card, idx }))
    .filter(({ card }) => !card.name.includes('Dragon'));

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
            <Flame className="h-8 w-8 text-orange-500" />
            Embers
          </h1>
          <p className="text-muted-foreground">Beat the House without exceeding 21</p>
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

      {(gameState === 'player-turn' || gameState === 'black-dragon-discard' || gameState === 'blue-dragon-peek' || gameState === 'resolved') && (
        <div className="space-y-6">
          {abilityMessage && (
            <Alert data-testid="alert-ability">
              <AlertDescription className="flex items-center gap-2">
                <Flame className="h-4 w-4" />
                {abilityMessage}
              </AlertDescription>
            </Alert>
          )}

          {(redDragonBonus > 0 || greenDragonProtection) && gameState === 'player-turn' && (
            <div className="flex gap-2">
              {redDragonBonus > 0 && (
                <Badge variant="destructive" className="flex items-center gap-1" data-testid="badge-red-dragon">
                  <Swords className="h-3 w-3" />
                  Red Dragon Active: +{redDragonBonus} next recruit
                </Badge>
              )}
              {greenDragonProtection && (
                <Badge variant="default" className="flex items-center gap-1" data-testid="badge-green-dragon">
                  <Shield className="h-3 w-3" />
                  Green Dragon Active: Cannot bust next recruit
                </Badge>
              )}
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>House's Party</span>
                <Badge 
                  variant="secondary" 
                  className={houseCardRevealed && houseTotal === 21 ? 'bg-green-600 hover:bg-green-700 text-white' : ''}
                  data-testid="text-house-total"
                >
                  Total: {houseCardRevealed ? houseTotal : '?'}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2 flex-wrap">
                {houseHand.slice(0, houseCardRevealed ? houseHand.length : (isDealerRevealing ? dealerRevealIndex : 1)).map((card, idx) => (
                  <div key={idx} className="border rounded p-3 min-w-[120px]" data-testid={`card-house-${idx}`}>
                    <div className="font-bold text-lg">{card.name}</div>
                    <div className="text-sm text-muted-foreground">{card.suit}</div>
                    <div className="text-sm mt-1">Value: {card.value}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Your Party</span>
                <Badge 
                  className={playerTotal === 21 ? 'bg-green-600 hover:bg-green-700 text-white' : ''}
                  data-testid="text-player-total"
                >
                  Total: {playerTotal}
                </Badge>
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

          {gameState === 'black-dragon-discard' && (
            <Card>
              <CardHeader>
                <CardTitle>Black Dragon: Cull the Weak</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Choose one non-Dragon card to discard from your party:
                </p>
                <div className="flex gap-2 flex-wrap">
                  {nonDragonCards.map(({ card, idx }) => (
                    <Button
                      key={idx}
                      variant={selectedDiscardIndex === idx ? "default" : "outline"}
                      onClick={() => handleSelectDiscard(idx)}
                      data-testid={`button-select-${idx}`}
                      className="min-w-[120px] h-auto py-3 flex flex-col items-start"
                    >
                      <div className="font-bold">{card.name}</div>
                      <div className="text-xs text-muted-foreground">{card.suit}</div>
                      <div className="text-xs">Value: {card.value}</div>
                    </Button>
                  ))}
                </div>
                {selectedDiscardIndex !== null && (
                  <Button 
                    onClick={handleConfirmDiscard}
                    disabled={discardMutation.isPending}
                    data-testid="button-confirm-discard"
                    className="w-full"
                  >
                    {discardMutation.isPending ? "Discarding..." : "Discard Selected Card"}
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {gameState === 'blue-dragon-peek' && topCard && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="h-5 w-5" />
                  Blue Dragon: Foresight
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  The top card of the deck is:
                </p>
                <div className="border rounded p-4 max-w-[200px]" data-testid="card-peek">
                  <div className="font-bold text-lg">{topCard.name}</div>
                  <div className="text-sm text-muted-foreground">{topCard.suit}</div>
                  <div className="text-sm mt-1">Value: {topCard.value}</div>
                </div>
                <div className="flex gap-4">
                  <Button onClick={() => handleBlueDragonDecision(false)} data-testid="button-keep-top">
                    Keep on Top
                  </Button>
                  <Button onClick={() => handleBlueDragonDecision(true)} variant="outline" data-testid="button-move-bottom">
                    Move to Bottom
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {gameState === 'resolved' && !isDealerRevealing && (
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
