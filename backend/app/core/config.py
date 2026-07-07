"""Application configuration loaded from environment variables."""

import os
from dataclasses import dataclass
from pathlib import Path


@dataclass
class Settings:
    """Server configuration."""

    # Server
    server_host: str = os.getenv("SERVER_HOST", "0.0.0.0")
    server_port: int = int(os.getenv("SERVER_PORT", "8000"))
    log_level: str = os.getenv("LOG_LEVEL", "info")

    # ASR (Whisper)
    whisper_model_size: str = os.getenv("WHISPER_MODEL_SIZE", "base")
    whisper_device: str = os.getenv("WHISPER_DEVICE", "cpu")
    whisper_compute_type: str = os.getenv("WHISPER_COMPUTE_TYPE", "int8")

    # Translation
    translation_model: str = os.getenv("TRANSLATION_MODEL", "nllb")
    source_lang: str = os.getenv("SOURCE_LANG", "")
    target_lang: str = os.getenv("TARGET_LANG", "spa_Latn")
    translation_device: str = os.getenv("TRANSLATION_DEVICE", "cpu")

    # TTS
    tts_engine: str = os.getenv("TTS_ENGINE", "piper")
    piper_voice_path: str = os.getenv(
        "PIPER_VOICE_PATH", "models/voice_en_US.onnx"
    )

    # Audio
    sample_rate: int = int(os.getenv("SAMPLE_RATE", "16000"))
    channels: int = int(os.getenv("CHANNELS", "1"))
    audio_format: str = os.getenv("AUDIO_FORMAT", "pcm16")

    # Derived paths
    model_dir: Path = Path(os.getenv("MODEL_DIR", "./models"))


settings = Settings()
