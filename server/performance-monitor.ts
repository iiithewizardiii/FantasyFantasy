import { Request, Response, NextFunction } from "express";

interface PerformanceMetric {
  path: string;
  method: string;
  duration: number;
  timestamp: Date;
  statusCode: number;
}

interface QueryMetric {
  query: string;
  duration: number;
  timestamp: Date;
}

interface PerformanceStats {
  avgResponseTime: number;
  maxResponseTime: number;
  minResponseTime: number;
  requestCount: number;
  slowRequests: number;
}

const SLOW_THRESHOLD_MS = 500;
const SLOW_QUERY_THRESHOLD_MS = 100;
const MAX_METRICS_STORED = 1000;
const MAX_SLOW_ENDPOINTS = 50;

class PerformanceMonitor {
  private apiMetrics: PerformanceMetric[] = [];
  private queryMetrics: QueryMetric[] = [];
  private slowEndpoints: Map<string, { count: number; avgDuration: number; lastSeen: Date }> = new Map();

  recordApiCall(metric: PerformanceMetric): void {
    this.apiMetrics.push(metric);
    
    if (this.apiMetrics.length > MAX_METRICS_STORED) {
      this.apiMetrics = this.apiMetrics.slice(-MAX_METRICS_STORED);
    }

    if (metric.duration > SLOW_THRESHOLD_MS) {
      const key = `${metric.method} ${metric.path}`;
      const existing = this.slowEndpoints.get(key);
      
      if (existing) {
        existing.count++;
        existing.avgDuration = (existing.avgDuration * (existing.count - 1) + metric.duration) / existing.count;
        existing.lastSeen = metric.timestamp;
      } else {
        if (this.slowEndpoints.size >= MAX_SLOW_ENDPOINTS) {
          const oldest = Array.from(this.slowEndpoints.entries())
            .sort((a, b) => a[1].lastSeen.getTime() - b[1].lastSeen.getTime())[0];
          if (oldest) {
            this.slowEndpoints.delete(oldest[0]);
          }
        }
        this.slowEndpoints.set(key, { count: 1, avgDuration: metric.duration, lastSeen: metric.timestamp });
      }

      console.log(`[SLOW] ${metric.method} ${metric.path} took ${metric.duration}ms`);
    }
  }

  recordQuery(query: string, duration: number): void {
    const metric: QueryMetric = {
      query: query.substring(0, 200),
      duration,
      timestamp: new Date(),
    };
    
    this.queryMetrics.push(metric);
    
    if (this.queryMetrics.length > MAX_METRICS_STORED) {
      this.queryMetrics = this.queryMetrics.slice(-MAX_METRICS_STORED);
    }

    if (duration > SLOW_QUERY_THRESHOLD_MS) {
      console.log(`[QUERY_TIME] ${duration}ms: ${query.substring(0, 100)}...`);
    }
  }

  getStats(): {
    api: PerformanceStats;
    slowEndpoints: Array<{ endpoint: string; count: number; avgDuration: number }>;
    recentSlowQueries: QueryMetric[];
    recentSlowRequests: PerformanceMetric[];
  } {
    const slowApiMetrics = this.apiMetrics.filter(m => m.duration > SLOW_THRESHOLD_MS);
    const recentMetrics = this.apiMetrics.slice(-100);
    
    const apiStats: PerformanceStats = {
      avgResponseTime: recentMetrics.length > 0 
        ? recentMetrics.reduce((sum, m) => sum + m.duration, 0) / recentMetrics.length 
        : 0,
      maxResponseTime: recentMetrics.length > 0 
        ? Math.max(...recentMetrics.map(m => m.duration)) 
        : 0,
      minResponseTime: recentMetrics.length > 0 
        ? Math.min(...recentMetrics.map(m => m.duration)) 
        : 0,
      requestCount: this.apiMetrics.length,
      slowRequests: slowApiMetrics.length,
    };

    const slowEndpointsList = Array.from(this.slowEndpoints.entries())
      .map(([endpoint, data]) => ({ endpoint, ...data }))
      .sort((a, b) => b.avgDuration - a.avgDuration)
      .slice(0, 20);

    const recentSlowQueries = this.queryMetrics
      .filter(q => q.duration > SLOW_QUERY_THRESHOLD_MS)
      .slice(-20)
      .reverse();

    const recentSlowRequests = slowApiMetrics.slice(-20).reverse();

    return {
      api: apiStats,
      slowEndpoints: slowEndpointsList,
      recentSlowQueries,
      recentSlowRequests,
    };
  }

  clearMetrics(): void {
    this.apiMetrics = [];
    this.queryMetrics = [];
    this.slowEndpoints.clear();
  }
}

export const performanceMonitor = new PerformanceMonitor();

export function performanceMiddleware(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();
  
  res.on("finish", () => {
    const duration = Date.now() - start;
    
    if (req.path.startsWith("/api/")) {
      performanceMonitor.recordApiCall({
        path: req.path,
        method: req.method,
        duration,
        timestamp: new Date(),
        statusCode: res.statusCode,
      });
    }
  });
  
  next();
}

export function timeQuery<T>(queryFn: () => Promise<T>, queryDescription: string): Promise<T> {
  const start = Date.now();
  return queryFn().then(result => {
    const duration = Date.now() - start;
    performanceMonitor.recordQuery(queryDescription, duration);
    return result;
  }).catch(err => {
    const duration = Date.now() - start;
    performanceMonitor.recordQuery(`[ERROR] ${queryDescription}`, duration);
    throw err;
  });
}
