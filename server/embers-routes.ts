import type { Express, Request, Response, NextFunction } from "express";
import { storage } from "./storage";

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
}

type CardName = 'Knight' | 'Dwarf' | 'Elf' | 'Ogre' | 'Black Dragon' | 'Red Dragon' | 'Blue Dragon' | 'Green Dragon' | 'Golden Dragon' | 'Orange Dragon';
type Suit = 'of Thorns' | 'of Storms' | 'of Dreams' | 'of Crowns';

interface Card {
  name: CardName;
  suit: Suit;
  value: number;
  ability?: string;
}

const CARD_DEFINITIONS: Record<CardName, { value: number; count: number; ability?: string }> = {
  'Knight': { value: 2, count: 8, ability: 'Synergy: +1 if you have an Elf' },
  'Dwarf': { value: 3, count: 8, ability: 'Pair Bonus: 2+ Dwarves get +1 per pair' },
  'Elf': { value: 4, count: 8, ability: 'Synergy: +1 if you have a Knight' },
  'Ogre': { value: 5, count: 8 },
  'Black Dragon': { value: 10, count: 4, ability: 'Cull the Weak: Must discard one non-Dragon' },
  'Red Dragon': { value: 10, count: 4, ability: 'Battle Cry: Next recruit +1 value' },
  'Blue Dragon': { value: 10, count: 4, ability: 'Foresight: Look at top card' },
  'Green Dragon': { value: 10, count: 4, ability: 'Dragonscale Shield: Next recruit cannot bust' },
  'Golden Dragon': { value: 10, count: 4, ability: 'Treasure: Key for Dragon\'s Hoard bonus' },
  'Orange Dragon': { value: 11, count: 4, ability: 'Wild Card: Choose 1 or 11 (changeable)' }
};

const SUITS: Suit[] = ['of Thorns', 'of Storms', 'of Dreams', 'of Crowns'];

function createDeck(): Card[] {
  const deck: Card[] = [];
  
  Object.entries(CARD_DEFINITIONS).forEach(([name, def]) => {
    const cardsPerSuit = def.count / 4;
    SUITS.forEach(suit => {
      for (let i = 0; i < cardsPerSuit; i++) {
        deck.push({
          name: name as CardName,
          suit,
          value: def.value,
          ability: def.ability
        });
      }
    });
  });
  
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  
  return deck;
}

function calculatePlayerTotal(hand: Card[], redDragonBonus: number = 0): number {
  let total = 0;
  let hasKnight = false;
  let hasElf = false;
  let dwarfCount = 0;
  
  hand.forEach(card => {
    if (card.name === 'Knight') hasKnight = true;
    if (card.name === 'Elf') hasElf = true;
    if (card.name === 'Dwarf') dwarfCount++;
    
    if (card.name === 'Orange Dragon') {
      total += 11;
    } else {
      total += card.value;
    }
  });
  
  if (redDragonBonus > 0 && hand.length > 0) {
    total += redDragonBonus;
  }
  
  if (hasKnight && hasElf) {
    total += 1;
  }
  
  if (dwarfCount >= 2) {
    const pairs = Math.floor(dwarfCount / 2);
    total += pairs;
  }
  
  if (total > 21) {
    const orangeDragons = hand.filter(c => c.name === 'Orange Dragon');
    for (const _ of orangeDragons) {
      if (total > 21) {
        total -= 10;
      } else {
        break;
      }
    }
  }
  
  return total;
}

function calculateHouseTotal(hand: Card[]): number {
  let total = 0;
  let orangeDragons = 0;
  
  hand.forEach(card => {
    if (card.name === 'Orange Dragon') {
      orangeDragons++;
      total += 11;
    } else {
      total += card.value;
    }
  });
  
  while (total > 21 && orangeDragons > 0) {
    total -= 10;
    orangeDragons--;
  }
  
  return total;
}

function checkDragonsHoard(hand: Card[]): boolean {
  if (hand.length !== 2) return false;
  
  const hasGoldenDragon = hand.some(c => c.name === 'Golden Dragon');
  const hasTenPointCard = hand.some(c => 
    c.value === 10 || c.name === 'Orange Dragon'
  );
  
  return hasGoldenDragon && hasTenPointCard;
}

export function registerEmbersRoutes(app: Express) {
  app.post("/api/embers/start", requireAuth, async (req: Request, res: Response) => {
    try {
      const { bet } = req.body;
      const user = req.user!;
      
      if (!bet || bet <= 0) {
        return res.status(400).json({ message: "Invalid bet amount" });
      }
      
      // Reload user to get current balance
      const currentUser = await storage.getAuthUser(user.id);
      if (!currentUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      if (currentUser.gold < bet) {
        return res.status(400).json({ message: "Insufficient gold" });
      }
      
      const updatedUser = await storage.updateAuthUser(user.id, { gold: currentUser.gold - bet });
      if (!updatedUser) {
        return res.status(500).json({ message: "Failed to update user gold" });
      }
      
      const deck = createDeck();
      
      const playerHand: Card[] = [deck.pop()!, deck.pop()!];
      const houseHand: Card[] = [deck.pop()!, deck.pop()!];
      
      const playerTotal = calculatePlayerTotal(playerHand);
      const houseTotal = calculateHouseTotal(houseHand);
      
      res.json({
        playerHand,
        houseHand,
        playerTotal,
        houseTotal,
        deck,
        redDragonBonus: 0,
        greenDragonProtection: false,
        gold: updatedUser.gold
      });
    } catch (error) {
      console.error("Error starting Embers game:", error);
      res.status(500).json({ message: "Failed to start game" });
    }
  });
  
  app.post("/api/embers/recruit", (req: Request, res: Response) => {
    try {
      const { playerHand, deck, redDragonBonus = 0, greenDragonProtection = false } = req.body;
      
      if (!playerHand || !Array.isArray(playerHand) || !deck || !Array.isArray(deck)) {
        return res.status(400).json({ message: "Invalid game state" });
      }
      
      const updatedDeck = [...deck];
      const card = updatedDeck.pop();
      
      if (!card) {
        return res.status(400).json({ message: "Deck is empty" });
      }
      
      const newHand = [...playerHand, card];
      const playerTotal = calculatePlayerTotal(newHand, redDragonBonus);
      const busted = greenDragonProtection ? false : playerTotal > 21;
      
      let newRedDragonBonus = 0;
      let newGreenDragonProtection = false;
      let triggerBlackDragon = false;
      let triggerBlueDragon = false;
      
      if (card.name === 'Red Dragon') {
        newRedDragonBonus = 1;
      }
      
      if (card.name === 'Green Dragon') {
        newGreenDragonProtection = true;
      }
      
      // Dragon abilities should only trigger if total is 21 or less
      // Even if protected from busting by Green Dragon, abilities don't trigger when over 21
      if (card.name === 'Black Dragon' && newHand.filter(c => !c.name.includes('Dragon')).length > 0 && playerTotal <= 21) {
        triggerBlackDragon = true;
      }
      
      if (card.name === 'Blue Dragon' && updatedDeck.length > 0 && playerTotal <= 21) {
        triggerBlueDragon = true;
      }
      
      res.json({
        card,
        playerTotal,
        busted,
        deck: updatedDeck,
        redDragonBonus: newRedDragonBonus,
        greenDragonProtection: newGreenDragonProtection,
        triggerBlackDragon,
        triggerBlueDragon,
        topCard: triggerBlueDragon ? updatedDeck[updatedDeck.length - 1] : null
      });
    } catch (error) {
      console.error("Error recruiting card:", error);
      res.status(500).json({ message: "Failed to recruit card" });
    }
  });
  
  app.post("/api/embers/discard", (req: Request, res: Response) => {
    try {
      const { playerHand, cardIndex, deck } = req.body;
      
      if (!playerHand || !Array.isArray(playerHand) || cardIndex === undefined) {
        return res.status(400).json({ message: "Invalid discard request" });
      }
      
      const newHand = playerHand.filter((_: any, idx: number) => idx !== cardIndex);
      const playerTotal = calculatePlayerTotal(newHand);
      
      res.json({
        playerHand: newHand,
        playerTotal,
        deck
      });
    } catch (error) {
      console.error("Error discarding card:", error);
      res.status(500).json({ message: "Failed to discard card" });
    }
  });
  
  app.post("/api/embers/blue-dragon", (req: Request, res: Response) => {
    try {
      const { deck, moveToBottom } = req.body;
      
      if (!deck || !Array.isArray(deck)) {
        return res.status(400).json({ message: "Invalid deck" });
      }
      
      const updatedDeck = [...deck];
      
      if (moveToBottom && updatedDeck.length > 0) {
        const topCard = updatedDeck.pop();
        if (topCard) {
          updatedDeck.unshift(topCard);
        }
      }
      
      res.json({
        deck: updatedDeck
      });
    } catch (error) {
      console.error("Error processing Blue Dragon:", error);
      res.status(500).json({ message: "Failed to process Blue Dragon" });
    }
  });
  
  app.post("/api/embers/hold", requireAuth, async (req: Request, res: Response) => {
    try {
      const { playerHand, houseHand, bet, deck } = req.body;
      const user = req.user!;
      
      if (!playerHand || !houseHand || !bet || !deck) {
        return res.status(400).json({ message: "Invalid game state" });
      }
      
      const updatedDeck = [...deck];
      let currentHouseHand = [...houseHand];
      let houseTotal = calculateHouseTotal(currentHouseHand);
      
      while (houseTotal <= 16 && updatedDeck.length > 0) {
        const card = updatedDeck.pop();
        if (!card) break;
        currentHouseHand.push(card);
        houseTotal = calculateHouseTotal(currentHouseHand);
      }
      
      const playerTotal = calculatePlayerTotal(playerHand);
      const houseBusted = houseTotal > 21;
      
      let outcome = '';
      let payout = 0;
      
      const playerHasDragonsHoard = checkDragonsHoard(playerHand);
      const houseHasDragonsHoard = checkDragonsHoard(currentHouseHand);
      const hasPerfectParty = playerTotal === 21 && playerHand.length >= 3;
      const hasFiveCardParty = playerHand.length === 5 && playerTotal <= 21;
      
      if (playerHasDragonsHoard && houseHasDragonsHoard) {
        outcome = "Dragon's Hoard - Push!";
        payout = bet;
      } else if (playerHasDragonsHoard) {
        outcome = "Dragon's Hoard!";
        payout = bet + (bet * 2);
      } else if (hasFiveCardParty) {
        outcome = "Five Card Party!";
        payout = bet + (bet * 2);
      } else if (hasPerfectParty) {
        outcome = "Perfect Party!";
        payout = bet + Math.floor(bet * 1.5);
      } else if (houseBusted) {
        outcome = "House Busted - You Win!";
        payout = bet + bet;
      } else if (playerTotal > houseTotal) {
        outcome = "You Win!";
        payout = bet + bet;
      } else if (playerTotal < houseTotal) {
        outcome = "House Wins";
        payout = 0;
      } else {
        outcome = "Push - Tie";
        payout = bet;
      }
      
      // Reload user to get current balance after bet deduction
      const currentUser = await storage.getAuthUser(user.id);
      if (!currentUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const updatedUser = await storage.updateAuthUser(user.id, { gold: currentUser.gold + payout });
      if (!updatedUser) {
        return res.status(500).json({ message: "Failed to update user gold" });
      }
      
      // Record game history
      await storage.createGameHistory({
        userId: user.id,
        game: 'embers',
        anteBet: bet,
        focusBet: 0,
        payout: payout,
        netProfit: payout - bet
      });
      
      // Track stats for achievements
      const { incrementStatAndCheckAchievements } = await import("./achievement-service");
      await incrementStatAndCheckAchievements(user.id, 'embers_games_played');
      
      // Check if player won (any outcome with payout > bet)
      const playerWon = payout > bet;
      if (playerWon) {
        await incrementStatAndCheckAchievements(user.id, 'embers_games_won');
        await incrementStatAndCheckAchievements(user.id, 'gold_earned', payout - bet);
      } else if (payout < bet) {
        await incrementStatAndCheckAchievements(user.id, 'gold_spent', bet - payout);
      }
      
      res.json({
        houseHand: currentHouseHand,
        houseTotal,
        outcome,
        payout: payout - bet,
        gold: updatedUser.gold,
        deck: updatedDeck
      });
    } catch (error) {
      console.error("Error processing hold:", error);
      res.status(500).json({ message: "Failed to process hold" });
    }
  });
}
