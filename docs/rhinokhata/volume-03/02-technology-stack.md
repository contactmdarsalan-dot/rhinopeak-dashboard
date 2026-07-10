# Chapter 02: Technology Stack & Rationale

> **Volume 3:** System Architecture & Microservices  
> **Chapter:** 02 of 13  
> **Est. Pages:** 35  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Backend Technologies

### 1.1 Django + Django REST Framework (DRF)

**Primary stack for all business-domain microservices (26 of 28 services).**

| Factor | Decision |
|--------|----------|
| Version | Django 5.x LTS, DRF 3.15+ |
| Python | 3.12+ |
| Reason | Mature, batteries-included, excellent ORM-like ODM for MongoDB via Djongo/Beanie bridge, admin interface, DRF for REST APIs |

**Rationale:**
- **Existing codebase**: RhinoKhata's current implementation is Django-based; migration to microservices preserves investment
- **DRF ecosystem**: Serializers, viewsets, routers, authentication classes, permissions framework
- **Monorepo-friendly**: Shared models and utilities via Python packages
- **Admin interface**: Built-in admin for internal operations (with security hardening)
- **Community**: Large ecosystem of packages for payments, SMS, file handling, Celery integration

### 1.2 FastAPI

**Used for Reporting Service and lightweight BFF (Backend-for-Frontend) layers.**

| Factor | Decision |
|--------|----------|
| Version | 0.110+ |
| Reason | Async-native, Pydantic validation, auto OpenAPI generation, high throughput for aggregation queries |

**Rationale:**
- **Performance**: Async I/O handles concurrent report generation with high throughput
- **Data validation**: Pydantic models for complex report schemas
- **Auto-docs**: OpenAPI spec generation for reporting endpoints consumed by BI tools
- **Limited scope**: Only for read-heavy, aggregation-heavy reporting workloads

### 1.3 Node.js

**Notification Service only.**

| Factor | Decision |
|--------|----------|
| Version | 22 LTS |
| Reason | WebSocket handling, push notification libraries, event-driven I/O |

**Rationale:**
- **WebSocket**: Better WebSocket/SSE support for real-time notifications
- **Push notifications**: firebase-admin SDK, APNs libraries
- **Event-driven**: Natural fit for notification delivery pipeline
- **Small scope**: Single-purpose service; no domain logic

## 2. Database Technologies

### 2.1 MongoDB (Primary Database)

| Factor | Decision |
|--------|----------|
| Version | 7.0+ |
| Deployment | Sharded cluster (6 shards), 3 replica sets per shard |
| Storage Engine | WiredTiger |
| Driver | PyMongo + MongoEngine (ODM) |

**Rationale:**
- **Current database**: RhinoKhata already uses MongoDB; migration preserves investment
- **Schema flexibility**: Each microservice owns its collections; polymorphic documents (e.g., different journal line types)
- **Document model**: ERP entities are naturally document-oriented (order with line items, BOM with components)
- **Horizontal scaling**: Native sharding for tenant data distribution
- **Performance**: Aggregation pipeline for reporting and analytics
- **Geospatial**: Support for location-based features (attendance GPS, delivery zones)

### 2.2 PostgreSQL (Reporting Read Replica)

| Factor | Decision |
|--------|----------|
| Version | 16 |
| Deployment | Read replica, updated via change data capture (CDC) from MongoDB |
| Usage | BI tool queries, complex joins across services, materialized views |

**Rationale:**
- **Relational reporting**: BI tools (Metabase, Power BI) work best with SQL
- **Joins**: Cross-service data for executive dashboards (sales + inventory + accounting)
- **Materialized views**: Pre-computed aggregations for dashboards
- **CDC sync**: Debezium → Kafka → PostgreSQL for near-real-time replication

### 2.3 Redis

| Factor | Decision |
|--------|----------|
| Version | 7.2+ |
| Deployment | Cluster (3 nodes minimum) |
| Usage | Session cache, API response cache, rate limiter data, Celery broker, WebSocket pub/sub |

### 2.4 Elasticsearch

| Factor | Decision |
|--------|----------|
| Version | 8.x |
| Usage | Full-text product search, audit log search, log aggregation |

## 3. Message Broker

### RabbitMQ

| Factor | Decision |
|--------|----------|
| Version | 3.13+ |
| Deployment | Cluster (3 nodes) with mirrored queues |
| Protocol | AMQP 0-9-1 |
| Usage | Event bus for all inter-service communication |

**Rationale:**
- **Reliability**: Persistent queues, message acknowledgments, dead-letter exchanges
- **Routing**: Topic exchanges for event filtering per service
- **Maturity**: Proven in production for ERP workloads
- **Alternatives considered**: Kafka (too heavy for current scale), Redis pub/sub (no persistence guarantees)

## 4. Frontend Technologies

### Next.js

| Factor | Decision |
|--------|----------|
| Version | 14+ (App Router) |
| Rendering | Client-side rendering (SPA) for app; SSR for marketing pages |
| State | TanStack Query (server state), Zustand (client state) |
| Styling | Tailwind CSS + shadcn/ui components |
| Forms | React Hook Form + Zod validation |
| Charts | Recharts (dashboards), D3 (custom visualizations) |

**Rationale:**
- **React ecosystem**: Component reusability, large library ecosystem
- **ISR/SSR**: Marketing pages and public eCommerce storefront with SEO
- **SPA app**: Dashboard is client-rendered for responsiveness
- **Full-stack**: API routes for BFF patterns if needed

### Flutter (Mobile)

| Factor | Decision |
|--------|----------|
| Version | 3.22+ (Dart 3.4+) |
| State Management | Riverpod |
| Offline Storage | Hive / Isar |
| HTTP | Dio with interceptor for auth/retry |
| Architecture | Clean Architecture (data → domain → presentation) |

**Rationale:**
- **Cross-platform**: Single codebase for Android and iOS
- **Performance**: Compiled to native ARM code
- **Offline-first**: Hive supports offline queue, sync engine
- **Barcode scanning**: Native camera plugins with good performance

## 5. Infrastructure Technologies

| Technology | Purpose |
|------------|---------|
| Docker | Container runtime for all services |
| Kubernetes (K8s) | Orchestration, auto-scaling, service discovery |
| Traefik | API Gateway with auto TLS (Let's Encrypt) |
| Helm | Chart management for K8s deployments |
| ArgoCD | GitOps deployment (config in Git = deployed state) |
| Terraform | Infrastructure as Code (cloud resources) |
| Prometheus + Grafana | Metrics collection and dashboards |
| ELK Stack / Loki | Log aggregation and search |
| Sentry | Error tracking across all services |
| Vault | Secrets management |

## 6. CI/CD Pipeline

```
Developer Push → GitHub
    │
    ▼
GitHub Actions:
    ├── Lint (ruff, eslint, dart analyze)
    ├── Type Check (pyright, TypeScript, dart)
    ├── Test (pytest, jest, flutter test)
    ├── Build (docker build)
    ├── Security Scan (trivy)
    └── Deploy (ArgoCD sync)
```

## 7. Development Tooling

| Tool | Purpose |
|------|---------|
| Poetry | Python dependency management |
| pnpm | Node.js workspace management |
| uv | Fast Python package resolver |
| Ruff | Python linter and formatter |
| pyright | Python type checking |
| pre-commit | Pre-commit hook framework |
| Docker Compose | Local development environment |
| Tilt | Local K8s development environment |
| Swagger UI / ReDoc | API documentation browsing |

---

*End of Chapter 02: Technology Stack & Rationale*
