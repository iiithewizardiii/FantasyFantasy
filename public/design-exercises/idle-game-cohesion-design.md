# Fantasy Fantasy: Idle Game Cohesion Design Document
## Making Every System Feed Every Other System

**Date:** February 11, 2026  
**Core Fantasy:** Fantasy sports mechanics for a living, breathing fantasy world  
**Goal:** Transform standalone game systems into an interwoven idle/incremental game with compelling daily engagement, satisfying power curves, meaningful discovery, healthy competition, and social fabric.

---

## Table of Contents

1. [Current Systems Inventory](#1-current-systems-inventory)
2. [The Core Problem](#2-the-core-problem)
3. [The Daily Loop — "What Do I Do Today?"](#3-the-daily-loop)
4. [Characters as the Central Hub](#4-characters-as-the-central-hub)
5. [The Crafting Web — Every System Feeds the Forge](#5-the-crafting-web)
6. [Seasons as the Competitive Heartbeat](#6-seasons-as-the-competitive-heartbeat)
7. [The Stronghold as Your Persistent Base of Power](#7-the-stronghold)
8. [The Gold Economy — Healthy Sinks and Sources](#8-the-gold-economy)
9. [Discovery and Secrets](#9-discovery-and-secrets)
10. [Social Fabric](#10-social-fabric)
11. [The Power Curve — Always Something to Reach For](#11-the-power-curve)
12. [Implementation Priority](#12-implementation-priority)

---

## 1. Current Systems Inventory

### Idle/Timer Systems
- **Missions** — Stat checks, death risk, level 1-20 progression with per-level loot tables
- **Stronghold V2** — Resource generation (10 types: raw/refined/special), 10 building types, 4 castle tiers, 8 defense types, 5 enemy factions, multi-phase sieges, honor currency
- **Character Events (Moments)** — Periodic random events that check stats/traits for success/failure

### Active Play Systems
- **The Forge** — Recipe-based crafting, modifier upgrade system (+1 → +2 → etc.), gear generation with affixes (modifier/prefix/item/suffix)
- **Tavern Games** — Casino-style mini-games (Embers, Chase) with gold economy, AI Barkeep chat
- **The Pool** — Fishing system with rods, baits, fish rarities, gear catches, loot table integration
- **RPG Combat** — Turn-based combat with FantasyBattleCore, XP/leveling, node-based world exploration
- **AI Character Chat** — Configurable character roleplaying with streaming, voice I/O

### Competitive Systems
- **Scenarios** — PVP (team, FFA, faction-based), PVE (vs NPCs), Trait-based simulated battles
- **Seasons** — Player/character/faction scoring, leaderboards, roster-based scoring model
- **Scenario Projections** — Pre-battle analysis tool

### Economy
- **Currencies:** Gold (primary), Element (secondary), Honor (Stronghold)
- **Crafting Materials:** 10 types configured
- **Treasure:** 39 items
- **Gear:** Weapons/Armor/Items with modifier, prefix, item, and suffix affixes; 6 rarity tiers (Common → Radiant)

### Collection/Progression
- **Characters:** 10 characters with 8 stats (STR, INT, AWR, SPD, CHA, ACC, xFactor, CON)
- **Abilities:** 28 configured
- **Traits:** 50 configured
- **NPCs:** 5 configured
- **Achievements:** 10 with multi-level parent-child architecture
- **Daily Rewards:** Rotating pool system (Gold, Treasure, Armor)
- **The Shoppe:** 5 product slots, gold/element pricing, loot table or specific reward dispensing
- **User XP & Leveling:** Account-level progression with configurable thresholds

### Social & World
- **Factions:** 12 houses (Profit, Vengeance, Resolve, Majesty, Secrecy, Sacrifice, Chaos, Riven, Dominion, Echo, Ember, Monsters)
- **Live Chat:** Real-time WebSocket messaging
- **Team Roster:** 8 position slots with class restrictions
- **LoreEngine:** 13 events, 5 locations, World Map, AI event generation
- **Classes:** Database-backed class system
- **Notifications:** System + player-targeted notifications

---

## 2. The Core Problem

These systems exist side by side but don't deeply *need* each other. A player can fish without caring about their Stronghold. They can craft without caring about Seasons. The Tavern games are fun but disconnected from progression.

**The goal is to make each system's output become another system's input, creating a web where engaging with one thing naturally pulls you toward three others.**

The best idle games (Cookie Clicker, Melvor Idle, Realm Grinder, Legends of IdleOn) succeed because every system compounds. You don't just do one thing — you optimize a network of interlocking loops. Fantasy Fantasy has all the raw material for this. It just needs the connective tissue.

---

## 3. The Daily Loop — "What Do I Do Today?"

### Problem
Players open the app and don't have a clear answer to "what should I do right now?" The dashboard shows information, but it doesn't guide behavior.

### Solution: A Daily Briefing System

When a player logs in, the Dashboard should surface 3-4 **recommended actions** computed from their actual game state:

- "Your Stronghold has 400 uncollected stone" → links to Stronghold
- "Mission character at 30% HP — check on them" → links to Missions
- "Season scenario running in 2 hours — gear up" → links to Forge
- "Daily reward ready" → links to Daily Rewards
- "You have unused crafting materials" → links to Forge
- "Your roster has an empty slot" → links to Characters

### Design Principles
- These are **not** random tips. They are computed from actual game state by checking 6-8 conditions server-side.
- Show the top 3-4 most relevant/urgent actions.
- Each action card links directly to the relevant page.
- As players act on recommendations, new ones surface — creating a natural activity chain.

### Why This Works
Idle games live or die on session structure. Players who log in and immediately see something actionable stay longer and come back more often. Cookie Clicker's golden cookies and Melvor Idle's task completion notifications serve this same function — they create a "just one more thing" pull.

---

## 4. Characters as the Central Hub

### Problem
Characters have 8 stats (STR, INT, AWR, SPD, CHA, ACC, xFactor, CON) but those stats primarily matter in Scenarios and Missions. The fantasy sports core demands that characters feel like athletes you're deeply investing in — where every stat point matters across multiple systems.

### Solution: Characters Should Benefit From (and Be Required By) Every System

#### Already Working
- **Missions** use character stats for success checks ✓
- **Scenarios** use character stats for combat ✓
- **Character Events** check stats/traits ✓

#### Recommended Connections

**Stronghold Workers:**
- Roster characters serve as Stronghold workers (already planned)
- STR affects resource gathering speed for physical resources (Stone, Wood, Iron)
- INT affects refined resource quality (better conversion ratios for Iron Ingots, Cut Stone)
- CON determines how long they can work before needing rest (higher CON = longer shift duration)
- This creates a genuine roster management tension: do you send your strongest character on a Mission or assign them to the Quarry?

**Fishing (The Pool):**
- The active character's stats influence outcomes:
  - AWR increases rare fish encounter rate
  - SPD affects cast frequency / time between catches
  - CHA affects the "negotiation" with the fish (success rate)
- This means which character you bring to the Pool matters strategically

**Gear Impact on Non-Combat Systems:**
- A character wearing a +3 STR weapon should gather Stronghold resources faster
- Gear with INT bonuses should improve crafting success rates or material yields
- This makes gear meaningful outside of battle — players craft gear even if they don't care about PVP

**Character Events (Moments) — Deeper Integration:**
- Higher-stat characters should encounter rarer events with better rewards
- Specific traits should unlock unique event chains (e.g., a character with the "Scholar" trait encounters library events with exclusive lore rewards)
- Gear should influence event outcomes (wearing fire-resistant armor helps survive a fire event)

### The Fantasy Sports Angle
In real fantasy sports, you agonize over lineup decisions because every player's stats matter in context. The same should be true here: "Do I slot my high-STR character into the Mission for better success rate, or put them in the Stronghold Quarry because I desperately need Stone for a building upgrade?"

---

## 5. The Crafting Web — Every System Feeds the Forge

### Problem
You have 10 crafting materials, 3 recipes, and the modifier upgrade system. The Forge works, but there's no strong material flow from other systems into it.

### Solution: Make Crafting the Conversion Engine Between All Systems

#### Stronghold → Crafting Materials
- Refined Stronghold resources (Iron Ingots, Cut Stone, Planks) should be convertible to crafting materials or required as recipe ingredients
- Building a Smithy in your Stronghold should unlock weapon recipes
- An Arcane Tower should unlock modifier upgrade recipes or improve success rates
- Higher-tier buildings produce higher-quality materials

#### Fishing → Crafting Materials
- Rare fish should be salvageable into specific crafting materials
- "Salvage" action on fish turns them into crafting components
- Legendary fish might yield materials that can't be obtained any other way
- This gives fishing genuine economic purpose beyond collection

#### Mission Rewards → Crafting Materials
- Mission loot tables should include rare materials that only drop at higher mission levels
- Level 1-5 missions drop common materials
- Level 10+ missions drop rare materials needed for Epic/Legendary recipes
- Level 15+ missions drop materials needed for modifier upgrades beyond +5
- This makes mission level progression directly feed crafting goals

#### Treasure → Crafting
- Some of the 39 treasures should function as "catalyst" items in recipes
- Example: "Dragon Tail" (already a recipe result) could itself be an ingredient in a higher-tier recipe
- This creates crafting chains: gather materials → craft intermediate item → use intermediate as ingredient → craft final item

#### Tavern → Crafting
- Tavern game wins should occasionally drop unique materials
- Embers could grant "Ember Crystal" (crafting material) on jackpots
- This gives gambling a purpose beyond gold accumulation

### The Key Insight
Players should look at a recipe and see they need:
- Iron Ingots (Stronghold Smithy)
- Dragon Scales (Mission level 15+ drop)
- Ember Crystal (Tavern Embers reward)
- 500 Gold (economy sink)

And think: "I need to engage with three different systems to make this one thing." **That's the web.** Each ingredient pulls the player toward a different part of the game.

---

## 6. Seasons as the Competitive Heartbeat

### Problem
Seasons track scores via scenarios, but the connection between daily activities and Season standing is loose. Casual players may feel Seasons are only for hardcore leaderboard chasers.

### Solution: Seasons Should Create Urgency and Shape Behavior for Everyone

#### Season Objectives
Each season should have 3-5 objectives beyond scenario scoring:
- "Forge 10 pieces of gear this season"
- "Complete 50 mission checks"
- "Upgrade your Stronghold to Stone Keep tier"
- "Catch 20 rare fish"
- "Win 1,000 gold at the Tavern"

These give casual players concrete, achievable goals that still contribute to their Season score.

#### Season-Exclusive Content
- Certain crafting recipes should only be available during specific seasons
- Unique gear modifiers (seasonal affixes like "Frostforged" in winter, "Sunblessed" in summer)
- Exclusive Shoppe items that rotate with the season
- This creates FOMO (fear of missing out) and makes each season feel distinct

#### Faction Wars
Faction scoring exists but should drive actual gameplay:
- During a season, factions compete for territory on the World Map (5 locations)
- When your faction controls a location, all faction members get bonuses:
  - Better mission success rates at that location
  - Cheaper Shoppe prices
  - Bonus Stronghold resource generation
  - Exclusive fishing spots
- Territory control shifts based on cumulative faction scenario performance
- This makes every scenario feel meaningful beyond individual score

#### Season Milestones
Personal point thresholds that reward all players, not just top-rankers:
- 100 points → Bronze reward package
- 250 points → Silver reward package
- 500 points → Gold reward package
- 1,000 points → Platinum reward package (exclusive cosmetic or title)
- 2,500 points → Diamond reward package (rare crafting recipe unlock)

This ensures every player has something to chase regardless of their leaderboard position.

---

## 7. The Stronghold as Your Persistent Base of Power

### Problem
The Stronghold V2 is feature-rich (10 resource types, 10 buildings, 4 castle tiers, sieges, defenses) but is somewhat self-contained. Success in the Stronghold doesn't meaningfully improve your experience in other systems.

### Solution: Make the Stronghold the Multiplier for Everything Else

#### Building Unlocks (System Integration)

| Building | Unlocks / Enhances |
|---|---|
| **Barracks** | Increases simultaneous mission slots (1 → 2 → 3 with upgrades) |
| **Smithy** | Unlocks weapon forge recipes; higher levels unlock rarer recipes |
| **Sawmill** | Produces Planks used as crafting material ingredients |
| **Great Hall** | Increases team roster size from 8 → 9 → 10 slots |
| **Arcane Tower** | Unlocks modifier upgrade recipes; increases upgrade success rate |
| **Watchtower** | Provides advance preview of incoming Character Events (choose to accept/dodge) |
| **Herb Garden** | Produces potion materials; potions temporarily boost character stats before scenarios |
| **Quarry** | Produces Cut Stone used in high-tier recipes |
| **Iron Mine** | Feeds the Smithy's smelting; raw material → refined pipeline |
| **Lumber Mill** | Feeds the Sawmill; raw material → refined pipeline |

#### Castle Tier = Power Tier

| Tier | Name | Key Gates |
|---|---|---|
| 1 | Wooden Palisade | Basic systems access |
| 2 | Stone Keep | Unlocks The Shoppe rare items, mission level 10+ |
| 3 | Fortified Castle | Unlocks Epic+ forge recipes, faction contribution system |
| 4 | Grand Citadel | Unlocks Legendary recipes, season championship eligibility, exclusive achievements |

Each tier should be a visible, braggable milestone. Other players should be able to see your castle tier on leaderboards and in chat.

#### Siege Rewards
- Surviving sieges grants Honor (already implemented) AND rare crafting materials
- Different enemy factions (Goblin Raiders, Bandit Warband, Undead Legion, Orc Horde, Dragon Cult) drop different materials
- Higher-difficulty sieges from later enemy factions drop rarer materials
- This makes defense investment directly feed the crafting web

---

## 8. The Gold Economy — Healthy Sinks and Sources

### Problem
Gold comes from missions, tavern games, scenarios, and daily rewards. It goes to the Shoppe, tavern bets, and fishing gear. But there's no strong economic pressure — no reason to make hard spending decisions.

### Solution: Create Meaningful Gold Sinks at Every Power Tier

#### Current Sources (Keep These)
- Missions (steady drip)
- Tavern games (high variance)
- Scenario rewards
- Daily rewards
- Character Events

#### New/Enhanced Sinks

**Stronghold Maintenance:**
- Higher-tier buildings cost gold to maintain (collected daily/weekly)
- Not punishing — but enough that you feel the economy
- Creates a "break-even" point where your gold income needs to exceed upkeep
- Example: Wooden Palisade = 0 upkeep, Stone Keep = 10g/day, Fortified Castle = 25g/day, Grand Citadel = 50g/day

**Modifier Upgrade Costs:**
- Each upgrade tier costs increasing gold:
  - +1 → +2: Free (entry level, teaches the system)
  - +2 → +3: 50 gold
  - +3 → +4: 200 gold
  - +4 → +5: 500 gold
  - +5 → +6: 1,000 gold
  - +6 → +7+: 2,000+ gold
- This creates a meaningful long-term gold sink for endgame players

**Character Training:**
- Spend gold to temporarily boost a character's stats before a scenario
- Think of it like paying for coaching before the big game
- 50 gold = +1 to one stat for one scenario
- Creates interesting risk/reward decisions

**Faction Contributions:**
- Players donate gold to their faction treasury
- Faction treasury funds faction-wide buffs during Season events
- Top contributors get recognition and bonus rewards
- Creates social pressure (positive kind) to contribute

**The Shoppe Rotation:**
- The 5 product slots should rotate daily
- Include occasional very expensive items (5,000+ gold) that are genuinely powerful
- Players need a reason to save rather than spend everything at the Tavern
- "I could gamble this 1,000 gold at Embers... or save it because the Shoppe might have that rare recipe tome tomorrow"

#### Element Currency
- Element should remain rarer than Gold
- Primary uses: high-tier Shoppe items, special recipes, faction abilities
- Consider: Element as the "premium" currency for skipping timers (speed up Stronghold construction, instantly complete a mission check)

---

## 9. Discovery and Secrets

### Problem
Everything is visible and predictable. Players can see all recipes, all gear effects, all achievements. There's no "I wonder what happens if..." moment that drives exploration.

### Solution: Hidden Content That Rewards Curiosity

#### Hidden Recipes
- Some forge recipes should only be discoverable by combining specific items
- No CMS listing needed — the recipe reveals itself when you place the right ingredients
- Example: Putting a Legendary weapon + Dragon Scale + Arcane Dust into the Forge with no recipe selected triggers a hidden "Dragonforged" recipe
- Discovered recipes get added to the player's personal recipe book
- Social buzz: "Has anyone figured out the hidden recipe for the Void Blade?"

#### Rare Event Chains (Moments)
- Character Events should occasionally trigger chain events
- A rare outcome from one event leads to a follow-up event 24 hours later
- The chain might be 3-4 events deep, with escalating rewards
- Example: "Your character finds a mysterious map" → (24h later) "Following the map leads to ruins" → (24h later) "Deep in the ruins, you discover..." → Unique treasure or gear
- These should be uncommon enough to be exciting (5-10% trigger rate on qualifying events)

#### Bestiary/Codex Completion
- Track everything a player has encountered:
  - NPCs fought (5 NPCs → which have you battled?)
  - Gear crafted (how many unique gear names?)
  - Fish caught (all species at all rarities?)
  - Locations fully explored
  - Enemy factions defeated in sieges
- Completing categories unlocks:
  - Titles displayed next to username
  - Small permanent stat bonuses
  - Exclusive cosmetic effects
  - Achievement unlocks

#### Location Secrets
- The 5 World Map locations should each have discoverable lore fragments
- Fragments are found through missions at that location, events, or fishing
- Completing a location's full lore set grants a permanent small bonus:
  - +1% mission success rate at that location
  - +5% gold earned from scenarios at that location
  - Exclusive Character Events only available at that location

---

## 10. Social Fabric

### Problem
Live Chat exists, factions exist, but there's no mechanical reason to cooperate with other players. Factions are identity labels rather than functional teams.

### Solution: Light Cooperation That Enhances the Solo Experience

#### Faction Bounties (Weekly Challenges)
- "Faction members collectively deal 10,000 damage in scenarios this week"
- "Faction members complete 100 mission checks this week"
- "Faction members forge 20 pieces of gear this week"
- Everyone in the faction who contributed at least the minimum threshold gets a reward
- Top contributors get bonus rewards
- Bounties rotate weekly to drive engagement across different systems

#### Trade/Gift System
- Let players send crafting materials or treasure to faction-mates
- Simple inbox system: "PlayerX sent you 5 Iron Ingots"
- Limits to prevent abuse (max 10 trades per day, faction-mates only)
- This creates organic social interaction and economy
- "Hey, I have extra Arcane Dust — anyone need it for the modifier upgrade recipe?"

#### Faction Stronghold Contributions
- Players contribute resources from their personal Stronghold to shared faction projects
- Faction projects: Build a faction monument, upgrade faction hall, fund faction buffs
- Projects take collective effort over days/weeks
- Completing a project grants all faction members a temporary or permanent buff
- Creates shared purpose and visible progress

#### Scenario Watch Parties
- When a big PVP scenario runs, players can watch the round-by-round results unfold in real-time
- Live Chat becomes a natural watch-party channel
- Reactions and commentary during battles build community
- Post-battle stats and highlights fuel discussion

#### Faction Leaderboard Visibility
- Faction standings should be prominently displayed
- Each faction's collective progress on Season objectives creates pride
- "House Vengeance is dominating the damage bounties but House Resolve controls more territory"
- Natural rivalries emerge from competition

---

## 11. The Power Curve — Always Something to Reach For

The most important design principle for an idle game: **the next meaningful upgrade should always be visible and feel achievable within a reasonable timeframe.**

### New Player Arc (Day 1 → Month 3+)

#### Days 1-3: Onboarding
- Get characters, do first missions, claim daily rewards, discover the Forge exists
- **Power source:** Just showing up
- **Key emotion:** Wonder and possibility
- **Hook:** "Look at all these systems I haven't tried yet"

#### Week 1: Breadth
- First gear crafted, first Stronghold building placed, first scenario participated in
- **Power source:** Engagement breadth (trying everything)
- **Key emotion:** Discovery
- **Hook:** "Every system I try gives me something useful for another system"

#### Weeks 2-4: Depth
- Start upgrading gear modifiers, reach mission level 5+, build 3-4 Stronghold buildings
- **Power source:** Going deeper in each system
- **Key emotion:** Growing competence
- **Hook:** "I'm starting to see how this all connects"

#### Month 1-2: Strategy
- Chasing specific rare recipes, competing on Season leaderboard, Stronghold at Stone Keep, modifiers reaching +4/+5
- **Power source:** Strategic choices (which system to prioritize, where to invest gold)
- **Key emotion:** Ownership and agency
- **Hook:** "My build is different from other players' builds"

#### Month 3+: Mastery
- Grand Citadel, Radiant gear with maxed modifiers, Season champion pursuits, discovering hidden recipes
- **Power source:** Optimization and mastery
- **Key emotion:** Pride and status
- **Hook:** "I've built something impressive and others can see it"

### The Idle Game Commandments

1. **Progress should never stop.** Even when the player is offline, missions tick, stronghold generates resources, character events fire. Every login should feel productive.

2. **The next goal should always be visible.** After every achievement, the UI should surface what's next. Finished a building? Here's the next one. Upgraded to +3? Show the +4 recipe requirements.

3. **Meaningful choices, not just clicking.** The tension between "send my best character on a mission or assign them to the stronghold" is the game. More of these decisions = more engagement.

4. **Respect the player's time.** Short sessions (2 minutes: collect, check missions, claim rewards) should feel rewarding. Long sessions (30 minutes: crafting, scenario analysis, fishing) should feel different-rewarding, not just more-rewarding.

5. **Compound interest.** Every system should have a multiplier relationship with at least two other systems. Gear makes characters better at missions. Missions drop materials for better gear. Better gear improves Stronghold output. Stronghold unlocks new recipes. Recipes make better gear. The loop feeds itself.

---

## 12. Implementation Priority

Sequenced by impact and dependency:

### Phase 1: Connect the Core Loop (Highest Impact)
1. **Stronghold building → system unlocks** — This is the single highest-impact change. When buildings unlock capabilities in other systems, the Stronghold becomes the progression backbone.
2. **Crafting web** — Stronghold resources → crafting materials, mission drops → materials, fishing salvage → materials. This creates the material flow that pulls players between systems.

### Phase 2: Guide and Motivate
3. **Dashboard daily briefing** — Solves "what do I do today" and increases session engagement.
4. **Character stats affecting non-combat systems** — Makes character investment feel universal rather than combat-only.

### Phase 3: Competitive Structure
5. **Season objectives and milestones** — Gives the competitive loop structure beyond just leaderboard position.
6. **Faction Wars / territory control** — Makes factions mechanically meaningful.

### Phase 4: Economic Health
7. **Gold sinks at every tier** — Stronghold maintenance, modifier upgrade costs, character training, faction contributions.
8. **Shoppe rotation improvements** — Daily rotation with high-value items creates saving incentive.

### Phase 5: Delight and Retention
9. **Discovery/hidden content** — Hidden recipes, event chains, codex completion.
10. **Social/faction mechanics** — Bounties, trading, faction projects.

---

## Appendix: System Interconnection Map

```
                    ┌──────────────┐
                    │   SEASONS    │
                    │  (Urgency)   │
                    └──────┬───────┘
                           │ scores
                    ┌──────▼───────┐
                    │  SCENARIOS   │◄──── gear bonuses
                    │  (Competition)│
                    └──────┬───────┘
                           │ rewards
              ┌────────────┼────────────┐
              ▼            ▼            ▼
        ┌──────────┐ ┌──────────┐ ┌──────────┐
        │   GOLD   │ │    XP    │ │ MATERIALS│
        │(Economy) │ │(Progress)│ │(Crafting)│
        └────┬─────┘ └────┬─────┘ └────┬─────┘
             │            │            │
             ▼            ▼            ▼
        ┌──────────┐ ┌──────────┐ ┌──────────┐
        │  SHOPPE  │ │  LEVELS  │ │  FORGE   │
        │  TAVERN  │ │CHARACTER │ │(Crafting)│
        └──────────┘ │  GROWTH  │ └────┬─────┘
                     └──────────┘      │ gear
                                       ▼
        ┌──────────┐            ┌──────────┐
        │ MISSIONS │◄───gear───►│CHARACTER │
        │  (Idle)  │───drops───►│  (Hub)   │
        └──────────┘            └────┬─────┘
                                     │ workers
                              ┌──────▼───────┐
        ┌──────────┐          │ STRONGHOLD   │
        │ FISHING  │─salvage─►│   (Base)     │
        │  (Pool)  │          │ unlocks ──────┼──► Forge recipes
        └──────────┘          │ unlocks ──────┼──► Mission slots
                              │ unlocks ──────┼──► Roster slots
                              └──────────────┘
```

---

*This document is a living design reference. Update it as systems are implemented and new connections emerge.*
