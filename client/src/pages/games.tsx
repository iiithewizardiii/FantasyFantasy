import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Gamepad2 } from "lucide-react";
import { Link } from "wouter";

export default function GamesPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-medieval text-primary">Games</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gamepad2 className="h-5 w-5 text-secondary" />
            Select a Game
          </CardTitle>
          <CardDescription>
            Choose from available game modes
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link href="/stronghold">
              <Button 
                variant="outline" 
                size="lg" 
                className="h-24 w-full text-lg font-medieval"
                data-testid="button-stronghold"
              >
                Stronghold
              </Button>
            </Link>
            
            <Link href="/rpg-page">
              <Button 
                variant="outline" 
                size="lg" 
                className="h-24 w-full text-lg font-medieval"
                data-testid="button-rpg"
              >
                RPG
              </Button>
            </Link>
            
            <Link href="/ai-rpg">
              <Button 
                variant="outline" 
                size="lg" 
                className="h-24 w-full text-lg font-medieval"
                data-testid="button-ai-rpg"
              >
                AI RPG
              </Button>
            </Link>

            <Link href="/tavern-games">
              <Button 
                variant="outline" 
                size="lg" 
                className="h-24 w-full text-lg font-medieval"
                data-testid="button-tavern-games"
              >
                Tavern Games
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-primary/5 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gamepad2 className="h-5 w-5 text-primary" />
            Content Management
          </CardTitle>
          <CardDescription>
            Manage game content and campaigns
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/admin">
            <Button 
              variant="default" 
              size="lg" 
              className="w-full text-lg font-medieval"
              data-testid="button-admin"
            >
              CMS Admin
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
