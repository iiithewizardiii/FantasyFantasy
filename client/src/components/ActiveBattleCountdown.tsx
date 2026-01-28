import { useState, useEffect, useCallback } from "react";
import { Badge } from "@/components/ui/badge";
import { Swords, Clock } from "lucide-react";

interface ActiveBattleCountdownProps {
  scenarioExecutedAt: string | Date | null;
  scenarioDurationMinutes: number | null;
  className?: string;
  showBadge?: boolean;
  onExpire?: () => void;
}

export function isScenarioBattleActive(
  scenarioExecutedAt: string | Date | null | undefined,
  scenarioDurationMinutes: number | null | undefined
): boolean {
  if (!scenarioExecutedAt || !scenarioDurationMinutes || scenarioDurationMinutes <= 0) {
    return false;
  }
  
  const executedAt = new Date(scenarioExecutedAt);
  const expiresAt = new Date(executedAt.getTime() + scenarioDurationMinutes * 60 * 1000);
  return new Date() < expiresAt;
}

export function getTimeRemaining(
  scenarioExecutedAt: string | Date | null | undefined,
  scenarioDurationMinutes: number | null | undefined
): { hours: number; minutes: number; seconds: number; total: number } | null {
  if (!scenarioExecutedAt || !scenarioDurationMinutes || scenarioDurationMinutes <= 0) {
    return null;
  }
  
  const executedAt = new Date(scenarioExecutedAt);
  const expiresAt = new Date(executedAt.getTime() + scenarioDurationMinutes * 60 * 1000);
  const now = new Date();
  const total = Math.max(0, expiresAt.getTime() - now.getTime());
  
  if (total <= 0) return null;
  
  const seconds = Math.floor((total / 1000) % 60);
  const minutes = Math.floor((total / 1000 / 60) % 60);
  const hours = Math.floor(total / 1000 / 60 / 60);
  
  return { hours, minutes, seconds, total };
}

export function formatTimeRemaining(time: { hours: number; minutes: number; seconds: number } | null): string {
  if (!time) return "0:00";
  
  if (time.hours > 0) {
    return `${time.hours}:${String(time.minutes).padStart(2, '0')}:${String(time.seconds).padStart(2, '0')}`;
  }
  return `${time.minutes}:${String(time.seconds).padStart(2, '0')}`;
}

export function useActiveBattleState(
  scenarioExecutedAt: string | Date | null | undefined,
  scenarioDurationMinutes: number | null | undefined
): { isActive: boolean; timeRemaining: { hours: number; minutes: number; seconds: number; total: number } | null } {
  const [timeRemaining, setTimeRemaining] = useState<{ hours: number; minutes: number; seconds: number; total: number } | null>(null);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    const updateTimer = () => {
      const remaining = getTimeRemaining(scenarioExecutedAt, scenarioDurationMinutes);
      const active = remaining !== null && remaining.total > 0;
      setTimeRemaining(remaining);
      setIsActive(active);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [scenarioExecutedAt, scenarioDurationMinutes]);

  return { isActive, timeRemaining };
}

export function ActiveBattleCountdown({
  scenarioExecutedAt,
  scenarioDurationMinutes,
  className = "",
  showBadge = true,
  onExpire,
}: ActiveBattleCountdownProps) {
  const [timeRemaining, setTimeRemaining] = useState<{ hours: number; minutes: number; seconds: number; total: number } | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [hasExpired, setHasExpired] = useState(false);

  useEffect(() => {
    const updateTimer = () => {
      const remaining = getTimeRemaining(scenarioExecutedAt, scenarioDurationMinutes);
      const active = remaining !== null && remaining.total > 0;
      setTimeRemaining(remaining);
      setIsActive(active);
      
      if (!active && !hasExpired && isScenarioBattleActive(scenarioExecutedAt, scenarioDurationMinutes) === false) {
        if (scenarioExecutedAt && scenarioDurationMinutes && scenarioDurationMinutes > 0) {
          setHasExpired(true);
          onExpire?.();
        }
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [scenarioExecutedAt, scenarioDurationMinutes, hasExpired, onExpire]);

  if (!isActive) return null;

  if (showBadge) {
    return (
      <Badge 
        className={`bg-green-500 hover:bg-green-600 text-white animate-pulse ${className}`}
        data-testid="active-battle-badge"
      >
        <Swords className="h-3 w-3 mr-1" />
        Active Battle
        <Clock className="h-3 w-3 ml-2 mr-1" />
        {formatTimeRemaining(timeRemaining)}
      </Badge>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1 text-green-500 font-mono ${className}`}>
      <Clock className="h-4 w-4" />
      {formatTimeRemaining(timeRemaining)}
    </span>
  );
}

export function ActiveBattlePlaceholder({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center p-8 text-center ${className}`}>
      <div className="relative mb-4">
        <Swords className="h-16 w-16 text-green-500 animate-pulse" />
        <div className="absolute inset-0 h-16 w-16 bg-green-500/20 rounded-full animate-ping" />
      </div>
      <h3 className="text-xl font-bold text-green-500 mb-2">Battle In Progress</h3>
      <p className="text-muted-foreground">
        Results will be revealed when the battle concludes...
      </p>
    </div>
  );
}
