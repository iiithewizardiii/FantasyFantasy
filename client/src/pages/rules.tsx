import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Book, Calculator, Users, Zap, Gift, Box, Crown, Flame, Sparkles, Printer, Castle, Sword, Activity } from "lucide-react";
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
    id: "stats",
    title: "Stats System",
    icon: "Activity",
    color: "bg-cyan-100 text-cyan-800",
    content: {
      overview: "Comprehensive character statistics system defining all core attributes and their mathematical applications throughout the game. All characters and NPCs use these stats for combat, skill checks, and progression. Player characters allocate stats during creation with a 20-point budget (base 10 per stat), while NPC stats range from 1-100.",
      mechanics: [
        "═══ CORE STATS OVERVIEW ═══",
        "",
        "• HP (Hit Points): Character's health pool",
        "  - Stored Value: currentHp and maxHp tracked separately",
        "  - Range: No strict limit, set during character/NPC creation",
        "  - When currentHp reaches 0, the combatant is defeated",
        "  - Cannot exceed maxHp through healing (overheal prevention)",
        "",
        "• STR (Strength): Physical power and melee combat prowess",
        "  - Character Range: 10 base, can allocate from 20-point budget",
        "  - NPC Range: 1-100 (configurable by admin)",
        "  - Primary Use: Melee damage modifier",
        "",
        "• INT (Intelligence): Mental acuity and magical power",
        "  - Character Range: 10 base, can allocate from 20-point budget",
        "  - NPC Range: 1-100 (configurable by admin)",
        "  - Primary Uses: Ranged damage modifier, healing power modifier",
        "",
        "• AWA (Awareness): Perception and defensive awareness",
        "  - Character Range: 10 base, can allocate from 20-point budget",
        "  - NPC Range: 1-100 (configurable by admin)",
        "  - Primary Uses: Attack hit chance (attacker), defense roll (defender), initiative contribution",
        "",
        "• SPD (Speed): Quickness and reaction time",
        "  - Character Range: 10 base, can allocate from 20-point budget",
        "  - NPC Range: 1-100 (configurable by admin)",
        "  - Primary Use: Initiative calculation (turn order determination)",
        "",
        "• CHA (Charisma): Social influence and force of personality",
        "  - Character Range: 10 base, can allocate from 20-point budget",
        "  - NPC Range: 1-100 (configurable by admin)",
        "  - Current Uses: Tracked for roleplay and dialogue systems",
        "  - Future Uses: May influence healing or social encounters",
        "",
        "• ACC (Accuracy): Precision and ability to land attacks",
        "  - Character Range: 10 base, can allocate from 20-point budget",
        "  - NPC Range: 1-100 (configurable by admin)",
        "  - Primary Use: Attack hit chance calculation (multiplied component)",
        "",
        "• XF (X-Factor): Luck and evasion ability",
        "  - Character Range: 10 base, can allocate from 20-point budget",
        "  - NPC Range: 1-100 (configurable by admin)",
        "  - Primary Use: Defense roll (helps avoid incoming attacks)",
        "",
        "• CON (Constitution): Endurance and toughness",
        "  - Character Range: 10 base, can allocate from 20-point budget",
        "  - NPC Range: 1-100 (configurable by admin)",
        "  - Current Uses: Tracked for character durability representation",
        "  - Note: Currently does NOT calculate maxHp automatically (maxHp is set manually)",
        "",
        "═══ STAT BUFFS & DEBUFFS ═══",
        "",
        "• Status Effects Modify Stats: Active effects from abilities can increase or decrease any stat temporarily",
        "• Effect Magnitude Formula: Floor((AbilityMin + AbilityMax) / 4) [25% of ability's average value]",
        "• Effect Duration: Measured in combat rounds, decrements at START of each round",
        "• Stacking: Multiple buffs/debuffs of the same stat type stack additively",
        "• Calculation: All stat-based formulas use (BaseStat + StatBuff) for calculations",
        "• Supported Stats: Strength, Intelligence, Awareness, Speed, Charisma, Accuracy, XFactor, Constitution"
      ],
      formulas: [
        "═══ CHARACTER STAT ALLOCATION ═══",
        "Character Creation Point Budget: 20 points total",
        "Base Stats: All stats start at 10",
        "Allocation: Players distribute 20 points across 8 stats",
        "Calculation: PointsUsed = Sum of (Stat - 10) for all stats",
        "Remaining Points = 20 - PointsUsed",
        "",
        "═══ COMBAT: INITIATIVE (TURN ORDER) ═══",
        "Initiative Roll = Random(1-50) + Speed + SpeedBuff",
        "→ Rolled at the START of each combat round",
        "→ Higher initiative acts first",
        "→ Ties favor player (>= comparison used)",
        "→ Speed Buff: Sum of all active effects that buff Speed stat",
        "",
        "Example:",
        "  Player Speed: 10, Speed Buff: +3 from ability",
        "  Initiative = Random(1-50) + 10 + 3 = Random(1-50) + 13",
        "  If roll is 27: Initiative = 27 + 13 = 40",
        "",
        "═══ COMBAT: HIT CHANCE ═══",
        "Attack Roll = Random(1-100) + (AccuracyMultiplier × (Accuracy + AccuracyBuff)) + Awareness",
        "Defense Roll = Random(1-100) + (Awareness + AwarenessBuff) + XFactor",
        "Hit Success = AttackerRoll > DefenderRoll",
        "",
        "Default Config Values:",
        "  • AccuracyMultiplier = 2 (configurable by admin)",
        "  • AttackDiceSize = 100 (random range for attack)",
        "  • DefenseDiceSize = 100 (random range for defense)",
        "",
        "Attack Roll Formula Breakdown:",
        "  1. Roll random number between 1-100",
        "  2. Add (2 × (Accuracy + AccuracyBuff))",
        "  3. Add Awareness value",
        "",
        "Defense Roll Formula Breakdown:",
        "  1. Roll random number between 1-100",
        "  2. Add (Awareness + AwarenessBuff)",
        "  3. Add XFactor value",
        "",
        "Example Attack:",
        "  Attacker: Accuracy=14, AccuracyBuff=+2, Awareness=12",
        "  Defender: Awareness=8, AwarenessBuff=0, XFactor=7",
        "  ",
        "  Attack Roll: Random(1-100)=65 + (2×(14+2)) + 12 = 65 + 32 + 12 = 109",
        "  Defense Roll: Random(1-100)=42 + (8+0) + 7 = 42 + 8 + 7 = 57",
        "  109 > 57 → HIT!",
        "",
        "═══ COMBAT: DAMAGE CALCULATION ═══",
        "Melee Damage = BaseDamage + Floor((Strength + StrengthBuff) × MeleeDamageStrengthMultiplier)",
        "Ranged Damage = BaseDamage + Floor((Intelligence + IntelligenceBuff) × RangedDamageIntelligenceMultiplier)",
        "",
        "Default Config Values:",
        "  • MeleeDamageStrengthMultiplier = 0.2 (20% of Strength added)",
        "  • RangedDamageIntelligenceMultiplier = 0.2 (20% of Intelligence added)",
        "",
        "BaseDamage = Random(AbilityMin, AbilityMax) [inclusive random from ability definition]",
        "",
        "Melee Example:",
        "  Ability: Power Strike (Damage: 12-18)",
        "  Attacker: Strength=15, StrengthBuff=+3",
        "  BaseDamage Roll: Random(12,18) = 15",
        "  Strength Modifier: Floor((15+3) × 0.2) = Floor(3.6) = 3",
        "  Final Damage: 15 + 3 = 18 HP damage",
        "",
        "Ranged Example:",
        "  Ability: Fireball (Damage: 10-20)",
        "  Attacker: Intelligence=18, IntelligenceBuff=+5",
        "  BaseDamage Roll: Random(10,20) = 14",
        "  Intelligence Modifier: Floor((18+5) × 0.2) = Floor(4.6) = 4",
        "  Final Damage: 14 + 4 = 18 HP damage",
        "",
        "═══ COMBAT: HEALING CALCULATION ═══",
        "Healing = BaseHealing + Round((Intelligence + IntelligenceBuff) × HealingIntelligenceMultiplier)",
        "ActualHealing = Min(Healing, MaxHP - CurrentHP) [prevents overheal]",
        "",
        "Default Config Values:",
        "  • HealingIntelligenceMultiplier = 0.2 (20% of Intelligence added)",
        "",
        "BaseHealing = Random(AbilityMin, AbilityMax) [inclusive random from ability definition]",
        "",
        "Example:",
        "  Ability: Restore (Healing: 15-20)",
        "  Caster: Intelligence=16, IntelligenceBuff=+2",
        "  BaseHealing Roll: Random(15,20) = 18",
        "  Intelligence Modifier: Round((16+2) × 0.2) = Round(3.6) = 4",
        "  Total Healing: 18 + 4 = 22 HP",
        "  ",
        "  If target has CurrentHP=73, MaxHP=100:",
        "    Missing HP = 100 - 73 = 27 HP",
        "    Actual Healing = Min(22, 27) = 22 HP (full heal applied)",
        "    New CurrentHP = 73 + 22 = 95 HP",
        "",
        "═══ STAT BUFF/DEBUFF MAGNITUDE ═══",
        "Effect Magnitude = Floor((AbilityMin + AbilityMax) / 4)",
        "→ This calculates to 25% of the ability's average value",
        "→ Applied as a temporary modifier to the specified stat",
        "→ Duration measured in combat rounds",
        "",
        "Example:",
        "  Ability: Battle Cry (Buff: Strength, Damage: 10-14, Duration: 3 rounds)",
        "  Magnitude = Floor((10+14) / 4) = Floor(6) = 6",
        "  → Grants +6 Strength for 3 rounds",
        "  → Affects all Strength-based calculations while active"
      ],
      dataFlow: "Character Creation (Stat Allocation) → Combat (Initiative/Hit/Damage Calculations) → Status Effects (Stat Buffs/Debuffs) → Character Progression"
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
      overview: "Chase is a rune-based dice game played in the Tavern. Two 20-sided dice are rolled, each landing on one of 20 magical runes. The game progresses through phases: Ante, Casting, optional Focus Bet, and the Chase. Outcomes depend on which rune categories appear together.",
      mechanics: [
        "═══ PART 1: HOW THE MATH WORKS ═══",
        "",
        "── THE 20 RUNES (4 Categories) ──",
        "• Pursuit Runes (8 of 20): Fehu's Horn, Wunjo's Embrace, Gebo's Gift, Sowilo's Sun, Berkano's Growth, Jera's Harvest, Ansuz's Whisper, Ehwaz's Steed",
        "• Evasion Runes (4 of 20): Hagalaz's Fury, Thurisaz's Thorn, Nauthiz's Need, Isa's Ice",
        "• Elemental Runes (4 of 20): Dragon's Heart, Kraken's Coil, Gryphon's Wing, Golem's Fist",
        "• Agent Runes (4 of 20): The Wizard's Eye, The Warrior's Shield, The Elf's Arrow, The Rogue's Coin",
        "",
        "── PHASE 1: THE ANTE ──",
        "• Player places an Ante Bet (any amount of gold)",
        "• Gold is deducted immediately",
        "",
        "── PHASE 2: THE CASTING (First Roll) ──",
        "• Two d20 dice are rolled → each maps to one of the 20 runes",
        "• Three possible outcomes based on rune categories:",
        "",
        "  INSTANT CAPTURE (Win): Both dice land on Pursuit runes",
        "    Probability: (8/20) × (8/20) = 64/400 = 16%",
        "    Payout: Ante × 2 (you get your bet back + equal winnings)",
        "    Net profit: +1× Ante",
        "",
        "  INSTANT ESCAPE (Loss): Both dice land on Evasion runes",
        "    Probability: (4/20) × (4/20) = 16/400 = 4%",
        "    Payout: 0 (Ante is lost)",
        "    Net profit: -1× Ante",
        "",
        "  TRAIL ESTABLISHED (Game continues): Any other combination",
        "    Probability: 1 - 0.16 - 0.04 = 80%",
        "    The two runes rolled become your 'Trail' — remember them",
        "",
        "── PHASE 3: FOCUS BET (Optional) ──",
        "• After a Trail is established, you may place a Focus Bet",
        "• This is a side bet that pays out only if you match the Trail exactly",
        "• Focus Bet gold is deducted immediately",
        "",
        "── PHASE 4: THE CHASE (Subsequent Rolls) ──",
        "• You roll two d20 dice repeatedly until a resolution:",
        "",
        "  CORNERED (Win — Trail Matched): Both dice match your Trail runes (order doesn't matter)",
        "    Non-matching Trail (two different runes): 2/400 = 0.5% per roll",
        "    Matching Trail (same rune twice): 1/400 = 0.25% per roll",
        "    Ante Payout: Ante × 2 (same as Capture)",
        "    Focus Payout (non-matching trail): Focus Bet × 32",
        "    Focus Payout (matching trail): Focus Bet × 64",
        "",
        "  TRAIL GOES COLD (Loss): One die is Pursuit + one die is Evasion",
        "    Probability per roll: 2 × (8/20) × (4/20) = 64/400 = 16%",
        "    Payout: 0 (both Ante and Focus Bet are lost)",
        "",
        "  THE CHASE CONTINUES: Any other combination",
        "    Probability per roll: 1 - (trail match chance) - 0.16 = ~83.5-83.75%",
        "    No effect — roll again",
        "",
        "── PAYOUT SUMMARY ──",
        "• Ante Win (Capture or Cornered): 2× Ante returned (net +1× Ante)",
        "• Focus Bet Win (non-matching trail): 32× Focus Bet returned",
        "• Focus Bet Win (matching trail): 64× Focus Bet returned",
        "• Any Loss: All bets forfeited",
        "",
        "── EXPECTED VALUE & HOUSE EDGE ──",
        "• The Casting phase: 16% instant win vs 4% instant loss favors the player short-term",
        "• The Chase phase: 16% loss chance per roll vs ~0.25-0.5% win chance per roll creates house edge",
        "• Focus Bet: Designed as 0% house edge — the high multiplier compensates for the extreme rarity",
        "• Overall: The Ante bet carries a house edge through the Chase phase attrition",
        "",
        "",
        "═══ PART 2: PLAYER GUIDE ═══",
        "",
        "── WHAT IS CHASE? ──",
        "Chase is a dice game in the Tavern where you're a hunter tracking a mythical creature through magical runes. You roll enchanted dice and try to corner your quarry before the trail goes cold.",
        "",
        "── HOW TO PLAY ──",
        "1. PLACE YOUR ANTE: Choose how much gold to wager. This is your stake for the hunt.",
        "",
        "2. THE CASTING: Your first roll of the rune dice. Three things can happen:",
        "   • Two Pursuit runes = Instant win! You captured the creature immediately. You double your Ante.",
        "   • Two Evasion runes = Instant loss. The creature vanished before you could begin. Ante is gone.",
        "   • Anything else = A Trail is set. The two runes you rolled are now your target — remember them.",
        "",
        "3. OPTIONAL FOCUS BET: If a Trail was set, you can place an extra side bet. This only pays out if you roll your exact Trail runes again. It's rare, but the reward is massive (32× or 64× your Focus Bet).",
        "",
        "4. THE CHASE: Keep rolling dice. You're trying to match your Trail before the trail goes cold.",
        "   • Match your Trail = You win! Ante doubles, and if you placed a Focus Bet, it pays out big.",
        "   • One Pursuit + One Evasion rune = Trail Goes Cold. You lose everything.",
        "   • Anything else = Keep rolling. The chase continues.",
        "",
        "── TIPS ──",
        "• The Casting is your best moment — 16% chance of an instant double with only 4% chance of instant loss.",
        "• Once you're in the Chase, the odds shift. Every roll has a 16% chance of ending in a loss, but less than 1% chance of matching your Trail.",
        "• The Focus Bet is high-risk, high-reward. The payout (32× or 64×) is fair for the odds, but you need to survive long enough to hit it.",
        "• Matching trails (same rune twice, like Dragon-Dragon) are harder to hit but pay double on the Focus Bet (64× vs 32×).",
        "• Short sessions with small Antes are lower risk. The longer a Chase goes, the more likely the trail goes cold."
      ],
      formulas: [
        "Instant Capture chance: (8/20)² = 16%",
        "Instant Escape chance: (4/20)² = 4%",
        "Trail Goes Cold per roll: 2 × (8/20) × (4/20) = 16%",
        "Trail Match (different runes): 2/(20²) = 0.5% per roll",
        "Trail Match (same rune): 1/(20²) = 0.25% per roll",
        "Ante payout: Ante × 2",
        "Focus payout (different trail): Focus × 32",
        "Focus payout (matching trail): Focus × 64"
      ],
      dataFlow: "Ante → Casting (instant win/loss/trail) → Focus Bet (optional) → Chase Rolls → Cornered (win) or Trail Cold (loss)"
    }
  },
  {
    id: "stronghold",
    title: "The Stronghold",
    icon: "Castle",
    color: "bg-slate-100 text-slate-800",
    content: {
      overview: "The Stronghold is a castle-builder idle game where you gather resources, construct buildings, assign workers (your roster characters and villagers), build defenses, and survive sieges from enemy factions. Your Stronghold progresses through 4 Castle Tiers, each unlocking new buildings, defenses, and resources. Siege victories earn Influence (the game's premium currency) and Gold. Characters' stats directly affect gathering speed, build speed, and defense strength, creating meaningful roster management decisions.",
      mechanics: [
        "═══ RESOURCES (10 Types) ═══",
        "Resources are gathered by assigning workers to tasks. Each resource has a gather time and base yield.",
        "",
        "RAW RESOURCES (Tier 1, available at Castle Tier 1):",
        "• Stone — 120s gather time, 5 base yield — basic building material",
        "• Wood — 90s gather time, 8 base yield — timber from forests",
        "• Iron Ore — 180s gather time, 3 base yield — raw iron from mines",
        "• Herbs — 60s gather time, 10 base yield — medicinal/magical plants",
        "",
        "RAW RESOURCES (Tier 2, available at Castle Tier 2):",
        "• Gold Nuggets — 300s gather time, 2 base yield — precious gold from streams",
        "",
        "REFINED RESOURCES (require buildings to process):",
        "• Iron Ingots — 240s, 1 yield (Tier 2) — smelted iron bars",
        "• Cut Stone — 200s, 2 yield (Tier 2) — carved stone blocks",
        "• Planks — 120s, 4 yield (Tier 1) — milled lumber boards",
        "",
        "SPECIAL RESOURCES (rare, high-tier):",
        "• Arcane Dust — 600s, 1 yield (Tier 3) — magical essence",
        "• Dragon Scale — 900s, 1 yield (Tier 4) — shed by ancient wyrms",
        "",
        "═══ WORKER SYSTEM ═══",
        "Workers are either your Roster Characters or generic Villagers.",
        "",
        "ROSTER CHARACTERS as workers:",
        "• Characters from your team roster can be assigned to Stronghold tasks",
        "• STR affects gathering: gather time reduced by (STR × 2%) — e.g. 10 STR = 20% faster gathering",
        "• INT affects building: build time reduced by (INT × 2%) — e.g. 10 INT = 20% faster construction",
        "• CON affects defense: defense power boosted by (CON × 3%) during sieges",
        "• A character assigned to the Stronghold cannot be used elsewhere simultaneously",
        "",
        "VILLAGERS:",
        "• Start with 5 villagers, more arrive every 30 minutes (configurable)",
        "• No stat bonuses — they're generic workers",
        "• Castle Tier determines maximum worker cap (Tier 1: 5, Tier 2: 10, Tier 3: 18, Tier 4: 25)",
        "",
        "GATHERING MATH:",
        "• Base yield is per completed gather cycle (determined by resource's gather time)",
        "• Character yield bonus = baseYield × (1 + characterStatMultiplier × STR)",
        "• characterStatMultiplier default = 0.05, so 10 STR = +50% yield",
        "• Gather speed bonus = gatherTime × (1 - gatherSpeedBonusPerStr × STR)",
        "• gatherSpeedBonusPerStr default = 0.02, so 10 STR = 20% faster",
        "• Villagers gather at base speed with base yield (no bonuses)",
        "• Gather tasks auto-restart after collection for continuous gathering",
        "",
        "═══ BUILDINGS (10 Types) ═══",
        "Buildings cost resources to construct and have real-time build timers. Each can be upgraded to a max level.",
        "",
        "GATHERING BUILDINGS (unlock resource gathering):",
        "• Quarry (Tier 1, max lv5) — gathers Stone, costs 10 Wood, 300s build",
        "• Lumber Mill (Tier 1, max lv5) — gathers Wood, costs 10 Stone, 240s build",
        "• Iron Mine (Tier 1, max lv5) — gathers Iron Ore, costs 15 Wood + 15 Stone, 360s build",
        "• Herb Garden (Tier 1, max lv3) — gathers Herbs, costs 10 Wood, 180s build",
        "",
        "REFINING BUILDINGS:",
        "• Sawmill (Tier 1, max lv3) — refines Planks, costs 15 Stone + 10 Wood, 300s build",
        "• Smithy (Tier 2, max lv5) — smelts Iron Ingots, costs 30 Stone + 20 Wood, 600s build",
        "",
        "MILITARY / DEFENSIVE:",
        "• Barracks (Tier 2, max lv5) — trains and houses your garrison, costs 25 Wood + 25 Stone",
        "• Watchtower (Tier 1, max lv3) — provides early siege warning, costs 20 Wood + 15 Stone",
        "",
        "SUPPORT:",
        "• Great Hall (Tier 1, max lv5) — heart of your stronghold, costs 30 Wood + 30 Stone",
        "",
        "SPECIAL:",
        "• Arcane Tower (Tier 3, max lv3) — channels arcane energies, costs 30 Cut Stone + 20 Iron Ingots + 50 Herbs",
        "",
        "NOTE: Buildings currently serve as progression milestones and Castle Tier prerequisites. Their stored effects (defense bonuses, worker cap increases, gather bonuses) are configured in the CMS but not yet applied to gameplay calculations. Future updates will activate these effects.",
        "",
        "BUILDING COSTS:",
        "• Initial construction uses the building's base cost (in resources, not currency)",
        "• Upgrades use the building's upgrade cost formula (typically higher resource amounts)",
        "• Example: Quarry initial = 10 Wood. Quarry upgrade = 20 Wood + 10 Stone",
        "• Build timer runs in real-time; characters with high INT reduce build time",
        "",
        "═══ CASTLE TIERS (4 Tiers) ═══",
        "Upgrading your Castle Tier unlocks new buildings, defenses, and resources. Each tier has requirements.",
        "",
        "TIER 1 — Wooden Palisade (starting tier):",
        "• Worker cap: 5",
        "• Unlocks: Quarry, Lumber Mill, Iron Mine, Sawmill, Watchtower, Great Hall, Herb Garden",
        "",
        "TIER 2 — Stone Keep:",
        "• Requires: Great Hall level 3 + 50 Cut Stone",
        "• Worker cap: 10",
        "• Unlocks: Smithy, Barracks",
        "",
        "TIER 3 — Fortified Castle:",
        "• Requires: Great Hall level 5 + Barracks level 3 + 100 Iron Ingots",
        "• Worker cap: 18",
        "• Unlocks: Arcane Tower",
        "",
        "TIER 4 — Grand Citadel:",
        "• Requires: Arcane Tower level 2 + 50 Arcane Dust",
        "• Worker cap: 25",
        "",
        "═══ DEFENSES (8 Types) ═══",
        "Defenses are built with resources and placed on your walls. They provide defense power during sieges.",
        "",
        "PASSIVE (no operators needed):",
        "• Wooden Barricade (Tier 1) — 5 dmg, 50 HP — costs 15 Wood",
        "• Stone Wall Section (Tier 2) — 10 dmg, 150 HP — costs 20 Cut Stone",
        "• Arcane Ward (Tier 3) — 30 dmg, 200 HP, magic resist — costs 5 Arcane Dust + 10 Cut Stone",
        "",
        "MANNED (assign characters/villagers for bonuses):",
        "• Archer Tower (Tier 1, 1 operator) — 25 dmg, 80 HP — costs 20 Wood + 15 Stone",
        "• Ballista (Tier 2, 2 operators) — 50 dmg, 60 HP, armor piercing — costs 10 Iron Ingots + 15 Planks",
        "• Catapult (Tier 3, 3 operators) — 75 dmg, 40 HP, area damage — costs 20 Iron Ingots + 15 Cut Stone",
        "",
        "CONSUMABLE (one-time use per siege):",
        "• Oil Cauldron (Tier 1, 1 operator) — 40 dmg, 20 HP, burn — costs 10 Wood + 5 Herbs",
        "• Fire Trap (Tier 2, no operator) — 60 dmg, 10 HP, area burn — costs 10 Iron Ore + 10 Herbs",
        "",
        "DEFENSE POWER MATH:",
        "• Base power per defense = (damage × level) + HP",
        "• Character operator bonus: power × (1 + CON × 3% + ACC × 2%)",
        "• Example: Archer Tower (25×1 + 80 = 105 base), with a character with 10 CON and 10 ACC = 105 × 1.50 = 157",
        "• Total defense power = sum of all placed defenses",
        "",
        "═══ SIEGE SYSTEM ═══",
        "Enemy factions attack your Stronghold periodically. Sieges have a warning phase before battle.",
        "",
        "ENEMY FACTIONS (5, scaling by siege level):",
        "• Goblin Raiders (levels 1-5) — swarming scouts and warriors, Warchief boss (100 HP, 20 dmg)",
        "• Bandit Warband (levels 2-8) — thugs and archers, Bandit Lord boss (150 HP, 25 dmg)",
        "• Undead Legion (levels 4-12) — skeletons and wraiths, Death Knight boss (250 HP, 35 dmg)",
        "• Orc Horde (levels 6-15) — berserkers and shamans, Orc Warlord boss (400 HP, 50 dmg)",
        "• Dragon Cult (levels 10-20) — fanatics and drake riders, Dragon Priest boss (600 HP, 70 dmg)",
        "",
        "SIEGE TIMING:",
        "• Warning phase: 6 hours before the attack begins (configurable)",
        "• Siege interval: attacks can occur every 24 hours (configurable)",
        "",
        "ATTACK POWER FORMULA:",
        "• Attack Power = (siegeLevel × 50) + (siegeLevel² × 5)",
        "• Level 1: 55, Level 5: 375, Level 10: 1,000, Level 15: 1,875, Level 20: 3,000",
        "",
        "SIEGE OUTCOMES (based on your defense power vs attack power):",
        "• Flawless Victory (defense >= 1.5× attack): +10 Influence per siege level, +200 Siege XP, Gold = level × 50",
        "• Victory (defense >= attack): +5 Influence per siege level, +100 Siege XP, Gold = level × 25",
        "• Pyrrhic Victory (defense >= 0.5× attack): +2 Influence per siege level, +50 Siege XP, Gold = level × 5",
        "• Defeat (defense >= 0.25× attack): 0 Influence, +20 Siege XP, Gold = level × 5",
        "• Catastrophic Defeat (defense < 0.25× attack): 0 Influence, 0 Siege XP, Gold = level × 5",
        "",
        "SIEGE PROGRESSION:",
        "• Each siege has 4 phases: Approach → Assault → Breach → Last Stand",
        "• Siege XP accumulates toward siege level (100 XP per level)",
        "• Higher siege levels face tougher enemies but earn better rewards",
        "• Influence earned from sieges is added to both your Stronghold and your account",
        "",
        "SIEGE LOOT (per enemy faction):",
        "• Goblin Raiders: 5 Gold Nuggets, 10 Iron Ore",
        "• Bandit Warband: 10 Gold Nuggets, 20 Wood",
        "• Undead Legion: 3 Arcane Dust, 15 Iron Ore",
        "• Orc Horde: 20 Gold Nuggets, 5 Iron Ingots",
        "• Dragon Cult: 2 Dragon Scales, 10 Arcane Dust",
        "",
        "═══ EVENT FEED ═══",
        "• All Stronghold activities are logged in a real-time event feed",
        "• Events include: assignments, gathering, building, siege warnings, siege results, defense placement",
        "• Last 50 events are shown",
        "",
        "═══ ADMIN CMS ═══",
        "• All resource types, building types, castle tiers, enemy factions, defense types, and global config are fully configurable via Admin CMS (/admin/stronghold)",
        "• 6 admin tabs: Resources, Buildings, Castle Tiers, Enemy Factions, Defenses, Config",
        "",
        "═══ NOT YET IMPLEMENTED (from original design) ═══",
        "The following features from the Idle Game Cohesion Design Doc have not yet been built:",
        "",
        "BUILDING → SYSTEM UNLOCKS (Phase 1):",
        "• Barracks increasing simultaneous Mission slots (1 → 2 → 3)",
        "• Smithy unlocking weapon Forge recipes (higher levels = rarer recipes)",
        "• Sawmill/Quarry producing resources usable as Forge crafting ingredients",
        "• Great Hall increasing team roster size beyond 8 slots",
        "• Arcane Tower unlocking modifier upgrade recipes / improving success rates",
        "• Watchtower providing advance preview of incoming Character Events (Moments)",
        "• Herb Garden producing potion materials for temporary character stat boosts",
        "",
        "CRAFTING WEB (Phase 1):",
        "• Stronghold refined resources (Iron Ingots, Cut Stone, Planks) convertible to Forge crafting materials",
        "• Siege loot drops feeding into the Forge recipe system",
        "• Different enemy factions dropping different rare crafting materials",
        "",
        "CHARACTER STATS IN NON-COMBAT (Phase 2):",
        "• Character gear affecting Stronghold output (e.g. +3 STR weapon = faster gathering)",
        "• AWR affecting rare fish encounter rate at the Pool",
        "• SPD affecting cast frequency at the Pool",
        "",
        "CASTLE TIER GATING (Phase 2):",
        "• Tier 2 (Stone Keep) unlocking Shoppe rare items and Mission level 10+",
        "• Tier 3 (Fortified Castle) unlocking Epic+ Forge recipes and faction contribution",
        "• Tier 4 (Grand Citadel) unlocking Legendary recipes and season championship eligibility",
        "",
        "ECONOMY INTEGRATION (Phase 4):",
        "• Castle tier maintenance costs (Gold upkeep per day)",
        "• Stronghold resources feeding into the broader Gold economy",
        "",
        "SOCIAL FEATURES (Phase 5):",
        "• Faction Stronghold contributions (donate resources to faction projects)",
        "• Castle tier visible on leaderboards and in chat",
        "• Faction-wide buffs funded by collective Stronghold contributions"
      ],
      formulas: [
        "Gather Speed = gatherTime × (1 - gatherSpeedBonusPerStr × STR)",
        "Gather Yield = baseYield × (1 + characterStatMultiplier × STR)",
        "Build Speed = buildTime × (1 - buildSpeedBonusPerInt × INT)",
        "Defense Power = (damage × level + HP) × (1 + CON × defenseBonusPerCon + ACC × gatherSpeedBonusPerStr)",
        "Attack Power = (siegeLevel × 50) + (siegeLevel² × 5)",
        "Siege XP per Level = 100 (configurable)",
        "Influence = siegeLevel × 10 (flawless) / × 5 (victory) / × 2 (pyrrhic)"
      ],
      dataFlow: "Assign Workers → Gather Resources → Build/Upgrade Buildings → Place Defenses → Survive Sieges → Earn Influence + Gold + Siege XP → Unlock Castle Tiers → Stronger Stronghold"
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
        "• Strength: Increases melee attack damage (+20% of Strength added to damage)",
        "• Intelligence: Increases ranged attack damage and healing power (+20% of Intelligence added to damage/healing)",
        "• Awareness: Improves attack hit chance and defense against attacks",
        "• Speed: Primary initiative stat (determines turn order along with random roll)",
        "• Charisma: Character stat tracked for roleplay and dialogue",
        "• Accuracy: Improves hit chance (part of attack roll calculation)",
        "• XFactor: Defensive stat that helps avoid incoming attacks",
        "• Constitution: Defensive stat tracked for character durability",
        "• HP (Hit Points): When reduced to 0, combatant is defeated",
        "",
        "═══ COMBAT FLOW ═══",
        "1. Battle Initiation: Random NPC selected from database, both combatants start at full HP",
        "2. Initiative Roll: Both combatants roll initiative to determine turn order",
        "3. Turn Loop: Higher initiative combatant acts first, alternating turns until victory/defeat",
        "4. Ability Selection: Player chooses from 3 character abilities (A/B/C buttons), NPC randomly selects ability",
        "5. Action Resolution: Roll for hit (if damage ability), then apply damage/healing/effects",
        "6. Status Effects: Effect durations decrement at START of each round before any actions",
        "7. Victory Check: Battle ends when either combatant reaches 0 HP",
        "8. Rewards: Victor gains XP based on defeated NPC's xpReward value",
        "9. Level Up: If XP threshold reached, character levels up with automatic stat increases",
        "",
        "═══ ABILITY TYPES ═══",
        "• Damage Abilities: Deal damage based on min/max range + stat modifiers (Strength for melee, Intelligence for ranged)",
        "• Healing Abilities: Restore HP based on min/max range + Intelligence modifier (always hits, no roll needed)",
        "• Buff Abilities: Apply positive status effects (increase stats) for duration in rounds",
        "• Debuff Abilities: Apply negative status effects (decrease enemy stats) for duration in rounds",
        "• Hybrid Abilities: Can combine multiple effect types (damage + buff, heal + debuff, etc.)",
        "",
        "═══ STATUS EFFECTS ═══",
        "• Effect Types: Modify character stats ONLY (Strength, Intelligence, Awareness, Speed, Charisma, Accuracy, XFactor, Constitution)",
        "• Duration: Measured in combat rounds, decrements at START of each round before actions",
        "• Magnitude: Calculated as 25% of ability's average value: Floor((Min + Max) / 4)",
        "• Application: Stat buffs/debuffs apply to calculations (damage, healing, initiative, hit chance)",
        "• Stacking: Multiple effects of same type stack additively",
        "• Expiration: Effect removed when remainingDuration reaches 0 at start of round"
      ],
      formulas: [
        "═══ INITIATIVE SYSTEM ═══",
        "Initiative Roll = Random(1-50) + Speed + SpeedBuff",
        "→ Higher roll acts first each round",
        "→ Ties favor player (>= comparison used)",
        "→ Initiative rolled once at start of each round",
        "",
        "═══ ATTACK HIT MECHANICS ═══",
        "Attacker Roll = Random(1-100) + (2 × (Accuracy + AccuracyBuff)) + Awareness",
        "Defender Roll = Random(1-100) + (Awareness + AwarenessBuff) + XFactor",
        "Hit Success = AttackerRoll > DefenderRoll",
        "→ If attack misses, deal 0 damage and display miss message",
        "",
        "═══ DAMAGE CALCULATION ═══",
        "BaseDamage = Random(Min, Max) [inclusive random between ability's min and max]",
        "",
        "For Melee Abilities:",
        "  FinalDamage = BaseDamage + Floor((Strength + StrengthBuff) × 0.2)",
        "",
        "For Ranged Abilities:",
        "  FinalDamage = BaseDamage + Floor((Intelligence + IntelligenceBuff) × 0.2)",
        "",
        "═══ HEALING CALCULATION ═══",
        "BaseHealing = Random(Min, Max) [inclusive random between ability's min and max]",
        "FinalHealing = BaseHealing + Round((Intelligence + IntelligenceBuff) × 0.2)",
        "ActualHealing = Min(FinalHealing, MaxHP - CurrentHP) [cannot overheal]",
        "",
        "═══ STATUS EFFECT MECHANICS ═══",
        "Magnitude = Floor((AbilityMin + AbilityMax) / 4) [25% of average ability value]",
        "→ Effects modify STATS ONLY (strength, intelligence, awareness, speed, charisma, accuracy, xFactor, constitution)",
        "→ Duration decrements at START of each round before any actions",
        "→ Multiple effects of same type stack additively",
        "→ No ongoing damage/healing - effects only provide stat buffs/debuffs",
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
        "INITIATIVE PHASE (Round 1):",
        "  Warrior: Random(1-50) + 10 + 0 = 32 + 10 = 42",
        "  Goblin: Random(1-50) + 14 + 0 = 28 + 14 = 42",
        "  → TIE! Player favored (>= comparison) → Warrior acts first",
        "",
        "ROUND 1 - WARRIOR'S TURN:",
        "  1. Warrior uses 'Power Strike' (Melee, Damage: 12-18)",
        "  2. Hit Check: AttackerRoll = Random(1-100) + (2×14) + 12 = 65 + 28 + 12 = 105",
        "               DefenderRoll = Random(1-100) + 8 + 7 = 42 + 8 + 7 = 57",
        "               105 > 57 → HIT!",
        "  3. Damage: BaseDamage = Random(12,18) = 15",
        "             FinalDamage = 15 + Floor((15 + 0) × 0.2) = 15 + Floor(3) = 18",
        "  4. Goblin HP: 60 - 18 = 42 HP",
        "",
        "ROUND 1 - GOBLIN'S TURN:",
        "  1. Goblin uses 'Slash' (Melee, Damage: 8-12)",
        "  2. Hit Check: AttackerRoll = Random(1-100) + (2×11) + 8 = 73 + 22 + 8 = 103",
        "               DefenderRoll = Random(1-100) + 12 + 9 = 55 + 12 + 9 = 76",
        "               103 > 76 → HIT!",
        "  3. Damage: BaseDamage = Random(8,12) = 10",
        "             FinalDamage = 10 + Floor((10 + 0) × 0.2) = 10 + 2 = 12",
        "  4. Warrior HP: 100 - 12 = 88 HP",
        "",
        "ROUND 2 START - EFFECT PROCESSING:",
        "  → No active effects to process",
        "",
        "INITIATIVE PHASE (Round 2):",
        "  Warrior: Random(1-50) + 10 = 18 + 10 = 28",
        "  Goblin: Random(1-50) + 14 = 35 + 14 = 49",
        "  → Goblin wins initiative, acts first",
        "",
        "ROUND 2 - GOBLIN'S TURN:",
        "  1. Goblin uses 'Power Strike' (Melee, Damage: 10-15, Duration: 3 rounds, buffs Strength)",
        "  2. Hit Check: AttackerRoll = 88, DefenderRoll = 65 → HIT!",
        "  3. Damage: BaseDamage = Random(10,15) = 13",
        "             FinalDamage = 13 + Floor((10 + 0) × 0.2) = 13 + 2 = 15",
        "  4. Warrior HP: 88 - 15 = 73 HP",
        "  5. Status Effect Applied: Strength Buff on Goblin (Magnitude: Floor((10+15)/4) = 6, Duration: 2 rounds)",
        "",
        "ROUND 2 - WARRIOR'S TURN:",
        "  1. Warrior uses 'Heal' (Healing: 15-20)",
        "  2. BaseHealing = Random(15,20) = 18",
        "  3. FinalHealing = 18 + Round((8 + 0) × 0.2) = 18 + Round(1.6) = 20",
        "  4. Warrior HP: 73 + 20 = 93 HP",
        "",
        "ROUND 3 START - EFFECT PROCESSING:",
        "  1. Goblin's Strength Buff: Duration decrements from 2 → 1 (still active)",
        "",
        "ROUND 3-N: Continue with initiative → action → effect processing until victory/defeat",
        "",
        "VICTORY:",
        "  When Goblin HP reaches 0:",
        "    → Battle ends, Warrior wins",
        "    → XP Reward: Warrior gains Goblin's xpReward (e.g., 50 XP)",
        "    → Check for level up: If new total XP ≥ XP requirement, level increases",
        "    → Action feed displays complete battle log with all combat actions"
      ],
      dataFlow: "Character Select → Mode Selection (Explore/Battle/Quest) → [If Battle] → Initiative Roll → Turn Loop → Status Effect Processing → Victory/Defeat Check → XP Award → Level Up (if threshold met) → Return to Mode Selection"
    }
  },
  {
    id: "main-battle",
    title: "Main Battle System (Scenarios)",
    icon: "Sword",
    color: "bg-orange-100 text-orange-800",
    content: {
      overview: "The Main Battle System powers all Scenario-based battles in Fantasy Fantasy. Scenarios are configured events that pit teams of Characters and/or NPCs against each other in team-based combat. This system handles PVP (Player vs Player), PVE (Player vs Enemy), and Trait-based matchups with comprehensive scoring, match logging, and season integration.",
      mechanics: [
        "═══ SCENARIO TYPES ═══",
        "• PVP (Player vs Player): Characters fight other characters, organized by faction or selection",
        "• PVE (Player vs Enemy): Characters fight NPCs from the database",
        "• Trait: Special scenarios based on character traits and attributes",
        "",
        "═══ SCENARIO CONFIGURATION ═══",
        "• Selection Modes: 'random', 'all', or 'specific' for choosing combatants",
        "• Side Configuration: Each side can pull from factions, specific characters, or random selection",
        "• NPC Selection: For PVE, NPCs can be randomly selected or specifically assigned with counts",
        "• Max Rounds: Configurable limit (default 50) to prevent infinite battles",
        "",
        "═══ COMBATANT STRUCTURE ═══",
        "Each combatant enters battle with:",
        "• ID and Name: Unique identifier and display name",
        "• Portrait: Visual representation",
        "• Type: 'character' or 'npc'",
        "• Side: Team assignment (1 or 2)",
        "• HP: Current and maximum hit points",
        "• Stats: Strength, Intelligence, Awareness, Speed, Charisma, Accuracy, XFactor, Constitution",
        "• Abilities: Array of ability IDs available for combat",
        "• Active Effects: Buffs/debuffs currently affecting the combatant",
        "• isAlive: Combat status tracking",
        "• matchedWith: ID of current opponent in combat lock",
        "",
        "═══ TEAM BATTLE FLOW ═══",
        "1. Scenario Execution: Load scenario config and select combatants for each side",
        "2. Team Formation: Build participant lists with full stats, abilities, and HP",
        "3. Battle Initialization: Create TeamBattleRunner with both teams and battle config",
        "4. Round Loop: Execute rounds until one side is eliminated or max rounds reached",
        "5. Scoring Calculation: Apply scoring rules to determine points for each combatant",
        "6. Result Recording: Store execution results with full logs and scoring breakdown",
        "7. Season Integration: If tied to an event, update season standings",
        "",
        "═══ ROUND EXECUTION ═══",
        "Each round processes in this order:",
        "1. Initiative Roll: All alive combatants roll for turn order",
        "2. Match Formation: Unmatched combatants are paired with opponents (in initiative order)",
        "3. Action Execution: Each combatant acts in initiative order against their matched opponent",
        "4. Death Check: Remove defeated combatants and break match locks",
        "5. Effect Processing: Decrement all active effect durations at round end",
        "6. Victory Check: Determine if battle should end (one side eliminated)",
        "",
        "═══ MATCH LOCKING SYSTEM ═══",
        "• Combatants are 'locked' with an opponent when matched",
        "• Locked combatants only attack each other until one dies",
        "• When a combatant dies, their opponent becomes 'unmatched' for next round",
        "• Unmatched combatants are paired with random unmatched opponents from the other side",
        "",
        "═══ INITIATIVE SYSTEM ═══",
        "• All alive combatants roll initiative at start of each round",
        "• Initiative = Random(1 to initiativeDiceSize) + Speed + SpeedBuffs",
        "• Default initiativeDiceSize = 50",
        "• Higher initiative acts first",
        "• Ties broken randomly",
        "",
        "═══ TARGETING & ACTIONS ═══",
        "• Each combatant attacks their matched opponent",
        "• Ability Selection: Random selection from available abilities",
        "• If no abilities or no effects defined: Use basic attack (d10 damage)",
        "• Damage abilities require a hit roll; heals and buffs always succeed",
        "",
        "═══ VICTORY CONDITIONS ═══",
        "• Primary: All combatants on one side are eliminated (HP ≤ 0)",
        "• Secondary: Max rounds reached - winner determined by survivors",
        "• Tie: Both sides eliminated in same round or equal survivors at max rounds"
      ],
      formulas: [
        "═══ INITIATIVE CALCULATION ═══",
        "Initiative = Random(1 to initiativeDiceSize) + Speed + SpeedBuff",
        "Default initiativeDiceSize = 50",
        "→ All combatants roll once per round",
        "→ Actions executed in descending initiative order",
        "→ Ties broken randomly",
        "",
        "═══ HIT CHANCE ═══",
        "AttackRoll = Random(1 to attackDiceSize) + Accuracy + AccuracyBuff",
        "DefenseRoll = Random(1 to defenseDiceSize) + Awareness + AwarenessBuff",
        "Hit = AttackRoll >= DefenseRoll",
        "Default attackDiceSize = 100, defenseDiceSize = 100",
        "",
        "Note: Only damage abilities require hit rolls. Heals and buffs always succeed.",
        "",
        "═══ DAMAGE CALCULATION ═══",
        "BaseDamage = Random(AbilityMin to AbilityMax)",
        "",
        "For Physical Abilities:",
        "  Modifier = Floor((Strength + StrengthBuff) × 0.5)",
        "  FinalDamage = BaseDamage + Modifier",
        "",
        "For Magical/Ranged Abilities:",
        "  Modifier = Floor((Intelligence + IntelligenceBuff) × 0.5)",
        "  FinalDamage = BaseDamage + Modifier",
        "",
        "Basic Attack (no abilities):",
        "  Damage = Random(1 to basicAttackDiceSize)",
        "  Default basicAttackDiceSize = 10",
        "",
        "═══ HEALING CALCULATION ═══",
        "BaseHealing = Random(AbilityMin to AbilityMax)",
        "Modifier = Floor((Intelligence + IntelligenceBuff) × 0.3)",
        "TotalHealing = BaseHealing + Modifier",
        "ActualHealing = Min(TotalHealing, MaxHP - CurrentHP)",
        "→ Heals always succeed (no hit roll needed)",
        "→ Cannot exceed maximum HP (overheal prevention)",
        "",
        "═══ STATUS EFFECTS (BUFFS & DEBUFFS) ═══",
        "Buff Value = Floor((AbilityMin + AbilityMax) / 2)",
        "Debuff Value = -Floor((AbilityMin + AbilityMax) / 2)",
        "Duration = Effect duration in rounds (default 2)",
        "→ Duration decrements at END of each round",
        "→ Effects stack additively",
        "→ Buffs/debuffs always succeed (no hit roll needed)",
        "",
        "═══ STAT USAGE IN COMBAT ═══",
        "• Strength: Modifier for physical damage (+50%)",
        "• Intelligence: Modifier for magical damage (+50%) and healing (+30%)",
        "• Accuracy: Added to attack roll for hit chance",
        "• Awareness: Added to defense roll for avoiding hits",
        "• Speed: Added to initiative for turn order",
        "• XFactor: Not used in team battles (reserved for RPG mode)",
        "• Constitution: Tracked but not used in team battle damage calculations",
        "• Charisma: Tracked for roleplay purposes",
        "",
        "═══ SCORING SYSTEM ═══",
        "Scoring is configured via Scoring Entries in Admin CMS.",
        "Points can be positive (rewards) or negative (penalties).",
        "",
        "Common Scoring Types:",
        "  Damage Dealt: Points = DamageDealt × PointsPerDamage",
        "  Kills: Points = Kills × PointsPerKill",
        "  Survival: Points = Survived × SurvivalBonus",
        "  Deaths: Points = Deaths × PointsPerDeath (negative for penalties)",
        "",
        "Example Scoring:",
        "  150 damage × 0.1 points/damage = 15 points",
        "  2 kills × 50 points/kill = 100 points",
        "  1 survival × 25 points = 25 points",
        "  1 death × -10 points = -10 points",
        "",
        "Total Combatant Score = Sum of all scoring entry points",
        "",
        "═══ SIDE TOTALS & WINNER ═══",
        "Side1TotalPoints = Sum of all Side 1 combatant scores",
        "Side2TotalPoints = Sum of all Side 2 combatant scores",
        "",
        "Winner Determination:",
        "  1. Side with survivors when other side eliminated",
        "  2. Tiebreaker: Side with more survivors",
        "  3. Tiebreaker: Side with higher total points",
        "  4. Otherwise: Declared tie",
        "",
        "═══ TEAM BATTLE EXAMPLE ═══",
        "Side 1: [Warrior (HP:100, Str:15), Mage (HP:80, Int:18)]",
        "Side 2: [Goblin (HP:60, Str:10), Orc (HP:90, Str:14)]",
        "",
        "ROUND 1:",
        "  Initiative: Mage(45) > Orc(38) > Warrior(32) > Goblin(28)",
        "  Match Formation: Mage↔Orc, Warrior↔Goblin",
        "  ",
        "  Turn 1 (Mage → Orc):",
        "    Mage casts Fireball (12-18 damage, magical)",
        "    AttackRoll: 85 >= DefenseRoll: 62 → HIT",
        "    Damage: Base(15) + Floor(18 × 0.5) = 15 + 9 = 24",
        "    Orc HP: 90 → 66",
        "  ",
        "  Turn 2 (Orc → Mage):",
        "    Orc uses Smash (10-14 damage, physical)",
        "    AttackRoll: 78 >= DefenseRoll: 55 → HIT",
        "    Damage: Base(12) + Floor(14 × 0.5) = 12 + 7 = 19",
        "    Mage HP: 80 → 61",
        "  ",
        "  Turn 3 (Warrior → Goblin):",
        "    Warrior uses Slash (8-12 damage, physical)",
        "    AttackRoll: 92 >= DefenseRoll: 48 → HIT",
        "    Damage: Base(10) + Floor(15 × 0.5) = 10 + 7 = 17",
        "    Goblin HP: 60 → 43",
        "  ",
        "  Turn 4 (Goblin → Warrior):",
        "    Goblin uses Stab (6-10 damage)",
        "    AttackRoll: 55 < DefenseRoll: 71 → MISS",
        "",
        "ROUND 2:",
        "  Effect Processing: Active effects decrement duration",
        "  New Initiative Roll: All alive combatants roll again",
        "  ...battle continues...",
        "",
        "BATTLE END (Round 5):",
        "  Side 1: Warrior (45 HP), Mage (0 HP - defeated round 4)",
        "  Side 2: Goblin (0 HP), Orc (0 HP)",
        "  Winner: Side 1 (has survivors)",
        "",
        "SCORING EXAMPLE:",
        "  Warrior: 87 damage × 0.1 + 1 kill × 50 + survived × 25 = 83.7 points",
        "  Mage: 112 damage × 0.1 + 1 kill × 50 + died × (-10) = 51.2 points",
        "  Side 1 Total: 134.9 points",
        "",
        "═══ SEASON INTEGRATION ═══",
        "When scenarios are executed as 'event' type:",
        "• Combatant scores update character season standings",
        "• Player scores (sum of their characters) update player season standings",
        "• Faction scores (sum of faction members) update faction season standings",
        "• Leaderboards reflect cumulative season performance"
      ],
      dataFlow: "Scenario Config → Combatant Selection → Team Formation → TeamBattleRunner Initialization → Round Loop (Initiative → Match → Actions → Death Check → Effect Processing) → Victory Determination → Scoring Calculation → Execution Recording → Season Standing Updates"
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
      Users, Zap, Gift, Box, Crown, Flame, Sparkles, Calculator, Castle, Sword, Activity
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