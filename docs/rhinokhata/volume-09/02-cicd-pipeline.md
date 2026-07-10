# Chapter 02: CI/CD Pipeline & Release Management

> **Volume 9:** DevOps & Deployment  
> **Chapter:** 02 of 10  
> **Est. Pages:** 35  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-04

---

## 1. CI/CD Pipeline

### 1.1 GitHub Actions Workflow

```yaml
name: Build & Deploy
on:
  push:
    branches: [main, staging, 'hotfix/*']
  pull_request:
    branches: [main]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.12'
      - run: pip install ruff black mypy
      - run: ruff check .
      - run: black --check .
      - run: mypy .

  test:
    runs-on: ubuntu-latest
    needs: lint
    services:
      mongodb:
        image: mongo:7
        ports: ['27017:27017']
      redis:
        image: redis:7
        ports: ['6379:6379']
    steps:
      - uses: actions/checkout@v4
      - run: pip install -r requirements.txt
      - run: pytest --cov=80% --cov-report=term --junitxml=results.xml
      - uses: actions/upload-artifact@v4
        with:
          name: test-results
          path: results.xml

  build-and-push:
    runs-on: ubuntu-latest
    needs: test
    steps:
      - uses: actions/checkout@v4
      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3
      - name: Log in to registry
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - name: Build and push
        uses: docker/build-push-action@v5
        with:
          push: true
          tags: |
            ghcr.io/rhinokhata/${{ matrix.service }}:${{ github.sha }}
            ghcr.io/rhinokhata/${{ matrix.service }}:latest
          cache-from: type=gha
          cache-to: type=gha,mode=max
```

### 1.2 Branch Strategy

| Branch | Purpose | Deploys To | Protection |
|--------|---------|------------|------------|
| `main` | Production-ready code | Production | PR required, linear history |
| `staging` | Integration testing | Staging | PR required |
| `develop/*` | Feature work | — | Branch from staging |
| `hotfix/*` | Emergency fixes | Production | Bypasses staging |

### 1.3 Release Process

```
PR merged to main
    │
    ▼
CI Pipeline runs (lint → test → build)
    │
    ▼
Docker image pushed to registry
    │
    ▼
GitOps repo updated via automation
    │
    ▼
ArgoCD detects drift → auto-sync
    │
    ▼
Rolling update (zero downtime)
    │
    ▼
Health check passes → release complete
    │
    ▼
Rollback if health check fails (auto)
```

---

## 2. Environment Matrix

| Aspect | Dev | Staging | Production |
|--------|-----|---------|------------|
| **Purpose** | Local development | Integration testing | Live traffic |
| **Infrastructure** | Docker Compose | K8s single node | K8s multi-node HA |
| **MongoDB** | Local instance | Atlas M10 (replica set) | Atlas M30 (replica set) |
| **Redis** | Docker container | Cluster (3 nodes) | Cluster (6 nodes) |
| **RabbitMQ** | Docker container | Cluster (3 nodes) | Cluster (3 nodes) |
| **Replicas** | 1 per service | 2 per service | 3-5 per service |
| **Monitoring** | None | Basic | Full (Prom+Grafana+Loki) |
| **Backups** | None | Daily | Daily + hourly oplog |
| **Secrets** | .env file | Vault | Vault + HSM |
| **TLS** | Self-signed | Let's Encrypt | Managed cert |

---

*End of Chapter 02: CI/CD Pipeline & Release Management*
