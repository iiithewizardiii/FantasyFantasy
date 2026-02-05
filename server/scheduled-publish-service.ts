import { db } from "./db";
import { events } from "@shared/schema";
import { eq, lte, and, isNotNull } from "drizzle-orm";

export class ScheduledPublishService {
  private intervalId: NodeJS.Timeout | null = null;
  private isRunning = false;
  private checkIntervalMs = 60000;

  start(intervalMs: number = 120000) {
    if (this.isRunning) {
      console.log("[ScheduledPublish] Service already running");
      return;
    }

    this.checkIntervalMs = intervalMs;
    this.isRunning = true;
    console.log(`[ScheduledPublish] Starting scheduled publish service (checking every ${intervalMs / 1000}s)`);

    this.runCheck();

    this.intervalId = setInterval(() => {
      this.runCheck();
    }, this.checkIntervalMs);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log("[ScheduledPublish] Service stopped");
  }

  private async runCheck() {
    try {
      const now = new Date();

      const pendingEvents = await db
        .select()
        .from(events)
        .where(
          and(
            eq(events.status, 'draft'),
            isNotNull(events.scheduledPublishAt),
            lte(events.scheduledPublishAt, now)
          )
        );

      if (pendingEvents.length === 0) {
        return;
      }

      console.log(`[ScheduledPublish] Found ${pendingEvents.length} event(s) to auto-publish`);

      for (const event of pendingEvents) {
        try {
          console.log(`[ScheduledPublish] Publishing event "${event.title}" (ID: ${event.id})`);

          await db
            .update(events)
            .set({
              status: 'published',
              updatedAt: new Date(),
            })
            .where(eq(events.id, event.id));

          console.log(`[ScheduledPublish] Successfully published event "${event.title}"`);
        } catch (error) {
          console.error(`[ScheduledPublish] Failed to publish event ${event.id}:`, error);
        }
      }
    } catch (error) {
      console.error("[ScheduledPublish] Error checking for scheduled publishes:", error);
    }
  }
}

export const scheduledPublishService = new ScheduledPublishService();
