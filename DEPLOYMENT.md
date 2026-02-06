# Deployment Manual

This manual covers production deployment for the Mapeca worker booking system.

## Architecture

- `db` PostgreSQL 15 container
- `api` FastAPI application container
- `frontend` Vite-built static SPA (deployed separately)

The Docker Compose file (`docker-compose.yml`) runs the database and API. The frontend is built and hosted separately (any static host or reverse proxy).

## Prerequisites

- Docker + Docker Compose
- Node.js 18+ (to build the frontend)
- A domain and TLS termination (recommended for production)

## Environment Variables

### Root `.env` (used by Docker Compose)

```env
JWT_SECRET_WORKER=your_worker_secret
JWT_SECRET_ADMIN=your_admin_secret
PASSPORT_ENC_KEY=32_character_long_secret_phrase_!!
```

### Backend `.env` (used by scripts)

Create `backend/.env` when running scripts locally:

```env
DATABASE_URL=postgresql+asyncpg://user:password@localhost:5432/mapeca
JWT_SECRET_WORKER=change_this_worker_secret
JWT_SECRET_ADMIN=change_this_admin_secret
PASSPORT_ENC_KEY=32char_secret_key_needs_replacement
BCRYPT_COST=10
```

## Deployment Steps (Single Host)

1. Prepare secrets in the root `.env`.
2. Start containers:

```bash
docker-compose up -d --build
```

3. Initialize the database:

```bash
docker-compose exec api python app/scripts/init_db.py
```

4. Create an admin user (clean database):

```bash
docker-compose exec api python app/scripts/admin_setup.py
```

5. Optionally seed demo data:

```bash
docker-compose exec api python app/scripts/seed_data.py
```

## Frontend Deployment

The frontend is a static SPA built with Vite.

1. Set the API base URL for the build:

```bash
cd frontend
# PowerShell
$env:VITE_API_URL="https://your-api-domain.example/api"
```

```bash
# macOS/Linux
export VITE_API_URL="https://your-api-domain.example/api"
```

2. Build the static assets:

```bash
npm install
npm run build
```

3. Host `frontend/dist` behind a web server or CDN.

## Reverse Proxy Notes

- Terminate TLS at a reverse proxy (Nginx, Caddy, or a managed platform).
- Proxy `/api` to the API container on port `3000`.
- Serve the frontend `dist/` as a static site.

## Data Persistence

- PostgreSQL data is stored in the `pgdata` Docker volume.
- Worker uploads are stored in the `uploads` Docker volume.

Back up these volumes regularly.

## Upgrades

1. Pull latest code.
2. Rebuild and restart containers:

```bash
docker-compose up -d --build
```

3. If database models changed, run:

```bash
docker-compose exec api python app/scripts/factory_reset.py
```

Note: `factory_reset.py` deletes all data. Use only in non-production environments.

## Troubleshooting

- API not reachable: verify `docker-compose ps` and container logs.
- Database connection errors: confirm `DATABASE_URL` and that the `db` service is healthy.
- Admin login not working: re-run `admin_setup.py` or seed data.
