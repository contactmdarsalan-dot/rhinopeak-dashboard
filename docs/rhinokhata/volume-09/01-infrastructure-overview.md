# Chapter 01: Infrastructure Overview

> **Volume 9:** DevOps & Deployment  
> **Chapter:** 01 of 10  
> **Est. Pages:** 30  
> **Status:** ✅ Complete  
> **Last updated:** 2026-07-04

---

## 1. Infrastructure Architecture

RhinoKhata runs on Kubernetes with GitOps-driven deployments.

### 1.1 Cluster Layout

```
┌─────────────────────────────────────────────────────────────┐
│                    KUBERNETES CLUSTER                         │
│                                                              │
│  ┌──────────────────┐  ┌──────────────────┐                 │
│  │  Namespace:       │  │  Namespace:       │                 │
│  │  rhinokhata-prod  │  │  rhinokhata-staging│                 │
│  │                   │  │                    │                 │
│  │  · auth-svc       │  │  · auth-svc        │                 │
│  │  · sales-svc      │  │  · sales-svc       │                 │
│  │  · inventory-svc  │  │  · inventory-svc   │                 │
│  │  · accounting-svc │  │  · accounting-svc  │                 │
│  │  · api-gateway    │  │  · api-gateway     │                 │
│  └──────────────────┘  └────────────────────┘                 │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐    │
│  │  Shared Infrastructure                                 │    │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌─────────┐  │    │
│  │  │ Ingress  │ │ RabbitMQ │ │ Redis    │ │ MongoDB │  │    │
│  │  │ (Traefik)│ │ (Cluster)│ │ (Cluster)│ │ (Atlas) │  │    │
│  │  └──────────┘ └──────────┘ └──────────┘ └─────────┘  │    │
│  └──────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

### 1.2 Infrastructure as Code

All infrastructure defined via Terraform:

```
terraform/
├── environments/
│   ├── prod/
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   ├── outputs.tf
│   │   ├── k8s-cluster.tf
│   │   ├── database.tf
│   │   └── monitoring.tf
│   ├── staging/
│   │   └── ...
│   └── shared/
│       ├── dns.tf
│       ├── s3.tf
│       └── iam.tf
└── modules/
    ├── k8s-cluster/
    ├── rds-mongodb/
    └── monitoring/
```

---

## 2. GitOps with ArgoCD

```
gitops-config/
├── prod/
│   ├── auth-service/
│   │   ├── deployment.yaml
│   │   ├── service.yaml
│   │   ├── hpa.yaml
│   │   └── configmap.yaml
│   ├── sales-service/
│   ├── inventory-service/
│   ├── accounting-service/
│   └── api-gateway/
├── staging/
│   └── (mirrors prod with staging images)
└── shared/
    ├── rabbitmq/
    ├── redis/
    └── monitoring/
```

### 2.1 Sync Policy

| Change Type | Sync Mode | Approval |
|------------|-----------|----------|
| Bug fix / patch | Auto-sync | PR merged to main |
| Feature deployment | Manual sync | Ops team approval |
| Database migration | Manual sync | Pre-deploy hook |
| Hotfix | Manual sync | Emergency override |

---

*End of Chapter 01: Infrastructure Overview*
