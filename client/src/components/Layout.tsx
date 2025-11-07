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
          <div className="flex items-center space-x-2">
            <i className="fas fa-dice-d20 text-secondary text-3xl"></i>
            <h1 className="text-2xl md:text-3xl font-medieval text-primary">Fantasy Fantasy</h1>
          </div>
          <nav>
            <ul className="flex space-x-6 font-ui items-center">
              <li>
                <Link href="/" className={`text-foreground hover:text-secondary transition ${location === '/' ? 'text-primary font-bold' : ''}`} data-testid="link-dashboard">
                  Dashboard
                </Link>
              </li>
              {isAdmin && (
                <li>
                  <Link href="/admin-dashboard" className={`text-foreground hover:text-secondary transition ${location === '/admin-dashboard' ? 'text-primary font-bold' : ''}`} data-testid="link-admin-dashboard">
                    AdminDash
                  </Link>
                </li>
              )}
              {isAdmin && (
                <li>
                  <DropdownMenu>
                    <DropdownMenuTrigger className={`flex items-center gap-1 text-foreground hover:text-secondary transition ${location.startsWith('/characters') || location.startsWith('/abilities') || location.startsWith('/traits') || location.startsWith('/npcs') || location.startsWith('/npc-editor') ? 'text-primary font-bold' : ''}`}>
                      Characters <ChevronDown className="h-4 w-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem asChild>
                        <Link href="/characters" className="w-full cursor-pointer">
                          Characters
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
                <Link href="/breeding" className={`text-foreground hover:text-secondary transition ${location.startsWith('/breeding') ? 'text-primary font-bold' : ''}`}>
                  Breeding
                </Link>
              </li>
              <li>
                <DropdownMenu>
                  <DropdownMenuTrigger className={`flex items-center gap-1 text-foreground hover:text-secondary transition ${location.startsWith('/rewards') || location.startsWith('/reward-editor') || location.startsWith('/loot-tables') || location.startsWith('/loot-table-editor') ? 'text-primary font-bold' : ''}`}>
                    Rewards <ChevronDown className="h-4 w-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem asChild>
                      <Link href="/rewards" className="w-full cursor-pointer">
                        Rewards
                      </Link>
                    </DropdownMenuItem>
                    {isAdmin && (
                      <DropdownMenuItem asChild>
                        <Link href="/loot-tables" className="w-full cursor-pointer">
                          Loot Tables
                        </Link>
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
              <li>
                <Link href="/rules" className={`text-foreground hover:text-secondary transition ${location.startsWith('/rules') ? 'text-primary font-bold' : ''}`}>
                  Rules
                </Link>
              </li>
              <li>
                <Link href="/games" className={`text-foreground hover:text-secondary transition ${location.startsWith('/games') ? 'text-primary font-bold' : ''}`} data-testid="link-games">
                  Games
                </Link>
              </li>
              <li>
                <Link href="/chronicles" className={`text-foreground hover:text-secondary transition ${location.startsWith('/chronicles') ? 'text-primary font-bold' : ''}`} data-testid="link-chronicles">
                  Chronicles
                </Link>
              </li>
              <li>
                <a href="#" className="text-foreground hover:text-secondary transition">
                  Campaigns
                </a>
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
