# RhinoKhata Dashboard — Deployment Guide

> **Last updated:** June 18, 2026

This guide covers all ways to deploy the RhinoKhata Dashboard — from local development to production.

---

## Project Structure

After the restructuring, the project is organized as follows:

```
rhinokhata-dashboard/
├── backend/              # Django REST API (Python)
│   ├── apps/             #   Django apps (rhinopeak, runtime)
│   ├── rhinokhata_backend/ #   Django settings, URLs, WSGI
│   ├── server.py         #   Development server entry
│   ├── manage.py         #   Django management CLI
│   ├── gunicorn.conf.py  #   Production WSGI config
│   └── requirements.txt  #   Python dependencies
├── frontend/             # Next.js SPA (TypeScript)
│   ├── src/              #   App router pages & components
│   ├── public/           #   Static assets
│   ├── tests/            #   Playwright E2E tests
│   ├── next.config.ts    #   Next.js configuration
│   ├── package.json      #   NPM dependencies & scripts
│   └── tsconfig.json     #   TypeScript configuration
├── mobile/               # Flutter mobile app (Dart)
├── docs/                 # Documentation
├── docker/               # Infrastructure configs (Prometheus, Grafana, Alertmanager)
├── k8s/                  # Kubernetes manifests
│   ├── deployment.yaml
│   └── ingress.yaml
├── scripts/              # Utility scripts
├── docker-compose.yml          # Production / Coolify stack
├── docker-compose.local.yml    # Local development stack
├── Dockerfile.frontend         # Frontend container image
├── Dockerfile.backend          # Backend container image
├── nginx.frontend.conf         # Nginx routing config
├── .env.coolify.example        # Coolify env variable template
└── .github/workflows/ci-cd.yml # CI/CD pipeline
```

---

## 1. Local Development

### Prerequisites

- **Node.js 20+** and **npm**
- **Python 3.11+**
- **MongoDB 7** (or Docker for running services)
- **Redis 7** (optional — app falls back to in-memory rate limiting)

### 1A. Quick Start with Docker Compose (Recommended)

```bash
cd rhinokhata-dashboard

# Start the entire stack (MongoDB, Redis, Backend, Frontend, Nginx, monitoring)
docker compose -f docker-compose.local.yml up -d

# Services:
#   Frontend:   http://localhost:3000
#   API:        http://localhost:8000/api
#   Via Nginx:  http://localhost:8080
#   Grafana:    http://localhost:3001 (admin / rhinokhata-local-admin)
#   Prometheus: http://localhost:9090
```

Rebuild after code changes:

```bash
docker compose -f docker-compose.local.yml build backend frontend
docker compose -f docker-compose.local.yml up -d
```

### 1B. Manual Local Setup

**Terminal 1 — Backend:**

```bash
cd rhinokhata-dashboard/backend

# Create virtual environment
python -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run development server with hot-reload
RHINOKHATA_SECRET_KEY="dev-key" \
  RHINOKHATA_MONGO_URI="mongodb://localhost:27017" \
  RhinoKhata_MONGO_DB_NAME="RhinoKhata_dashboard" \
  RhinoKhata_DEBUG=1 \
  RhinoKhata_PRODUCTION=0 \
  RHINOKHATA_CORS_ORIGINS="http://localhost:3000" \
  RhinoKhata_REDIS_ENABLED=0 \
  python server.py --host 0.0.0.0 --port 8000 --reload
```

**Terminal 2 — Frontend:**

```bash
cd rhinokhata-dashboard/frontend

# Install dependencies
npm ci

# Run dev server with HMR
NEXT_PUBLIC_API_URL=http://localhost:8000/api npm run dev
```

Open **http://localhost:3000** in your browser.

---

## 2. Production Deployment — Coolify (Easiest)

[Coolify](https://coolify.io) is a self-hostable PaaS. This is the recommended production deployment method.

### 2A. Prerequisites

1. A Coolify instance running on your VPS
2. A domain name pointed to your server (e.g., `app.yourdomain.com`)
3. A private Docker network for inter-service communication

### 2B. Application Setup

1. **Add a new "Docker Compose" project** in Coolify
2. Link your Git repository
3. Set **Build Pack** to `docker-compose` and **Base Directory** to `/`
4. Set **Compose File** to `docker-compose.yml`
5. Configure the **ports**:
   - Nginx → expose port `8080` externally

### 2C. Environment Variables

Copy the contents of `.env.coolify.example` into Coolify's **Environment Variables** screen and replace the placeholder values:

| Variable | Description | Required |
|---|---|---|
| `RHINOKHATA_SECRET_KEY` | Django secret key (generate a random 50+ char string) | ✅ |
| `RHINOKHATA_APP_URL` | Full URL of your app (e.g., `https://app.yourdomain.com`) | ✅ |
| `RHINOKHATA_ALLOWED_HOSTS` | Comma-separated allowed hosts | ✅ |
| `RHINOKHATA_CORS_ORIGINS` | Comma-separated CORS origins | ✅ |
| `NEXT_PUBLIC_API_URL` | Backend API URL from the frontend's perspective | ✅ |
| `RhinoKhata_MONGO_DB_NAME` | MongoDB database name | Optional |
| `RhinoKhata_PLATFORM_SETUP_TOKEN` | Token for initial admin bootstrap | Optional |
| `BREVO_SMTP_HOST` | Brevo SMTP server (email) | Optional |
| `BREVO_SMTP_USER` | Brevo SMTP username | Optional |
| `BREVO_SMTP_PASS` | Brevo SMTP password | Optional |
| `ESEWA_MERCHANT_CODE` | eSewa payment merchant code | Optional |
| `KHALTI_SECRET_KEY` | Khalti payment secret key | Optional |
| `GUNICORN_WORKERS` | Number of backend workers (default: 3) | Optional |
| `GUNICORN_TIMEOUT` | Backend request timeout in seconds (default: 60) | Optional |

### 2D. Initial Setup

After deployment:

1. The platform automatically creates indexes on first startup
2. Visit your app URL and complete the platform setup wizard
3. If you set `RhinoKhata_PLATFORM_SETUP_TOKEN`, use it for the initial admin registration

### 2E. Updating

Simply push to your Git repository — Coolify will automatically rebuild and redeploy.

---

## 3. Production Deployment — Manual Docker

### 3A. Server Prerequisites

```bash
# Install Docker & Docker Compose
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# Clone the repository
git clone https://github.com/your-org/rhinokhata-dashboard.git
cd rhinokhata-dashboard
```

### 3B. Configure Environment

```bash
cp .env.coolify.example .env
nano .env  # Edit with your production values
```

### 3C. Deploy

```bash
# Start all services
docker compose -f docker-compose.yml --env-file .env up -d

# Check logs
docker compose -f docker-compose.yml logs -f backend frontend nginx

# Verify health
curl -fsS http://localhost:8080/api/health/ready
```

### 3D. Reverse Proxy (Nginx / Caddy)

For production, place a reverse proxy in front of the stack:

**Nginx example:**

```nginx
server {
    listen 80;
    server_name app.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name app.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/app.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.yourdomain.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

**Or use Caddy for automatic HTTPS:**

```caddyfile
app.yourdomain.com {
    reverse_proxy localhost:8080
}
```

### 3E. Backups

```bash
# Backup MongoDB
docker exec $(docker ps --filter name=mongodb -q) mongodump \
    --out=/data/db/backup-$(date +%Y%m%d)

# Or use the disaster recovery script
bash scripts/disaster-recovery.sh
```

### 3F. Updating

```bash
cd rhinokhata-dashboard
git pull
docker compose -f docker-compose.yml --env-file .env up -d --build
```

---

## 4. Production Deployment — Kubernetes

Kubernetes manifests are provided in `k8s/`.

### 4A. Prerequisites

- A Kubernetes cluster (EKS, GKE, AKS, or self-managed)
- `kubectl` configured
- A container registry (e.g., GitHub Container Registry, Docker Hub)

### 4B. Build & Push Images

```bash
# Build and push backend
docker build -f Dockerfile.backend --target production \
  -t ghcr.io/your-org/rhinokhata-backend:latest .
docker push ghcr.io/your-org/rhinokhata-backend:latest

# Build and push frontend
docker build -f Dockerfile.frontend --ta
