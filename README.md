# Mapeca

Mapeca is a worker booking and assignment system with separate worker and admin portals for job applications, approvals, and scheduling.

## What It Does

- Worker registration and login using passport number as password
- Job browsing and applications from a worker portal
- Admin job creation and booking approvals
- Worker management and global settings
- Reports for jobs, bookings, payroll/fees, and budget outlook

## Tech Stack

- Backend: FastAPI (Python 3.11)
- Frontend: React + Vite
- Database: PostgreSQL
- Containerization: Docker + Docker Compose

## Repo Structure

- `backend/` FastAPI API and database models
- `frontend/` React application
- `docker-compose.yml` Local/production container stack (API + DB)
- `RUN_GUIDE.md` Development and deployment notes
- `backend/app/scripts/` Database initialization and seed scripts

## Quickstart (Docker)

1. Create a root `.env` in the repo (copy from `.env.example`):

```bash
# PowerShell
Copy-Item .env.example .env
```

```bash
# macOS/Linux
cp .env.example .env
```

```env
JWT_SECRET_WORKER=your_worker_secret
JWT_SECRET_ADMIN=your_admin_secret
PASSPORT_ENC_KEY=32_character_long_secret_phrase_!!
```

2. (Optional for local scripts) Create `backend/.env` from `backend/.env.example`.

3. Start the API + DB:

```bash
docker-compose up -d --build
```

3. Initialize the database and create an admin:

```bash
docker-compose exec api python app/scripts/init_db.py
docker-compose exec api python app/scripts/admin_setup.py
```

4. Run the frontend locally:

```bash
cd frontend
npm install
npm run dev
```

The API runs at `http://localhost:3000` and the frontend at `http://localhost:5173` by default.

## Local Development (No Docker)

For a full local setup, see `RUN_GUIDE.md` and `DEPLOYMENT.md`.

## Documentation

- `DEPLOYMENT.md` Production and hosting details
- `USER_MANUAL.md` How to use the worker and admin portals
- `RUN_GUIDE.md` Development and local setup
