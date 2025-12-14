import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useState, useEffect, useRef } from "react";
import { Edit2, RefreshCw, RotateCcw, Swords, Sword, Shield, Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import type { RpgPageSettings, Image, Character, Ability, AbilityEffect, ExploreBranch, ExploreOption, ExploreSubOption, Npc, PlayerProgress, Level, CharacterEquippedGear, InventoryItem } from "@shared/schema";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import wolfImage from "@assets/thewizard_httpss.mj.runKJu9qN7GFgM_this_--ar_916_--profile_zep1_55ba77ee-c09d-4752-8136-ec1a7dc93b4f_1761947487132.png";
import { GearSwitchDialog } from "@/components/GearSwitchDialog";
import { getGearName } from "@shared/gearUtils";
import { Tower } from "@/components/Tower";

// Active effect interface
interface ActiveEffect {
  abilityName: string;
  effectType: string;
  value: number;
  remainingDuration: number;
}

// Battle state interface
interface BattleState {
  battleId: string;
  player: {
    name: string;
    portrait: string | null;
    currentHp: number;
    maxHp: number;
    abilities: number[];
    activeEffects?: ActiveEffect[];
  };
  npc: {
    name: string;
    portrait: string | null;
    currentHp: number;
    maxHp: number;
    activeEffects?: ActiveEffect[];
  };
  actionLog: string[];
  debugLog?: string[];
}

// Explore branch data interface
interface ExploreBranchData {
  branch: ExploreBranch;
  options: Array<ExploreOption & { subOptions: ExploreSubOption[] }>;
}

export default function RpgPage() {
  const { toast } = useToast();
  const { isAdmin } = useAuth();
  const [isImageSelectorOpen, setIsImageSelectorOpen] = useState(false);
  const [selectedImageId, setSelectedImageId] = useState<number | null>(null);
  const [selectedPlaceholderImageId, setSelectedPlaceholderImageId] = useState<number | null>(null);
  const [selectedCharacterId, setSelectedCharacterId] = useState<number | null>(null);
  const [isCharacterSelectorOpen, setIsCharacterSelectorOpen] = useState(false);
  const [gameMode, setGameMode] = useState<'initial' | 'scenario' | 'battle' | 'explore-category' | 'explore-options' | 'explore-sub-options'>('initial');
  const [scenarioType, setScenarioType] = useState<string | null>(null);
  const [battleState, setBattleState] = useState<BattleState | null>(null);
  const [battleVictory, setBattleVictory] = useState<boolean>(false);
  const [battleDefeat, setBattleDefeat] = useState<boolean>(false);
  const [exploreBranchData, setExploreBranchData] = useState<ExploreBranchData | null>(null);
  const [selectedExploreOption, setSelectedExploreOption] = useState<ExploreOption & { subOptions: ExploreSubOption[] } | null>(null);
  const [actionFeed, setActionFeed] = useState<string[]>([]);
  const [defeatedNpcId, setDefeatedNpcId] = useState<number | null>(null);
  const [openGearSlot, setOpenGearSlot] = useState<'weapon' | 'armor' | 'item' | null>(null);
  const [isGearMutating, setIsGearMutating] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'rpg' | 'run'>('run');
  
  // Ref for auto-scrolling action feed
  const actionFeedRef = useRef<HTMLDivElement>(null);

  // Auto-scroll action feed to bottom when new messages arrive
  useEffect(() => {
    if (actionFeedRef.current) {
      actionFeedRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [actionFeed, battleState?.actionLog]);

  // Fetch RPG page settings
  const {
    data: settings,
    isLoading: settingsLoading,
  } = useQuery<RpgPageSettings | null>({
    queryKey: ["/api/rpg-page-settings"],
  });

  // Fetch all images
  const {
    data: images = [],
  } = useQuery<Image[]>({
    queryKey: ["/api/images"],
  });

  // Fetch current user data for gold and element display
  const {
    data: currentUser,
  } = useQuery<{ id: number; username: string; email: string; role: string; gold: number; element: number; xp: number; level: number }>({
    queryKey: ["/api/user"],
  });

  // Fetch all characters
  const {
    data: characters = [],
    isLoading: charactersLoading,
  } = useQuery<Character[]>({
    queryKey: ["/api/characters"],
  });

  // Fetch equipped gear for selected character
  const {
    data: equippedGear = [],
  } = useQuery<Array<CharacterEquippedGear & { inventoryItem: InventoryItem }>>({
    queryKey: [`/api/characters/${selectedCharacterId}/gear`],
    enabled: !!selectedCharacterId,
  });

  // Create slot→item map for gear buttons
  const gearBySlot: Record<'weapon' | 'armor' | 'item', (CharacterEquippedGear & { inventoryItem: InventoryItem }) | null> = {
    weapon: equippedGear.find(g => g.slot === 'weapon') || null,
    armor: equippedGear.find(g => g.slot === 'armor') || null,
    item: equippedGear.find(g => g.slot === 'item') || null,
  };

  // Create image lookup map
  const imageMap = new Map(images.map(img => [img.id, img]));

  // Helper to get gear thumbnail (from base item affix)
  const getGearThumbnail = (slot: 'weapon' | 'armor' | 'item') => {
    const gear = gearBySlot[slot];
    
    if (!gear?.inventoryItem?.gearPayload?.affixes) {
      return null;
    }
    
    // Find the base item affix (subsection: 'item')
    const baseItemAffix = gear.inventoryItem.gearPayload.affixes.find(
      (affix: any) => affix.subsection === 'item'
    );
    
    if (baseItemAffix && (baseItemAffix as any).thumbnailId) {
      const thumbnailId = (baseItemAffix as any).thumbnailId;
      const image = imageMap.get(thumbnailId);
      if (image) return image.imageData;
    }
    
    return null;
  };

  // Fetch all abilities (for displaying ability names in battle)
  const {
    data: abilities = [],
  } = useQuery<Ability[]>({
    queryKey: ["/api/abilities"],
  });

  // Fetch abilities with effects for battle tooltips
  const abilityIds = battleState?.player.abilities.slice(0, 3) || [];
  const {
    data: abilitiesWithEffects = [],
  } = useQuery<Array<Ability & { effects: AbilityEffect[] }>>({
    queryKey: ["/api/rpg/abilities", abilityIds.join(',')],
    queryFn: abilityIds.length > 0 ? async () => {
      const response = await fetch(`/api/rpg/abilities?ids=${abilityIds.join(',')}`, {
        credentials: 'include'
      });
      if (!response.ok) {
        throw new Error('Failed to fetch abilities with effects');
      }
      return response.json();
    } : undefined,
    enabled: abilityIds.length > 0 && gameMode === 'battle',
  });

  // Fetch player progress for current character
  const {
    data: playerProgress,
    refetch: refetchPlayerProgress,
  } = useQuery<PlayerProgress | null>({
    queryKey: ["/api/player-progress", selectedCharacterId],
    queryFn: selectedCharacterId 
      ? async () => {
          const response = await fetch(`/api/player-progress/${selectedCharacterId}`);
          if (!response.ok) return null;
          return response.json();
        }
      : undefined,
    enabled: !!selectedCharacterId,
  });

  // Fetch all NPCs (to get xpReward when battle ends)
  const {
    data: npcs = [],
  } = useQuery<Npc[]>({
    queryKey: ["/api/npcs"],
  });

  // Fetch all levels (to check for level-up)
  const {
    data: levels = [],
  } = useQuery<Level[]>({
    queryKey: ["/api/levels"],
  });

  // Fetch scenario from Google Sheet (only when in scenario mode)
  const {
    data: scenario,
    isLoading: scenarioLoading,
    isFetching: scenarioFetching,
  } = useQuery<{ name: string; buttonA?: string; buttonB?: string; buttonC?: string }>({
    queryKey: ["/api/rpg/scenario", scenarioType],
    queryFn: async () => {
      const url = scenarioType 
        ? `/api/rpg/scenario?type=${encodeURIComponent(scenarioType)}`
        : "/api/rpg/scenario";
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch scenario");
      return response.json();
    },
    enabled: gameMode === 'scenario' && scenarioType !== null,
  });

  // Find the current image
  const currentImage = images.find(img => img.id === settings?.imageId);

  // Find the treasure image and placeholder image
  const treasureImage = images.find(img => img.id === settings?.treasureImageId);
  const placeholderImage = images.find(img => img.id === settings?.placeholderImageId);

  // Find the selected character
  const selectedCharacter = characters.find(char => char.id === selectedCharacterId);

  // Helper function to get stat buff from active effects
  const getStatBuff = (statName: string): { value: number; duration: number } | null => {
    if (!battleState?.player.activeEffects) return null;
    
    const effect = battleState.player.activeEffects.find(
      (e) => e.effectType.toLowerCase() === statName.toLowerCase()
    );
    
    return effect ? { value: effect.value, duration: effect.remainingDuration } : null;
  };

  // Helper function to get buffed stat value
  const getBuffedStat = (baseStat: number, statName: string): number => {
    const buff = getStatBuff(statName);
    return buff ? baseStat + buff.value : baseStat;
  };

  // Load selected character from localStorage on mount
  useEffect(() => {
    const storedCharacterId = localStorage.getItem('rpg-selected-character');
    if (storedCharacterId) {
      setSelectedCharacterId(parseInt(storedCharacterId));
    } else {
      // Show character selector if no character is selected
      setIsCharacterSelectorOpen(true);
    }
  }, []);

  // Save selected character to localStorage when it changes
  useEffect(() => {
    if (selectedCharacterId !== null) {
      localStorage.setItem('rpg-selected-character', selectedCharacterId.toString());
    }
  }, [selectedCharacterId]);

  // Update settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async ({imageId, placeholderImageId}: {imageId: number | null, placeholderImageId: number | null}) => {
      return await apiRequest("POST", "/api/rpg-page-settings", { imageId, placeholderImageId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rpg-page-settings"] });
      toast({
        title: "Images updated",
        description: "The RPG page images have been updated successfully.",
      });
      setIsImageSelectorOpen(false);
    },
    onError: (error) => {
      console.error("Failed to update RPG page images:", error);
      toast({
        title: "Error",
        description: "Failed to update images. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Fetch random explore branch mutation with category
  const fetchExploreBranchMutation = useMutation({
    mutationFn: async (category: 'city' | 'wilderness' | 'dungeon') => {
      const response = await fetch(`/api/explore-branches/active/random/${category}`);
      if (!response.ok) throw new Error("Failed to fetch explore branch");
      return await response.json() as ExploreBranchData;
    },
    onSuccess: (data) => {
      setExploreBranchData(data);
      setSelectedExploreOption(null);
      setGameMode('explore-options');
      setActionFeed(prev => [...prev, `${data.branch.name}: Choose your approach...`]);
    },
    onError: (error) => {
      console.error("Failed to fetch explore branch:", error);
      toast({
        title: "Error",
        description: "No active explore branches found. Contact admin.",
        variant: "destructive",
      });
    },
  });

  // Execute discovery item reward mutation
  const executeDiscoveryRewardMutation = useMutation({
    mutationFn: async (itemPayload: any) => {
      const response = await apiRequest("POST", "/api/discovery/execute-reward", itemPayload);
      return await response.json();
    },
    onSuccess: (data) => {
      if (data.success && data.rewardDescription) {
        setActionFeed(prev => [...prev, data.rewardDescription]);
        // Invalidate queries to update gold, element, and inventory
        queryClient.invalidateQueries({ queryKey: ['/api/user'] });
        queryClient.invalidateQueries({ queryKey: ['/api/inventory'] });
      }
    },
    onError: (error) => {
      console.error("Failed to execute discovery reward:", error);
      setActionFeed(prev => [...prev, "Failed to claim reward."]);
    },
  });

  // Start battle mutation
  const startBattleMutation = useMutation({
    mutationFn: async ({ characterId, npcId }: { characterId: number; npcId?: number }) => {
      const response = await apiRequest("POST", "/api/rpg/battle/start", { characterId, npcId });
      return await response.json();
    },
    onSuccess: (data: BattleState) => {
      // Add initial battle message to action log if it's empty
      const initialActionLog = data.actionLog.length === 0 
        ? [`Battle begins! ${data.player.name} vs ${data.npc.name}!`]
        : data.actionLog;
      
      setBattleState({
        ...data,
        actionLog: initialActionLog,
      });
      setBattleVictory(false);
      setBattleDefeat(false);
      setDefeatedNpcId(null);
      setGameMode('battle');
      toast({
        title: "Battle Started!",
        description: `${data.player.name} vs ${data.npc.name}`,
      });
    },
    onError: (error) => {
      console.error("Failed to start battle:", error);
      toast({
        title: "Error",
        description: "Failed to start battle. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Battle action mutation
  const battleActionMutation = useMutation({
    mutationFn: async ({ battleId, abilityId }: { battleId: string; abilityId: number }) => {
      const response = await apiRequest("POST", "/api/rpg/battle/action", { battleId, abilityId });
      return await response.json();
    },
    onSuccess: async (data) => {
      if (!battleState) return;

      // Update battle state with new HP, active effects, action log, and debug log
      setBattleState({
        ...battleState,
        player: {
          ...battleState.player,
          currentHp: data.playerHp,
          activeEffects: data.playerEffects || [],
        },
        npc: {
          ...battleState.npc,
          currentHp: data.npcHp,
          activeEffects: data.npcEffects || [],
        },
        actionLog: data.actionLog,
        debugLog: data.debugLog,
      });

      // Check if battle is complete
      if (data.isComplete) {
        const isVictory = data.winnerId === 'player';
        
        if (isVictory) {
          setBattleVictory(true);
          setBattleDefeat(false);
          setDefeatedNpcId(data.npcId);

          // Award XP and check for level-up
          await handleBattleVictory(data.npcId);
          
          toast({
            title: "Victory!",
            description: `You defeated ${battleState.npc.name}!`,
          });
        } else {
          // Player died
          setBattleVictory(false);
          setBattleDefeat(true);
          
          // Add death message to battle action log
          setBattleState(prev => {
            if (!prev) return prev;
            return {
              ...prev,
              actionLog: [...prev.actionLog, "You DIED. Game Over."],
            };
          });
          
          toast({
            title: "Defeat!",
            description: `You were defeated by ${battleState.npc.name}!`,
            variant: "destructive",
          });
        }
      }
    },
    onError: (error) => {
      console.error("Failed to execute battle action:", error);
      toast({
        title: "Error",
        description: "Failed to execute action. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleImageUpdate = () => {
    updateSettingsMutation.mutate({
      imageId: selectedImageId,
      placeholderImageId: selectedPlaceholderImageId
    });
  };

  const handleBattleVictory = async (npcId: number) => {
    if (!selectedCharacterId || !battleState) return;

    // Find the NPC to get xpReward
    const defeatedNpc = npcs.find(npc => npc.id === npcId);
    if (!defeatedNpc) {
      console.error("NPC not found:", npcId);
      return;
    }

    const xpAwarded = defeatedNpc.xpReward || 1;

    // Award XP to player progress
    try {
      const response = await apiRequest("POST", `/api/player-progress/${selectedCharacterId}/award-xp`, {
        xp: xpAwarded,
      });
      const result = await response.json();

      // Add XP award to battle action log
      setBattleState(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          actionLog: [...prev.actionLog, `You gained ${xpAwarded} XP!`],
        };
      });

      // Check if player leveled up
      if (result.leveledUp) {
        const oldLevel = result.oldLevel;
        const newLevel = result.newLevel;
        
        // Add level-up message to battle action log
        setBattleState(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            actionLog: [...prev.actionLog, `LEVEL UP! You are now Level ${newLevel}!`],
          };
        });
        
        // Refetch character data to update level display
        queryClient.invalidateQueries({ queryKey: ["/api/characters"] });
        queryClient.invalidateQueries({ queryKey: ["/api/player-progress", selectedCharacterId] });
      }
    } catch (error) {
      console.error("Failed to award XP:", error);
      toast({
        title: "Error",
        description: "Failed to award XP. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleOnward = () => {
    // Reset to initial state but keep the character
    setGameMode('initial');
    setScenarioType(null);
    setBattleState(null);
    setBattleVictory(false);
    setBattleDefeat(false);
    setDefeatedNpcId(null);
    setExploreBranchData(null);
    setSelectedExploreOption(null);
    setActionFeed([]);
    toast({
      title: "Ready for your next adventure!",
      description: "Choose your next action: Explore, Battle, or Quest.",
    });
  };

  const handleRefreshScenario = () => {
    setGameMode('initial');
    setScenarioType(null);
    setBattleState(null);
    setBattleVictory(false);
    setBattleDefeat(false);
    setDefeatedNpcId(null);
    setExploreBranchData(null);
    setSelectedExploreOption(null);
    setActionFeed([]);
    toast({
      title: "Reset to actions",
      description: "Choose your next action: Explore, Battle, or Quest.",
    });
  };

  const handleRestartSession = () => {
    // Reset game state
    setGameMode('initial');
    setScenarioType(null);
    setBattleState(null);
    setBattleVictory(false);
    setBattleDefeat(false);
    setDefeatedNpcId(null);
    setSelectedCharacterId(null);
    setExploreBranchData(null);
    setSelectedExploreOption(null);
    setActionFeed([]);
    
    // Clear localStorage
    localStorage.removeItem('rpg-selected-character');
    
    // Open character selector
    setIsCharacterSelectorOpen(true);
    
    toast({
      title: "Session restarted",
      description: "Select a character to begin a new game session.",
    });
  };

  // Handle initial action button clicks (Explore, Battle, Quest)
  const handleActionClick = (action: 'Explore' | 'Battle' | 'Quest') => {
    if (action === 'Battle') {
      // Start a battle with the selected character (random NPC)
      if (selectedCharacterId) {
        startBattleMutation.mutate({ characterId: selectedCharacterId });
      }
    } else if (action === 'Explore') {
      // Show category selection (City, Wilderness, Dungeon)
      setGameMode('explore-category');
      setActionFeed(prev => [...prev, `Choose your exploration path...`]);
    } else {
      // For Quest, use old scenario mode
      setScenarioType(action);
      setGameMode('scenario');
    }
  };

  // Handle scenario button clicks (A, B, C)
  const handleScenarioButtonClick = (button: 'A' | 'B' | 'C') => {
    // TODO: Implement scenario button logic (placeholder for now)
    toast({
      title: `Button ${button} clicked`,
      description: `You selected: ${button === 'A' ? scenario?.buttonA : button === 'B' ? scenario?.buttonB : scenario?.buttonC}`,
    });
  };

  // Handle category selection (City, Wilderness, Dungeon)
  const handleCategoryClick = (categoryIndex: number) => {
    const categories = ['city', 'wilderness', 'dungeon'] as const;
    const category = categories[categoryIndex];
    const categoryNames = ['City', 'Wilderness', 'Dungeon'];
    
    setActionFeed(prev => [...prev, `${categoryNames[categoryIndex]}: Searching for adventure...`]);
    fetchExploreBranchMutation.mutate(category);
  };

  // Handle explore option clicks (A, B, C) - selecting branch options
  const handleExploreOptionClick = (optionIndex: number) => {
    if (!exploreBranchData) return;
    
    const option = exploreBranchData.options[optionIndex];
    if (!option) return;

    setSelectedExploreOption(option);
    setGameMode('explore-sub-options');
    
    // Add to action feed instead of toast
    setActionFeed(prev => [...prev, `${option.name}: Choose your approach...`]);
  };

  // Handle explore sub-option clicks (A, B, C) - final exploration choice
  const handleExploreSubOptionClick = (subOptionIndex: number) => {
    if (!selectedExploreOption) return;
    
    const subOption = selectedExploreOption.subOptions[subOptionIndex];
    if (!subOption) return;

    // Parse outcome data
    const outcomeData = subOption.outcomeData as any;

    // Add action text to feed
    setActionFeed(prev => [...prev, `${subOption.name}: ${subOption.actionText}`]);

    // Execute outcome based on type
    if (subOption.outcomeType === 'encounter') {
      // Start battle with specific NPC or random
      if (selectedCharacterId) {
        const npcId = outcomeData.battleType === 'specific' ? outcomeData.npcId : undefined;
        startBattleMutation.mutate({ characterId: selectedCharacterId, npcId });
      }
    } else if (subOption.outcomeType === 'discovery') {
      // Check if discovery has item payload
      if (outcomeData.discoveryType === 'item' && outcomeData.itemPayload) {
        // Execute discovery item reward
        executeDiscoveryRewardMutation.mutate(outcomeData.itemPayload);
      }
      
      // Return to initial mode after discovery
      setTimeout(() => {
        handleRefreshScenario();
      }, 2000);
    } else if (subOption.outcomeType === 'event') {
      // Return to initial mode after event
      setTimeout(() => {
        handleRefreshScenario();
      }, 2000);
    }
  };

  // Handle ability selection in battle
  const handleAbilityClick = (abilityIndex: number) => {
    if (!battleState || !selectedCharacter) return;

    const abilityId = battleState.player.abilities[abilityIndex];
    if (!abilityId) {
      toast({
        title: "No ability",
        description: "This ability slot is empty.",
        variant: "destructive",
      });
      return;
    }

    battleActionMutation.mutate({
      battleId: battleState.battleId,
      abilityId,
    });
  };

  // Helper function to format ability effect descriptions
  const formatEffectDescription = (effect: AbilityEffect): string => {
    const actionText = effect.effectAction === 'heal' ? '+' : effect.effectAction === 'damage' ? '-' : '';
    const targetText = effect.target === 'self' ? 'Self' : effect.target === 'enemy' ? 'Enemy' : 'Party';
    const rangeText = effect.effectMin === effect.effectMax 
      ? `${effect.effectMin}` 
      : `${effect.effectMin}-${effect.effectMax}`;
    
    let typeText = '';
    if (effect.effectType === 'hp') {
      typeText = effect.effectAction === 'heal' ? 'Heal' : 'Damage';
    } else {
      // Capitalize first letter of stat type
      typeText = effect.effectType.charAt(0).toUpperCase() + effect.effectType.slice(1);
    }
    
    let description = `${typeText} ${actionText}${rangeText}`;
    
    if (effect.target) {
      description += ` (${targetText})`;
    }
    
    if (effect.duration > 1) {
      description += ` for ${effect.duration} rounds`;
    }
    
    return description;
  };

  // Get player abilities for battle mode
  const playerAbilities = battleState
    ? battleState.player.abilities.slice(0, 3).map(abilityId => {
        // Convert to number if it's a string
        const id = typeof abilityId === 'string' ? parseInt(abilityId, 10) : abilityId;
        const ability = abilities.find(a => a.id === id);
        return ability?.name || `Ability ${id}`;
      })
    : [];

  // Get ability tooltip content for battle mode
  const getAbilityTooltip = (abilityIndex: number): string => {
    if (!battleState || !abilitiesWithEffects.length) return '';
    
    const abilityId = battleState.player.abilities[abilityIndex];
    const id = typeof abilityId === 'string' ? parseInt(abilityId, 10) : abilityId;
    const abilityWithEffects = abilitiesWithEffects.find(a => a.id === id);
    
    if (!abilityWithEffects || !abilityWithEffects.effects.length) {
      return 'No effects';
    }
    
    return abilityWithEffects.effects
      .map(effect => formatEffectDescription(effect))
      .join('\n');
  };

  if (settingsLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-4xl font-bold" data-testid="text-rpg-header">
          <span 
            onClick={() => setActiveTab('rpg')}
            className={`cursor-pointer transition-colors ${activeTab === 'rpg' ? 'text-orange-500' : 'text-muted-foreground hover:text-foreground'}`}
            data-testid="tab-rpg"
          >
            RPG
          </span>
          <span className="text-muted-foreground">/</span>
          <span 
            onClick={() => setActiveTab('run')}
            className={`cursor-pointer transition-colors ${activeTab === 'run' ? 'text-orange-500' : 'text-muted-foreground hover:text-foreground'}`}
            data-testid="tab-run"
          >
            RUN
          </span>
        </h1>
        {isAdmin && activeTab === 'rpg' && (
          <div className="flex gap-2">
            <Button
              onClick={handleRestartSession}
              variant="outline"
              data-testid="button-restart-session"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              New Game
            </Button>
            <Button
              onClick={handleRefreshScenario}
              variant="outline"
              data-testid="button-refresh-scenario"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Scenario
            </Button>
            <Button
              onClick={() => {
                setSelectedImageId(settings?.imageId || null);
                setSelectedPlaceholderImageId(settings?.placeholderImageId || null);
                setIsImageSelectorOpen(true);
              }}
              variant="outline"
              data-testid="button-edit-rpg-image"
            >
              <Edit2 className="h-4 w-4 mr-2" />
              Change Image
            </Button>
          </div>
        )}
      </div>

      {activeTab === 'run' ? (
        <div className="min-h-[400px]" data-testid="run-tab-content">
          {selectedCharacter ? (
            <Tower character={selectedCharacter} />
          ) : (
            <div className="flex items-center justify-center h-full">
              <p className="text-muted-foreground">Select a character to enter The Tower</p>
            </div>
          )}
        </div>
      ) : (
      <>
      {/* 9:16 Portrait Image Display - 3 images centered with buttons below */}
      <div className="flex justify-center">
        <div className="flex flex-col gap-[7px]">
          {/* Three columns row */}
          <div className="flex justify-center items-start gap-[7px] max-w-full">
            {/* Column 1: Left Frame (single tall frame) */}
            <div className="flex flex-col gap-[7px]" style={{ width: '200px' }}>
              {/* Stats Label */}
            <div className="text-center" style={{ minHeight: '28px' }}>
              <h2 className="text-lg font-bold m-0" data-testid="text-stats-label">
                Stats
              </h2>
            </div>
            <Card className="overflow-hidden" style={{ width: 'auto', maxWidth: '100%', height: '407px' }}>
              <div className="relative w-full h-full p-4">
                {/* All stats in 2-column, 4-row layout */}
                <div className="flex flex-col justify-evenly h-full gap-3">
                  {/* Row 1: STR and INT */}
                  <div className="flex justify-evenly gap-3">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-semibold" data-testid="label-str">STR</span>
                      <div className="relative">
                        <Button
                          className={`aspect-square w-11 h-11 text-xs font-bold ${
                            getStatBuff('strength') 
                              ? 'bg-green-600 hover:bg-green-700' 
                              : 'bg-purple-600 hover:bg-purple-700'
                          } text-white`}
                          data-testid="button-str"
                          onClick={() => {}}
                          disabled={!selectedCharacter}
                        >
                          {selectedCharacter ? getBuffedStat(selectedCharacter.strength, 'strength') : "—"}
                        </Button>
                        {getStatBuff('strength') && (
                          <span className="absolute -top-1 -right-1 bg-yellow-500 text-black text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center" data-testid="buff-duration-str">
                            {getStatBuff('strength')!.duration}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-semibold" data-testid="label-int">INT</span>
                      <div className="relative">
                        <Button
                          className={`aspect-square w-11 h-11 text-xs font-bold ${
                            getStatBuff('intelligence') 
                              ? 'bg-green-600 hover:bg-green-700' 
                              : 'bg-purple-600 hover:bg-purple-700'
                          } text-white`}
                          data-testid="button-int"
                          onClick={() => {}}
                          disabled={!selectedCharacter}
                        >
                          {selectedCharacter ? getBuffedStat(selectedCharacter.intelligence, 'intelligence') : "—"}
                        </Button>
                        {getStatBuff('intelligence') && (
                          <span className="absolute -top-1 -right-1 bg-yellow-500 text-black text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center" data-testid="buff-duration-int">
                            {getStatBuff('intelligence')!.duration}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* Row 2: AWA and ACC */}
                  <div className="flex justify-evenly gap-3">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-semibold" data-testid="label-awa">AWA</span>
                      <div className="relative">
                        <Button
                          className={`aspect-square w-11 h-11 text-xs font-bold ${
                            getStatBuff('awareness') 
                              ? 'bg-green-600 hover:bg-green-700' 
                              : 'bg-purple-600 hover:bg-purple-700'
                          } text-white`}
                          data-testid="button-awa"
                          onClick={() => {}}
                          disabled={!selectedCharacter}
                        >
                          {selectedCharacter ? getBuffedStat(selectedCharacter.awareness, 'awareness') : "—"}
                        </Button>
                        {getStatBuff('awareness') && (
                          <span className="absolute -top-1 -right-1 bg-yellow-500 text-black text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center" data-testid="buff-duration-awa">
                            {getStatBuff('awareness')!.duration}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-semibold" data-testid="label-acc">ACC</span>
                      <div className="relative">
                        <Button
                          className={`aspect-square w-11 h-11 text-xs font-bold ${
                            getStatBuff('accuracy') 
                              ? 'bg-green-600 hover:bg-green-700' 
                              : 'bg-purple-600 hover:bg-purple-700'
                          } text-white`}
                          data-testid="button-acc"
                          onClick={() => {}}
                          disabled={!selectedCharacter}
                        >
                          {selectedCharacter ? getBuffedStat(selectedCharacter.accuracy, 'accuracy') : "—"}
                        </Button>
                        {getStatBuff('accuracy') && (
                          <span className="absolute -top-1 -right-1 bg-yellow-500 text-black text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center" data-testid="buff-duration-acc">
                            {getStatBuff('accuracy')!.duration}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* Row 3: SPD and CHA */}
                  <div className="flex justify-evenly gap-3">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-semibold" data-testid="label-spd">SPD</span>
                      <div className="relative">
                        <Button
                          className={`aspect-square w-11 h-11 text-xs font-bold ${
                            getStatBuff('speed') 
                              ? 'bg-green-600 hover:bg-green-700' 
                              : 'bg-purple-600 hover:bg-purple-700'
                          } text-white`}
                          data-testid="button-spd"
                          onClick={() => {}}
                          disabled={!selectedCharacter}
                        >
                          {selectedCharacter ? getBuffedStat(selectedCharacter.speed, 'speed') : "—"}
                        </Button>
                        {getStatBuff('speed') && (
                          <span className="absolute -top-1 -right-1 bg-yellow-500 text-black text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center" data-testid="buff-duration-spd">
                            {getStatBuff('speed')!.duration}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-semibold" data-testid="label-cha">CHA</span>
                      <div className="relative">
                        <Button
                          className={`aspect-square w-11 h-11 text-xs font-bold ${
                            getStatBuff('charisma') 
                              ? 'bg-green-600 hover:bg-green-700' 
                              : 'bg-purple-600 hover:bg-purple-700'
                          } text-white`}
                          data-testid="button-cha"
                          onClick={() => {}}
                          disabled={!selectedCharacter}
                        >
                          {selectedCharacter ? getBuffedStat(selectedCharacter.charisma, 'charisma') : "—"}
                        </Button>
                        {getStatBuff('charisma') && (
                          <span className="absolute -top-1 -right-1 bg-yellow-500 text-black text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center" data-testid="buff-duration-cha">
                            {getStatBuff('charisma')!.duration}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* Row 4: XF and CON */}
                  <div className="flex justify-evenly gap-3">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-semibold" data-testid="label-xf">XF</span>
                      <div className="relative">
                        <Button
                          className={`aspect-square w-11 h-11 text-xs font-bold ${
                            getStatBuff('xFactor') 
                              ? 'bg-green-600 hover:bg-green-700' 
                              : 'bg-purple-600 hover:bg-purple-700'
                          } text-white`}
                          data-testid="button-xf"
                          onClick={() => {}}
                          disabled={!selectedCharacter}
                        >
                          {selectedCharacter ? getBuffedStat(selectedCharacter.xFactor, 'xFactor') : "—"}
                        </Button>
                        {getStatBuff('xFactor') && (
                          <span className="absolute -top-1 -right-1 bg-yellow-500 text-black text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center" data-testid="buff-duration-xf">
                            {getStatBuff('xFactor')!.duration}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-semibold" data-testid="label-con">CON</span>
                      <div className="relative">
                        <Button
                          className={`aspect-square w-11 h-11 text-xs font-bold ${
                            getStatBuff('constitution') 
                              ? 'bg-green-600 hover:bg-green-700' 
                              : 'bg-purple-600 hover:bg-purple-700'
                          } text-white`}
                          data-testid="button-con"
                          onClick={() => {}}
                          disabled={!selectedCharacter}
                        >
                          {selectedCharacter ? getBuffedStat(selectedCharacter.constitution, 'constitution') : "—"}
                        </Button>
                        {getStatBuff('constitution') && (
                          <span className="absolute -top-1 -right-1 bg-yellow-500 text-black text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center" data-testid="buff-duration-con">
                            {getStatBuff('constitution')!.duration}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
            </div>

          {/* Column 2: Character Name + Two 4:4 Images + Button B */}
          <div className="flex flex-col gap-[7px]" style={{ width: '200px' }}>
            {/* Character Name */}
            <div className="text-center flex items-center justify-center" style={{ height: '28px', minHeight: '28px', maxHeight: '28px' }}>
              <h2 className="text-lg font-bold m-0 leading-none" data-testid="text-character-name">
                {selectedCharacter?.name ?? "—"}
              </h2>
            </div>
            {/* First 4:4 Image with overlays */}
            <Card className="overflow-hidden mt-0" style={{ width: 'auto', maxWidth: '100%', marginTop: 0 }} data-testid="center-top-card">
              <div className="relative" style={{ aspectRatio: '1/1' }}>
                {selectedCharacter?.portrait ? (
                  <img
                    src={selectedCharacter.portrait}
                    alt={selectedCharacter.name}
                    className="w-full h-full object-cover"
                    data-testid="img-rpg-portrait-2"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800">
                    <p className="text-gray-500 dark:text-gray-400" data-testid="text-no-image-2">
                      No character selected
                    </p>
                  </div>
                )}
                {/* Top-left: Level with XP Tooltip */}
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="absolute top-1 left-1 bg-purple-600 px-1.5 py-0.5 rounded text-xs cursor-help" data-testid="lvl-overlay-center">
                        <span className="text-white font-semibold">
                          Lvl: {selectedCharacter?.level ?? 1}
                        </span>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent className="w-64">
                      {selectedCharacter && playerProgress && levels.length > 0 ? (
                        <div className="space-y-2">
                          <p className="text-sm font-semibold">
                            Level {selectedCharacter.level} Progress
                          </p>
                          {(() => {
                            const currentLevel = selectedCharacter.level;
                            const nextLevel = levels.find(l => l.level === currentLevel + 1);
                            const currentXp = playerProgress.currentXp || 0;
                            const currentLevelData = levels.find(l => l.level === currentLevel);
                            const xpNeeded = nextLevel ? nextLevel.xpNeeded : (currentLevelData?.xpNeeded || 0);
                            const xpForCurrentLevel = currentLevelData?.xpNeeded || 0;
                            const xpProgress = nextLevel ? (currentXp - xpForCurrentLevel) : 0;
                            const xpRequired = nextLevel ? (xpNeeded - xpForCurrentLevel) : 1;
                            const progressPercent = nextLevel ? Math.min(100, (xpProgress / xpRequired) * 100) : 100;
                            
                            return (
                              <>
                                <p className="text-xs text-muted-foreground">
                                  {currentXp.toLocaleString()} / {xpNeeded.toLocaleString()} XP
                                </p>
                                <Progress value={progressPercent} className="h-2" />
                                {!nextLevel && (
                                  <p className="text-xs text-muted-foreground italic">
                                    Max level reached!
                                  </p>
                                )}
                              </>
                            );
                          })()}
                        </div>
                      ) : (
                        <p className="text-xs">No XP data available</p>
                      )}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                {/* Top-right: HP */}
                <div className="absolute top-1 right-1 bg-blue-600 px-1.5 py-0.5 rounded text-xs" data-testid="hp-overlay-center">
                  <span className="text-white font-semibold">
                    HP: {gameMode === 'battle' && battleState 
                      ? `${battleState.player.currentHp}/${battleState.player.maxHp}` 
                      : `${selectedCharacter?.currentHp ?? 100}/${selectedCharacter?.maxHp ?? 100}`}
                  </span>
                </div>
                {/* Bottom-left: Gold */}
                <div className="absolute bottom-1 left-1 bg-yellow-600 px-1.5 py-0.5 rounded text-xs" data-testid="gold-overlay-center">
                  <span className="text-white font-semibold">Gold: {currentUser?.gold ?? 100}</span>
                </div>
                {/* Bottom-right: Element */}
                <div className="absolute bottom-1 right-1 bg-green-600 px-1.5 py-0.5 rounded text-xs" data-testid="ele-overlay-center">
                  <span className="text-white font-semibold">Ele: {currentUser?.element ?? 100}</span>
                </div>
              </div>
            </Card>

            {/* Second 4:4 Image - Shows NPC in battle mode or treasure on victory */}
            <Card className="overflow-hidden" style={{ width: 'auto', maxWidth: '100%' }}>
              <div className="relative" style={{ aspectRatio: '1/1' }}>
                {battleVictory && treasureImage ? (
                  <>
                    <img
                      src={treasureImage.imageData}
                      alt={treasureImage.name}
                      className="w-full h-full object-contain"
                      data-testid="img-treasure"
                    />
                    {/* Treasure Name overlay */}
                    <div className="absolute top-1 left-1 bg-yellow-600 px-1.5 py-0.5 rounded text-xs" data-testid="treasure-name-overlay">
                      <span className="text-white font-semibold">
                        {treasureImage.name}
                      </span>
                    </div>
                  </>
                ) : battleState && battleState.npc.portrait ? (
                  <>
                    <img
                      src={battleState.npc.portrait}
                      alt={battleState.npc.name}
                      className="w-full h-full object-contain"
                      data-testid="img-npc-portrait"
                    />
                    {/* NPC Name overlay */}
                    <div className="absolute top-1 left-1 bg-red-600 px-1.5 py-0.5 rounded text-xs" data-testid="npc-name-overlay">
                      <span className="text-white font-semibold">
                        {battleState.npc.name}
                      </span>
                    </div>
                    {/* NPC HP overlay */}
                    <div className="absolute top-1 right-1 bg-red-600 px-1.5 py-0.5 rounded text-xs" data-testid="npc-hp-overlay">
                      <span className="text-white font-semibold">
                        HP: {battleState.npc.currentHp}/{battleState.npc.maxHp}
                      </span>
                    </div>
                    {/* HP Bar */}
                    <div className="absolute bottom-1 left-1 right-1">
                      <Progress 
                        value={(battleState.npc.currentHp / battleState.npc.maxHp) * 100} 
                        className="h-2"
                        data-testid="npc-hp-bar"
                      />
                    </div>
                  </>
                ) : placeholderImage ? (
                  <img
                    src={placeholderImage.imageData}
                    alt={placeholderImage.name}
                    className="w-full h-full object-contain"
                    data-testid="img-placeholder"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800">
                    <p className="text-gray-500 dark:text-gray-400" data-testid="text-placeholder-image">
                      {battleState ? "No portrait" : "Placeholder"}
                    </p>
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Column 3: Right Frame (single tall frame) */}
          <div className="flex flex-col gap-[7px]" style={{ width: '200px' }}>
            {/* Gear Label */}
            <div className="text-center" style={{ minHeight: '28px' }}>
              <h2 className="text-lg font-bold m-0" data-testid="text-gear-label">
                Gear
              </h2>
            </div>
            <Card className="overflow-hidden" style={{ width: 'auto', maxWidth: '100%', height: '407px' }}>
              <div className="relative w-full h-full">
                <svg
                  className="w-full h-full"
                  viewBox="0 0 1 1"
                  xmlns="http://www.w3.org/2000/svg"
                  preserveAspectRatio="none"
                  data-testid="blank-frame-right"
                >
                  <rect width="1" height="1" fill="transparent" />
                </svg>
                {/* WPN, ARM, GEAR buttons with labels */}
                <div className="absolute inset-0 flex flex-col items-center justify-evenly py-5">
                  <TooltipProvider>
                    {/* Weapon Slot */}
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-semibold" data-testid="label-wpn">WPN</span>
                      <HoverCard>
                        <HoverCardTrigger asChild>
                          <div>
                            <Button
                              className={`aspect-square w-11 h-11 text-xs p-1 ${gameMode === 'battle' || !!openGearSlot || isGearMutating ? 'opacity-50 cursor-not-allowed' : ''}`}
                              data-testid="button-weap"
                              onClick={() => gameMode !== 'battle' && !openGearSlot && !isGearMutating && selectedCharacterId && setOpenGearSlot('weapon')}
                              disabled={gameMode === 'battle' || !selectedCharacterId || !!openGearSlot || isGearMutating}
                            >
                              {getGearThumbnail('weapon') ? (
                                <img src={getGearThumbnail('weapon')!} alt="weapon" className="w-full h-full object-cover rounded" />
                              ) : (
                                <Sword className="h-5 w-5" />
                              )}
                            </Button>
                          </div>
                        </HoverCardTrigger>
                        <HoverCardContent className="w-64">
                          {gameMode === 'battle' ? (
                            <p className="text-sm">Cannot change gear during battle</p>
                          ) : gearBySlot.weapon && gearBySlot.weapon.inventoryItem ? (
                            <div className="space-y-2">
                              <p className="font-semibold">{getGearName(gearBySlot.weapon.inventoryItem.gearPayload)}</p>
                              {gearBySlot.weapon.inventoryItem.gearPayload?.affixes?.some((a: any) => a.effects?.length > 0) && (
                                <div className="text-sm space-y-1">
                                  <p className="text-muted-foreground font-semibold">Effects:</p>
                                  {gearBySlot.weapon.inventoryItem.gearPayload.affixes.map((affix: any, idx: number) => 
                                    affix.effects?.map((effect: any, eIdx: number) => (
                                      <div key={`${idx}-${eIdx}`} className="text-xs">
                                        • {effect.type === 'stat' 
                                          ? `${effect.value > 0 ? '+' : ''}${effect.value} ${effect.stat.charAt(0).toUpperCase() + effect.stat.slice(1)}${effect.target === 'enemy' ? ' (to enemy)' : ''}`
                                          : effect.type === 'damage' 
                                          ? `${effect.minDamage}-${effect.maxDamage} Damage${effect.rounds > 1 ? ` for ${effect.rounds} rounds` : ''}${effect.target === 'enemy' ? ' (to enemy)' : ''}`
                                          : effect.type === 'trigger'
                                          ? `Trigger: ${effect.triggeredEffect.type === 'stat' ? `${effect.triggeredEffect.value > 0 ? '+' : ''}${effect.triggeredEffect.value} ${effect.triggeredEffect.stat.charAt(0).toUpperCase() + effect.triggeredEffect.stat.slice(1)}` : ''}`
                                          : ''}
                                      </div>
                                    ))
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            <p className="text-sm">No weapon equipped</p>
                          )}
                        </HoverCardContent>
                      </HoverCard>
                    </div>

                    {/* Armor Slot */}
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-semibold" data-testid="label-arm">ARM</span>
                      <HoverCard>
                        <HoverCardTrigger asChild>
                          <div>
                            <Button
                              className={`aspect-square w-11 h-11 text-xs p-1 ${gameMode === 'battle' || !!openGearSlot || isGearMutating ? 'opacity-50 cursor-not-allowed' : ''}`}
                              data-testid="button-arm"
                              onClick={() => gameMode !== 'battle' && !openGearSlot && !isGearMutating && selectedCharacterId && setOpenGearSlot('armor')}
                              disabled={gameMode === 'battle' || !selectedCharacterId || !!openGearSlot || isGearMutating}
                            >
                              {getGearThumbnail('armor') ? (
                                <img src={getGearThumbnail('armor')!} alt="armor" className="w-full h-full object-cover rounded" />
                              ) : (
                                <Shield className="h-5 w-5" />
                              )}
                            </Button>
                          </div>
                        </HoverCardTrigger>
                        <HoverCardContent className="w-64">
                          {gameMode === 'battle' ? (
                            <p className="text-sm">Cannot change gear during battle</p>
                          ) : gearBySlot.armor && gearBySlot.armor.inventoryItem ? (
                            <div className="space-y-2">
                              <p className="font-semibold">{getGearName(gearBySlot.armor.inventoryItem.gearPayload)}</p>
                              {gearBySlot.armor.inventoryItem.gearPayload?.affixes?.some((a: any) => a.effects?.length > 0) && (
                                <div className="text-sm space-y-1">
                                  <p className="text-muted-foreground font-semibold">Effects:</p>
                                  {gearBySlot.armor.inventoryItem.gearPayload.affixes.map((affix: any, idx: number) => 
                                    affix.effects?.map((effect: any, eIdx: number) => (
                                      <div key={`${idx}-${eIdx}`} className="text-xs">
                                        • {effect.type === 'stat' 
                                          ? `${effect.value > 0 ? '+' : ''}${effect.value} ${effect.stat.charAt(0).toUpperCase() + effect.stat.slice(1)}${effect.target === 'enemy' ? ' (to enemy)' : ''}`
                                          : effect.type === 'damage' 
                                          ? `${effect.minDamage}-${effect.maxDamage} Damage${effect.rounds > 1 ? ` for ${effect.rounds} rounds` : ''}${effect.target === 'enemy' ? ' (to enemy)' : ''}`
                                          : effect.type === 'trigger'
                                          ? `Trigger: ${effect.triggeredEffect.type === 'stat' ? `${effect.triggeredEffect.value > 0 ? '+' : ''}${effect.triggeredEffect.value} ${effect.triggeredEffect.stat.charAt(0).toUpperCase() + effect.triggeredEffect.stat.slice(1)}` : ''}`
                                          : ''}
                                      </div>
                                    ))
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            <p className="text-sm">No armor equipped</p>
                          )}
                        </HoverCardContent>
                      </HoverCard>
                    </div>

                    {/* Item Slot */}
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs font-semibold" data-testid="label-gear">GEAR</span>
                      <HoverCard>
                        <HoverCardTrigger asChild>
                          <div>
                            <Button
                              className={`aspect-square w-11 h-11 text-xs p-1 ${gameMode === 'battle' || !!openGearSlot || isGearMutating ? 'opacity-50 cursor-not-allowed' : ''}`}
                              data-testid="button-gear"
                              onClick={() => gameMode !== 'battle' && !openGearSlot && !isGearMutating && selectedCharacterId && setOpenGearSlot('item')}
                              disabled={gameMode === 'battle' || !selectedCharacterId || !!openGearSlot || isGearMutating}
                            >
                              {getGearThumbnail('item') ? (
                                <img src={getGearThumbnail('item')!} alt="item" className="w-full h-full object-cover rounded" />
                              ) : (
                                <Package className="h-5 w-5" />
                              )}
                            </Button>
                          </div>
                        </HoverCardTrigger>
                        <HoverCardContent className="w-64">
                          {gameMode === 'battle' ? (
                            <p className="text-sm">Cannot change gear during battle</p>
                          ) : gearBySlot.item && gearBySlot.item.inventoryItem ? (
                            <div className="space-y-2">
                              <p className="font-semibold">{getGearName(gearBySlot.item.inventoryItem.gearPayload)}</p>
                              {gearBySlot.item.inventoryItem.gearPayload?.affixes?.some((a: any) => a.effects?.length > 0) && (
                                <div className="text-sm space-y-1">
                                  <p className="text-muted-foreground font-semibold">Effects:</p>
                                  {gearBySlot.item.inventoryItem.gearPayload.affixes.map((affix: any, idx: number) => 
                                    affix.effects?.map((effect: any, eIdx: number) => (
                                      <div key={`${idx}-${eIdx}`} className="text-xs">
                                        • {effect.type === 'stat' 
                                          ? `${effect.value > 0 ? '+' : ''}${effect.value} ${effect.stat.charAt(0).toUpperCase() + effect.stat.slice(1)}${effect.target === 'enemy' ? ' (to enemy)' : ''}`
                                          : effect.type === 'damage' 
                                          ? `${effect.minDamage}-${effect.maxDamage} Damage${effect.rounds > 1 ? ` for ${effect.rounds} rounds` : ''}${effect.target === 'enemy' ? ' (to enemy)' : ''}`
                                          : effect.type === 'trigger'
                                          ? `Trigger: ${effect.triggeredEffect.type === 'stat' ? `${effect.triggeredEffect.value > 0 ? '+' : ''}${effect.triggeredEffect.value} ${effect.triggeredEffect.stat.charAt(0).toUpperCase() + effect.triggeredEffect.stat.slice(1)}` : ''}`
                                          : ''}
                                      </div>
                                    ))
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            <p className="text-sm">No item equipped</p>
                          )}
                        </HoverCardContent>
                      </HoverCard>
                    </div>
                  </TooltipProvider>
                </div>
              </div>
            </Card>
            </div>
          </div>

          {/* Buttons Row - Conditional rendering */}
          {battleVictory ? (
            /* Single full-width Onward button after battle victory */
            <Button 
              className="w-full text-base font-semibold h-16"
              data-testid="button-onward"
              onClick={handleOnward}
              style={{ width: '620px' }}
            >
              Onward
            </Button>
          ) : (
            /* Three separate A, B, C buttons */
            <TooltipProvider>
            <div className="flex gap-[7px]">
              {/* Button A */}
              {gameMode === 'battle' && !battleDefeat ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      className="text-base font-semibold h-16"
                      style={{ width: '200px' }}
                      data-testid="button-a"
                      onClick={() => handleAbilityClick(0)}
                      disabled={
                        !selectedCharacter || 
                        battleActionMutation.isPending
                      }
                    >
                      {playerAbilities[0] || "No Ability"}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="whitespace-pre-line">
                    {getAbilityTooltip(0)}
                  </TooltipContent>
                </Tooltip>
              ) : (
                <Button 
                  className="text-base font-semibold h-16"
                  style={{ width: '200px' }}
                  data-testid="button-a"
                  onClick={() => {
                    if (battleDefeat) {
                      handleRestartSession();
                    } else if (gameMode === 'initial') {
                      handleActionClick('Explore');
                    } else if (gameMode === 'explore-category') {
                      handleCategoryClick(0);
                    } else if (gameMode === 'explore-options') {
                      handleExploreOptionClick(0);
                    } else if (gameMode === 'explore-sub-options') {
                      handleExploreSubOptionClick(0);
                    } else {
                      handleScenarioButtonClick('A');
                    }
                  }}
                  disabled={
                    !selectedCharacter || 
                    (gameMode === 'scenario' && (scenarioFetching || !scenario?.buttonA)) ||
                    (gameMode === 'explore-options' && fetchExploreBranchMutation.isPending) ||
                    (gameMode === 'explore-options' && (!exploreBranchData || !exploreBranchData.options[0])) ||
                    (gameMode === 'explore-sub-options' && (!selectedExploreOption || !selectedExploreOption.subOptions[0]))
                  }
                >
                  {battleDefeat
                    ? "New Game"
                    : gameMode === 'initial' 
                      ? "Explore"
                      : gameMode === 'explore-category'
                        ? "City"
                      : gameMode === 'explore-options'
                        ? exploreBranchData?.options[0]?.name || "A"
                      : gameMode === 'explore-sub-options'
                        ? selectedExploreOption?.subOptions[0]?.name || "A"
                      : scenarioFetching 
                        ? "..." 
                        : scenario?.buttonA || "A"
                  }
                </Button>
              )}

              {/* Button B */}
              {gameMode === 'battle' && !battleDefeat ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      className="text-base font-semibold h-16"
                      style={{ width: '200px' }}
                      data-testid="button-b"
                      onClick={() => handleAbilityClick(1)}
                      disabled={
                        !selectedCharacter || 
                        battleActionMutation.isPending
                      }
                    >
                      {playerAbilities[1] || "No Ability"}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="whitespace-pre-line">
                    {getAbilityTooltip(1)}
                  </TooltipContent>
                </Tooltip>
              ) : (
                <Button 
                  className="text-base font-semibold h-16"
                  style={{ width: '200px' }}
                  data-testid="button-b"
                  onClick={() => {
                    if (battleDefeat) {
                      handleRestartSession();
                    } else if (gameMode === 'initial') {
                      handleActionClick('Battle');
                    } else if (gameMode === 'explore-category') {
                      handleCategoryClick(1);
                    } else if (gameMode === 'explore-options') {
                      handleExploreOptionClick(1);
                    } else if (gameMode === 'explore-sub-options') {
                      handleExploreSubOptionClick(1);
                    } else {
                      handleScenarioButtonClick('B');
                    }
                  }}
                  disabled={
                    !selectedCharacter || 
                    (gameMode === 'scenario' && (scenarioFetching || !scenario?.buttonB)) ||
                    (gameMode === 'initial' && startBattleMutation.isPending) ||
                    (gameMode === 'explore-options' && (!exploreBranchData || !exploreBranchData.options[1])) ||
                    (gameMode === 'explore-sub-options' && (!selectedExploreOption || !selectedExploreOption.subOptions[1]))
                  }
                >
                  {battleDefeat
                    ? "New Game"
                    : gameMode === 'initial' 
                      ? startBattleMutation.isPending ? "Starting..." : "Battle"
                      : gameMode === 'explore-category'
                        ? "Wilderness"
                      : gameMode === 'explore-options'
                        ? exploreBranchData?.options[1]?.name || "B"
                      : gameMode === 'explore-sub-options'
                        ? selectedExploreOption?.subOptions[1]?.name || "B"
                      : scenarioFetching 
                        ? "..." 
                        : scenario?.buttonB || "B"
                  }
                </Button>
              )}

              {/* Button C */}
              {gameMode === 'battle' && !battleDefeat ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button 
                      className="text-base font-semibold h-16"
                      style={{ width: '200px' }}
                      data-testid="button-c"
                      onClick={() => handleAbilityClick(2)}
                      disabled={
                        !selectedCharacter || 
                        battleActionMutation.isPending
                      }
                    >
                      {playerAbilities[2] || "No Ability"}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="whitespace-pre-line">
                    {getAbilityTooltip(2)}
                  </TooltipContent>
                </Tooltip>
              ) : (
                <Button 
                  className="text-base font-semibold h-16"
                  style={{ width: '200px' }}
                  data-testid="button-c"
                  onClick={() => {
                    if (battleDefeat) {
                      handleRestartSession();
                    } else if (gameMode === 'initial') {
                      handleActionClick('Quest');
                    } else if (gameMode === 'explore-category') {
                      handleCategoryClick(2);
                    } else if (gameMode === 'explore-options') {
                      handleExploreOptionClick(2);
                    } else if (gameMode === 'explore-sub-options') {
                      handleExploreSubOptionClick(2);
                    } else {
                      handleScenarioButtonClick('C');
                    }
                  }}
                  disabled={
                    !selectedCharacter || 
                    (gameMode === 'scenario' && (scenarioFetching || !scenario?.buttonC)) ||
                    (gameMode === 'explore-options' && (!exploreBranchData || !exploreBranchData.options[2])) ||
                    (gameMode === 'explore-sub-options' && (!selectedExploreOption || !selectedExploreOption.subOptions[2]))
                  }
                >
                  {battleDefeat
                    ? "New Game"
                    : gameMode === 'initial' 
                      ? "Quest"
                      : gameMode === 'explore-category'
                        ? "Dungeon"
                      : gameMode === 'explore-options'
                        ? exploreBranchData?.options[2]?.name || "C"
                      : gameMode === 'explore-sub-options'
                        ? selectedExploreOption?.subOptions[2]?.name || "C"
                      : scenarioFetching 
                        ? "..." 
                        : scenario?.buttonC || "C"
                  }
                </Button>
              )}
            </div>
            </TooltipProvider>
          )}
        </div>
      </div>

      {/* Action Text Feed */}
      <div className="flex justify-center mt-[10px]">
        <div className="w-full" style={{ maxWidth: 'calc((calc(50vh - 100px) * 9 / 16) * 3 + 20px)' }}>
          <Card className="p-4">
            <ScrollArea className="h-40" data-testid="scrollarea-action-feed">
              <div className="space-y-2">
                {battleState && battleState.actionLog.length > 0 ? (
                  battleState.actionLog.map((log, index) => (
                    <p key={index} className="text-sm" data-testid={`action-log-${index}`}>
                      {log}
                    </p>
                  ))
                ) : actionFeed.length > 0 ? (
                  actionFeed.map((log, index) => (
                    <p key={index} className="text-sm" data-testid={`action-log-${index}`}>
                      {log}
                    </p>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {gameMode === 'battle' 
                      ? "Battle in progress..." 
                      : "Action feed will appear here..."
                    }
                  </p>
                )}
                <div ref={actionFeedRef} />
              </div>
            </ScrollArea>
          </Card>
        </div>
      </div>

      {/* Admin-Only Debug Log */}
      {isAdmin && battleState && battleState.debugLog && battleState.debugLog.length > 0 && (
        <div className="flex justify-center mt-4">
          <div className="w-full" style={{ maxWidth: 'calc((calc(50vh - 100px) * 9 / 16) * 3 + 20px)' }}>
            <Card className="p-4 bg-slate-900 border-yellow-600">
              <div className="mb-2">
                <h3 className="text-xs font-bold text-yellow-500 uppercase tracking-wide">
                  Admin Debug Log - Battle Math & RNG
                </h3>
              </div>
              <ScrollArea className="h-60" data-testid="scrollarea-debug-log">
                <div className="space-y-1 font-mono text-xs">
                  {battleState.debugLog.map((log, index) => (
                    <p 
                      key={index} 
                      className={`${
                        log.startsWith('===') ? 'text-yellow-400 font-bold mt-2' :
                        log.startsWith('  ') ? 'text-green-300 pl-4' :
                        'text-gray-300'
                      }`}
                      data-testid={`debug-log-${index}`}
                    >
                      {log}
                    </p>
                  ))}
                </div>
              </ScrollArea>
            </Card>
          </div>
        </div>
      )}
      </>
      )}

      {/* Character Selector Dialog */}
      <Dialog open={isCharacterSelectorOpen} onOpenChange={setIsCharacterSelectorOpen}>
        <DialogContent data-testid="dialog-character-selector">
          <DialogHeader>
            <DialogTitle>Choose Character</DialogTitle>
            <DialogDescription>
              Select a character to use on the RPG page.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {charactersLoading ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Loading characters...</p>
              </div>
            ) : characters.length === 0 ? (
              <div className="text-center py-4">
                <p className="text-muted-foreground">No characters available.</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Create a character first in the Characters page.
                </p>
              </div>
            ) : (
              <ScrollArea className="h-96">
                <div className="space-y-2">
                  {characters.map((character) => (
                    <Card
                      key={character.id}
                      className={`p-4 cursor-pointer hover:bg-accent transition-colors ${
                        selectedCharacterId === character.id ? 'border-primary border-2' : ''
                      }`}
                      onClick={() => {
                        setSelectedCharacterId(character.id);
                        setIsCharacterSelectorOpen(false);
                      }}
                      data-testid={`character-card-${character.id}`}
                    >
                      <div className="flex items-center gap-4">
                        {character.portrait && (
                          <img
                            src={character.portrait}
                            alt={character.name}
                            className="w-16 h-16 object-cover rounded"
                          />
                        )}
                        <div className="flex-1">
                          <h3 className="font-bold">{character.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            Level {character.level} {character.class}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            HP: {character.currentHp}/{character.maxHp}
                          </p>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Image Selector Dialog (Admin Only) */}
      <Dialog open={isImageSelectorOpen} onOpenChange={setIsImageSelectorOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="dialog-rpg-image-selector">
          <DialogHeader>
            <DialogTitle>Select RPG Page Images</DialogTitle>
            <DialogDescription>
              Choose images from your library to display on the RPG page.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Main Character Portrait Image */}
            <div>
              <Label htmlFor="character-image-select">Character Portrait Image</Label>
              <Select
                value={selectedImageId?.toString() || ""}
                onValueChange={(value) => setSelectedImageId(parseInt(value))}
              >
                <SelectTrigger id="character-image-select" data-testid="select-character-image">
                  <SelectValue placeholder="Choose character portrait image..." />
                </SelectTrigger>
                <SelectContent>
                  {images.map((image) => (
                    <SelectItem
                      key={image.id}
                      value={image.id.toString()}
                      data-testid={`select-item-char-${image.id}`}
                    >
                      <div className="flex items-center gap-2">
                        <img 
                          src={image.imageData} 
                          alt={image.name}
                          className="w-8 h-8 object-cover rounded"
                        />
                        <span>{image.name} ({image.category})</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Placeholder Image */}
            <div>
              <Label htmlFor="placeholder-image-select">Placeholder Image (shown when not in battle)</Label>
              <Select
                value={selectedPlaceholderImageId?.toString() || ""}
                onValueChange={(value) => setSelectedPlaceholderImageId(parseInt(value))}
              >
                <SelectTrigger id="placeholder-image-select" data-testid="select-placeholder-image">
                  <SelectValue placeholder="Choose placeholder image..." />
                </SelectTrigger>
                <SelectContent>
                  {images.map((image) => (
                    <SelectItem
                      key={image.id}
                      value={image.id.toString()}
                      data-testid={`select-item-placeholder-${image.id}`}
                    >
                      <div className="flex items-center gap-2">
                        <img 
                          src={image.imageData} 
                          alt={image.name}
                          className="w-8 h-8 object-cover rounded"
                        />
                        <span>{image.name} ({image.category})</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Preview of selected images */}
            <div className="grid grid-cols-2 gap-4">
              {selectedImageId && images.find(img => img.id === selectedImageId) && (
                <div>
                  <Label>Character Portrait Preview</Label>
                  <div className="relative w-full mt-2" style={{ paddingBottom: '100%' }}>
                    <img
                      src={images.find(img => img.id === selectedImageId)?.imageData}
                      alt="Character Preview"
                      className="absolute top-0 left-0 w-full h-full object-cover rounded-md"
                      data-testid="img-character-preview"
                    />
                  </div>
                </div>
              )}
              {selectedPlaceholderImageId && images.find(img => img.id === selectedPlaceholderImageId) && (
                <div>
                  <Label>Placeholder Preview</Label>
                  <div className="relative w-full mt-2" style={{ paddingBottom: '100%' }}>
                    <img
                      src={images.find(img => img.id === selectedPlaceholderImageId)?.imageData}
                      alt="Placeholder Preview"
                      className="absolute top-0 left-0 w-full h-full object-cover rounded-md"
                      data-testid="img-placeholder-preview"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 mt-4">
              <Button
                variant="outline"
                onClick={() => setIsImageSelectorOpen(false)}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button
                onClick={handleImageUpdate}
                disabled={updateSettingsMutation.isPending}
                data-testid="button-save-image"
              >
                {updateSettingsMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Gear Switch Dialog */}
      {selectedCharacterId && openGearSlot && (
        <GearSwitchDialog
          characterId={selectedCharacterId}
          slot={openGearSlot}
          open={!!openGearSlot}
          onOpenChange={(open) => !open && !isGearMutating && setOpenGearSlot(null)}
          isGearMutating={isGearMutating}
          setIsGearMutating={setIsGearMutating}
        />
      )}
    </div>
  );
}
