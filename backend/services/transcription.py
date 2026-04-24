from __future__ import annotations

import logging
import os
import base64
import io

from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)


class TranscriptionError(Exception):
    pass


class TranscriptionService:
    def __init__(self) -> None:
        self.groq_api_key = os.getenv("GROQ_API_KEY")

    def transcribe(self, audio_data: str) -> str:
        if not self.groq_api_key:
            raise TranscriptionError("GROQ_API_KEY is not configured.")

        try:
            import requests
            
            base64_data = audio_data
            if audio_data.startswith("data:"):
                base64_data = audio_data.split(",")[1] if "," in audio_data else audio_data
            
            try:
                audio_bytes = base64.b64decode(base64_data)
            except:
                audio_bytes = base64_data.encode("utf-8")
            
            files = {
                "file": ("audio.webm", io.BytesIO(audio_bytes), "audio/webm"),
                "model": (None, "whisper-large-v3"),
            }
            
            headers = {
                "Authorization": f"Bearer {self.groq_api_key}",
            }
            
            response = requests.post(
                "https://api.groq.com/openai/v1/audio/transcriptions",
                files=files,
                headers=headers,
                data={"response_format": "text"},
                timeout=60,
            )
            
            logger.info(f"Groq response status: {response.status_code}")
            logger.info(f"Groq response: {response.text[:200]}")
            
            if response.status_code == 200:
                text = response.text.strip()
                if text:
                    logger.info(f"Transcription成功: {text}")
                    return text
                return ""
            
            return ""

        except Exception as e:
            logger.error(f"Transcription error: {e}")
            raise TranscriptionError(f"Transcription failed: {str(e)}")


_transcription_service: TranscriptionService | None = None


def get_transcription_service() -> TranscriptionService:
    global _transcription_service
    if _transcription_service is None:
        _transcription_service = TranscriptionService()
    return _transcription_service