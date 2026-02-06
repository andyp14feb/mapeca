# Database Management Scripts Manual

This directory contains a suite of utility scripts designed to help you manage the Mapeca application's database. These scripts handle tasks ranging from initial setup and schema management to data seeding for development and testing.

## Prerequisites & Preparation

Before running any of these scripts, ensure the following requirements are met:

1.  **Environment Configuration**:
    *   Ensure a `.env` file exists in the `backend/` directory (parent of `app/`).
    *   This file must contain a valid `DATABASE_URL` pointing to your PostgreSQL instance.
    *   Example: `DATABASE_URL=postgresql+asyncpg://user:password@localhost:5432/mapeca`

2.  **Dependencies**:
    *   Make sure you have installed all project dependencies.
    *   Run: `pip install -r backend/requirements.txt`

3.  **Database Server**:
    *   Ensure your PostgreSQL server is up and running.
    *   The scripts will attempt to connect to it using the credentials in your `.env` file.

4.  **Execution Path** (IMPORTANT):
    *   **You MUST run these scripts from the `backend/` directory**, not from the project root.
    *   The scripts need to find the `.env` file which is located in `backend/.env`.
    *   **Correct way**:
        ```bash
        cd backend
        python app/scripts/<script_name>.py
        ```
    *   **WRONG way** (will fail with "Field required" errors):
        ```bash
        # DON'T do this from project root:
        python backend/app/scripts/<script_name>.py  # ❌ WRONG
        ```

---

## Available Scripts

### 1. `init_db.py`
*   **Description**: This is the first script you should run when setting up the project on a new machine. It checks if the target database (as defined in `.env`) exists.
*   **What it does**:
    *   Connects to the default `postgres` system database.
    *   Checks if your named database (e.g., `mapeca`) exists.
    *   If not, it creates the database.
    *   Then, it uses SQLAlchemy to create all tables defined in your models if they don't already exist.
*   **How to run**:
    ```bash
    cd backend
    python app/scripts/init_db.py
    ```

### 2. `factory_reset.py`
*   **Description**: A "Nuclear Option" for development. Use this when you want to wipe everything and start fresh, or when you have made changes to the database schema (Models) and need to re-sync the DB.
*   **What it does**:
    *   **WARNING**: Drops **ALL** tables in the database. All data will be lost.
    *   Recreates all tables based on the current SQLAlchemy models.
*   **How to run**:
    ```bash
    cd backend
    python app/scripts/factory_reset.py
    ```
    *   *Note: The script auto-confirms (no prompt needed).*

### 3. `seed_data.py` (Fill Dummy Data)
*   **Description**: Populates the database with a rich set of test data. Ideal for development and testing the UI.
*   **What it does**:
    *   Creates a super admin user (`admin` / `admin123`).
    *   Creates 3 sample Jobs with different dates, quotas, and states (one empty, one full, etc.).
    *   Creates 6 sample Workers (`Worker Hero 1-6`) with phone numbers and passports.
    *   Simulates various booking scenarios (Approved, Waiting List, Pending, Rejected) to populate the dashboards.
    *   Adds mock PDF upload records for worker CVs.
*   **How to run**:
    ```bash
    cd backend
    python app/scripts/seed_data.py
    ```

### 4. `check_db.py`
*   **Description**: A quick diagnostic tool.
*   **What it does**:
    *   Connects to the database and counts the total number of Workers and Jobs.
    *   Prints the counts to the console.
    *   Useful for verifying that `seed_data.py` worked or that the DB is reachable.
*   **How to run**:
    ```bash
    cd backend
    python app/scripts/check_db.py
    ```

### 5. `admin_setup.py`
*   **Description**: A minimal setup script.
*   **What it does**:
    *   Creates a single Super Admin user (`admin` / `wakakaka`) if one doesn't already exist.
    *   Does **not** create any other dummy data.
    *   Use this if you want a clean database but valid admin credentials.
*   **How to run**:
    ```bash
    cd backend
    python app/scripts/admin_setup.py
    ```

---

## Typical Workflow

**For a fresh development setup:**
```bash
cd backend
python app/scripts/init_db.py          # Ensure DB exists
python app/scripts/factory_reset.py    # Ensure Clean Schema
python app/scripts/seed_data.py        # Populate with Test Data
uvicorn app.main:app --reload          # Run backend server
```
