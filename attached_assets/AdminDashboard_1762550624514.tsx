import React, { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Scroll, Settings, History, Sparkles, Calendar, Shield, Coins, Bot, Book, Images, User, LogOut, Zap, Map, MapPin, Users } from "lucide-react";
import { Link, useLocation } from "wouter";
import AdminEventForm from "@/components/AdminEventForm";
import EventTable from "@/components/EventTable";
import CategoryManager from "@/components/CategoryManager";
import UserManager from "@/components/UserManager";
import AuditTrail from "@/components/AuditTrail";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient, getQueryFn } from "@/lib/queryClient";
import type { User as UserType } from "@shared/schema";

export default function AdminDashboard() {
  const [location, setLocation] = useLocation();
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState<any>(null);
  const { toast } = useToast();

  // Handle URL parameters for automatic edit mode
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const editEventId = urlParams.get('edit');
    
    if (editEventId && !showEventForm && !editingEvent) {
      console.log('Auto-opening edit form for event:', editEventId);
      // Clean up URL first to prevent re-triggers
      window.history.replaceState({}, document.title, '/admin');
      
      // Fetch the event and open edit form
      fetch(`/api/events/${editEventId}`)
        .then(response => {
          if (!response.ok) {
            throw new Error(`Failed to fetch event: ${response.status}`);
          }
          return response.json();
        })
        .then(event => {
          console.log('Successfully loaded event for editing:', event.title);
          setEditingEvent(event);
          setShowEventForm(true);
        })
        .catch(error => {
          console.error('Failed to load event for editing:', error);
          toast({
            title: "Error",
            description: "Failed to load event for editing",
            variant: "destructive",
          });
        });
    }
  }, [location, showEventForm, editingEvent, toast]);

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
    mutationFn: async () => {
      await apiRequest('POST', '/api/logout');
    },
    onSuccess: () => {
      // Clear all queries to reset authentication state
      queryClient.clear();
      toast({
        title: "Logged out",
        description: "You have been successfully logged out",
      });
      setLocation('/login');
    },
    onError: (error: any) => {
      toast({
        title: "Logout Error",
        description: error.message || "Failed to logout",
        variant: "destructive",
      });
    },
  });

  // Auto event generation mutation
  const autoEventMutation = useMutation({
    mutationFn: async () => {
      const config = {
        googleSheetsId: "1aFycx_8inIs8gknfA_JnXkCDWFA-xjIlSOXYJ04rhQA", // User's formatted Google Sheets
        googleDocsId: "1saDdbc8FemEDIpixn7H5Ikp-dturRsKCX-qe6QYJr9M", // Your Google Doc for lore events 
        aiPromptConfig: {
          systemPrompt: "You are a fantasy lore generator for the world of Thornveil. Create immersive events that fit the dark fantasy setting with political intrigue, magical elements, and complex character relationships. You must respond with valid json format.",
          userPromptTemplate: "", // Use default template from backend which includes location context
          maxTokens: 2048,
          temperature: 0.8
        },
        autoPublish: false,
        scheduledPublishDelay: 0
      };
      
      const response = await apiRequest('POST', '/api/automation/generate-event', { config });
      return await response.json();
    },
    onSuccess: (result) => {
      // Invalidate events cache to refresh the event list
      queryClient.invalidateQueries({ queryKey: ['/api/events'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      
      const eventTitle = result?.data?.createdEvent?.title || result?.data?.aiContent?.title || "a new event";
      const googleDocsOutput = result?.data?.googleDocsOutput;
      
      let description = `Successfully created "${eventTitle}" using AI`;
      if (googleDocsOutput?.documentUrl) {
        description += ` • View Google Doc: ${googleDocsOutput.documentUrl}`;
      }
      
      toast({
        title: "Auto Event Generated! ✨",
        description: description,
      });
    },
    onError: (error: any) => {
      console.error("Auto event generation error:", error);
      // Extract more specific error information
      const errorMessage = error.message || "Failed to generate automated event";
      const isConfigError = errorMessage.includes("Google Sheets") || errorMessage.includes("404") || errorMessage.includes("not found");
      
      toast({
        title: "Auto Event Failed",
        description: isConfigError 
          ? "Unable to access Google Sheets. Please check your configuration and sharing permissions."
          : errorMessage,
        variant: "destructive",
      });
    },
  });

  // Stats queries
  const { data: stats } = useQuery<{
    totalEvents: number;
    activeEffects: number;
    totalUsers: number;
    uniqueLocations: number;
  }>({
    queryKey: ["/api/stats"],
  });

  // Handler for editing events
  const handleEditEvent = (event: any) => {
    setEditingEvent(event);
    setShowEventForm(true);
  };

  // Handler for closing the form
  const handleCloseForm = () => {
    setShowEventForm(false);
    setEditingEvent(null);
  };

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
              <Link href="/admin/images">
                <Button 
                  variant={location === "/admin/images" ? "default" : "ghost"}
                  className="flex items-center"
                  data-testid="button-image-manager"
                >
                  <Images className="mr-2 h-4 w-4" />
                  Images
                </Button>
              </Link>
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
        {/* Admin Header Section */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold mb-2">Admin Dashboard</h2>
                <p className="text-muted-foreground">Manage lore events, categories, and world effects for Thornveil</p>
              </div>
              <div className="flex items-center space-x-3">
                <Button 
                  onClick={() => autoEventMutation.mutate()}
                  disabled={autoEventMutation.isPending}
                  variant="outline"
                  className="border-accent text-accent hover:bg-accent hover:text-accent-foreground"
                  data-testid="button-auto-event"
                >
                  {autoEventMutation.isPending ? (
                    <>
                      <Bot className="mr-2 h-4 w-4 animate-pulse" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Zap className="mr-2 h-4 w-4" />
                      Auto Event
                    </>
                  )}
                </Button>
                <Button 
                  onClick={() => {
                    setEditingEvent(null);
                    setShowEventForm(true);
                  }}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground"
                  data-testid="button-create-event"
                >
                  <Sparkles className="mr-2 h-4 w-4" />
                  Create Event
                </Button>
              </div>
            </div>
            
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Events</p>
                      <p className="text-2xl font-bold" data-testid="text-total-events">
                        {stats?.totalEvents || 0}
                      </p>
                    </div>
                    <Scroll className="text-primary text-xl" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Active Effects</p>
                      <p className="text-2xl font-bold" data-testid="text-active-effects">
                        {stats?.activeEffects || 0}
                      </p>
                    </div>
                    <Sparkles className="text-accent text-xl" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Users</p>
                      <p className="text-2xl font-bold" data-testid="text-total-users">
                        {stats?.totalUsers || 0}
                      </p>
                    </div>
                    <Users className="text-primary text-xl" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Locations</p>
                      <p className="text-2xl font-bold" data-testid="text-unique-locations">
                        {stats?.uniqueLocations || 0}
                      </p>
                    </div>
                    <MapPin className="text-accent text-xl" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>

        {/* Main Admin Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Management Panel */}
          <div className="lg:col-span-2 space-y-6">
            
            <Tabs defaultValue="events" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="events" data-testid="tab-events">Events</TabsTrigger>
                <TabsTrigger value="users" data-testid="tab-users">Users</TabsTrigger>
              </TabsList>
              
              <TabsContent value="events" className="space-y-6">
                {/* Event Creation/Edit Form */}
                {showEventForm && (
                  <AdminEventForm 
                    onClose={handleCloseForm} 
                    event={editingEvent}
                  />
                )}
                
                {/* Recent Events Table */}
                <EventTable onEdit={handleEditEvent} />
              </TabsContent>
              
              <TabsContent value="users" className="space-y-6">
                {/* User Management */}
                <UserManager />
              </TabsContent>
            </Tabs>
          </div>
          
          {/* Sidebar Panels */}
          <div className="space-y-6">
            
            {/* Category Manager */}
            <CategoryManager />
            
            {/* AI Assistance Panel */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Bot className="mr-2 text-accent" />
                  AI Assistant
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  variant="secondary" 
                  className="w-full justify-start"
                  data-testid="button-ai-draft-event"
                >
                  <Sparkles className="mr-2 h-4 w-4 text-accent" />
                  <div className="text-left">
                    <div className="text-sm">Draft Event</div>
                    <div className="text-xs text-muted-foreground">Generate event content from prompts</div>
                  </div>
                </Button>
                
                <Button 
                  variant="secondary" 
                  className="w-full justify-start"
                  data-testid="button-ai-validate-lore"
                >
                  <Shield className="mr-2 h-4 w-4 text-accent" />
                  <div className="text-left">
                    <div className="text-sm">Validate Lore</div>
                    <div className="text-xs text-muted-foreground">Check for consistency issues</div>
                  </div>
                </Button>
                
                <Button 
                  variant="secondary" 
                  className="w-full justify-start"
                  data-testid="button-ai-suggest-effects"
                >
                  <Sparkles className="mr-2 h-4 w-4 text-accent" />
                  <div className="text-left">
                    <div className="text-sm">Suggest Effects</div>
                    <div className="text-xs text-muted-foreground">Recommend event consequences</div>
                  </div>
                </Button>
              </CardContent>
            </Card>
            
            {/* Audit Trail */}
            <AuditTrail />
          </div>
        </div>
      </div>
    </div>
  );
}
