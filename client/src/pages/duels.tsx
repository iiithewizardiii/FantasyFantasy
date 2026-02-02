import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Swords, Users, Clock, Trophy, ArrowLeft, Loader2, Check, X } from "lucide-react";
import type { Duel } from "@shared/schema";
import DuelResultsModal from "@/components/duels/DuelResultsModal";

export default function DuelsPage() {
  const { toast } = useToast();
  const [selectedDuel, setSelectedDuel] = useState<Duel | null>(null);
  const [isResultsOpen, setIsResultsOpen] = useState(false);

  const { data: queueStatus, refetch: refetchQueueStatus } = useQuery<{
    inQueue: boolean;
    queuedAt: string | null;
    isEnabled: boolean;
  }>({
    queryKey: ["/api/duels/queue/status"],
    refetchInterval: 5000,
  });

  const { data: duels, isLoading: duelsLoading } = useQuery<Duel[]>({
    queryKey: ["/api/duels"],
  });

  const { data: pendingDuels } = useQuery<Duel[]>({
    queryKey: ["/api/duels/pending"],
    refetchInterval: 5000,
  });

  const joinQueueMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/duels/queue/join", {});
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/duels/queue/status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/duels"] });
      queryClient.invalidateQueries({ queryKey: ["/api/duels/pending"] });
      
      if (data.matched) {
        toast({
          title: "Match Found!",
          description: `You've been matched with ${data.opponent}. View your results!`,
        });
      } else {
        toast({
          title: "Joined Queue",
          description: "Waiting for an opponent...",
        });
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to join queue",
        variant: "destructive",
      });
    },
  });

  const leaveQueueMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/duels/queue/leave", {});
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/duels/queue/status"] });
      toast({
        title: "Left Queue",
        description: "You've left the duel queue.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to leave queue",
        variant: "destructive",
      });
    },
  });

  const handleViewResults = (duel: Duel) => {
    setSelectedDuel(duel);
    setIsResultsOpen(true);
  };

  const handleCloseResults = () => {
    setIsResultsOpen(false);
    setSelectedDuel(null);
    queryClient.invalidateQueries({ queryKey: ["/api/duels/pending"] });
    queryClient.invalidateQueries({ queryKey: ["/api/duels"] });
  };

  const completedDuels = duels?.filter(d => d.status === 'completed') || [];
  const unviewedCount = pendingDuels?.length || 0;

  return (
    <div className="container mx-auto py-6 px-4 max-w-4xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex items-center gap-3">
          <Swords className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold font-medieval">Duels</h1>
            <p className="text-muted-foreground">Battle against other players' teams</p>
          </div>
        </div>
      </div>

      {!queueStatus?.isEnabled && (
        <Card className="mb-6 border-yellow-500/50 bg-yellow-500/10">
          <CardContent className="pt-6">
            <p className="text-center text-yellow-600 dark:text-yellow-400">
              Duels are currently disabled by the administrators.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2 mb-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Queue Status
            </CardTitle>
            <CardDescription>
              Join the queue to find an opponent
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {queueStatus?.inQueue ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-amber-500">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="font-semibold">Searching for opponent...</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Queued since: {new Date(queueStatus.queuedAt!).toLocaleTimeString()}
                </p>
                <Button
                  variant="destructive"
                  onClick={() => leaveQueueMutation.mutate()}
                  disabled={leaveQueueMutation.isPending}
                  className="w-full"
                >
                  {leaveQueueMutation.isPending ? "Leaving..." : "Leave Queue"}
                </Button>
              </div>
            ) : (
              <Button
                onClick={() => joinQueueMutation.mutate()}
                disabled={joinQueueMutation.isPending || !queueStatus?.isEnabled}
                className="w-full"
                size="lg"
              >
                {joinQueueMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Joining...
                  </>
                ) : (
                  <>
                    <Swords className="h-4 w-4 mr-2" />
                    Find Opponent
                  </>
                )}
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5" />
              Pending Results
              {unviewedCount > 0 && (
                <Badge variant="destructive" className="ml-auto">
                  {unviewedCount} new
                </Badge>
              )}
            </CardTitle>
            <CardDescription>
              Duels with unviewed results
            </CardDescription>
          </CardHeader>
          <CardContent>
            {unviewedCount === 0 ? (
              <p className="text-muted-foreground text-center py-4">No pending results</p>
            ) : (
              <div className="space-y-2">
                {pendingDuels?.map((duel) => (
                  <div
                    key={duel.id}
                    className="flex items-center justify-between p-3 bg-muted rounded-lg cursor-pointer hover:bg-muted/80 transition-colors"
                    onClick={() => handleViewResults(duel)}
                  >
                    <div>
                      <p className="font-semibold">
                        vs {duel.player1Username === duel.player2Username ? 
                          "Unknown" : 
                          (duel.player1Id === duel.winnerId ? duel.player1Username : duel.player2Username)}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(duel.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Button size="sm">View Results</Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Duel History</CardTitle>
          <CardDescription>Your past duels</CardDescription>
        </CardHeader>
        <CardContent>
          {duelsLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : completedDuels.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No duels yet. Join the queue to find an opponent!
            </p>
          ) : (
            <div className="space-y-2">
              {completedDuels.map((duel) => {
                const isPlayer1 = duel.player1Id === duel.winnerId;
                const opponentName = isPlayer1 ? duel.player2Username : duel.player1Username;
                const isWinner = duel.winnerId !== null && (
                  (isPlayer1 && duel.player1Id) || 
                  (!isPlayer1 && duel.player2Id)
                );
                
                return (
                  <div
                    key={duel.id}
                    className="flex items-center justify-between p-3 bg-muted rounded-lg cursor-pointer hover:bg-muted/80 transition-colors"
                    onClick={() => handleViewResults(duel)}
                  >
                    <div className="flex items-center gap-3">
                      {duel.winnerId === duel.player1Id || duel.winnerId === duel.player2Id ? (
                        <div className={`p-1.5 rounded-full ${
                          duel.winnerId === duel.player1Id 
                            ? "bg-green-500/20 text-green-500" 
                            : "bg-red-500/20 text-red-500"
                        }`}>
                          {duel.winnerId === duel.player1Id ? (
                            <Trophy className="h-4 w-4" />
                          ) : (
                            <X className="h-4 w-4" />
                          )}
                        </div>
                      ) : null}
                      <div>
                        <p className="font-semibold">vs {opponentName}</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(duel.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm">View</Button>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedDuel && (
        <DuelResultsModal
          duel={selectedDuel}
          isOpen={isResultsOpen}
          onClose={handleCloseResults}
        />
      )}
    </div>
  );
}
