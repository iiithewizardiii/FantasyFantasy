import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Crown, Users, Trophy, Calendar } from "lucide-react";
import { useAuth } from "@/lib/auth";
import type { Season } from "@shared/schema";

export default function LeaderboardsPage() {
  const { user } = useAuth();

  const { data: activeSeason } = useQuery<Season | null>({
    queryKey: ['/api/seasons/active'],
    staleTime: 30000,
  });

  const playerLeaderboardUrl = activeSeason?.id 
    ? `/api/seasons/${activeSeason.id}/leaderboard/players` 
    : null;
  const { data: playerLeaderboard = [], isLoading: playerLeaderboardLoading } = useQuery<Array<{
    playerId: number;
    totalPoints: number;
    username: string;
    factionId?: number;
  }>>({
    queryKey: [playerLeaderboardUrl],
    enabled: !!playerLeaderboardUrl,
    staleTime: 1000 * 60,
  });

  const factionLeaderboardUrl = activeSeason?.id 
    ? `/api/seasons/${activeSeason.id}/leaderboard/factions` 
    : null;
  const { data: factionLeaderboard = [], isLoading: factionLeaderboardLoading } = useQuery<Array<{
    factionId: number;
    totalPoints: number;
    name: string;
    description: string;
  }>>({
    queryKey: [factionLeaderboardUrl],
    enabled: !!factionLeaderboardUrl,
    staleTime: 1000 * 60,
  });

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-medieval text-primary" data-testid="text-leaderboards-title">Leaderboards</h1>
            <p className="text-muted-foreground mt-1">
              See who's leading the competition this season
            </p>
          </div>
          {activeSeason && (
            <div className="flex items-center gap-2 bg-muted/50 px-4 py-2 rounded-lg">
              <Calendar className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium" data-testid="text-active-season">
                {activeSeason.name}
              </span>
            </div>
          )}
        </div>

        {!activeSeason ? (
          <Card className="border-dashed" data-testid="card-no-active-season">
            <CardContent className="py-12 text-center">
              <Trophy className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
              <h2 className="text-xl font-semibold mb-2">No Active Season</h2>
              <p className="text-muted-foreground">
                Leaderboards will appear when a season is active. Check back soon!
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid lg:grid-cols-2 gap-6">
            <Card data-testid="card-player-leaderboard">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Crown className="h-6 w-6 text-yellow-600" />
                  <CardTitle className="text-xl">Player Leaderboard</CardTitle>
                </div>
                <CardDescription>
                  Top players competing in {activeSeason.name}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {playerLeaderboardLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3, 4, 5].map(i => (
                      <div key={i} className="h-12 bg-muted/50 rounded animate-pulse" />
                    ))}
                  </div>
                ) : playerLeaderboard.length === 0 ? (
                  <div className="py-8 text-center">
                    <Trophy className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                    <p className="text-muted-foreground">No scores yet this season</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {playerLeaderboard.map((player, index) => (
                      <div 
                        key={player.playerId} 
                        className={`flex items-center justify-between px-4 py-3 rounded-lg transition-colors ${
                          player.playerId === user?.id 
                            ? 'bg-yellow-600/20 border border-yellow-600/40' 
                            : 'bg-muted/50 hover:bg-muted'
                        }`}
                        data-testid={`row-player-rank-${index + 1}`}
                      >
                        <div className="flex items-center gap-3">
                          <span className={`w-8 h-8 flex items-center justify-center rounded-full font-bold text-sm ${
                            index === 0 ? 'bg-yellow-500 text-yellow-950' :
                            index === 1 ? 'bg-gray-300 text-gray-800' :
                            index === 2 ? 'bg-amber-600 text-amber-950' :
                            'bg-muted-foreground/20 text-muted-foreground'
                          }`}>
                            {index + 1}
                          </span>
                          <div>
                            <span className="font-medium">{player.username}</span>
                            {player.playerId === user?.id && (
                              <span className="ml-2 text-xs text-yellow-600">(You)</span>
                            )}
                          </div>
                        </div>
                        <span className="font-bold text-lg">{player.totalPoints} <span className="text-sm font-normal text-muted-foreground">pts</span></span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card data-testid="card-faction-leaderboard">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Users className="h-6 w-6 text-blue-600" />
                  <CardTitle className="text-xl">Faction Leaderboard</CardTitle>
                </div>
                <CardDescription>
                  Top factions competing in {activeSeason.name}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {factionLeaderboardLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3, 4, 5].map(i => (
                      <div key={i} className="h-12 bg-muted/50 rounded animate-pulse" />
                    ))}
                  </div>
                ) : factionLeaderboard.length === 0 ? (
                  <div className="py-8 text-center">
                    <Users className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                    <p className="text-muted-foreground">No faction scores yet this season</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {factionLeaderboard.map((faction, index) => {
                      const userFaction = user?.factionId === faction.factionId;
                      return (
                        <div 
                          key={faction.factionId} 
                          className={`flex items-center justify-between px-4 py-3 rounded-lg transition-colors ${
                            userFaction 
                              ? 'bg-blue-600/20 border border-blue-600/40' 
                              : 'bg-muted/50 hover:bg-muted'
                          }`}
                          data-testid={`row-faction-rank-${index + 1}`}
                        >
                          <div className="flex items-center gap-3">
                            <span className={`w-8 h-8 flex items-center justify-center rounded-full font-bold text-sm ${
                              index === 0 ? 'bg-yellow-500 text-yellow-950' :
                              index === 1 ? 'bg-gray-300 text-gray-800' :
                              index === 2 ? 'bg-amber-600 text-amber-950' :
                              'bg-muted-foreground/20 text-muted-foreground'
                            }`}>
                              {index + 1}
                            </span>
                            <div>
                              <span className="font-medium">{faction.name}</span>
                              {userFaction && (
                                <span className="ml-2 text-xs text-blue-600">(Your faction)</span>
                              )}
                            </div>
                          </div>
                          <span className="font-bold text-lg">{faction.totalPoints} <span className="text-sm font-normal text-muted-foreground">pts</span></span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
}
