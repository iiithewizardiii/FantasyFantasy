import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Calculator, 
  Users, 
  Swords, 
  Shield, 
  Heart, 
  Zap, 
  Target, 
  TrendingUp,
  BarChart3,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  XCircle
} from "lucide-react";
import type { Scenario, Character, Npc, Faction } from "@shared/schema";

interface TeamStats {
  totalHp: number;
  avgStrength: number;
  avgIntelligence: number;
  avgAwareness: number;
  avgSpeed: number;
  avgAccuracy: number;
  avgConstitution: number;
  avgCharisma: number;
  avgXFactor: number;
  memberCount: number;
  expectedDamagePerRound: number;
  expectedHealingPerRound: number;
  tankiness: number;
  burstPotential: number;
}

interface Combatant {
  id: number;
  name: string;
  type: 'character' | 'npc';
  portrait: string | null;
  stats: {
    strength: number;
    intelligence: number;
    awareness: number;
    speed: number;
    accuracy: number;
    constitution: number;
    charisma: number;
    xFactor: number;
  };
  hp: number;
  abilities: number[];
}

interface MatchupAdvantage {
  stat: string;
  side1Value: number;
  side2Value: number;
  advantage: 'side1' | 'side2' | 'even';
  significance: 'high' | 'medium' | 'low';
}

function calculateTeamStats(combatants: Combatant[]): TeamStats {
  if (combatants.length === 0) {
    return {
      totalHp: 0,
      avgStrength: 0,
      avgIntelligence: 0,
      avgAwareness: 0,
      avgSpeed: 0,
      avgAccuracy: 0,
      avgConstitution: 0,
      avgCharisma: 0,
      avgXFactor: 0,
      memberCount: 0,
      expectedDamagePerRound: 0,
      expectedHealingPerRound: 0,
      tankiness: 0,
      burstPotential: 0,
    };
  }

  const totalHp = combatants.reduce((sum, c) => sum + c.hp, 0);
  const avgStrength = combatants.reduce((sum, c) => sum + c.stats.strength, 0) / combatants.length;
  const avgIntelligence = combatants.reduce((sum, c) => sum + c.stats.intelligence, 0) / combatants.length;
  const avgAwareness = combatants.reduce((sum, c) => sum + c.stats.awareness, 0) / combatants.length;
  const avgSpeed = combatants.reduce((sum, c) => sum + c.stats.speed, 0) / combatants.length;
  const avgAccuracy = combatants.reduce((sum, c) => sum + c.stats.accuracy, 0) / combatants.length;
  const avgConstitution = combatants.reduce((sum, c) => sum + c.stats.constitution, 0) / combatants.length;
  const avgCharisma = combatants.reduce((sum, c) => sum + c.stats.charisma, 0) / combatants.length;
  const avgXFactor = combatants.reduce((sum, c) => sum + c.stats.xFactor, 0) / combatants.length;

  const expectedDamagePerRound = combatants.reduce((sum, c) => {
    const baseDamage = c.stats.strength * 1.5 + c.stats.accuracy * 0.5;
    return sum + baseDamage;
  }, 0);

  const expectedHealingPerRound = combatants.reduce((sum, c) => {
    const baseHealing = c.stats.intelligence * 0.8;
    return sum + baseHealing;
  }, 0);

  const tankiness = totalHp + (avgConstitution * combatants.length * 2);
  const burstPotential = avgStrength * combatants.length + avgXFactor * combatants.length * 0.5;

  return {
    totalHp,
    avgStrength,
    avgIntelligence,
    avgAwareness,
    avgSpeed,
    avgAccuracy,
    avgConstitution,
    avgCharisma,
    avgXFactor,
    memberCount: combatants.length,
    expectedDamagePerRound,
    expectedHealingPerRound,
    tankiness,
    burstPotential,
  };
}

function calculateWinProbability(team1Stats: TeamStats, team2Stats: TeamStats): number {
  if (team1Stats.memberCount === 0 || team2Stats.memberCount === 0) return 50;

  const offenseScore1 = team1Stats.avgStrength * 2 + team1Stats.avgAccuracy * 1.5 + team1Stats.avgSpeed * 1;
  const defenseScore1 = team1Stats.avgConstitution * 2 + team1Stats.avgAwareness * 1.5 + team1Stats.totalHp * 0.01;
  const utilityScore1 = team1Stats.avgIntelligence * 1 + team1Stats.avgXFactor * 0.5;
  const total1 = offenseScore1 + defenseScore1 + utilityScore1;

  const offenseScore2 = team2Stats.avgStrength * 2 + team2Stats.avgAccuracy * 1.5 + team2Stats.avgSpeed * 1;
  const defenseScore2 = team2Stats.avgConstitution * 2 + team2Stats.avgAwareness * 1.5 + team2Stats.totalHp * 0.01;
  const utilityScore2 = team2Stats.avgIntelligence * 1 + team2Stats.avgXFactor * 0.5;
  const total2 = offenseScore2 + defenseScore2 + utilityScore2;

  const memberRatio = team1Stats.memberCount / (team1Stats.memberCount + team2Stats.memberCount);
  const memberBonus = (memberRatio - 0.5) * 20;

  const rawProbability = (total1 / (total1 + total2)) * 100 + memberBonus;
  return Math.min(95, Math.max(5, rawProbability));
}

function analyzeMatchups(team1Stats: TeamStats, team2Stats: TeamStats): MatchupAdvantage[] {
  const advantages: MatchupAdvantage[] = [];

  const statPairs: { stat: string; v1: number; v2: number; weight: number }[] = [
    { stat: 'Strength', v1: team1Stats.avgStrength, v2: team2Stats.avgStrength, weight: 2 },
    { stat: 'Constitution', v1: team1Stats.avgConstitution, v2: team2Stats.avgConstitution, weight: 2 },
    { stat: 'Speed', v1: team1Stats.avgSpeed, v2: team2Stats.avgSpeed, weight: 1.5 },
    { stat: 'Accuracy', v1: team1Stats.avgAccuracy, v2: team2Stats.avgAccuracy, weight: 1.5 },
    { stat: 'Awareness', v1: team1Stats.avgAwareness, v2: team2Stats.avgAwareness, weight: 1 },
    { stat: 'Intelligence', v1: team1Stats.avgIntelligence, v2: team2Stats.avgIntelligence, weight: 1 },
    { stat: 'Total HP', v1: team1Stats.totalHp, v2: team2Stats.totalHp, weight: 1.5 },
    { stat: 'Team Size', v1: team1Stats.memberCount, v2: team2Stats.memberCount, weight: 2 },
  ];

  for (const pair of statPairs) {
    const diff = pair.v1 - pair.v2;
    const percentDiff = pair.v2 > 0 ? Math.abs(diff) / pair.v2 * 100 : (pair.v1 > 0 ? 100 : 0);
    
    let significance: 'high' | 'medium' | 'low' = 'low';
    if (percentDiff > 30) significance = 'high';
    else if (percentDiff > 15) significance = 'medium';

    let advantage: 'side1' | 'side2' | 'even' = 'even';
    if (diff > 0 && percentDiff > 5) advantage = 'side1';
    else if (diff < 0 && percentDiff > 5) advantage = 'side2';

    advantages.push({
      stat: pair.stat,
      side1Value: pair.v1,
      side2Value: pair.v2,
      advantage,
      significance,
    });
  }

  return advantages;
}

function StatBar({ label, value, maxValue, color = "bg-purple-500" }: { label: string; value: number; maxValue: number; color?: string }) {
  const percentage = maxValue > 0 ? (value / maxValue) * 100 : 0;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{value.toFixed(1)}</span>
      </div>
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div className={`h-full ${color} transition-all`} style={{ width: `${Math.min(100, percentage)}%` }} />
      </div>
    </div>
  );
}

function TeamCard({ title, stats, color }: { title: string; stats: TeamStats; color: string }) {
  const maxStat = 100;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2">
          <Users className={`h-5 w-5 ${color}`} />
          {title}
        </CardTitle>
        <CardDescription>{stats.memberCount} combatants</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
            <Heart className="h-5 w-5 text-red-500" />
            <div>
              <div className="text-2xl font-bold">{stats.totalHp}</div>
              <div className="text-xs text-muted-foreground">Total HP</div>
            </div>
          </div>
          <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
            <Swords className="h-5 w-5 text-orange-500" />
            <div>
              <div className="text-2xl font-bold">{stats.expectedDamagePerRound.toFixed(0)}</div>
              <div className="text-xs text-muted-foreground">Est. Damage/Round</div>
            </div>
          </div>
        </div>
        
        <Separator />
        
        <div className="space-y-3">
          <StatBar label="Strength" value={stats.avgStrength} maxValue={maxStat} color="bg-red-500" />
          <StatBar label="Constitution" value={stats.avgConstitution} maxValue={maxStat} color="bg-green-500" />
          <StatBar label="Speed" value={stats.avgSpeed} maxValue={maxStat} color="bg-yellow-500" />
          <StatBar label="Accuracy" value={stats.avgAccuracy} maxValue={maxStat} color="bg-blue-500" />
          <StatBar label="Awareness" value={stats.avgAwareness} maxValue={maxStat} color="bg-purple-500" />
          <StatBar label="Intelligence" value={stats.avgIntelligence} maxValue={maxStat} color="bg-cyan-500" />
        </div>
      </CardContent>
    </Card>
  );
}

export function AdminProjections() {
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>("");

  const { data: scenarios = [] } = useQuery<Scenario[]>({
    queryKey: ["/api/scenarios"],
  });

  const { data: characters = [] } = useQuery<Character[]>({
    queryKey: ["/api/characters"],
  });

  const { data: npcs = [] } = useQuery<Npc[]>({
    queryKey: ["/api/npcs"],
  });

  const { data: factions = [] } = useQuery<Faction[]>({
    queryKey: ["/api/factions"],
  });

  const selectedScenario = useMemo(() => {
    if (!selectedScenarioId) return null;
    return scenarios.find(s => s.id.toString() === selectedScenarioId) || null;
  }, [selectedScenarioId, scenarios]);

  const isRandomSelection = useMemo(() => {
    if (!selectedScenario) return false;
    const config = selectedScenario.config as any;
    if (selectedScenario.type === 'pvp') {
      return config?.selectionMode !== 'all' && config?.selectionMode !== 'specific';
    }
    if (selectedScenario.type === 'pve') {
      return config?.playerSelection?.mode === 'random';
    }
    return false;
  }, [selectedScenario]);

  const { side1Combatants, side2Combatants } = useMemo(() => {
    if (!selectedScenario) return { side1Combatants: [], side2Combatants: [] };

    const config = selectedScenario.config as any;
    const side1: Combatant[] = [];
    const side2: Combatant[] = [];

    const mapCharacterToCombatant = (char: Character): Combatant => ({
      id: char.id,
      name: char.name,
      type: 'character',
      portrait: char.portrait,
      stats: {
        strength: char.strength || 10,
        intelligence: char.intelligence || 10,
        awareness: char.awareness || 10,
        speed: char.speed || 10,
        accuracy: char.accuracy || 10,
        constitution: char.constitution || 10,
        charisma: char.charisma || 10,
        xFactor: char.xFactor || 10,
      },
      hp: (char.constitution || 10) * 10 + 50,
      abilities: char.abilities || [],
    });

    const mapNpcToCombatant = (npc: Npc): Combatant => ({
      id: npc.id,
      name: npc.name,
      type: 'npc',
      portrait: npc.portrait,
      stats: {
        strength: npc.strength || 10,
        intelligence: npc.intelligence || 10,
        awareness: npc.awareness || 10,
        speed: npc.speed || 10,
        accuracy: npc.accuracy || 10,
        constitution: npc.constitution || 10,
        charisma: npc.charisma || 10,
        xFactor: npc.xFactor || 10,
      },
      hp: (npc.constitution || 10) * 10 + 50,
      abilities: npc.abilities || [],
    });

    const factionIdToName = new Map<number, string>();
    factions.forEach(f => factionIdToName.set(f.id, f.name));

    if (selectedScenario.type === 'pvp') {
      if (config?.selectionMode === 'all') {
        characters.forEach(char => {
          const charFaction = factions.find(f => f.name === char.faction);
          const factionIndex = charFaction ? factions.findIndex(f => f.id === charFaction.id) : -1;
          if (factionIndex % 2 === 0) {
            side1.push(mapCharacterToCombatant(char));
          } else {
            side2.push(mapCharacterToCombatant(char));
          }
        });
      } else if (config?.selectionMode === 'specific' && config?.specificConfig) {
        const sc = config.specificConfig;
        if (sc.mode === 'faction') {
          const side1FactionIds: number[] = sc.side1?.factionIds || [];
          const side2FactionIds: number[] = sc.side2?.factionIds || [];
          const side1FactionNames = side1FactionIds.map(id => factionIdToName.get(id)).filter(Boolean);
          const side2FactionNames = side2FactionIds.map(id => factionIdToName.get(id)).filter(Boolean);
          characters.forEach(char => {
            if (side1FactionNames.includes(char.faction)) {
              side1.push(mapCharacterToCombatant(char));
            } else if (side2FactionNames.includes(char.faction)) {
              side2.push(mapCharacterToCombatant(char));
            }
          });
        } else if (sc.mode === 'characters') {
          const side1CharIds = sc.side1?.characterIds || [];
          const side2CharIds = sc.side2?.characterIds || [];
          characters.forEach(char => {
            if (side1CharIds.includes(char.id)) {
              side1.push(mapCharacterToCombatant(char));
            } else if (side2CharIds.includes(char.id)) {
              side2.push(mapCharacterToCombatant(char));
            }
          });
        }
      } else {
        const shuffled = [...characters].sort(() => Math.random() - 0.5);
        const half = Math.ceil(shuffled.length / 2);
        shuffled.slice(0, half).forEach(char => side1.push(mapCharacterToCombatant(char)));
        shuffled.slice(half).forEach(char => side2.push(mapCharacterToCombatant(char)));
      }
    } else if (selectedScenario.type === 'pve') {
      characters.forEach(char => side1.push(mapCharacterToCombatant(char)));
      npcs.forEach(npc => side2.push(mapNpcToCombatant(npc)));
    }

    return { side1Combatants: side1, side2Combatants: side2 };
  }, [selectedScenario, characters, npcs, factions]);

  const team1Stats = useMemo(() => calculateTeamStats(side1Combatants), [side1Combatants]);
  const team2Stats = useMemo(() => calculateTeamStats(side2Combatants), [side2Combatants]);
  const winProbability = useMemo(() => calculateWinProbability(team1Stats, team2Stats), [team1Stats, team2Stats]);
  const matchupAdvantages = useMemo(() => analyzeMatchups(team1Stats, team2Stats), [team1Stats, team2Stats]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-medieval flex items-center gap-2">
          <Calculator className="h-8 w-8 text-purple-500" />
          Scenario Projections
        </h1>
        <p className="text-muted-foreground mt-1">
          Analyze team matchups and predict battle outcomes before running scenarios.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Select Scenario</CardTitle>
          <CardDescription>Choose a scenario to analyze its projected outcomes</CardDescription>
        </CardHeader>
        <CardContent>
          <Select value={selectedScenarioId} onValueChange={setSelectedScenarioId}>
            <SelectTrigger className="w-full max-w-md">
              <SelectValue placeholder="Select a scenario..." />
            </SelectTrigger>
            <SelectContent>
              {scenarios.map(scenario => (
                <SelectItem key={scenario.id} value={scenario.id.toString()}>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {scenario.type.toUpperCase()}
                    </Badge>
                    {scenario.name}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {selectedScenario && (
        <>
          {isRandomSelection && (
            <div className="flex items-center gap-3 p-4 rounded-lg bg-amber-500/10 border border-amber-500/30">
              <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0" />
              <div>
                <div className="font-medium text-amber-600">Random Selection Scenario</div>
                <div className="text-sm text-muted-foreground">
                  This projection shows one possible distribution. Actual results will vary with each scenario execution.
                </div>
              </div>
            </div>
          )}

          <Card className="border-2 border-purple-500/20">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-purple-500" />
                Win Probability
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-500">{winProbability.toFixed(1)}%</div>
                    <div className="text-sm text-muted-foreground">Side 1</div>
                  </div>
                  <div className="flex-1 mx-4">
                    <div className="relative h-4 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="absolute left-0 top-0 h-full bg-gradient-to-r from-blue-500 to-blue-400 transition-all"
                        style={{ width: `${winProbability}%` }}
                      />
                      <div 
                        className="absolute right-0 top-0 h-full bg-gradient-to-l from-red-500 to-red-400 transition-all"
                        style={{ width: `${100 - winProbability}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-500">{(100 - winProbability).toFixed(1)}%</div>
                    <div className="text-sm text-muted-foreground">Side 2</div>
                  </div>
                </div>
                
                <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  {winProbability >= 60 ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-blue-500" />
                      <span>Side 1 is favored</span>
                    </>
                  ) : winProbability <= 40 ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-red-500" />
                      <span>Side 2 is favored</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-4 w-4 text-yellow-500" />
                      <span>Close matchup - outcome uncertain</span>
                    </>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <TeamCard title="Side 1" stats={team1Stats} color="text-blue-500" />
            <TeamCard title="Side 2" stats={team2Stats} color="text-red-500" />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Matchup Analysis
              </CardTitle>
              <CardDescription>Key advantages and disadvantages between teams</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {matchupAdvantages.map((adv, i) => (
                  <div key={i} className="flex items-center gap-4 p-3 rounded-lg bg-muted/50">
                    <div className="w-24 text-sm font-medium">{adv.stat}</div>
                    <div className="flex-1 flex items-center gap-2">
                      <div className={`w-20 text-right font-medium ${adv.advantage === 'side1' ? 'text-blue-500' : ''}`}>
                        {typeof adv.side1Value === 'number' && adv.side1Value % 1 !== 0 
                          ? adv.side1Value.toFixed(1) 
                          : adv.side1Value}
                      </div>
                      <div className="flex-1 flex items-center justify-center">
                        {adv.advantage === 'side1' ? (
                          <ChevronRight className={`h-5 w-5 ${adv.significance === 'high' ? 'text-blue-500' : 'text-blue-400'}`} />
                        ) : adv.advantage === 'side2' ? (
                          <ChevronRight className={`h-5 w-5 rotate-180 ${adv.significance === 'high' ? 'text-red-500' : 'text-red-400'}`} />
                        ) : (
                          <span className="text-muted-foreground">=</span>
                        )}
                      </div>
                      <div className={`w-20 font-medium ${adv.advantage === 'side2' ? 'text-red-500' : ''}`}>
                        {typeof adv.side2Value === 'number' && adv.side2Value % 1 !== 0 
                          ? adv.side2Value.toFixed(1) 
                          : adv.side2Value}
                      </div>
                    </div>
                    <Badge variant={adv.significance === 'high' ? 'default' : adv.significance === 'medium' ? 'secondary' : 'outline'}>
                      {adv.significance}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Combatants
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="side1">
                <TabsList className="mb-4">
                  <TabsTrigger value="side1">Side 1 ({side1Combatants.length})</TabsTrigger>
                  <TabsTrigger value="side2">Side 2 ({side2Combatants.length})</TabsTrigger>
                </TabsList>
                <TabsContent value="side1">
                  <ScrollArea className="h-64">
                    <div className="space-y-2">
                      {side1Combatants.map(c => (
                        <div key={`${c.type}-${c.id}`} className="flex items-center gap-3 p-2 rounded-lg bg-muted/50">
                          {c.portrait ? (
                            <img src={c.portrait} alt={c.name} className="w-10 h-10 rounded-full object-cover" />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                              <Users className="h-5 w-5" />
                            </div>
                          )}
                          <div className="flex-1">
                            <div className="font-medium">{c.name}</div>
                            <div className="text-xs text-muted-foreground">
                              HP: {c.hp} | STR: {c.stats.strength} | CON: {c.stats.constitution}
                            </div>
                          </div>
                          <Badge variant="outline">{c.type}</Badge>
                        </div>
                      ))}
                      {side1Combatants.length === 0 && (
                        <div className="text-center text-muted-foreground py-8">No combatants on Side 1</div>
                      )}
                    </div>
                  </ScrollArea>
                </TabsContent>
                <TabsContent value="side2">
                  <ScrollArea className="h-64">
                    <div className="space-y-2">
                      {side2Combatants.map(c => (
                        <div key={`${c.type}-${c.id}`} className="flex items-center gap-3 p-2 rounded-lg bg-muted/50">
                          {c.portrait ? (
                            <img src={c.portrait} alt={c.name} className="w-10 h-10 rounded-full object-cover" />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                              <Users className="h-5 w-5" />
                            </div>
                          )}
                          <div className="flex-1">
                            <div className="font-medium">{c.name}</div>
                            <div className="text-xs text-muted-foreground">
                              HP: {c.hp} | STR: {c.stats.strength} | CON: {c.stats.constitution}
                            </div>
                          </div>
                          <Badge variant="outline">{c.type}</Badge>
                        </div>
                      ))}
                      {side2Combatants.length === 0 && (
                        <div className="text-center text-muted-foreground py-8">No combatants on Side 2</div>
                      )}
                    </div>
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </>
      )}

      {!selectedScenario && (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <Calculator className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Select a Scenario</h3>
            <p className="text-muted-foreground">
              Choose a scenario above to see projected outcomes and team analysis.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default AdminProjections;
