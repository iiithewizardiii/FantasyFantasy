import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Book, Calculator, Users, Zap, Gift, Box, Crown, Flame, Sparkles, Printer, Castle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function RulesPage() {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<number>(Date.now());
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
    
    // Simulate refresh delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setLastRefreshed(Date.now());
    setIsRefreshing(false);
    
    toast({
      title: "Rules Updated",
      description: "Documentation refreshed with latest system information, including Embers, Chase, and Stronghold game rules.",
    });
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

  const sections = [
    {
      id: "characters",
      title: "Character Management System",
      icon: Users,
      color: "bg-blue-100 text-blue-800",
      content: {
        overview: "Core system for creating and managing player characters with comprehensive attribute tracking and identity management.",
        mechanics: [
          "Character Identity: Stores name, age, race, class, background with validation constraints",
          "Stat Allocation: Six core attributes (Strength, Dexterity, Constitution, Intelligence, Wisdom, Charisma) with point-buy system",
          "Portrait System: Base64 encoded image storage with size limits and format validation",
          "Ability Integration: Many-to-many relationship storing character abilities as JSON array with IDs",
          "Trait Integration: Many-to-many relationship storing character traits as JSON array with IDs"
        ],
        formulas: [
          "Stat Point Total: Fixed 27-point buy system with 8 base in each stat",
          "Stat Cost Formula: Linear progression (8=0pts, 9=1pt, 10=2pts, etc.) up to 15 (7pts)",
          "Ability Limit: Maximum 10 abilities per character to prevent system overload",
          "Trait Limit: Maximum 15 traits per character for balanced gameplay"
        ],
        dataFlow: "Character creation → Validation → Database storage → Real-time preview → Relationship linking"
      }
    },
    {
      id: "abilities",
      title: "Abilities System",
      icon: Zap,
      color: "bg-purple-100 text-purple-800",
      content: {
        overview: "Advanced ability management with effect-based architecture supporting complex spell and skill interactions.",
        mechanics: [
          "Ability Structure: Core ability with name, description, class restriction, and cost fields",
          "Effect System: Separate effects table with many-to-one relationship to abilities",
          "Duration Tracking: Supports instant, sustained, and timed effects with numeric duration values",
          "Targeting System: Enemy, self, and party targeting with validation logic",
          "Class Filtering: Abilities can be restricted to specific character classes"
        ],
        formulas: [
          "Effect Duration: Measured in rounds/turns (1 round = 6 seconds game time)",
          "Cost Calculation: Resource cost determined by ability complexity and power level",
          "Effect Stacking: Multiple effects from same ability stack additively",
          "Class Compatibility: Boolean check against character class for ability availability"
        ],
        dataFlow: "Ability creation → Effect definition → Class validation → Character assignment → Combat resolution"
      }
    },
    {
      id: "traits",
      title: "Traits System",
      icon: Crown,
      color: "bg-green-100 text-green-800",
      content: {
        overview: "Passive character modification system providing permanent bonuses and special abilities.",
        mechanics: [
          "Trait Structure: Simple name-description pairs with optional mechanical effects",
          "Character Integration: Many-to-many relationship allowing multiple traits per character",
          "Passive Effects: Traits provide constant bonuses without activation requirements",
          "Stacking Rules: Traits with similar effects stack unless explicitly stated otherwise"
        ],
        formulas: [
          "Trait Limits: Maximum 15 traits per character to maintain balance",
          "Effect Application: Passive bonuses apply automatically to relevant calculations",
          "Trait Conflicts: System prevents contradictory traits from being assigned together"
        ],
        dataFlow: "Trait creation → Character assignment → Automatic effect application → Stat modification"
      }
    },
    {
      id: "npcs",
      title: "NPC Management",
      icon: Users,
      color: "bg-orange-100 text-orange-800",
      content: {
        overview: "Non-player character system mirroring player character structure with simplified management for game masters.",
        mechanics: [
          "NPC Structure: Identical to character structure but with simplified creation workflow",
          "Role Classification: NPCs categorized by function (enemy, ally, neutral, vendor)",
          "Stat Generation: Automated stat generation with manual override capabilities",
          "Ability Assignment: Streamlined ability selection focused on combat and interaction"
        ],
        formulas: [
          "NPC Challenge Rating: Calculated based on stat total and ability power level",
          "Stat Generation: Random generation within bounds based on NPC type and role",
          "Ability Limits: Reduced from player limits (max 5 abilities) for performance"
        ],
        dataFlow: "NPC creation → Role assignment → Stat generation → Ability selection → Campaign integration"
      }
    },
    {
      id: "rewards",
      title: "Rewards System",
      icon: Gift,
      color: "bg-yellow-100 text-yellow-800",
      content: {
        overview: "Comprehensive reward management covering items, currency, consumables, and experience points with detailed categorization.",
        mechanics: [
          "Reward Types: Four categories (item, currency, consumable, xp) with distinct properties",
          "Value System: Numeric value field for economic calculations and trading",
          "Thumbnail Support: Optional image URLs for visual representation in interfaces",
          "Description System: Rich text descriptions for detailed reward information"
        ],
        formulas: [
          "Currency Conversion: Base currency unit with decimal precision for fractional amounts",
          "XP Scaling: Experience points calculated using exponential growth formulas",
          "Item Rarity: Value ranges determine rarity tiers (Common: 1-10, Uncommon: 11-50, etc.)",
          "Consumable Stacking: Items of same type stack with quantity limits"
        ],
        dataFlow: "Reward creation → Type classification → Value assignment → Loot table integration → Player acquisition"
      }
    },
    {
      id: "loot-tables",
      title: "Loot Tables & Drop System",
      icon: Box,
      color: "bg-red-100 text-red-800",
      content: {
        overview: "Probabilistic reward distribution system with weighted random generation and quantity management.",
        mechanics: [
          "Loot Table Structure: Named containers with descriptions and associated reward pools",
          "Drop Chance System: Percentage-based probability (0-100%) for each reward entry",
          "Quantity Ranges: Minimum and maximum quantities for variable reward amounts",
          "Weighted Random: Drop chances don't need to sum to 100%, allowing flexible probability",
          "Roll Mechanics: Independent rolls for each reward with separate quantity determination"
        ],
        formulas: [
          "Drop Probability: P(drop) = drop_chance / 100",
          "Quantity Generation: Random integer between min_quantity and max_quantity (inclusive)",
          "Multiple Drops: Each reward rolled independently, allowing 0-N rewards per table",
          "Expected Value: E(reward) = Σ(drop_chance × avg_quantity × reward_value) / 100"
        ],
        dataFlow: "Table creation → Reward assignment → Probability setting → Roll execution → Reward distribution"
      }
    },
    {
      id: "breeding",
      title: "Breeding System",
      icon: Calculator,
      color: "bg-pink-100 text-pink-800",
      content: {
        overview: "Character genetics and inheritance system for creating offspring with combined parental traits.",
        mechanics: [
          "Parent Selection: Two character requirement with genetic compatibility checking",
          "Trait Inheritance: Probabilistic trait passing from parents to offspring",
          "Stat Inheritance: Weighted average of parental stats with random variation",
          "Ability Inheritance: Chance-based ability acquisition from either parent's ability pool"
        ],
        formulas: [
          "Stat Inheritance: Child_stat = (Parent1_stat + Parent2_stat) / 2 ± random_variance(1-3)",
          "Trait Inheritance: 50% chance per parent trait, 25% chance for new random trait",
          "Ability Inheritance: 30% chance per parent ability, maximum 8 inherited abilities",
          "Genetic Variation: ±10% variance in inherited stats to prevent identical offspring"
        ],
        dataFlow: "Parent selection → Compatibility check → Genetic calculation → Offspring generation → Character creation"
      }
    },
    {
      id: "embers",
      title: "Embers (Tavern Game)",
      icon: Flame,
      color: "bg-amber-100 text-amber-800",
      content: {
        overview: "A fantasy variant of blackjack where players try to reach 21 (or close) without busting. Features special Dragon cards with unique abilities that can change the course of the game.",
        mechanics: [
          "Two-Step Betting: Click 'Bet' to place your wager (gold deducted immediately), then 'Deal' to start the game",
          "Card Values: Number cards worth face value, Face cards (Jack/Queen/King) worth 10, Aces worth 1 or 11",
          "Player Turn: Choose to 'Recruit' (hit) for another card or 'Stand' to keep your current total",
          "House Rules: Dealer must stand on 17 or higher, must hit on 16 or lower",
          "Dragon Card Abilities: Six special Dragon cards trigger unique effects when drawn",
          "Red Dragon: Your next recruited card gets +1 to its value",
          "Green Dragon: Your next recruited card cannot bust you (if total > 21, it's capped at 21)",
          "Black Dragon: Choose to discard any non-Dragon card from your hand (reduce total strategically)",
          "Blue Dragon: Peek at the next card in the deck before deciding to recruit or stand",
          "Orange Dragon: Wild card worth 11 or 1 (automatically adjusts like an Ace to prevent busting)",
          "Gold Dragon: Instantly win the hand with a 2:1 blackjack payout",
          "Blackjack: Reaching exactly 21 with your first two cards pays 2:1 instead of 1:1"
        ],
        formulas: [
          "Standard Win Payout: bet × 2 (1:1 profit, your bet is returned)",
          "Blackjack Payout: bet × 3 (2:1 profit, your bet is returned)",
          "Gold Dragon Payout: bet × 3 (same as blackjack, instant win)",
          "Push (Tie): bet × 1 (your bet is returned, no profit)",
          "Loss: bet × 0 (you lose your wager, already deducted)",
          "Bust Condition: total > 21 (automatic loss, unless Green Dragon protected)",
          "Ace Value: 11 if total ≤ 21, otherwise 1 (auto-adjusts to prevent bust)"
        ],
        dataFlow: "Bet placement → Gold deduction → Deal cards → Player decisions (Recruit/Stand/Dragon abilities) → Dealer plays → Compare totals → Payout calculation → Gold update"
      }
    },
    {
      id: "chase",
      title: "Chase (Tavern Game)",
      icon: Sparkles,
      color: "bg-violet-100 text-violet-800",
      content: {
        overview: "A rune-based dice game where you track a cunning dragon using magical runes. Roll two runes and try to match the dragon's trail to corner it and win. Features a two-step betting process and an optional Focus Bet with 0% house edge.",
        mechanics: [
          "Two-Step Betting: Click 'Bet' to place ante (gold deducted immediately), then 'Roll' to begin The Casting",
          "The Casting (First Roll): Roll two runes to establish the outcome - capture, escape, or trail",
          "Instant Capture: Both runes are Pursuit runes → You win immediately (2:1 payout)",
          "Instant Escape: Both runes are Evasion runes → Dragon escapes, you lose",
          "Trail Established: One Pursuit + One Evasion → The chase continues",
          "Focus Bet (Optional): After trail established, place additional bet on matching the trail (0% house edge)",
          "Focus Bet Payouts: True odds based on trail difficulty - harder trails pay more",
          "Chasing Phase: Continue rolling until you match the trail (capture) or roll counter-trail (escape)",
          "Trail Match: Roll the exact combination → You win (ante pays 1:1, focus bet pays true odds)",
          "Counter-Trail: Roll opposite of your trail → Dragon escapes, you lose both bets",
          "Trail Goes Cold: 10+ rolls without resolution → Dragon's magic shatters, you lose"
        ],
        formulas: [
          "Instant Capture Payout (Ante): bet × 3 (2:1 profit)",
          "Trail Match Payout (Ante): bet × 2 (1:1 profit)",
          "Focus Bet Payout Formula: focusBet × (1 + trailOdds)",
          "Trail Odds - Easy (2 Pursuit + 2 Evasion): 4:1 payout",
          "Trail Odds - Medium (3 Pursuit + 1 Evasion or vice versa): 3:1 payout",
          "Trail Odds - Hard (4+ same type): 2:1 payout",
          "House Edge on Ante: ~2.5% (built into instant capture vs escape probabilities)",
          "House Edge on Focus Bet: 0% (pays true mathematical odds)",
          "Loss Condition: Bets forfeited (already deducted when placed)",
          "Maximum Rolls: 10 rolls before trail goes cold (automatic loss)"
        ],
        dataFlow: "Ante bet → Gold deduction → First roll (The Casting) → Trail or instant result → Optional focus bet → Gold deduction → Chasing rolls → Match trail or counter-trail → Payout calculation → Gold update"
      }
    },
    {
      id: "stronghold",
      title: "The Stronghold",
      icon: Castle,
      color: "bg-slate-100 text-slate-800",
      content: {
        overview: "A persistent idle game where players build and defend their stronghold through resource management, strategic power distribution, and tactical combat. The game runs continuously with a 60-second loop that generates resources, awards XP, and triggers periodic attacks - even when you're offline!",
        mechanics: [
          "Resource Types: Three categories (Magic, Military, Monetary) generated passively based on power distribution",
          "Building System: 15 purchasable items across three tiers - Monetary (granary, dungeon, great hall, tavern, pool, forge), Military (stables, garrison, walls, towers, battlements, machines), Magic (spells, enchantments, artifacts)",
          "Power Distribution: Allocate total power points across Magic/Military/Monetary to determine resource generation rates",
          "Power Growth: Each item purchased increases total power by 1 (starting power: 3)",
          "Upgrade System: Spend Element currency to upgrade owned items, increasing their level",
          "Element Currency: Premium currency earned periodically based on your level (1 Element per level per interval)",
          "Game Loop: Server processes your stronghold every 60 seconds, accruing resources, XP, and Element",
          "Attack System: Periodic round-based combat occurs at configurable intervals (default: every 10 minutes)",
          "Offline Progression: Missed attacks execute automatically when you return, with all results logged",
          "Event Feed: Scrollable history tracking all actions (purchases, upgrades, attacks, level-ups) with timestamps",
          "XP Progress Bar: Visual indicator showing progress toward next level with tooltip details",
          "Dynamic Imagery: Stronghold image changes during attack phase with overlay badges showing game state",
          "Real-time Countdowns: Live timers for next resource refresh (60s cycle) and next attack",
          "Admin Controls: Reset stronghold, manually trigger attacks, configure all game parameters"
        ],
        formulas: [
          "Resource Generation: resources_gained = minutes_elapsed × power_allocated × resource_per_power_rate",
          "Element Accrual: element_gained = floor(minutes_elapsed / interval) × stronghold_level",
          "Upgrade Cost: cost = item_level × upgrade_cost_multiplier (admin configurable)",
          "Attack Timing: attacks_due = floor((now - created_at) / attack_interval) - attacks_processed",
          "Defender HP: hp = power_total × stronghold_level",
          "Damage Calculation: damage = power × random_multiplier (1-10)",
          "Victory XP: Fixed amount set by admin (default configurable)",
          "Defeat XP: rounds_survived × 2",
          "Level Up: XP ≥ threshold from admin-configured XP table (levels 1-10)",
          "Power Validation: magic_power + military_power + monetary_power must equal power_total",
          "Event Feed Pruning: Keeps most recent N events per user (default 100, max 500)"
        ],
        dataFlow: "Stronghold creation → Game loop (60s) → Resource accrual → Attack check → Combat execution → XP award → Level check → Event logging → Database update → Frontend auto-refresh (10s) → UI state update"
      }
    }
  ];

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
                  {React.createElement(section.icon, { className: "h-4 w-4" })}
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
                      {React.createElement(section.icon, { className: "h-5 w-5" })}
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