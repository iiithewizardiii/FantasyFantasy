import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { 
  Scroll, Settings, History, RefreshCw, Book, Users, 
  Calendar, Filter, Search, Bell, Clock, Feather, 
  Plus, Edit, Trash2, Eye, Bot, Tag, Zap, FileDown 
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";

function AITrainingSection() {
  const { toast } = useToast();
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  // Fetch Characters sheet data
  const { data: charData, refetch: refetchCharData, isLoading: charLoading, error: charError } = useQuery<{ content: string }>({
    queryKey: ["/api/sheets", "Char Doc"],
    retry: false,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const result = await refetchCharData();
      if (result.error) {
        throw result.error;
      }
      toast({
        title: "✅ Content Updated",
        description: "Latest data fetched from Google Sheets",
        duration: 3000,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to refresh content",
        variant: "destructive",
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleExportPDF = () => {
    if (!charData?.content) {
      toast({
        title: "No Content",
        description: "No content available to export",
        variant: "destructive",
      });
      return;
    }

    const content = charData.content;
    const lines = content.split('\n');
    
    // Create a simple text file for now (proper PDF would require jsPDF library)
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'char-doc.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast({
      title: "✅ Exported",
      description: "Content saved as text file",
      duration: 3000,
    });
  };

  return (
    <Card id="ai-training">
      <CardHeader>
        <CardTitle className="flex items-center">
          <Bot className="mr-2 text-accent" />
          AI Training
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="characters" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="characters" data-testid="tab-characters">Characters</TabsTrigger>
            <TabsTrigger value="world" data-testid="tab-world">World</TabsTrigger>
          </TabsList>
          
          <TabsContent value="characters" className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Character documentation and training data
              </p>
              <div className="flex gap-2">
                <Button
                  onClick={handleRefresh}
                  disabled={isRefreshing || charLoading}
                  variant="outline"
                  size="sm"
                  data-testid="button-update"
                >
                  <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                  Update
                </Button>
                <Button
                  onClick={handleExportPDF}
                  disabled={!charData?.content}
                  variant="outline"
                  size="sm"
                  data-testid="button-save-pdf"
                >
                  <FileDown className="mr-2 h-4 w-4" />
                  Save As PDF
                </Button>
              </div>
            </div>

            <Separator />

            <div className="bg-muted p-4 rounded-lg max-h-96 overflow-y-auto">
              {charLoading ? (
                <p className="text-sm text-muted-foreground">Loading content...</p>
              ) : charError ? (
                <div className="text-sm text-destructive">
                  <p className="font-semibold">Failed to load content from Google Sheets</p>
                  <p className="text-xs mt-1">Please check your connection and try refreshing.</p>
                </div>
              ) : charData?.content ? (
                <pre className="text-sm whitespace-pre-wrap font-mono" data-testid="text-char-content">
                  {charData.content}
                </pre>
              ) : (
                <p className="text-sm text-muted-foreground">No content available</p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="world" className="space-y-4">
            <p className="text-sm text-muted-foreground">
              World documentation coming soon...
            </p>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

export default function UserGuide() {
  const [location] = useLocation();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const { toast } = useToast();

  // Fetch current app stats for dynamic guide content
  const { data: stats, refetch: refetchStats } = useQuery<{
    totalEvents: number;
    activeEffects: number;
    thisWeek: number;
    aiAssisted: number;
  }>({
    queryKey: ["/api/stats"],
  });

  // Fetch categories for dynamic content
  const { data: categories = [], refetch: refetchCategories } = useQuery<any[]>({
    queryKey: ["/api/categories"],
  });

  const handleRefreshGuide = async () => {
    setIsRefreshing(true);
    
    try {
      // Refresh application data to update guide content
      await Promise.all([
        refetchStats(),
        refetchCategories(),
      ]);
      
      setLastUpdated(new Date());
      
      toast({
        title: "✅ Guide Refreshed",
        description: "User guide updated with latest application data",
        duration: 3000,
      });
      
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to refresh guide content",
        variant: "destructive",
      });
    } finally {
      setIsRefreshing(false);
    }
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
                  variant={location === "/admin" ? "default" : "ghost"}
                  className="flex items-center"
                  data-testid="button-admin-dashboard"
                >
                  <Settings className="mr-2 h-4 w-4" />
                  Admin Dashboard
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
            <Button 
              onClick={handleRefreshGuide}
              disabled={isRefreshing}
              variant="outline"
              size="sm"
              data-testid="button-refresh-guide"
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Refreshing...' : 'Refresh Guide'}
            </Button>
            <span className="text-sm text-muted-foreground">Thornveil Chronicles</span>
            <div className="w-2 h-2 bg-accent rounded-full animate-pulse"></div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6">
        
        {/* Guide Header */}
        <Card className="mb-8">
          <CardContent className="p-8">
            <div className="text-center space-y-4">
              <div className="flex items-center justify-center space-x-3">
                <Book className="text-primary text-4xl" />
                <h1 className="text-4xl font-bold font-serif">Fantasy Lore Engine</h1>
              </div>
              <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
                Your comprehensive guide to managing and experiencing the Chronicles of Thornveil. 
                Master the tools that shape the living history of our fantasy world.
              </p>
              <div className="flex items-center justify-center space-x-4 text-sm text-muted-foreground">
                <span>Last updated: {lastUpdated.toLocaleString()}</span>
                <Badge variant="outline">v2.0</Badge>
              </div>
              
              {/* Live Application Stats */}
              {stats && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 max-w-2xl mx-auto">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">{stats.totalEvents}</div>
                    <div className="text-xs text-muted-foreground">Total Events</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-accent">{stats.activeEffects}</div>
                    <div className="text-xs text-muted-foreground">Active Effects</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">{stats.thisWeek}</div>
                    <div className="text-xs text-muted-foreground">This Week</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-accent">{stats.aiAssisted}%</div>
                    <div className="text-xs text-muted-foreground">AI Assisted</div>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="grid lg:grid-cols-4 gap-6">
          
          {/* Table of Contents */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-lg">Quick Navigation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <a href="#getting-started" className="block text-sm hover:text-primary transition-colors">Getting Started</a>
              <a href="#player-features" className="block text-sm hover:text-primary transition-colors">Player Features</a>
              <a href="#admin-features" className="block text-sm hover:text-primary transition-colors">Admin Features</a>
              <a href="#ai-training" className="block text-sm hover:text-primary transition-colors">AI Training</a>
              <a href="#real-time-updates" className="block text-sm hover:text-primary transition-colors">Real-time Updates</a>
              <a href="#advanced-features" className="block text-sm hover:text-primary transition-colors">Advanced Features</a>
              <a href="#troubleshooting" className="block text-sm hover:text-primary transition-colors">Troubleshooting</a>
            </CardContent>
          </Card>

          {/* Main Guide Content */}
          <div className="lg:col-span-3 space-y-6">

            {/* Getting Started */}
            <Card id="getting-started">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Zap className="mr-2 text-accent" />
                  Getting Started
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p>Welcome to the Fantasy Lore Engine! This powerful content management system helps you create, manage, and experience the evolving timeline of Thornveil.</p>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <h4 className="font-semibold flex items-center">
                      <History className="mr-2 h-4 w-4" />
                      For Players
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      Experience the rich history of Thornveil through our interactive timeline. 
                      View published events, filter by categories, and stay updated with real-time notifications.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-semibold flex items-center">
                      <Settings className="mr-2 h-4 w-4" />
                      For Administrators
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      Create and manage lore events, set up auto-publishing schedules, 
                      organize content with categories, and leverage AI assistance for content creation.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Player Features */}
            <Card id="player-features">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Users className="mr-2 text-accent" />
                  Player Features
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                
                <div className="space-y-3">
                  <h4 className="font-semibold flex items-center">
                    <History className="mr-2 h-4 w-4" />
                    Timeline Viewing
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    The Player Timeline shows all published events in chronological order, creating a living history of Thornveil.
                  </p>
                  <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1 ml-4">
                    <li><strong>Event Cards:</strong> Each event displays title, description, date, location, and participants</li>
                    <li><strong>Effects Display:</strong> See how events impact characters, realms, races, and factions</li>
                    <li><strong>Category Colors:</strong> Visual coding helps identify event types at a glance</li>
                    <li><strong>Chronological Order:</strong> Events are ordered by their in-world dates, not creation dates</li>
                  </ul>
                </div>

                <Separator />

                <div className="space-y-3">
                  <h4 className="font-semibold flex items-center">
                    <Filter className="mr-2 h-4 w-4" />
                    Filtering & Search
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Find specific events or explore themed content using powerful filtering options.
                  </p>
                  <div className="grid md:grid-cols-3 gap-3">
                    <div>
                      <Badge variant="outline" className="mb-2">Category Filter</Badge>
                      <p className="text-xs text-muted-foreground">
                        Filter by event types like Character, Political, Military, Environmental, or Relational events
                      </p>
                    </div>
                    <div>
                      <Badge variant="outline" className="mb-2">Realm Filter</Badge>
                      <p className="text-xs text-muted-foreground">
                        Focus on events from specific realms or regions within Thornveil
                      </p>
                    </div>
                    <div>
                      <Badge variant="outline" className="mb-2">Text Search</Badge>
                      <p className="text-xs text-muted-foreground">
                        Search through event titles, descriptions, locations, and participant names
                      </p>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <h4 className="font-semibold flex items-center">
                    <Bell className="mr-2 h-4 w-4" />
                    Real-time Updates
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Stay connected with live updates as new events are published to the timeline.
                  </p>
                  <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1 ml-4">
                    <li><strong>Live Notifications:</strong> Get instant alerts when events are auto-published</li>
                    <li><strong>Auto-refresh:</strong> Timeline updates automatically without page reload</li>
                    <li><strong>Connection Status:</strong> Visual indicator shows real-time connection status</li>
                  </ul>
                </div>

              </CardContent>
            </Card>

            {/* Admin Features */}
            <Card id="admin-features">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Settings className="mr-2 text-accent" />
                  Administrator Features
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">

                <div className="space-y-3">
                  <h4 className="font-semibold flex items-center">
                    <Plus className="mr-2 h-4 w-4" />
                    Event Creation & Management
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Create rich, detailed events that shape the world of Thornveil.
                  </p>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <h5 className="text-sm font-medium">Core Event Fields</h5>
                      <ul className="text-xs text-muted-foreground list-disc list-inside space-y-1">
                        <li><strong>Title & Description:</strong> Define the event name and detailed narrative</li>
                        <li><strong>Event Date:</strong> Set the in-world date when the event occurred</li>
                        <li><strong>Location:</strong> Specify where the event took place</li>
                        <li><strong>Participants:</strong> List characters, factions, or entities involved</li>
                      </ul>
                    </div>
                    <div className="space-y-2">
                      <h5 className="text-sm font-medium">Publishing Controls</h5>
                      <ul className="text-xs text-muted-foreground list-disc list-inside space-y-1">
                        <li><strong>Draft Status:</strong> Work on events before publishing</li>
                        <li><strong>Immediate Publishing:</strong> Make events live instantly</li>
                        <li><strong>Auto-Share:</strong> Enable sharing to external platforms</li>
                        <li><strong>Category Assignment:</strong> Organize events by type</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <h4 className="font-semibold flex items-center">
                    <Clock className="mr-2 h-4 w-4" />
                    Scheduled Auto-Publishing
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Schedule events to automatically publish at specific times, perfect for timed reveals and story progression.
                  </p>
                  <div className="bg-muted p-4 rounded-lg space-y-2">
                    <h5 className="text-sm font-medium">How Auto-Publishing Works</h5>
                    <ol className="text-xs text-muted-foreground list-decimal list-inside space-y-1">
                      <li>Create an event and set status to "Draft"</li>
                      <li>Set a future date and time for automatic publishing</li>
                      <li>The system checks every minute for events ready to publish</li>
                      <li>Events automatically go live and notify all connected users</li>
                      <li>Published events appear on the timeline with real-time updates</li>
                    </ol>
                    <p className="text-xs text-muted-foreground mt-2">
                      <strong>Note:</strong> Scheduled times must be at least 5 minutes in the future, and already-published events cannot be scheduled.
                    </p>
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <h4 className="font-semibold flex items-center">
                    <Feather className="mr-2 h-4 w-4" />
                    Effects System
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Track how events impact the world through a comprehensive effects system.
                  </p>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <h5 className="text-sm font-medium">Target Types</h5>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="secondary">Character</Badge>
                        <Badge variant="secondary">Realm</Badge>
                        <Badge variant="secondary">Race</Badge>
                        <Badge variant="secondary">Faction</Badge>
                        <Badge variant="secondary">Veil</Badge>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <h5 className="text-sm font-medium">Effect Types</h5>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline">Reputation</Badge>
                        <Badge variant="outline">Power</Badge>
                        <Badge variant="outline">Stability</Badge>
                        <Badge variant="outline">Economy</Badge>
                        <Badge variant="outline">Military</Badge>
                        <Badge variant="outline">Magic</Badge>
                        <Badge variant="outline">Influence</Badge>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Each effect includes a target, type, value (positive/negative), and optional description. 
                    Effects are displayed on both the admin dashboard and public timeline.
                  </p>
                </div>

                <Separator />

                <div className="space-y-3">
                  <h4 className="font-semibold flex items-center">
                    <Tag className="mr-2 h-4 w-4" />
                    Category Management
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Organize events with custom categories that include names, colors, and descriptions.
                  </p>
                  <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1 ml-4">
                    <li><strong>Custom Colors:</strong> Each category has a unique color for visual identification</li>
                    <li><strong>Flexible Organization:</strong> Create categories that match your world's themes</li>
                    <li><strong>Easy Management:</strong> Edit or delete categories as your needs evolve</li>
                    <li><strong>Event Assignment:</strong> All events must be assigned to a category</li>
                  </ul>
                </div>

                <Separator />

                <div className="space-y-3">
                  <h4 className="font-semibold flex items-center">
                    <Bot className="mr-2 h-4 w-4" />
                    AI Assistant Integration
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Leverage artificial intelligence to enhance your content creation process.
                  </p>
                  <div className="bg-accent/10 p-4 rounded-lg space-y-2">
                    <h5 className="text-sm font-medium">AI Capabilities</h5>
                    <ul className="text-xs text-muted-foreground list-disc list-inside space-y-1">
                      <li>Generate content suggestions based on existing lore</li>
                      <li>Enhance event descriptions with rich narrative details</li>
                      <li>Maintain consistency across your world's timeline</li>
                      <li>Suggest effects and consequences for events</li>
                    </ul>
                    <p className="text-xs text-muted-foreground mt-2">
                      <strong>Note:</strong> AI features require API configuration and are optional enhancements to your workflow.
                    </p>
                  </div>
                </div>

              </CardContent>
            </Card>

            {/* AI Training */}
            <AITrainingSection />

            {/* Real-time Updates */}
            <Card id="real-time-updates">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Bell className="mr-2 text-accent" />
                  Real-time Updates System
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  The Lore Engine uses WebSocket technology to provide instant updates across all connected users, 
                  ensuring everyone sees new content as soon as it's published.
                </p>

                <div className="space-y-3">
                  <h4 className="font-semibold">What Updates in Real-time</h4>
                  <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1 ml-4">
                    <li><strong>Auto-published Events:</strong> When scheduled events go live, all users receive instant notifications</li>
                    <li><strong>Timeline Refresh:</strong> The timeline automatically updates to show new events without page reload</li>
                    <li><strong>Connection Status:</strong> Visual indicators show when you're connected to live updates</li>
                    <li><strong>Admin Actions:</strong> Dashboard statistics and event lists update immediately</li>
                  </ul>
                </div>

                <div className="space-y-3">
                  <h4 className="font-semibold">Understanding Notifications</h4>
                  <div className="space-y-2">
                    <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 p-3 rounded-lg">
                      <p className="text-sm font-medium">📜 Event Auto-Published!</p>
                      <p className="text-xs text-muted-foreground">Appears when a scheduled event goes live on the timeline</p>
                    </div>
                    <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 p-3 rounded-lg">
                      <p className="text-sm font-medium">🔗 Connected</p>
                      <p className="text-xs text-muted-foreground">Confirms your connection to real-time updates when you first load the page</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Advanced Features */}
            <Card id="advanced-features">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Zap className="mr-2 text-accent" />
                  Advanced Features
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">

                <div className="space-y-3">
                  <h4 className="font-semibold">Audit Trail & History</h4>
                  <p className="text-sm text-muted-foreground">
                    Every action in the system is logged for accountability and tracking. The audit system records:
                  </p>
                  <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1 ml-4">
                    <li>Event creation, modification, and deletion</li>
                    <li>Auto-publishing activities with timestamps</li>
                    <li>Category management changes</li>
                    <li>User actions and system events</li>
                  </ul>
                </div>

                <Separator />

                <div className="space-y-3">
                  <h4 className="font-semibold">Data Export & Backup</h4>
                  <p className="text-sm text-muted-foreground">
                    Your lore is valuable! The system maintains comprehensive backups and supports data export for:
                  </p>
                  <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1 ml-4">
                    <li>Timeline exports for sharing or archival</li>
                    <li>Event data in multiple formats</li>
                    <li>Category and effects data</li>
                    <li>Complete database backups</li>
                  </ul>
                </div>

                <Separator />

                <div className="space-y-3">
                  <h4 className="font-semibold">Performance & Scalability</h4>
                  <p className="text-sm text-muted-foreground">
                    The Lore Engine is designed to handle extensive timelines and multiple concurrent users:
                  </p>
                  <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1 ml-4">
                    <li>Efficient pagination for large event collections</li>
                    <li>Optimized database queries for fast loading</li>
                    <li>Caching systems for improved performance</li>
                    <li>Responsive design for all device types</li>
                  </ul>
                </div>

              </CardContent>
            </Card>

            {/* Troubleshooting */}
            <Card id="troubleshooting">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <RefreshCw className="mr-2 text-accent" />
                  Troubleshooting
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">

                <div className="space-y-3">
                  <h4 className="font-semibold">Common Issues</h4>
                  
                  <div className="space-y-4">
                    <div>
                      <h5 className="text-sm font-medium">Real-time Updates Not Working</h5>
                      <ul className="text-xs text-muted-foreground list-disc list-inside space-y-1 ml-4">
                        <li>Check the connection indicator in the header - it should show a pulsing dot</li>
                        <li>Refresh the page to reestablish WebSocket connection</li>
                        <li>Ensure your firewall allows WebSocket connections</li>
                        <li>Try switching between HTTP and HTTPS if available</li>
                      </ul>
                    </div>

                    <div>
                      <h5 className="text-sm font-medium">Scheduled Publishing Issues</h5>
                      <ul className="text-xs text-muted-foreground list-disc list-inside space-y-1 ml-4">
                        <li>Ensure scheduled time is at least 5 minutes in the future</li>
                        <li>Verify event status is set to "Draft" (published events cannot be scheduled)</li>
                        <li>Check that date and time are in the correct timezone</li>
                        <li>Remember: the system checks every minute, so events may publish up to 60 seconds after scheduled time</li>
                      </ul>
                    </div>

                    <div>
                      <h5 className="text-sm font-medium">Timeline Not Loading</h5>
                      <ul className="text-xs text-muted-foreground list-disc list-inside space-y-1 ml-4">
                        <li>Clear your browser cache and refresh the page</li>
                        <li>Check if you have published events (drafts won't appear on public timeline)</li>
                        <li>Try removing filters to see all events</li>
                        <li>Verify your internet connection is stable</li>
                      </ul>
                    </div>

                    <div>
                      <h5 className="text-sm font-medium">Form Submission Errors</h5>
                      <ul className="text-xs text-muted-foreground list-disc list-inside space-y-1 ml-4">
                        <li>Ensure all required fields are filled (title, description, category, date)</li>
                        <li>Check that date formats are valid</li>
                        <li>Verify category selection is made</li>
                        <li>Look for error messages under form fields</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <h4 className="font-semibold">Getting Help</h4>
                  <p className="text-sm text-muted-foreground">
                    If you're experiencing issues not covered here:
                  </p>
                  <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1 ml-4">
                    <li>Try refreshing this guide using the "Refresh Guide" button</li>
                    <li>Check browser console for error messages (F12 → Console tab)</li>
                    <li>Verify all required permissions and access levels</li>
                    <li>Contact your system administrator for technical support</li>
                  </ul>
                </div>

              </CardContent>
            </Card>

            {/* Footer */}
            <Card>
              <CardContent className="p-6 text-center space-y-3">
                <div className="flex items-center justify-center space-x-2">
                  <Scroll className="text-primary" />
                  <span className="font-semibold">Fantasy Lore Engine</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  Crafting the Chronicles of Thornveil • Last updated: {lastUpdated.toLocaleDateString()}
                </p>
                <div className="flex items-center justify-center space-x-4">
                  <Badge variant="outline">Production Ready</Badge>
                  <Badge variant="outline">Real-time Enabled</Badge>
                  <Badge variant="outline">AI Enhanced</Badge>
                </div>
              </CardContent>
            </Card>

          </div>

        </div>

      </div>
    </div>
  );
}