import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";

neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle({ client: pool, schema });

let performanceMonitorInstance: { recordQuery: (query: string, duration: number) => void } | null = null;

export function setPerformanceMonitor(monitor: { recordQuery: (query: string, duration: number) => void }) {
  performanceMonitorInstance = monitor;
}

export async function timedQuery<T>(queryFn: () => Promise<T>, description: string): Promise<T> {
  const start = Date.now();
  try {
    const result = await queryFn();
    const duration = Date.now() - start;
    if (performanceMonitorInstance && duration > 50) {
      performanceMonitorInstance.recordQuery(description, duration);
    }
    return result;
  } catch (error) {
    const duration = Date.now() - start;
    if (performanceMonitorInstance) {
      performanceMonitorInstance.recordQuery(`[ERROR] ${description}`, duration);
    }
    throw error;
  }
}
