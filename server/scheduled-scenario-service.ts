import { db } from "./db";
import { events } from "@shared/schema";
import { eq, lte, isNull, and, isNotNull } from "drizzle-orm";
import { ScenarioExecutionService } from "./scenario-execution-service";

export class ScheduledScenarioService {
  private intervalId: NodeJS.Timeout | null = null;
  private isRunning = false;
  private checkIntervalMs = 60000;

  start(intervalMs: number = 120000) { // Default to 2 minutes instead of 1 minute
    if (this.isRunning) {
      console.log("[ScheduledScenario] Service already running");
      return;
    }

    this.checkIntervalMs = intervalMs;
    this.isRunning = true;
    console.log(`[ScheduledScenario] Starting scheduled scenario execution service (checking every ${intervalMs / 1000}s)`);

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
    console.log("[ScheduledScenario] Service stopped");
  }

  private async runCheck() {
    try {
      const now = new Date();

      const pendingEvents = await db
        .select()
        .from(events)
        .where(
          and(
            isNotNull(events.scenarioId),
            isNull(events.scenarioExecutedAt),
            isNotNull(events.scenarioExecuteAt),
            lte(events.scenarioExecuteAt, now)
          )
        );

      if (pendingEvents.length === 0) {
        return;
      }

      console.log(`[ScheduledScenario] Found ${pendingEvents.length} event(s) with scenarios to execute`);

      for (const event of pendingEvents) {
        if (!event.scenarioId) continue;

        try {
          console.log(`[ScheduledScenario] Executing scenario ${event.scenarioId} for event "${event.title}" (ID: ${event.id})`);

          const { execution, result } = await ScenarioExecutionService.executeAndRecord(event.scenarioId, {
            executionType: 'event',
            eventId: event.id,
          });

          await db
            .update(events)
            .set({
              scenarioExecutedAt: new Date(),
              scenarioResults: result,
              scenarioExecutionId: execution.id,
            })
            .where(eq(events.id, event.id));

          console.log(`[ScheduledScenario] Successfully executed scenario for event "${event.title}" (execution #${execution.id})`);
        } catch (error) {
          console.error(`[ScheduledScenario] Failed to execute scenario for event ${event.id}:`, error);
        }
      }
    } catch (error) {
      console.error("[ScheduledScenario] Error during scheduled check:", error);
    }
  }

  async executeOnPublish(eventId: number): Promise<boolean> {
    try {
      const [event] = await db
        .select()
        .from(events)
        .where(eq(events.id, eventId));

      if (!event) {
        console.error(`[ScheduledScenario] Event ${eventId} not found`);
        return false;
      }

      if (!event.scenarioId) {
        console.log(`[ScheduledScenario] Event ${eventId} has no attached scenario`);
        return false;
      }

      if (!event.scenarioExecuteWithPublish) {
        console.log(`[ScheduledScenario] Event ${eventId} not configured for execute-on-publish`);
        return false;
      }

      if (event.scenarioExecutedAt) {
        console.log(`[ScheduledScenario] Scenario for event ${eventId} already executed`);
        return false;
      }

      console.log(`[ScheduledScenario] Executing scenario ${event.scenarioId} on publish for event "${event.title}"`);

      const { execution, result } = await ScenarioExecutionService.executeAndRecord(event.scenarioId, {
        executionType: 'event',
        eventId: event.id,
      });

      await db
        .update(events)
        .set({
          scenarioExecutedAt: new Date(),
          scenarioResults: result,
          scenarioExecutionId: execution.id,
        })
        .where(eq(events.id, event.id));

      console.log(`[ScheduledScenario] Successfully executed scenario on publish for event "${event.title}" (execution #${execution.id})`);
      return true;
    } catch (error) {
      console.error(`[ScheduledScenario] Failed to execute scenario on publish for event ${eventId}:`, error);
      return false;
    }
  }
}

export const scheduledScenarioService = new ScheduledScenarioService();
