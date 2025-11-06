import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Book, Calculator, Users, Zap, Gift, Box, Crown, Flame, Sparkles, Printer, Castle, Sword } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Section {
  id: string;
  title: string;
  icon: string;
  color: string;
  content: {
    overview: string;
    mechanics: string[];
    formulas: string[];
    dataFlow: string;
  };
}

const defaultSections: Section[] = [
  {
    id: "characters",
    title: "Character Management System",
    icon: "Users",
    color: "bg-blue-100 text-blue-800",
    content: {
      overview: "Core system for creating and managing player characters. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["Character creation and management", "Stat allocation system", "Portrait and identity tracking"],
      formulas: ["27-point buy system", "Stat costs from 8-15"],
      dataFlow: "Character creation → Validation → Storage"
    }
  },
  {
    id: "abilities",
    title: "Abilities System",
    icon: "Zap",
    color: "bg-purple-100 text-purple-800",
    content: {
      overview: "Ability management with effects. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["Ability creation", "Effect system", "Targeting logic"],
      formulas: ["Effect duration calculations", "Cost formulas"],
      dataFlow: "Ability creation → Effect definition → Assignment"
    }
  },
  {
    id: "traits",
    title: "Traits System",
    icon: "Crown",
    color: "bg-green-100 text-green-800",
    content: {
      overview: "Passive character traits. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["Trait assignment", "Passive effects"],
      formulas: ["Maximum 15 traits per character"],
      dataFlow: "Trait creation → Assignment → Effect application"
    }
  },
  {
    id: "npcs",
    title: "NPC Management",
    icon: "Users",
    color: "bg-orange-100 text-orange-800",
    content: {
      overview: "Non-player character system. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["NPC creation", "Role classification"],
      formulas: ["Challenge rating calculations"],
      dataFlow: "NPC creation → Role assignment → Integration"
    }
  },
  {
    id: "rewards",
    title: "Rewards System",
    icon: "Gift",
    color: "bg-yellow-100 text-yellow-800",
    content: {
      overview: "Reward management. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["Reward types", "Value system"],
      formulas: ["Rarity tiers", "XP scaling"],
      dataFlow: "Reward creation → Classification → Distribution"
    }
  },
  {
    id: "loot-tables",
    title: "Loot Tables & Drop System",
    icon: "Box",
    color: "bg-red-100 text-red-800",
    content: {
      overview: "Probabilistic loot system. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["Drop chance system", "Quantity ranges"],
      formulas: ["Drop probability", "Expected value"],
      dataFlow: "Table creation → Probability → Roll execution"
    }
  },
  {
    id: "breeding",
    title: "Breeding System",
    icon: "Calculator",
    color: "bg-pink-100 text-pink-800",
    content: {
      overview: "Character genetics system. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["Parent selection", "Trait inheritance"],
      formulas: ["Stat inheritance formulas"],
      dataFlow: "Parent selection → Genetics → Offspring creation"
    }
  },
  {
    id: "embers",
    title: "Embers (Tavern Game)",
    icon: "Flame",
    color: "bg-amber-100 text-amber-800",
    content: {
      overview: "Fantasy blackjack game. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["Two-step betting", "Dragon cards", "Blackjack rules"],
      formulas: ["Payout calculations", "Win conditions"],
      dataFlow: "Bet → Deal → Play → Payout"
    }
  },
  {
    id: "chase",
    title: "Chase (Tavern Game)",
    icon: "Sparkles",
    color: "bg-violet-100 text-violet-800",
    content: {
      overview: "Rune-based dice game. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["Rune rolling", "Trail tracking", "Focus bet"],
      formulas: ["Trail odds", "Payout formulas"],
      dataFlow: "Ante → Casting → Chase → Resolution"
    }
  },
  {
    id: "stronghold",
    title: "The Stronghold",
    icon: "Castle",
    color: "bg-slate-100 text-slate-800",
    content: {
      overview: "Persistent idle game. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["Resource management", "Power distribution", "Attack system", "Offline progression"],
      formulas: ["Resource generation", "Attack timing", "Upgrade costs"],
      dataFlow: "Game loop → Resources → Combat → Level up"
    }
  },
  {
    id: "rpg",
    title: "RPG Battle System",
    icon: "Sword",
    color: "bg-red-100 text-red-800",
    content: {
      overview: "Turn-based RPG combat system with character progression, exploration, quests, and 1v1 battles. Features initiative-based combat, stat-driven mechanics, ability selection, XP/leveling system, and persistent character state across battles.",
      mechanics: [
        "═══ GAME MODES ═══",
        "• Character Selection: Choose from user-created characters with unique stats (HP, Strength, Intelligence, Awareness, Speed, Charisma, Accuracy, XFactor, Constitution) and abilities",
        "• Exploration System: Navigate admin-managed branches (City/Wilderness/Dungeon) with randomized encounters, discoveries, and events",
        "• Quest System: Story-driven scenarios with A/B/C choice options loaded from Google Sheets RPG tab",
        "• Battle Mode: Initiate 1v1 turn-based combat against random NPCs from database",
        "",
        "═══ CHARACTER STATS ═══",
        "• Strength: Increases physical attack damage (used in AttackPower calculation)",
        "• Intelligence: Increases magical attack damage and healing power",
        "• Awareness: Improves initiative roll, attack hit chance, and defense against attacks",
        "• Speed: Primary initiative stat (Speed × 10 determines turn order)",
        "• Charisma: Enhances healing abilities",
        "• Accuracy: Improves hit chance and critical hit probability",
        "• XFactor: Defensive stat that helps avoid incoming attacks",
        "• Constitution: Reduces incoming damage (Defense stat)",
        "• HP (Hit Points): When reduced to 0, combatant is defeated",
        "",
        "═══ COMBAT FLOW ═══",
        "1. Battle Initiation: Random NPC selected from database, both combatants start at full HP",
        "2. Initiative Roll: Both combatants roll initiative to determine turn order",
        "3. Turn Loop: Higher initiative combatant acts first, alternating turns until victory/defeat",
        "4. Ability Selection: Player chooses from 3 character abilities (A/B/C buttons), NPC randomly selects ability",
        "5. Action Resolution: Ability executes with attack/heal/buff/debuff effects",
        "6. Status Effects: Process start-of-turn and end-of-turn effects (damage/healing/stat modifications)",
        "7. Victory Check: Battle ends when either combatant reaches 0 HP",
        "8. Rewards: Victor gains XP based on defeated NPC's xpReward value",
        "9. Level Up: If XP threshold reached, character levels up with automatic stat increases",
        "",
        "═══ ABILITY TYPES ═══",
        "• Damage Abilities: Deal damage based on min/max range + stat modifiers + crit chance",
        "• Healing Abilities: Restore HP based on min/max range + Intelligence + Charisma modifiers",
        "• Buff Abilities: Apply positive status effects (increase stats) for duration in rounds",
        "• Debuff Abilities: Apply negative status effects (decrease enemy stats) for duration in rounds",
        "• Hybrid Abilities: Can combine multiple effect types (damage + buff, heal + debuff, etc.)",
        "",
        "═══ STATUS EFFECTS ═══",
        "• Effect Types: Can modify any stat (Strength, Intelligence, Awareness, Speed, Charisma, Accuracy, XFactor, Constitution) or HP",
        "• Duration: Measured in combat rounds, decrements at end of each turn",
        "• Timing: Effects trigger at 'start' or 'end' of turn based on ability definition",
        "• Magnitude: Calculated as 25% of ability's average value: (Min + Max) / 2 × 0.25",
        "• Stacking: Multiple effects of same type stack additively",
        "• Expiration: Effect removed when remainingDuration reaches 0"
      ],
      formulas: [
        "═══ INITIATIVE SYSTEM ═══",
        "Initiative Roll = (Speed × 10) + Awareness + Random(0-9)",
        "→ Higher roll acts first each round",
        "→ Ties broken by Speed stat (higher Speed wins)",
        "→ Initiative rolled once at battle start",
        "",
        "═══ ATTACK HIT MECHANICS ═══",
        "Attacker Roll = Random(1-100) + (2 × (Accuracy + AccuracyBuff)) + Awareness",
        "Defender Roll = Random(1-100) + (Awareness + AwarenessBuff) + XFactor",
        "Hit Success = AttackerRoll > DefenderRoll",
        "→ If attack misses, deal 0 damage and display miss message",
        "",
        "═══ DAMAGE CALCULATION ═══",
        "Step 1: BaseDamage = Random(Min, Max) [inclusive random between ability's min and max]",
        "Step 2: AttackPower = Strength + Intelligence",
        "Step 3: Defense = Constitution",
        "Step 4: DamageMultiplier = 1 + (AttackPower - Defense) / 100",
        "Step 5: ModifiedDamage = BaseDamage × DamageMultiplier",
        "Step 6: FinalDamage = Max(1, Floor(ModifiedDamage)) [minimum 1 damage guaranteed]",
        "",
        "═══ CRITICAL HIT SYSTEM ═══",
        "CritChance = (Attacker.Accuracy - Defender.Awareness) / 100",
        "ClampedCritChance = Max(0.05, Min(0.5, CritChance)) [5% minimum, 50% maximum]",
        "If Random(0-1) < ClampedCritChance:",
        "  CriticalDamage = Floor(FinalDamage × 1.5)",
        "→ Crits announced in action feed",
        "",
        "═══ HEALING CALCULATION ═══",
        "Step 1: BaseHealing = Random(Min, Max) [inclusive random between ability's min and max]",
        "Step 2: HealingPower = Intelligence + Charisma",
        "Step 3: HealingMultiplier = 1 + (HealingPower / 100)",
        "Step 4: FinalHealing = Floor(BaseHealing × HealingMultiplier)",
        "Step 5: ActualHealing = Min(FinalHealing, MaxHP - CurrentHP) [cannot overheal]",
        "",
        "═══ STATUS EFFECT MAGNITUDE ═══",
        "EffectValue = (AbilityMin + AbilityMax) / 2",
        "Magnitude = Floor(EffectValue × 0.25) [25% of average ability value]",
        "→ Applied as buff (+Magnitude to stat) or debuff (-Magnitude to stat)",
        "",
        "═══ EXPERIENCE & LEVELING ═══",
        "XP Awarded = Defeated NPC's xpReward value (configurable in NPC XP Rewards admin page)",
        "XP Required for Level N = 500 × Level × (Level - 1)",
        "Examples: Level 2 = 500 XP, Level 3 = 1500 XP, Level 4 = 3000 XP, Level 10 = 45000 XP",
        "Level Up: Character stats automatically increase when XP threshold met",
        "Max Level: 50 (requires 1,225,000 total XP)",
        "",
        "═══ ROUND-BY-ROUND COMBAT EXAMPLE ═══",
        "Player: Warrior (HP: 100, Str: 15, Int: 8, Awa: 12, Spd: 10, Acc: 14, XF: 9, Con: 16)",
        "Enemy: Goblin (HP: 60, Str: 10, Int: 5, Awa: 8, Spd: 14, Acc: 11, XF: 7, Con: 10)",
        "",
        "INITIATIVE PHASE:",
        "  Warrior: (10 × 10) + 12 + Random(0-9) = 100 + 12 + 6 = 118",
        "  Goblin: (14 × 10) + 8 + Random(0-9) = 140 + 8 + 4 = 152",
        "  → Goblin wins initiative, acts first",
        "",
        "ROUND 1 - GOBLIN'S TURN:",
        "  1. Goblin uses 'Slash' (Damage: 8-12)",
        "  2. Hit Check: AttackerRoll = Random(1-100) + (2×11) + 8 = 65 + 22 + 8 = 95",
        "               DefenderRoll = Random(1-100) + 12 + 9 = 42 + 12 + 9 = 63",
        "               95 > 63 → HIT!",
        "  3. Damage: BaseDamage = Random(8,12) = 10",
        "             AttackPower = 10 + 5 = 15",
        "             Defense = 16",
        "             Multiplier = 1 + (15-16)/100 = 1 + (-0.01) = 0.99",
        "             FinalDamage = Max(1, Floor(10 × 0.99)) = Max(1, 9) = 9",
        "  4. Critical Check: CritChance = (11-12)/100 = -0.01 → Clamped to 0.05 (5%)",
        "                    Roll = 0.73 → NO CRIT",
        "  5. Warrior HP: 100 - 9 = 91 HP",
        "",
        "ROUND 1 - WARRIOR'S TURN:",
        "  1. Warrior uses 'Power Strike' (Damage: 12-18)",
        "  2. Hit Check: AttackerRoll = Random(1-100) + (2×14) + 12 = 88 + 28 + 12 = 128",
        "               DefenderRoll = Random(1-100) + 8 + 7 = 29 + 8 + 7 = 44",
        "               128 > 44 → HIT!",
        "  3. Damage: BaseDamage = Random(12,18) = 15",
        "             AttackPower = 15 + 8 = 23",
        "             Defense = 10",
        "             Multiplier = 1 + (23-10)/100 = 1 + 0.13 = 1.13",
        "             FinalDamage = Max(1, Floor(15 × 1.13)) = 16",
        "  4. Critical Check: CritChance = (14-8)/100 = 0.06 (6%)",
        "                    Roll = 0.04 → CRITICAL HIT!",
        "                    CritDamage = Floor(16 × 1.5) = 24",
        "  5. Goblin HP: 60 - 24 = 36 HP",
        "",
        "ROUND 2 - GOBLIN'S TURN:",
        "  1. Goblin uses 'Poison Strike' (Damage: 6-10, applies poison DoT for 3 rounds)",
        "  2. Hit successful → BaseDamage = 8, FinalDamage = 7 (after stats)",
        "  3. Warrior HP: 91 - 7 = 84 HP",
        "  4. Status Effect Applied: Poison (3 rounds, 4 damage per round at end-of-turn)",
        "  5. End of Turn: Poison triggers → Warrior takes 4 damage → 84 - 4 = 80 HP",
        "",
        "ROUND 2 - WARRIOR'S TURN:",
        "  1. Warrior uses 'Heal' (Healing: 15-20)",
        "  2. BaseHealing = Random(15,20) = 18",
        "  3. HealingPower = 8 + 0 = 8 (Int + Cha, Warrior has no Charisma bonus)",
        "  4. Multiplier = 1 + 8/100 = 1.08",
        "  5. FinalHealing = Floor(18 × 1.08) = 19",
        "  6. Warrior HP: 80 + 19 = 99 HP (capped at MaxHP if exceeded)",
        "  7. End of Turn: Poison triggers → Warrior takes 4 damage → 99 - 4 = 95 HP",
        "  8. Poison duration decrements: 3 → 2 rounds remaining",
        "",
        "ROUND 3-N: Continue alternating turns until one combatant reaches 0 HP",
        "",
        "VICTORY:",
        "  When Goblin HP reaches 0:",
        "    → Battle ends, Warrior wins",
        "    → XP Reward: Warrior gains Goblin's xpReward (e.g., 50 XP)",
        "    → Check for level up: If new total XP ≥ XP requirement, level increases",
        "    → Action feed displays final battle log with all combat actions"
      ],
      dataFlow: "Character Select → Mode Selection (Explore/Battle/Quest) → [If Battle] → Initiative Roll → Turn Loop → Status Effect Processing → Victory/Defeat Check → XP Award → Level Up (if threshold met) → Return to Mode Selection"
    }
  }
];

export default function RulesPage() {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<number>(Date.now());
  const [sections, setSections] = useState<Section[]>(defaultSections);
  const { toast } = useToast();

  // Handle smooth scrolling to sections
  const handleScrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    e.preventDefault();
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleRefreshRules = async () => {
    setIsRefreshing(true);
    
    try {
      const response = await fetch('/api/rules/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to refresh rules');
      }

      const data = await response.json();
      
      if (data.sections && data.sections.length > 0) {
        setSections(data.sections);
        setLastRefreshed(Date.now());
        
        toast({
          title: "Rules Updated",
          description: `Documentation refreshed with latest system information for ${data.sections.length} sections.`,
        });
      } else {
        throw new Error('No sections returned');
      }
    } catch (error) {
      console.error('Error refreshing rules:', error);
      toast({
        title: "Refresh Failed",
        description: "Could not refresh documentation. Using cached version.",
        variant: "destructive",
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const handlePrintSection = (sectionId: string, sectionTitle: string) => {
    // Mark the section to print
    document.body.setAttribute('data-print-section', sectionId);
    
    // Trigger print dialog
    window.print();
    
    // Clean up after print dialog closes
    setTimeout(() => {
      document.body.removeAttribute('data-print-section');
    }, 100);

    toast({
      title: "Print Dialog Opened",
      description: `Printing ${sectionTitle} section`,
    });
  };

  // Helper to get icon component from string name
  const getIconComponent = (iconName: string) => {
    const icons: Record<string, typeof Users> = {
      Users, Zap, Gift, Box, Crown, Flame, Sparkles, Calculator, Castle, Sword
    };
    return icons[iconName] || Users;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center no-print">
        <div>
          <h1 className="text-3xl font-medieval text-secondary flex items-center gap-2">
            <Book className="h-8 w-8" />
            Fantasy Fantasy Rules & Mechanics
          </h1>
          <p className="text-muted-foreground mt-2">
            Comprehensive documentation of all system mechanics, formulas, and data flows
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm text-muted-foreground" data-testid="text-last-updated">
            Last updated: {new Date(lastRefreshed).toLocaleString()}
          </div>
          <Button 
            onClick={handleRefreshRules}
            disabled={isRefreshing}
            className="bg-primary text-primary-foreground hover:bg-primary/80"
            data-testid="button-refresh-rules"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Refreshing...' : 'Refresh Rules'}
          </Button>
        </div>
      </div>

      {/* Table of Contents */}
      <Card className="no-print" data-testid="card-table-of-contents">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Book className="h-5 w-5" />
            Table of Contents
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                onClick={(e) => handleScrollToSection(e, section.id)}
                className="flex items-center gap-2 p-3 rounded-lg border border-border hover:bg-accent hover:border-accent-foreground/20 transition-colors group cursor-pointer"
                data-testid={`link-toc-${section.id}`}
              >
                <div className={`w-8 h-8 rounded flex items-center justify-center ${section.color}`}>
                  {React.createElement(getIconComponent(section.icon), { className: "h-4 w-4" })}
                </div>
                <span className="text-sm font-medium group-hover:text-accent-foreground">
                  {section.title}
                </span>
              </a>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* System Overview */}
      <Card className="no-print">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            System Architecture Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold mb-2">Technology Stack</h4>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>• Frontend: React 18 + TypeScript + Tailwind CSS</li>
                <li>• Backend: Node.js + Express + Drizzle ORM</li>
                <li>• Database: PostgreSQL with JSON support</li>
                <li>• State Management: TanStack Query + React Hook Form</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Core Principles</h4>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>• Type-safe data flow with Zod validation</li>
                <li>• Relational data with JSON flexibility</li>
                <li>• Real-time UI updates with optimistic mutations</li>
                <li>• Consistent error handling and user feedback</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Sections */}
      <div className="space-y-6">
        {sections.map((section) => (
          <Card key={section.id} id={section.id} className="fantasy-border p-[2px] scroll-mt-6">
            <div className="bg-background rounded-lg">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center border border-secondary">
                      {React.createElement(getIconComponent(section.icon), { className: "h-5 w-5" })}
                    </div>
                    <div>
                      <span className="font-medieval text-xl">{section.title}</span>
                      <Badge className={`${section.color} text-xs ml-3`}>
                        System Component
                      </Badge>
                    </div>
                  </CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePrintSection(section.id, section.title)}
                    className="no-print"
                    data-testid={`button-print-${section.id}`}
                  >
                    <Printer className="h-4 w-4 mr-2" />
                    Print Section
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Overview */}
                <div>
                  <h4 className="font-semibold text-primary mb-2">System Overview</h4>
                  <p className="text-sm text-muted-foreground">{section.content.overview}</p>
                </div>

                <Separator />

                {/* Mechanics */}
                <div>
                  <h4 className="font-semibold text-primary mb-2">Core Mechanics</h4>
                  <ul className="space-y-1">
                    {section.content.mechanics.map((mechanic, index) => (
                      <li key={index} className="text-sm text-foreground">
                        • {mechanic}
                      </li>
                    ))}
                  </ul>
                </div>

                <Separator />

                {/* Formulas */}
                <div>
                  <h4 className="font-semibold text-primary mb-2">Mathematical Formulas</h4>
                  <div className="space-y-2">
                    {section.content.formulas.map((formula, index) => (
                      <div key={index} className="bg-muted p-3 rounded-lg">
                        <code className="text-sm font-mono">{formula}</code>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                {/* Data Flow */}
                <div>
                  <h4 className="font-semibold text-primary mb-2">Data Flow</h4>
                  <div className="bg-secondary/10 p-3 rounded-lg">
                    <code className="text-sm text-secondary font-medium">{section.content.dataFlow}</code>
                  </div>
                </div>
              </CardContent>
            </div>
          </Card>
        ))}
      </div>

      {/* Integration Notes */}
      <Card className="no-print">
        <CardHeader>
          <CardTitle>System Integration & Cross-References</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold mb-3">Data Relationships</h4>
              <ul className="space-y-1 text-sm">
                <li>• Characters ↔ Abilities (Many-to-Many via JSON arrays)</li>
                <li>• Characters ↔ Traits (Many-to-Many via JSON arrays)</li>
                <li>• Abilities → Effects (One-to-Many with foreign keys)</li>
                <li>• LootTables ↔ Rewards (Many-to-Many with metadata)</li>
                <li>• Characters → NPCs (Shared schema inheritance)</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-3">API Patterns</h4>
              <ul className="space-y-1 text-sm">
                <li>• GET /api/[resource] - List with optional filtering</li>
                <li>• GET /api/[resource]/[id] - Single item with relations</li>
                <li>• POST /api/[resource] - Create with validation</li>
                <li>• PATCH /api/[resource]/[id] - Update with validation</li>
                <li>• DELETE /api/[resource]/[id] - Soft delete with checks</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}