import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Swords, Trophy, Gift, Save, Users } from "lucide-react";
import type { LootTable, DuelConfig } from "@shared/schema";

export default function AdminDuels() {
  const { toast } = useToast();
  
  const { data: config, isLoading: configLoading } = useQuery<DuelConfig>({
    queryKey: ["/api/duels/config"],
  });
  
  const { data: lootTables } = useQuery<LootTable[]>({
    queryKey: ["/api/loot-tables"],
  });
  
  const { data: queueData } = useQuery<{ count: number; users: { id: number; username: string; queuedAt: string }[] }>({
    queryKey: ["/api/duels/queue"],
    refetchInterval: 5000,
  });

  const [winnerInfluence, setWinnerInfluence] = useState<number>(0);
  const [loserInfluence, setLoserInfluence] = useState<number>(0);
  const [winnerLootTableId, setWinnerLootTableId] = useState<number | null>(null);
  const [loserLootTableId, setLoserLootTableId] = useState<number | null>(null);
  const [isEnabled, setIsEnabled] = useState<boolean>(true);
  const [hasInitialized, setHasInitialized] = useState(false);

  if (config && !hasInitialized) {
    setWinnerInfluence(config.winnerInfluence);
    setLoserInfluence(config.loserInfluence);
    setWinnerLootTableId(config.winnerLootTableId);
    setLoserLootTableId(config.loserLootTableId);
    setIsEnabled(config.isEnabled);
    setHasInitialized(true);
  }

  const updateConfigMutation = useMutation({
    mutationFn: async (data: Partial<DuelConfig>) => {
      const response = await apiRequest("PUT", "/api/duels/config", data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/duels/config"] });
      toast({
        title: "Configuration Saved",
        description: "Duel settings have been updated successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save configuration",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    updateConfigMutation.mutate({
      winnerInfluence,
      loserInfluence,
      winnerLootTableId,
      loserLootTableId,
      isEnabled,
    });
  };

  if (configLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Swords className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold font-medieval">Duels</h1>
          <p className="text-muted-foreground">Configure asynchronous PvP duel rewards and settings</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-500" />
              Winner Rewards
            </CardTitle>
            <CardDescription>
              Rewards given to the winning player
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="winner-influence">Influence Amount</Label>
              <Input
                id="winner-influence"
                type="number"
                min={0}
                value={winnerInfluence}
                onChange={(e) => setWinnerInfluence(parseInt(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="winner-loot">Loot Table</Label>
              <Select
                value={winnerLootTableId?.toString() || "none"}
                onValueChange={(value) => setWinnerLootTableId(value === "none" ? null : parseInt(value))}
              >
                <SelectTrigger id="winner-loot">
                  <SelectValue placeholder="Select a loot table" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Loot Table</SelectItem>
                  {lootTables?.map((table) => (
                    <SelectItem key={table.id} value={table.id.toString()}>
                      {table.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gift className="h-5 w-5 text-blue-500" />
              Loser Rewards
            </CardTitle>
            <CardDescription>
              Consolation rewards for the losing player
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="loser-influence">Influence Amount</Label>
              <Input
                id="loser-influence"
                type="number"
                min={0}
                value={loserInfluence}
                onChange={(e) => setLoserInfluence(parseInt(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="loser-loot">Loot Table</Label>
              <Select
                value={loserLootTableId?.toString() || "none"}
                onValueChange={(value) => setLoserLootTableId(value === "none" ? null : parseInt(value))}
              >
                <SelectTrigger id="loser-loot">
                  <SelectValue placeholder="Select a loot table" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Loot Table</SelectItem>
                  {lootTables?.map((table) => (
                    <SelectItem key={table.id} value={table.id.toString()}>
                      {table.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>System Settings</CardTitle>
          <CardDescription>
            Enable or disable the duels system
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="duels-enabled">Duels Enabled</Label>
              <p className="text-sm text-muted-foreground">
                When disabled, players cannot join the duel queue
              </p>
            </div>
            <Switch
              id="duels-enabled"
              checked={isEnabled}
              onCheckedChange={setIsEnabled}
            />
          </div>
          
          <div className="pt-4 border-t">
            <Button onClick={handleSave} disabled={updateConfigMutation.isPending}>
              <Save className="h-4 w-4 mr-2" />
              {updateConfigMutation.isPending ? "Saving..." : "Save Configuration"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Current Queue
          </CardTitle>
          <CardDescription>
            Players currently waiting for a duel opponent
          </CardDescription>
        </CardHeader>
        <CardContent>
          {queueData?.count === 0 ? (
            <p className="text-muted-foreground text-center py-4">No players in queue</p>
          ) : (
            <div className="space-y-2">
              <p className="text-sm font-medium">{queueData?.count || 0} player(s) waiting</p>
              {queueData?.users?.map((user) => (
                <div key={user.id} className="flex items-center justify-between p-2 bg-muted rounded-lg">
                  <span>{user.username}</span>
                  <span className="text-sm text-muted-foreground">
                    {new Date(user.queuedAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
