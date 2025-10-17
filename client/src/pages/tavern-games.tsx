import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Flame } from "lucide-react";

export default function TavernGamesPage() {
  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-4xl font-bold text-primary mb-2">Tavern Games</h1>
        <p className="text-muted-foreground">Test your luck and skill with these tavern favorites</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-orange-500" />
              Embers
            </CardTitle>
            <CardDescription>
              A fantasy card game where you recruit a party to beat the House without exceeding 21
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/tavern-games/embers">
              <Button className="w-full" data-testid="button-play-embers">
                Play Embers
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
