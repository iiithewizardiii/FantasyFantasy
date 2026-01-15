import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Trophy, Award, FolderOpen, Lock, CheckCircle2, Gift, Package, Star } from "lucide-react";
import type { AchievementCategory, Achievement, AchievementLevel, UserAchievement, LootTable, Reward, Image } from "@shared/schema";

interface AchievementProgress {
  currentValue: number;
  targetValue: number;
  levelNumber: number;
  statType: string | null;
  earnedLevels: number;
  totalLevels: number;
}

interface UserAchievementsResponse {
  userAchievements: UserAchievement[];
  achievements: Achievement[];
  achievementLevels: AchievementLevel[];
  categories: AchievementCategory[];
  achievementProgress: Record<number, AchievementProgress>;
  stats: {
    earnedCount: number;
    totalActiveCount: number;
    progressPercent: number;
  };
}

export default function AchievementsPage() {
  const { data, isLoading } = useQuery<UserAchievementsResponse>({
    queryKey: ['/api/user/achievements'],
    staleTime: 0, // Always fetch fresh data when visiting achievements page
    refetchOnMount: 'always', // Refetch every time the component mounts
  });

  const { data: lootTables = [] } = useQuery<LootTable[]>({
    queryKey: ['/api/loot-tables'],
  });

  const { data: rewards = [] } = useQuery<Reward[]>({
    queryKey: ['/api/rewards'],
  });

  const { data: images = [] } = useQuery<Image[]>({
    queryKey: ['/api/images'],
  });

  const userAchievements = data?.userAchievements || [];
  const achievements = data?.achievements || [];
  const achievementLevels = data?.achievementLevels || [];
  const categories = data?.categories || [];
  const achievementProgress = data?.achievementProgress || {};

  const earnedLevelIds = new Set(userAchievements.map(ua => ua.achievementLevelId).filter(Boolean));
  const activeAchievements = achievements.filter(a => a.isActive);
  
  // Use server-computed stats for consistency across surfaces
  const earnedCount = data?.stats?.earnedCount || 0;
  const totalCount = data?.stats?.totalActiveCount || 0;
  const progressPercent = data?.stats?.progressPercent || 0;

  const sortedCategories = [...categories].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  
  const uncategorizedAchievements = activeAchievements.filter(a => !a.categoryId);

  const getLootTableName = (id: number | null | undefined) => {
    if (!id) return null;
    const table = lootTables.find(t => t.id === id);
    return table?.name;
  };

  const getRewardName = (id: number | null | undefined) => {
    if (!id) return null;
    const reward = rewards.find(r => r.id === id);
    return reward?.name;
  };

  const getThumbnail = (thumbnailId: number | null | undefined) => {
    if (!thumbnailId) return null;
    const image = images.find(i => i.id === thumbnailId);
    return image?.imageData;
  };

  const formatStatType = (statType: string | null) => {
    if (!statType) return "";
    return statType.split('_').map((word: string) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };

  const renderAchievementCard = (achievement: Achievement) => {
    const progress = achievementProgress[achievement.id];
    const levels = achievementLevels.filter(l => l.achievementId === achievement.id && l.isActive);
    const hasLevels = levels.length > 0;
    const allLevelsEarned = progress && progress.earnedLevels === progress.totalLevels && progress.totalLevels > 0;
    const thumbnail = getThumbnail(achievement.thumbnailId);
    
    // Get next level info for rewards display
    const nextLevel = levels.find(l => !earnedLevelIds.has(l.id));
    const hasStatTracking = progress && progress.statType && progress.targetValue > 0;

    return (
      <Card 
        key={achievement.id} 
        className={`transition-all ${allLevelsEarned ? 'border-yellow-500/50 bg-yellow-500/5' : 'opacity-90'}`}
        data-testid={`achievement-${achievement.id}`}
      >
        <CardHeader className="pb-2">
          <div className="flex items-start gap-3">
            {thumbnail ? (
              <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
                <img src={thumbnail} alt={achievement.name} className="w-full h-full object-cover" />
              </div>
            ) : (
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                allLevelsEarned ? 'bg-yellow-500/20' : 'bg-muted'
              }`}>
                {allLevelsEarned ? (
                  <Trophy className="h-6 w-6 text-yellow-500" />
                ) : (
                  <Star className="h-6 w-6 text-muted-foreground" />
                )}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <CardTitle className="text-base truncate">{achievement.name}</CardTitle>
                {allLevelsEarned && (
                  <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                )}
                {hasLevels && (
                  <Badge variant="outline" className="text-xs ml-auto">
                    {progress?.earnedLevels || 0} / {progress?.totalLevels || levels.length}
                  </Badge>
                )}
              </div>
              {achievement.description && (
                <CardDescription className="text-sm mt-1 line-clamp-2">
                  {achievement.description}
                </CardDescription>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0 space-y-3">
          {/* Progress bar for next level */}
          {hasStatTracking && progress && !allLevelsEarned && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Star className="h-3 w-3" />
                  Level {progress.levelNumber}: {formatStatType(progress.statType)}
                </span>
                <span className="font-medium" data-testid={`progress-${achievement.id}`}>
                  {progress.currentValue} / {progress.targetValue}
                </span>
              </div>
              <Progress 
                value={Math.min((progress.currentValue / progress.targetValue) * 100, 100)} 
                className="h-2.5"
              />
            </div>
          )}
          
          {/* Completed state */}
          {allLevelsEarned && (
            <div className="flex items-center gap-2 text-sm text-green-600">
              <CheckCircle2 className="h-4 w-4" />
              <span>All {progress?.totalLevels} levels completed!</span>
            </div>
          )}
          
          <div className="flex flex-wrap gap-2 items-center">
            {/* Show reward for next level */}
            {nextLevel && (getLootTableName(nextLevel.lootTableId) || getRewardName(nextLevel.rewardId)) && (
              <Badge variant="outline" className="text-xs">
                {getLootTableName(nextLevel.lootTableId) ? (
                  <>
                    <Package className="h-3 w-3 mr-1" />
                    Level {nextLevel.levelNumber} Reward: {getLootTableName(nextLevel.lootTableId)}
                  </>
                ) : (
                  <>
                    <Gift className="h-3 w-3 mr-1" />
                    Level {nextLevel.levelNumber} Reward: {getRewardName(nextLevel.rewardId)}
                  </>
                )}
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8 space-y-6" data-testid="page-achievements">
        <div className="flex items-center gap-3">
          <Trophy className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Achievements</h1>
            <p className="text-muted-foreground">Loading your achievements...</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-6" data-testid="page-achievements">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Trophy className="h-8 w-8 text-yellow-500" />
          <div>
            <h1 className="text-3xl font-bold">Achievements</h1>
            <p className="text-muted-foreground">Track your progress and earn rewards</p>
          </div>
        </div>
        <Card className="w-full md:w-auto">
          <CardContent className="py-4 px-6">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-yellow-500" />
                <span className="font-semibold" data-testid="text-achievement-count">
                  {earnedCount} / {totalCount}
                </span>
              </div>
              <div className="w-32">
                <Progress value={progressPercent} className="h-2" />
              </div>
              <span className="text-sm text-muted-foreground">{progressPercent}%</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {totalCount === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Trophy className="h-16 w-16 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">No Achievements Yet</h2>
            <p className="text-muted-foreground text-center max-w-md">
              Achievements haven't been set up yet. Check back later for challenges to complete and rewards to earn!
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {sortedCategories.map(category => {
            const categoryAchievements = activeAchievements.filter(a => a.categoryId === category.id);
            if (categoryAchievements.length === 0) return null;

            // Count achievements where all levels are earned
            const earnedInCategory = categoryAchievements.filter(a => {
              const progress = achievementProgress[a.id];
              return progress && progress.earnedLevels === progress.totalLevels && progress.totalLevels > 0;
            }).length;
            const categoryProgress = Math.round((earnedInCategory / categoryAchievements.length) * 100);

            return (
              <div key={category.id} className="space-y-4" data-testid={`category-${category.id}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FolderOpen className="h-5 w-5 text-primary" />
                    <h2 className="text-xl font-semibold">{category.name}</h2>
                    <Badge variant="secondary" className="ml-2">
                      {earnedInCategory} / {categoryAchievements.length}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Progress value={categoryProgress} className="w-24 h-2" />
                    <span className="text-sm text-muted-foreground">{categoryProgress}%</span>
                  </div>
                </div>
                {category.description && (
                  <p className="text-sm text-muted-foreground">{category.description}</p>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {categoryAchievements.map(renderAchievementCard)}
                </div>
              </div>
            );
          })}

          {uncategorizedAchievements.length > 0 && (
            <div className="space-y-4" data-testid="category-uncategorized">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-primary" />
                  <h2 className="text-xl font-semibold">Other Achievements</h2>
                  <Badge variant="secondary" className="ml-2">
                    {uncategorizedAchievements.filter(a => {
                      const progress = achievementProgress[a.id];
                      return progress && progress.earnedLevels === progress.totalLevels && progress.totalLevels > 0;
                    }).length} / {uncategorizedAchievements.length}
                  </Badge>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {uncategorizedAchievements.map(renderAchievementCard)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
