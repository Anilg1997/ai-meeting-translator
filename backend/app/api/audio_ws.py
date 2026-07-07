"""WebSocket endpoint for real-time audio streaming and translation."""

import json
import logging
import time

from fastapi import WebSocket, WebSocketDisconnect

from app.core.config import settings
from app.services.stt import SpeechToTextService
from app.services.translation import TranslationService
from app.services.tts import TextToSpeechService

logger = logging.getLogger(__name__)


class ConnectionManager:
    """Manages active WebSocket connections and their associated services."""

    def __init__(self):
        self.active_connections: dict[str, WebSocket] = {}
        self.stt_service = SpeechToTextService()
        self.translation_service = TranslationService()
        self.tts_service = TextToSpeechService()

    async def connect(self, websocket: WebSocket) -> str:
        """Accept a new WebSocket connection and return a session ID."""
        await websocket.accept()
        session_id = f"session_{int(time.time())}_{id(websocket)}"
        self.active_connections[session_id] = websocket
        return session_id

    def disconnect(self, session_id: str):
        """Remove a session from the active connections."""
        self.active_connections.pop(session_id, None)

    async def _process_audio(
        self,
        audio_bytes: bytes,
        source_language: str,
        target_language: str,
        websocket: WebSocket,
    ):
        """Run STT -> Translation -> TTS pipeline on an audio chunk."""
        # Step 1: Speech-to-Text
        transcript = await self.stt_service.transcribe(audio_bytes)
        if not transcript or not transcript.text.strip():
            return

        logger.info(f"Transcribed: {transcript.text}")

        # Send transcription back
        await websocket.send_json({
            "type": "TRANSCRIPTION",
            "payload": {
                "text": transcript.text,
                "isFinal": True,
                "timestamp": int(time.time() * 1000),
                "language": transcript.language or "en",
            },
        })

        # Step 2: Translation
        translated = await self.translation_service.translate(
            text=transcript.text,
            source_lang=source_language or None,
            target_lang=target_language,
        )

        logger.info(f"Translated: {translated}")

        await websocket.send_json({
            "type": "TRANSLATION",
            "payload": {
                "originalText": transcript.text,
                "translatedText": translated,
                "sourceLanguage": transcript.language or "auto",
                "targetLanguage": target_language,
                "timestamp": int(time.time() * 1000),
            },
        })

        # Step 3: Text-to-Speech (optional)
        if self.tts_service.enabled:
            audio_output = await self.tts_service.synthesize(translated)
            if audio_output:
                await websocket.send_bytes(audio_output)

    async def handle_client(self, websocket: WebSocket, session_id: str):
        """Main loop: receive audio/text, process through pipeline.

        Flow:
          1. Client sends a text INIT message with config (target/source language).
          2. Server sends INIT_ACK.
          3. Client streams binary audio chunks.
          4. Each chunk runs through STP -> Translation -> (optional) TTS.
        """
        target_language = settings.target_lang or "spa_Latn"
        source_language = settings.source_lang or ""

        try:
            # ── Phase 1: Wait for INIT message ──────────────────────────────
            init_data = await websocket.receive_text()
            control = json.loads(init_data)
            if control.get("type") == "INIT":
                target_language = control["payload"].get(
                    "targetLanguage", target_language
                )
                source_language = control["payload"].get(
                    "sourceLanguage", source_language
                )
                logger.info(
                    f"Session initialized: target={target_language}, "
                    f"source={source_language or 'auto'}"
                )
                await websocket.send_json({
                    "type": "INIT_ACK",
                    "payload": {"status": "ready"},
                })
            else:
                logger.warning(
                    f"Expected INIT message, got: {control.get('type')}"
                )

            # ── Phase 2: Process audio chunks ──────────────────────────────
            while True:
                audio_bytes = await websocket.receive_bytes()
                await self._process_audio(
                    audio_bytes, source_language, target_language, websocket
                )

        except WebSocketDisconnect:
            logger.info(f"Client disconnected: {session_id}")
        except Exception as e:
            logger.error(f"Error in session {session_id}: {e}", exc_info=True)
            try:
                await websocket.send_json({
                    "type": "ERROR",
                    "payload": {"code": "INTERNAL_ERROR", "message": str(e)},
                })
            except Exception:
                pass


manager = ConnectionManager()


async def audio_websocket_endpoint(websocket: WebSocket):
    """FastAPI WebSocket endpoint for real-time audio translation."""
    session_id = await manager.connect(websocket)
    logger.info(f"New connection established: {session_id}")

    try:
        await manager.handle_client(websocket, session_id)
    finally:
        manager.disconnect(session_id)
