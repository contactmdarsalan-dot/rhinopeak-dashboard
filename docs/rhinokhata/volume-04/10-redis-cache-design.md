# Chapter 10: Redis & Cache Data Design

> **Volume 4:** Database Design & ERD  
> **Chapter:** 10 of 13  
> **Est. Pages:** 15  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Redis Data Categories

| Category | Purpose | TTL | Eviction |
|----------|---------|-----|----------|
| **Sessions** | JWT blacklist, user session cache | 15 min – 7 days | No eviction (TTL-driven) |
| **API Cache** | Cached API responses (product list, chart of accounts) | 60–300s | allkeys-lru |
| **Rate Limiter** | Sliding window request counts | Window-based | volatile-ttl |
| **Pub/Sub** | WebSocket event distribution | N/A (pub/sub) | N/A |
| **Celery Broker** | Task queue for async jobs | Message acked | N/A |

## 2. Cache Key Naming Convention

```
rhino:{env}:{domain}:{entity}:{id}:{qualifier}

Examples:
rhino:prod:session:usr-001:sess-abc123
rhino:prod:cache:sales:order:SALE-0042
rhino:prod:cache:accounts:chart:wks-001
rhino:prod:ratelimit:usr-001:api:v1
rhino:prod:celery:default:task-uuid
```

## 3. Session Cache Schema

```json
// Key: rhino:prod:session:{userId}:{sessionId}
{
  "userId": "usr-001",
  "workspaceId": "wks-001",
  "role": "admin",
  "permissions": ["sales.*", "inventory.*"],
  "ipAddress": "192.168.1.1",
  "userAgent": "Mozilla/5.0...",
  "deviceFingerprint": "hash-abc",
  "authenticatedAt": "2026-07-15T10:30:00Z",
  "lastActivityAt": "2026-07-15T11:45:00Z"
}
// TTL: 900s (15 min) — extended on each API call
```

## 4. API Response Cache Schema

```json
// Key: rhino:prod:cache:inventory:products:wks-001:status=active
{
  "data": [ /* serialized response */ ],
  "cachedAt": "2026-07-15T10:30:00Z",
  "ttl": 120
}
// TTL: 120s for product list, 300s for static chart of accounts
// Invalidated on any write to the resource
```

## 5. Rate Limiter Schema

```python
# Key: rhino:prod:ratelimit:{scope}:{userId}:v1
# Value: Sorted Set of timestamps
# Algorithm: Sliding window

# Check:
current_count = ZCARD("rhino:prod:ratelimit:user:usr-001:v1")
if current_count >= MAX_REQUESTS:
    return 429

# Record request:
ZADD("rhino:prod:ratelimit:user:usr-001:v1", current_timestamp)
EXPIRE("rhino:prod:ratelimit:user:usr-001:v1", window_seconds)
```

## 6. Pub/Sub Channels

```
Channel: rhino:ws:workspace:{wks_id}
  → Messages broadcast to all connected WebSocket clients in workspace

Channel: rhino:ws:user:{user_id}
  → Messages sent to specific user across devices

Channel: rhino:events:{event_type}
  → Internal pub/sub for cross-service event distribution

Channel: rhino:cache:invalidate
  → Cache invalidation notifications between service instances
  → Payload: { "pattern": "product:*" }
```

---

*End of Chapter 10: Redis & Cache Data Design*
