"""Speech-to-Text service using faster-whisper.

faster-whisper is a reimplementation of OpenAI's Whisper model using CTranslate2,
offering significantly faster inference on both CPU and GPU.
"""

import io
import logging
from typing import Optional

import numpy as np

from app.core.config import settings
from app.models.schemas import TranscriptionResult

logger = logging.getLogger(__name__)


class SpeechToTextService:
    """STT service that transcribes audio using faster-whisper."""

    def __init__(self):
        self._model = None
        self._model_loaded = False

    def _load_model(self):
        """Lazy-load the Whisper model on first use."""
        if self._model_loaded:
            return

        try:
            from faster_whisper import WhisperModel

            logger.info(
                f"Loading Whisper model '{settings.whisper_model_size}' "
                f"on {settings.whisper_device} "
                f"(compute_type={settings.whisper_compute_type})"
            )
            self._model = WhisperModel(
                model_size_or_path=settings.whisper_model_size,
                device=settings.whisper_device,
                compute_type=settings.whisper_compute_type,
                download_root=str(settings.model_dir / "whisper"),
            )
            self._model_loaded = True
            logger.info("Whisper model loaded successfully")
        except ImportError:
            logger.warning(
                "faster-whisper not installed. Install with: "
                "pip install faster-whisper"
            )
            self._model = None
            self._model_loaded = True
        except Exception as e:
            logger.error(f"Failed to load Whisper model: {e}")
            self._model = None
            self._model_loaded = True

    async def transcribe(self, audio_bytes: bytes) -> Optional[TranscriptionResult]:
        """Transcribe audio bytes into text.

        Args:
            audio_bytes: Raw PCM16 audio data (16kHz, mono).

        Returns:
            TranscriptionResult with transcribed text, or None if failed.
        """
        self._load_model()
        if not self._model:
            # Fallback: return a mock transcription for testing
            logger.debug("No model loaded, returning mock transcription")
            return TranscriptionResult(
                text="[Mock transcription] Audio received but no STT model loaded.",
                language="en",
            )

        try:
            # Convert raw bytes to numpy array (PCM16 -> float32)
            audio_array = (
                np.frombuffer(audio_bytes, dtype=np.int16).astype(np.float32)
                / 32768.0
            )

            # Run inference
            segments, info = self._model.transcribe(
                audio_array,
                beam_size=5,
                language=None,  # Auto-detect
                vad_filter=True,  # Filter out silence
                vad_parameters=dict(
                    threshold=0.5,
                    min_speech_duration_ms=250,
                    min_silence_duration_ms=100,
                ),
            )

            segments_list = list(segments)
            if not segments_list:
                return None

            full_text = " ".join(seg.text.strip() for seg in segments_list)
            return TranscriptionResult(
                text=full_text,
                language=info.language if info else None,
                segments=segments_list,
                duration_seconds=info.duration if info else None,
            )

        except Exception as e:
            logger.error(f"Transcription failed: {e}", exc_info=True)
            return None
