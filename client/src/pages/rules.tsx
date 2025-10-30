import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, Book, Calculator, Users, Zap, Gift, Box, Crown, Flame, Sparkles, Printer, Castle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Section {
  id: string;
  title: string;
  icon: string;
  color: string;
  content: {
    overview: string;
    mechanics: string[];
    formulas: string[];
    dataFlow: string;
  };
}

const defaultSections: Section[] = [
  {
    id: "characters",
    title: "Character Management System",
    icon: "Users",
    color: "bg-blue-100 text-blue-800",
    content: {
      overview: "Core system for creating and managing player characters. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["Character creation and management", "Stat allocation system", "Portrait and identity tracking"],
      formulas: ["27-point buy system", "Stat costs from 8-15"],
      dataFlow: "Character creation → Validation → Storage"
    }
  },
  {
    id: "abilities",
    title: "Abilities System",
    icon: "Zap",
    color: "bg-purple-100 text-purple-800",
    content: {
      overview: "Ability management with effects. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["Ability creation", "Effect system", "Targeting logic"],
      formulas: ["Effect duration calculations", "Cost formulas"],
      dataFlow: "Ability creation → Effect definition → Assignment"
    }
  },
  {
    id: "traits",
    title: "Traits System",
    icon: "Crown",
    color: "bg-green-100 text-green-800",
    content: {
      overview: "Passive character traits. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["Trait assignment", "Passive effects"],
      formulas: ["Maximum 15 traits per character"],
      dataFlow: "Trait creation → Assignment → Effect application"
    }
  },
  {
    id: "npcs",
    title: "NPC Management",
    icon: "Users",
    color: "bg-orange-100 text-orange-800",
    content: {
      overview: "Non-player character system. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["NPC creation", "Role classification"],
      formulas: ["Challenge rating calculations"],
      dataFlow: "NPC creation → Role assignment → Integration"
    }
  },
  {
    id: "rewards",
    title: "Rewards System",
    icon: "Gift",
    color: "bg-yellow-100 text-yellow-800",
    content: {
      overview: "Reward management. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["Reward types", "Value system"],
      formulas: ["Rarity tiers", "XP scaling"],
      dataFlow: "Reward creation → Classification → Distribution"
    }
  },
  {
    id: "loot-tables",
    title: "Loot Tables & Drop System",
    icon: "Box",
    color: "bg-red-100 text-red-800",
    content: {
      overview: "Probabilistic loot system. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["Drop chance system", "Quantity ranges"],
      formulas: ["Drop probability", "Expected value"],
      dataFlow: "Table creation → Probability → Roll execution"
    }
  },
  {
    id: "breeding",
    title: "Breeding System",
    icon: "Calculator",
    color: "bg-pink-100 text-pink-800",
    content: {
      overview: "Character genetics system. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["Parent selection", "Trait inheritance"],
      formulas: ["Stat inheritance formulas"],
      dataFlow: "Parent selection → Genetics → Offspring creation"
    }
  },
  {
    id: "embers",
    title: "Embers (Tavern Game)",
    icon: "Flame",
    color: "bg-amber-100 text-amber-800",
    content: {
      overview: "Fantasy blackjack game. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["Two-step betting", "Dragon cards", "Blackjack rules"],
      formulas: ["Payout calculations", "Win conditions"],
      dataFlow: "Bet → Deal → Play → Payout"
    }
  },
  {
    id: "chase",
    title: "Chase (Tavern Game)",
    icon: "Sparkles",
    color: "bg-violet-100 text-violet-800",
    content: {
      overview: "Rune-based dice game. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["Rune rolling", "Trail tracking", "Focus bet"],
      formulas: ["Trail odds", "Payout formulas"],
      dataFlow: "Ante → Casting → Chase → Resolution"
    }
  },
  {
    id: "stronghold",
    title: "The Stronghold",
    icon: "Castle",
    color: "bg-slate-100 text-slate-800",
    content: {
      overview: "Persistent idle game. Click 'Refresh Rules' to regenerate documentation from current codebase.",
      mechanics: ["Resource management", "Power distribution", "Attack system", "Offline progression"],
      formulas: ["Resource generation", "Attack timing", "Upgrade costs"],
      dataFlow: "Game loop → Resources → Combat → Level up"
    }
  }
];

export default function RulesPage() {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<number>(Date.now());
  const [sections, setSections] = useState<Section[]>(defaultSections);
  const { toast } = useToast();

  // Handle smooth scrolling to sections
  const handleScrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    e.preventDefault();
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleRefreshRules = async () => {
    setIsRefreshing(true);
    
    try {
      const response = await fetch('/api/rules/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to refresh rules');
      }

      const data = await response.json();
      
      if (data.sections && data.sections.length > 0) {
        setSections(data.sections);
        setLastRefreshed(Date.now());
        
        toast({
          title: "Rules Updated",
          description: `Documentation refreshed with latest system information for ${data.sections.length} sections.`,
        });
      } else {
        throw new Error('No sections returned');
      }
    } catch (error) {
      console.error('Error refreshing rules:', error);
      toast({
        title: "Refresh Failed",
        description: "Could not refresh documentation. Using cached version.",
        variant: "destructive",
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const handlePrintSection = (sectionId: string, sectionTitle: string) => {
    // Mark the section to print
    document.body.setAttribute('data-print-section', sectionId);
    
    // Trigger print dialog
    window.print();
    
    // Clean up after print dialog closes
    setTimeout(() => {
      document.body.removeAttribute('data-print-section');
    }, 100);

    toast({
      title: "Print Dialog Opened",
      description: `Printing ${sectionTitle} section`,
    });
  };

  // Helper to get icon component from string name
  const getIconComponent = (iconName: string) => {
    const icons: Record<string, typeof Users> = {
      Users, Zap, Gift, Box, Crown, Flame, Sparkles, Calculator, Castle
    };
    return icons[iconName] || Users;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center no-print">
        <div>
          <h1 className="text-3xl font-medieval text-secondary flex items-center gap-2">
            <Book className="h-8 w-8" />
            Fantasy Fantasy Rules & Mechanics
          </h1>
          <p className="text-muted-foreground mt-2">
            Comprehensive documentation of all system mechanics, formulas, and data flows
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm text-muted-foreground" data-testid="text-last-updated">
            Last updated: {new Date(lastRefreshed).toLocaleString()}
          </div>
          <Button 
            onClick={handleRefreshRules}
            disabled={isRefreshing}
            className="bg-primary text-primary-foreground hover:bg-primary/80"
            data-testid="button-refresh-rules"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Refreshing...' : 'Refresh Rules'}
          </Button>
        </div>
      </div>

      {/* Table of Contents */}
      <Card className="no-print" data-testid="card-table-of-contents">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Book className="h-5 w-5" />
            Table of Contents
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                onClick={(e) => handleScrollToSection(e, section.id)}
                className="flex items-center gap-2 p-3 rounded-lg border border-border hover:bg-accent hover:border-accent-foreground/20 transition-colors group cursor-pointer"
                data-testid={`link-toc-${section.id}`}
              >
                <div className={`w-8 h-8 rounded flex items-center justify-center ${section.color}`}>
                  {React.createElement(getIconComponent(section.icon), { className: "h-4 w-4" })}
                </div>
                <span className="text-sm font-medium group-hover:text-accent-foreground">
                  {section.title}
                </span>
              </a>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* System Overview */}
      <Card className="no-print">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            System Architecture Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold mb-2">Technology Stack</h4>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>• Frontend: React 18 + TypeScript + Tailwind CSS</li>
                <li>• Backend: Node.js + Express + Drizzle ORM</li>
                <li>• Database: PostgreSQL with JSON support</li>
                <li>• State Management: TanStack Query + React Hook Form</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Core Principles</h4>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>• Type-safe data flow with Zod validation</li>
                <li>• Relational data with JSON flexibility</li>
                <li>• Real-time UI updates with optimistic mutations</li>
                <li>• Consistent error handling and user feedback</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Sections */}
      <div className="space-y-6">
        {sections.map((section) => (
          <Card key={section.id} id={section.id} className="fantasy-border p-[2px] scroll-mt-6">
            <div className="bg-background rounded-lg">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center border border-secondary">
                      {React.createElement(getIconComponent(section.icon), { className: "h-5 w-5" })}
                    </div>
                    <div>
                      <span className="font-medieval text-xl">{section.title}</span>
                      <Badge className={`${section.color} text-xs ml-3`}>
                        System Component
                      </Badge>
                    </div>
                  </CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePrintSection(section.id, section.title)}
                    className="no-print"
                    data-testid={`button-print-${section.id}`}
                  >
                    <Printer className="h-4 w-4 mr-2" />
                    Print Section
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Overview */}
                <div>
                  <h4 className="font-semibold text-primary mb-2">System Overview</h4>
                  <p className="text-sm text-muted-foreground">{section.content.overview}</p>
                </div>

                <Separator />

                {/* Mechanics */}
                <div>
                  <h4 className="font-semibold text-primary mb-2">Core Mechanics</h4>
                  <ul className="space-y-1">
                    {section.content.mechanics.map((mechanic, index) => (
                      <li key={index} className="text-sm text-foreground">
                        • {mechanic}
                      </li>
                    ))}
                  </ul>
                </div>

                <Separator />

                {/* Formulas */}
                <div>
                  <h4 className="font-semibold text-primary mb-2">Mathematical Formulas</h4>
                  <div className="space-y-2">
                    {section.content.formulas.map((formula, index) => (
                      <div key={index} className="bg-muted p-3 rounded-lg">
                        <code className="text-sm font-mono">{formula}</code>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                {/* Data Flow */}
                <div>
                  <h4 className="font-semibold text-primary mb-2">Data Flow</h4>
                  <div className="bg-secondary/10 p-3 rounded-lg">
                    <code className="text-sm text-secondary font-medium">{section.content.dataFlow}</code>
                  </div>
                </div>
              </CardContent>
            </div>
          </Card>
        ))}
      </div>

      {/* Integration Notes */}
      <Card className="no-print">
        <CardHeader>
          <CardTitle>System Integration & Cross-References</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold mb-3">Data Relationships</h4>
              <ul className="space-y-1 text-sm">
                <li>• Characters ↔ Abilities (Many-to-Many via JSON arrays)</li>
                <li>• Characters ↔ Traits (Many-to-Many via JSON arrays)</li>
                <li>• Abilities → Effects (One-to-Many with foreign keys)</li>
                <li>• LootTables ↔ Rewards (Many-to-Many with metadata)</li>
                <li>• Characters → NPCs (Shared schema inheritance)</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-3">API Patterns</h4>
              <ul className="space-y-1 text-sm">
                <li>• GET /api/[resource] - List with optional filtering</li>
                <li>• GET /api/[resource]/[id] - Single item with relations</li>
                <li>• POST /api/[resource] - Create with validation</li>
                <li>• PATCH /api/[resource]/[id] - Update with validation</li>
                <li>• DELETE /api/[resource]/[id] - Soft delete with checks</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}