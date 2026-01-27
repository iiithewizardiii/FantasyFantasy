import type { Express, Request, Response, NextFunction } from "express";
import { storage } from "./storage";
import { ZodError } from "zod";
import { fromZodError } from "zod-validation-error";
import { openai, AI_MODEL } from "./openai";
import {
  insertEventCategorySchema,
  insertEventSchema,
  insertMapPinSchema,
  insertLocationSchema,
} from "@shared/schema";
import { ScenarioExecutionService } from "./scenario-execution-service";
import { scheduledScenarioService } from "./scheduled-scenario-service";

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

export function registerLoreEngineRoutes(app: Express) {
  // Public read endpoint for event categories (all authenticated users)
  // Cached for 5 minutes - categories rarely change
  app.get("/api/event-categories", requireAuth, async (_req: Request, res: Response) => {
    try {
      const categories = await storage.getEventCategories();
      res.set('Cache-Control', 'private, max-age=300'); // 5 minutes
      res.json(categories);
    } catch (error) {
      console.error("Error fetching event categories:", error);
      res.status(500).json({ message: "Failed to fetch event categories" });
    }
  });

  // Optimized feed endpoint - returns paginated published events with inline category data
  // Uses lightweight query that excludes large imageUrl field for fast loading
  app.get("/api/feed", requireAuth, async (req: Request, res: Response) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
      const offset = parseInt(req.query.offset as string) || 0;

      // Fetch lightweight events (no imageUrl) and categories in parallel
      const [feedData, categories] = await Promise.all([
        storage.getPublishedEventsForFeed(limit, offset),
        storage.getEventCategories()
      ]);

      // Create category lookup map for O(1) access
      const categoryMap = new Map(categories.map(c => [c.id, { id: c.id, name: c.name, color: c.color }]));

      // Enrich events with inline category data and strip imageUrl from highlights
      const enrichedEvents = feedData.events.map(event => {
        // Strip imageUrl from highlights to reduce payload size
        let processedHighlights = event.highlights;
        if (Array.isArray(event.highlights)) {
          processedHighlights = event.highlights.map((h: any) => ({
            id: h.id,
            imageId: h.imageId,
            text: h.text,
            order: h.order,
            // imageUrl intentionally omitted
          }));
        }
        return {
          ...event,
          highlights: processedHighlights,
          category: categoryMap.get(event.categoryId) || null
        };
      });

      res.set('Cache-Control', 'private, no-cache, must-revalidate'); // Fresh data always
      res.json({
        events: enrichedEvents,
        total: feedData.total,
        hasMore: offset + limit < feedData.total
      });
    } catch (error) {
      console.error("Error fetching feed:", error);
      res.status(500).json({ message: "Failed to fetch feed" });
    }
  });

  // Slim dashboard feed endpoint - minimal payload for fast Dashboard loading
  app.get("/api/feed/dashboard", requireAuth, async (_req: Request, res: Response) => {
    try {
      // Fetch slim events (8 items max) and categories in parallel
      const [dashboardEvents, categories] = await Promise.all([
        storage.getPublishedEventsForDashboard(8),
        storage.getEventCategories()
      ]);

      // Create category lookup map for O(1) access
      const categoryMap = new Map(categories.map(c => [c.id, { id: c.id, name: c.name, color: c.color }]));

      // Enrich events with inline category data
      const enrichedEvents = dashboardEvents.map(event => ({
        ...event,
        category: categoryMap.get(event.categoryId) || null
      }));

      res.set('Cache-Control', 'private, max-age=120'); // 2 minute cache - dashboard doesn't need instant updates
      res.json({
        events: enrichedEvents,
        total: enrichedEvents.length,
        hasMore: false
      });
    } catch (error) {
      console.error("Error fetching dashboard feed:", error);
      res.status(500).json({ message: "Failed to fetch dashboard feed" });
    }
  });

  // Serve event thumbnail as binary with browser caching - for efficient timeline display
  // This endpoint is optimized for displaying images in the feed without loading huge base64 strings
  app.get("/api/events/:id/thumbnail", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid event ID" });
      }

      const event = await storage.getEvent(id);
      if (!event || !event.imageUrl) {
        return res.status(404).json({ message: "Event image not found" });
      }

      // Handle imageref format (if event uses image library)
      if (event.imageUrl.startsWith("imageref:")) {
        const imageId = parseInt(event.imageUrl.replace("imageref:", ""));
        const image = await storage.getImage(imageId);
        if (!image || !image.imageData) {
          return res.status(404).json({ message: "Referenced image not found" });
        }
        // Parse and serve the referenced image
        const matches = image.imageData.match(/^data:([^;]+);base64,(.+)$/);
        if (!matches) {
          return res.status(400).json({ message: "Invalid image data format" });
        }
        const contentType = matches[1];
        const base64Data = matches[2];
        const imageBuffer = Buffer.from(base64Data, 'base64');
        
        res.set({
          'Content-Type': contentType,
          'Content-Length': imageBuffer.length,
          'Cache-Control': 'public, max-age=86400, immutable', // 24 hours - images don't change
          'ETag': `"event-${id}-ref-${imageId}"`,
        });
        return res.send(imageBuffer);
      }

      // Handle base64 data URL format (direct image data)
      const matches = event.imageUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (!matches) {
        return res.status(400).json({ message: "Invalid image data format" });
      }

      const contentType = matches[1];
      const base64Data = matches[2];
      const imageBuffer = Buffer.from(base64Data, 'base64');

      // Set aggressive caching headers - event images rarely change
      res.set({
        'Content-Type': contentType,
        'Content-Length': imageBuffer.length,
        'Cache-Control': 'public, max-age=86400, immutable', // 24 hours
        'ETag': `"event-${id}-${event.imageUrl.length}"`,
      });

      res.send(imageBuffer);
    } catch (error) {
      console.error("Error serving event thumbnail:", error);
      res.status(500).json({ message: "Failed to serve event thumbnail" });
    }
  });

  // Get event details on demand - for lazy loading in Chronicles
  // Returns image, highlights, and scenarioResults (for legacy events without executionId)
  app.get("/api/events/:id/image", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid event ID" });
      }

      const event = await storage.getEvent(id);
      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }

      res.set('Cache-Control', 'private, no-cache, must-revalidate'); // Fresh data always
      res.json({ 
        imageUrl: event.imageUrl,
        highlights: event.highlights, // Include full highlights with imageUrl
        scenarioResults: event.scenarioResults, // Legacy fallback for events without executionId
      });
    } catch (error) {
      console.error("Error fetching event image:", error);
      res.status(500).json({ message: "Failed to fetch event image" });
    }
  });

  // Get the location ID of the most recently published event (for highlighting on world map)
  app.get("/api/latest-event-location", requireAuth, async (_req: Request, res: Response) => {
    try {
      const locationId = await storage.getMostRecentEventLocationId();
      res.set('Cache-Control', 'private, max-age=60'); // 1 minute cache
      res.json({ locationId });
    } catch (error) {
      console.error("Error fetching latest event location:", error);
      res.status(500).json({ message: "Failed to fetch latest event location" });
    }
  });

  app.get("/api/event-categories/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid category ID" });
      }

      const category = await storage.getEventCategory(id);
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }

      res.json(category);
    } catch (error) {
      console.error("Error fetching event category:", error);
      res.status(500).json({ message: "Failed to fetch event category" });
    }
  });

  app.post("/api/event-categories", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const validatedData = insertEventCategorySchema.parse(req.body);
      const category = await storage.createEventCategory(validatedData);
      res.status(201).json(category);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating event category:", error);
      res.status(500).json({ message: "Failed to create event category" });
    }
  });

  app.patch("/api/event-categories/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid category ID" });
      }

      const updates = req.body;
      const category = await storage.updateEventCategory(id, updates);

      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }

      res.json(category);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating event category:", error);
      res.status(500).json({ message: "Failed to update event category" });
    }
  });

  app.delete("/api/event-categories/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid category ID" });
      }

      const deleted = await storage.deleteEventCategory(id);
      if (!deleted) {
        return res.status(404).json({ message: "Category not found" });
      }

      res.json({ message: "Category deleted successfully" });
    } catch (error) {
      console.error("Error deleting event category:", error);
      res.status(500).json({ message: "Failed to delete event category" });
    }
  });

  // Public read endpoint - admins see all events, regular users see only published
  app.get("/api/world-events", requireAuth, async (req: Request, res: Response) => {
    try {
      const events = await storage.getEvents();
      
      // Filter by status for non-admin users
      const isAdmin = req.user?.role === "admin";
      const filteredEvents = isAdmin 
        ? events 
        : events.filter(event => event.status === "published");
      
      res.json(filteredEvents);
    } catch (error) {
      console.error("Error fetching events:", error);
      res.status(500).json({ message: "Failed to fetch events" });
    }
  });

  // Public read endpoint - admins see all events, regular users only see published
  app.get("/api/world-events/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid event ID" });
      }

      const event = await storage.getEvent(id);
      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }

      // Non-admin users can only access published events
      const isAdmin = req.user?.role === "admin";
      if (!isAdmin && event.status !== "published") {
        return res.status(404).json({ message: "Event not found" });
      }

      res.json(event);
    } catch (error) {
      console.error("Error fetching event:", error);
      res.status(500).json({ message: "Failed to fetch event" });
    }
  });

  app.post("/api/world-events", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const validatedData = insertEventSchema.parse(req.body);
      
      // If imageUrl is a new base64 upload (not from existing image library), save it to Image Management
      if (validatedData.imageUrl && validatedData.imageUrl.startsWith('data:')) {
        try {
          const imageName = `Event: ${validatedData.title}`;
          await storage.createImage({
            name: imageName.substring(0, 100), // Respect max length
            description: `Image for event "${validatedData.title}"`.substring(0, 200),
            imageData: validatedData.imageUrl,
            category: 'event'
          });
          console.log(`[WorldEvents] Saved uploaded image to Image Management: ${imageName}`);
        } catch (imageError) {
          console.error("[WorldEvents] Failed to save image to Image Management:", imageError);
          // Continue with event creation even if image save fails
        }
      }
      
      // Add createdBy from authenticated user
      const event = await storage.createEvent({
        ...validatedData,
        createdBy: req.user!.id
      });
      
      if (req.user?.id) {
        await storage.createAuditLog({
          action: "create",
          entityType: "event",
          entityId: event.id.toString(),
          userId: req.user.id,
          changes: { event: validatedData }
        });
      }
      
      // If created with "published" status and execute-on-publish is enabled, trigger scenario execution
      if (event.status === 'published' && event.scenarioId && event.scenarioExecuteWithPublish && !event.scenarioExecutedAt) {
        console.log(`[WorldEvents] Event ${event.id} created as published with execute-on-publish enabled, triggering scenario execution`);
        try {
          const success = await scheduledScenarioService.executeOnPublish(event.id);
          if (success) {
            console.log(`[WorldEvents] Scenario executed successfully for event ${event.id}`);
            // Re-fetch the event to get updated scenarioExecutedAt
            const updatedEvent = await storage.getEvent(event.id);
            return res.status(201).json(updatedEvent);
          }
        } catch (error) {
          console.error(`[WorldEvents] Failed to execute scenario for event ${event.id}:`, error);
        }
      }
      
      res.status(201).json(event);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating event:", error);
      res.status(500).json({ message: "Failed to create event" });
    }
  });

  app.patch("/api/world-events/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid event ID" });
      }

      // Get the existing event to check if status is changing to published
      const existingEvent = await storage.getEvent(id);
      if (!existingEvent) {
        return res.status(404).json({ message: "Event not found" });
      }

      const updates = req.body;
      
      // If imageUrl is a new base64 upload (different from existing), save it to Image Management
      if (updates.imageUrl && updates.imageUrl.startsWith('data:') && updates.imageUrl !== existingEvent.imageUrl) {
        try {
          const eventTitle = updates.title || existingEvent.title;
          const imageName = `Event: ${eventTitle}`;
          await storage.createImage({
            name: imageName.substring(0, 100),
            description: `Image for event "${eventTitle}"`.substring(0, 200),
            imageData: updates.imageUrl,
            category: 'event'
          });
          console.log(`[WorldEvents] Saved uploaded image to Image Management: ${imageName}`);
        } catch (imageError) {
          console.error("[WorldEvents] Failed to save image to Image Management:", imageError);
        }
      }
      
      const event = await storage.updateEvent(id, updates);

      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }

      if (req.user?.id) {
        await storage.createAuditLog({
          action: "update",
          entityType: "event",
          entityId: event.id.toString(),
          userId: req.user.id,
          changes: { updates }
        });
      }

      // Check if status was changed to "published" and trigger scenario execution if configured
      const statusChangedToPublished = updates.status === 'published' && existingEvent.status !== 'published';
      if (statusChangedToPublished && event.scenarioId && event.scenarioExecuteWithPublish && !event.scenarioExecutedAt) {
        console.log(`[WorldEvents] Event ${id} published with execute-on-publish enabled, triggering scenario execution`);
        try {
          const success = await scheduledScenarioService.executeOnPublish(id);
          if (success) {
            console.log(`[WorldEvents] Scenario executed successfully for event ${id}`);
            // Re-fetch the event to get updated scenarioExecutedAt
            const updatedEvent = await storage.getEvent(id);
            return res.json(updatedEvent);
          }
        } catch (error) {
          console.error(`[WorldEvents] Failed to execute scenario for event ${id}:`, error);
        }
      }

      res.json(event);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating event:", error);
      res.status(500).json({ message: "Failed to update event" });
    }
  });

  app.delete("/api/world-events/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid event ID" });
      }

      const deleted = await storage.deleteEvent(id);
      if (!deleted) {
        return res.status(404).json({ message: "Event not found" });
      }

      if (req.user?.id) {
        await storage.createAuditLog({
          action: "delete",
          entityType: "event",
          entityId: id.toString(),
          userId: req.user.id,
          changes: null
        });
      }

      res.json({ message: "Event deleted successfully" });
    } catch (error) {
      console.error("Error deleting event:", error);
      res.status(500).json({ message: "Failed to delete event" });
    }
  });

  // Get published events by location
  app.get("/api/locations/:locationId/events", requireAuth, async (req: Request, res: Response) => {
    try {
      const locationId = parseInt(req.params.locationId);
      if (isNaN(locationId)) {
        return res.status(400).json({ message: "Invalid location ID" });
      }

      const events = await storage.getPublishedEventsByLocation(locationId);
      res.json(events);
    } catch (error) {
      console.error("Error fetching events for location:", error);
      res.status(500).json({ message: "Failed to fetch events for location" });
    }
  });

  // Execute scenario attached to an event
  app.post("/api/world-events/:id/execute-scenario", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid event ID" });
      }

      const event = await storage.getEvent(id);
      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }

      if (!event.scenarioId) {
        return res.status(400).json({ message: "Event has no attached scenario" });
      }

      // Check if scenario already executed
      if (event.scenarioExecutedAt) {
        return res.status(400).json({ 
          message: "Scenario has already been executed",
          results: event.scenarioResults 
        });
      }

      // Execute and record the scenario
      const { execution, result } = await ScenarioExecutionService.executeAndRecord(event.scenarioId, {
        executionType: 'event',
        eventId: id,
        executedById: req.user?.id,
      });

      // Store results in the event with execution reference
      const updatedEvent = await storage.updateEvent(id, {
        scenarioExecutedAt: new Date(),
        scenarioResults: result,
        scenarioExecutionId: execution.id,
      });

      if (req.user?.id) {
        await storage.createAuditLog({
          action: "update",
          entityType: "event",
          entityId: id.toString(),
          userId: req.user.id,
          changes: { scenarioExecuted: true, scenarioId: event.scenarioId, executionId: execution.id }
        });
      }

      res.json({
        message: "Scenario executed successfully",
        event: updatedEvent,
        execution,
        results: result
      });
    } catch (error) {
      console.error("Error executing scenario for event:", error);
      res.status(500).json({ message: "Failed to execute scenario" });
    }
  });

  app.post("/api/world-events/generate", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { prompt } = req.body;
      
      if (!prompt || typeof prompt !== "string") {
        return res.status(400).json({ message: "Valid prompt required" });
      }

      const systemPrompt = `You are a creative fantasy lore generator. Generate a detailed world event based on the user's prompt. Return a JSON object with the following structure:
{
  "title": "Event title (max 100 chars)",
  "year": number,
  "month": number (1-12),
  "day": number (1-31),
  "categoryId": 1,
  "description": "Event description (max 500 chars)",
  "longDescription": "Extended event details and context",
  "effects": {
    "characters": ["Character impact 1", "Character impact 2"],
    "realms": ["Realm impact 1"],
    "races": ["Race impact 1"],
    "factions": ["Faction impact 1"]
  }
}

Ensure all fields are present and properly typed.`;

      const completion = await openai.chat.completions.create({
        model: AI_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt }
        ],
        temperature: 0.8,
        response_format: { type: "json_object" }
      });

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        return res.status(500).json({ message: "Failed to generate event" });
      }

      const generatedEvent = JSON.parse(content);
      res.json(generatedEvent);
    } catch (error) {
      console.error("Error generating event:", error);
      res.status(500).json({ message: "Failed to generate event with AI" });
    }
  });

  app.get("/api/map-pins", requireAuth, async (_req: Request, res: Response) => {
    try {
      const mapPins = await storage.getMapPins();
      res.json(mapPins);
    } catch (error) {
      console.error("Error fetching map pins:", error);
      res.status(500).json({ message: "Failed to fetch map pins" });
    }
  });

  app.get("/api/map-pins/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid map pin ID" });
      }

      const mapPin = await storage.getMapPin(id);
      if (!mapPin) {
        return res.status(404).json({ message: "Map pin not found" });
      }

      res.json(mapPin);
    } catch (error) {
      console.error("Error fetching map pin:", error);
      res.status(500).json({ message: "Failed to fetch map pin" });
    }
  });

  app.post("/api/map-pins", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const validatedData = insertMapPinSchema.parse(req.body);
      const mapPin = await storage.createMapPin(validatedData);
      res.status(201).json(mapPin);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating map pin:", error);
      res.status(500).json({ message: "Failed to create map pin" });
    }
  });

  app.patch("/api/map-pins/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid map pin ID" });
      }

      const updates = req.body;
      const mapPin = await storage.updateMapPin(id, updates);

      if (!mapPin) {
        return res.status(404).json({ message: "Map pin not found" });
      }

      res.json(mapPin);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating map pin:", error);
      res.status(500).json({ message: "Failed to update map pin" });
    }
  });

  app.delete("/api/map-pins/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid map pin ID" });
      }

      const deleted = await storage.deleteMapPin(id);
      if (!deleted) {
        return res.status(404).json({ message: "Map pin not found" });
      }

      res.json({ message: "Map pin deleted successfully" });
    } catch (error) {
      console.error("Error deleting map pin:", error);
      res.status(500).json({ message: "Failed to delete map pin" });
    }
  });

  app.get("/api/locations", requireAuth, async (_req: Request, res: Response) => {
    try {
      const locations = await storage.getLocations();
      res.json(locations);
    } catch (error) {
      console.error("Error fetching locations:", error);
      res.status(500).json({ message: "Failed to fetch locations" });
    }
  });

  app.get("/api/locations/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid location ID" });
      }

      const location = await storage.getLocation(id);
      if (!location) {
        return res.status(404).json({ message: "Location not found" });
      }

      res.json(location);
    } catch (error) {
      console.error("Error fetching location:", error);
      res.status(500).json({ message: "Failed to fetch location" });
    }
  });

  app.post("/api/locations", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const validatedData = insertLocationSchema.parse(req.body);
      const location = await storage.createLocation({
        ...validatedData,
        createdBy: req.user!.id,
      });
      res.status(201).json(location);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error creating location:", error);
      res.status(500).json({ message: "Failed to create location" });
    }
  });

  app.patch("/api/locations/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid location ID" });
      }

      console.log("PATCH /api/locations/:id - Request body:", JSON.stringify(req.body));
      
      // Validate updates with partial schema
      const validatedUpdates = insertLocationSchema.partial().parse(req.body);
      console.log("PATCH /api/locations/:id - Validated updates:", JSON.stringify(validatedUpdates));
      
      const location = await storage.updateLocation(id, validatedUpdates);
      console.log("PATCH /api/locations/:id - Updated location:", JSON.stringify(location));

      if (!location) {
        return res.status(404).json({ message: "Location not found" });
      }

      res.json(location);
    } catch (error) {
      if (error instanceof ZodError) {
        const validationError = fromZodError(error);
        return res.status(400).json({ message: validationError.message });
      }
      console.error("Error updating location:", error);
      res.status(500).json({ message: "Failed to update location" });
    }
  });

  app.delete("/api/locations/:id", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid location ID" });
      }

      const deleted = await storage.deleteLocation(id);
      if (!deleted) {
        return res.status(404).json({ message: "Location not found" });
      }

      res.json({ message: "Location deleted successfully" });
    } catch (error) {
      console.error("Error deleting location:", error);
      res.status(500).json({ message: "Failed to delete location" });
    }
  });

  app.get("/api/audit-logs", requireRole("admin"), async (req: Request, res: Response) => {
    try {
      const { entityType, entityId } = req.query;
      
      const logs = await storage.getAuditLogs({
        entityType: entityType as string | undefined,
        entityId: entityId as string | undefined
      });
      
      res.json(logs);
    } catch (error) {
      console.error("Error fetching audit logs:", error);
      res.status(500).json({ message: "Failed to fetch audit logs" });
    }
  });
}
