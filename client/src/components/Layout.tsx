import { Link, useLocation } from "wouter";
import { ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { ChevronDown, LogOut, User } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import ffLogo from "@assets/FF_Logo_PG_Hat3_transparent_256_1769801823393.png";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location, setLocation] = useLocation();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { toast } = useToast();

  const logoutMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/auth/logout");
    },
    onSuccess: () => {
      // Clear all queries to ensure no data persists after logout
      queryClient.clear();
      toast({
        title: "Success",
        description: "Logged out successfully",
      });
      setLocation("/login");
    },
  });

  return (
    <div className="flex flex-col min-h-screen">
      {/* Header */}
      <header className="bg-background border-b border-primary/40 shadow-lg">
        <div className="container mx-auto px-4 py-3 flex justify-between items-center">
          <Link href="/" className="flex items-center space-x-2 hover:opacity-80 transition" data-testid="link-logo">
            <img src={ffLogo} alt="Fantasy Fantasy Logo" className="h-10 w-10 object-contain" />
            <h1 className="text-2xl md:text-3xl font-medieval text-primary">Fantasy Fantasy</h1>
          </Link>
          <nav>
            <ul className="flex space-x-6 font-ui items-center">
              <li>
                <Link href="/" className={`text-foreground hover:text-secondary transition ${location === '/' ? 'text-primary font-bold' : ''}`} data-testid="link-dashboard">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link href="/leaderboards" className={`text-foreground hover:text-secondary transition ${location === '/leaderboards' ? 'text-primary font-bold' : ''}`} data-testid="link-leaderboards">
                  Leaderboards
                </Link>
              </li>
              <li>
                <Link href="/characters" className={`text-foreground hover:text-secondary transition ${location === '/characters' ? 'text-primary font-bold' : ''}`} data-testid="link-characters">
                  Characters
                </Link>
              </li>
              {isAdmin && (
                <li>
                  <DropdownMenu>
                    <DropdownMenuTrigger className={`flex items-center gap-1 text-foreground hover:text-secondary transition ${location.startsWith('/characters-admin') || location.startsWith('/abilities') || location.startsWith('/traits') || location.startsWith('/npcs') || location.startsWith('/npc-editor') ? 'text-primary font-bold' : ''}`}>
                      CharactersAdmin <ChevronDown className="h-4 w-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem asChild>
                        <Link href="/characters-admin" className="w-full cursor-pointer">
                          CharactersAdmin
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/abilities" className="w-full cursor-pointer">
                          Abilities
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/traits" className="w-full cursor-pointer">
                          Traits
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/npcs" className="w-full cursor-pointer">
                          NPCs
                        </Link>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              )}
              <li>
                <Link href="/factions" className={`text-foreground hover:text-secondary transition ${location.startsWith('/factions') ? 'text-primary font-bold' : ''}`} data-testid="link-factions">
                  Factions
                </Link>
              </li>
              <li>
                <Link href="/gear" className={`text-foreground hover:text-secondary transition ${location.startsWith('/gear') ? 'text-primary font-bold' : ''}`} data-testid="link-gear">
                  Gear
                </Link>
              </li>
              <li>
                <Link href="/rules" className={`text-foreground hover:text-secondary transition ${location.startsWith('/rules') ? 'text-primary font-bold' : ''}`}>
                  Rules
                </Link>
              </li>
              <li>
                <Link href="/chronicles" className={`text-foreground hover:text-secondary transition ${location.startsWith('/chronicles') ? 'text-primary font-bold' : ''}`} data-testid="link-chronicles">
                  Chronicles
                </Link>
              </li>
              <li>
                <DropdownMenu>
                  <DropdownMenuTrigger className={`flex items-center gap-1 text-foreground hover:text-secondary transition ${location.startsWith('/settings') || location.startsWith('/images') || location.startsWith('/users') || location.startsWith('/admin') ? 'text-primary font-bold' : ''}`}>
                    Settings <ChevronDown className="h-4 w-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem asChild>
                      <Link href="/settings" className="w-full cursor-pointer">
                        AI Assistants
                      </Link>
                    </DropdownMenuItem>
                    {isAdmin && (
                      <>
                        <DropdownMenuItem asChild>
                          <Link href="/images" className="w-full cursor-pointer" data-testid="link-images">
                            Images
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href="/users" className="w-full cursor-pointer" data-testid="link-users">
                            Users
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href="/admin" className="w-full cursor-pointer" data-testid="link-admin">
                            CMS Admin
                          </Link>
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
              {isAuthenticated ? (
                <li>
                  <DropdownMenu>
                    <DropdownMenuTrigger className="flex items-center gap-1 text-foreground hover:text-secondary transition">
                      <User className="h-4 w-4" />
                      {user?.username} <ChevronDown className="h-4 w-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem disabled>
                        <span className="text-xs text-muted-foreground">{user?.email}</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem disabled>
                        <span className="text-xs text-muted-foreground capitalize">Role: {user?.role}</span>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => logoutMutation.mutate()}
                        disabled={logoutMutation.isPending}
                        data-testid="button-logout"
                      >
                        <LogOut className="h-4 w-4 mr-2" />
                        {logoutMutation.isPending ? "Logging out..." : "Logout"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              ) : (
                <>
                  <li>
                    <Link href="/login">
                      <Button variant="ghost" size="sm" data-testid="button-nav-login">
                        Login
                      </Button>
                    </Link>
                  </li>
                  <li>
                    <Link href="/signup">
                      <Button variant="default" size="sm" data-testid="button-nav-signup">
                        Sign Up
                      </Button>
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow container mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  );
}
