# Coolify Redeployment Guide

Use this guide to redeploy RhinoKhata Dashboard on the VPS through Coolify.

## Deploy Shape

Deploy with `docker-compose.coolify.yml`.

The stack contains:

- `nginx`: public entrypoint on container port `8080`
- `frontend`: production Next.js standalone server
- `backend`: production Django/Gunicorn API
- `mongodb`: private MongoDB data store
- `redis`: private Redis cache/rate-limit store

The default development `docker-compose.yml` stays unchanged for local work.

## Coolify Resource Settings

1. Open Coolify and go to `Projects`.
2. Open the RhinoKhata project or create a new project.
3. Click `+ Add Resource`.
4. Choose the GitHub repository:
   `https://github.com/rhinokhata-nepal/rhinokhata-dashboard`
5. Select the branch you want to deploy, normally `main`.
6. Select build pack `Docker Compose`.
7. Set base directory to `/`.
8. Set Docker Compose location to:
   `docker-compose.coolify.yml`
9. Continue and save.

## Public Domain

Assign your public domain to the `nginx` service, not to `frontend` or `backend`.

Because the Nginx container listens on port `8080`, use the service domain with port `8080` in Coolify, for example:

```text
https://app.example.com:8080
```

Coolify uses that port as the internal container target; visitors still open the normal HTTPS URL.

If you are testing only with the VPS IP, set the Coolify service domain to:

```text
http://187.127.181.165:8080
```

Then use the browser origin without the internal target port in the app env values:

```text
http://187.127.181.165
```

Do not include `:8080` in `RhinoKhata_APP_URL` or `RhinoKhata_CORS_ORIGINS` unless the browser URL itself includes `:8080`.

## Required Environment Variables

Copy `.env.coolify.example` into Coolify's Environment Variables screen and replace the example values.

Minimum required values:

```env
RhinoKhata_SECRET_KEY=generate-a-64-character-random-secret
RhinoKhata_APP_URL=https://app.example.com
RhinoKhata_ALLOWED_HOSTS=app.example.com
RhinoKhata_CORS_ORIGINS=https://app.example.com
NEXT_PUBLIC_API_URL=/api
```

For IP-only testing:

```env
RhinoKhata_APP_URL=http://187.127.181.165
RhinoKhata_ALLOWED_HOSTS=187.127.181.165
RhinoKhata_CORS_ORIGINS=http://187.127.181.165
NEXT_PUBLIC_API_URL=/api
```

Do not commit real secret, SMTP, MongoDB, or payment credentials.

Generate a secret key with:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

## Redeploy

After the resource is created:

1. Save environment variables.
2. Click `Deploy`.
3. Watch deployment logs for frontend build, backend startup, MongoDB health, and Redis health.
4. Open:
   `https://your-domain/api/health/ready`
5. Open the app domain and register the first workspace owner account.
6. Open `/super-admin` to create the first platform owner if needed.

## Health Checks

Expected API checks:

```bash
curl https://your-domain/api/health
curl https://your-domain/api/health/ready
curl https://your-domain/api/health/details
```

If the app deploys but the domain shows a proxy error, confirm that the domain is assigned to `nginx` and targets container port `8080`.

## Notes

- MongoDB and Redis are private to the Coolify stack because the compose file does not publish their ports.
- The frontend calls the API through `/api`, so frontend and backend should stay on the same public origin.
- Keep regular VPS backups for the `mongodb_data` and `redis_data` Docker volumes, or switch `RhinoKhata_MONGO_URI` to MongoDB Atlas before going live.
