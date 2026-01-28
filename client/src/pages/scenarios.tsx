import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Plus, Pencil, Trash2, Swords, Shield, Sparkles, Users, UserCircle, Shuffle, LayoutGrid, Target, Skull, Play, Trophy, Clock, ChevronDown, ChevronUp, Heart, SkipForward, X, BarChart3, ArrowRight } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Scenario, Character, Npc, Faction, Image } from "@shared/schema";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface ScenarioCombatant {
  id: number;
  name: string;
  portrait: string | null;
  type: 'character' | 'npc';
  side: 1 | 2;
  currentHp: number;
  maxHp: number;
}

interface ScoreBreakdown {
  scoringEntryId: number;
  scoringEntryName: string;
  amount: number;
  pointsPerUnit: number;
  totalPoints: number;
}

interface CombatantScore {
  combatantId: number;
  combatantName: string;
  side: 1 | 2;
  damageDealt: number;
  kills: number;
  totalPoints: number;
  breakdown: ScoreBreakdown[];
}

interface RoundScore {
  round: number;
  side1DamageDealt: number;
  side2DamageDealt: number;
  side1PointsEarned: number;
  side2PointsEarned: number;
}

interface MatchScoring {
  side1Score: CombatantScore;
  side2Score: CombatantScore;
  roundScores: RoundScore[];
}

interface BattleMatch {
  matchId: string;
  side1Combatant: ScenarioCombatant;
  side2Combatant: ScenarioCombatant;
  winner: ScenarioCombatant | null;
  rounds: number;
  log: string[];
  scoring: MatchScoring;
}

interface ScoringEntry {
  id: number;
  name: string;
  description: string | null;
  points: number;
  pointsPer: string;
}

interface ScenarioScoreSummary {
  side1TotalPoints: number;
  side2TotalPoints: number;
  combatantScores: CombatantScore[];
  scoringEntriesUsed: ScoringEntry[];
}

interface TeamBattleAction {
  attackerId: string;
  attackerName: string;
  defenderId: string;
  defenderName: string;
  abilityId: number | null;
  abilityUsed: string | null;
  damage: number;
  hit: boolean;
  attackerHpBefore: number;
  attackerHpAfter: number;
  defenderHpBefore: number;
  defenderHpAfter: number;
  defenderDied: boolean;
  debugLog: string[];
  effectResults?: Array<{
    targetId: string;
    targetName: string;
    effectType: 'damage' | 'heal' | 'buff' | 'debuff';
    stat?: string;
    value: number;
    duration?: number;
  }>;
}

interface TeamBattleRoundLog {
  roundNumber: number;
  initiativeOrder: { participantId: string; totalInitiative: number }[];
  actions: TeamBattleAction[];
  matchesFormed: { combatant1Id: string; combatant2Id: string }[];
  deaths: string[];
  endOfRoundState?: {
    side1Alive: number;
    side2Alive: number;
  };
}

interface TeamBattleParticipant {
  id: string;
  sourceId: number;
  name: string;
  type: 'character' | 'npc';
  side: 1 | 2;
  currentHp: number;
  maxHp: number;
  isAlive: boolean;
}

interface TeamBattleStats {
  totalDamageDealt: number;
  totalKills: number;
  survivors: number;
}

interface TeamBattleResult {
  winningSide: 1 | 2 | null;
  totalRounds: number;
  side1Participants: TeamBattleParticipant[];
  side2Participants: TeamBattleParticipant[];
  roundLogs: TeamBattleRoundLog[];
  side1Stats: TeamBattleStats;
  side2Stats: TeamBattleStats;
}

interface ScenarioExecutionResult {
  scenarioId: number;
  scenarioName: string;
  scenarioType: string;
  side1: ScenarioCombatant[];
  side2: ScenarioCombatant[];
  matches: BattleMatch[];
  side1Wins: number;
  side2Wins: number;
  overallWinner: 'side1' | 'side2' | 'tie';
  executionTime: number;
  summary: string[];
  scoringSummary: ScenarioScoreSummary;
  teamBattleResult?: TeamBattleResult;
  totalRounds?: number;
  side1Survivors?: number;
  side2Survivors?: number;
}

interface SteppedExecutionResult {
  executionId: string;
  scenarioId: number;
  scenarioName: string;
  scenarioType: string;
  currentRound: number;
  isComplete: boolean;
  side1: ScenarioCombatant[];
  side2: ScenarioCombatant[];
  teamBattleResult: TeamBattleResult & { isComplete: boolean };
  scoringSummary?: ScenarioScoreSummary;
}

type TestMode = 'auto' | 'round';

const scenarioFormSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name must be 100 characters or less"),
  description: z.string().max(500, "Description must be 500 characters or less").optional().nullable(),
  type: z.enum(["pvp", "pve", "trait"]),
  config: z.record(z.any()).default({}),
});

type ScenarioFormValues = z.infer<typeof scenarioFormSchema>;

interface PvpConfig {
  selectionMode: 'random' | 'all' | 'specific';
  battleType?: 'team' | 'freeForAll';
  randomConfig?: {
    side1Count: number;
    side2Count: number;
    ffaCount?: number;
  };
  specificConfig?: {
    mode: 'faction' | 'characters';
    side1: { factionIds?: number[]; characterIds?: number[] };
    side2: { factionIds?: number[]; characterIds?: number[] };
    ffaCharacterIds?: number[];
    ffaFactionIds?: number[];
  };
}

interface PveConfig {
  playerSelection: {
    mode: 'random' | 'all' | 'specific';
    specificConfig?: {
      type: 'faction' | 'characters';
      factionIds?: number[];
      characterIds?: number[];
    };
  };
  npcSelection: {
    mode: 'random' | 'specific';
    randomCount?: number;
    specificConfig?: Array<{ npcId: number; count: number }>;
  };
}

const TYPE_OPTIONS = [
  { value: "pvp", label: "PVP", icon: Swords, description: "Player vs Player battle" },
  { value: "pve", label: "PVE", icon: Shield, description: "Player vs Environment" },
  { value: "trait", label: "Trait", icon: Sparkles, description: "Trait-based scenario (future)" },
] as const;

const SELECTION_MODE_OPTIONS = [
  { value: "random", label: "Random", icon: Shuffle, description: "Random selection" },
  { value: "all", label: "All", icon: LayoutGrid, description: "All active characters" },
  { value: "specific", label: "Specific", icon: Target, description: "Choose specific" },
] as const;

export default function ScenariosPage() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isTestDialogOpen, setIsTestDialogOpen] = useState(false);
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(null);
  const [executionResult, setExecutionResult] = useState<ScenarioExecutionResult | null>(null);
  const [expandedMatches, setExpandedMatches] = useState<Set<string>>(new Set());
  
  // Stepped execution state
  const [testMode, setTestMode] = useState<TestMode>('auto');
  const [steppedExecution, setSteppedExecution] = useState<SteppedExecutionResult | null>(null);
  const [isSteppedMode, setIsSteppedMode] = useState(false);
  
  const { toast } = useToast();
  const queryClientInstance = useQueryClient();

  const { data: scenarios = [], isLoading } = useQuery<Scenario[]>({
    queryKey: ["/api/scenarios"],
  });

  const { data: characters = [] } = useQuery<Character[]>({
    queryKey: ["/api/characters"],
  });

  const { data: npcs = [] } = useQuery<Npc[]>({
    queryKey: ["/api/npcs"],
  });

  const { data: factions = [] } = useQuery<Faction[]>({
    queryKey: ["/api/factions"],
  });

  const { data: images = [] } = useQuery<Image[]>({
    queryKey: ["/api/images"],
  });

  // Helper to get faction thumbnail image
  const getFactionThumbnail = (factionId: number): string | null => {
    const faction = factions.find(f => f.id === factionId);
    if (!faction?.thumbnailId) return null;
    const image = images.find(img => img.id === faction.thumbnailId);
    return image?.imageData || null;
  };

  // Helper to determine if scenario is faction-based
  const isFactionBasedScenario = (scenario: Scenario | null): boolean => {
    if (!scenario) return false;
    const config = scenario.config as PvpConfig | PveConfig | undefined;
    if (scenario.type === 'pvp' && config) {
      const pvpConfig = config as PvpConfig;
      return pvpConfig.selectionMode === 'specific' && pvpConfig.specificConfig?.mode === 'faction';
    }
    if (scenario.type === 'pve' && config) {
      const pveConfig = config as PveConfig;
      return pveConfig.playerSelection?.mode === 'specific' && pveConfig.playerSelection?.specificConfig?.type === 'faction';
    }
    return false;
  };

  // Helper to get faction IDs from scenario config
  const getScenarioFactionIds = (scenario: Scenario | null): { side1: number[], side2: number[] } => {
    if (!scenario) return { side1: [], side2: [] };
    const config = scenario.config as PvpConfig | undefined;
    if (scenario.type === 'pvp' && config?.specificConfig?.mode === 'faction') {
      return {
        side1: config.specificConfig.side1?.factionIds || [],
        side2: config.specificConfig.side2?.factionIds || [],
      };
    }
    return { side1: [], side2: [] };
  };

  // Helper to check if a scenario is Free-For-All
  const isFreeForAllScenario = (scenario: Scenario | null): boolean => {
    if (!scenario) return false;
    if (scenario.type !== 'pvp') return false;
    const config = scenario.config as PvpConfig | undefined;
    return config?.battleType === 'freeForAll';
  };

  const form = useForm<ScenarioFormValues>({
    resolver: zodResolver(scenarioFormSchema),
    defaultValues: {
      name: "",
      description: "",
      type: "pvp",
      config: {},
    },
  });

  const watchedType = useWatch({ control: form.control, name: "type" });
  const watchedConfig = useWatch({ control: form.control, name: "config" });

  const [pvpSelectionMode, setPvpSelectionMode] = useState<'random' | 'all' | 'specific'>('random');
  const [pvpBattleType, setPvpBattleType] = useState<'team' | 'freeForAll'>('team');
  const [pvpRandomSide1Count, setPvpRandomSide1Count] = useState(1);
  const [pvpRandomSide2Count, setPvpRandomSide2Count] = useState(1);
  const [pvpRandomFfaCount, setPvpRandomFfaCount] = useState(3);
  const [pvpSpecificMode, setPvpSpecificMode] = useState<'faction' | 'characters'>('faction');
  const [pvpSide1Factions, setPvpSide1Factions] = useState<number[]>([]);
  const [pvpSide2Factions, setPvpSide2Factions] = useState<number[]>([]);
  const [pvpSide1Characters, setPvpSide1Characters] = useState<number[]>([]);
  const [pvpSide2Characters, setPvpSide2Characters] = useState<number[]>([]);
  const [pvpFfaCharacters, setPvpFfaCharacters] = useState<number[]>([]);
  const [pvpFfaFactions, setPvpFfaFactions] = useState<number[]>([]);

  const [pvePlayerMode, setPvePlayerMode] = useState<'random' | 'all' | 'specific'>('random');
  const [pvePlayerSpecificType, setPvePlayerSpecificType] = useState<'faction' | 'characters'>('faction');
  const [pvePlayerFactions, setPvePlayerFactions] = useState<number[]>([]);
  const [pvePlayerCharacters, setPvePlayerCharacters] = useState<number[]>([]);
  const [pveNpcMode, setPveNpcMode] = useState<'random' | 'specific'>('random');
  const [pveNpcRandomCount, setPveNpcRandomCount] = useState(1);
  const [pveNpcSpecific, setPveNpcSpecific] = useState<Array<{ npcId: number; count: number }>>([]);

  const resetConfigState = () => {
    setPvpSelectionMode('random');
    setPvpBattleType('team');
    setPvpRandomSide1Count(1);
    setPvpRandomSide2Count(1);
    setPvpRandomFfaCount(3);
    setPvpSpecificMode('faction');
    setPvpSide1Factions([]);
    setPvpSide2Factions([]);
    setPvpSide1Characters([]);
    setPvpSide2Characters([]);
    setPvpFfaCharacters([]);
    setPvpFfaFactions([]);
    setPvePlayerMode('random');
    setPvePlayerSpecificType('faction');
    setPvePlayerFactions([]);
    setPvePlayerCharacters([]);
    setPveNpcMode('random');
    setPveNpcRandomCount(1);
    setPveNpcSpecific([]);
  };

  const loadConfigFromScenario = (scenario: Scenario) => {
    resetConfigState();
    const config = scenario.config as Record<string, any>;
    
    if (scenario.type === 'pvp' && config) {
      setPvpSelectionMode(config.selectionMode || 'random');
      setPvpBattleType(config.battleType || 'team');
      if (config.randomConfig) {
        setPvpRandomSide1Count(config.randomConfig.side1Count || 1);
        setPvpRandomSide2Count(config.randomConfig.side2Count || 1);
        setPvpRandomFfaCount(config.randomConfig.ffaCount || 3);
      }
      if (config.specificConfig) {
        setPvpSpecificMode(config.specificConfig.mode || 'faction');
        setPvpSide1Factions(config.specificConfig.side1?.factionIds || []);
        setPvpSide2Factions(config.specificConfig.side2?.factionIds || []);
        setPvpSide1Characters(config.specificConfig.side1?.characterIds || []);
        setPvpSide2Characters(config.specificConfig.side2?.characterIds || []);
        setPvpFfaCharacters(config.specificConfig.ffaCharacterIds || []);
        setPvpFfaFactions(config.specificConfig.ffaFactionIds || []);
      }
    } else if (scenario.type === 'pve' && config) {
      if (config.playerSelection) {
        setPvePlayerMode(config.playerSelection.mode || 'random');
        if (config.playerSelection.specificConfig) {
          setPvePlayerSpecificType(config.playerSelection.specificConfig.type || 'faction');
          setPvePlayerFactions(config.playerSelection.specificConfig.factionIds || []);
          setPvePlayerCharacters(config.playerSelection.specificConfig.characterIds || []);
        }
      }
      if (config.npcSelection) {
        setPveNpcMode(config.npcSelection.mode || 'random');
        setPveNpcRandomCount(config.npcSelection.randomCount || 1);
        setPveNpcSpecific(config.npcSelection.specificConfig || []);
      }
    }
  };

  const buildConfig = (): Record<string, any> => {
    if (watchedType === 'pvp') {
      const config: PvpConfig = { 
        selectionMode: pvpSelectionMode,
        battleType: pvpBattleType,
      };
      if (pvpSelectionMode === 'random') {
        if (pvpBattleType === 'freeForAll') {
          config.randomConfig = {
            side1Count: 0,
            side2Count: 0,
            ffaCount: pvpRandomFfaCount,
          };
        } else {
          config.randomConfig = {
            side1Count: pvpRandomSide1Count,
            side2Count: pvpRandomSide2Count,
          };
        }
      } else if (pvpSelectionMode === 'specific') {
        if (pvpBattleType === 'freeForAll') {
          config.specificConfig = {
            mode: pvpSpecificMode,
            side1: { factionIds: [], characterIds: [] },
            side2: { factionIds: [], characterIds: [] },
            ffaCharacterIds: pvpSpecificMode === 'characters' ? pvpFfaCharacters : undefined,
            ffaFactionIds: pvpSpecificMode === 'faction' ? pvpFfaFactions : undefined,
          };
        } else {
          config.specificConfig = {
            mode: pvpSpecificMode,
            side1: pvpSpecificMode === 'faction' 
              ? { factionIds: pvpSide1Factions } 
              : { characterIds: pvpSide1Characters },
            side2: pvpSpecificMode === 'faction' 
              ? { factionIds: pvpSide2Factions } 
              : { characterIds: pvpSide2Characters },
          };
        }
      }
      return config;
    } else if (watchedType === 'pve') {
      const config: PveConfig = {
        playerSelection: {
          mode: pvePlayerMode,
        },
        npcSelection: {
          mode: pveNpcMode,
        },
      };
      if (pvePlayerMode === 'specific') {
        config.playerSelection.specificConfig = {
          type: pvePlayerSpecificType,
          ...(pvePlayerSpecificType === 'faction' 
            ? { factionIds: pvePlayerFactions } 
            : { characterIds: pvePlayerCharacters }),
        };
      }
      if (pveNpcMode === 'random') {
        config.npcSelection.randomCount = pveNpcRandomCount;
      } else {
        config.npcSelection.specificConfig = pveNpcSpecific;
      }
      return config;
    }
    return {};
  };

  useEffect(() => {
    if (selectedScenario && isEditDialogOpen) {
      form.reset({
        name: selectedScenario.name,
        description: selectedScenario.description || "",
        type: selectedScenario.type as ScenarioFormValues["type"],
        config: selectedScenario.config as Record<string, any>,
      });
      loadConfigFromScenario(selectedScenario);
    }
  }, [selectedScenario, isEditDialogOpen, form]);

  const createMutation = useMutation({
    mutationFn: (data: ScenarioFormValues) => apiRequest("POST", "/api/scenarios", data),
    onSuccess: () => {
      queryClientInstance.invalidateQueries({ queryKey: ["/api/scenarios"] });
      setIsCreateDialogOpen(false);
      form.reset();
      resetConfigState();
      toast({
        title: "Scenario created",
        description: "The scenario has been successfully created.",
      });
    },
    onError: () => {
      toast({
        title: "Create failed",
        description: "Failed to create the scenario. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: ScenarioFormValues }) =>
      apiRequest("PUT", `/api/scenarios/${id}`, data),
    onSuccess: () => {
      queryClientInstance.invalidateQueries({ queryKey: ["/api/scenarios"] });
      setIsEditDialogOpen(false);
      setSelectedScenario(null);
      toast({
        title: "Scenario updated",
        description: "The scenario has been successfully updated.",
      });
    },
    onError: () => {
      toast({
        title: "Update failed",
        description: "Failed to update the scenario. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/scenarios/${id}`),
    onSuccess: () => {
      queryClientInstance.invalidateQueries({ queryKey: ["/api/scenarios"] });
      toast({
        title: "Scenario deleted",
        description: "The scenario has been successfully deleted.",
      });
    },
    onError: () => {
      toast({
        title: "Delete failed",
        description: "Failed to delete the scenario. Please try again.",
        variant: "destructive",
      });
    },
  });

  const executeMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("POST", `/api/scenarios/${id}/execute`);
      return response.json() as Promise<ScenarioExecutionResult>;
    },
    onSuccess: (result) => {
      setExecutionResult(result);
      setExpandedMatches(new Set());
      setIsSteppedMode(false);
      toast({
        title: "Scenario executed",
        description: `Execution completed in ${result.executionTime}ms with ${result.matches?.length ?? 0} matches.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Execution failed",
        description: error?.message || "Failed to execute the scenario. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Start stepped execution mutation
  const startSteppedMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("POST", `/api/scenarios/${id}/execute-stepped/start`);
      return response.json() as Promise<SteppedExecutionResult>;
    },
    onSuccess: (result) => {
      setSteppedExecution(result);
      setExecutionResult(null);
      setIsSteppedMode(true);
      toast({
        title: "Round Test started",
        description: `Starting scenario with ${result.side1.length} vs ${result.side2.length} combatants. Round ${result.currentRound} ready.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to start Round Test",
        description: error?.message || "Could not start stepped execution.",
        variant: "destructive",
      });
    },
  });

  // Advance stepped execution mutation
  const advanceSteppedMutation = useMutation({
    mutationFn: async (executionId: string) => {
      const response = await apiRequest("POST", `/api/scenarios/execute-stepped/${executionId}/advance`);
      return response.json() as Promise<SteppedExecutionResult>;
    },
    onSuccess: (result) => {
      setSteppedExecution(result);
      if (result.isComplete) {
        toast({
          title: "Battle complete!",
          description: `Finished in ${result.currentRound} rounds. ${result.teamBattleResult.winningSide ? `Side ${result.teamBattleResult.winningSide} wins!` : 'Draw!'}`,
        });
      } else {
        toast({
          title: `Round ${result.currentRound} complete`,
          description: `Side 1: ${result.teamBattleResult.side1Participants.filter(p => p.isAlive).length} alive | Side 2: ${result.teamBattleResult.side2Participants.filter(p => p.isAlive).length} alive`,
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Failed to advance round",
        description: error?.message || "Could not advance to next round.",
        variant: "destructive",
      });
    },
  });

  // Cancel stepped execution mutation
  const cancelSteppedMutation = useMutation({
    mutationFn: async (executionId: string) => {
      await apiRequest("DELETE", `/api/scenarios/execute-stepped/${executionId}`);
    },
    onSuccess: () => {
      setSteppedExecution(null);
      setIsSteppedMode(false);
      toast({
        title: "Round Test cancelled",
        description: "Stepped execution has been cancelled.",
      });
    },
  });

  const handleTestScenario = (scenario: Scenario) => {
    setSelectedScenario(scenario);
    setExecutionResult(null);
    setSteppedExecution(null);
    setExpandedMatches(new Set());
    setIsTestDialogOpen(true);
    // Don't auto-execute - wait for mode selection
  };

  const handleStartTest = () => {
    if (!selectedScenario) return;
    
    if (testMode === 'auto') {
      setIsSteppedMode(false);
      executeMutation.mutate(selectedScenario.id);
    } else {
      startSteppedMutation.mutate(selectedScenario.id);
    }
  };

  const handleNextRound = () => {
    if (!steppedExecution) return;
    advanceSteppedMutation.mutate(steppedExecution.executionId);
  };

  const handleCancelStepped = () => {
    if (!steppedExecution) return;
    cancelSteppedMutation.mutate(steppedExecution.executionId);
  };

  const toggleMatchExpanded = (matchId: string) => {
    const newSet = new Set(expandedMatches);
    if (newSet.has(matchId)) {
      newSet.delete(matchId);
    } else {
      newSet.add(matchId);
    }
    setExpandedMatches(newSet);
  };

  const onSubmit = (data: ScenarioFormValues) => {
    const config = buildConfig();
    const submitData = { ...data, config };
    
    if (selectedScenario) {
      updateMutation.mutate({ id: selectedScenario.id, data: submitData });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const openCreateDialog = () => {
    form.reset({
      name: "",
      description: "",
      type: "pvp",
      config: {},
    });
    resetConfigState();
    setSelectedScenario(null);
    setIsCreateDialogOpen(true);
  };

  const openEditDialog = (scenario: Scenario) => {
    setSelectedScenario(scenario);
    setIsEditDialogOpen(true);
  };

  const getTypeIcon = (type: string) => {
    const option = TYPE_OPTIONS.find(o => o.value === type);
    if (!option) return <Swords className="h-4 w-4" />;
    const Icon = option.icon;
    return <Icon className="h-4 w-4" />;
  };

  const getTypeLabel = (type: string) => {
    const option = TYPE_OPTIONS.find(o => o.value === type);
    return option?.label || type.toUpperCase();
  };

  const getConfigSummary = (scenario: Scenario) => {
    const config = scenario.config as Record<string, any>;
    if (!config) return "No configuration";

    if (scenario.type === 'pvp') {
      const mode = config.selectionMode || 'random';
      if (mode === 'random') {
        const side1Count = config.randomConfig?.side1Count || 1;
        const side2Count = config.randomConfig?.side2Count || 1;
        return `Random: ${side1Count} vs ${side2Count}`;
      }
      if (mode === 'all') return "All active characters";
      if (mode === 'specific') {
        const specificMode = config.specificConfig?.mode || 'faction';
        return `Specific ${specificMode === 'faction' ? 'factions' : 'characters'}`;
      }
    } else if (scenario.type === 'pve') {
      const playerMode = config.playerSelection?.mode || 'random';
      const npcMode = config.npcSelection?.mode || 'random';
      return `Players: ${playerMode}, NPCs: ${npcMode}`;
    } else if (scenario.type === 'trait') {
      return "Trait-based (future)";
    }
    return "Custom configuration";
  };

  const toggleFaction = (factionId: number, side: 'side1' | 'side2', isPvp: boolean) => {
    if (isPvp) {
      if (side === 'side1') {
        setPvpSide1Factions(prev => 
          prev.includes(factionId) ? prev.filter(id => id !== factionId) : [...prev, factionId]
        );
      } else {
        setPvpSide2Factions(prev => 
          prev.includes(factionId) ? prev.filter(id => id !== factionId) : [...prev, factionId]
        );
      }
    } else {
      setPvePlayerFactions(prev => 
        prev.includes(factionId) ? prev.filter(id => id !== factionId) : [...prev, factionId]
      );
    }
  };

  const toggleCharacter = (characterId: number, side: 'side1' | 'side2', isPvp: boolean) => {
    if (isPvp) {
      if (side === 'side1') {
        setPvpSide1Characters(prev => 
          prev.includes(characterId) ? prev.filter(id => id !== characterId) : [...prev, characterId]
        );
      } else {
        setPvpSide2Characters(prev => 
          prev.includes(characterId) ? prev.filter(id => id !== characterId) : [...prev, characterId]
        );
      }
    } else {
      setPvePlayerCharacters(prev => 
        prev.includes(characterId) ? prev.filter(id => id !== characterId) : [...prev, characterId]
      );
    }
  };

  const addNpcSelection = () => {
    if (npcs.length > 0) {
      setPveNpcSpecific(prev => [...prev, { npcId: npcs[0].id, count: 1 }]);
    }
  };

  const removeNpcSelection = (index: number) => {
    setPveNpcSpecific(prev => prev.filter((_, i) => i !== index));
  };

  const updateNpcSelection = (index: number, field: 'npcId' | 'count', value: number) => {
    setPveNpcSpecific(prev => prev.map((item, i) => 
      i === index ? { ...item, [field]: value } : item
    ));
  };

  const ScenarioFormContent = ({ isEdit }: { isEdit: boolean }) => (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input 
                  placeholder="Enter scenario name" 
                  {...field} 
                  data-testid="input-scenario-name"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description (Optional)</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Enter description" 
                  rows={2}
                  {...field} 
                  value={field.value || ""}
                  data-testid="input-scenario-description"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Type</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger data-testid="select-scenario-type">
                    <SelectValue placeholder="Select scenario type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {TYPE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      <div className="flex items-center gap-2">
                        <option.icon className="h-4 w-4" />
                        <span>{option.label}</span>
                        <span className="text-xs text-muted-foreground ml-2">- {option.description}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        {watchedType === 'pvp' && (
          <div className="border rounded-lg p-4 space-y-4 bg-muted/30">
            <h4 className="font-medium flex items-center gap-2">
              <Swords className="h-4 w-4" />
              PVP Configuration
            </h4>
            
            <div className="space-y-2">
              <Label>Character Selection Mode</Label>
              <Select value={pvpSelectionMode} onValueChange={(v) => setPvpSelectionMode(v as any)}>
                <SelectTrigger data-testid="select-pvp-selection-mode">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SELECTION_MODE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      <div className="flex items-center gap-2">
                        <option.icon className="h-4 w-4" />
                        <span>{option.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Battle Type</Label>
              <Select value={pvpBattleType} onValueChange={(v) => setPvpBattleType(v as 'team' | 'freeForAll')}>
                <SelectTrigger data-testid="select-pvp-battle-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="team">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      <span>Team vs Team</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="freeForAll">
                    <div className="flex items-center gap-2">
                      <Skull className="h-4 w-4" />
                      <span>Free-For-All</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {pvpBattleType === 'team' 
                  ? 'Characters fight in two opposing teams' 
                  : 'Every character fights against everyone else'}
              </p>
            </div>

            {pvpSelectionMode === 'random' && pvpBattleType === 'team' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Side 1 Characters</Label>
                    <Input
                      type="number"
                      min={1}
                      max={10}
                      value={pvpRandomSide1Count}
                      onChange={(e) => setPvpRandomSide1Count(Math.max(1, parseInt(e.target.value) || 1))}
                      data-testid="input-pvp-side1-count"
                    />
                    <p className="text-xs text-muted-foreground">Number of random characters</p>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Side 2 Characters</Label>
                    <Input
                      type="number"
                      min={1}
                      max={10}
                      value={pvpRandomSide2Count}
                      onChange={(e) => setPvpRandomSide2Count(Math.max(1, parseInt(e.target.value) || 1))}
                      data-testid="input-pvp-side2-count"
                    />
                    <p className="text-xs text-muted-foreground">Number of random characters</p>
                  </div>
                </div>
              </div>
            )}

            {pvpSelectionMode === 'random' && pvpBattleType === 'freeForAll' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Number of Combatants</Label>
                  <Input
                    type="number"
                    min={3}
                    max={20}
                    value={pvpRandomFfaCount}
                    onChange={(e) => setPvpRandomFfaCount(Math.max(3, parseInt(e.target.value) || 3))}
                    data-testid="input-pvp-ffa-count"
                  />
                  <p className="text-xs text-muted-foreground">Number of random characters to battle (minimum 3)</p>
                </div>
              </div>
            )}

            {pvpSelectionMode === 'specific' && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Selection Type</Label>
                  <Select value={pvpSpecificMode} onValueChange={(v) => setPvpSpecificMode(v as any)}>
                    <SelectTrigger data-testid="select-pvp-specific-mode">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="faction">
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4" />
                          <span>By Faction</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="characters">
                        <div className="flex items-center gap-2">
                          <UserCircle className="h-4 w-4" />
                          <span>By Characters</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Team mode - two sides */}
                {pvpBattleType === 'team' && pvpSpecificMode === 'faction' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Side 1 Factions</Label>
                      <ScrollArea className="h-32 border rounded-md p-2">
                        {factions.map((faction) => (
                          <div key={faction.id} className="flex items-center space-x-2 py-1">
                            <Checkbox
                              id={`side1-faction-${faction.id}`}
                              checked={pvpSide1Factions.includes(faction.id)}
                              onCheckedChange={() => toggleFaction(faction.id, 'side1', true)}
                              data-testid={`checkbox-side1-faction-${faction.id}`}
                            />
                            <Label htmlFor={`side1-faction-${faction.id}`} className="text-sm">
                              {faction.name}
                            </Label>
                          </div>
                        ))}
                        {factions.length === 0 && (
                          <p className="text-xs text-muted-foreground">No factions available</p>
                        )}
                      </ScrollArea>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Side 2 Factions</Label>
                      <ScrollArea className="h-32 border rounded-md p-2">
                        {factions.map((faction) => (
                          <div key={faction.id} className="flex items-center space-x-2 py-1">
                            <Checkbox
                              id={`side2-faction-${faction.id}`}
                              checked={pvpSide2Factions.includes(faction.id)}
                              onCheckedChange={() => toggleFaction(faction.id, 'side2', true)}
                              data-testid={`checkbox-side2-faction-${faction.id}`}
                            />
                            <Label htmlFor={`side2-faction-${faction.id}`} className="text-sm">
                              {faction.name}
                            </Label>
                          </div>
                        ))}
                        {factions.length === 0 && (
                          <p className="text-xs text-muted-foreground">No factions available</p>
                        )}
                      </ScrollArea>
                    </div>
                  </div>
                )}

                {pvpBattleType === 'team' && pvpSpecificMode === 'characters' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Side 1 Characters</Label>
                      <ScrollArea className="h-32 border rounded-md p-2">
                        {characters.map((character) => (
                          <div key={character.id} className="flex items-center space-x-2 py-1">
                            <Checkbox
                              id={`side1-char-${character.id}`}
                              checked={pvpSide1Characters.includes(character.id)}
                              onCheckedChange={() => toggleCharacter(character.id, 'side1', true)}
                              data-testid={`checkbox-side1-character-${character.id}`}
                            />
                            <Label htmlFor={`side1-char-${character.id}`} className="text-sm">
                              {character.name}
                            </Label>
                          </div>
                        ))}
                        {characters.length === 0 && (
                          <p className="text-xs text-muted-foreground">No characters available</p>
                        )}
                      </ScrollArea>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Side 2 Characters</Label>
                      <ScrollArea className="h-32 border rounded-md p-2">
                        {characters.map((character) => (
                          <div key={character.id} className="flex items-center space-x-2 py-1">
                            <Checkbox
                              id={`side2-char-${character.id}`}
                              checked={pvpSide2Characters.includes(character.id)}
                              onCheckedChange={() => toggleCharacter(character.id, 'side2', true)}
                              data-testid={`checkbox-side2-character-${character.id}`}
                            />
                            <Label htmlFor={`side2-char-${character.id}`} className="text-sm">
                              {character.name}
                            </Label>
                          </div>
                        ))}
                        {characters.length === 0 && (
                          <p className="text-xs text-muted-foreground">No characters available</p>
                        )}
                      </ScrollArea>
                    </div>
                  </div>
                )}

                {/* Free-For-All mode - single list */}
                {pvpBattleType === 'freeForAll' && pvpSpecificMode === 'faction' && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Factions (All will fight each other)</Label>
                    <ScrollArea className="h-40 border rounded-md p-2">
                      {factions.map((faction) => (
                        <div key={faction.id} className="flex items-center space-x-2 py-1">
                          <Checkbox
                            id={`ffa-faction-${faction.id}`}
                            checked={pvpFfaFactions.includes(faction.id)}
                            onCheckedChange={() => {
                              setPvpFfaFactions(prev => 
                                prev.includes(faction.id) 
                                  ? prev.filter(id => id !== faction.id)
                                  : [...prev, faction.id]
                              );
                            }}
                            data-testid={`checkbox-ffa-faction-${faction.id}`}
                          />
                          <Label htmlFor={`ffa-faction-${faction.id}`} className="text-sm">
                            {faction.name}
                          </Label>
                        </div>
                      ))}
                      {factions.length === 0 && (
                        <p className="text-xs text-muted-foreground">No factions available</p>
                      )}
                    </ScrollArea>
                    <p className="text-xs text-muted-foreground">
                      Selected: {pvpFfaFactions.length} faction(s)
                    </p>
                  </div>
                )}

                {pvpBattleType === 'freeForAll' && pvpSpecificMode === 'characters' && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Characters (All will fight each other)</Label>
                    <ScrollArea className="h-40 border rounded-md p-2">
                      {characters.map((character) => (
                        <div key={character.id} className="flex items-center space-x-2 py-1">
                          <Checkbox
                            id={`ffa-char-${character.id}`}
                            checked={pvpFfaCharacters.includes(character.id)}
                            onCheckedChange={() => {
                              setPvpFfaCharacters(prev => 
                                prev.includes(character.id) 
                                  ? prev.filter(id => id !== character.id)
                                  : [...prev, character.id]
                              );
                            }}
                            data-testid={`checkbox-ffa-character-${character.id}`}
                          />
                          <Label htmlFor={`ffa-char-${character.id}`} className="text-sm">
                            {character.name}
                          </Label>
                        </div>
                      ))}
                      {characters.length === 0 && (
                        <p className="text-xs text-muted-foreground">No characters available</p>
                      )}
                    </ScrollArea>
                    <p className="text-xs text-muted-foreground">
                      Selected: {pvpFfaCharacters.length} character(s)
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {watchedType === 'pve' && (
          <div className="border rounded-lg p-4 space-y-4 bg-muted/30">
            <h4 className="font-medium flex items-center gap-2">
              <Shield className="h-4 w-4" />
              PVE Configuration
            </h4>
            
            <div className="border-b pb-4 space-y-4">
              <h5 className="text-sm font-medium flex items-center gap-2">
                <Users className="h-4 w-4" />
                Player Characters
              </h5>
              
              <div className="space-y-2">
                <Label>Selection Mode</Label>
                <Select value={pvePlayerMode} onValueChange={(v) => setPvePlayerMode(v as any)}>
                  <SelectTrigger data-testid="select-pve-player-mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SELECTION_MODE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        <div className="flex items-center gap-2">
                          <option.icon className="h-4 w-4" />
                          <span>{option.label}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {pvePlayerMode === 'specific' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Selection Type</Label>
                    <Select value={pvePlayerSpecificType} onValueChange={(v) => setPvePlayerSpecificType(v as any)}>
                      <SelectTrigger data-testid="select-pve-player-specific-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="faction">
                          <div className="flex items-center gap-2">
                            <Users className="h-4 w-4" />
                            <span>By Faction</span>
                          </div>
                        </SelectItem>
                        <SelectItem value="characters">
                          <div className="flex items-center gap-2">
                            <UserCircle className="h-4 w-4" />
                            <span>By Characters</span>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {pvePlayerSpecificType === 'faction' && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Player Factions</Label>
                      <ScrollArea className="h-32 border rounded-md p-2">
                        {factions.map((faction) => (
                          <div key={faction.id} className="flex items-center space-x-2 py-1">
                            <Checkbox
                              id={`pve-faction-${faction.id}`}
                              checked={pvePlayerFactions.includes(faction.id)}
                              onCheckedChange={() => toggleFaction(faction.id, 'side1', false)}
                              data-testid={`checkbox-pve-faction-${faction.id}`}
                            />
                            <Label htmlFor={`pve-faction-${faction.id}`} className="text-sm">
                              {faction.name}
                            </Label>
                          </div>
                        ))}
                        {factions.length === 0 && (
                          <p className="text-xs text-muted-foreground">No factions available</p>
                        )}
                      </ScrollArea>
                    </div>
                  )}

                  {pvePlayerSpecificType === 'characters' && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Player Characters</Label>
                      <ScrollArea className="h-32 border rounded-md p-2">
                        {characters.map((character) => (
                          <div key={character.id} className="flex items-center space-x-2 py-1">
                            <Checkbox
                              id={`pve-char-${character.id}`}
                              checked={pvePlayerCharacters.includes(character.id)}
                              onCheckedChange={() => toggleCharacter(character.id, 'side1', false)}
                              data-testid={`checkbox-pve-character-${character.id}`}
                            />
                            <Label htmlFor={`pve-char-${character.id}`} className="text-sm">
                              {character.name}
                            </Label>
                          </div>
                        ))}
                        {characters.length === 0 && (
                          <p className="text-xs text-muted-foreground">No characters available</p>
                        )}
                      </ScrollArea>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-4 pt-2">
              <h5 className="text-sm font-medium flex items-center gap-2">
                <Skull className="h-4 w-4" />
                NPCs
              </h5>
              
              <div className="space-y-2">
                <Label>NPC Selection Mode</Label>
                <Select value={pveNpcMode} onValueChange={(v) => setPveNpcMode(v as any)}>
                  <SelectTrigger data-testid="select-pve-npc-mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="random">
                      <div className="flex items-center gap-2">
                        <Shuffle className="h-4 w-4" />
                        <span>Random</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="specific">
                      <div className="flex items-center gap-2">
                        <Target className="h-4 w-4" />
                        <span>Specific</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {pveNpcMode === 'random' && (
                <div className="space-y-2">
                  <Label>Number of Random NPCs</Label>
                  <Input
                    type="number"
                    min={1}
                    value={pveNpcRandomCount}
                    onChange={(e) => setPveNpcRandomCount(parseInt(e.target.value) || 1)}
                    data-testid="input-pve-npc-random-count"
                  />
                </div>
              )}

              {pveNpcMode === 'specific' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">NPC Selection</Label>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm" 
                      onClick={addNpcSelection}
                      data-testid="button-add-npc"
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      Add NPC
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {pveNpcSpecific.map((npcSelection, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <Select 
                          value={npcSelection.npcId.toString()} 
                          onValueChange={(v) => updateNpcSelection(index, 'npcId', parseInt(v))}
                        >
                          <SelectTrigger className="flex-1" data-testid={`select-npc-${index}`}>
                            <SelectValue placeholder="Select NPC" />
                          </SelectTrigger>
                          <SelectContent>
                            {npcs.map((npc) => (
                              <SelectItem key={npc.id} value={npc.id.toString()}>
                                {npc.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Input
                          type="number"
                          min={1}
                          value={npcSelection.count}
                          onChange={(e) => updateNpcSelection(index, 'count', parseInt(e.target.value) || 1)}
                          className="w-20"
                          placeholder="Count"
                          data-testid={`input-npc-count-${index}`}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeNpcSelection(index)}
                          data-testid={`button-remove-npc-${index}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                    {pveNpcSpecific.length === 0 && (
                      <p className="text-xs text-muted-foreground">No NPCs selected. Click "Add NPC" to add one.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {watchedType === 'trait' && (
          <div className="border rounded-lg p-4 bg-muted/30">
            <h4 className="font-medium flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              Trait Configuration
            </h4>
            <p className="text-sm text-muted-foreground mt-2">
              Trait-based scenarios are planned for future development. The basic scenario will be created without additional configuration.
            </p>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (isEdit) {
                setIsEditDialogOpen(false);
                setSelectedScenario(null);
              } else {
                setIsCreateDialogOpen(false);
              }
            }}
            data-testid="button-cancel"
          >
            Cancel
          </Button>
          <Button 
            type="submit" 
            disabled={createMutation.isPending || updateMutation.isPending}
            data-testid="button-submit"
          >
            {(createMutation.isPending || updateMutation.isPending) ? "Saving..." : (isEdit ? "Update Scenario" : "Create Scenario")}
          </Button>
        </div>
      </form>
    </Form>
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Swords className="h-6 w-6" />
          <h2 className="text-2xl font-bold">Scenarios</h2>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreateDialog} data-testid="button-create-scenario">
              <Plus className="h-4 w-4 mr-2" />
              Create Scenario
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Scenario</DialogTitle>
            </DialogHeader>
            <ScenarioFormContent isEdit={false} />
          </DialogContent>
        </Dialog>
      </div>

      {scenarios.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Swords className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Scenarios</h3>
            <p className="text-muted-foreground text-center mb-4">
              Create scenarios to define simulated battles and events where characters compete.
            </p>
            <Button onClick={openCreateDialog} data-testid="button-create-first-scenario">
              <Plus className="h-4 w-4 mr-2" />
              Create First Scenario
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {scenarios.map((scenario) => (
            <Card key={scenario.id} data-testid={`card-scenario-${scenario.id}`}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    {getTypeIcon(scenario.type)}
                    <CardTitle className="text-lg">{scenario.name}</CardTitle>
                  </div>
                  <Badge variant={
                    scenario.type === 'pvp' ? 'destructive' : 
                    scenario.type === 'pve' ? 'default' : 
                    'secondary'
                  }>
                    {getTypeLabel(scenario.type)}
                  </Badge>
                </div>
                {scenario.description && (
                  <CardDescription className="line-clamp-2">{scenario.description}</CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">{getConfigSummary(scenario)}</p>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => handleTestScenario(scenario)}
                    disabled={scenario.type === 'trait'}
                    data-testid={`button-test-scenario-${scenario.id}`}
                  >
                    <Play className="h-4 w-4 mr-1" />
                    Test
                  </Button>
                  
                  <Dialog open={isEditDialogOpen && selectedScenario?.id === scenario.id} onOpenChange={(open) => {
                    setIsEditDialogOpen(open);
                    if (!open) setSelectedScenario(null);
                  }}>
                    <DialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditDialog(scenario)}
                        data-testid={`button-edit-scenario-${scenario.id}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Edit Scenario</DialogTitle>
                      </DialogHeader>
                      <ScenarioFormContent isEdit={true} />
                    </DialogContent>
                  </Dialog>
                  
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        data-testid={`button-delete-scenario-${scenario.id}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Scenario</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to delete "{scenario.name}"? This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel data-testid="button-delete-cancel">Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => deleteMutation.mutate(scenario.id)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          data-testid="button-delete-confirm"
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Test Results Dialog */}
      <Dialog open={isTestDialogOpen} onOpenChange={(open) => {
        setIsTestDialogOpen(open);
        if (!open) {
          // Only reset state when closing - don't auto-cancel running executions
          // The backend cache will expire after 30 minutes if not continued
          setSelectedScenario(null);
          setExecutionResult(null);
          setSteppedExecution(null);
          setIsSteppedMode(false);
        }
      }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5" />
              Scenario Test: {selectedScenario?.name}
            </DialogTitle>
          </DialogHeader>
          
          {/* Mode Selection - show before execution starts */}
          {!executeMutation.isPending && !startSteppedMutation.isPending && !executionResult && !steppedExecution && (
            <div className="flex flex-col items-center justify-center py-8 space-y-6">
              <p className="text-muted-foreground text-center">Choose how to run this scenario test:</p>
              
              <div className="flex gap-4">
                <Button
                  variant={testMode === 'auto' ? 'default' : 'outline'}
                  size="lg"
                  onClick={() => setTestMode('auto')}
                  className="flex flex-col items-center p-6 h-auto"
                  data-testid="button-mode-auto"
                >
                  <Play className="h-8 w-8 mb-2" />
                  <span className="font-semibold">Auto-Test</span>
                  <span className="text-xs text-muted-foreground">Run all rounds instantly</span>
                </Button>
                
                <Button
                  variant={testMode === 'round' ? 'default' : 'outline'}
                  size="lg"
                  onClick={() => setTestMode('round')}
                  className="flex flex-col items-center p-6 h-auto"
                  data-testid="button-mode-round"
                >
                  <SkipForward className="h-8 w-8 mb-2" />
                  <span className="font-semibold">Round Test</span>
                  <span className="text-xs text-muted-foreground">Step through one round at a time</span>
                </Button>
              </div>
              
              <Button
                onClick={handleStartTest}
                size="lg"
                className="mt-4"
                data-testid="button-start-test"
              >
                <Play className="h-4 w-4 mr-2" />
                Start {testMode === 'auto' ? 'Auto-Test' : 'Round Test'}
              </Button>
            </div>
          )}
          
          {/* Loading states */}
          {(executeMutation.isPending || startSteppedMutation.isPending) && (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4"></div>
              <p className="text-muted-foreground">
                {startSteppedMutation.isPending ? 'Initializing round-by-round test...' : 'Executing scenario battles...'}
              </p>
            </div>
          )}
          
          {/* Stepped Execution UI - show during round-by-round mode */}
          {steppedExecution && !executionResult && (
            <div className="flex flex-col h-full">
              {/* Round status header */}
              <Card className="mb-4">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-primary">Round {steppedExecution.currentRound}</div>
                        <div className="text-xs text-muted-foreground">
                          {steppedExecution.isComplete ? 'Battle Complete' : 'In Progress'}
                        </div>
                      </div>
                      
                      <Separator orientation="vertical" className="h-12" />
                      
                      <div className="flex gap-6">
                        <div className="text-center">
                          <div className="text-lg font-semibold text-blue-500">
                            {steppedExecution.teamBattleResult.side1Participants.filter(p => p.isAlive).length}
                          </div>
                          <div className="text-xs text-muted-foreground">Side 1 Alive</div>
                        </div>
                        <div className="text-center">
                          <div className="text-lg font-semibold text-red-500">
                            {steppedExecution.teamBattleResult.side2Participants.filter(p => p.isAlive).length}
                          </div>
                          <div className="text-xs text-muted-foreground">Side 2 Alive</div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      {!steppedExecution.isComplete && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleCancelStepped}
                            disabled={advanceSteppedMutation.isPending}
                            data-testid="button-cancel-stepped"
                          >
                            <X className="h-4 w-4 mr-1" />
                            Cancel
                          </Button>
                          <Button
                            onClick={handleNextRound}
                            disabled={advanceSteppedMutation.isPending}
                            data-testid="button-next-round"
                          >
                            {advanceSteppedMutation.isPending ? (
                              <>
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                Processing...
                              </>
                            ) : (
                              <>
                                <SkipForward className="h-4 w-4 mr-1" />
                                Next Round
                              </>
                            )}
                          </Button>
                        </>
                      )}
                      {steppedExecution.isComplete && (
                        <Badge variant="secondary" className="text-green-600">
                          <Trophy className="h-4 w-4 mr-1" />
                          {steppedExecution.teamBattleResult.winningSide 
                            ? `Side ${steppedExecution.teamBattleResult.winningSide} Wins!`
                            : 'Draw!'}
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              {/* Battle log for stepped execution */}
              <ScrollArea className="flex-1 pr-4">
                <Tabs defaultValue="battlelog" className="w-full">
                  <TabsList className="mb-4">
                    <TabsTrigger value="battlelog" data-testid="tab-stepped-battlelog">
                      Battle Log ({steppedExecution.currentRound} rounds)
                    </TabsTrigger>
                    <TabsTrigger value="combatants" data-testid="tab-stepped-combatants">
                      Combatants
                    </TabsTrigger>
                    {steppedExecution.isComplete && steppedExecution.scoringSummary && (
                      <TabsTrigger value="scores" data-testid="tab-stepped-scores">Scores</TabsTrigger>
                    )}
                  </TabsList>
                  
                  <TabsContent value="battlelog" className="space-y-4">
                    {steppedExecution.teamBattleResult.roundLogs.map((roundLog, idx) => (
                      <Collapsible key={idx} defaultOpen={idx === steppedExecution.teamBattleResult.roundLogs.length - 1}>
                        <Card>
                          <CollapsibleTrigger className="w-full">
                            <CardHeader className="pb-2 cursor-pointer hover:bg-muted/50">
                              <div className="flex items-center justify-between">
                                <CardTitle className="text-sm flex items-center gap-2">
                                  <Shield className="h-4 w-4" />
                                  Round {roundLog.roundNumber}
                                  {roundLog.deaths && roundLog.deaths.length > 0 && (
                                    <Badge variant="destructive" className="text-xs">
                                      <Skull className="h-3 w-3 mr-1" />
                                      {roundLog.deaths.length} fallen
                                    </Badge>
                                  )}
                                </CardTitle>
                                <div className="flex items-center gap-2 text-xs flex-wrap">
                                  <Badge variant="outline">
                                    {roundLog.actions?.length || 0} actions
                                  </Badge>
                                  <Badge className="bg-green-600 text-white hover:bg-green-700">
                                    Side 1: {roundLog.endOfRoundState?.side1Alive ?? '?'} alive
                                  </Badge>
                                  <Badge className="bg-red-600 text-white hover:bg-red-700">
                                    Side 2: {roundLog.endOfRoundState?.side2Alive ?? '?'} alive
                                  </Badge>
                                  <ChevronDown className="h-4 w-4" />
                                </div>
                              </div>
                            </CardHeader>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <CardContent className="pt-0 space-y-3">
                              {/* Initiative Order */}
                              {roundLog.initiativeOrder && roundLog.initiativeOrder.length > 0 && (
                                <div className="text-xs text-muted-foreground">
                                  <span className="font-semibold">Initiative Order: </span>
                                  {roundLog.initiativeOrder.map((entry: any, i: number) => {
                                    const allParticipants = [...(steppedExecution.teamBattleResult?.side1Participants ?? []), ...(steppedExecution.teamBattleResult?.side2Participants ?? [])];
                                    const participant = allParticipants.find((p: any) => p.id === entry.participantId);
                                    return (
                                      <span key={entry.participantId}>
                                        {participant?.name ?? entry.participantId} ({entry.totalInitiative}){i < roundLog.initiativeOrder.length - 1 ? ' → ' : ''}
                                      </span>
                                    );
                                  })}
                                </div>
                              )}

                              {/* Match Locks */}
                              {roundLog.matchesFormed && roundLog.matchesFormed.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {roundLog.matchesFormed.map((lock: any, i: number) => {
                                    const allParticipants = [...(steppedExecution.teamBattleResult?.side1Participants ?? []), ...(steppedExecution.teamBattleResult?.side2Participants ?? [])];
                                    const combatant1 = allParticipants.find((p: any) => p.id === lock.combatant1Id);
                                    const combatant2 = allParticipants.find((p: any) => p.id === lock.combatant2Id);
                                    return (
                                      <Badge key={i} variant="outline" className="text-xs">
                                        <Target className="h-3 w-3 mr-1" />
                                        {combatant1?.name ?? lock.combatant1Id} ⚔ {combatant2?.name ?? lock.combatant2Id}
                                      </Badge>
                                    );
                                  })}
                                </div>
                              )}

                              {/* Actions */}
                              <div className="space-y-2">
                                {roundLog.actions.map((action, actionIdx) => {
                                  const effectResults = action.effectResults || [];
                                  const debugLog = action.debugLog || [];
                                  
                                  return (
                                    <Collapsible key={actionIdx}>
                                      <div className={`text-xs rounded ${action.defenderDied ? 'bg-red-950/30 border border-red-900/50' : 'bg-muted/50'}`}>
                                        <CollapsibleTrigger className="w-full p-2 text-left hover:bg-muted/80 rounded cursor-pointer flex items-center justify-between">
                                          <div className="flex-1">
                                            {effectResults.length > 0 ? (
                                              <div className="space-y-1">
                                                {effectResults.map((effect: any, effectIdx: number) => (
                                                  <div key={effectIdx}>
                                                    <span className="font-medium text-blue-400">{action.attackerName}</span>
                                                    <span className="text-muted-foreground"> uses </span>
                                                    <span className="font-medium text-purple-400">{action.abilityUsed || 'Basic Attack'}</span>
                                                    <span className="text-muted-foreground"> on </span>
                                                    <span className={`font-medium ${effect.targetName === action.attackerName ? 'text-blue-400' : 'text-red-400'}`}>
                                                      {effect.targetName === action.attackerName ? 'self' : effect.targetName}
                                                    </span>
                                                    {effect.effectType === 'damage' && (
                                                      <>
                                                        <span className="text-muted-foreground"> for </span>
                                                        <span className="font-bold text-orange-400">{effect.value}</span>
                                                        <span className="text-muted-foreground"> damage</span>
                                                      </>
                                                    )}
                                                    {effect.effectType === 'heal' && (
                                                      <>
                                                        <span className="text-muted-foreground"> for </span>
                                                        <span className="font-bold text-green-400">+{effect.value}</span>
                                                        <span className="text-muted-foreground"> HP</span>
                                                      </>
                                                    )}
                                                    {effect.effectType === 'buff' && (
                                                      <>
                                                        <span className="text-muted-foreground"> boosting </span>
                                                        <span className="font-bold text-green-400">{effect.stat?.toUpperCase()} +{effect.value}</span>
                                                        {effect.duration && (
                                                          <span className="text-muted-foreground"> for {effect.duration}r</span>
                                                        )}
                                                      </>
                                                    )}
                                                    {effect.effectType === 'debuff' && (
                                                      <>
                                                        <span className="text-muted-foreground"> reducing </span>
                                                        <span className="font-bold text-red-400">{effect.stat?.toUpperCase()} {effect.value}</span>
                                                        {effect.duration && (
                                                          <span className="text-muted-foreground"> for {effect.duration}r</span>
                                                        )}
                                                      </>
                                                    )}
                                                  </div>
                                                ))}
                                                {action.defenderDied && (
                                                  <span className="text-red-400 font-semibold">
                                                    <Skull className="h-3 w-3 inline mr-1" />
                                                    {action.defenderName} KILLED
                                                  </span>
                                                )}
                                                <div className="text-muted-foreground">
                                                  {action.defenderName}: {action.defenderHpBefore ?? '?'} → {action.defenderHpAfter ?? '?'} HP
                                                </div>
                                              </div>
                                            ) : (
                                              <div className="space-y-1">
                                                <div>
                                                  <span className="font-medium text-blue-400">{action.attackerName}</span>
                                                  <span className="text-muted-foreground"> uses </span>
                                                  <span className="font-medium text-purple-400">{action.abilityUsed || 'Basic Attack'}</span>
                                                  <span className="text-muted-foreground"> on </span>
                                                  <span className="font-medium text-red-400">{action.defenderName}</span>
                                                  {action.hit ? (
                                                    <>
                                                      <span className="text-muted-foreground"> for </span>
                                                      <span className="font-bold text-orange-400">{action.damage}</span>
                                                      <span className="text-muted-foreground"> damage</span>
                                                    </>
                                                  ) : (
                                                    <span className="text-muted-foreground italic"> - MISSED</span>
                                                  )}
                                                  {action.defenderDied && (
                                                    <Badge variant="destructive" className="ml-2 text-xs">
                                                      <Skull className="h-3 w-3 mr-1" />
                                                      DEFEATED
                                                    </Badge>
                                                  )}
                                                </div>
                                                <div className="text-muted-foreground">
                                                  {action.defenderName}: {action.defenderHpBefore ?? '?'} → {action.defenderHpAfter ?? '?'} HP
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                          {debugLog.length > 0 && (
                                            <ChevronDown className="h-3 w-3 text-muted-foreground ml-2 flex-shrink-0" />
                                          )}
                                        </CollapsibleTrigger>
                                        
                                        {debugLog.length > 0 && (
                                          <CollapsibleContent>
                                            <div className="px-2 pb-2 pt-1 border-t border-border/50 mt-1">
                                              <p className="font-semibold text-[10px] text-muted-foreground mb-1 uppercase tracking-wider">Battle Math</p>
                                              <div className="space-y-0.5 font-mono text-[10px] bg-black/20 rounded p-2 max-h-40 overflow-y-auto">
                                                {debugLog.map((log: string, logIdx: number) => (
                                                  <p key={logIdx} className="text-muted-foreground whitespace-pre-wrap">
                                                    {log}
                                                  </p>
                                                ))}
                                              </div>
                                            </div>
                                          </CollapsibleContent>
                                        )}
                                      </div>
                                    </Collapsible>
                                  );
                                })}
                              </div>
                            </CardContent>
                          </CollapsibleContent>
                        </Card>
                      </Collapsible>
                    ))}
                  </TabsContent>
                  
                  <TabsContent value="combatants" className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      {/* Side 1 */}
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm flex items-center gap-2">
                            <Users className="h-4 w-4 text-blue-500" />
                            Side 1
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {steppedExecution.teamBattleResult.side1Participants.map((p: any) => (
                            <div key={p.id} className={`p-3 rounded border ${p.isAlive ? 'bg-muted/50 border-border' : 'bg-red-950/30 border-red-900/50 opacity-60'}`}>
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  {p.isAlive ? (
                                    <Heart className="h-4 w-4 text-green-500" />
                                  ) : (
                                    <Skull className="h-4 w-4 text-red-500" />
                                  )}
                                  <span className="text-sm font-semibold">{p.name}</span>
                                </div>
                                <span className="text-xs font-medium px-2 py-0.5 rounded bg-primary/10">
                                  {p.currentHp}/{p.maxHp} HP
                                </span>
                              </div>
                              
                              {p.stats && (
                                <div className="grid grid-cols-4 gap-1 text-xs mb-2">
                                  {(() => {
                                    const getEffectiveStat = (baseStat: number, statType: string) => {
                                      const buff = (p.activeEffects || [])
                                        .filter((e: any) => e.effectType.toLowerCase() === statType.toLowerCase())
                                        .reduce((sum: number, e: any) => sum + e.value, 0);
                                      return { value: baseStat + buff, buff };
                                    };
                                    const stats = [
                                      { label: 'STR', key: 'strength', value: p.stats.strength },
                                      { label: 'INT', key: 'intelligence', value: p.stats.intelligence },
                                      { label: 'SPD', key: 'speed', value: p.stats.speed },
                                      { label: 'CON', key: 'constitution', value: p.stats.constitution },
                                      { label: 'AWR', key: 'awareness', value: p.stats.awareness },
                                      { label: 'ACC', key: 'accuracy', value: p.stats.accuracy },
                                      { label: 'CHA', key: 'charisma', value: p.stats.charisma },
                                      { label: 'X', key: 'xFactor', value: p.stats.xFactor },
                                    ];
                                    return stats.map(stat => {
                                      const { value, buff } = getEffectiveStat(stat.value, stat.key);
                                      return (
                                        <div key={stat.key} className="text-center p-1 rounded bg-background/50">
                                          <div className="text-muted-foreground">{stat.label}</div>
                                          <div className={`font-medium ${buff > 0 ? 'text-green-400' : buff < 0 ? 'text-red-400' : ''}`}>
                                            {value}
                                          </div>
                                        </div>
                                      );
                                    });
                                  })()}
                                </div>
                              )}
                              
                              {p.activeEffects && p.activeEffects.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-2">
                                  {p.activeEffects.map((effect: any, idx: number) => (
                                    <span 
                                      key={idx}
                                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                        effect.value > 0 
                                          ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                                          : 'bg-red-500/20 text-red-400 border border-red-500/30'
                                      }`}
                                      title={`${effect.abilityName}: ${effect.remainingDuration} rounds remaining`}
                                    >
                                      {effect.effectType.toUpperCase()} {effect.value > 0 ? '+' : ''}{effect.value} ({effect.remainingDuration}r)
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                      
                      {/* Side 2 */}
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm flex items-center gap-2">
                            <Users className="h-4 w-4 text-red-500" />
                            Side 2
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {steppedExecution.teamBattleResult.side2Participants.map((p: any) => (
                            <div key={p.id} className={`p-3 rounded border ${p.isAlive ? 'bg-muted/50 border-border' : 'bg-red-950/30 border-red-900/50 opacity-60'}`}>
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  {p.isAlive ? (
                                    <Heart className="h-4 w-4 text-green-500" />
                                  ) : (
                                    <Skull className="h-4 w-4 text-red-500" />
                                  )}
                                  <span className="text-sm font-semibold">{p.name}</span>
                                </div>
                                <span className="text-xs font-medium px-2 py-0.5 rounded bg-primary/10">
                                  {p.currentHp}/{p.maxHp} HP
                                </span>
                              </div>
                              
                              {p.stats && (
                                <div className="grid grid-cols-4 gap-1 text-xs mb-2">
                                  {(() => {
                                    const getEffectiveStat = (baseStat: number, statType: string) => {
                                      const buff = (p.activeEffects || [])
                                        .filter((e: any) => e.effectType.toLowerCase() === statType.toLowerCase())
                                        .reduce((sum: number, e: any) => sum + e.value, 0);
                                      return { value: baseStat + buff, buff };
                                    };
                                    const stats = [
                                      { label: 'STR', key: 'strength', value: p.stats.strength },
                                      { label: 'INT', key: 'intelligence', value: p.stats.intelligence },
                                      { label: 'SPD', key: 'speed', value: p.stats.speed },
                                      { label: 'CON', key: 'constitution', value: p.stats.constitution },
                                      { label: 'AWR', key: 'awareness', value: p.stats.awareness },
                                      { label: 'ACC', key: 'accuracy', value: p.stats.accuracy },
                                      { label: 'CHA', key: 'charisma', value: p.stats.charisma },
                                      { label: 'X', key: 'xFactor', value: p.stats.xFactor },
                                    ];
                                    return stats.map(stat => {
                                      const { value, buff } = getEffectiveStat(stat.value, stat.key);
                                      return (
                                        <div key={stat.key} className="text-center p-1 rounded bg-background/50">
                                          <div className="text-muted-foreground">{stat.label}</div>
                                          <div className={`font-medium ${buff > 0 ? 'text-green-400' : buff < 0 ? 'text-red-400' : ''}`}>
                                            {value}
                                          </div>
                                        </div>
                                      );
                                    });
                                  })()}
                                </div>
                              )}
                              
                              {p.activeEffects && p.activeEffects.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-2">
                                  {p.activeEffects.map((effect: any, idx: number) => (
                                    <span 
                                      key={idx}
                                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                        effect.value > 0 
                                          ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                                          : 'bg-red-500/20 text-red-400 border border-red-500/30'
                                      }`}
                                      title={`${effect.abilityName}: ${effect.remainingDuration} rounds remaining`}
                                    >
                                      {effect.effectType.toUpperCase()} {effect.value > 0 ? '+' : ''}{effect.value} ({effect.remainingDuration}r)
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>
                  
                  {steppedExecution.isComplete && steppedExecution.scoringSummary && (
                    <TabsContent value="scores" className="space-y-4">
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm">Final Scores</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="flex justify-around">
                            <div className="text-center">
                              <div className="text-2xl font-bold text-blue-500">{steppedExecution.scoringSummary.side1TotalPoints}</div>
                              <div className="text-xs text-muted-foreground">Side 1 Points</div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-red-500">{steppedExecution.scoringSummary.side2TotalPoints}</div>
                              <div className="text-xs text-muted-foreground">Side 2 Points</div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>
                  )}
                </Tabs>
              </ScrollArea>
            </div>
          )}
          
          {/* Full execution result - Auto-Test mode or completed stepped execution converted to result */}
          {executionResult && (
            <ScrollArea className="flex-1 pr-4">
              <Tabs defaultValue="summary" className="w-full">
                <TabsList className="mb-4">
                  <TabsTrigger value="summary" data-testid="tab-summary">Summary</TabsTrigger>
                  <TabsTrigger value="scores" data-testid="tab-scores">Scores</TabsTrigger>
                  <TabsTrigger value="battlelog" data-testid="tab-battlelog">Battle Log ({executionResult.totalRounds ?? executionResult.teamBattleResult?.totalRounds ?? 0} rounds)</TabsTrigger>
                  {executionResult.matches?.length > 0 && (
                    <TabsTrigger value="matches" data-testid="tab-matches">Legacy Matches ({executionResult.matches?.length ?? 0})</TabsTrigger>
                  )}
                </TabsList>

                <TabsContent value="summary" className="space-y-4">
                  {/* FFA Results - Show character leaderboard instead of sides */}
                  {isFreeForAllScenario(selectedScenario) ? (
                    <>
                      {/* FFA Winner Card */}
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="flex items-center gap-2 text-lg">
                            <Trophy className="h-5 w-5" />
                            Free-For-All Results
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          {executionResult.ffaResult?.winner ? (
                            <div className="text-center">
                              {executionResult.ffaResult.winner.portrait && (
                                <div className="mb-3 flex justify-center">
                                  <img 
                                    src={executionResult.ffaResult.winner.portrait} 
                                    alt={executionResult.ffaResult.winner.name}
                                    className="w-20 h-20 rounded-full object-cover border-4 border-yellow-500"
                                  />
                                </div>
                              )}
                              <Badge className="text-lg px-4 py-1 bg-yellow-500 hover:bg-yellow-600">
                                Winner: {executionResult.ffaResult.winner.name}
                              </Badge>
                              <div className="mt-3 text-muted-foreground">
                                {executionResult.ffaResult.winner.kills} kills • {executionResult.ffaResult.winner.damageDealt} damage dealt
                              </div>
                            </div>
                          ) : (
                            <div className="text-center">
                              <Badge variant="secondary" className="text-lg px-4 py-1">
                                No Winner (Mutual Elimination)
                              </Badge>
                            </div>
                          )}
                        </CardContent>
                      </Card>

                      {/* FFA Character Scores */}
                      {executionResult.scoringSummary && (
                        <Card>
                          <CardHeader className="pb-2">
                            <CardTitle className="flex items-center gap-2 text-lg">
                              <Target className="h-5 w-5" />
                              Character Scores
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="space-y-2">
                              {[...executionResult.scoringSummary.combatantScores]
                                .sort((a, b) => b.totalPoints - a.totalPoints)
                                .map((score, index) => (
                                  <div 
                                    key={score.combatantId}
                                    className={`flex items-center justify-between p-3 rounded-lg ${
                                      index === 0 ? 'bg-yellow-500 text-white' :
                                      index === 1 ? 'bg-slate-400 text-white' :
                                      index === 2 ? 'bg-orange-500 text-white' :
                                      'bg-muted'
                                    }`}
                                  >
                                    <div className="flex items-center gap-3">
                                      <span className="font-bold text-xl w-8">#{index + 1}</span>
                                      <div>
                                        <div className="font-semibold">{score.combatantName}</div>
                                        <div className="text-sm opacity-80">
                                          {score.kills ?? 0} kills • {score.damageDealt ?? 0} dmg
                                        </div>
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <div className="text-2xl font-bold">{score.totalPoints}</div>
                                      <div className="text-xs opacity-80">pts</div>
                                    </div>
                                  </div>
                                ))}
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </>
                  ) : (
                    <>
                      {/* Original Team-based Results */}
                      {/* Overall Result */}
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="flex items-center gap-2 text-lg">
                            <Trophy className="h-5 w-5" />
                            Overall Winner
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="flex items-center justify-center gap-8">
                            {/* Side 1 */}
                            <div className={`text-center p-4 rounded-lg ${executionResult.overallWinner === 'side1' ? 'bg-green-600 text-white' : 'bg-muted'}`}>
                              {/* Thumbnail */}
                              {(() => {
                                const isFactionBased = isFactionBasedScenario(selectedScenario);
                                const factionIds = getScenarioFactionIds(selectedScenario);
                                const thumbnail = isFactionBased && factionIds.side1.length > 0
                                  ? getFactionThumbnail(factionIds.side1[0])
                                  : executionResult.side1?.[0]?.portrait;
                                
                                return thumbnail ? (
                                  <div className="mb-2 flex justify-center">
                                    <img 
                                      src={thumbnail} 
                                      alt="Side 1" 
                                      className="w-16 h-16 rounded-full object-cover border-2 border-white/50"
                                      data-testid="img-side1-thumbnail"
                                    />
                                  </div>
                                ) : null;
                              })()}
                              <div className="text-3xl font-bold">{executionResult.side1Wins ?? 0}</div>
                              <div className={`text-sm ${executionResult.overallWinner === 'side1' ? 'text-green-100' : 'text-muted-foreground'}`}>{executionResult.overallWinner === 'side1' ? 'Side 1 Wins' : 'Side 1'}</div>
                              <div className={`text-xs mt-1 ${executionResult.overallWinner === 'side1' ? 'text-green-100' : ''}`}>
                                {(() => {
                                  const isFactionBased = isFactionBasedScenario(selectedScenario);
                                  const factionIds = getScenarioFactionIds(selectedScenario);
                                  if (isFactionBased && factionIds.side1.length > 0) {
                                    return factionIds.side1.map(id => factions.find(f => f.id === id)?.name).filter(Boolean).join(', ') || 'No factions';
                                  }
                                  return (executionResult.side1 ?? []).map(c => c.name).join(', ') || 'No combatants';
                                })()}
                              </div>
                            </div>
                            <div className="text-2xl font-bold text-muted-foreground">VS</div>
                            {/* Side 2 */}
                            <div className={`text-center p-4 rounded-lg ${executionResult.overallWinner === 'side2' ? 'bg-green-600 text-white' : 'bg-muted'}`}>
                              {/* Thumbnail */}
                              {(() => {
                                const isFactionBased = isFactionBasedScenario(selectedScenario);
                                const factionIds = getScenarioFactionIds(selectedScenario);
                                const thumbnail = isFactionBased && factionIds.side2.length > 0
                                  ? getFactionThumbnail(factionIds.side2[0])
                                  : executionResult.side2?.[0]?.portrait;
                                
                                return thumbnail ? (
                                  <div className="mb-2 flex justify-center">
                                    <img 
                                      src={thumbnail} 
                                      alt="Side 2" 
                                      className="w-16 h-16 rounded-full object-cover border-2 border-white/50"
                                      data-testid="img-side2-thumbnail"
                                    />
                                  </div>
                                ) : null;
                              })()}
                              <div className="text-3xl font-bold">{executionResult.side2Wins ?? 0}</div>
                              <div className={`text-sm ${executionResult.overallWinner === 'side2' ? 'text-green-100' : 'text-muted-foreground'}`}>{executionResult.overallWinner === 'side2' ? 'Side 2 Wins' : 'Side 2'}</div>
                              <div className={`text-xs mt-1 ${executionResult.overallWinner === 'side2' ? 'text-green-100' : ''}`}>
                                {(() => {
                                  const isFactionBased = isFactionBasedScenario(selectedScenario);
                                  const factionIds = getScenarioFactionIds(selectedScenario);
                                  if (isFactionBased && factionIds.side2.length > 0) {
                                    return factionIds.side2.map(id => factions.find(f => f.id === id)?.name).filter(Boolean).join(', ') || 'No factions';
                                  }
                                  return (executionResult.side2 ?? []).map(c => c.name).join(', ') || 'No combatants';
                                })()}
                              </div>
                            </div>
                          </div>
                          <div className="text-center mt-4">
                            <Badge variant={executionResult.overallWinner === 'tie' ? 'secondary' : 'default'} className="text-lg px-4 py-1">
                              {executionResult.overallWinner === 'tie' ? 'TIE' : executionResult.overallWinner === 'side1' ? 'Side 1 Wins!' : 'Side 2 Wins!'}
                            </Badge>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Team Scores Summary */}
                      {executionResult.scoringSummary && (
                        <Card>
                          <CardHeader className="pb-2">
                            <CardTitle className="flex items-center gap-2 text-lg">
                              <Target className="h-5 w-5" />
                              Team Scores
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="flex items-center justify-center gap-8">
                              <div className={`text-center p-4 rounded-lg ${executionResult.scoringSummary.side1TotalPoints > executionResult.scoringSummary.side2TotalPoints ? 'bg-purple-600 text-white' : 'bg-muted'}`}>
                                <div className="text-3xl font-bold">{executionResult.scoringSummary.side1TotalPoints}</div>
                                <div className={`text-sm ${executionResult.scoringSummary.side1TotalPoints > executionResult.scoringSummary.side2TotalPoints ? 'text-purple-100' : 'text-muted-foreground'}`}>Side 1 Points</div>
                              </div>
                              <div className="text-2xl font-bold text-muted-foreground">VS</div>
                              <div className={`text-center p-4 rounded-lg ${executionResult.scoringSummary.side2TotalPoints > executionResult.scoringSummary.side1TotalPoints ? 'bg-purple-600 text-white' : 'bg-muted'}`}>
                                <div className="text-3xl font-bold">{executionResult.scoringSummary.side2TotalPoints}</div>
                                <div className={`text-sm ${executionResult.scoringSummary.side2TotalPoints > executionResult.scoringSummary.side1TotalPoints ? 'text-purple-100' : 'text-muted-foreground'}`}>Side 2 Points</div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </>
                  )}

                  {/* Stats */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <Clock className="h-5 w-5" />
                        Execution Stats
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div>
                          <div className="text-2xl font-bold">{executionResult.matches?.length ?? 0}</div>
                          <div className="text-sm text-muted-foreground">Total Matches</div>
                        </div>
                        <div>
                          <div className="text-2xl font-bold">
                            {(executionResult.matches ?? []).reduce((sum, m) => sum + m.rounds, 0)}
                          </div>
                          <div className="text-sm text-muted-foreground">Total Rounds</div>
                        </div>
                        <div>
                          <div className="text-2xl font-bold">{executionResult.executionTime}ms</div>
                          <div className="text-sm text-muted-foreground">Execution Time</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Scores Tab */}
                <TabsContent value="scores" className="space-y-4">
                  {executionResult.scoringSummary && (
                    <>
                      {/* Leaderboard */}
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="flex items-center gap-2 text-lg">
                            <Trophy className="h-5 w-5" />
                            Character Leaderboard
                          </CardTitle>
                          <CardDescription>
                            Points earned by each combatant across all matches
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {[...executionResult.scoringSummary.combatantScores].sort((a, b) => b.totalPoints - a.totalPoints).map((score, index) => (
                              <div 
                                key={`${score.combatantId}-${score.side}`}
                                className={`p-4 rounded-lg border-2 ${
                                  index === 0 ? 'bg-yellow-400 dark:bg-yellow-500 border-yellow-500 dark:border-yellow-600' :
                                  index === 1 ? 'bg-slate-400 dark:bg-slate-500 border-slate-500 dark:border-slate-600' :
                                  index === 2 ? 'bg-orange-400 dark:bg-orange-500 border-orange-500 dark:border-orange-600' :
                                  'bg-slate-300 dark:bg-slate-600 border-slate-400'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-4">
                                  <div className="flex items-center gap-3 flex-1 min-w-0">
                                    <span className={`font-black text-3xl w-10 flex-shrink-0 ${index === 0 || index === 2 ? 'text-white drop-shadow-sm' : 'text-slate-800 dark:text-white'}`}>
                                      #{index + 1}
                                    </span>
                                    <div className="min-w-0">
                                      <div className={`text-lg font-bold truncate ${index === 0 || index === 2 ? 'text-white drop-shadow-sm' : 'text-slate-800 dark:text-white'}`}>{score.combatantName}</div>
                                      <div className={`text-sm font-semibold ${index === 0 || index === 2 ? 'text-white/90 drop-shadow-sm' : 'text-slate-600 dark:text-white/90'}`}>
                                        {score.side !== 0 ? `Side ${score.side} • ` : ''}{score.damageDealt ?? 0} dmg • {score.kills ?? 0} {(score.kills ?? 0) === 1 ? 'kill' : 'kills'}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="text-right flex-shrink-0">
                                    <div className={`text-5xl font-black ${index === 0 || index === 2 ? 'text-white drop-shadow-sm' : 'text-slate-800 dark:text-white'}`}>{score.totalPoints}</div>
                                    <div className={`text-sm font-bold ${index === 0 || index === 2 ? 'text-white/90 drop-shadow-sm' : 'text-slate-600 dark:text-white/90'}`}>pts</div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>

                      {/* Round-by-Round Breakdown */}
                      {executionResult.teamBattleResult?.roundLogs && executionResult.teamBattleResult.roundLogs.length > 0 && (
                        <Card>
                          <CardHeader className="pb-3">
                            <CardTitle className="flex items-center gap-2 text-lg">
                              <BarChart3 className="h-5 w-5" />
                              Round-by-Round Breakdown
                            </CardTitle>
                            <CardDescription>
                              Damage dealt and points scored per round
                            </CardDescription>
                          </CardHeader>
                          <CardContent>
                            <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
                              <table className="w-full text-sm">
                                <thead className="sticky top-0 bg-card z-10">
                                  <tr className="border-b">
                                    <th className="text-left py-2 px-2 font-medium text-muted-foreground bg-card">Round</th>
                                    {/* Get all participant names from both sides */}
                                    {[...(executionResult.teamBattleResult?.side1Participants || []), ...(executionResult.teamBattleResult?.side2Participants || [])].map((p: any) => (
                                      <th key={p.id} className="text-center py-2 px-2 font-medium text-xs bg-card">
                                        <div>{p.name}</div>
                                        <div className="text-muted-foreground font-normal">Dmg / Pts</div>
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {executionResult.teamBattleResult.roundLogs.map((roundLog: any, roundIdx: number) => {
                                    const allParticipants = [...(executionResult.teamBattleResult?.side1Participants || []), ...(executionResult.teamBattleResult?.side2Participants || [])];
                                    
                                    // Use roundScoring data from backend if available, otherwise calculate from actions
                                    const roundScoringMap = new Map<string, { damage: number; points: number; breakdown: any[] }>();
                                    
                                    if (roundLog.roundScoring && roundLog.roundScoring.length > 0) {
                                      // Use backend-calculated round scoring
                                      roundLog.roundScoring.forEach((score: any) => {
                                        roundScoringMap.set(score.participantId, {
                                          damage: score.damageDealt || 0,
                                          points: score.points || 0,
                                          breakdown: score.breakdown || [],
                                        });
                                      });
                                    } else {
                                      // Fallback: calculate damage from actions (no points available)
                                      allParticipants.forEach((p: any) => {
                                        roundScoringMap.set(p.id, { damage: 0, points: 0, breakdown: [] });
                                      });
                                      
                                      (roundLog.actions || []).forEach((action: any) => {
                                        if (action.attackerId && action.damage > 0) {
                                          const existing = roundScoringMap.get(action.attackerId) || { damage: 0, points: 0, breakdown: [] };
                                          roundScoringMap.set(action.attackerId, {
                                            damage: existing.damage + action.damage,
                                            points: existing.points,
                                            breakdown: existing.breakdown,
                                          });
                                        }
                                      });
                                    }
                                    
                                    return (
                                      <tr key={roundIdx} className="border-b hover:bg-muted/50">
                                        <td className="py-2 px-2 font-medium">R{roundLog.roundNumber || roundIdx + 1}</td>
                                        {allParticipants.map((p: any) => {
                                          const scoring = roundScoringMap.get(p.id) || { damage: 0, points: 0, breakdown: [] };
                                          const hasBreakdown = scoring.breakdown && scoring.breakdown.length > 0;
                                          
                                          return (
                                            <td key={p.id} className="text-center py-2 px-2">
                                              <span className={`font-medium ${scoring.damage > 0 ? 'text-red-500' : 'text-muted-foreground'}`}>
                                                {scoring.damage}
                                              </span>
                                              <span className="text-muted-foreground mx-1">/</span>
                                              {hasBreakdown ? (
                                                <span 
                                                  className={`font-medium cursor-help underline decoration-dotted ${scoring.points > 0 ? 'text-amber-500' : 'text-muted-foreground'}`}
                                                  title={`Points Breakdown:\n${scoring.breakdown.map((item: any) => `${item.actionType.replace(/_/g, ' ')}: +${item.points}`).join('\n')}`}
                                                >
                                                  {scoring.points}
                                                </span>
                                              ) : (
                                                <span className={`font-medium ${scoring.points > 0 ? 'text-amber-500' : 'text-muted-foreground'}`}>
                                                  {scoring.points}
                                                </span>
                                              )}
                                            </td>
                                          );
                                        })}
                                      </tr>
                                    );
                                  })}
                                  {/* Totals row */}
                                  <tr className="bg-muted/30 font-bold sticky bottom-0">
                                    <td className="py-2 px-2 bg-muted/30">Total</td>
                                    {[...(executionResult.teamBattleResult?.side1Participants || []), ...(executionResult.teamBattleResult?.side2Participants || [])].map((p: any) => {
                                      // Calculate totals from roundScoring data
                                      let totalDmg = 0;
                                      let totalPts = 0;
                                      
                                      executionResult.teamBattleResult?.roundLogs?.forEach((roundLog: any) => {
                                        if (roundLog.roundScoring) {
                                          const score = roundLog.roundScoring.find((s: any) => s.participantId === p.id);
                                          if (score) {
                                            totalDmg += score.damageDealt || 0;
                                            totalPts += score.points || 0;
                                          }
                                        } else {
                                          // Fallback: calculate damage from actions
                                          (roundLog.actions || []).forEach((action: any) => {
                                            if (action.attackerId === p.id && action.damage > 0) {
                                              totalDmg += action.damage;
                                            }
                                          });
                                        }
                                      });
                                      
                                      // If no roundScoring data, get total points from scoring summary
                                      if (!executionResult.teamBattleResult?.roundLogs?.some((r: any) => r.roundScoring)) {
                                        const combatantScore = executionResult.scoringSummary?.combatantScores?.find((s: any) => s.combatantId === p.id);
                                        totalPts = combatantScore?.totalPoints || 0;
                                      }
                                      
                                      return (
                                        <td key={p.id} className="text-center py-2 px-2 bg-muted/30">
                                          <span className="text-red-500">{totalDmg}</span>
                                          <span className="text-muted-foreground mx-1">/</span>
                                          <span className="text-amber-500">{totalPts} pts</span>
                                        </td>
                                      );
                                    })}
                                  </tr>
                                </tbody>
                              </table>
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {/* Scoring Rules */}
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-lg">Scoring Rules Applied</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="flex flex-wrap gap-2">
                            {executionResult.scoringSummary.scoringEntriesUsed.map(entry => (
                              <Badge key={entry.id} variant="outline" className="py-1">
                                {entry.name}: {entry.points} pts/{entry.pointsPer.replace('per_', '')}
                              </Badge>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    </>
                  )}
                </TabsContent>

                <TabsContent value="battlelog" className="flex flex-col h-[60vh]">
                  {executionResult.teamBattleResult ? (
                    <>
                      {/* Team Battle Stats - Fixed at top */}
                      <Card className="flex-shrink-0 mb-4">
                        <CardHeader className="pb-2">
                          <CardTitle className="flex items-center gap-2 text-lg">
                            <Swords className="h-5 w-5" />
                            Team Battle Overview
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-3 gap-4 text-center">
                            <div className="p-3 rounded-lg bg-blue-500/20 border border-blue-400">
                              <div className="text-2xl font-bold">{executionResult.teamBattleResult.totalRounds}</div>
                              <div className="text-sm text-muted-foreground">Total Rounds</div>
                            </div>
                            <div className="p-3 rounded-lg bg-green-500/20 border border-green-400">
                              <div className="text-2xl font-bold">{executionResult.teamBattleResult.side1Stats.survivors}</div>
                              <div className="text-sm text-muted-foreground">Side 1 Survivors</div>
                            </div>
                            <div className="p-3 rounded-lg bg-red-500/20 border border-red-400">
                              <div className="text-2xl font-bold">{executionResult.teamBattleResult.side2Stats.survivors}</div>
                              <div className="text-sm text-muted-foreground">Side 2 Survivors</div>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4 mt-4">
                            <div className="p-3 rounded-lg bg-muted">
                              <div className="font-semibold mb-2">Side 1 Stats</div>
                              <div className="text-sm space-y-1">
                                <div className="flex justify-between"><span>Total Damage:</span><span className="font-bold">{executionResult.teamBattleResult.side1Stats.totalDamageDealt}</span></div>
                                <div className="flex justify-between"><span>Total Kills:</span><span className="font-bold text-red-500">{executionResult.teamBattleResult.side1Stats.totalKills}</span></div>
                              </div>
                            </div>
                            <div className="p-3 rounded-lg bg-muted">
                              <div className="font-semibold mb-2">Side 2 Stats</div>
                              <div className="text-sm space-y-1">
                                <div className="flex justify-between"><span>Total Damage:</span><span className="font-bold">{executionResult.teamBattleResult.side2Stats.totalDamageDealt}</span></div>
                                <div className="flex justify-between"><span>Total Kills:</span><span className="font-bold text-red-500">{executionResult.teamBattleResult.side2Stats.totalKills}</span></div>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Round-by-Round Battle Log - Scrollable */}
                      <ScrollArea className="flex-1">
                        <div className="space-y-4 pr-4">
                          {executionResult.teamBattleResult.roundLogs.map((roundLog, roundIndex) => (
                        <Collapsible key={roundLog.roundNumber ?? roundIndex} defaultOpen={(roundLog.roundNumber ?? roundIndex + 1) <= 3}>
                          <Card>
                            <CollapsibleTrigger asChild>
                              <CardHeader className="cursor-pointer hover:bg-muted/50 py-3">
                                <div className="flex items-center justify-between">
                                  <CardTitle className="text-base flex items-center gap-2">
                                    <Shield className="h-4 w-4" />
                                    Round {roundLog.roundNumber ?? roundIndex + 1}
                                  </CardTitle>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <Badge variant="outline">
                                      {(roundLog.actions ?? []).length} actions
                                    </Badge>
                                    <Badge className="bg-green-600 text-white hover:bg-green-700">
                                      Side 1: {roundLog.endOfRoundState?.side1Alive ?? '?'} alive
                                    </Badge>
                                    <Badge className="bg-red-600 text-white hover:bg-red-700">
                                      Side 2: {roundLog.endOfRoundState?.side2Alive ?? '?'} alive
                                    </Badge>
                                    <ChevronDown className="h-4 w-4" />
                                  </div>
                                </div>
                              </CardHeader>
                            </CollapsibleTrigger>
                            <CollapsibleContent>
                              <CardContent className="pt-0 space-y-3">
                                {/* Initiative Order */}
                                {roundLog.initiativeOrder && roundLog.initiativeOrder.length > 0 && (
                                  <div className="text-xs text-muted-foreground">
                                    <span className="font-semibold">Initiative Order: </span>
                                    {roundLog.initiativeOrder.map((entry, i) => {
                                      const participant = [...(executionResult.teamBattleResult?.side1Participants ?? []), ...(executionResult.teamBattleResult?.side2Participants ?? [])].find(p => p.id === entry.participantId);
                                      return (
                                        <span key={entry.participantId}>
                                          {participant?.name ?? entry.participantId} ({entry.totalInitiative}){i < roundLog.initiativeOrder.length - 1 ? ' → ' : ''}
                                        </span>
                                      );
                                    })}
                                  </div>
                                )}

                                {/* Match Locks */}
                                {roundLog.matchesFormed && roundLog.matchesFormed.length > 0 && (
                                  <div className="flex flex-wrap gap-2">
                                    {roundLog.matchesFormed.map((lock, i) => {
                                      const allParticipants = [...(executionResult.teamBattleResult?.side1Participants ?? []), ...(executionResult.teamBattleResult?.side2Participants ?? [])];
                                      const combatant1 = allParticipants.find(p => p.id === lock.combatant1Id);
                                      const combatant2 = allParticipants.find(p => p.id === lock.combatant2Id);
                                      return (
                                        <Badge key={i} variant="outline" className="text-xs">
                                          <Target className="h-3 w-3 mr-1" />
                                          {combatant1?.name ?? lock.combatant1Id} ⚔ {combatant2?.name ?? lock.combatant2Id}
                                        </Badge>
                                      );
                                    })}
                                  </div>
                                )}

                                {/* Actions */}
                                <div className="space-y-2">
                                  {(roundLog.actions ?? []).map((action, actionIndex) => (
                                    <Collapsible key={actionIndex}>
                                      <CollapsibleTrigger className="w-full">
                                        <div 
                                          className={`p-2 rounded text-sm cursor-pointer hover:bg-muted/70 transition-colors ${action.defenderDied ? 'bg-red-500/20 border border-red-400' : 'bg-muted/50'}`}
                                        >
                                          <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                              <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                              <div>
                                                <span className="font-semibold">{action.attackerName}</span>
                                                <span className="text-muted-foreground"> uses </span>
                                                <span className="text-purple-500 font-medium">{action.abilityUsed || 'Basic Attack'}</span>
                                                <span className="text-muted-foreground"> on </span>
                                                <span className="font-semibold">{action.defenderName}</span>
                                              </div>
                                            </div>
                                            <Badge variant={action.hit && action.damage > 0 ? 'destructive' : 'secondary'}>
                                              {action.hit && action.damage > 0 ? `-${action.damage} HP` : 'Miss'}
                                            </Badge>
                                          </div>
                                          <div className="text-xs text-muted-foreground mt-1 text-left ml-6">
                                            {action.defenderName}: {action.defenderHpBefore ?? 0} → {action.defenderHpAfter} HP
                                            {action.defenderDied && (
                                              <Badge variant="destructive" className="ml-2 text-xs">
                                                <Skull className="h-3 w-3 mr-1" />
                                                DEFEATED
                                              </Badge>
                                            )}
                                          </div>
                                        </div>
                                      </CollapsibleTrigger>
                                      <CollapsibleContent>
                                        {action.debugLog && action.debugLog.length > 0 && (
                                          <div className="ml-6 mt-2 p-2 bg-black/30 rounded border border-muted text-xs font-mono">
                                            <div className="text-amber-400 font-semibold mb-1">Battle Math</div>
                                            {action.debugLog.map((log, logIdx) => (
                                              <div key={logIdx} className="text-muted-foreground">{log}</div>
                                            ))}
                                          </div>
                                        )}
                                      </CollapsibleContent>
                                    </Collapsible>
                                  ))}
                                </div>
                              </CardContent>
                            </CollapsibleContent>
                          </Card>
                        </Collapsible>
                      ))}

                      {/* Casualty Report */}
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="flex items-center gap-2 text-lg">
                            <Skull className="h-5 w-5" />
                            Casualty Report
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <div className="font-semibold mb-2">Side 1 Fallen</div>
                              <div className="space-y-1">
                                {executionResult.teamBattleResult.side1Participants
                                  .filter(p => !p.isAlive)
                                  .map(p => (
                                    <div key={p.id} className="text-sm text-muted-foreground flex items-center gap-2">
                                      <Skull className="h-3 w-3 text-red-500" />
                                      {p.name}
                                    </div>
                                  ))}
                                {executionResult.teamBattleResult.side1Participants.filter(p => !p.isAlive).length === 0 && (
                                  <div className="text-sm text-green-500">No casualties</div>
                                )}
                              </div>
                            </div>
                            <div>
                              <div className="font-semibold mb-2">Side 2 Fallen</div>
                              <div className="space-y-1">
                                {executionResult.teamBattleResult.side2Participants
                                  .filter(p => !p.isAlive)
                                  .map(p => (
                                    <div key={p.id} className="text-sm text-muted-foreground flex items-center gap-2">
                                      <Skull className="h-3 w-3 text-red-500" />
                                      {p.name}
                                    </div>
                                  ))}
                                {executionResult.teamBattleResult.side2Participants.filter(p => !p.isAlive).length === 0 && (
                                  <div className="text-sm text-green-500">No casualties</div>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Survivor Report */}
                      <Card>
                        <CardHeader className="pb-2">
                          <CardTitle className="flex items-center gap-2 text-lg">
                            <Shield className="h-5 w-5" />
                            Survivor Report
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <div className="font-semibold mb-2">Side 1 Survivors</div>
                              <div className="space-y-1">
                                {executionResult.teamBattleResult.side1Participants
                                  .filter(p => p.isAlive)
                                  .map(p => (
                                    <div key={p.id} className="text-sm flex items-center gap-2">
                                      <Heart className="h-3 w-3 text-green-500" />
                                      <span>{p.name}</span>
                                      <span className="text-muted-foreground">({p.currentHp}/{p.maxHp} HP)</span>
                                    </div>
                                  ))}
                                {executionResult.teamBattleResult.side1Participants.filter(p => p.isAlive).length === 0 && (
                                  <div className="text-sm text-red-500">No survivors</div>
                                )}
                              </div>
                            </div>
                            <div>
                              <div className="font-semibold mb-2">Side 2 Survivors</div>
                              <div className="space-y-1">
                                {executionResult.teamBattleResult.side2Participants
                                  .filter(p => p.isAlive)
                                  .map(p => (
                                    <div key={p.id} className="text-sm flex items-center gap-2">
                                      <Heart className="h-3 w-3 text-green-500" />
                                      <span>{p.name}</span>
                                      <span className="text-muted-foreground">({p.currentHp}/{p.maxHp} HP)</span>
                                    </div>
                                  ))}
                                {executionResult.teamBattleResult.side2Participants.filter(p => p.isAlive).length === 0 && (
                                  <div className="text-sm text-red-500">No survivors</div>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                        </div>
                      </ScrollArea>
                    </>
                  ) : executionResult.ffaResult ? (
                    <>
                      {/* FFA Battle Stats - Fixed at top */}
                      <Card className="flex-shrink-0 mb-4">
                        <CardHeader className="pb-2">
                          <CardTitle className="flex items-center gap-2 text-lg">
                            <Swords className="h-5 w-5" />
                            Free-For-All Battle Overview
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-3 gap-4 text-center">
                            <div className="p-3 rounded-lg bg-blue-500/20 border border-blue-400">
                              <div className="text-2xl font-bold">{executionResult.ffaResult.totalRounds}</div>
                              <div className="text-sm text-muted-foreground">Total Rounds</div>
                            </div>
                            <div className="p-3 rounded-lg bg-purple-500/20 border border-purple-400">
                              <div className="text-2xl font-bold">{executionResult.ffaResult.participants.length}</div>
                              <div className="text-sm text-muted-foreground">Combatants</div>
                            </div>
                            <div className="p-3 rounded-lg bg-green-500/20 border border-green-400">
                              <div className="text-2xl font-bold">{executionResult.ffaResult.survivors.length}</div>
                              <div className="text-sm text-muted-foreground">Survivors</div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* FFA Round-by-Round Battle Log - Scrollable */}
                      <ScrollArea className="flex-1">
                        <div className="space-y-4 pr-4">
                          {executionResult.ffaResult.roundLogs.map((roundLog, roundIndex) => (
                            <Collapsible key={roundLog.roundNumber ?? roundIndex} defaultOpen={(roundLog.roundNumber ?? roundIndex + 1) <= 3}>
                              <Card>
                                <CollapsibleTrigger asChild>
                                  <CardHeader className="cursor-pointer hover:bg-muted/50 py-3">
                                    <div className="flex items-center justify-between">
                                      <CardTitle className="text-base flex items-center gap-2">
                                        <Shield className="h-4 w-4" />
                                        Round {roundLog.roundNumber ?? roundIndex + 1}
                                      </CardTitle>
                                      <div className="flex items-center gap-2">
                                        <Badge variant="outline">
                                          {roundLog.actions.length} actions
                                        </Badge>
                                        <Badge className="bg-green-600 text-white hover:bg-green-700">
                                          {roundLog.remainingAlive} alive
                                        </Badge>
                                        {roundLog.deaths.length > 0 && (
                                          <Badge variant="destructive">
                                            {roundLog.deaths.length} eliminated
                                          </Badge>
                                        )}
                                        <ChevronDown className="h-4 w-4" />
                                      </div>
                                    </div>
                                  </CardHeader>
                                </CollapsibleTrigger>
                                <CollapsibleContent>
                                  <CardContent className="pt-0 space-y-2">
                                    {roundLog.actions.map((action, actionIndex) => (
                                      <div 
                                        key={actionIndex} 
                                        className={`p-3 rounded border ${action.killed ? 'bg-red-500/20 border-red-500' : 'bg-muted/50 border-muted'}`}
                                      >
                                        <div className="flex items-center justify-between flex-wrap gap-2">
                                          <div className="flex items-center gap-2">
                                            <span className="font-semibold text-blue-400">{action.attackerName}</span>
                                            <ArrowRight className="h-4 w-4 text-muted-foreground" />
                                            <span className={action.killed ? 'text-red-400 line-through' : ''}>{action.targetName}</span>
                                          </div>
                                          <div className="flex items-center gap-2">
                                            <Badge variant="outline" className="text-xs">
                                              -{action.damage} HP
                                            </Badge>
                                            <span className="text-xs text-muted-foreground">
                                              ({action.targetHpAfter} HP left)
                                            </span>
                                            {action.killed && (
                                              <Badge variant="destructive" className="text-xs">
                                                <Skull className="h-3 w-3 mr-1" />
                                                ELIMINATED
                                              </Badge>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </CardContent>
                                </CollapsibleContent>
                              </Card>
                            </Collapsible>
                          ))}

                          {/* FFA Placements */}
                          <Card>
                            <CardHeader className="pb-2">
                              <CardTitle className="flex items-center gap-2 text-lg">
                                <Trophy className="h-5 w-5" />
                                Final Placements
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="space-y-2">
                                {executionResult.ffaResult.placements.map((placement) => {
                                  const participant = executionResult.ffaResult?.participants.find(p => p.id === placement.participantId);
                                  return (
                                    <div 
                                      key={placement.participantId}
                                      className={`flex items-center justify-between p-3 rounded ${
                                        placement.placement === 1 ? 'bg-yellow-500 text-white' :
                                        placement.placement === 2 ? 'bg-slate-400 text-white' :
                                        placement.placement === 3 ? 'bg-orange-500 text-white' :
                                        'bg-muted'
                                      }`}
                                    >
                                      <div className="flex items-center gap-3">
                                        <span className="font-bold text-xl w-8">#{placement.placement}</span>
                                        <span className="font-semibold">{placement.name}</span>
                                      </div>
                                      <div className="flex items-center gap-4 text-sm">
                                        <span>{participant?.kills ?? 0} kills</span>
                                        <span>{participant?.damageDealt ?? 0} dmg</span>
                                        {participant?.isAlive ? (
                                          <Badge variant="outline" className="bg-green-500/20 border-green-400">
                                            <Heart className="h-3 w-3 mr-1" />
                                            Survived
                                          </Badge>
                                        ) : (
                                          <span className="text-xs opacity-80">Round {participant?.eliminatedRound}</span>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </CardContent>
                          </Card>
                        </div>
                      </ScrollArea>
                    </>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <p>No detailed battle log available for this scenario type.</p>
                      <p className="text-sm mt-2">Team battle logs are available for PVP and PVE scenarios.</p>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="matches" className="space-y-2">
                  {(executionResult.matches ?? []).map((match, index) => (
                    <Collapsible
                      key={match.matchId}
                      open={expandedMatches.has(match.matchId)}
                      onOpenChange={() => toggleMatchExpanded(match.matchId)}
                    >
                      <Card>
                        <CollapsibleTrigger asChild>
                          <CardHeader className="cursor-pointer hover:bg-muted/50 py-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <span className="text-muted-foreground">#{index + 1}</span>
                                <span className={match.winner?.side === 1 ? 'font-bold text-green-600' : ''}>
                                  {match.side1Combatant.name}
                                </span>
                                <span className="text-muted-foreground">vs</span>
                                <span className={match.winner?.side === 2 ? 'font-bold text-green-600' : ''}>
                                  {match.side2Combatant.name}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline">{match.rounds} rounds</Badge>
                                {match.scoring && (
                                  <Badge variant="secondary" className="bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300">
                                    {match.scoring.side1Score.totalPoints} vs {match.scoring.side2Score.totalPoints} pts
                                  </Badge>
                                )}
                                <Badge variant={match.winner ? 'default' : 'secondary'}>
                                  {match.winner ? `${match.winner.name} wins` : 'Draw'}
                                </Badge>
                                {expandedMatches.has(match.matchId) ? (
                                  <ChevronUp className="h-4 w-4" />
                                ) : (
                                  <ChevronDown className="h-4 w-4" />
                                )}
                              </div>
                            </div>
                          </CardHeader>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <CardContent className="pt-0 space-y-4">
                            {/* Match Scoring Summary */}
                            {match.scoring && (
                              <div className="grid grid-cols-2 gap-4">
                                <div className={`p-3 rounded-lg ${match.scoring.side1Score.totalPoints >= match.scoring.side2Score.totalPoints ? 'bg-purple-500/20 border border-purple-400' : 'bg-muted/50 border border-border'}`}>
                                  <div className="font-semibold text-sm mb-2 text-foreground">{match.side1Combatant.name}</div>
                                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                                    <div>
                                      <div className="font-bold text-lg text-foreground">{match.scoring.side1Score.damageDealt}</div>
                                      <div className="text-foreground/60">Damage</div>
                                    </div>
                                    <div>
                                      <div className="font-bold text-lg text-foreground">{match.scoring.side1Score.kills}</div>
                                      <div className="text-foreground/60">Kills</div>
                                    </div>
                                    <div>
                                      <div className="font-bold text-lg text-amber-500">{match.scoring.side1Score.totalPoints}</div>
                                      <div className="text-foreground/60">Points</div>
                                    </div>
                                  </div>
                                </div>
                                <div className={`p-3 rounded-lg ${match.scoring.side2Score.totalPoints >= match.scoring.side1Score.totalPoints ? 'bg-purple-500/20 border border-purple-400' : 'bg-muted/50 border border-border'}`}>
                                  <div className="font-semibold text-sm mb-2 text-foreground">{match.side2Combatant.name}</div>
                                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                                    <div>
                                      <div className="font-bold text-lg text-foreground">{match.scoring.side2Score.damageDealt}</div>
                                      <div className="text-foreground/60">Damage</div>
                                    </div>
                                    <div>
                                      <div className="font-bold text-lg text-foreground">{match.scoring.side2Score.kills}</div>
                                      <div className="text-foreground/60">Kills</div>
                                    </div>
                                    <div>
                                      <div className="font-bold text-lg text-amber-500">{match.scoring.side2Score.totalPoints}</div>
                                      <div className="text-foreground/60">Points</div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                            
                            {/* Round-by-Round Scoring */}
                            {match.scoring?.roundScores && match.scoring.roundScores.length > 0 && (
                              <div className="rounded border border-border p-3 bg-card">
                                <div className="text-sm font-semibold mb-3 text-foreground">Round-by-Round Scoring</div>
                                <div className="overflow-x-auto">
                                  <table className="w-full text-sm">
                                    <thead>
                                      <tr className="border-b border-border">
                                        <th className="text-left py-2 px-3 font-semibold text-foreground">Round</th>
                                        <th className="text-right py-2 px-3 font-semibold text-foreground">{match.side1Combatant.name} Dmg</th>
                                        <th className="text-right py-2 px-3 font-semibold text-foreground">{match.side1Combatant.name} Pts</th>
                                        <th className="text-right py-2 px-3 font-semibold text-foreground">{match.side2Combatant.name} Dmg</th>
                                        <th className="text-right py-2 px-3 font-semibold text-foreground">{match.side2Combatant.name} Pts</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {match.scoring.roundScores.map((rs) => (
                                        <tr key={rs.round} className="border-b border-border/50">
                                          <td className="py-2 px-3 font-medium text-foreground">R{rs.round}</td>
                                          <td className="text-right py-2 px-3 text-foreground">{rs.side1DamageDealt}</td>
                                          <td className="text-right py-2 px-3 text-amber-500 font-semibold">+{rs.side1PointsEarned}</td>
                                          <td className="text-right py-2 px-3 text-foreground">{rs.side2DamageDealt}</td>
                                          <td className="text-right py-2 px-3 text-amber-500 font-semibold">+{rs.side2PointsEarned}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}
                            
                            {/* Battle Log */}
                            <div>
                              <div className="text-xs font-medium mb-2">Battle Log</div>
                              <ScrollArea className="h-48 rounded border bg-muted/30 p-2">
                                <pre className="text-xs font-mono whitespace-pre-wrap">
                                  {match.log.join('\n')}
                                </pre>
                              </ScrollArea>
                            </div>
                          </CardContent>
                        </CollapsibleContent>
                      </Card>
                    </Collapsible>
                  ))}
                </TabsContent>
              </Tabs>
            </ScrollArea>
          )}
          
          {/* No results fallback - show when nothing is happening */}
          {!executeMutation.isPending && !startSteppedMutation.isPending && !executionResult && !steppedExecution && !isTestDialogOpen && (
            <div className="flex flex-col items-center justify-center py-12">
              <p className="text-muted-foreground">No results available</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
