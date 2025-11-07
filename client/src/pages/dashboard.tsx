import { useAuth } from "@/lib/auth";

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div>
      <h1 className="text-3xl font-medieval text-secondary mb-2" data-testid="text-dashboard-header">
        {user?.username}'s Dashboard
      </h1>
      
      {/* Player Stats Sub-header */}
      <div className="mb-6 flex gap-6 text-lg font-ui text-foreground/90" data-testid="container-player-stats">
        <div data-testid="text-level">
          <span className="font-bold">Level:</span> {user?.level || 1}
        </div>
        <div data-testid="text-xp">
          <span className="font-bold">XP:</span> {user?.xp || 0}
        </div>
        <div data-testid="text-gold">
          <span className="font-bold">Gold:</span> {user?.gold || 100}
        </div>
        <div data-testid="text-element">
          <span className="font-bold">Element:</span> {user?.element || 5}
        </div>
      </div>
      
      {/* Dashboard content will be added here later */}
      <div className="fantasy-border p-[2px] rounded-lg">
        <div className="bg-background rounded-lg p-6 text-center">
          <p className="text-foreground/60 font-ui">
            Your personal dashboard content will appear here soon.
          </p>
        </div>
      </div>
    </div>
  );
}
