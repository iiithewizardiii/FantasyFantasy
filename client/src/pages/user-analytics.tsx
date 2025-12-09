import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  ArrowLeft, 
  User, 
  Trophy, 
  Sword, 
  Coins, 
  Target, 
  Gamepad2, 
  Building2, 
  Users,
  Calendar,
  TrendingUp,
  Package,
  Pickaxe,
  Map,
  ScrollText
} from "lucide-react";
import type { PlayerStats } from "@shared/schema";

interface UserAnalyticsResponse {
  user: {
    id: number;
    email: string;
    username: string;
    role: string;
    gold: number;
    level: number;
  };
  stats: PlayerStats;
  achievements: {
    earned: number;
    total: number;
  };
  characterCount: number;
}

interface StatCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  description?: string;
  className?: string;
}

function StatCard({ title, value, icon, description, className = "" }: StatCardProps) {
  return (
    <Card className={className}>
      <CardContent className="pt-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            {icon}
          </div>
          <div>
            <p className="text-2xl font-bold" data-testid={`stat-${title.toLowerCase().replace(/\s+/g, '-')}`}>
              {value.toLocaleString()}
            </p>
            <p className="text-sm text-muted-foreground">{title}</p>
            {description && (
              <p className="text-xs text-muted-foreground/70">{description}</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface StatGroupProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}

function StatGroup({ title, icon, children }: StatGroupProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        {icon}
        <h3 className="text-lg font-semibold">{title}</h3>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {children}
      </div>
    </div>
  );
}

export default function UserAnalyticsPage() {
  const [, params] = useRoute("/users/:userId/analytics");
  const userId = params?.userId;

  const { data, isLoading, error } = useQuery<UserAnalyticsResponse>({
    queryKey: [`/api/admin/users/${userId}/analytics`],
    enabled: !!userId,
  });

  if (isLoading) {
    return (
      <div className="container mx-auto p-6 space-y-6" data-testid="page-user-analytics">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container mx-auto p-6" data-testid="page-user-analytics">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <User className="h-16 w-16 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">User Not Found</h2>
            <p className="text-muted-foreground mb-4">
              Could not load analytics for this user.
            </p>
            <Link href="/users">
              <Button variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to User Management
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { user, stats, achievements, characterCount } = data;
  const achievementProgress = achievements.total > 0 
    ? Math.round((achievements.earned / achievements.total) * 100) 
    : 0;

  return (
    <div className="container mx-auto p-6 space-y-8" data-testid="page-user-analytics">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/users">
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
              <User className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold" data-testid="text-username">{user.username}</h1>
              <p className="text-muted-foreground" data-testid="text-email">{user.email}</p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant={user.role === "admin" ? "default" : "secondary"}>
            {user.role}
          </Badge>
          <Badge variant="outline" className="gap-1">
            <Coins className="h-3 w-3" />
            {user.gold.toLocaleString()} Gold
          </Badge>
          <Badge variant="outline" className="gap-1">
            Level {user.level}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Trophy className="h-4 w-4 text-yellow-500" />
              Achievements
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span data-testid="text-achievements">{achievements.earned} / {achievements.total}</span>
                <span className="text-muted-foreground">{achievementProgress}%</span>
              </div>
              <Progress value={achievementProgress} className="h-2" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-500" />
              Characters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold" data-testid="text-character-count">{characterCount}</p>
            <p className="text-sm text-muted-foreground">Created characters</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="h-4 w-4 text-green-500" />
              Days Logged In
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold" data-testid="text-days-logged-in">{stats.daysLoggedIn}</p>
            <p className="text-sm text-muted-foreground">Total calendar days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-orange-500" />
              Login Streak
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold" data-testid="text-login-streak">{stats.loginStreak}</p>
            <p className="text-sm text-muted-foreground">Consecutive days</p>
          </CardContent>
        </Card>
      </div>

      <StatGroup title="Combat Stats" icon={<Sword className="h-5 w-5 text-red-500" />}>
        <StatCard 
          title="Battles Won" 
          value={stats.battlesWon} 
          icon={<Trophy className="h-5 w-5 text-yellow-500" />}
        />
        <StatCard 
          title="Battles Lost" 
          value={stats.battlesLost} 
          icon={<Target className="h-5 w-5 text-red-500" />}
        />
        <StatCard 
          title="Damage Dealt" 
          value={stats.totalDamageDealt} 
          icon={<Sword className="h-5 w-5 text-orange-500" />}
        />
        <StatCard 
          title="Enemies Defeated" 
          value={stats.enemiesDefeated} 
          icon={<Target className="h-5 w-5 text-purple-500" />}
        />
      </StatGroup>

      <StatGroup title="Tavern Games" icon={<Gamepad2 className="h-5 w-5 text-purple-500" />}>
        <StatCard 
          title="Embers Played" 
          value={stats.embersGamesPlayed} 
          icon={<Gamepad2 className="h-5 w-5 text-orange-500" />}
        />
        <StatCard 
          title="Embers Won" 
          value={stats.embersGamesWon} 
          icon={<Trophy className="h-5 w-5 text-orange-500" />}
        />
        <StatCard 
          title="Chase Played" 
          value={stats.chaseGamesPlayed} 
          icon={<Gamepad2 className="h-5 w-5 text-blue-500" />}
        />
        <StatCard 
          title="Chase Won" 
          value={stats.chaseGamesWon} 
          icon={<Trophy className="h-5 w-5 text-blue-500" />}
        />
      </StatGroup>

      <StatGroup title="Activity Stats" icon={<TrendingUp className="h-5 w-5 text-green-500" />}>
        <StatCard 
          title="Missions Completed" 
          value={stats.missionsCompleted} 
          icon={<ScrollText className="h-5 w-5 text-blue-500" />}
        />
        <StatCard 
          title="Items Crafted" 
          value={stats.itemsCrafted} 
          icon={<Pickaxe className="h-5 w-5 text-amber-500" />}
        />
        <StatCard 
          title="Nodes Explored" 
          value={stats.nodesExplored} 
          icon={<Map className="h-5 w-5 text-green-500" />}
        />
        <StatCard 
          title="Quests Completed" 
          value={stats.questsCompleted} 
          icon={<ScrollText className="h-5 w-5 text-purple-500" />}
        />
      </StatGroup>

      <StatGroup title="Collection Stats" icon={<Package className="h-5 w-5 text-amber-500" />}>
        <StatCard 
          title="Gear Collected" 
          value={stats.gearCollected} 
          icon={<Package className="h-5 w-5 text-blue-500" />}
        />
        <StatCard 
          title="Treasures Found" 
          value={stats.treasuresFound} 
          icon={<Package className="h-5 w-5 text-yellow-500" />}
        />
        <StatCard 
          title="Materials Gathered" 
          value={stats.craftingMaterialsGathered} 
          icon={<Pickaxe className="h-5 w-5 text-gray-500" />}
        />
        <StatCard 
          title="Recipes Unlocked" 
          value={stats.recipesUnlocked} 
          icon={<ScrollText className="h-5 w-5 text-amber-500" />}
        />
      </StatGroup>

      <StatGroup title="Economy Stats" icon={<Coins className="h-5 w-5 text-yellow-500" />}>
        <StatCard 
          title="Gold Earned" 
          value={stats.goldEarned} 
          icon={<Coins className="h-5 w-5 text-yellow-500" />}
        />
        <StatCard 
          title="Gold Spent" 
          value={stats.goldSpent} 
          icon={<Coins className="h-5 w-5 text-red-500" />}
        />
        <StatCard 
          title="Characters Created" 
          value={stats.charactersCreated} 
          icon={<Users className="h-5 w-5 text-blue-500" />}
        />
        <StatCard 
          title="Levels Gained" 
          value={stats.levelsGained} 
          icon={<TrendingUp className="h-5 w-5 text-green-500" />}
        />
      </StatGroup>

      <StatGroup title="Stronghold Stats" icon={<Building2 className="h-5 w-5 text-stone-500" />}>
        <StatCard 
          title="Buildings Built" 
          value={stats.buildingsBuilt} 
          icon={<Building2 className="h-5 w-5 text-stone-500" />}
        />
        <StatCard 
          title="Buildings Upgraded" 
          value={stats.buildingsUpgraded} 
          icon={<TrendingUp className="h-5 w-5 text-stone-500" />}
        />
      </StatGroup>

      {stats.lastLoginDate && (
        <Card>
          <CardContent className="py-4">
            <p className="text-sm text-muted-foreground">
              Last login: {new Date(stats.lastLoginDate).toLocaleString()}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
