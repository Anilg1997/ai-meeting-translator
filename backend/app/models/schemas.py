"""Pydantic models for request/response schemas."""

from dataclasses import dataclass
from typing import Optional


@dataclass
class TranscriptionResult:
    """Result from the STT service."""
    text: str
    language: Optional[str] = None
    segments: Optional[list] = None
    duration_seconds: Optional[float] = None


@dataclass
class TranslationResult:
    """Result from the translation service."""
    translated_text: str
    source_language: str
    target_language: str


@dataclass
class AudioChunk:
    """Raw audio data chunk received from the client."""
    data: bytes
    sample_rate: int = 16000
    channels: int = 1
    format: str = "pcm16"
