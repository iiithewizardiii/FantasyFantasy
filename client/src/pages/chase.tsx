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
import { motion, AnimatePresence } from "framer-motion";
import type { User } from "@shared/schema";

type Rune = {
  name: string;
  symbol: string;
  category: 'pursuit' | 'evasion' | 'elemental' | 'agent';
  description: string;
};

type GameState = 'betting' | 'bet-placed' | 'trail-established' | 'chasing' | 'resolved';

function getCategoryColor(category: string): string {
  switch (category) {
    case 'pursuit': return 'from-green-600 to-green-800';
    case 'evasion': return 'from-red-600 to-red-800';
    case 'elemental': return 'from-blue-600 to-blue-800';
    case 'agent': return 'from-purple-600 to-purple-800';
    default: return 'from-gray-600 to-gray-800';
  }
}

function getCategoryTextColor(category: string): string {
  switch (category) {
    case 'pursuit': return 'text-green-400';
    case 'evasion': return 'text-red-400';
    case 'elemental': return 'text-blue-400';
    case 'agent': return 'text-purple-400';
    default: return 'text-gray-400';
  }
}

function getCategoryBorderColor(category: string): string {
  switch (category) {
    case 'pursuit': return 'border-green-500 shadow-green-500/30';
    case 'evasion': return 'border-red-500 shadow-red-500/30';
    case 'elemental': return 'border-blue-500 shadow-blue-500/30';
    case 'agent': return 'border-purple-500 shadow-purple-500/30';
    default: return 'border-gray-500';
  }
}

function D20Die({ 
  rune, 
  isRolling = false, 
  delay = 0,
  size = 'large',
  testId
}: { 
  rune: Rune; 
  isRolling?: boolean;
  delay?: number;
  size?: 'large' | 'small';
  testId?: string;
}) {
  const categoryGradient = getCategoryColor(rune.category);
  const categoryText = getCategoryTextColor(rune.category);
  const categoryBorder = getCategoryBorderColor(rune.category);
  
  const sizeClasses = size === 'large' 
    ? 'w-[140px] h-[160px]' 
    : 'w-[80px] h-[92px]';
  
  const symbolSize = size === 'large' ? 'text-5xl' : 'text-2xl';
  const nameSize = size === 'large' ? 'text-xs' : 'text-[8px]';
  const descSize = size === 'large' ? 'text-[10px]' : 'text-[6px]';
  const badgeSize = size === 'large' ? 'text-[9px] px-2 py-0.5' : 'text-[6px] px-1 py-0';
  
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.5, rotateX: 180, rotateY: 180, rotateZ: 90 }}
      animate={{ 
        opacity: 1, 
        scale: 1, 
        rotateX: isRolling ? [0, 360, 720, 1080] : 0,
        rotateY: isRolling ? [0, 360, 720] : 0,
        rotateZ: isRolling ? [0, 180, 360] : 0
      }}
      transition={{ 
        duration: isRolling ? 1.2 : 0.6, 
        delay: delay,
        type: isRolling ? "tween" : "spring",
        ease: isRolling ? "easeOut" : undefined,
        stiffness: 100
      }}
      className={`relative ${sizeClasses}`}
      style={{ perspective: '1000px' }}
      data-testid={testId}
    >
      {/* D20 Shape - Icosahedron-inspired design */}
      <div 
        className={`
          absolute inset-0 
          bg-gradient-to-br ${categoryGradient}
          border-2 ${categoryBorder}
          shadow-xl
          flex flex-col items-center justify-center
          overflow-hidden
        `}
        style={{
          clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
        }}
      >
        {/* Inner glow */}
        <div 
          className="absolute inset-0 opacity-30"
          style={{
            background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.4) 0%, transparent 60%)'
          }}
        />
        
        {/* Edge highlights */}
        <div 
          className="absolute inset-0 opacity-20"
          style={{
            background: `
              linear-gradient(135deg, rgba(255,255,255,0.3) 0%, transparent 50%),
              linear-gradient(-45deg, rgba(0,0,0,0.2) 0%, transparent 50%)
            `
          }}
        />
        
        {/* Rune Symbol */}
        <div className={`${symbolSize} mb-1 drop-shadow-lg z-10`}>
          {rune.symbol}
        </div>
        
        {/* Rune Name */}
        <div className={`${nameSize} font-bold text-white text-center px-2 drop-shadow z-10 leading-tight`}>
          {rune.name}
        </div>
        
        {/* Description */}
        <div className={`${descSize} text-white/80 text-center px-2 mt-0.5 z-10`}>
          {rune.description}
        </div>
        
        {/* Category Badge */}
        <div className={`absolute ${size === 'large' ? 'bottom-3' : 'bottom-1'} z-10`}>
          <span className={`${badgeSize} bg-black/40 text-white rounded-full capitalize`}>
            {rune.category}
          </span>
        </div>
        
        {/* Facet lines */}
        <svg className="absolute inset-0 w-full h-full opacity-20 pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
          <line x1="50" y1="0" x2="0" y2="25" stroke="white" strokeWidth="0.5" />
          <line x1="50" y1="0" x2="100" y2="25" stroke="white" strokeWidth="0.5" />
          <line x1="50" y1="100" x2="0" y2="75" stroke="white" strokeWidth="0.5" />
          <line x1="50" y1="100" x2="100" y2="75" stroke="white" strokeWidth="0.5" />
          <line x1="50" y1="50" x2="0" y2="25" stroke="white" strokeWidth="0.3" />
          <line x1="50" y1="50" x2="100" y2="25" stroke="white" strokeWidth="0.3" />
          <line x1="50" y1="50" x2="0" y2="75" stroke="white" strokeWidth="0.3" />
          <line x1="50" y1="50" x2="100" y2="75" stroke="white" strokeWidth="0.3" />
        </svg>
      </div>
      
      {/* "d20" label */}
      <div className={`absolute ${size === 'large' ? '-bottom-2 right-0' : '-bottom-1 right-0'} ${size === 'large' ? 'text-[10px]' : 'text-[7px]'} text-amber-300/60 font-mono`}>
        d20
      </div>
    </motion.div>
  );
}

function TrailDice({ rune }: { rune: Rune }) {
  const categoryText = getCategoryTextColor(rune.category);
  
  return (
    <div className="flex flex-col items-center">
      <D20Die rune={rune} size="small" />
    </div>
  );
}

export default function ChasePage() {
  const { toast } = useToast();
  const { isAdmin } = useAuth();
  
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
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [diceKey, setDiceKey] = useState<number>(0);

  const { data: user, isLoading: loadingUser } = useQuery<User>({
    queryKey: ['/api/auth/session'],
  });

  const placeBetMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/chase/bet', { anteBet });
      return await res.json();
    },
    onSuccess: () => {
      setGameState('bet-placed');
      queryClient.invalidateQueries({ queryKey: ['/api/auth/session'] });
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
      const res = await apiRequest('POST', '/api/chase/start', {});
      return await res.json();
    },
    onSuccess: (data: any) => {
      setIsRolling(true);
      setDiceKey(prev => prev + 1);
      
      setTimeout(() => {
        setLastRoll([data.rune1, data.rune2]);
        setMessage(data.message);
        setRollHistory([[data.rune1, data.rune2]]);
        setRollCount(1);
        setIsRolling(false);
        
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
      }, 1300);
      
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

  const focusBetMutation = useMutation({
    mutationFn: async (focusAmount: number) => {
      const res = await apiRequest('POST', '/api/chase/focus-bet', { focusBet: focusAmount });
      return await res.json();
    },
    onSuccess: () => {
      setFocusBetPlaced(true);
      setGameState('chasing');
      queryClient.invalidateQueries({ queryKey: ['/api/auth/session'] });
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
      const res = await apiRequest('POST', '/api/chase/roll', {});
      return await res.json();
    },
    onSuccess: (data: any) => {
      setIsRolling(true);
      setDiceKey(prev => prev + 1);
      
      setTimeout(() => {
        setLastRoll([data.rune1, data.rune2]);
        setMessage(data.message);
        setRollHistory(prev => [...prev, [data.rune1, data.rune2]]);
        setRollCount(prev => prev + 1);
        setIsRolling(false);
        
        if (data.outcome === 'cornered') {
          setOutcome('win');
          setPayout(data.payout);
          setGameState('resolved');
        } else if (data.outcome === 'trail-cold') {
          setOutcome('loss');
          setPayout(0);
          setGameState('resolved');
        }
      }, 1300);
      
      queryClient.invalidateQueries({ queryKey: ['/api/auth/session'] });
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
    setIsRolling(false);
    setDiceKey(0);
  };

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

          {/* Tavern Table - Game Area */}
          <div 
            className="relative rounded-2xl p-8 min-h-[400px] overflow-hidden"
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

            {/* Trail Section */}
            {trail && (
              <div className="relative mb-8">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-amber-100 drop-shadow-lg flex items-center gap-2">
                    🎯 The Trail
                  </h2>
                  <Badge variant="secondary" className="bg-amber-900/80 text-amber-100">
                    Match to Win!
                  </Badge>
                </div>
                <div className="flex gap-6 items-center justify-center">
                  <TrailDice rune={trail[0]} />
                  <span className="text-3xl text-amber-300">+</span>
                  <TrailDice rune={trail[1]} />
                </div>
              </div>
            )}

            {/* Divider */}
            {trail && (
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t-2 border-amber-700/50" />
                </div>
                <div className="relative flex justify-center">
                  <span className="px-4 text-amber-200/60 text-sm bg-amber-800/50 rounded-full">ROLL</span>
                </div>
              </div>
            )}

            {/* Current Roll Section */}
            <div className="relative">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-amber-100 drop-shadow-lg">
                  {isRolling ? '🎲 Rolling...' : rollCount > 0 ? '🎲 Last Roll' : '🎲 The Casting'}
                </h2>
                {rollCount > 0 && (
                  <Badge variant="secondary" className="bg-amber-900/80 text-amber-100" data-testid="text-roll-count">
                    Roll #{rollCount}
                  </Badge>
                )}
              </div>
              
              <div className="flex gap-8 items-center justify-center min-h-[200px]">
                <AnimatePresence mode="wait">
                  {lastRoll && (
                    <>
                      <D20Die 
                        key={`die1-${diceKey}`}
                        rune={lastRoll[0]} 
                        isRolling={isRolling}
                        delay={0}
                        testId="dice-1"
                      />
                      <D20Die 
                        key={`die2-${diceKey}`}
                        rune={lastRoll[1]} 
                        isRolling={isRolling}
                        delay={0.15}
                        testId="dice-2"
                      />
                    </>
                  )}
                </AnimatePresence>
                
                {!lastRoll && !isRolling && (
                  <div className="text-amber-200/50 text-lg">
                    Roll the dice to begin your chase...
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Game Actions */}
          {gameState === 'trail-established' && !isRolling && (
            <Card className="border-purple-500/50 bg-gradient-to-r from-purple-900/30 to-violet-900/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-purple-400" />
                  Place a Focus Bet (Optional)
                </CardTitle>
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
                    className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500"
                    data-testid="button-place-focus"
                  >
                    Place Focus Bet
                  </Button>
                  <Button 
                    onClick={handleSkipFocusBet} 
                    variant="outline"
                    className="border-purple-500 text-purple-100 hover:bg-purple-900/50"
                    data-testid="button-skip-focus"
                  >
                    Skip Focus Bet
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {gameState === 'chasing' && !isRolling && (
            <Card className="bg-gradient-to-r from-amber-900/20 to-orange-900/20 border-amber-700/50">
              <CardContent className="pt-6 flex justify-center">
                <Button 
                  onClick={handleRoll} 
                  size="lg"
                  className="bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500"
                  data-testid="button-roll"
                >
                  <Sparkles className="h-5 w-5 mr-2" />
                  Cast Your Spell (Roll {rollCount + 1})
                </Button>
              </CardContent>
            </Card>
          )}

          {gameState === 'resolved' && !isRolling && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Card className={`${
                outcome === 'win' 
                  ? 'border-green-500 bg-gradient-to-r from-green-900/30 to-green-800/30' 
                  : 'border-red-500 bg-gradient-to-r from-red-900/30 to-red-800/30'
              }`}>
                <CardHeader>
                  <CardTitle className="text-2xl" data-testid="text-outcome">
                    {outcome === 'win' ? '🐉 Victory!' : '💨 Defeated!'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-xl font-bold">
                    {outcome === 'win' ? (
                      <>
                        <p className="text-green-400">You cornered the Dragon! Won: +{payout - anteBet - (focusBetPlaced ? focusBet : 0)} gold</p>
                        <p className="text-sm text-muted-foreground mt-2">Chase completed in {rollCount} {rollCount === 1 ? 'roll' : 'rolls'}</p>
                      </>
                    ) : (
                      <>
                        <p className="text-red-400">The Dragon escaped! Bets forfeited (already deducted)</p>
                        <p className="text-sm text-muted-foreground mt-2">Chase ended after {rollCount} {rollCount === 1 ? 'roll' : 'rolls'}</p>
                      </>
                    )}
                  </div>
                  <Button 
                    onClick={handleNewGame} 
                    size="lg"
                    className="bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500"
                    data-testid="button-new-game"
                  >
                    <Sparkles className="h-5 w-5 mr-2" />
                    New Game
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Roll History */}
          {rollHistory.length > 1 && (
            <Card className="bg-gradient-to-r from-gray-900/30 to-gray-800/30 border-gray-700/50">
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
                    <div key={idx} className="flex gap-3 items-center text-sm bg-black/20 rounded-lg p-2">
                      <span className="font-mono text-muted-foreground w-8">#{idx + 1}</span>
                      <span className="text-2xl">{roll[0].symbol}</span>
                      <span className="text-2xl">{roll[1].symbol}</span>
                      <span className="text-muted-foreground flex-1">
                        {roll[0].name} + {roll[1].name}
                      </span>
                      <div className="flex gap-1">
                        <Badge variant="outline" className={`text-xs ${getCategoryTextColor(roll[0].category)}`}>
                          {roll[0].category}
                        </Badge>
                        <Badge variant="outline" className={`text-xs ${getCategoryTextColor(roll[1].category)}`}>
                          {roll[1].category}
                        </Badge>
                      </div>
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
