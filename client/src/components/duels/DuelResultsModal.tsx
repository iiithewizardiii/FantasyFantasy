import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Trophy, Swords, ChevronDown, ChevronRight, Gift, User } from "lucide-react";
import type { Duel } from "@shared/schema";

interface DuelResultsModalProps {
  duel: Duel;
  isOpen: boolean;
  onClose: () => void;
}

interface BattleResults {
  winningSide: number;
  totalRounds: number;
  rounds: any[];
  characterScores: Record<string, { damage: number; healing: number; kills: number }>;
  matches?: any[];
}

export default function DuelResultsModal({ duel, isOpen, onClose }: DuelResultsModalProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("summary");
  const [expandedRounds, setExpandedRounds] = useState<Set<number>>(new Set());

  const viewResultsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/duels/${duel.id}/view`, {});
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/duels"] });
      queryClient.invalidateQueries({ queryKey: ["/api/duels/pending"] });
    },
    onError: (error: any) => {
      console.error("Error viewing duel:", error);
    },
  });

  useEffect(() => {
    if (isOpen && duel.status === 'completed') {
      viewResultsMutation.mutate();
    }
  }, [isOpen, duel.id]);

  const results = duel.scenarioResults as BattleResults | null;
  const player1Roster = duel.player1Roster as any[];
  const player2Roster = duel.player2Roster as any[];
  const player1Rewards = duel.player1Rewards as { influence: number; lootItems: any[] } | null;
  const player2Rewards = duel.player2Rewards as { influence: number; lootItems: any[] } | null;

  const isPlayer1Winner = duel.winnerId === duel.player1Id;
  const isCurrentUserWinner = duel.winnerId === user?.id;
  const winnerUsername = isPlayer1Winner ? duel.player1Username : duel.player2Username;
  const loserUsername = isPlayer1Winner ? duel.player2Username : duel.player1Username;

  const toggleRound = (roundIndex: number) => {
    setExpandedRounds(prev => {
      const next = new Set(prev);
      if (next.has(roundIndex)) {
        next.delete(roundIndex);
      } else {
        next.add(roundIndex);
      }
      return next;
    });
  };

  const getCharacterDisplayName = (charId: string, charName: string) => {
    const isP1Char = charId?.includes('-1-') || charId?.startsWith('p1_');
    const ownerUsername = isP1Char ? duel.player1Username : duel.player2Username;
    
    const otherRoster = isP1Char ? player2Roster : player1Roster;
    const hasDuplicate = otherRoster?.some((c: any) => c.name === charName);
    
    if (hasDuplicate) {
      return `${charName} (${ownerUsername})`;
    }
    return charName || 'Unknown';
  };
  
  const getCharacterScoreKey = (charId: number, side: number, index: number) => {
    return `character-${charId}-${side}-${index}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Swords className="h-5 w-5" />
            Duel Results
          </DialogTitle>
          <DialogDescription>
            {duel.player1Username} vs {duel.player2Username}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 overflow-hidden flex flex-col">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="summary">Summary</TabsTrigger>
            <TabsTrigger value="battle-log">Battle Log</TabsTrigger>
            <TabsTrigger value="scores">Scores</TabsTrigger>
            <TabsTrigger value="matches">Matches</TabsTrigger>
            <TabsTrigger value="rewards">Rewards</TabsTrigger>
          </TabsList>

          <ScrollArea className="flex-1 mt-4">
            <TabsContent value="summary" className="m-0">
              <div className="space-y-6">
                <Card className={`border-2 ${isCurrentUserWinner ? 'border-green-500' : 'border-red-500'}`}>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-center gap-4">
                      <Trophy className={`h-12 w-12 ${isCurrentUserWinner ? 'text-green-500' : 'text-red-500'}`} />
                      <div className="text-center">
                        <p className="text-2xl font-bold">{winnerUsername}</p>
                        <p className="text-muted-foreground">Winner</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="grid grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base flex items-center gap-2">
                        <User className="h-4 w-4" />
                        {duel.player1Username}
                        {isPlayer1Winner && <Badge variant="default" className="bg-green-500">Winner</Badge>}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {player1Roster.map((char: any) => (
                          <div key={char.id} className="flex items-center gap-2 text-sm">
                            <span className="font-medium">{char.name}</span>
                            <span className="text-muted-foreground">Lv.{char.level} {char.class}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base flex items-center gap-2">
                        <User className="h-4 w-4" />
                        {duel.player2Username}
                        {!isPlayer1Winner && <Badge variant="default" className="bg-green-500">Winner</Badge>}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {player2Roster.map((char: any) => (
                          <div key={char.id} className="flex items-center gap-2 text-sm">
                            <span className="font-medium">{char.name}</span>
                            <span className="text-muted-foreground">Lv.{char.level} {char.class}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {results && (
                  <div className="text-center text-muted-foreground">
                    <p>Battle lasted {results.totalRounds} rounds</p>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="battle-log" className="m-0">
              <div className="space-y-2">
                {results?.rounds?.map((round: any, index: number) => (
                  <Collapsible key={index} open={expandedRounds.has(index)}>
                    <CollapsibleTrigger
                      className="w-full flex items-center justify-between p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors"
                      onClick={() => toggleRound(index)}
                    >
                      <span className="font-semibold">Round {index + 1}</span>
                      {expandedRounds.has(index) ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </CollapsibleTrigger>
                    <CollapsibleContent className="pt-2 pb-4 px-3">
                      <div className="space-y-2 text-sm">
                        {round.actions?.map((action: any, actionIndex: number) => {
                          const attackerName = getCharacterDisplayName(
                            action.attackerId,
                            action.attackerName
                          );
                          const targetName = getCharacterDisplayName(
                            action.defenderId,
                            action.defenderName
                          );
                          
                          return (
                            <div key={actionIndex} className="p-2 bg-background rounded border">
                              <p>
                                <span className="font-medium">{attackerName}</span>
                                {" "}used{" "}
                                <span className="text-primary">{action.abilityUsed || 'Attack'}</span>
                                {" "}on{" "}
                                <span className="font-medium">{targetName}</span>
                                {action.damage > 0 && (
                                  <span className="text-red-500"> (-{action.damage} HP)</span>
                                )}
                                {action.healing > 0 && (
                                  <span className="text-green-500"> (+{action.healing} HP)</span>
                                )}
                                {action.defenderDied && (
                                  <Badge variant="destructive" className="ml-2">KO</Badge>
                                )}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                ))}
                {(!results?.rounds || results.rounds.length === 0) && (
                  <p className="text-center text-muted-foreground py-8">No battle log available</p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="scores" className="m-0">
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">{duel.player1Username}'s Team</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {player1Roster.map((char: any, index: number) => {
                        const charId = getCharacterScoreKey(char.id, 1, index);
                        const scores = results?.characterScores?.[charId] || { damage: 0, healing: 0, kills: 0 };
                        const displayName = getCharacterDisplayName(charId, char.name);
                        
                        return (
                          <div key={char.id} className="flex items-center justify-between p-2 bg-muted rounded">
                            <span className="font-medium">{displayName}</span>
                            <div className="flex gap-4 text-sm">
                              <span className="text-red-500">{scores.damage} dmg</span>
                              <span className="text-green-500">{scores.healing} heal</span>
                              <span className="text-purple-500">{scores.kills} KOs</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">{duel.player2Username}'s Team</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {player2Roster.map((char: any, index: number) => {
                        const charId = getCharacterScoreKey(char.id, 2, index);
                        const scores = results?.characterScores?.[charId] || { damage: 0, healing: 0, kills: 0 };
                        const displayName = getCharacterDisplayName(charId, char.name);
                        
                        return (
                          <div key={char.id} className="flex items-center justify-between p-2 bg-muted rounded">
                            <span className="font-medium">{displayName}</span>
                            <div className="flex gap-4 text-sm">
                              <span className="text-red-500">{scores.damage} dmg</span>
                              <span className="text-green-500">{scores.healing} heal</span>
                              <span className="text-purple-500">{scores.kills} KOs</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="matches" className="m-0">
              <div className="space-y-4">
                {results?.matches?.map((match: any, index: number) => (
                  <Card key={index}>
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <p className="font-medium">
                            {getCharacterDisplayName(match.attacker?.id, match.attacker?.name || 'Unknown')}
                          </p>
                        </div>
                        <div className="px-4 text-center">
                          <Badge variant="outline">vs</Badge>
                        </div>
                        <div className="flex-1 text-right">
                          <p className="font-medium">
                            {getCharacterDisplayName(match.defender?.id, match.defender?.name || 'Unknown')}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {(!results?.matches || results.matches.length === 0) && (
                  <p className="text-center text-muted-foreground py-8">No match details available</p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="rewards" className="m-0">
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Gift className="h-4 w-4" />
                      {duel.player1Username}'s Rewards
                      {isPlayer1Winner && <Badge className="bg-green-500">Winner</Badge>}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {player1Rewards ? (
                      <div className="space-y-2">
                        {player1Rewards.influence > 0 && (
                          <div className="flex items-center justify-between">
                            <span>Influence</span>
                            <span className="font-bold text-purple-400">+{player1Rewards.influence}</span>
                          </div>
                        )}
                        {player1Rewards.lootItems?.map((item: any, index: number) => (
                          <div key={index} className="flex items-center justify-between">
                            <span>{item.name}</span>
                            <Badge>{item.quantity || 1}x</Badge>
                          </div>
                        ))}
                        {player1Rewards.influence === 0 && (!player1Rewards.lootItems || player1Rewards.lootItems.length === 0) && (
                          <p className="text-muted-foreground text-center">No rewards</p>
                        )}
                      </div>
                    ) : (
                      <p className="text-muted-foreground text-center">No rewards configured</p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Gift className="h-4 w-4" />
                      {duel.player2Username}'s Rewards
                      {!isPlayer1Winner && <Badge className="bg-green-500">Winner</Badge>}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {player2Rewards ? (
                      <div className="space-y-2">
                        {player2Rewards.influence > 0 && (
                          <div className="flex items-center justify-between">
                            <span>Influence</span>
                            <span className="font-bold text-purple-400">+{player2Rewards.influence}</span>
                          </div>
                        )}
                        {player2Rewards.lootItems?.map((item: any, index: number) => (
                          <div key={index} className="flex items-center justify-between">
                            <span>{item.name}</span>
                            <Badge>{item.quantity || 1}x</Badge>
                          </div>
                        ))}
                        {player2Rewards.influence === 0 && (!player2Rewards.lootItems || player2Rewards.lootItems.length === 0) && (
                          <p className="text-muted-foreground text-center">No rewards</p>
                        )}
                      </div>
                    ) : (
                      <p className="text-muted-foreground text-center">No rewards configured</p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </ScrollArea>
        </Tabs>

        <div className="pt-4 flex justify-end">
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
