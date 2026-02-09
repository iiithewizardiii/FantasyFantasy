import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearch } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Crown, Users, Trophy, Calendar, Sword, Shield, Target, Zap, Heart, Sparkles, Map, Building2, Package, Fish } from "lucide-react";
import { useAuth } from "@/lib/auth";
import type { Season } from "@shared/schema";
import CharacterPreviewModal from "@/components/character/CharacterPreviewModal";

type PlayerLeaderboardType = 'season' | 'missions' | 'tower' | 'influence' | 'duels' | 'fishing';

const POSITION_FILTERS = [
  { slug: null, label: "All", icon: Users },
  { slug: "leader", label: "Leader", icon: Crown },
  { slug: "tank", label: "Tank", icon: Shield },
  { slug: "striker", label: "Striker", icon: Sword },
  { slug: "slinger", label: "Slinger", icon: Target },
  { slug: "support", label: "Support", icon: Heart },
  { slug: "optional", label: "Optional", icon: Sparkles },
] as const;

export default function LeaderboardsPage() {
  const { user } = useAuth();
  const searchString = useSearch();
  const [positionFilter, setPositionFilter] = useState<string | null>(null);
  const [playerLeaderboardType, setPlayerLeaderboardType] = useState<PlayerLeaderboardType>('season');
  const [selectedCharacterId, setSelectedCharacterId] = useState<number | null>(null);
  
  const urlParams = new URLSearchParams(searchString);
  const tabFromUrl = urlParams.get("tab");
  const validTabs = ["character", "player", "faction", "gear"];
  const initialTab = tabFromUrl && validTabs.includes(tabFromUrl) ? tabFromUrl : "character";
  const [activeTab, setActiveTab] = useState(initialTab);
  
  useEffect(() => {
    if (tabFromUrl && validTabs.includes(tabFromUrl)) {
      setActiveTab(tabFromUrl);
    }
  }, [tabFromUrl]);

  const { data: activeSeason } = useQuery<Season | null>({
    queryKey: ['/api/seasons/active'],
    staleTime: 30000,
  });

  const characterLeaderboardUrl = activeSeason?.id 
    ? `/api/seasons/${activeSeason.id}/leaderboard/characters${positionFilter ? `?position=${positionFilter}` : ''}` 
    : null;
  const { data: characterLeaderboard = [], isLoading: characterLeaderboardLoading } = useQuery<Array<{
    characterId: number;
    totalPoints: number;
    name: string;
    portrait: string;
    class: string;
    faction: string;
  }>>({
    queryKey: [characterLeaderboardUrl],
    enabled: !!characterLeaderboardUrl,
    staleTime: 1000 * 60,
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

  const { data: missionsLeaderboard = [], isLoading: missionsLeaderboardLoading } = useQuery<Array<{
    playerId: number;
    totalChecksPassed: number;
    username: string;
  }>>({
    queryKey: ['/api/leaderboard/missions'],
    enabled: playerLeaderboardType === 'missions',
    staleTime: 1000 * 60,
  });

  const { data: towerLeaderboard = [], isLoading: towerLeaderboardLoading } = useQuery<Array<{
    playerId: number;
    maxLevel: number;
    moves: number;
    username: string;
  }>>({
    queryKey: ['/api/leaderboard/tower'],
    enabled: playerLeaderboardType === 'tower',
    staleTime: 1000 * 60,
  });

  const { data: influenceLeaderboard = [], isLoading: influenceLeaderboardLoading } = useQuery<Array<{
    playerId: number;
    username: string;
    influence: number;
  }>>({
    queryKey: ['/api/leaderboard/influence'],
    enabled: playerLeaderboardType === 'influence',
    staleTime: 1000 * 60,
  });

  const { data: duelsLeaderboard = [], isLoading: duelsLeaderboardLoading } = useQuery<Array<{
    userId: number;
    username: string;
    duelsPlayed: number;
    duelsWon: number;
    duelsLost: number;
    winRate: number;
  }>>({
    queryKey: ['/api/duels/leaderboard'],
    enabled: playerLeaderboardType === 'duels',
    staleTime: 1000 * 60,
  });

  const { data: fishingLeaderboard = [], isLoading: fishingLeaderboardLoading } = useQuery<Array<{
    id: number;
    username: string;
    level: number;
    totalXpEarned: number;
    totalGoldEarned: number;
    totalCasts: number;
  }>>({
    queryKey: ['/api/pool/leaderboard'],
    enabled: playerLeaderboardType === 'fishing',
    staleTime: 1000 * 60,
  });

  const { data: gearLeaderboard = [], isLoading: gearLeaderboardLoading } = useQuery<Array<{
    userId: number;
    username: string;
    totalGear: number;
    portrait: string | null;
  }>>({
    queryKey: ['/api/gear-leaderboard'],
    enabled: activeTab === 'gear',
    staleTime: 1000 * 60,
  });

  return (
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
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4 mb-6">
              <TabsTrigger value="character" className="flex items-center gap-2" data-testid="tab-character">
                <Sword className="h-4 w-4" />
                Character
              </TabsTrigger>
              <TabsTrigger value="player" className="flex items-center gap-2" data-testid="tab-player">
                <Crown className="h-4 w-4" />
                Player
              </TabsTrigger>
              <TabsTrigger value="faction" className="flex items-center gap-2" data-testid="tab-faction">
                <Users className="h-4 w-4" />
                Faction
              </TabsTrigger>
              <TabsTrigger value="gear" className="flex items-center gap-2" data-testid="tab-gear">
                <Package className="h-4 w-4" />
                Gear
              </TabsTrigger>
            </TabsList>

            <TabsContent value="character">
              <Card data-testid="card-character-leaderboard">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sword className="h-6 w-6 text-purple-600" />
                      <CardTitle className="text-xl">Character Leaderboard</CardTitle>
                    </div>
                  </div>
                  <CardDescription>
                    Top performing characters in {activeSeason.name}
                  </CardDescription>
                  {/* Position Filter Buttons */}
                  <div className="flex flex-wrap gap-2 mt-4">
                    {POSITION_FILTERS.map(({ slug, label, icon: Icon }) => (
                      <Button
                        key={slug ?? "all"}
                        variant={positionFilter === slug ? "default" : "outline"}
                        size="sm"
                        onClick={() => setPositionFilter(slug)}
                        className="flex items-center gap-1.5"
                        data-testid={`filter-position-${slug ?? "all"}`}
                      >
                        <Icon className="h-4 w-4" />
                        {label}
                      </Button>
                    ))}
                  </div>
                </CardHeader>
                <CardContent>
                  {characterLeaderboardLoading ? (
                    <div className="space-y-3">
                      {[1, 2, 3, 4, 5].map(i => (
                        <div key={i} className="h-14 bg-muted/50 rounded animate-pulse" />
                      ))}
                    </div>
                  ) : characterLeaderboard.length === 0 ? (
                    <div className="py-8 text-center">
                      <Sword className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                      <p className="text-muted-foreground">No character scores yet this season</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {characterLeaderboard.map((character, index) => (
                        <div 
                          key={character.characterId} 
                          className="flex items-center justify-between px-4 py-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                          data-testid={`row-character-rank-${index + 1}`}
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
                            {character.portrait ? (
                              <img 
                                src={character.portrait} 
                                alt={character.name}
                                className="w-10 h-10 rounded-full object-cover border-2 border-primary/20"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                                <Sword className="h-5 w-5 text-primary/60" />
                              </div>
                            )}
                            <div>
                              <button 
                                onClick={() => setSelectedCharacterId(character.characterId)}
                                className="font-medium hover:text-primary transition-colors text-left"
                              >
                                {character.name}
                              </button>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                {character.class && <span>{character.class}</span>}
                                {character.class && character.faction && <span>•</span>}
                                {character.faction && <span>{character.faction}</span>}
                              </div>
                            </div>
                          </div>
                          <span className="font-bold text-lg">{character.totalPoints} <span className="text-sm font-normal text-muted-foreground">pts</span></span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="player">
              <Card data-testid="card-player-leaderboard">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Crown className="h-6 w-6 text-yellow-600" />
                    <CardTitle className="text-xl">Player Leaderboard</CardTitle>
                  </div>
                  <CardDescription>
                    Top players competing in {activeSeason.name}
                  </CardDescription>
                  <div className="flex gap-2 mt-3">
                    <Button
                      variant={playerLeaderboardType === 'season' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setPlayerLeaderboardType('season')}
                    >
                      <Trophy className="h-4 w-4 mr-1" />
                      Season
                    </Button>
                    <Button
                      variant={playerLeaderboardType === 'missions' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setPlayerLeaderboardType('missions')}
                    >
                      <Map className="h-4 w-4 mr-1" />
                      Missions
                    </Button>
                    <Button
                      variant={playerLeaderboardType === 'tower' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setPlayerLeaderboardType('tower')}
                    >
                      <Building2 className="h-4 w-4 mr-1" />
                      Tower
                    </Button>
                    <Button
                      variant={playerLeaderboardType === 'influence' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setPlayerLeaderboardType('influence')}
                    >
                      <Zap className="h-4 w-4 mr-1" />
                      Influence
                    </Button>
                    <Button
                      variant={playerLeaderboardType === 'duels' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setPlayerLeaderboardType('duels')}
                    >
                      <Sword className="h-4 w-4 mr-1" />
                      Duels
                    </Button>
                    <Button
                      variant={playerLeaderboardType === 'fishing' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setPlayerLeaderboardType('fishing')}
                    >
                      <Fish className="h-4 w-4 mr-1" />
                      Fishing
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {playerLeaderboardType === 'season' && (
                    <>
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
                    </>
                  )}

                  {playerLeaderboardType === 'missions' && (
                    <>
                      {missionsLeaderboardLoading ? (
                        <div className="space-y-3">
                          {[1, 2, 3, 4, 5].map(i => (
                            <div key={i} className="h-12 bg-muted/50 rounded animate-pulse" />
                          ))}
                        </div>
                      ) : missionsLeaderboard.length === 0 ? (
                        <div className="py-8 text-center">
                          <Map className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                          <p className="text-muted-foreground">No successful mission recalls yet</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {missionsLeaderboard.map((player, index) => (
                            <div 
                              key={player.playerId} 
                              className={`flex items-center justify-between px-4 py-3 rounded-lg transition-colors ${
                                player.playerId === user?.id 
                                  ? 'bg-yellow-600/20 border border-yellow-600/40' 
                                  : 'bg-muted/50 hover:bg-muted'
                              }`}
                              data-testid={`row-missions-rank-${index + 1}`}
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
                              <span className="font-bold text-lg">{player.totalChecksPassed} <span className="text-sm font-normal text-muted-foreground">checks</span></span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}

                  {playerLeaderboardType === 'tower' && (
                    <>
                      {towerLeaderboardLoading ? (
                        <div className="space-y-3">
                          {[1, 2, 3, 4, 5].map(i => (
                            <div key={i} className="h-12 bg-muted/50 rounded animate-pulse" />
                          ))}
                        </div>
                      ) : towerLeaderboard.length === 0 ? (
                        <div className="py-8 text-center">
                          <Building2 className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                          <p className="text-muted-foreground">No successful tower runs yet</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {towerLeaderboard.map((player, index) => (
                            <div 
                              key={player.playerId} 
                              className={`flex items-center justify-between px-4 py-3 rounded-lg transition-colors ${
                                player.playerId === user?.id 
                                  ? 'bg-yellow-600/20 border border-yellow-600/40' 
                                  : 'bg-muted/50 hover:bg-muted'
                              }`}
                              data-testid={`row-tower-rank-${index + 1}`}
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
                              <div className="text-right">
                                <span className="font-bold text-lg">Level {player.maxLevel}</span>
                                <div className="text-xs text-muted-foreground">{player.moves} moves</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}

                  {playerLeaderboardType === 'influence' && (
                    <>
                      {influenceLeaderboardLoading ? (
                        <div className="space-y-3">
                          {[1, 2, 3, 4, 5].map(i => (
                            <div key={i} className="h-12 bg-muted/50 rounded animate-pulse" />
                          ))}
                        </div>
                      ) : influenceLeaderboard.length === 0 ? (
                        <div className="py-8 text-center">
                          <Zap className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                          <p className="text-muted-foreground">No players have earned influence yet</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {influenceLeaderboard.map((player, index) => (
                            <div 
                              key={player.playerId} 
                              className={`flex items-center justify-between px-4 py-3 rounded-lg transition-colors ${
                                player.playerId === user?.id 
                                  ? 'bg-yellow-600/20 border border-yellow-600/40' 
                                  : 'bg-muted/50 hover:bg-muted'
                              }`}
                              data-testid={`row-influence-rank-${index + 1}`}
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
                              <span className="font-bold text-lg">{player.influence} <span className="text-sm font-normal text-muted-foreground">influence</span></span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}

                  {playerLeaderboardType === 'duels' && (
                    <>
                      {duelsLeaderboardLoading ? (
                        <div className="space-y-3">
                          {[1, 2, 3, 4, 5].map(i => (
                            <div key={i} className="h-12 bg-muted/50 rounded animate-pulse" />
                          ))}
                        </div>
                      ) : duelsLeaderboard.length === 0 ? (
                        <div className="py-8 text-center">
                          <Sword className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                          <p className="text-muted-foreground">No duels have been completed yet</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {duelsLeaderboard.map((player, index) => (
                            <div 
                              key={player.userId} 
                              className={`flex items-center justify-between px-4 py-3 rounded-lg transition-colors ${
                                player.userId === user?.id 
                                  ? 'bg-yellow-600/20 border border-yellow-600/40' 
                                  : 'bg-muted/50 hover:bg-muted'
                              }`}
                              data-testid={`row-duels-rank-${index + 1}`}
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
                                  {player.userId === user?.id && (
                                    <span className="ml-2 text-xs text-yellow-600">(You)</span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-4">
                                <span className="text-sm text-muted-foreground">
                                  {player.duelsWon}W - {player.duelsLost}L
                                </span>
                                <span className="font-bold text-lg">{player.winRate}%</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}

                  {playerLeaderboardType === 'fishing' && (
                    <>
                      {fishingLeaderboardLoading ? (
                        <div className="space-y-3">
                          {[1, 2, 3, 4, 5].map(i => (
                            <div key={i} className="h-12 bg-muted/50 rounded animate-pulse" />
                          ))}
                        </div>
                      ) : fishingLeaderboard.length === 0 ? (
                        <div className="py-8 text-center">
                          <Fish className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                          <p className="text-muted-foreground">No anglers have cast yet</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {fishingLeaderboard.map((player, index) => (
                            <div 
                              key={player.id} 
                              className={`flex items-center justify-between px-4 py-3 rounded-lg transition-colors ${
                                player.id === user?.id 
                                  ? 'bg-yellow-600/20 border border-yellow-600/40' 
                                  : 'bg-muted/50 hover:bg-muted'
                              }`}
                              data-testid={`row-fishing-rank-${index + 1}`}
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
                                  <span className="text-xs text-muted-foreground ml-2">Lv.{player.level}</span>
                                  {player.id === user?.id && (
                                    <span className="ml-2 text-xs text-yellow-600">(You)</span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-4">
                                <span className="text-sm text-muted-foreground">{player.totalCasts} casts</span>
                                <span className="font-bold text-lg text-yellow-500">{player.totalGoldEarned}g</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="faction">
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
            </TabsContent>

            <TabsContent value="gear">
              <Card data-testid="card-gear-leaderboard">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Package className="h-6 w-6 text-amber-500" />
                    <CardTitle className="text-xl">Gear Collection Leaderboard</CardTitle>
                  </div>
                  <CardDescription>
                    Total gear collected by players (including forged, deleted, and dropped items)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {gearLeaderboardLoading ? (
                    <div className="space-y-3">
                      {[1, 2, 3, 4, 5].map(i => (
                        <div key={i} className="h-14 bg-muted/50 rounded animate-pulse" />
                      ))}
                    </div>
                  ) : gearLeaderboard.length === 0 ? (
                    <div className="py-8 text-center">
                      <Package className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                      <p className="text-muted-foreground">No gear collected yet</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {gearLeaderboard.map((player, index) => (
                        <div 
                          key={player.userId} 
                          className={`flex items-center justify-between px-4 py-3 rounded-lg transition-colors ${
                            player.userId === user?.id 
                              ? 'bg-amber-600/20 border border-amber-600/40' 
                              : 'bg-muted/50 hover:bg-muted'
                          }`}
                          data-testid={`row-gear-rank-${index + 1}`}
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
                            {player.portrait ? (
                              <img 
                                src={player.portrait} 
                                alt={player.username} 
                                className="w-10 h-10 rounded-full object-cover border-2 border-amber-600/30"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                                <Users className="h-5 w-5 text-muted-foreground" />
                              </div>
                            )}
                            <div>
                              <span className="font-medium">{player.username}</span>
                              {player.userId === user?.id && (
                                <span className="ml-2 text-xs text-amber-600">(You)</span>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="font-bold text-lg">{player.totalGear}</span>
                            <span className="text-sm font-normal text-muted-foreground ml-1">items</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}

      <CharacterPreviewModal
        characterId={selectedCharacterId}
        isOpen={selectedCharacterId !== null}
        onClose={() => setSelectedCharacterId(null)}
      />
    </div>
  );
}
