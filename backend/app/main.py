"""AI Meeting Translator - FastAPI Backend Server.

Listens for WebSocket connections from the Chrome extension and mobile apps,
processes audio through an open-source STT -> Translation -> TTS pipeline.
"""

import logging
import os

import uvicorn
from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware

from app.api.audio_ws import audio_websocket_endpoint
from app.core.config import settings

# ── Logging Setup ────────────────────────────────────────────────────────────
logging.basicConfig(
    level=getattr(logging, settings.log_level.upper(), logging.INFO),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

# ── FastAPI Application ──────────────────────────────────────────────────────
app = FastAPI(
    title="AI Meeting Translator",
    version="0.1.0",
    description="Real-time AI-powered meeting translation using open-source models",
)

# CORS: allow the Chrome extension and mobile apps to connect
# In development, allow all origins. In production, restrict via CORS_ORIGINS env.
ALLOWED_ORIGINS = os.getenv(
    "CORS_ORIGINS",
    "*"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── REST Endpoints ──────────────────────────────────────────────────────────

@app.get("/health")
async def health_check():
    """Health check endpoint for monitoring and load balancers."""
    return {
        "status": "healthy",
        "version": "0.1.0",
        "models": {
            "asr": settings.whisper_model_size,
            "translation": settings.translation_model,
            "tts": settings.tts_engine,
        },
    }


@app.get("/languages")
async def list_languages():
    """Return the list of supported source and target languages."""
    return {
        "supported_languages": [
            {"code": "en", "name": "English"},
            {"code": "es", "name": "Spanish"},
            {"code": "fr", "name": "French"},
            {"code": "de", "name": "German"},
            {"code": "pt", "name": "Portuguese"},
            {"code": "ja", "name": "Japanese"},
            {"code": "ko", "name": "Korean"},
            {"code": "zh", "name": "Chinese (Simplified)"},
            {"code": "ar", "name": "Arabic"},
            {"code": "hi", "name": "Hindi"},
            {"code": "ru", "name": "Russian"},
            {"code": "it", "name": "Italian"},
            {"code": "te", "name": "Telugu"},
        ]
    }


# ── WebSocket Endpoint ──────────────────────────────────────────────────────

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await audio_websocket_endpoint(websocket)


# ── Entry Point ──────────────────────────────────────────────────────────────

if __name__ == "__main__":
    logger.info(
        f"Starting server on {settings.server_host}:{settings.server_port}"
    )
    uvicorn.run(
        "app.main:app",
        host=settings.server_host,
        port=settings.server_port,
        reload=True,
        log_level=settings.log_level,
    )
