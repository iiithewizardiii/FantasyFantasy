import type { Express, Request, Response, NextFunction } from "express";
import { storage } from "./storage";

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
}

function requireRole(role: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Authentication required" });
    }
    if (req.user?.role !== role) {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    next();
  };
}

export function registerTavernAnalyticsRoutes(app: Express) {
  // Get tavern game analytics (admin only)
  app.get("/api/tavern-analytics", requireAuth, requireRole('admin'), async (req: Request, res: Response) => {
    try {
      const analytics = await storage.getTavernGameAnalytics();
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching tavern analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });
}
