import { db } from "./db";
import { events, characters, seasons, seasonCharacterScores, seasonPlayerScores, characterEventLogs, authUsers } from "@shared/schema";
import { desc, eq, lte, sql, isNotNull, and } from "drizzle-orm";

interface RecentBattle {
  title: string;
  date: string;
  winner?: string;
  type: string;
}

interface TopPerformer {
  name: string;
  score: number;
  position: number;
}

interface RecentDeath {
  characterName: string;
  date: string;
  context?: string;
}

interface RecentMoment {
  characterName: string;
  eventName: string;
  success: boolean;
  date: string;
}

export class ChatNpcPlaceholderService {
  private static formatDate(date: Date): string {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffHours < 1) return "just now";
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString();
  }

  static async getRecentBattles(limit: number = 5): Promise<RecentBattle[]> {
    try {
      const recentEvents = await db.select()
        .from(events)
        .where(eq(events.status, 'published'))
        .orderBy(desc(events.createdAt))
        .limit(limit * 2);

      const scenarioEvents = recentEvents.filter(e => e.scenarioId !== null).slice(0, limit);

      return scenarioEvents.map(event => {
        let winner = 'Unknown';
        let battleType = 'Battle';

        if (event.scenarioResults) {
          const result = event.scenarioResults as any;
          if (result.winnerName) {
            winner = result.winnerName;
          } else if (result.summary?.winnerName) {
            winner = result.summary.winnerName;
          } else if (result.teamBattleResult?.winner) {
            winner = `Team ${result.teamBattleResult.winner}`;
          }
          
          if (result.scenarioType) {
            battleType = result.scenarioType.toUpperCase();
          }
        }

        return {
          title: event.title,
          date: this.formatDate(new Date(event.createdAt)),
          winner,
          type: battleType
        };
      });
    } catch (error) {
      console.error('Error fetching recent battles:', error);
      return [];
    }
  }

  static async getActiveSeason(): Promise<{ id: number; name: string } | null> {
    try {
      const [activeSeason] = await db.select()
        .from(seasons)
        .where(eq(seasons.isActive, true))
        .limit(1);
      
      return activeSeason ? { id: activeSeason.id, name: activeSeason.name } : null;
    } catch (error) {
      console.error('Error fetching active season:', error);
      return null;
    }
  }

  static async getTopCharacters(limit: number = 5): Promise<TopPerformer[]> {
    try {
      const activeSeason = await this.getActiveSeason();
      if (!activeSeason) return [];

      const topScores = await db.select({
        characterId: seasonCharacterScores.characterId,
        score: seasonCharacterScores.score,
        characterName: characters.name,
      })
        .from(seasonCharacterScores)
        .leftJoin(characters, eq(seasonCharacterScores.characterId, characters.id))
        .where(eq(seasonCharacterScores.seasonId, activeSeason.id))
        .orderBy(desc(seasonCharacterScores.score))
        .limit(limit);

      return topScores.map((row, index) => ({
        name: row.characterName || 'Unknown',
        score: row.score,
        position: index + 1
      }));
    } catch (error) {
      console.error('Error fetching top characters:', error);
      return [];
    }
  }

  static async getTopPlayers(limit: number = 5): Promise<TopPerformer[]> {
    try {
      const activeSeason = await this.getActiveSeason();
      if (!activeSeason) return [];

      const topScores = await db.select({
        playerId: seasonPlayerScores.playerId,
        score: seasonPlayerScores.score,
        username: authUsers.username,
      })
        .from(seasonPlayerScores)
        .leftJoin(authUsers, eq(seasonPlayerScores.playerId, authUsers.id))
        .where(eq(seasonPlayerScores.seasonId, activeSeason.id))
        .orderBy(desc(seasonPlayerScores.score))
        .limit(limit);

      return topScores.map((row, index) => ({
        name: row.username || `Player ${row.playerId}`,
        score: row.score,
        position: index + 1
      }));
    } catch (error) {
      console.error('Error fetching top players:', error);
      return [];
    }
  }

  static async getRecentMoments(limit: number = 5): Promise<RecentMoment[]> {
    try {
      const recentLogs = await db.select({
        characterName: characters.name,
        eventName: characterEventLogs.eventName,
        success: characterEventLogs.success,
        createdAt: characterEventLogs.createdAt,
      })
        .from(characterEventLogs)
        .leftJoin(characters, eq(characterEventLogs.characterId, characters.id))
        .orderBy(desc(characterEventLogs.createdAt))
        .limit(limit);

      return recentLogs.map(log => ({
        characterName: log.characterName || 'Unknown',
        eventName: log.eventName,
        success: log.success,
        date: this.formatDate(new Date(log.createdAt))
      }));
    } catch (error) {
      console.error('Error fetching recent moments:', error);
      return [];
    }
  }

  static async getRecentDeaths(limit: number = 5): Promise<RecentDeath[]> {
    try {
      const recentLogs = await db.select({
        characterName: characters.name,
        eventName: characterEventLogs.eventName,
        message: characterEventLogs.message,
        pointsChange: characterEventLogs.pointsChange,
        createdAt: characterEventLogs.createdAt,
      })
        .from(characterEventLogs)
        .leftJoin(characters, eq(characterEventLogs.characterId, characters.id))
        .where(lte(characterEventLogs.pointsChange, -50))
        .orderBy(desc(characterEventLogs.createdAt))
        .limit(limit);

      return recentLogs.map(log => ({
        characterName: log.characterName || 'Unknown',
        date: this.formatDate(new Date(log.createdAt)),
        context: log.eventName
      }));
    } catch (error) {
      console.error('Error fetching recent deaths:', error);
      return [];
    }
  }

  static async getSeasonStats(): Promise<string> {
    try {
      const activeSeason = await this.getActiveSeason();
      if (!activeSeason) return "No active season";

      const characterCount = await db.select({ count: sql<number>`count(*)` })
        .from(seasonCharacterScores)
        .where(eq(seasonCharacterScores.seasonId, activeSeason.id));

      const battleCount = await db.select({ count: sql<number>`count(*)` })
        .from(events)
        .where(and(
          eq(events.status, 'published'),
          isNotNull(events.scenarioId)
        ));

      return `Season "${activeSeason.name}" is active with ${characterCount[0]?.count || 0} competing characters and ${battleCount[0]?.count || 0} recorded battles.`;
    } catch (error) {
      console.error('Error fetching season stats:', error);
      return "Season information unavailable";
    }
  }

  static async getCurrentDate(): Promise<string> {
    const now = new Date();
    return now.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  }

  static formatBattleList(battles: RecentBattle[]): string {
    if (battles.length === 0) return "No recent battles to report.";
    
    return battles.map(b => 
      `- "${b.title}" (${b.type}): Won by ${b.winner} (${b.date})`
    ).join('\n');
  }

  static formatLeaderboard(performers: TopPerformer[]): string {
    if (performers.length === 0) return "No rankings available yet.";
    
    return performers.map(p => 
      `${p.position}. ${p.name} - ${p.score} points`
    ).join('\n');
  }

  static formatMomentsList(moments: RecentMoment[]): string {
    if (moments.length === 0) return "No recent moments to report.";
    
    return moments.map(m => 
      `- ${m.characterName} ${m.success ? 'succeeded' : 'failed'} at "${m.eventName}" (${m.date})`
    ).join('\n');
  }

  static formatDeathsList(deaths: RecentDeath[]): string {
    if (deaths.length === 0) return "No recent major losses to report.";
    
    return deaths.map(d => 
      `- ${d.characterName} suffered a major loss during "${d.context}" (${d.date})`
    ).join('\n');
  }

  static async substitutePlaceholders(template: string): Promise<string> {
    let result = template;

    const placeholderPatterns: [RegExp, () => Promise<string>][] = [
      [/\{\{recent_battles\}\}/g, async () => {
        const battles = await this.getRecentBattles(5);
        return this.formatBattleList(battles);
      }],
      [/\{\{recent_battles_10\}\}/g, async () => {
        const battles = await this.getRecentBattles(10);
        return this.formatBattleList(battles);
      }],
      [/\{\{last_battle\}\}/g, async () => {
        const battles = await this.getRecentBattles(1);
        if (battles.length === 0) return "No battles recorded yet.";
        const b = battles[0];
        return `The last battle was "${b.title}" (${b.type}), won by ${b.winner} (${b.date}).`;
      }],
      [/\{\{top_characters\}\}/g, async () => {
        const performers = await this.getTopCharacters(5);
        return this.formatLeaderboard(performers);
      }],
      [/\{\{top_characters_10\}\}/g, async () => {
        const performers = await this.getTopCharacters(10);
        return this.formatLeaderboard(performers);
      }],
      [/\{\{leader\}\}/g, async () => {
        const performers = await this.getTopCharacters(1);
        if (performers.length === 0) return "No leader yet";
        return `${performers[0].name} with ${performers[0].score} points`;
      }],
      [/\{\{top_players\}\}/g, async () => {
        const performers = await this.getTopPlayers(5);
        return this.formatLeaderboard(performers);
      }],
      [/\{\{recent_moments\}\}/g, async () => {
        const moments = await this.getRecentMoments(5);
        return this.formatMomentsList(moments);
      }],
      [/\{\{recent_deaths\}\}/g, async () => {
        const deaths = await this.getRecentDeaths(5);
        return this.formatDeathsList(deaths);
      }],
      [/\{\{season_stats\}\}/g, async () => {
        return await this.getSeasonStats();
      }],
      [/\{\{season_name\}\}/g, async () => {
        const season = await this.getActiveSeason();
        return season?.name || "No active season";
      }],
      [/\{\{current_date\}\}/g, async () => {
        return await this.getCurrentDate();
      }],
    ];

    for (const [pattern, replacer] of placeholderPatterns) {
      if (pattern.test(result)) {
        pattern.lastIndex = 0;
        const replacement = await replacer();
        result = result.replace(pattern, replacement);
      }
    }

    return result;
  }

  static getAvailablePlaceholders(): { placeholder: string; description: string }[] {
    return [
      { placeholder: '{{recent_battles}}', description: 'List of last 5 battles with winners' },
      { placeholder: '{{recent_battles_10}}', description: 'List of last 10 battles with winners' },
      { placeholder: '{{last_battle}}', description: 'Details of the most recent battle' },
      { placeholder: '{{top_characters}}', description: 'Top 5 characters in current season leaderboard' },
      { placeholder: '{{top_characters_10}}', description: 'Top 10 characters in current season leaderboard' },
      { placeholder: '{{leader}}', description: 'Current season leader name and score' },
      { placeholder: '{{top_players}}', description: 'Top 5 players in current season' },
      { placeholder: '{{recent_moments}}', description: 'Last 5 character moments (events) with outcomes' },
      { placeholder: '{{recent_deaths}}', description: 'Last 5 major character losses (large point penalties)' },
      { placeholder: '{{season_stats}}', description: 'Current season summary (name, character count, battle count)' },
      { placeholder: '{{season_name}}', description: 'Name of the active season' },
      { placeholder: '{{current_date}}', description: 'Current real-world date' },
    ];
  }
}
