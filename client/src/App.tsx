import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/Layout";
import { useAuth } from "@/lib/auth";
import NotFound from "@/pages/not-found";
import DashboardPage from "@/pages/dashboard";
import AdminDashboardPage from "@/pages/admin-dashboard";
import CharactersAdminPage from "@/pages/characters-admin";
import CharactersListPage from "@/pages/characters-list";
import CharacterEditorPage from "@/pages/character-editor";
import AbilitiesPage from "@/pages/abilities";
import AbilityEditorPage from "@/pages/ability-editor";
import TraitsPage from "@/pages/traits";
import TraitEditorPage from "@/pages/trait-editor";
import FactionsPage from "@/pages/factions";
import FactionEditorPage from "@/pages/faction-editor";
import GearPage from "@/pages/gear";
import BreedingPage from "@/pages/breeding";
import NpcsPage from "@/pages/npcs";
import NpcEditorPage from "@/pages/npc-editor";
import RewardEditorPage from "@/pages/reward-editor";
import LootTableEditorPage from "@/pages/loot-table-editor";
import RulesPage from "@/pages/rules";
import SettingsPage from "@/pages/settings";
import ImagesPage from "@/pages/images";
import UsersPage from "@/pages/users";
import UserAnalyticsPage from "@/pages/user-analytics";
import GamesPage from "@/pages/games";
import RpgPage from "@/pages/rpg-page";
import AiRpgPage from "@/pages/ai-rpg";
import TavernGamesPage from "@/pages/tavern-games";
import EmbersPage from "@/pages/embers";
import ChasePage from "@/pages/chase";
import StrongholdPage from "@/pages/stronghold";
import StrongholdConfigPage from "@/pages/stronghold-config";
import AdminPage from "@/pages/admin";
import LoginPage from "@/pages/login";
import SignupPage from "@/pages/signup";
import ChroniclesPage from "@/pages/chronicles";
import PoolPage from "@/pages/pool";
import CollectionPage from "@/pages/collection";
import ForgePage from "@/pages/forge";
import MissionsPage from "@/pages/missions";
import LeaderboardsPage from "@/pages/leaderboards";
import AchievementsPage from "@/pages/achievements";

function ProtectedRoute({ component: Component, requireAdmin = false }: { component: any; requireAdmin?: boolean }) {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const [location] = useLocation();

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Redirect to="/login" />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-destructive">Access Denied</h1>
          <p className="text-muted-foreground mt-2">You don't have permission to access this page.</p>
        </div>
      </div>
    );
  }

  return <Component />;
}

function Router() {
  const [location] = useLocation();
  
  if (location === "/login") {
    return <LoginPage />;
  }
  
  if (location === "/signup") {
    return <SignupPage />;
  }
  
  if (location === "/admin" || location.startsWith("/admin/")) {
    return <ProtectedRoute component={AdminPage} requireAdmin />;
  }
  
  return (
    <Layout>
      <Switch>
        <Route path="/">
          {() => <ProtectedRoute component={DashboardPage} />}
        </Route>
        <Route path="/dashboard">
          {() => <ProtectedRoute component={DashboardPage} />}
        </Route>
        <Route path="/leaderboards">
          {() => <ProtectedRoute component={LeaderboardsPage} />}
        </Route>
        <Route path="/characters">
          {() => <ProtectedRoute component={CharactersListPage} />}
        </Route>
        <Route path="/admin-dashboard">
          {() => <ProtectedRoute component={AdminDashboardPage} requireAdmin />}
        </Route>
        <Route path="/characters-admin">
          {() => <ProtectedRoute component={CharactersAdminPage} requireAdmin />}
        </Route>
        <Route path="/characters/new">
          {() => <ProtectedRoute component={CharacterEditorPage} />}
        </Route>
        <Route path="/characters/:id">
          {() => <ProtectedRoute component={CharacterEditorPage} />}
        </Route>
        <Route path="/abilities">
          {() => <ProtectedRoute component={AbilitiesPage} requireAdmin />}
        </Route>
        <Route path="/abilities/new">
          {() => <ProtectedRoute component={AbilityEditorPage} requireAdmin />}
        </Route>
        <Route path="/abilities/:id">
          {() => <ProtectedRoute component={AbilityEditorPage} requireAdmin />}
        </Route>
        <Route path="/traits">
          {() => <ProtectedRoute component={TraitsPage} requireAdmin />}
        </Route>
        <Route path="/traits/new">
          {() => <ProtectedRoute component={TraitEditorPage} requireAdmin />}
        </Route>
        <Route path="/traits/:id">
          {() => <ProtectedRoute component={TraitEditorPage} requireAdmin />}
        </Route>
        <Route path="/factions" component={FactionsPage} />
        <Route path="/factions/new" component={FactionEditorPage} />
        <Route path="/factions/:id" component={FactionEditorPage} />
        <Route path="/gear" component={GearPage} />
        <Route path="/breeding" component={BreedingPage} />
        <Route path="/npcs">
          {() => <ProtectedRoute component={NpcsPage} requireAdmin />}
        </Route>
        <Route path="/npc-editor">
          {() => <ProtectedRoute component={NpcEditorPage} requireAdmin />}
        </Route>
        <Route path="/npc-editor/:id">
          {() => <ProtectedRoute component={NpcEditorPage} requireAdmin />}
        </Route>
        <Route path="/reward-editor" component={RewardEditorPage} />
        <Route path="/reward-editor/:id" component={RewardEditorPage} />
        <Route path="/loot-table-editor">
          {() => <ProtectedRoute component={LootTableEditorPage} requireAdmin />}
        </Route>
        <Route path="/loot-table-editor/:id">
          {() => <ProtectedRoute component={LootTableEditorPage} requireAdmin />}
        </Route>
        <Route path="/rules" component={RulesPage} />
        <Route path="/games" component={GamesPage} />
        <Route path="/rpg-page">
          {() => <ProtectedRoute component={RpgPage} />}
        </Route>
        <Route path="/rpg">
          {() => <ProtectedRoute component={RpgPage} />}
        </Route>
        <Route path="/ai-rpg" component={AiRpgPage} />
        <Route path="/tavern-games/embers" component={EmbersPage} />
        <Route path="/tavern-games/chase" component={ChasePage} />
        <Route path="/tavern-games" component={TavernGamesPage} />
        <Route path="/stronghold">
          {() => <ProtectedRoute component={StrongholdPage} />}
        </Route>
        <Route path="/stronghold-config">
          {() => <ProtectedRoute component={StrongholdConfigPage} requireAdmin />}
        </Route>
        <Route path="/missions">
          {() => <ProtectedRoute component={MissionsPage} />}
        </Route>
        <Route path="/pool">
          {() => <ProtectedRoute component={PoolPage} />}
        </Route>
        <Route path="/settings" component={SettingsPage} />
        <Route path="/images">
          {() => <ProtectedRoute component={ImagesPage} requireAdmin />}
        </Route>
        <Route path="/users">
          {() => <ProtectedRoute component={UsersPage} requireAdmin />}
        </Route>
        <Route path="/users/:userId/analytics">
          {() => <ProtectedRoute component={UserAnalyticsPage} requireAdmin />}
        </Route>
        <Route path="/chronicles">
          {() => <ProtectedRoute component={ChroniclesPage} />}
        </Route>
        <Route path="/collection">
          {() => <ProtectedRoute component={CollectionPage} />}
        </Route>
        <Route path="/forge">
          {() => <ProtectedRoute component={ForgePage} />}
        </Route>
        <Route path="/achievements">
          {() => <ProtectedRoute component={AchievementsPage} />}
        </Route>
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
