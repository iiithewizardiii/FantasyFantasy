---
name: performance-optimization
description: Guide for optimizing Fantasy Fantasy performance. Use when the user asks to speed up pages, reduce loading times, optimize queries, check for slow endpoints, or improve database performance.
---

# Performance Optimization Reference

This skill provides patterns and tools for identifying and fixing performance issues in Fantasy Fantasy.

## Quick Diagnosis Commands

### Check Slow Endpoints
```bash
grep "SLOW" /tmp/logs/*.log | tail -50
```

### Check Database Query Times
```bash
grep "QUERY_TIME" /tmp/logs/*.log | sort -t: -k4 -rn | head -20
```

### View Performance Dashboard
Navigate to `/admin/performance` to see real-time metrics.

## Common Performance Issues & Solutions

### 1. N+1 Query Problems

**Symptom**: Page makes many sequential database calls  
**Solution**: Use JOINs or batch fetching

```typescript
// BAD: N+1 queries
const characters = await storage.getCharacters();
for (const char of characters) {
  char.abilities = await storage.getAbilitiesForCharacter(char.id);
}

// GOOD: Single query with JOIN
const characters = await db.select()
  .from(characters)
  .leftJoin(characterAbilities, eq(characters.id, characterAbilities.characterId));
```

### 2. Missing Database Indexes

**Check for slow queries in logs, then add indexes:**

```typescript
// In shared/schema.ts
export const characters = pgTable("characters", {
  // ... columns
}, (table) => ({
  userIdIdx: index("characters_user_id_idx").on(table.userId),
  factionIdx: index("characters_faction_idx").on(table.faction),
}));
```

**Common index candidates:**
- Foreign keys (userId, characterId, etc.)
- Frequently filtered columns (faction, class, status)
- Columns used in WHERE clauses

### 3. Large Payload Issues (Images)

**Problem**: Base64 image data bloats API responses

**Solutions:**

1. **Use Image Reference System:**
```typescript
// Store reference instead of base64
thumbnailId: imageId  // Just the ID
// Separate endpoint serves image with caching
GET /api/images/:id/file  // Returns binary with 24hr cache
```

2. **Lightweight Metadata Endpoints:**
```typescript
// Return only id/name for dropdowns
GET /api/reference/abilities  // {id, name}[] only
GET /api/reference/characters
```

3. **Pagination for large lists:**
```typescript
GET /api/characters?limit=20&offset=0
```

### 4. Redundant API Calls

**Problem**: Same data fetched multiple times

**Solutions:**

1. **React Query with proper staleTime:**
```typescript
useQuery({
  queryKey: ["/api/abilities"],
  staleTime: 1000 * 60 * 5, // 5 minutes for stable data
});
```

2. **Server-side request deduplication:**
```typescript
// server/request-cache.ts - 2-second TTL cache
const cached = requestCache.get(cacheKey);
if (cached) return cached;
```

3. **Consolidated endpoints:**
```typescript
// One call instead of 5
GET /api/dashboard/data  // Returns user, characters, stats, etc.
```

### 5. Heavy Background Services

**Problem**: Background jobs blocking main thread

**Solutions:**
- Run expensive operations on intervals (2+ minutes, not every second)
- Use early-exit logic when no work needed
- Batch database writes

## Caching Strategies

### HTTP Caching (Server)
```typescript
// server/routes.ts
const cacheShort = cacheFor(60);    // 1 minute - frequently changing
const cacheMedium = cacheFor(300);  // 5 minutes - semi-stable
const cacheLong = cacheFor(1800);   // 30 minutes - stable reference data

app.get("/api/classes", cacheLong, handler);  // Classes rarely change
app.get("/api/factions", handler);            // No cache - editable
```

**When NOT to cache:**
- Endpoints that modify data
- User-specific data that changes often
- Data that must be fresh after edits

### React Query (Client)
```typescript
// Stable reference data
staleTime: 1000 * 60 * 5  // 5 minutes

// User data that updates
staleTime: 1000 * 30      // 30 seconds

// Always fresh (mutations, real-time)
staleTime: 0

// After mutations, invalidate cache:
queryClient.invalidateQueries({ queryKey: ["/api/factions"] });
```

### In-Memory Caching (Server)
```typescript
// server/reward-distribution-service.ts pattern
const thumbnailCache = new Map<number, {data: string, timestamp: number}>();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

function getCachedThumbnail(id: number) {
  const cached = thumbnailCache.get(id);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  return null;
}
```

## Fantasy Fantasy Specific Optimizations

### Already Implemented
- Request deduplication (`server/request-cache.ts`)
- Lightweight reference endpoints (`/api/reference/*`)
- Image reference system with binary endpoints
- Performance middleware for timing (when enabled)
- Batched achievement checks
- Background service optimization (2-min intervals)

### Key Files
| File | Purpose |
|------|---------|
| `server/request-cache.ts` | Request deduplication cache |
| `server/performance-monitor.ts` | Query and API timing |
| `server/routes.ts` | HTTP caching middleware |
| `client/src/lib/queryClient.ts` | React Query defaults |

## Optimization Checklist

When asked to optimize, check:

1. [ ] **Slow endpoints**: Check `/admin/performance` or logs for slow APIs
2. [ ] **Large payloads**: Look for base64 images in API responses
3. [ ] **Missing indexes**: Check frequently-queried columns
4. [ ] **N+1 queries**: Look for loops making DB calls
5. [ ] **Redundant fetches**: Same queryKey called multiple times
6. [ ] **Cache invalidation**: Data not refreshing after edits = needs invalidation
7. [ ] **Background services**: Check scheduler intervals

## Adding New Optimizations

### For New Endpoints
1. Decide caching strategy (none, short, medium, long)
2. Return minimal data needed
3. Consider if reference endpoint needed for dropdowns

### For New Components
1. Set appropriate staleTime on queries
2. Use loading skeletons
3. Implement pagination for large lists

### For Database Changes
1. Add indexes for new foreign keys
2. Consider query patterns when designing schema
3. Use composite indexes for multi-column filters
