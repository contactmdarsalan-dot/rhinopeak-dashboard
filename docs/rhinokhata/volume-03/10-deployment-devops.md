# Chapter 10: Deployment & DevOps

> **Volume 3:** System Architecture & Microservices  
> **Chapter:** 10 of 13  
> **Est. Pages:** 40  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-03

---

## 1. Infrastructure Overview

RhinoKhata runs on Kubernetes (K8s) with GitOps-driven deployments. All infrastructure is defined as code using Terraform.

```
┌─────────────────────────────────────────────────────────────┐
│                    KUBERNETES CLUSTER                         │
│                                                              │
│  ┌──────────────────┐  ┌──────────────────┐                 │
│  │  Namespace:       │  │  Namespace:       │                 │
│  │  rhinokhata-prod  │  │  rhinokhata-staging│                 │
│  │                   │  │                    │                 │
│  │  ┌──────────────┐ │  │  ┌──────────────┐  │                 │
│  │  │ auth-svc     │ │  │  │ auth-svc     │  │                 │
│  │  │ sales-svc    │ │  │  │ sales-svc    │  │                 │
│  │  │ inventory-svc│ │  │  │ inventory-svc│  │                 │
│  │  │ ...          │ │  │  │ ...          │  │                 │
│  │  └──────────────┘ │  │  └──────────────┘  │                 │
│  └──────────────────┘  └──────────────────────┘                 │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  Shared Infrastructure                                 │    │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌─────────┐ │    │
│  │  │ Ingress  │ │ RabbitMQ │ │ Redis    │ │ MongoDB │ │    │
│  │  │ (Traefik)│ │ (Cluster)│ │ (Cluster)│ │ (Ext.)  │ │    │
│  │  └──────────┘ └──────────┘ └──────────┘ └─────────┘ │    │
│  └──────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

## 2. Environments

| Environment | Purpose | Infrastructure | Access |
|-------------|---------|---------------|--------|
| **dev** | Local development | Docker Compose | Developer workstation |
| **staging** | Integration testing | K8s (single node) | Dev team + QA |
| **prod** | Production | K8s (multi-node HA) | Ops team only |

## 3. Container Strategy

### 3.1 Dockerfile Pattern

```dockerfile
# Multi-stage build: builder + runtime
FROM python:3.12-slim AS builder
WORKDIR /app
COPY pyproject.toml poetry.lock ./
RUN pip install poetry && poetry install --no-dev

FROM python:3.12-slim AS runtime
WORKDIR /app
COPY --from=builder /app /app
COPY . .

EXPOSE 8000
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "--workers", "4", "config.wsgi"]
```

### 3.2 Image Tagging

```
rhinokhata/{service}:{git-sha}-{build-number}
rhinokhata/sales-service:a1b2c3d-456
rhinokhata/inventory-service:a1b2c3d-457
rhinokhata/auth-service:stable   (latest stable tag)
```

## 4. CI/CD Pipeline (GitHub Actions)

### 4.1 Workflow

```yaml
name: Build & Deploy
on:
  push:
    branches: [main, staging]
  pull_request:
    branches: [main]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: pip install ruff && ruff check .

  test:
    runs-on: ubuntu-latest
    needs: lint
    steps:
      - uses: actions/checkout@v4
      - run: pip install -r requirements.txt && pytest --cov=80%

  build:
    runs-on: ubuntu-latest
    needs: test
    steps:
      - uses: actions/checkout@v4
      - name: Build Docker image
        run: docker build -t rhinokhata/${{ matrix.service }}:${{ github.sha }} .
      - name: Push to registry
        run: docker push rhinokhata/${{ matrix.service }}:${{ github.sha }}

  deploy:
    runs-on: ubuntu-latest
    needs: build
    if: github.ref == 'refs/heads/main'
    steps:
      - name: Update GitOps repo
        run: |
          git clone https://github.com/rhinokhata/gitops-config
          cd gitops-config
          sed -i 's|image: .*|image: rhinokhata/sales-service:${{ github.sha }}|' prod/sales-service/deployment.yaml
          git commit -m "Update sales-service to ${{ github.sha }}"
          git push
```

## 5. GitOps with ArgoCD

```
GitHub Repo: gitops-config/
├── prod/
│   ├── auth-service/
│   │   ├── deployment.yaml
│   │   ├── service.yaml
│   │   ├── hpa.yaml
│   │   └── configmap.yaml
│   ├── sales-service/
│   └── ...
├── staging/
│   └── ...
└── shared/
    ├── rabbitmq/
    ├── redis/
    └── monitoring/
```

ArgoCD syncs the cluster state to the Git repo state:
- **Auto-sync**: Enabled for non-breaking changes
- **Manual sync**: For database migrations, config changes
- **Rollback**: `argocd app rollback <app> --sync-policy=auto`

## 6. Kubernetes Manifests

### 6.1 Service Deployment Template

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: sales-service
  namespace: rhinokhata-prod
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 1
      maxSurge: 1
  selector:
    matchLabels:
      app: sales-service
  template:
    metadata:
      labels:
        app: sales-service
    spec:
      containers:
      - name: sales-service
        image: rhinokhata/sales-service:latest
        ports:
        - containerPort: 8000
        envFrom:
        - configMapRef:
            name: sales-service-config
        - secretRef:
            name: sales-service-secrets
        resources:
          requests:
            cpu: 250m
            memory: 512Mi
          limits:
            cpu: 1000m
            memory: 1Gi
        livenessProbe:
          httpGet:
            path: /health
            port: 8000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 8000
          initialDelaySeconds: 5
          periodSeconds: 5
```

### 6.2 Horizontal Pod Autoscaling

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: sales-service-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: sales-service
  minReplicas: 3
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

## 7. Monitoring & Observability

### 7.1 Metrics (Prometheus + Grafana)

| Dashboard | Metrics |
|-----------|---------|
| **Service Health** | CPU, memory, request rate, error rate, latency p50/p95/p99 |
| **Business KPIs** | Orders/hour, revenue, active users, stock alerts |
| **Infrastructure** | Node stats, pod status, network I/O, disk usage |
| **Database** | MongoDB oplog lag, query performance, index usage |
| **Message Queue** | Queue depth, consumer lag, publish rate |

### 7.2 Logging (Loki + Grafana)

```yaml
# All services log structured JSON to stdout
{
  "timestamp": "2026-07-15T10:30:00Z",
  "level": "INFO",
  "service": "sales-service",
  "requestId": "req-uuid",
  "userId": "usr-001",
  "workspaceId": "wks-001",
  "action": "order.created",
  "duration_ms": 45,
  "status_code": 201
}
```

### 7.3 Tracing (OpenTelemetry)

Distributed tracing across service boundaries:

```
Client → API Gateway → Sales Service → RabbitMQ → Inventory Service
    │                                                    │
    └───── Trace ID: trc-001 spans cross all services ──┘
    
Span 1: HTTP POST /sales/orders (150ms)
  Span 2: Validate order (20ms)
  Span 3: Publish event to RabbitMQ (5ms)
  Span 4: Inventory Service — reserve stock (30ms)
```

## 8. Database Migrations

### 8.1 MongoDB Schema Evolution

```python
# migration_2026_07_15_add_gst_field.py
class Migration:
    version = "2026-07-15-001"
    description = "Add GST registration field to customer"
    
    def up(self, db):
        db.customers.update_many(
            {"gstRegistered": {"$exists": False}},
            {"$set": {"gstRegistered": False, "gstNumber": None}}
        )
    
    def down(self, db):
        db.customers.update_many(
            {},
            {"$unset": {"gstRegistered": "", "gstNumber": ""}}
        )
```

### 8.2 Migration Runner

```
Pre-deploy hook (K8s Job):
    Job: db-migration
    ├── Runs before new deployment pods start
    ├── Executes pending migrations in order
    └── On failure: deployment halts, alert sent
```

## 9. Backup & Restore

### 9.1 Automated Backup CronJob

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: mongodb-backup
spec:
  schedule: "0 2 * * *"   # Daily at 2 AM
  jobTemplate:
    spec:
      template:
        spec:
          containers:
          - name: backup
            image: mongo:7
            command:
            - mongodump
            - --uri=$(MONGODB_URI)
            - --archive
            - --gzip
          restartPolicy: OnFailure
```

---

*End of Chapter 10: Deployment & DevOps*
