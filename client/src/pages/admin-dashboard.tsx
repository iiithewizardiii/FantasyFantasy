import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { Character } from "@shared/schema";

interface UserStats {
  total: number;
  byRole: Record<string, number>;
}

export default function AdminDashboardPage() {
  const { data: characters = [], isLoading } = useQuery<Character[]>({
    queryKey: ["/api/characters"],
  });

  const { data: userStats, isLoading: userStatsLoading } = useQuery<UserStats>({
    queryKey: ["/api/admin/user-stats"],
  });

  // Get some stats for the dashboard
  const totalCharacters = characters.length;
  const factionCounts = characters.reduce((acc, char) => {
    acc[char.faction] = (acc[char.faction] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const classCounts = characters.reduce((acc, char) => {
    acc[char.class] = (acc[char.class] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const averageLevel = characters.length 
    ? Math.round(characters.reduce((sum, char) => sum + char.level, 0) / characters.length) 
    : 0;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-medieval text-secondary">Admin Dashboard</h1>
        <Link href="/characters/new">
          <Button className="bg-primary text-primary-foreground hover:bg-primary/80 transition">
            <i className="fas fa-plus mr-2"></i> Create Character
          </Button>
        </Link>
      </div>

      {/* Dashboard Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="fantasy-border p-[2px] rounded-lg">
          <div className="bg-background rounded-lg p-4">
            <h3 className="text-sm text-foreground/70 font-ui mb-1">Total Characters</h3>
            <div className="flex items-baseline">
              <span className="text-3xl font-medieval text-primary">{isLoading ? "..." : totalCharacters}</span>
              <Link href="/characters-admin" className="ml-2 text-xs text-secondary hover:underline">
                View All
              </Link>
            </div>
          </div>
        </div>

        <div className="fantasy-border p-[2px] rounded-lg">
          <div className="bg-background rounded-lg p-4">
            <h3 className="text-sm text-foreground/70 font-ui mb-1">Top Faction</h3>
            <div className="flex items-baseline">
              <span className="text-2xl font-medieval text-primary">
                {isLoading ? "..." : Object.keys(factionCounts).length 
                  ? Object.entries(factionCounts).sort(([,a], [,b]) => b - a)[0][0]
                  : "None"}
              </span>
            </div>
          </div>
        </div>

        <div className="fantasy-border p-[2px] rounded-lg">
          <div className="bg-background rounded-lg p-4">
            <h3 className="text-sm text-foreground/70 font-ui mb-1">Top Class</h3>
            <div className="flex items-baseline">
              <span className="text-2xl font-medieval text-primary">
                {isLoading ? "..." : Object.keys(classCounts).length 
                  ? Object.entries(classCounts).sort(([,a], [,b]) => b - a)[0][0]
                  : "None"}
              </span>
            </div>
          </div>
        </div>

        <div className="fantasy-border p-[2px] rounded-lg">
          <div className="bg-background rounded-lg p-4">
            <h3 className="text-sm text-foreground/70 font-ui mb-1">Average Level</h3>
            <div className="flex items-baseline">
              <span className="text-3xl font-medieval text-primary">{isLoading ? "..." : averageLevel}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Players Section */}
      <div className="mb-8">
        <h2 className="text-2xl font-medieval text-secondary mb-4">Players</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="fantasy-border p-[2px] rounded-lg">
            <div className="bg-background rounded-lg p-4">
              <h3 className="text-sm text-foreground/70 font-ui mb-1">Total Players</h3>
              <div className="flex items-baseline">
                <span className="text-3xl font-medieval text-primary">
                  {userStatsLoading ? "..." : userStats?.total || 0}
                </span>
                <Link href="/users" className="ml-2 text-xs text-secondary hover:underline">
                  View All
                </Link>
              </div>
            </div>
          </div>

          <div className="fantasy-border p-[2px] rounded-lg">
            <div className="bg-background rounded-lg p-4">
              <h3 className="text-sm text-foreground/70 font-ui mb-1">Admins</h3>
              <div className="flex items-baseline">
                <span className="text-3xl font-medieval text-primary">
                  {userStatsLoading ? "..." : userStats?.byRole?.admin || 0}
                </span>
              </div>
            </div>
          </div>

          <div className="fantasy-border p-[2px] rounded-lg">
            <div className="bg-background rounded-lg p-4">
              <h3 className="text-sm text-foreground/70 font-ui mb-1">Default Users</h3>
              <div className="flex items-baseline">
                <span className="text-3xl font-medieval text-primary">
                  {userStatsLoading ? "..." : userStats?.byRole?.default || 0}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Characters */}
      <div className="mb-8">
        <h2 className="text-2xl font-medieval text-secondary mb-4">Recent Characters</h2>
        
        {isLoading ? (
          <div className="animate-pulse p-6 text-center">Loading recent characters...</div>
        ) : characters.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {characters.slice(0, 6).map(character => (
              <Link key={character.id} href={`/characters/${character.id}`} className="block fantasy-border p-[2px] rounded-lg transition-all duration-300 hover:scale-[1.02]">
                <div className="bg-background rounded-lg p-4 flex items-center">
                  <img 
                    src={character.portrait || "https://images.unsplash.com/photo-1589656966895-2f33e7653819?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&h=200"} 
                    alt={`${character.name} portrait`}
                    className="w-16 h-16 rounded-full object-cover border-2 border-secondary"
                  />
                  <div className="ml-4">
                    <h3 className="font-medieval text-lg text-primary">{character.name}</h3>
                    <div className="text-sm text-foreground/80 font-ui">
                      {character.race} • {character.class} • Level {character.level}
                    </div>
                    <div className="mt-1">
                      <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded">
                        {character.faction}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="p-6 text-center border border-dashed border-primary/30 rounded-lg">
            <p className="text-foreground/60 mb-4">You haven't created any characters yet.</p>
            <Link href="/characters/new">
              <Button className="bg-primary text-primary-foreground">
                <i className="fas fa-plus mr-2"></i>Create Your First Character
              </Button>
            </Link>
          </div>
        )}
      </div>

      {/* Quick Links */}
      <div className="fantasy-border p-[2px] rounded-lg">
        <div className="bg-background rounded-lg p-6">
          <h2 className="text-xl font-medieval text-secondary mb-4">Quick Links</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link href="/characters-admin" className="p-4 bg-primary/10 border border-primary/30 rounded-lg flex items-center hover:bg-primary/20 transition">
              <i className="fas fa-users text-primary text-2xl mr-3"></i>
              <div>
                <h3 className="font-medieval text-foreground">Character List</h3>
                <p className="text-sm text-foreground/60 font-ui">View and manage all characters</p>
              </div>
            </Link>
            <Link href="/characters/new" className="p-4 bg-secondary/10 border border-secondary/30 rounded-lg flex items-center hover:bg-secondary/20 transition">
              <i className="fas fa-plus-circle text-secondary text-2xl mr-3"></i>
              <div>
                <h3 className="font-medieval text-foreground">New Character</h3>
                <p className="text-sm text-foreground/60 font-ui">Create a new character</p>
              </div>
            </Link>
            <Link href="/rules" className="p-4 bg-accent/10 border border-accent/30 rounded-lg flex items-center hover:bg-accent/20 transition">
              <i className="fas fa-dice-d20 text-accent text-2xl mr-3"></i>
              <div>
                <h3 className="font-medieval text-foreground">Game Rules</h3>
                <p className="text-sm text-foreground/60 font-ui">View Fantasy Fantasy rulebook</p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
