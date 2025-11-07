import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Scroll, Settings, History, Book, User, LogOut, Map } from "lucide-react";
import { Link, useLocation } from "wouter";
import Timeline from "@/components/Timeline";
import FeedFilters from "@/components/FeedFilters";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient, getQueryFn } from "@/lib/queryClient";
import type { User as UserType } from "@shared/schema";

export default function PlayerTimeline() {
  const [location, setLocation] = useLocation();
  const [filters, setFilters] = useState({
    category: "",
    location: "",
    search: "",
    sortBy: "date"
  });
  const { toast } = useToast();

  // Check authentication status
  const userQuery = useQuery<UserType | null>({
    queryKey: ['/api/user'],
    queryFn: getQueryFn({ on401: 'returnNull' }),
    retry: false,
    staleTime: 0, // Always fresh
    refetchOnMount: 'always', // Force refetch on mount
    refetchOnWindowFocus: false,
  });

  const isAuthenticated = !!userQuery.data;
  const username = userQuery.data?.username;

  // Logout mutation
  const logoutMutation = useMutation({
    mutationFn: () => apiRequest('POST', '/api/logout', {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user'] });
      toast({
        title: 'Success',
        description: 'Logged out successfully',
      });
      setLocation('/login');
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to logout',
        variant: 'destructive',
      });
    },
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation Header */}
      <header className="bg-card border-b border-border px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Scroll className="text-primary text-2xl" />
              <h1 className="text-xl font-bold">Lore Engine</h1>
            </div>
            <div className="hidden md:flex items-center space-x-6">
              <Link href="/timeline">
                <Button 
                  variant={location === "/timeline" ? "default" : "ghost"}
                  className="flex items-center"
                  data-testid="button-player-timeline"
                >
                  <History className="mr-2 h-4 w-4" />
                  Player Timeline
                </Button>
              </Link>
              <Link href="/map">
                <Button 
                  variant={location === "/map" ? "default" : "ghost"}
                  className="flex items-center"
                  data-testid="button-map"
                >
                  <Map className="mr-2 h-4 w-4" />
                  Map
                </Button>
              </Link>
              <Link href="/guide">
                <Button 
                  variant={location === "/guide" ? "default" : "ghost"}
                  className="flex items-center"
                  data-testid="button-user-guide"
                >
                  <Book className="mr-2 h-4 w-4" />
                  User Guide
                </Button>
              </Link>
              <Link href="/admin">
                <Button 
                  variant={location === "/admin" || location === "/" ? "default" : "ghost"}
                  className="flex items-center"
                  data-testid="button-admin-dashboard"
                >
                  <Settings className="mr-2 h-4 w-4" />
                  Admin Dashboard
                </Button>
              </Link>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <span className="text-sm text-muted-foreground">Thornveil Chronicles</span>
            <div className="w-2 h-2 bg-accent rounded-full animate-pulse"></div>
            
            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="flex items-center space-x-2"
                  data-testid="button-user-menu"
                >
                  <User className="h-4 w-4" />
                  <span className="hidden sm:inline text-sm">
                    {username || 'User'}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem disabled className="font-medium">
                  <User className="mr-2 h-4 w-4" />
                  {username || 'User'}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={() => logoutMutation.mutate()}
                  disabled={logoutMutation.isPending}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  data-testid="button-logout"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  {logoutMutation.isPending ? 'Logging out...' : 'Logout'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6">
        
        {/* Player Header */}
        <Card className="mb-6">
          <CardContent className="p-6">
            {/* Hero Banner */}
            <div className="relative h-32 bg-gradient-to-r from-secondary via-primary to-accent rounded-md mb-4 overflow-hidden">
              <div className="absolute inset-0 bg-black/20"></div>
              <div className="absolute bottom-4 left-4 text-white">
                <h2 className="text-2xl font-bold font-serif">Chronicles of Thornveil</h2>
                <p className="text-sm opacity-90">Live lore feed • Updated in real-time</p>
              </div>
            </div>
            
            {/* Filter Controls */}
            <FeedFilters filters={filters} onFiltersChange={setFilters} />
          </CardContent>
        </Card>
        
        {/* Timeline */}
        <Timeline filters={filters} />
      </div>
    </div>
  );
}
