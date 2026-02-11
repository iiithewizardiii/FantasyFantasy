import { Route, Switch, Link, useLocation } from "wouter";
import { useState } from "react";
import { 
  Settings, 
  Map, 
  ScrollText, 
  Swords, 
  MessageSquare, 
  Trophy,
  LayoutDashboard,
  Home,
  MapPinned,
  Coins,
  BarChart3,
  Castle,
  TrendingUp,
  Shield,
  Package,
  Gift,
  ChevronDown,
  ChevronRight,
  Image,
  Users,
  Target,
  History,
  Waves,
  Fish,
  Anchor,
  Star,
  Dna,
  Gamepad2,
  Archive,
  Flame,
  Sparkles,
  Award,
  Building2,
  Share2,
  MessageCircle,
  Zap,
  Calculator,
  Hammer,
  ShoppingBag,
  Activity,
  Bell,
  FileText,
  Download
} from "lucide-react";
import { 
  Sidebar, 
  SidebarContent, 
  SidebarGroup, 
  SidebarGroupContent, 
  SidebarGroupLabel, 
  SidebarMenu, 
  SidebarMenuButton, 
  SidebarMenuItem, 
  SidebarProvider,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton
} from "@/components/ui/sidebar";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { AuthUser } from "@shared/schema";
import { AdminCampaigns } from "@/pages/admin/campaigns";
import { AdminLocations } from "@/pages/admin/locations";
import { AdminQuests } from "@/pages/admin/quests";
import { AdminEncounters } from "@/pages/admin/encounters";
import { AdminDialogues } from "@/pages/admin/dialogues";
import { AdminAchievements } from "@/pages/admin/achievements";
import { AdminMapSettings } from "@/pages/admin/map-settings";
import { AdminRpgImages } from "@/pages/admin/rpg-images";
import { AdminExploreBranches } from "@/pages/admin/explore-branches";
import { AdminTavernAnalytics } from "@/pages/admin/tavern-analytics";
import { AdminPerformance } from "@/pages/admin/performance";
import { AdminAllGear } from "@/pages/admin/all-gear";
import { AdminNpcs } from "@/pages/admin/npcs";
import AdminLevels from "@/pages/admin/levels";
import StrongholdConfigPage from "@/pages/stronghold-config";
import { AdminRpgQuests } from "@/pages/admin/rpg-quests";
import { AdminGear } from "@/pages/admin/gear";
import WorldEventsPage from "@/pages/admin/world-events";
import WorldMapPage from "@/pages/admin/world-map";
import { AdminCharacterEvents } from "@/pages/admin/character-events";
import { AdminRecipes } from "@/pages/admin/recipes";
import { AdminCrafting } from "@/pages/admin/crafting";
import { AdminCraftingMaterials } from "@/pages/admin/crafting-materials";
import { AdminTreasure } from "@/pages/admin/treasure";
import { AdminTreasureAnalytics } from "@/pages/admin/treasure-analytics";
import { AdminRewards } from "@/pages/admin/rewards";
import AdminClasses from "@/pages/admin/classes";
import AdminPositions from "@/pages/admin/positions";
import ImagesPage from "@/pages/images";
import { AdminBattles } from "@/pages/admin/battles";
import { BattleTester } from "@/pages/admin/battle-tester";
import { AdminMissionConfig } from "@/pages/admin/mission-config";
import { ImageSelector } from "@/components/ImageSelector";
import LootTablesPage from "@/pages/loot-tables";
import RewardsPage from "@/pages/rewards";
import ScoringPage from "@/pages/scoring";
import ScenariosPage from "@/pages/scenarios";
import { AdminScenarioBattleConfig } from "@/pages/admin/scenario-battle-config";
import { AdminExecutionHistory } from "@/pages/admin/execution-history";
import { AdminSeasons } from "@/pages/admin/seasons";
import { AdminPoolConfig, AdminPoolFish, AdminPoolRods, AdminPoolBaits, AdminPoolGear, AdminPoolQuests } from "@/pages/admin/pool";
import BreedingPage from "@/pages/breeding";
import GamesPage from "@/pages/games";
import { AdminEmbersConfig } from "@/pages/admin/embers-config";
import { AdminChaseConfig } from "@/pages/admin/chase-config";
import { AdminPlatformAchievements } from "@/pages/admin/platform-achievements";
import AdminTowerPage from "@/pages/admin-tower";
import AdminShare from "@/pages/admin/share";
import AdminChat from "@/pages/admin/chat";
import AdminProjections from "@/pages/admin/projections";
import AdminDuels from "@/pages/admin/duels";
import AdminShoppe from "@/pages/admin/shoppe";
import AdminNotifications from "@/pages/admin/notifications";
import AdminStrongholdPage from "@/pages/admin/admin-stronghold";

const adminSections = [
  { title: "Campaigns", path: "/admin/campaigns", icon: LayoutDashboard },
  { title: "Locations", path: "/admin/locations", icon: Map },
  { title: "Quests", path: "/admin/quests", icon: ScrollText },
  { title: "Encounters", path: "/admin/encounters", icon: Swords },
  { title: "Dialogues", path: "/admin/dialogues", icon: MessageSquare },
  { title: "Achievements", path: "/admin/achievements", icon: Trophy },
  { title: "Map Settings", path: "/admin/map-settings", icon: MapPinned },
];

function AdminSidebar() {
  const [location] = useLocation();
  const [aiRpgOpen, setAiRpgOpen] = useState(false);
  const [rewardsOpen, setRewardsOpen] = useState(false);
  const [scenariosOpen, setScenariosOpen] = useState(false);
  const [craftingOpen, setCraftingOpen] = useState(false);

  return (
    <Sidebar>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <Link href="/" data-testid="nav-dashboard">
                    <Home className="h-4 w-4" />
                    <span>Dashboard</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin'}>
                  <Link href="/admin" data-testid="nav-cms-dashboard">
                    <BarChart3 className="h-4 w-4" />
                    <span>CMS Dashboard</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/performance'}>
                  <Link href="/admin/performance" data-testid="nav-performance">
                    <Activity className="h-4 w-4" />
                    <span>Performance</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-lg font-medieval">General</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/levels'}>
                  <Link href="/admin/levels" data-testid="nav-levels">
                    <TrendingUp className="h-4 w-4" />
                    <span>Levels</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/gear'}>
                  <Link href="/admin/gear" data-testid="nav-gear">
                    <Shield className="h-4 w-4" />
                    <span>Gear</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/all-gear'}>
                  <Link href="/admin/all-gear" data-testid="nav-all-gear">
                    <BarChart3 className="h-4 w-4" />
                    <span>Gear Analytics</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <Collapsible open={craftingOpen} onOpenChange={setCraftingOpen}>
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton data-testid="nav-crafting-toggle">
                      <Hammer className="h-4 w-4" />
                      <span>Crafting</span>
                      {craftingOpen ? (
                        <ChevronDown className="ml-auto h-4 w-4" />
                      ) : (
                        <ChevronRight className="ml-auto h-4 w-4" />
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton asChild isActive={location === '/admin/crafting'}>
                          <Link href="/admin/crafting" data-testid="nav-crafting-settings">
                            <Settings className="h-4 w-4" />
                            <span>Crafting Settings</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton asChild isActive={location === '/admin/recipes'}>
                          <Link href="/admin/recipes" data-testid="nav-recipes">
                            <ScrollText className="h-4 w-4" />
                            <span>Recipes</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton asChild isActive={location === '/admin/crafting-materials'}>
                          <Link href="/admin/crafting-materials" data-testid="nav-crafting-materials">
                            <Package className="h-4 w-4" />
                            <span>Materials</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/treasure'}>
                  <Link href="/admin/treasure" data-testid="nav-treasure">
                    <Coins className="h-4 w-4" />
                    <span>Treasure</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/treasure-analytics'}>
                  <Link href="/admin/treasure-analytics" data-testid="nav-treasure-analytics">
                    <BarChart3 className="h-4 w-4" />
                    <span>Treasure Analytics</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <Collapsible open={rewardsOpen} onOpenChange={setRewardsOpen}>
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton data-testid="nav-rewards-toggle">
                      <Trophy className="h-4 w-4" />
                      <span>Rewards</span>
                      {rewardsOpen ? (
                        <ChevronDown className="ml-auto h-4 w-4" />
                      ) : (
                        <ChevronRight className="ml-auto h-4 w-4" />
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton asChild isActive={location === '/admin/rewards'}>
                          <Link href="/admin/rewards" data-testid="nav-daily-rewards">
                            <Gift className="h-4 w-4" />
                            <span>Daily Rewards</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton asChild isActive={location === '/admin/loot-tables'}>
                          <Link href="/admin/loot-tables" data-testid="nav-loot-tables">
                            <Package className="h-4 w-4" />
                            <span>Loot Tables</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton asChild isActive={location === '/admin/rewards-management'}>
                          <Link href="/admin/rewards-management" data-testid="nav-rewards-management">
                            <Trophy className="h-4 w-4" />
                            <span>Rewards Management</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/classes'}>
                  <Link href="/admin/classes" data-testid="nav-classes">
                    <Shield className="h-4 w-4" />
                    <span>Classes</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/positions'}>
                  <Link href="/admin/positions" data-testid="nav-positions">
                    <Users className="h-4 w-4" />
                    <span>Positions</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/images'}>
                  <Link href="/admin/images" data-testid="nav-images">
                    <Image className="h-4 w-4" />
                    <span>Images</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/scoring'}>
                  <Link href="/admin/scoring" data-testid="nav-scoring">
                    <Target className="h-4 w-4" />
                    <span>Scoring</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <Collapsible open={scenariosOpen} onOpenChange={setScenariosOpen}>
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton data-testid="nav-scenarios-toggle">
                      <Swords className="h-4 w-4" />
                      <span>Scenarios</span>
                      {scenariosOpen ? (
                        <ChevronDown className="ml-auto h-4 w-4" />
                      ) : (
                        <ChevronRight className="ml-auto h-4 w-4" />
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton asChild isActive={location === '/admin/scenarios'}>
                          <Link href="/admin/scenarios" data-testid="nav-scenarios">
                            <Swords className="h-4 w-4" />
                            <span>Scenarios</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton asChild isActive={location === '/admin/projections'}>
                          <Link href="/admin/projections" data-testid="nav-projections">
                            <Calculator className="h-4 w-4" />
                            <span>Projections</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/scenario-battle-config'}>
                  <Link href="/admin/scenario-battle-config" data-testid="nav-scenario-battle-config">
                    <Zap className="h-4 w-4" />
                    <span>Battle Config</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/seasons'}>
                  <Link href="/admin/seasons" data-testid="nav-seasons">
                    <Trophy className="h-4 w-4" />
                    <span>Seasons</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/execution-history'}>
                  <Link href="/admin/execution-history" data-testid="nav-execution-history">
                    <History className="h-4 w-4" />
                    <span>Execution History</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/breeding'}>
                  <Link href="/admin/breeding" data-testid="nav-breeding">
                    <Dna className="h-4 w-4" />
                    <span>Breeding</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/platform-achievements'}>
                  <Link href="/admin/platform-achievements" data-testid="nav-platform-achievements">
                    <Award className="h-4 w-4" />
                    <span>Achievements</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/share'}>
                  <Link href="/admin/share" data-testid="nav-share">
                    <Share2 className="h-4 w-4" />
                    <span>Share</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/chat'}>
                  <Link href="/admin/chat" data-testid="nav-chat">
                    <MessageCircle className="h-4 w-4" />
                    <span>Chat</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/duels'}>
                  <Link href="/admin/duels" data-testid="nav-duels">
                    <Swords className="h-4 w-4" />
                    <span>Duels</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/shoppe'}>
                  <Link href="/admin/shoppe" data-testid="nav-shoppe">
                    <ShoppingBag className="h-4 w-4" />
                    <span>The Shoppe</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/notifications'}>
                  <Link href="/admin/notifications" data-testid="nav-notifications">
                    <Bell className="h-4 w-4" />
                    <span>Notifications</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        

        <SidebarGroup>
          <SidebarGroupLabel className="text-lg font-medieval">RPG</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/npcs'}>
                  <Link href="/admin/npcs" data-testid="nav-npcs">
                    <Swords className="h-4 w-4" />
                    <span>NPCs</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/rpg-quests'}>
                  <Link href="/admin/rpg-quests" data-testid="nav-rpg-quests">
                    <ScrollText className="h-4 w-4" />
                    <span>Quests</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/explore-branches'}>
                  <Link href="/admin/explore-branches" data-testid="nav-explore-branches">
                    <Map className="h-4 w-4" />
                    <span>Branches</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/rpg-images'}>
                  <Link href="/admin/rpg-images" data-testid="nav-rpg-images">
                    <Settings className="h-4 w-4" />
                    <span>Images</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/battles'}>
                  <Link href="/admin/battles" data-testid="nav-battles">
                    <Swords className="h-4 w-4" />
                    <span>Battles</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/battle-tester'}>
                  <Link href="/admin/battle-tester" data-testid="nav-battle-tester">
                    <Shield className="h-4 w-4" />
                    <span>Battle Tester</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/mission-config'}>
                  <Link href="/admin/mission-config" data-testid="nav-mission-config">
                    <Target className="h-4 w-4" />
                    <span>Missions</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/tower'}>
                  <Link href="/admin/tower" data-testid="nav-tower">
                    <Building2 className="h-4 w-4" />
                    <span>The Tower</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-lg font-medieval">Tavern Games</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/tavern-analytics'}>
                  <Link href="/admin/tavern-analytics" data-testid="nav-tavern-analytics">
                    <BarChart3 className="h-4 w-4" />
                    <span>Tavern Analytics</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/embers-config'}>
                  <Link href="/admin/embers-config" data-testid="nav-embers-config">
                    <Flame className="h-4 w-4" />
                    <span>Embers Config</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/chase-config'}>
                  <Link href="/admin/chase-config" data-testid="nav-chase-config">
                    <Sparkles className="h-4 w-4" />
                    <span>Chase Config</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-lg font-medieval">Stronghold</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/stronghold'}>
                  <Link href="/admin/stronghold" data-testid="nav-stronghold">
                    <Castle className="h-4 w-4" />
                    <span>Stronghold Config</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-lg font-medieval">World Building</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/world-events'}>
                  <Link href="/admin/world-events" data-testid="nav-world-events">
                    <ScrollText className="h-4 w-4" />
                    <span>World Events</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/world-map'}>
                  <Link href="/admin/world-map" data-testid="nav-world-map">
                    <Map className="h-4 w-4" />
                    <span>World Map</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/character-events'}>
                  <Link href="/admin/character-events" data-testid="nav-character-events">
                    <Zap className="h-4 w-4" />
                    <span>Character Events (Moments)</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-lg font-medieval">The Pool</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/pool/config'}>
                  <Link href="/admin/pool/config" data-testid="nav-pool-config">
                    <Settings className="h-4 w-4" />
                    <span>Configuration</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/pool/fish'}>
                  <Link href="/admin/pool/fish" data-testid="nav-pool-fish">
                    <Fish className="h-4 w-4" />
                    <span>Fish</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/pool/rods'}>
                  <Link href="/admin/pool/rods" data-testid="nav-pool-rods">
                    <Anchor className="h-4 w-4" />
                    <span>Rods</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/pool/baits'}>
                  <Link href="/admin/pool/baits" data-testid="nav-pool-baits">
                    <Target className="h-4 w-4" />
                    <span>Baits</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/pool/gear'}>
                  <Link href="/admin/pool/gear" data-testid="nav-pool-gear">
                    <Star className="h-4 w-4" />
                    <span>Gear</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/pool/quests'}>
                  <Link href="/admin/pool/quests" data-testid="nav-pool-quests">
                    <ScrollText className="h-4 w-4" />
                    <span>Quests</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-lg font-medieval text-muted-foreground">Deprecated</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === '/admin/games'}>
                  <Link href="/admin/games" data-testid="nav-games">
                    <Gamepad2 className="h-4 w-4" />
                    <span>Games</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <Collapsible open={aiRpgOpen} onOpenChange={setAiRpgOpen}>
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton data-testid="nav-ai-rpg-toggle">
                      <LayoutDashboard className="h-4 w-4" />
                      <span>AI RPG</span>
                      {aiRpgOpen ? (
                        <ChevronDown className="ml-auto h-4 w-4" />
                      ) : (
                        <ChevronRight className="ml-auto h-4 w-4" />
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      {adminSections.map((section) => {
                        const Icon = section.icon;
                        const isActive = location === section.path;
                        
                        return (
                          <SidebarMenuSubItem key={section.path}>
                            <SidebarMenuSubButton asChild isActive={isActive}>
                              <Link href={section.path} data-testid={`nav-${section.title.toLowerCase()}`}>
                                <Icon className="h-4 w-4" />
                                <span>{section.title}</span>
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        );
                      })}
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

interface AdminAnalytics {
  characters: {
    admin: number;
    player: number;
    total: number;
  };
  gear: {
    unique: number;
    possible: number;
  };
  images: {
    total: number;
  };
  locations: {
    visible: number;
  };
  events: {
    published: number;
  };
}

function AdminDashboard() {
  const { toast } = useToast();

  const { data: currentUser, isLoading } = useQuery<AuthUser>({
    queryKey: ["/api/auth/session"],
  });

  const { data: analytics, isLoading: analyticsLoading } = useQuery<AdminAnalytics>({
    queryKey: ["/api/admin/analytics"],
  });

  const { data: userStats, isLoading: userStatsLoading } = useQuery<{ total: number; byRole: Record<string, number> }>({
    queryKey: ["/api/admin/user-stats"],
  });

  // Fetch login image setting
  const { data: loginImageSetting } = useQuery<{ key: string; value: string | null }>({
    queryKey: ["/api/site-settings/login_image"],
  });

  // Mutation to update login image
  const updateLoginImageMutation = useMutation({
    mutationFn: async (value: string) => {
      return await apiRequest("PUT", "/api/site-settings/login_image", { value });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/site-settings/login_image"] });
      toast({
        title: "Success",
        description: "Login image updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update login image",
        variant: "destructive",
      });
    },
  });

  // Convert imageref to display URL
  const getDisplayUrl = (value: string | null | undefined): string | undefined => {
    if (!value) return undefined;
    if (value.startsWith("imageref:")) {
      const imageId = value.replace("imageref:", "");
      return `/api/images/${imageId}/file`;
    }
    return value;
  };

  const addGoldMutation = useMutation({
    mutationFn: async () => {
      if (!currentUser) return;
      return await apiRequest("PATCH", `/api/auth/users/${currentUser.id}`, {
        gold: currentUser.gold + 1000
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/session"] });
      toast({
        title: "Gold Added!",
        description: "1,000 gold has been added to your account.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add gold",
        variant: "destructive",
      });
    },
  });

  const analyticsCards = [
    {
      title: "CharactersAdmin",
      icon: Users,
      path: "/characters-admin",
      stats: analytics ? [
        { label: "Admin Characters", value: analytics.characters.admin },
        { label: "Player Characters", value: analytics.characters.player },
        { label: "Total Characters", value: analytics.characters.total },
      ] : [],
    },
    {
      title: "Gear",
      icon: Shield,
      path: "/admin/gear",
      stats: analytics ? [
        { label: "Unique Items", value: analytics.gear.possible },
        { label: "Unique Items Found", value: analytics.gear.unique },
      ] : [],
    },
    {
      title: "Images",
      icon: Image,
      path: "/admin/images",
      stats: analytics ? [
        { label: "Total Images", value: analytics.images.total },
      ] : [],
    },
    {
      title: "Battles",
      icon: Swords,
      path: "/admin/battles",
      stats: [],
    },
    {
      title: "Tavern Games",
      icon: BarChart3,
      path: "/admin/tavern-analytics",
      stats: [],
    },
    {
      title: "Performance",
      icon: Activity,
      path: "/admin/performance",
      stats: [],
    },
    {
      title: "Stronghold",
      icon: Castle,
      path: "/admin/stronghold",
      stats: [],
    },
    {
      title: "World",
      icon: Map,
      path: "/admin/world-map",
      stats: analytics ? [
        { label: "Visible Locations", value: analytics.locations.visible },
        { label: "Published Events", value: analytics.events.published },
      ] : [],
    },
    {
      title: "Players",
      icon: Users,
      path: "/users",
      stats: userStats ? [
        { label: "Total Players", value: userStats.total },
        { label: "Admins", value: userStats.byRole?.admin || 0 },
        { label: "Default Users", value: userStats.byRole?.default || 0 },
      ] : [],
    },
  ];

  return (
    <div className="p-6">
      <h1 className="text-3xl font-medieval text-primary mb-4">CMS Admin Dashboard</h1>
      <p className="text-muted-foreground mb-6">
        Manage your game content using the navigation on the left.
      </p>

      {/* Gold Management Card */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Coins className="h-6 w-6 text-yellow-500" />
            Gold Balance
          </CardTitle>
          <CardDescription>Manage your gold for tavern games</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Coins className="h-10 w-10 text-yellow-500" />
              <div>
                <p className="text-sm text-muted-foreground">Current Balance</p>
                <p className="text-3xl font-bold" data-testid="text-admin-gold">
                  {isLoading ? "..." : currentUser?.gold}
                </p>
              </div>
            </div>
            <Button 
              onClick={() => addGoldMutation.mutate()}
              disabled={addGoldMutation.isPending}
              className="bg-primary text-primary-foreground"
              data-testid="button-add-gold"
            >
              <Coins className="h-4 w-4 mr-2" />
              {addGoldMutation.isPending ? "Adding..." : "Add 1,000 Gold"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {analyticsCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.path} href={card.path}>
              <Card className="hover:bg-accent transition-colors cursor-pointer" data-testid={`card-${card.title.toLowerCase().replace(/\s+/g, '-')}`}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Icon className="h-5 w-5 text-primary" />
                    {card.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {(analyticsLoading || userStatsLoading) ? (
                    <p className="text-sm text-muted-foreground">Loading...</p>
                  ) : card.stats.length > 0 ? (
                    <div className="space-y-2">
                      {card.stats.map((stat) => (
                        <div key={stat.label} className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">{stat.label}:</span>
                          <span className="text-lg font-semibold" data-testid={`stat-${stat.label.toLowerCase().replace(/\s+/g, '-')}`}>
                            {stat.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Manage {card.title.toLowerCase()}</p>
                  )}
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Site Settings - Login Image */}
      <div className="mt-8">
        <Card>
          <CardHeader>
            <CardTitle className="font-medieval text-secondary">Login Page Image</CardTitle>
            <CardDescription>
              Configure the header image displayed on the login page. Recommended size: <strong>448px wide</strong> (matches login card width).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-6">
              <div className="flex-shrink-0">
                <p className="text-sm text-muted-foreground mb-2">Current Image:</p>
                <div className="w-[224px] border border-border rounded-lg overflow-hidden bg-muted">
                  {loginImageSetting?.value ? (
                    <img 
                      src={getDisplayUrl(loginImageSetting.value)} 
                      alt="Current login image" 
                      className="w-full h-auto object-cover"
                    />
                  ) : (
                    <div className="h-24 flex items-center justify-center text-muted-foreground text-sm">
                      No image set (using default)
                    </div>
                  )}
                </div>
              </div>
              <div className="flex-1">
                <p className="text-sm text-muted-foreground mb-2">Change Image:</p>
                <ImageSelector
                  value={loginImageSetting?.value || ""}
                  onChange={(imageData) => {
                    updateLoginImageMutation.mutate(imageData);
                  }}
                  label="Select Login Image"
                  allowUpload={true}
                  useImageRef={true}
                />
                <p className="text-xs text-muted-foreground mt-2">
                  For best results, use a landscape image 448px wide. The image will scale to fit the login card.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Design Exercises */}
      <div className="mt-8">
        <Card>
          <CardHeader>
            <CardTitle className="font-medieval text-secondary flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Design Exercises
            </CardTitle>
            <CardDescription>
              Game design documents and strategic analysis for Fantasy Fantasy's systems and progression.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-lg border border-border group">
                <div className="flex-shrink-0 h-10 w-10 rounded-md bg-secondary/10 flex items-center justify-center">
                  <Download className="h-5 w-5 text-secondary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">Idle Game Cohesion Design</p>
                  <p className="text-xs text-muted-foreground">
                    How all systems weave together into a compelling idle game — power curves, crafting web, economy, social fabric, and implementation priorities.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href="/design-exercises/idle-game-cohesion-design.md"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs px-2 py-1 rounded border border-border hover:bg-accent transition-colors"
                  >
                    View
                  </a>
                  <a
                    href="/design-exercises/idle-game-cohesion-design.md"
                    download="Fantasy_Fantasy_Idle_Game_Cohesion_Design.md"
                    className="text-xs px-2 py-1 rounded border border-border hover:bg-accent transition-colors"
                  >
                    Download
                  </a>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-lg border border-border group">
                <div className="flex-shrink-0 h-10 w-10 rounded-md bg-secondary/10 flex items-center justify-center">
                  <Download className="h-5 w-5 text-secondary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">Systems Audit & Strategic Recommendations</p>
                  <p className="text-xs text-muted-foreground">
                    Full design analysis — power curves (CPR/TPR), discovery flows, social/faction mechanics, healthy competition, and daily engagement loops.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href="/design-exercises/Fantasy_Fantasy_Design_Recos_Feb2026.md"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs px-2 py-1 rounded border border-border hover:bg-accent transition-colors"
                  >
                    View
                  </a>
                  <a
                    href="/design-exercises/Fantasy_Fantasy_Design_Recos_Feb2026.md"
                    download="Fantasy_Fantasy_Design_Recos_Feb2026.md"
                    className="text-xs px-2 py-1 rounded border border-border hover:bg-accent transition-colors"
                  >
                    Download
                  </a>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AdminSidebar />
        <main className="flex-1 overflow-auto">
          <Switch>
            <Route path="/admin/pool/config" component={AdminPoolConfig} />
            <Route path="/admin/pool/fish" component={AdminPoolFish} />
            <Route path="/admin/pool/rods" component={AdminPoolRods} />
            <Route path="/admin/pool/baits" component={AdminPoolBaits} />
            <Route path="/admin/pool/gear" component={AdminPoolGear} />
            <Route path="/admin/pool/quests" component={AdminPoolQuests} />
            <Route path="/admin/levels" component={AdminLevels} />
            <Route path="/admin/gear" component={AdminGear} />
            <Route path="/admin/recipes" component={AdminRecipes} />
            <Route path="/admin/crafting" component={AdminCrafting} />
            <Route path="/admin/crafting-materials" component={AdminCraftingMaterials} />
            <Route path="/admin/treasure" component={AdminTreasure} />
            <Route path="/admin/treasure-analytics" component={AdminTreasureAnalytics} />
            <Route path="/admin/rewards" component={AdminRewards} />
            <Route path="/admin/loot-tables" component={LootTablesPage} />
            <Route path="/admin/rewards-management" component={RewardsPage} />
            <Route path="/admin/classes" component={AdminClasses} />
            <Route path="/admin/positions" component={AdminPositions} />
            <Route path="/admin/images" component={ImagesPage} />
            <Route path="/admin/scoring" component={ScoringPage} />
            <Route path="/admin/scenarios" component={ScenariosPage} />
            <Route path="/admin/projections" component={AdminProjections} />
            <Route path="/admin/scenario-battle-config" component={AdminScenarioBattleConfig} />
            <Route path="/admin/seasons" component={AdminSeasons} />
            <Route path="/admin/execution-history" component={AdminExecutionHistory} />
            <Route path="/admin/campaigns" component={AdminCampaigns} />
            <Route path="/admin/locations" component={AdminLocations} />
            <Route path="/admin/quests" component={AdminQuests} />
            <Route path="/admin/encounters" component={AdminEncounters} />
            <Route path="/admin/dialogues" component={AdminDialogues} />
            <Route path="/admin/achievements" component={AdminAchievements} />
            <Route path="/admin/map-settings" component={AdminMapSettings} />
            <Route path="/admin/npcs" component={AdminNpcs} />
            <Route path="/admin/rpg-quests" component={AdminRpgQuests} />
            <Route path="/admin/explore-branches" component={AdminExploreBranches} />
            <Route path="/admin/rpg-images" component={AdminRpgImages} />
            <Route path="/admin/tavern-analytics" component={AdminTavernAnalytics} />
            <Route path="/admin/performance" component={AdminPerformance} />
            <Route path="/admin/embers-config" component={AdminEmbersConfig} />
            <Route path="/admin/chase-config" component={AdminChaseConfig} />
            <Route path="/admin/all-gear" component={AdminAllGear} />
            <Route path="/admin/stronghold-config" component={StrongholdConfigPage} />
            <Route path="/admin/stronghold" component={AdminStrongholdPage} />
            <Route path="/admin/world-events" component={WorldEventsPage} />
            <Route path="/admin/world-map" component={WorldMapPage} />
            <Route path="/admin/character-events" component={AdminCharacterEvents} />
            <Route path="/admin/battles" component={AdminBattles} />
            <Route path="/admin/battle-tester" component={BattleTester} />
            <Route path="/admin/mission-config" component={AdminMissionConfig} />
            <Route path="/admin/breeding" component={BreedingPage} />
            <Route path="/admin/games" component={GamesPage} />
            <Route path="/admin/platform-achievements" component={AdminPlatformAchievements} />
            <Route path="/admin/tower" component={AdminTowerPage} />
            <Route path="/admin/share" component={AdminShare} />
            <Route path="/admin/chat" component={AdminChat} />
            <Route path="/admin/duels" component={AdminDuels} />
            <Route path="/admin/shoppe" component={AdminShoppe} />
            <Route path="/admin/notifications" component={AdminNotifications} />
            <Route path="/admin" component={AdminDashboard} />
          </Switch>
        </main>
      </div>
    </SidebarProvider>
  );
}
