"""Text-to-Speech service using Piper TTS for offline voice synthesis.

Piper is a fast, local neural TTS system that runs entirely on CPU
with minimal latency, making it ideal for real-time applications.
"""

import logging
from typing import Optional

from app.core.config import settings

logger = logging.getLogger(__name__)


class TextToSpeechService:
    """TTS service that synthesizes speech from translated text."""

    def __init__(self):
        self._model = None
        self._model_loaded = False
        self._enabled = settings.tts_engine == "piper"

    @property
    def enabled(self) -> bool:
        return self._enabled

    def _load_model(self):
        """Lazy-load the Piper TTS model on first use."""
        if self._model_loaded or not self._enabled:
            return

        try:
            import piper

            voice_path = settings.piper_voice_path
            logger.info(f"Loading Piper TTS voice from '{voice_path}'")
            self._model = piper.PiperVoice.load(
                voice_path,
                use_cuda=False,  # Piper runs on CPU
            )
            self._model_loaded = True
            logger.info("Piper TTS model loaded successfully")
        except ImportError:
            logger.warning(
                "piper-tts not installed. Install with: "
                "pip install piper-tts"
            )
            self._model_loaded = True
        except FileNotFoundError:
            logger.warning(
                f"Piper voice model not found at '{voice_path}'. "
                f"Download from https://huggingface.co/rhasspy/piper-voices"
            )
            self._model_loaded = True
        except Exception as e:
            logger.error(f"Failed to load TTS model: {e}")
            self._model_loaded = True

    async def synthesize(self, text: str) -> Optional[bytes]:
        """Synthesize speech from text.

        Args:
            text: The text to synthesize.

        Returns:
            WAV audio bytes, or None if TTS is disabled/failed.
        """
        if not self._enabled:
            return None

        self._load_model()
        if not self._model:
            logger.debug("No TTS model loaded, skipping speech synthesis")
            return None

        try:
            import io
            import wave

            from piper import PiperVoice

            # Synthesize to WAV buffer
            buf = io.BytesIO()
            with wave.open(buf, "wb") as wav:
                wav.setnchannels(1)
                wav.setsampwidth(2)  # 16-bit PCM
                wav.setframerate(settings.sample_rate)

                # Generate audio
                audio_gen = self._model.synthesize(text)
                for audio_bytes in audio_gen:
                    wav.writeframes(audio_bytes)

            buf.seek(0)
            return buf.read()

        except Exception as e:
            logger.error(f"TTS synthesis failed: {e}", exc_info=True)
            return None
