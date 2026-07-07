"""Translation service using open-source NLLB-200 or M2M100 models.

NLLB (No Language Left Behind) by Meta supports 200+ languages.
M2M100 is a lighter alternative for common language pairs.
"""

import logging
from typing import Optional

from app.core.config import settings
from app.models.schemas import TranslationResult

logger = logging.getLogger(__name__)


class TranslationService:
    """Service that translates text using an open-source model."""

    def __init__(self):
        self._model = None
        self._tokenizer = None
        self._model_loaded = False

    def _load_model(self):
        """Lazy-load the translation model on first use."""
        if self._model_loaded:
            return

        model_name = {
            "nllb": "facebook/nllb-200-distilled-600M",
            "m2m100": "facebook/m2m100_418M",
            "mbart": "facebook/mbart-large-50-many-to-many-mmt",
        }.get(settings.translation_model, "facebook/nllb-200-distilled-600M")

        try:
            from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

            logger.info(
                f"Loading translation model '{model_name}' "
                f"on {settings.translation_device}"
            )
            self._tokenizer = AutoTokenizer.from_pretrained(model_name)
            self._model = AutoModelForSeq2SeqLM.from_pretrained(model_name)
            if settings.translation_device == "cpu":
                self._model = self._model.to("cpu")
            self._model_loaded = True
            logger.info("Translation model loaded successfully")
        except ImportError:
            logger.warning(
                "transformers not installed. Install with: "
                "pip install transformers torch"
            )
            self._model_loaded = True
        except Exception as e:
            logger.error(f"Failed to load translation model: {e}")
            self._model_loaded = True

    async def translate(
        self,
        text: str,
        source_lang: Optional[str] = None,
        target_lang: Optional[str] = None,
    ) -> str:
        """Translate text from source language to target language.

        Args:
            text: The text to translate.
            source_lang: Source language code (auto-detect if None).
            target_lang: Target language code (from settings if None).

        Returns:
            Translated text string.
        """
        self._load_model()
        target_lang = target_lang or settings.target_lang

        if not self._model:
            # Fallback: return mock translation for testing
            logger.debug("No model loaded, returning mock translation")
            return f"[{target_lang}] {text}"

        try:
            # For NLLB, language codes use FLORES format (e.g., 'spa_Latn', 'eng_Latn')
            self._tokenizer.src_lang = source_lang or "eng_Latn"

            inputs = self._tokenizer(text, return_tensors="pt", padding=True)
            translated_tokens = self._model.generate(
                **inputs,
                forced_bos_token_id=self._tokenizer.convert_tokens_to_ids(
                    target_lang
                ),
                max_length=200,
            )
            translated = self._tokenizer.decode(
                translated_tokens[0], skip_special_tokens=True
            )
            return translated

        except Exception as e:
            logger.error(f"Translation failed: {e}", exc_info=True)
            return f"[Translation error] {text}"
