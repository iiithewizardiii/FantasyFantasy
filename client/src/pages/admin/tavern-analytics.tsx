import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Coins, TrendingUp, DollarSign, BarChart3, RefreshCw } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

interface TavernAnalytics {
  totalGoldBet: number;
  avgEmbersInitialBet: number;
  avgChaseInitialBet: number;
  totalWonByHouse: number;
}

export function AdminTavernAnalytics() {
  const { data: analytics, isLoading, isFetching } = useQuery<TavernAnalytics>({
    queryKey: ["/api/tavern-analytics"],
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    staleTime: 0,
  });

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/tavern-analytics"] });
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <h1 className="text-3xl font-medieval text-primary mb-6">Tavern Games Analytics</h1>
        <p className="text-muted-foreground">Loading analytics...</p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-3xl font-medieval text-primary mb-2">Tavern Games Analytics</h1>
          <p className="text-muted-foreground">
            Track betting patterns and house performance across all tavern games.
          </p>
        </div>
        <Button 
          onClick={handleRefresh}
          disabled={isFetching}
          variant="outline"
          size="sm"
          data-testid="button-refresh-analytics"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} />
          {isFetching ? 'Refreshing...' : 'Refresh Data'}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Total Gold Bet */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Coins className="h-5 w-5 text-yellow-500" />
              Total Gold Bet
            </CardTitle>
            <CardDescription>
              All-time aggregate gold wagered across all games
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-yellow-500" data-testid="text-total-gold-bet">
              {analytics?.totalGoldBet?.toLocaleString() || 0}
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              Includes ante bets and focus bets from all players
            </p>
          </CardContent>
        </Card>

        {/* Average Initial Bet - Embers */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-orange-500" />
              Average Initial Bet (Embers)
            </CardTitle>
            <CardDescription>
              Mean ante bet across all Embers games
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-orange-500" data-testid="text-avg-embers-bet">
              {analytics?.avgEmbersInitialBet?.toLocaleString() || 0}
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              Gold per game (average)
            </p>
          </CardContent>
        </Card>

        {/* Average Initial Bet - Chase */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-purple-500" />
              Average Initial Bet (Chase)
            </CardTitle>
            <CardDescription>
              Mean ante bet across all Chase games (excluding focus bets)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-purple-500" data-testid="text-avg-chase-bet">
              {analytics?.avgChaseInitialBet?.toLocaleString() || 0}
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              Gold per game (average)
            </p>
          </CardContent>
        </Card>

        {/* Total Won by House */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-500" />
              House Net Winnings
            </CardTitle>
            <CardDescription>
              Total profit/loss for the house (can be negative)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div 
              className={`text-4xl font-bold ${
                (analytics?.totalWonByHouse || 0) >= 0 ? 'text-green-500' : 'text-red-500'
              }`}
              data-testid="text-house-winnings"
            >
              {(analytics?.totalWonByHouse || 0) >= 0 ? '+' : ''}
              {analytics?.totalWonByHouse?.toLocaleString() || 0}
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              {(analytics?.totalWonByHouse || 0) >= 0 
                ? 'House is winning overall' 
                : 'Players are winning overall'}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 p-4 bg-muted rounded-lg">
        <h3 className="font-semibold mb-2">About These Metrics</h3>
        <ul className="text-sm text-muted-foreground space-y-1">
          <li>• <strong>Total Gold Bet:</strong> Sum of all ante bets and focus bets placed by all players across all games</li>
          <li>• <strong>Average Initial Bet:</strong> The mean ante bet amount for each game type (does not include Chase focus bets)</li>
          <li>• <strong>House Net Winnings:</strong> Total house profit calculated as the sum of all player losses minus player wins</li>
        </ul>
      </div>
    </div>
  );
}
