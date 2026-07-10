# Chapter 11: Scalability & Performance

> **Volume 3:** System Architecture & Microservices  
> **Chapter:** 11 of 13  
> **Est. Pages:** 30  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Scalability Dimensions

RhinoKhata must scale across four dimensions:

| Dimension | Strategy | Target |
|-----------|----------|--------|
| **Users** | Horizontal pod autoscaling + connection pooling | 10,000+ concurrent users |
| **Data Volume** | MongoDB sharding + archival | 50 TB+ per cluster |
| **Workspaces** | Shard key distribution + resource quotas | 10,000+ workspaces |
| **Features** | Service decomposition + pluggable modules | Add microservices without changing existing ones |

## 2. Horizontal Scaling

### 2.1 Stateless Services

All Django service pods are stateless; scaling is purely additive:

```
Normal load:  3 replicas per service
Peak load:    10 replicas per service (HPA triggers at 70% CPU)
Batch ops:    20 replicas (Celery workers scale independently)
```

### 2.2 Database Scaling

```
MongoDB sharding trigger: When a shard exceeds 500 GB or 50k ops/sec
    → Add new shard (automated via Terraform)
    → Balancer redistributes chunks (online, zero downtime)

PostgreSQL scaling:
    → Read replicas for reporting (up to 5 replicas)
    → Connection pooling via PgBouncer
    → Partitioning for audit_logs, events tables
```

### 2.3 Connection Pooling

```python
# Django database configuration for MongoDB
DATABASES = {
    'default': {
        'ENGINE': 'djongo',
        'NAME': 'rhinokhata',
        'CLIENT': {
            'host': MONGODB_URI,
            'maxPoolSize': 50,       # Per process
            'minPoolSize': 5,
            'maxIdleTimeMS': 30000,
            'retryWrites': True,
        }
    }
}
```

## 3. Caching Strategy (Deep Dive)

### 3.1 Multi-Level Cache

```
Request → L1: Browser Cache (Cache-Control headers)
    │
    └── Miss → L2: CDN Cache (Cloudflare — static assets, public API)
        │
        └── Miss → L3: Redis Cache (API response, session)
            │
            └── Miss → L4: MongoDB (primary data)
```

### 3.2 Cache Invalidation Patterns

```python
# Write-Through Cache
def update_product(product_id, data):
    # 1. Update database
    product = Product.objects.get(id=product_id)
    product.update(**data)
    
    # 2. Update cache synchronously
    cache.set(f"product:{product_id}", product, ttl=300)
    
    # 3. Invalidate list caches
    cache.delete_pattern(f"product:list:{product.workspace_id}:*")
    
    # 4. Emit invalidation event for other services
    event_bus.publish("product.updated", {"productId": product_id})
```

### 3.3 Cache Warming

```python
# On deployment, warm critical caches
@receiver(post_startup)
def warm_caches(sender, **kwargs):
    # Warm product search index
    for workspace in Workspace.objects.all():
        products = Product.objects.filter(workspace_id=workspace.id)[:100]
        for product in products:
            cache.set(f"product:{product.id}", product, timeout=300)
```

## 4. Database Performance

### 4.1 Query Optimization

```javascript
// Bad: No index, full collection scan
db.sales_orders.find({ status: "pending" })

// Good: Compound index on workspaceId + status
db.sales_orders.find({ workspaceId: "wks-001", status: "pending" })
    .hint({ workspaceId: 1, status: 1 })
```

### 4.2 Aggregation Pipeline Optimization

```javascript
// Optimized aggregation: $match early, $project last
db.sales_orders.aggregate([
  { $match: { workspaceId: "wks-001", createdAt: { $gte: startDate } } },
  { $group: { _id: "$customer.id", total: { $sum: "$total" } } },
  { $sort: { total: -1 } },
  { $limit: 10 },
  { $project: { customerId: "$_id", total: 1, _id: 0 } }
])
```

### 4.3 Read Preference

```python
# Read from secondary for reporting queries
db.sales_orders.find(filter).read_preference(ReadPreference.SECONDARY_PREFERRED)

# Read from primary for transactional queries
db.sales_orders.insert_one(document).read_preference(ReadPreference.PRIMARY)
```

## 5. Performance Budgets

| Metric | Budget | Measurement |
|--------|--------|-------------|
| API p95 latency (reads) | <200ms | Prometheus + Grafana |
| API p95 latency (writes) | <500ms | Prometheus + Grafana |
| Page load (dashboard) | <3s | Lighthouse CI |
| Page load (form) | <1s | Lighthouse CI |
| Mobile app cold start | <2s | Firebase Performance |
| Offline sync (100 records) | <5s | Integration test |
| Report generation (1yr data) | <30s | Celery task monitoring |
| Database query (p99) | <1s | MongoDB profiler |
| Image upload | <5s (10MB) | End-to-end test |

## 6. Rate Limiting

### 6.1 Sliding Window Algorithm

```python
# Redis-based sliding window rate limiter
def check_rate_limit(key: str, max_requests: int, window_seconds: int) -> bool:
    now = int(time.time())
    window_start = now - window_seconds
    
    # Remove old entries
    redis.zremrangebyscore(f"ratelimit:{key}", 0, window_start)
    
    # Count current window
    count = redis.zcard(f"ratelimit:{key}")
    
    if count >= max_requests:
        return False  # Rate limited
    
    # Add current request
    redis.zadd(f"ratelimit:{key}", {str(now): now})
    redis.expire(f"ratelimit:{key}", window_seconds)
    return True
```

## 7. Load Testing Targets

| Scenario | Concurrent Users | Target Response | Expected RPS |
|----------|-----------------|----------------|--------------|
| Normal business hours | 500 | <200ms | 200 |
| Month-end closing | 1000 | <500ms | 500 |
| Flash sale / peak | 3000 | <1s | 1500 |
| Batch import | 10 (admin) | <30s per batch | 50 |

## 8. Resource Sizing Guide

### 8.1 Service Resource Requests

| Service Size | CPU Request | Memory Request | Replicas |
|-------------|-------------|----------------|----------|
| Small (auth, notifications) | 100m | 256Mi | 2-5 |
| Medium (sales, inventory) | 250m | 512Mi | 3-10 |
| Large (reporting, MRP) | 500m | 1Gi | 2-5 |
| Batch (Celery workers) | 500m | 1Gi | 2-20 |

### 8.2 Database Sizing

| Metric | Starter | Growth | Enterprise |
|--------|---------|--------|------------|
| Storage | 10 GB | 100 GB | 1 TB+ |
| RAM | 4 GB | 16 GB | 64 GB |
| Shards | 1 | 3 | 6+ |
| Connections | 100 | 500 | 2000+ |

---

*End of Chapter 11: Scalability & Performance*
