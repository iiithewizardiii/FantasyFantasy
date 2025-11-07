import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { Flame, Coins, User, Sparkles, Settings } from "lucide-react";
import type { AuthUser, Image } from "@shared/schema";

export default function TavernGamesPage() {
  const { isAdmin } = useAuth();

  // Use authenticated user for gold balance
  const { data: currentUser, isLoading: loadingUser } = useQuery<AuthUser>({
    queryKey: ["/api/auth/session"],
  });

  // Fetch header image from database
  const { data: images } = useQuery<Image[]>({
    queryKey: ["/api/images"],
  });

  const tavernHeaderImage = images?.find(img => img.name === "Tavern Games Header")?.imageData;

  if (loadingUser) {
    return (
      <div className="container mx-auto p-6">
        <div className="mb-6">
          <Skeleton className="h-12 w-64 mb-2" />
          <Skeleton className="h-6 w-96" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array(2).fill(0).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-32 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-primary mb-2">Tavern Games</h1>
          <p className="text-muted-foreground">Test your luck and skill with these tavern favorites</p>
        </div>
        <div className="flex items-start gap-4">
          {isAdmin && (
            <Link href="/admin">
              <Button variant="outline" data-testid="button-cms-admin">
                <Settings className="h-4 w-4 mr-2" />
                CMS Admin
              </Button>
            </Link>
          )}
          <div className="text-right">
            <div className="flex items-center gap-2 mb-2">
              <User className="h-5 w-5" />
              <span className="font-semibold" data-testid="text-current-username">
                {currentUser?.username}
              </span>
            </div>
            <div className="flex items-center gap-2 justify-end">
              <Coins className="h-6 w-6 text-yellow-500" />
              <span className="text-3xl font-bold" data-testid="text-current-gold">
                {currentUser?.gold}
              </span>
              <span className="text-muted-foreground">gold</span>
            </div>
          </div>
        </div>
      </div>

      {/* Header Image */}
      {tavernHeaderImage && (
        <div className="mb-6 rounded-lg overflow-hidden">
          <img 
            src={tavernHeaderImage} 
            alt="Tavern Games Header" 
            className="w-full h-auto object-cover"
            data-testid="img-tavern-header"
          />
        </div>
      )}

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

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-purple-500" />
              Chase
            </CardTitle>
            <CardDescription>
              A high-fantasy dice game where you track and capture a cunning dragon using magical runes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/tavern-games/chase">
              <Button className="w-full" data-testid="button-play-chase">
                Play Chase
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
