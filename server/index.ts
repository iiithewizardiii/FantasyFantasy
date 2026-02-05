import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import bcrypt from "bcrypt";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { storage } from "./storage";
import { performanceMiddleware, performanceMonitor } from "./performance-monitor";
import { setPerformanceMonitor } from "./db";
import type { AuthUser } from "@shared/schema";

setPerformanceMonitor(performanceMonitor);

const app = express();
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: false, limit: '100mb' }));
app.use(performanceMiddleware);

app.use(
  session({
    secret: process.env.SESSION_SECRET || "fantasy-fantasy-secret-key-change-in-production",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24 * 7,
    },
  })
);

app.use(passport.initialize());
app.use(passport.session());

passport.use(
  new LocalStrategy(
    { usernameField: "email" },
    async (email, password, done) => {
      try {
        const user = await storage.getAuthUserByEmail(email);
        if (!user) {
          return done(null, false, { message: "Invalid email or password" });
        }

        const isValidPassword = await bcrypt.compare(password, user.passwordHash);
        if (!isValidPassword) {
          return done(null, false, { message: "Invalid email or password" });
        }

        return done(null, user);
      } catch (error) {
        return done(error);
      }
    }
  )
);

passport.serializeUser((user: any, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id: number, done) => {
  try {
    const user = await storage.getAuthUser(id);
    done(null, user);
  } catch (error) {
    done(error);
  }
});

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  async function createInitialAdminUser() {
    try {
      const existingAdmin = await storage.getAuthUserByEmail("admin@fantasy.com");
      if (!existingAdmin) {
        const hashedPassword = await bcrypt.hash("admin123", 10);
        await storage.createAuthUser({
          email: "admin@fantasy.com",
          username: "admin",
          passwordHash: hashedPassword,
          role: "admin",
          gold: 500,
        });
        log("Initial admin user created (admin@fantasy.com / admin123)");
      }
    } catch (error) {
      console.error("Error creating initial admin user:", error);
    }
  }

  await createInitialAdminUser();

  // Initialize levels if not already done
  async function initializeLevels() {
    try {
      await storage.initializeLevels();
      log("Levels initialized");
    } catch (error) {
      console.error("Error initializing levels:", error);
    }
  }

  await initializeLevels();

  // Initialize default character events
  async function initializeCharacterEvents() {
    try {
      const existingEvents = await storage.getCharacterEvents();
      if (existingEvents.length === 0) {
        // Create default events
        await storage.createCharacterEvent({
          name: "Brawl",
          description: "A street fight breaks out nearby. Characters with high strength fare well.",
          checkType: "stat",
          checkTarget: "strength",
          checkThreshold: 12,
          successPoints: 2,
          failurePoints: -1,
          successMessage: "won the brawl!",
          failureMessage: "lost the brawl and retreated.",
          isActive: true
        });
        await storage.createCharacterEvent({
          name: "Discovery",
          description: "An ancient artifact is discovered. Those with high intelligence can decipher its secrets.",
          checkType: "stat",
          checkTarget: "intelligence",
          checkThreshold: 14,
          successPoints: 3,
          failurePoints: 0,
          successMessage: "deciphered the ancient artifact!",
          failureMessage: "couldn't understand the mysterious symbols.",
          isActive: true
        });
        await storage.createCharacterEvent({
          name: "Solo Quest",
          description: "A dangerous solo mission presents itself. Speed and awareness are crucial.",
          checkType: "stat",
          checkTarget: "speed",
          checkThreshold: 10,
          successPoints: 2,
          failurePoints: -1,
          successMessage: "completed the solo quest successfully!",
          failureMessage: "failed the solo quest.",
          isActive: true
        });
        // Create default settings only if none exist
        const existingSettings = await storage.getCharacterEventSettings();
        if (!existingSettings) {
          await storage.updateCharacterEventSettings({
            frequencyMinutes: 60,
            isEnabled: false
          });
        }
        log("Default character events created");
      }
    } catch (error) {
      console.error("Error initializing character events:", error);
    }
  }

  await initializeCharacterEvents();

  const { startGameLoop } = await import("./gameLoop");
  await startGameLoop();

  // Start scheduled scenario service for timed scenario execution
  const { scheduledScenarioService } = await import("./scheduled-scenario-service");
  scheduledScenarioService.start(120000); // Check every 2 minutes (reduced from 1 minute for performance)

  // Start scheduled publish service for timed event publishing
  const { scheduledPublishService } = await import("./scheduled-publish-service");
  scheduledPublishService.start(120000); // Check every 2 minutes

  // Start character events scheduler
  const { startCharacterEventsScheduler } = await import("./characterEventsService");
  startCharacterEventsScheduler();

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on port 5000
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = 5000;
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
