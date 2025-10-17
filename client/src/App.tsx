import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/Layout";
import NotFound from "@/pages/not-found";
import HomePage from "@/pages/home";
import CharactersPage from "@/pages/characters";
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
import RewardsPage from "@/pages/rewards";
import RewardEditorPage from "@/pages/reward-editor";
import LootTablesPage from "@/pages/loot-tables";
import LootTableEditorPage from "@/pages/loot-table-editor";
import RulesPage from "@/pages/rules";
import SettingsPage from "@/pages/settings";
import ImagesPage from "@/pages/images";
import GamesPage from "@/pages/games";
import AiRpgPage from "@/pages/ai-rpg";
import TavernGamesPage from "@/pages/tavern-games";
import EmbersPage from "@/pages/embers";
import ChasePage from "@/pages/chase";
import AdminPage from "@/pages/admin";

function Router() {
  return (
    <Switch>
      <Route path="/admin/:rest*" component={AdminPage} />
      <Route path="/admin" component={AdminPage} />
      <Layout>
        <Switch>
          <Route path="/" component={HomePage} />
          <Route path="/characters" component={CharactersPage} />
          <Route path="/characters/new" component={CharacterEditorPage} />
          <Route path="/characters/:id" component={CharacterEditorPage} />
          <Route path="/abilities" component={AbilitiesPage} />
          <Route path="/abilities/new" component={AbilityEditorPage} />
          <Route path="/abilities/:id" component={AbilityEditorPage} />
          <Route path="/traits" component={TraitsPage} />
          <Route path="/traits/new" component={TraitEditorPage} />
          <Route path="/traits/:id" component={TraitEditorPage} />
          <Route path="/factions" component={FactionsPage} />
          <Route path="/factions/new" component={FactionEditorPage} />
          <Route path="/factions/:id" component={FactionEditorPage} />
          <Route path="/gear" component={GearPage} />
          <Route path="/breeding" component={BreedingPage} />
          <Route path="/npcs" component={NpcsPage} />
          <Route path="/npc-editor" component={NpcEditorPage} />
          <Route path="/npc-editor/:id" component={NpcEditorPage} />
          <Route path="/rewards" component={RewardsPage} />
          <Route path="/reward-editor" component={RewardEditorPage} />
          <Route path="/reward-editor/:id" component={RewardEditorPage} />
          <Route path="/loot-tables" component={LootTablesPage} />
          <Route path="/loot-table-editor" component={LootTableEditorPage} />
          <Route path="/loot-table-editor/:id" component={LootTableEditorPage} />
          <Route path="/rules" component={RulesPage} />
          <Route path="/games" component={GamesPage} />
          <Route path="/ai-rpg" component={AiRpgPage} />
          <Route path="/tavern-games/embers" component={EmbersPage} />
          <Route path="/tavern-games/chase" component={ChasePage} />
          <Route path="/tavern-games" component={TavernGamesPage} />
          <Route path="/settings" component={SettingsPage} />
          <Route path="/images" component={ImagesPage} />
          <Route component={NotFound} />
        </Switch>
      </Layout>
    </Switch>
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
