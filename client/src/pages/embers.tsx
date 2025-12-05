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
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import type { User } from "@shared/schema";

type CardType = {
  name: string;
  suit: string;
  value: number;
  ability?: string;
};

type GameState = 'betting' | 'player-turn' | 'black-dragon-discard' | 'blue-dragon-peek' | 'resolved';

function getSuitColor(suit: string): string {
  if (suit.toLowerCase().includes('fire') || suit.toLowerCase().includes('red')) return 'text-red-500';
  if (suit.toLowerCase().includes('ice') || suit.toLowerCase().includes('blue')) return 'text-blue-400';
  if (suit.toLowerCase().includes('shadow') || suit.toLowerCase().includes('black')) return 'text-gray-700';
  if (suit.toLowerCase().includes('nature') || suit.toLowerCase().includes('green')) return 'text-green-500';
  if (suit.toLowerCase().includes('light') || suit.toLowerCase().includes('orange')) return 'text-orange-400';
  return 'text-amber-600';
}

function getSuitSymbol(suit: string): string {
  if (suit.toLowerCase().includes('fire') || suit.toLowerCase().includes('red')) return '🔥';
  if (suit.toLowerCase().includes('ice') || suit.toLowerCase().includes('blue')) return '❄️';
  if (suit.toLowerCase().includes('shadow') || suit.toLowerCase().includes('black')) return '🌑';
  if (suit.toLowerCase().includes('nature') || suit.toLowerCase().includes('green')) return '🌿';
  if (suit.toLowerCase().includes('light') || suit.toLowerCase().includes('orange')) return '☀️';
  return '⚔️';
}

function getCardBorderColor(name: string): string {
  if (name.includes('Dragon')) {
    if (name.includes('Red')) return 'border-red-500 shadow-red-500/30';
    if (name.includes('Blue')) return 'border-blue-500 shadow-blue-500/30';
    if (name.includes('Black')) return 'border-gray-600 shadow-gray-600/30';
    if (name.includes('Green')) return 'border-green-500 shadow-green-500/30';
    if (name.includes('Orange')) return 'border-orange-500 shadow-orange-500/30';
    return 'border-purple-500 shadow-purple-500/30';
  }
  return 'border-amber-700/50';
}

function PlayingCard({ 
  card, 
  index, 
  isRevealed = true, 
  isSelectable = false,
  isSelected = false,
  onClick,
  dealDelay = 0,
  testId
}: { 
  card: CardType; 
  index: number;
  isRevealed?: boolean;
  isSelectable?: boolean;
  isSelected?: boolean;
  onClick?: () => void;
  dealDelay?: number;
  testId?: string;
}) {
  const suitColor = getSuitColor(card.suit);
  const suitSymbol = getSuitSymbol(card.suit);
  const borderColor = getCardBorderColor(card.name);
  const isDragon = card.name.includes('Dragon');
  
  return (
    <motion.div
      initial={{ opacity: 0, y: -50, rotateY: 180, scale: 0.8 }}
      animate={{ 
        opacity: 1, 
        y: 0, 
        rotateY: isRevealed ? 0 : 180,
        scale: 1 
      }}
      transition={{ 
        duration: 0.5, 
        delay: dealDelay,
        type: "spring",
        stiffness: 100
      }}
      whileHover={isSelectable ? { scale: 1.05, y: -5 } : {}}
      onClick={onClick}
      className={`
        relative w-[110px] h-[160px] rounded-lg cursor-${isSelectable ? 'pointer' : 'default'}
        ${isRevealed 
          ? `bg-gradient-to-br from-amber-50 to-amber-100 border-2 ${borderColor} shadow-lg` 
          : 'bg-gradient-to-br from-red-900 to-red-950 border-2 border-amber-600'
        }
        ${isSelected ? 'ring-4 ring-yellow-400 ring-offset-2 ring-offset-transparent' : ''}
        ${isDragon && isRevealed ? 'shadow-xl' : ''}
        transition-shadow
      `}
      style={{ perspective: '1000px' }}
      data-testid={testId}
    >
      {isRevealed ? (
        <div className="absolute inset-0 p-2 flex flex-col">
          {/* Top left corner */}
          <div className="flex justify-between items-start">
            <div className="flex flex-col items-center">
              <span className={`text-lg font-bold ${suitColor}`}>{card.value}</span>
              <span className="text-sm">{suitSymbol}</span>
            </div>
          </div>
          
          {/* Center - Card Name */}
          <div className="flex-1 flex flex-col items-center justify-center px-1">
            <div className={`text-center font-bold text-sm leading-tight ${isDragon ? suitColor : 'text-gray-800'}`}>
              {card.name}
            </div>
            <div className="text-[10px] text-gray-500 mt-1">{card.suit}</div>
          </div>
          
          {/* Bottom section - Value and Ability */}
          <div className="text-center">
            <div className="text-[10px] text-gray-600">
              Value: {card.name === 'Orange Dragon' ? '1/11' : card.value}
            </div>
            {card.ability && (
              <div className={`text-[8px] mt-0.5 font-medium ${suitColor}`}>
                {card.ability}
              </div>
            )}
          </div>
          
          {/* Bottom right corner (inverted) */}
          <div className="absolute bottom-2 right-2 rotate-180">
            <div className="flex flex-col items-center">
              <span className="text-sm">{suitSymbol}</span>
              <span className={`text-sm font-bold ${suitColor}`}>{card.value}</span>
            </div>
          </div>
          
          {/* Dragon glow effect */}
          {isDragon && (
            <div className={`absolute inset-0 rounded-lg opacity-20 pointer-events-none bg-gradient-to-t ${
              card.name.includes('Red') ? 'from-red-500' :
              card.name.includes('Blue') ? 'from-blue-500' :
              card.name.includes('Black') ? 'from-gray-600' :
              card.name.includes('Green') ? 'from-green-500' :
              card.name.includes('Orange') ? 'from-orange-500' :
              'from-purple-500'
            } to-transparent`} />
          )}
        </div>
      ) : (
        // Card back design
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-[90px] h-[140px] rounded border-2 border-amber-600/50 bg-gradient-to-br from-red-800 to-red-900 flex items-center justify-center">
            <div className="text-4xl opacity-60">🐉</div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

function CardBack() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      className="relative w-[110px] h-[160px] rounded-lg bg-gradient-to-br from-red-900 to-red-950 border-2 border-amber-600 shadow-lg"
    >
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-[90px] h-[140px] rounded border-2 border-amber-600/50 bg-gradient-to-br from-red-800 to-red-900 flex items-center justify-center">
          <div className="text-4xl opacity-60">🐉</div>
        </div>
      </div>
    </motion.div>
  );
}

export default function EmbersPage() {
  const { toast } = useToast();
  const { isAdmin } = useAuth();
  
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
  const [playerCardsDealt, setPlayerCardsDealt] = useState<number>(0);
  const [houseCardsDealt, setHouseCardsDealt] = useState<number>(0);
  const [isDealing, setIsDealing] = useState<boolean>(false);

  const { data: user, isLoading: loadingUser } = useQuery<User>({
    queryKey: ['/api/auth/session'],
  });

  const startGameMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/embers/start', { bet });
      return await res.json();
    },
    onSuccess: (data: any) => {
      setIsDealing(true);
      setPlayerCardsDealt(0);
      setHouseCardsDealt(0);
      setPlayerHand(data.playerHand);
      setHouseHand(data.houseHand);
      setPlayerTotal(data.playerTotal);
      setHouseTotal(data.houseTotal);
      setDeck(data.deck);
      setRedDragonBonus(data.redDragonBonus);
      setGreenDragonProtection(data.greenDragonProtection);
      setHouseCardRevealed(false);
      setOutcome('');
      setPayout(0);
      setAbilityMessage('');
      setDealerRevealIndex(1);
      setIsDealerRevealing(false);
      setFinalOutcome('');
      setFinalPayout(0);
      
      // Animate dealing cards
      setTimeout(() => setHouseCardsDealt(1), 200);
      setTimeout(() => setPlayerCardsDealt(1), 500);
      setTimeout(() => setPlayerCardsDealt(2), 800);
      setTimeout(() => {
        setIsDealing(false);
        setGameState('player-turn');
      }, 1200);
      
      queryClient.invalidateQueries({ queryKey: ['/api/auth/session'] });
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
      setPlayerCardsDealt(prev => prev + 1);
      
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
        deck
      });
      return await res.json();
    },
    onSuccess: (data: any) => {
      setHouseHand(data.houseHand);
      setHouseTotal(data.houseTotal);
      setFinalOutcome(data.outcome);
      setFinalPayout(data.payout);
      setDeck(data.deck);
      
      setDealerRevealIndex(1);
      setIsDealerRevealing(true);
      setHouseCardRevealed(false);
      setGameState('resolved');
      queryClient.invalidateQueries({ queryKey: ['/api/auth/session'] });
    }
  });

  // Progressive dealer card reveal effect
  useEffect(() => {
    if (!isDealerRevealing || houseHand.length === 0) return;

    if (dealerRevealIndex < houseHand.length) {
      const timer = setTimeout(() => {
        setDealerRevealIndex(prev => prev + 1);
        setHouseCardsDealt(prev => prev + 1);
      }, 800);

      return () => clearTimeout(timer);
    } else {
      const finalTimer = setTimeout(() => {
        setHouseCardRevealed(true);
        setOutcome(finalOutcome);
        setPayout(finalPayout);
        setGameState('resolved');
        setIsDealerRevealing(false);
      }, 600);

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
    setPlayerCardsDealt(0);
    setHouseCardsDealt(0);
    setIsDealing(false);
  };

  const nonDragonCards = playerHand
    .map((card, idx) => ({ card, idx }))
    .filter(({ card }) => !card.name.includes('Dragon'));

  if (loadingUser || !user) {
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
              {loadingUser ? "Loading user..." : "Please log in to play."}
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

          {/* Tavern Table - Game Area */}
          <div 
            className="relative rounded-2xl p-8 min-h-[500px] overflow-hidden"
            style={{
              background: `
                radial-gradient(ellipse at center, rgba(139, 90, 43, 0.9) 0%, rgba(101, 67, 33, 0.95) 50%, rgba(62, 39, 18, 1) 100%),
                url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%' height='100%' filter='url(%23noise)' opacity='0.08'/%3E%3C/svg%3E")
              `,
              boxShadow: 'inset 0 0 100px rgba(0,0,0,0.5), 0 10px 40px rgba(0,0,0,0.3)'
            }}
          >
            {/* Wood grain texture overlay */}
            <div 
              className="absolute inset-0 opacity-30 pointer-events-none"
              style={{
                backgroundImage: `repeating-linear-gradient(
                  90deg,
                  transparent,
                  transparent 2px,
                  rgba(0,0,0,0.1) 2px,
                  rgba(0,0,0,0.1) 4px
                )`
              }}
            />
            
            {/* Decorative edge */}
            <div className="absolute inset-2 border-4 border-amber-900/40 rounded-xl pointer-events-none" />
            
            {/* House Hand Section */}
            <div className="relative mb-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-amber-100 drop-shadow-lg">House's Party</h2>
                <Badge 
                  variant="secondary" 
                  className={`text-lg px-4 py-1 ${houseCardRevealed && houseTotal === 21 ? 'bg-green-600 hover:bg-green-700 text-white' : 'bg-amber-900/80 text-amber-100'}`}
                  data-testid="text-house-total"
                >
                  Total: {houseCardRevealed ? houseTotal : '?'}
                </Badge>
              </div>
              
              <div className="flex gap-4 flex-wrap min-h-[170px] items-center">
                <AnimatePresence>
                  {houseHand.slice(0, houseCardRevealed ? houseHand.length : (isDealerRevealing ? dealerRevealIndex : 1)).map((card, idx) => (
                    <PlayingCard 
                      key={`house-${idx}`}
                      card={card} 
                      index={idx}
                      isRevealed={true}
                      dealDelay={idx * 0.3}
                      testId={`card-house-${idx}`}
                    />
                  ))}
                  {!houseCardRevealed && !isDealerRevealing && houseHand.length > 1 && (
                    <CardBack />
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t-2 border-amber-700/50" />
              </div>
              <div className="relative flex justify-center">
                <span className="px-4 text-amber-200/60 text-sm bg-amber-800/50 rounded-full">VS</span>
              </div>
            </div>

            {/* Player Hand Section */}
            <div className="relative">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-amber-100 drop-shadow-lg">Your Party</h2>
                <Badge 
                  className={`text-lg px-4 py-1 ${playerTotal === 21 ? 'bg-green-600 hover:bg-green-700 text-white' : 'bg-amber-900/80 text-amber-100'}`}
                  data-testid="text-player-total"
                >
                  Total: {playerTotal}
                </Badge>
              </div>
              
              <div className="flex gap-4 flex-wrap min-h-[170px] items-center">
                <AnimatePresence>
                  {playerHand.map((card, idx) => (
                    <PlayingCard 
                      key={`player-${idx}`}
                      card={card} 
                      index={idx}
                      isRevealed={true}
                      dealDelay={idx * 0.2}
                      testId={`card-player-${idx}`}
                    />
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Game Actions */}
          {gameState === 'player-turn' && !isDealing && (
            <Card className="bg-gradient-to-r from-amber-900/20 to-orange-900/20 border-amber-700/50">
              <CardContent className="pt-6">
                <div className="flex gap-4 justify-center">
                  <Button 
                    onClick={handleRecruit} 
                    size="lg"
                    className="bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500"
                    data-testid="button-recruit"
                  >
                    <Swords className="h-5 w-5 mr-2" />
                    Recruit (Hit)
                  </Button>
                  <Button 
                    onClick={handleHold} 
                    variant="outline" 
                    size="lg"
                    className="border-amber-600 text-amber-100 hover:bg-amber-900/50"
                    data-testid="button-hold"
                  >
                    <Shield className="h-5 w-5 mr-2" />
                    Hold (Stand)
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {gameState === 'black-dragon-discard' && (
            <Card className="border-gray-600 bg-gradient-to-r from-gray-900/50 to-gray-800/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  🌑 Black Dragon: Cull the Weak
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Choose one non-Dragon card to discard from your party:
                </p>
                <div className="flex gap-4 flex-wrap">
                  {nonDragonCards.map(({ card, idx }) => (
                    <PlayingCard
                      key={idx}
                      card={card}
                      index={idx}
                      isRevealed={true}
                      isSelectable={true}
                      isSelected={selectedDiscardIndex === idx}
                      onClick={() => handleSelectDiscard(idx)}
                      testId={`button-select-${idx}`}
                    />
                  ))}
                </div>
                {selectedDiscardIndex !== null && (
                  <Button 
                    onClick={handleConfirmDiscard}
                    disabled={discardMutation.isPending}
                    data-testid="button-confirm-discard"
                    className="w-full bg-gray-700 hover:bg-gray-600"
                  >
                    {discardMutation.isPending ? "Discarding..." : "Discard Selected Card"}
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {gameState === 'blue-dragon-peek' && topCard && (
            <Card className="border-blue-500 bg-gradient-to-r from-blue-900/50 to-blue-800/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="h-5 w-5 text-blue-400" />
                  ❄️ Blue Dragon: Foresight
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  The top card of the deck is:
                </p>
                <div className="flex justify-center">
                  <PlayingCard 
                    card={topCard} 
                    index={0}
                    isRevealed={true}
                    testId="card-peek"
                  />
                </div>
                <div className="flex gap-4 justify-center">
                  <Button 
                    onClick={() => handleBlueDragonDecision(false)} 
                    className="bg-blue-600 hover:bg-blue-500"
                    data-testid="button-keep-top"
                  >
                    Keep on Top
                  </Button>
                  <Button 
                    onClick={() => handleBlueDragonDecision(true)} 
                    variant="outline"
                    className="border-blue-500 text-blue-100 hover:bg-blue-900/50"
                    data-testid="button-move-bottom"
                  >
                    Move to Bottom
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {gameState === 'resolved' && !isDealerRevealing && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Card className={`${
                payout > 0 ? 'border-green-500 bg-gradient-to-r from-green-900/30 to-green-800/30' : 
                payout < 0 ? 'border-red-500 bg-gradient-to-r from-red-900/30 to-red-800/30' : 
                'border-yellow-500 bg-gradient-to-r from-yellow-900/30 to-yellow-800/30'
              }`}>
                <CardHeader>
                  <CardTitle className="text-2xl" data-testid="text-outcome">
                    {payout > 0 ? '🎉 ' : payout < 0 ? '💀 ' : '🤝 '}
                    {outcome}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-xl font-bold" data-testid="text-payout">
                    {payout > 0 ? (
                      <span className="text-green-400">You won {payout} coins!</span>
                    ) : payout < 0 ? (
                      <span className="text-red-400">You lost {Math.abs(payout)} coins</span>
                    ) : (
                      <span className="text-yellow-400">Push - Bet returned</span>
                    )}
                  </div>
                  <Button 
                    onClick={handleNewGame} 
                    size="lg"
                    className="bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500"
                    data-testid="button-new-game"
                  >
                    <Flame className="h-5 w-5 mr-2" />
                    New Game
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}
