import type { Express, Request, Response, NextFunction } from "express";
import { storage } from "./storage";

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
}

// Game session tracking to prevent bet manipulation
interface GameSession {
  userId: number;
  anteBet: number;
  focusBet: number;
  trail: [Rune, Rune];
}

// In-memory storage for active game sessions
const gameSessions = new Map<number, GameSession>();

// Define the 20 runes in Chase
export type RuneCategory = 'pursuit' | 'evasion' | 'elemental' | 'agent';

export interface Rune {
  name: string;
  symbol: string;
  category: RuneCategory;
  description: string;
}

// All 20 runes
export const RUNES: Rune[] = [
  // Runes of Pursuit (8)
  { name: "Fehu's Horn", symbol: "ᚠ", category: 'pursuit', description: "The Prize" },
  { name: "Wunjo's Embrace", symbol: "ᚹ", category: 'pursuit', description: "Closing In" },
  { name: "Gebo's Gift", symbol: "ᚷ", category: 'pursuit', description: "Opportunity" },
  { name: "Sowilo's Sun", symbol: "ᛋ", category: 'pursuit', description: "Clarity" },
  { name: "Berkano's Growth", symbol: "ᛒ", category: 'pursuit', description: "Binding" },
  { name: "Jera's Harvest", symbol: "ᛃ", category: 'pursuit', description: "Patience Rewarded" },
  { name: "Ansuz's Whisper", symbol: "ᚫ", category: 'pursuit', description: "Insight" },
  { name: "Ehwaz's Steed", symbol: "ᛖ", category: 'pursuit', description: "Swiftness" },
  
  // Runes of Evasion (4)
  { name: "Hagalaz's Fury", symbol: "ᚺ", category: 'evasion', description: "Magical Storm" },
  { name: "Thurisaz's Thorn", symbol: "ᚦ", category: 'evasion', description: "Counter-Attack" },
  { name: "Nauthiz's Need", symbol: "ᚾ", category: 'evasion', description: "Exhaustion" },
  { name: "Isa's Ice", symbol: "ᛁ", category: 'evasion', description: "Illusion" },
  
  // Elemental Runes (4)
  { name: "Dragon's Heart", symbol: "🐉", category: 'elemental', description: "The Quarry" },
  { name: "Kraken's Coil", symbol: "🦑", category: 'elemental', description: "Over the Sea" },
  { name: "Gryphon's Wing", symbol: "🦅", category: 'elemental', description: "Into the Sky" },
  { name: "Golem's Fist", symbol: "🗿", category: 'elemental', description: "Through the Mountains" },
  
  // Agent Runes (4)
  { name: "The Wizard's Eye", symbol: "🔮", category: 'agent', description: "Focus" },
  { name: "The Warrior's Shield", symbol: "🛡️", category: 'agent', description: "Magical Ward" },
  { name: "The Elf's Arrow", symbol: "🏹", category: 'agent', description: "Seeking Spell" },
  { name: "The Rogue's Coin", symbol: "🪙", category: 'agent', description: "A Cunning Ploy" }
];

// Roll a single 20-sided die (returns index 0-19)
function rollD20(): number {
  return Math.floor(Math.random() * 20);
}

// Roll two dice and return the runes
function rollDice(): [Rune, Rune] {
  const die1 = rollD20();
  const die2 = rollD20();
  return [RUNES[die1], RUNES[die2]];
}

// Check if two runes match (order doesn't matter for matching)
function runesMatch(rune1: Rune, rune2: Rune, trail1: Rune, trail2: Rune): boolean {
  return (
    (rune1.name === trail1.name && rune2.name === trail2.name) ||
    (rune1.name === trail2.name && rune2.name === trail1.name)
  );
}

// Check if roll is a Capture (two Pursuit runes)
function isCapture(rune1: Rune, rune2: Rune): boolean {
  return rune1.category === 'pursuit' && rune2.category === 'pursuit';
}

// Check if roll is an Escape (two Evasion runes)
function isEscape(rune1: Rune, rune2: Rune): boolean {
  return rune1.category === 'evasion' && rune2.category === 'evasion';
}

// Check if Trail Goes Cold (one Pursuit + one Evasion)
function isTrailCold(rune1: Rune, rune2: Rune): boolean {
  return (
    (rune1.category === 'pursuit' && rune2.category === 'evasion') ||
    (rune1.category === 'evasion' && rune2.category === 'pursuit')
  );
}

// Calculate Focus Bet payout (0% house edge bet)
function calculateFocusPayout(trail1: Rune, trail2: Rune, focusBet: number): number {
  // Non-matching trail (e.g., Dragon-Wizard): 32:1
  // Matching trail (e.g., Dragon-Dragon): 64:1
  if (trail1.name === trail2.name) {
    return focusBet * 64;
  } else {
    return focusBet * 32;
  }
}

export function registerChaseRoutes(app: Express) {
  // Place the ante bet (new step - just deducts gold)
  app.post("/api/chase/bet", requireAuth, async (req: Request, res: Response) => {
    try {
      const { anteBet } = req.body;
      const user = req.user!;
      
      if (!anteBet || anteBet <= 0) {
        return res.status(400).json({ message: "Invalid ante bet" });
      }
      
      // Reload user to get current balance
      const currentUser = await storage.getAuthUser(user.id);
      if (!currentUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      if (currentUser.gold < anteBet) {
        return res.status(400).json({ message: "Insufficient gold" });
      }
      
      // Deduct ante bet from user's gold
      await storage.updateAuthUser(user.id, { gold: currentUser.gold - anteBet });
      
      // Create initial session with ante bet stored
      gameSessions.set(user.id, {
        userId: user.id,
        anteBet,
        focusBet: 0,
        trail: [RUNES[0], RUNES[0]] // placeholder, will be set on first roll
      });
      
      res.json({
        success: true,
        remainingGold: currentUser.gold - anteBet
      });
    } catch (error) {
      console.error("Error placing bet:", error);
      res.status(500).json({ message: "Failed to place bet" });
    }
  });
  
  // Perform the first roll (The Casting)
  app.post("/api/chase/start", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user!;
      
      // Verify session exists with ante bet
      const session = gameSessions.get(user.id);
      if (!session) {
        return res.status(400).json({ message: "No bet placed. Place your bet first." });
      }
      
      const { anteBet } = session;
      
      // Roll the dice for The Casting
      const [rune1, rune2] = rollDice();
      
      // Check for instant outcomes
      if (isCapture(rune1, rune2)) {
        // Instant win - return ante + payout (ante was already deducted)
        const payout = anteBet * 2; // 1:1 payout means they get their bet back + winnings
        
        // Reload user to get current balance after ante deduction
        const currentUser = await storage.getAuthUser(user.id);
        if (!currentUser) {
          return res.status(404).json({ message: "User not found" });
        }
        
        await storage.updateAuthUser(user.id, { gold: currentUser.gold + payout });
        
        // Record game history
        await storage.createGameHistory({
          userId: user.id,
          game: 'chase',
          anteBet: anteBet,
          focusBet: 0,
          payout: payout,
          netProfit: payout - anteBet
        });
        
        // Track stats for achievements
        const { incrementStatAndCheckAchievements } = await import("./achievement-service");
        await incrementStatAndCheckAchievements(user.id, 'chase_games_played');
        await incrementStatAndCheckAchievements(user.id, 'chase_games_won');
        await incrementStatAndCheckAchievements(user.id, 'gold_earned', payout - anteBet);
        
        // Clear session
        gameSessions.delete(user.id);
        
        return res.json({
          outcome: 'capture',
          rune1,
          rune2,
          payout,
          message: `The Capture! You cornered the Dragon immediately! +${anteBet} gold`
        });
      }
      
      if (isEscape(rune1, rune2)) {
        // Instant loss (ante was already deducted)
        
        // Record game history
        await storage.createGameHistory({
          userId: user.id,
          game: 'chase',
          anteBet: anteBet,
          focusBet: 0,
          payout: 0,
          netProfit: -anteBet
        });
        
        // Track stats for achievements
        const { incrementStatAndCheckAchievements } = await import("./achievement-service");
        await incrementStatAndCheckAchievements(user.id, 'chase_games_played');
        await incrementStatAndCheckAchievements(user.id, 'gold_spent', anteBet);
        
        // Clear session
        gameSessions.delete(user.id);
        
        return res.json({
          outcome: 'escape',
          rune1,
          rune2,
          payout: 0,
          message: `The Escape! The Dragon vanished before you could cast your spell. -${anteBet} gold`
        });
      }
      
      // Trail established - update session with trail
      session.trail = [rune1, rune2];
      gameSessions.set(user.id, session);
      
      return res.json({
        outcome: 'trail',
        rune1,
        rune2,
        trail: [rune1, rune2],
        message: `Trail established: ${rune1.symbol} ${rune2.symbol}. The chase begins!`
      });
    } catch (error) {
      console.error("Error starting Chase game:", error);
      res.status(500).json({ message: "Failed to start game" });
    }
  });
  
  // Place a Focus Bet after trail is established
  app.post("/api/chase/focus-bet", requireAuth, async (req: Request, res: Response) => {
    try {
      const { focusBet } = req.body;
      const user = req.user!;
      
      if (!focusBet || focusBet <= 0) {
        return res.status(400).json({ message: "Invalid focus bet" });
      }
      
      // Verify session exists
      const session = gameSessions.get(user.id);
      if (!session) {
        return res.status(400).json({ message: "No active game session" });
      }
      
      // Reload user to get current balance after ante deduction
      const currentUser = await storage.getAuthUser(user.id);
      if (!currentUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      if (currentUser.gold < focusBet) {
        return res.status(400).json({ message: "Insufficient gold" });
      }
      
      // Deduct focus bet from user's gold
      await storage.updateAuthUser(user.id, { gold: currentUser.gold - focusBet });
      
      // Store focus bet in session to prevent manipulation
      session.focusBet = focusBet;
      gameSessions.set(user.id, session);
      
      res.json({
        success: true,
        remainingGold: currentUser.gold - focusBet
      });
    } catch (error) {
      console.error("Error placing Focus Bet:", error);
      res.status(500).json({ message: "Failed to place Focus Bet" });
    }
  });
  
  // Roll during the trail phase
  app.post("/api/chase/roll", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user!;
      
      // SECURITY FIX: Retrieve session instead of trusting client-provided values
      const session = gameSessions.get(user.id);
      if (!session) {
        return res.status(400).json({ message: "No active game session" });
      }
      
      // Use ONLY server-stored values for bet amounts and trail
      const { anteBet, focusBet, trail } = session;
      
      // Roll the dice
      const [rune1, rune2] = rollDice();
      
      // Check if we matched the trail
      if (runesMatch(rune1, rune2, trail[0], trail[1])) {
        // Win! Pay out ante and focus bet
        const antePayout = anteBet * 2; // 1:1 payout
        const focusPayout = focusBet > 0 ? calculateFocusPayout(trail[0], trail[1], focusBet) : 0;
        const totalPayout = antePayout + focusPayout;
        
        // Reload user to get current balance after ante and focus bet deductions
        const currentUser = await storage.getAuthUser(user.id);
        if (!currentUser) {
          return res.status(404).json({ message: "User not found" });
        }
        
        await storage.updateAuthUser(user.id, { gold: currentUser.gold + totalPayout });
        
        // Record game history
        await storage.createGameHistory({
          userId: user.id,
          game: 'chase',
          anteBet: anteBet,
          focusBet: focusBet,
          payout: totalPayout,
          netProfit: totalPayout - anteBet - focusBet
        });
        
        // Track stats for achievements
        const { incrementStatAndCheckAchievements } = await import("./achievement-service");
        await incrementStatAndCheckAchievements(user.id, 'chase_games_played');
        await incrementStatAndCheckAchievements(user.id, 'chase_games_won');
        const netWin = totalPayout - anteBet - focusBet;
        if (netWin > 0) {
          await incrementStatAndCheckAchievements(user.id, 'gold_earned', netWin);
        }
        
        // Clear session on game end
        gameSessions.delete(user.id);
        
        return res.json({
          outcome: 'cornered',
          rune1,
          rune2,
          payout: totalPayout,
          antePayout,
          focusPayout,
          message: `Cornered the Dragon! You matched the trail! +${totalPayout - anteBet - focusBet} gold`
        });
      }
      
      // Check if trail goes cold
      if (isTrailCold(rune1, rune2)) {
        // Record game history
        await storage.createGameHistory({
          userId: user.id,
          game: 'chase',
          anteBet: anteBet,
          focusBet: focusBet,
          payout: 0,
          netProfit: -(anteBet + focusBet)
        });
        
        // Track stats for achievements
        const { incrementStatAndCheckAchievements } = await import("./achievement-service");
        await incrementStatAndCheckAchievements(user.id, 'chase_games_played');
        await incrementStatAndCheckAchievements(user.id, 'gold_spent', anteBet + focusBet);
        
        // Clear session on game end
        gameSessions.delete(user.id);
        
        return res.json({
          outcome: 'trail-cold',
          rune1,
          rune2,
          payout: 0,
          message: `Trail Goes Cold! The Dragon's counter-magic shattered your spell. -${anteBet + focusBet} gold`
        });
      }
      
      // Continue the chase
      return res.json({
        outcome: 'continue',
        rune1,
        rune2,
        message: 'The chase continues...'
      });
    } catch (error) {
      console.error("Error rolling in Chase:", error);
      res.status(500).json({ message: "Failed to roll" });
    }
  });
}
