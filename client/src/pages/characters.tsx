import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CharacterList } from "@/components/character/CharacterList";
import { Link } from "wouter";
import type { AuthUser } from "@shared/schema";

export default function CharactersPage() {
  const [activeTab, setActiveTab] = useState("admin");
  
  const { data: user } = useQuery<AuthUser>({
    queryKey: ["/api/auth/session"],
  });

  const isAdmin = user?.role === 'admin';

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-medieval text-secondary">Characters</h1>
        <Link href="/characters/new">
          <Button className="bg-primary text-primary-foreground hover:bg-primary/80 transition">
            <i className="fas fa-plus mr-2"></i> Create Character
          </Button>
        </Link>
      </div>
      
      {isAdmin ? (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2 mb-6">
            <TabsTrigger value="admin" data-testid="tab-admin-characters">Admin Characters</TabsTrigger>
            <TabsTrigger value="player" data-testid="tab-player-characters">Player Characters</TabsTrigger>
          </TabsList>
          <TabsContent value="admin">
            <CharacterList filterByCreator="admin" />
          </TabsContent>
          <TabsContent value="player">
            <CharacterList filterByCreator="player" />
          </TabsContent>
        </Tabs>
      ) : (
        <CharacterList />
      )}
    </div>
  );
}
