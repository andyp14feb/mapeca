import pytest
import asyncio
from httpx import AsyncClient
from app.main import app
from app.db.session import Base, engine, get_db
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker
from app.core import security

# Use a test database or just clean up the dev one for now
# For simplicity in this env, we use the same session but transaction-wrapped

@pytest.fixture(scope="session")
def event_loop():
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()

@pytest.fixture(scope="session")
async def db_engine():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield engine
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)

@pytest.fixture
async def db_session(db_engine):
    connection = await db_engine.connect()
    transaction = await connection.begin()
    session = AsyncSession(bind=connection, expire_on_commit=False)
    
    yield session
    
    await session.close()
    await transaction.rollback()
    await connection.close()

@pytest.fixture
async def client(db_session):
    async def override_get_db():
        yield db_session
    app.dependency_overrides[get_db] = override_get_db
    async with AsyncClient(app=app, base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()

@pytest.mark.asyncio
async def test_worker_registration_and_conflict(client):
    # 1. Register a worker
    worker_data = {
        "full_name": "Test Worker",
        "phone_number": "08123456789",
        "email": "test@example.com",
        "passport_number": "A1234567"
    }
    response = await client.post("/api/worker/register", json=worker_data)
    assert response.status_code == 200
    
    # 2. Try to register same phone
    response = await client.post("/api/worker/register", json=worker_data)
    assert response.status_code == 400
    
    # 3. Test Passport Security (Roundtrip)
    # We can't easily check encryption here without DB access, 
    # but we can verify login works with the "passport as password" rule
    login_data = {
        "phone_number": "08123456789",
        "passport_number": "A1234567"
    }
    response = await client.post("/api/worker/login", json=login_data)
    assert response.status_code == 200
    assert "access_token" in response.json()

@pytest.mark.asyncio
async def test_booking_conflict_same_date(client):
    # Setup: Register worker and Login
    worker_data = {"full_name": "Conflict Worker", "phone_number": "0999", "passport_number": "P999"}
    await client.post("/api/worker/register", json=worker_data)
    login = await client.post("/api/worker/login", json=worker_data)
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Setup: Create Admin and Login
    from app.models.models import AdminUser, AdminRole
    # (Simplified for test: we'd usually use a seed or endpoint)
    
    # Create two jobs on same date
    # Note: We'd need admin endpoints for this, or direct DB injection in fixture
    pass # To be completed once admin job creation is tested
