"""API endpoint tests for the translation backend."""

import pytest
from httpx import AsyncClient, ASGITransport

from app.main import app


@pytest.fixture
def client():
    """Create an async test client for the FastAPI app."""
    transport = ASGITransport(app=app)
    return AsyncClient(transport=transport, base_url="http://test")


@pytest.mark.asyncio
async def test_health_endpoint(client: AsyncClient):
    """Test the /health endpoint returns the expected status."""
    response = await client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "version" in data
    assert "models" in data


@pytest.mark.asyncio
async def test_languages_endpoint(client: AsyncClient):
    """Test the /languages endpoint returns supported languages."""
    response = await client.get("/languages")
    assert response.status_code == 200
    data = response.json()
    assert "supported_languages" in data
    assert len(data["supported_languages"]) > 0


@pytest.mark.asyncio
async def test_health_includes_model_info(client: AsyncClient):
    """Verify the health response includes model configuration."""
    response = await client.get("/health")
    data = response.json()
    models = data["models"]
    assert "asr" in models
    assert "translation" in models
    assert "tts" in models
