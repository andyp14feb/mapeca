# Mapeca - Deployment & Development Guide

This guide provides instructions on how to set up and run the Mapeca (Worker Booking & Assignment System) in various environments.

---

## 1. Prerequisites

*   **Python 3.10+** (for local backend development)
*   **Node.js 18+ & npm** (for frontend development)
*   **PostgreSQL 14+** (if running without Docker)
*   **Docker & Docker Compose** (recommended for production/easy setup)

---

## 2. Docker Deployment (Recommended)

The easiest way to run the entire stack (API, Database, Frontend) is using Docker Compose.

### Step 1: Environment Configuration
Create or update the `.env` file in the root directory (copy from `.env.example`), and ensure `backend/.env` exists (copy from `backend/.env.example`):

```env
# Root .env
JWT_SECRET_WORKER=your_worker_secret
JWT_SECRET_ADMIN=your_admin_secret
PASSPORT_ENC_KEY=32_character_long_secret_phrase_!!
```

### Step 2: Build and Run
```bash
docker-compose up -d --build
```
*   **API**: [http://localhost:3000](http://localhost:3000)
*   **Frontend**: Run locally (see below) or add a web service to Docker.

---

## 3. Local Development Setup (Manual)

### 3.1 Backend (FastAPI)

1. **Navigate to backend folder**:
   ```bash
   cd backend
   ```

2. **Create a Virtual Environment**:
   ```bash
   # Windows
   python -m venv venv
   .\venv\Scripts\activate

   # Mac/Linux
   python3 -m venv venv
   source venv/bin/activate
   ```

3. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure Database**:
   Ensure PostgreSQL is running and create a database named `mapeca`. Update `backend/.env`:
   ```env
   DATABASE_URL="postgresql+asyncpg://user:password@localhost:5432/mapeca"
   SECRET_KEY="your_secret"
   ALGORITHM="HS256"
   PASSPORT_ENCRYPTION_KEY="your_32_char_key"
   ```

5. **Initialize Database**:
   ```bash
   # Automatically create the database 'mapeca' and its tables
   python -m app.init_db
   ```

6. **Run the API**:
   ```bash
   uvicorn app.main:app --reload --port 3000
   ```

### 3.2 Frontend (React + Vite)

1. **Navigate to frontend folder**:
   ```bash
   cd frontend
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment**:
   Update `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:3000/api
   ```

4. **Run Development Server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 4. Production Considerations

### Admin Setup
To create your first Super Admin user, you can use the setup script:
```bash
cd backend
python -m app.admin_setup
```

### Security Checklist
- [ ] Change all `SECRET_KEY` and `PASSPORT_ENC_KEY` in `.env`.
- [ ] Ensure `DATABASE_URL` uses a strong password.
- [ ] In production, use an Nginx reverse proxy for SSL/TLS termination.
- [ ] Set `ACCESS_TOKEN_EXPIRE_MINUTES` to a lower value (e.g., 15) in `.env` for security.

---

## 5. Troubleshooting

- **Database Connection Error**: Ensure the Postgres service is started and the credentials in `DATABASE_URL` are correct.
- **Port Conflict**: If port 3000 or 5173 is taken, change them in `docker-compose.yml` or the run commands.
- **Module Not Found**: Ensure you have activated the virtual environment before running the backend.
