import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Shield, Swords, Heart, Zap, Eye, Target, TrendingUp, Trophy, RotateCcw, Play } from "lucide-react";
import type { Character, Npc, Ability } from "@shared/schema";

type Combatant = {
  type: 'character' | 'npc';
  data: Character | Npc;
  abilities: Ability[];
};

type BattleEvent = {
  type: string;
  message: string;
  actorName?: string;
  targetName?: string;
  value?: number;
};

type ActiveEffect = {
  abilityName: string;
  effectType: string;
  value: number;
  remainingDuration: number;
};

type CombatantState = {
  name: string;
  currentHp: number;
  maxHp: number;
  stats: {
    strength: number;
    intelligence: number;
    speed: number;
    accuracy: number;
    awareness: number;
    xFactor: number;
  };
  activeEffects: ActiveEffect[];
};

type BattleRound = {
  round: number;
  leftAction: string;
  rightAction: string;
  events: BattleEvent[];
  debugLog: string[];
  leftState: CombatantState;
  rightState: CombatantState;
};

export function BattleTester() {
  const { toast } = useToast();
  
  // State management
  const [leftCombatant, setLeftCombatant] = useState<Combatant | null>(null);
  const [rightCombatant, setRightCombatant] = useState<Combatant | null>(null);
  const [battleStarted, setBattleStarted] = useState(false);
  const [battleRounds, setBattleRounds] = useState<BattleRound[]>([]);
  const [currentRound, setCurrentRound] = useState(0);
  const [leftAbilityId, setLeftAbilityId] = useState<number | null>(null);
  const [rightAbilityId, setRightAbilityId] = useState<number | null>(null);
  const [battleOver, setBattleOver] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [isAutoBattle, setIsAutoBattle] = useState(false);
  const [showOwnAbilities, setShowOwnAbilities] = useState(false);
  
  // Fetch characters and NPCs
  const { data: characters } = useQuery<Character[]>({
    queryKey: ['/api/characters'],
  });
  
  const { data: npcs } = useQuery<Npc[]>({
    queryKey: ['/api/npcs'],
  });
  
  // Fetch abilities for selected combatants
  const { data: leftAbilities } = useQuery<Ability[]>({
    queryKey: leftCombatant?.type === 'character' 
      ? ['/api/abilities/class', (leftCombatant.data as Character).class]
      : ['/api/admin/npc-abilities', leftCombatant?.data.id],
    queryFn: leftCombatant?.type === 'character'
      ? async () => {
          const response = await fetch(`/api/abilities/class/${(leftCombatant.data as Character).class}`);
          return response.json();
        }
      : undefined,
    enabled: !!leftCombatant,
  });
  
  const { data: rightAbilities } = useQuery<Ability[]>({
    queryKey: rightCombatant?.type === 'character' 
      ? ['/api/abilities/class', (rightCombatant.data as Character).class]
      : ['/api/admin/npc-abilities', rightCombatant?.data.id],
    queryFn: rightCombatant?.type === 'character'
      ? async () => {
          const response = await fetch(`/api/abilities/class/${(rightCombatant.data as Character).class}`);
          return response.json();
        }
      : undefined,
    enabled: !!rightCombatant,
  });
  
  // Update combatant abilities when data loads
  useEffect(() => {
    if (leftCombatant && leftAbilities) {
      setLeftCombatant(prev => prev ? { ...prev, abilities: leftAbilities } : null);
    }
  }, [leftAbilities]);
  
  useEffect(() => {
    if (rightCombatant && rightAbilities) {
      setRightCombatant(prev => prev ? { ...prev, abilities: rightAbilities } : null);
    }
  }, [rightAbilities]);
  
  // Execute round mutation
  const executeRoundMutation = useMutation({
    mutationFn: async (params: {
      leftCombatant: Combatant;
      rightCombatant: Combatant;
      leftAbilityId: number | null;
      rightAbilityId: number | null;
      roundNumber: number;
      previousState?: {
        leftState: CombatantState;
        rightState: CombatantState;
      };
    }) => {
      const response = await apiRequest("POST", "/api/admin/battle-test", params);
      return response.json();
    },
    onSuccess: (data: BattleRound) => {
      // Validate response data
      if (!data || !data.leftState || !data.rightState) {
        toast({ 
          title: "Error", 
          description: "Invalid battle round data received from server", 
          variant: "destructive" 
        });
        return;
      }
      
      setBattleRounds(prev => [...prev, data]);
      setCurrentRound(prev => prev + 1);
      setLeftAbilityId(null);
      setRightAbilityId(null);
      
      // Check if battle is over
      if (data.leftState.currentHp <= 0 || data.rightState.currentHp <= 0) {
        setBattleOver(true);
        setWinner(data.leftState.currentHp > 0 ? data.leftState.name : data.rightState.name);
        setIsAutoBattle(false);
      }
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      setIsAutoBattle(false); // Stop auto-battle on error
    },
  });
  
  const handleSelectLeft = (type: 'character' | 'npc', id: string) => {
    if (type === 'character') {
      const char = characters?.find(c => c.id.toString() === id);
      if (char) setLeftCombatant({ type: 'character', data: char, abilities: [] });
    } else {
      const npc = npcs?.find(n => n.id.toString() === id);
      if (npc) setLeftCombatant({ type: 'npc', data: npc, abilities: [] });
    }
  };
  
  const handleSelectRight = (type: 'character' | 'npc', id: string) => {
    if (type === 'character') {
      const char = characters?.find(c => c.id.toString() === id);
      if (char) setRightCombatant({ type: 'character', data: char, abilities: [] });
    } else {
      const npc = npcs?.find(n => n.id.toString() === id);
      if (npc) setRightCombatant({ type: 'npc', data: npc, abilities: [] });
    }
  };
  
  const handleStartBattle = () => {
    if (!leftCombatant || !rightCombatant) {
      toast({ title: "Error", description: "Please select both combatants", variant: "destructive" });
      return;
    }
    setBattleStarted(true);
  };
  
  const handleExecuteRound = () => {
    if (!leftCombatant || !rightCombatant) return;
    
    const previousState = battleRounds.length > 0 
      ? {
          leftState: battleRounds[battleRounds.length - 1].leftState,
          rightState: battleRounds[battleRounds.length - 1].rightState,
        }
      : undefined;
    
    executeRoundMutation.mutate({
      leftCombatant,
      rightCombatant,
      leftAbilityId,
      rightAbilityId,
      roundNumber: currentRound + 1,
      previousState,
    });
  };
  
  const handleNewBattle = () => {
    setLeftCombatant(null);
    setRightCombatant(null);
    setBattleStarted(false);
    setBattleRounds([]);
    setCurrentRound(0);
    setLeftAbilityId(null);
    setRightAbilityId(null);
    setBattleOver(false);
    setWinner(null);
    setShowSummary(false);
    setIsAutoBattle(false);
  };

  const handleStartAutoBattle = () => {
    if (!leftCombatant || !rightCombatant) {
      toast({ title: "Error", description: "Please select both combatants", variant: "destructive" });
      return;
    }
    setBattleStarted(true);
    setIsAutoBattle(true);
  };

  const executeAutoBattleRound = () => {
    if (!leftCombatant || !rightCombatant || !isAutoBattle || battleOver) return;

    // Randomly select abilities for both combatants (filtered based on toggle)
    const leftAbilities = getFilteredAbilities(leftCombatant);
    const rightAbilities = getFilteredAbilities(rightCombatant);

    const randomLeftAbility = leftAbilities.length > 0
      ? leftAbilities[Math.floor(Math.random() * leftAbilities.length)].id
      : null;
    const randomRightAbility = rightAbilities.length > 0
      ? rightAbilities[Math.floor(Math.random() * rightAbilities.length)].id
      : null;

    const previousState = battleRounds.length > 0
      ? {
          leftState: battleRounds[battleRounds.length - 1].leftState,
          rightState: battleRounds[battleRounds.length - 1].rightState,
        }
      : undefined;

    executeRoundMutation.mutate({
      leftCombatant,
      rightCombatant,
      leftAbilityId: randomLeftAbility,
      rightAbilityId: randomRightAbility,
      roundNumber: currentRound + 1,
      previousState,
    });
  };

  // Auto-execute rounds when in auto-battle mode
  useEffect(() => {
    if (isAutoBattle && battleStarted && !battleOver && !executeRoundMutation.isPending) {
      // Add a small delay to make the rounds visible
      const timer = setTimeout(() => {
        executeAutoBattleRound();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isAutoBattle, battleStarted, battleOver, battleRounds, executeRoundMutation.isPending]);

  // Filter abilities based on toggle state
  const getFilteredAbilities = (combatant: Combatant | null): Ability[] => {
    if (!combatant) return [];
    
    // If showing own abilities only, filter to those assigned to the character
    if (showOwnAbilities && combatant.type === 'character') {
      const characterData = combatant.data as Character;
      const ownedAbilityIds = Array.isArray(characterData.abilities) 
        ? characterData.abilities.map(id => String(id))
        : [];
      
      const filtered = combatant.abilities.filter(ability => 
        ownedAbilityIds.includes(String(ability.id))
      );
      
      // Fallback to all abilities if filtering yields zero options
      return filtered.length > 0 ? filtered : combatant.abilities;
    }
    
    // Otherwise, show all abilities
    return combatant.abilities;
  };
  
  const getCurrentState = (side: 'left' | 'right'): CombatantState | null => {
    if (battleRounds.length === 0) {
      const combatant = side === 'left' ? leftCombatant : rightCombatant;
      if (!combatant) return null;
      
      // Use currentHp and maxHp if available, otherwise use safe defaults
      const currentHp = combatant.data.currentHp ?? combatant.data.maxHp ?? 100;
      const maxHp = combatant.data.maxHp ?? 100;
      
      return {
        name: combatant.data.name,
        currentHp,
        maxHp,
        stats: {
          strength: combatant.data.strength,
          intelligence: combatant.data.intelligence,
          speed: combatant.data.speed,
          accuracy: combatant.data.accuracy,
          awareness: combatant.data.awareness,
          xFactor: combatant.data.xFactor,
        },
        activeEffects: [],
      };
    }
    
    const lastRound = battleRounds[battleRounds.length - 1];
    return side === 'left' ? lastRound.leftState : lastRound.rightState;
  };
  
  const renderCombatantStats = (state: CombatantState, side: 'left' | 'right') => {
    const getEffectiveStatValue = (baseStat: number, statType: string): { value: number; buff: number } => {
      const buff = state.activeEffects
        .filter(e => e.effectType.toLowerCase() === statType.toLowerCase())
        .reduce((sum, e) => sum + e.value, 0);
      return { value: baseStat + buff, buff };
    };
    
    const strengthData = getEffectiveStatValue(state.stats.strength, 'strength');
    const intelligenceData = getEffectiveStatValue(state.stats.intelligence, 'intelligence');
    const speedData = getEffectiveStatValue(state.stats.speed, 'speed');
    const accuracyData = getEffectiveStatValue(state.stats.accuracy, 'accuracy');
    const awarenessData = getEffectiveStatValue(state.stats.awareness, 'awareness');
    const xFactorData = getEffectiveStatValue(state.stats.xFactor, 'xFactor');
    
    const hpPercent = (state.currentHp / state.maxHp) * 100;
    const hpColor = hpPercent > 66 ? 'bg-green-500' : hpPercent > 33 ? 'bg-yellow-500' : 'bg-red-500';
    
    return (
      <Card className={`flex-1 ${side === 'left' ? 'border-l-4 border-l-blue-500' : 'border-r-4 border-r-red-500'}`}>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>{state.name}</span>
            <Badge variant={side === 'left' ? 'default' : 'destructive'}>
              {side === 'left' ? 'Left' : 'Right'}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* HP Bar */}
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="font-semibold flex items-center gap-1">
                  <Heart className="h-4 w-4" />
                  HP
                </span>
                <span>{state.currentHp} / {state.maxHp}</span>
              </div>
              <div className="w-full bg-muted rounded-full h-4">
                <div 
                  className={`${hpColor} h-4 rounded-full transition-all duration-300`}
                  style={{ width: `${Math.max(0, hpPercent)}%` }}
                />
              </div>
            </div>
            
            <Separator />
            
            {/* Stats */}
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex items-center gap-2">
                <Swords className="h-4 w-4 text-red-500" />
                <span>Strength:</span>
                <span className="font-bold">
                  {strengthData.value}
                  {strengthData.buff !== 0 && (
                    <span className={strengthData.buff > 0 ? 'text-green-500' : 'text-red-500'}>
                      {' '}({strengthData.buff > 0 ? '+' : ''}{strengthData.buff})
                    </span>
                  )}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-purple-500" />
                <span>Intelligence:</span>
                <span className="font-bold">
                  {intelligenceData.value}
                  {intelligenceData.buff !== 0 && (
                    <span className={intelligenceData.buff > 0 ? 'text-green-500' : 'text-red-500'}>
                      {' '}({intelligenceData.buff > 0 ? '+' : ''}{intelligenceData.buff})
                    </span>
                  )}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-blue-500" />
                <span>Speed:</span>
                <span className="font-bold">
                  {speedData.value}
                  {speedData.buff !== 0 && (
                    <span className={speedData.buff > 0 ? 'text-green-500' : 'text-red-500'}>
                      {' '}({speedData.buff > 0 ? '+' : ''}{speedData.buff})
                    </span>
                  )}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-orange-500" />
                <span>Accuracy:</span>
                <span className="font-bold">
                  {accuracyData.value}
                  {accuracyData.buff !== 0 && (
                    <span className={accuracyData.buff > 0 ? 'text-green-500' : 'text-red-500'}>
                      {' '}({accuracyData.buff > 0 ? '+' : ''}{accuracyData.buff})
                    </span>
                  )}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-cyan-500" />
                <span>Awareness:</span>
                <span className="font-bold">
                  {awarenessData.value}
                  {awarenessData.buff !== 0 && (
                    <span className={awarenessData.buff > 0 ? 'text-green-500' : 'text-red-500'}>
                      {' '}({awarenessData.buff > 0 ? '+' : ''}{awarenessData.buff})
                    </span>
                  )}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-yellow-500" />
                <span>X-Factor:</span>
                <span className="font-bold">
                  {xFactorData.value}
                  {xFactorData.buff !== 0 && (
                    <span className={xFactorData.buff > 0 ? 'text-green-500' : 'text-red-500'}>
                      {' '}({xFactorData.buff > 0 ? '+' : ''}{xFactorData.buff})
                    </span>
                  )}
                </span>
              </div>
            </div>
            
            {/* Active Effects */}
            {state.activeEffects.length > 0 && (
              <>
                <Separator />
                <div>
                  <p className="text-sm font-semibold mb-2">Active Effects:</p>
                  <div className="flex flex-wrap gap-1">
                    {state.activeEffects.map((effect, idx) => (
                      <Badge key={idx} variant="secondary" className="text-xs">
                        {effect.abilityName}: {effect.effectType} {effect.value > 0 ? '+' : ''}{effect.value} ({effect.remainingDuration}r)
                      </Badge>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };
  
  // Selection phase
  if (!battleStarted) {
    return (
      <div className="container mx-auto p-6 max-w-6xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
            <Shield className="h-8 w-8" />
            Battle Tester
          </h1>
          <p className="text-muted-foreground">
            Select two combatants to test the battle system
          </p>
        </div>

        {/* Ability Filter Toggle */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="ability-filter" className="text-base font-semibold">
                  Ability Filter
                </Label>
                <p className="text-sm text-muted-foreground">
                  Show {showOwnAbilities ? 'only assigned abilities' : 'all abilities'} for selected characters
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-sm font-medium ${!showOwnAbilities ? 'text-primary' : 'text-muted-foreground'}`}>
                  All
                </span>
                <Switch
                  id="ability-filter"
                  checked={showOwnAbilities}
                  onCheckedChange={setShowOwnAbilities}
                  data-testid="switch-ability-filter"
                />
                <span className={`text-sm font-medium ${showOwnAbilities ? 'text-primary' : 'text-muted-foreground'}`}>
                  Own
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Left Combatant Selection */}
          <Card className="border-l-4 border-l-blue-500">
            <CardHeader>
              <CardTitle>Left Combatant</CardTitle>
              <CardDescription>Select a character or NPC</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Characters</label>
                <Select onValueChange={(id) => handleSelectLeft('character', id)}>
                  <SelectTrigger data-testid="select-left-character">
                    <SelectValue placeholder="Select a character" />
                  </SelectTrigger>
                  <SelectContent>
                    {characters?.map(char => (
                      <SelectItem key={char.id} value={char.id.toString()}>
                        {char.name} (HP: {char.currentHp}/{char.maxHp})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">NPCs</label>
                <Select onValueChange={(id) => handleSelectLeft('npc', id)}>
                  <SelectTrigger data-testid="select-left-npc">
                    <SelectValue placeholder="Select an NPC" />
                  </SelectTrigger>
                  <SelectContent>
                    {npcs?.map(npc => (
                      <SelectItem key={npc.id} value={npc.id.toString()}>
                        {npc.name} (HP: {npc.currentHp}/{npc.maxHp})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {leftCombatant && (
                <div className="p-3 bg-muted rounded">
                  <p className="font-semibold">{leftCombatant.data.name}</p>
                  <p className="text-sm text-muted-foreground">
                    HP: {leftCombatant.type === 'character' 
                      ? `${(leftCombatant.data as Character).currentHp}/${(leftCombatant.data as Character).maxHp}`
                      : `${(leftCombatant.data as Npc).currentHp}/${(leftCombatant.data as Npc).maxHp}`}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
          
          {/* Right Combatant Selection */}
          <Card className="border-r-4 border-r-red-500">
            <CardHeader>
              <CardTitle>Right Combatant</CardTitle>
              <CardDescription>Select a character or NPC</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Characters</label>
                <Select onValueChange={(id) => handleSelectRight('character', id)}>
                  <SelectTrigger data-testid="select-right-character">
                    <SelectValue placeholder="Select a character" />
                  </SelectTrigger>
                  <SelectContent>
                    {characters?.map(char => (
                      <SelectItem key={char.id} value={char.id.toString()}>
                        {char.name} (HP: {char.currentHp}/{char.maxHp})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">NPCs</label>
                <Select onValueChange={(id) => handleSelectRight('npc', id)}>
                  <SelectTrigger data-testid="select-right-npc">
                    <SelectValue placeholder="Select an NPC" />
                  </SelectTrigger>
                  <SelectContent>
                    {npcs?.map(npc => (
                      <SelectItem key={npc.id} value={npc.id.toString()}>
                        {npc.name} (HP: {npc.currentHp}/{npc.maxHp})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {rightCombatant && (
                <div className="p-3 bg-muted rounded">
                  <p className="font-semibold">{rightCombatant.data.name}</p>
                  <p className="text-sm text-muted-foreground">
                    HP: {rightCombatant.type === 'character' 
                      ? `${(rightCombatant.data as Character).currentHp}/${(rightCombatant.data as Character).maxHp}`
                      : `${(rightCombatant.data as Npc).currentHp}/${(rightCombatant.data as Npc).maxHp}`}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        
        <div className="flex justify-center gap-4">
          <Button 
            size="lg"
            onClick={handleStartBattle}
            disabled={!leftCombatant || !rightCombatant}
            data-testid="button-start-battle"
          >
            <Play className="h-5 w-5 mr-2" />
            Start Battle
          </Button>
          <Button 
            size="lg"
            onClick={handleStartAutoBattle}
            disabled={!leftCombatant || !rightCombatant}
            variant="secondary"
            data-testid="button-auto-battle"
          >
            <Play className="h-5 w-5 mr-2" />
            Auto-Battle
          </Button>
        </div>
      </div>
    );
  }
  
  // Battle phase
  const leftState = getCurrentState('left');
  const rightState = getCurrentState('right');
  
  if (!leftState || !rightState) {
    return (
      <div className="container mx-auto p-6 max-w-6xl">
        <div className="text-center p-8">
          <p className="text-muted-foreground">Loading battle state...</p>
        </div>
      </div>
    );
  }
  
  // Summary view
  if (showSummary) {
    return (
      <div className="container mx-auto p-6 max-w-6xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
            <Trophy className="h-8 w-8" />
            Battle Summary
          </h1>
          <p className="text-muted-foreground">
            Round-by-round breakdown of the battle
          </p>
        </div>
        
        <ScrollArea className="h-[600px]">
          <div className="space-y-6">
            {battleRounds.map((round, idx) => (
              <Card key={idx}>
                <CardHeader>
                  <CardTitle>Round {round.round}</CardTitle>
                  <CardDescription>
                    {round.leftAction} vs {round.rightAction}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Events */}
                    <div>
                      <p className="font-semibold mb-2">Events:</p>
                      <div className="space-y-1">
                        {round.events.map((event, eventIdx) => (
                          <p 
                            key={eventIdx} 
                            className={`text-sm p-2 rounded ${
                              event.type === 'damage' ? 'bg-red-100 dark:bg-red-950 text-red-900 dark:text-red-100' :
                              event.type === 'heal' ? 'bg-green-100 dark:bg-green-950 text-green-900 dark:text-green-100' :
                              event.type === 'miss' ? 'bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100' :
                              event.type === 'gear_trigger' ? 'bg-purple-100 dark:bg-purple-950 text-purple-900 dark:text-purple-100' :
                              'bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-blue-100'
                            }`}
                          >
                            {event.message}
                          </p>
                        ))}
                      </div>
                    </div>
                    
                    {/* Debug Log */}
                    <div>
                      <p className="font-semibold mb-2">Battle Math:</p>
                      <div className="space-y-1 font-mono text-xs">
                        {round.debugLog.map((log, logIdx) => (
                          <p key={logIdx} className="text-muted-foreground">
                            {log}
                          </p>
                        ))}
                      </div>
                    </div>
                    
                    {/* Round End State */}
                    <div className="grid grid-cols-2 gap-4 pt-2 border-t">
                      <div>
                        <p className="font-semibold text-sm">{round.leftState.name}</p>
                        <p className="text-xs text-muted-foreground">HP: {round.leftState.currentHp}/{round.leftState.maxHp}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{round.rightState.name}</p>
                        <p className="text-xs text-muted-foreground">HP: {round.rightState.currentHp}/{round.rightState.maxHp}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
        
        <div className="flex gap-3 mt-6">
          <Button onClick={() => setShowSummary(false)} data-testid="button-back-to-battle">
            Back to Battle
          </Button>
          <Button onClick={handleNewBattle} variant="outline" data-testid="button-new-battle-from-summary">
            <RotateCcw className="h-4 w-4 mr-2" />
            New Battle
          </Button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
            <Shield className="h-8 w-8" />
            Battle Tester - Round {currentRound + 1}
          </h1>
          <p className="text-muted-foreground">
            Select abilities and execute battle rounds
          </p>
        </div>
        <Button 
          onClick={handleNewBattle} 
          variant="outline"
          data-testid="button-reset-battle"
        >
          <RotateCcw className="h-4 w-4 mr-2" />
          Reset
        </Button>
      </div>
      
      {/* Battle Over Banner */}
      {battleOver && (
        <Card className="mb-6 border-2 border-yellow-500 bg-yellow-50 dark:bg-yellow-950">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <Trophy className="h-12 w-12 mx-auto text-yellow-600 dark:text-yellow-400" />
              <div>
                <h2 className="text-2xl font-bold text-yellow-800 dark:text-yellow-200">Battle Over!</h2>
                <p className="text-lg mt-2 text-yellow-700 dark:text-yellow-300">Winner: <span className="font-bold text-yellow-900 dark:text-yellow-100">{winner}</span></p>
              </div>
              <div className="flex gap-3 justify-center">
                <Button onClick={() => setShowSummary(true)} data-testid="button-view-summary">
                  View Round-by-Round Summary
                </Button>
                <Button onClick={handleNewBattle} variant="outline" data-testid="button-new-battle">
                  <RotateCcw className="h-4 w-4 mr-2" />
                  New Battle
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Combatant Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {renderCombatantStats(leftState, 'left')}
        {renderCombatantStats(rightState, 'right')}
      </div>
      
      {/* Ability Selection */}
      {!battleOver && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Left Abilities */}
          <Card>
            <CardHeader>
              <CardTitle>Select {leftState.name}'s Action</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-2">
                {getFilteredAbilities(leftCombatant).map(ability => (
                  <Button
                    key={ability.id}
                    variant={leftAbilityId === ability.id ? 'default' : 'outline'}
                    onClick={() => setLeftAbilityId(ability.id)}
                    className="justify-start"
                    data-testid={`button-left-ability-${ability.id}`}
                  >
                    <span className="font-semibold">{ability.name}</span>
                    <span className="text-xs ml-auto text-muted-foreground">{ability.type}</span>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
          
          {/* Right Abilities */}
          <Card>
            <CardHeader>
              <CardTitle>Select {rightState.name}'s Action</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-2">
                {getFilteredAbilities(rightCombatant).map(ability => (
                  <Button
                    key={ability.id}
                    variant={rightAbilityId === ability.id ? 'default' : 'outline'}
                    onClick={() => setRightAbilityId(ability.id)}
                    className="justify-start"
                    data-testid={`button-right-ability-${ability.id}`}
                  >
                    <span className="font-semibold">{ability.name}</span>
                    <span className="text-xs ml-auto text-muted-foreground">{ability.type}</span>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
      
      {/* Execute Button */}
      {!battleOver && (
        <div className="flex justify-center mb-6">
          <Button
            size="lg"
            onClick={handleExecuteRound}
            disabled={!leftAbilityId && !rightAbilityId || executeRoundMutation.isPending}
            data-testid="button-execute-round"
          >
            {executeRoundMutation.isPending ? "Executing..." : `Execute Round ${currentRound + 1}`}
          </Button>
        </div>
      )}
      
      {/* Action Feed & Battle Math Log */}
      {battleRounds.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Action Feed */}
          <Card>
            <CardHeader>
              <CardTitle>Action Feed</CardTitle>
              <CardDescription>Combat events from all rounds</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-2">
                  {battleRounds.map((round) => (
                    <div key={round.round}>
                      <p className="font-semibold text-sm text-muted-foreground mb-1">Round {round.round}</p>
                      {round.events.map((event, idx) => (
                        <div 
                          key={idx}
                          className={`p-2 rounded text-sm mb-1 ${
                            event.type === 'damage' ? 'bg-red-100 dark:bg-red-950 text-red-900 dark:text-red-100' :
                            event.type === 'heal' ? 'bg-green-100 dark:bg-green-950 text-green-900 dark:text-green-100' :
                            event.type === 'miss' ? 'bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100' :
                            event.type === 'gear_trigger' ? 'bg-purple-100 dark:bg-purple-950 text-purple-900 dark:text-purple-100' :
                            'bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-blue-100'
                          }`}
                        >
                          {event.message}
                        </div>
                      ))}
                      <Separator className="my-2" />
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
          
          {/* Battle Math Log */}
          <Card>
            <CardHeader>
              <CardTitle>Battle Math Log</CardTitle>
              <CardDescription>Detailed combat calculations</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="font-mono text-xs space-y-2">
                  {battleRounds.map((round) => (
                    <div key={round.round}>
                      <p className="font-bold text-sm mb-1">Round {round.round}</p>
                      {round.debugLog.map((log, idx) => (
                        <p key={idx} className="text-muted-foreground">
                          {log}
                        </p>
                      ))}
                      <Separator className="my-2" />
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
