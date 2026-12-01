"""
GeminiProvider — uses Google Gemini Generative Language REST API (?key=...).
Works with both AQ. and AIza... API keys via persistent HTTP connection pooling.
"""
import requests
from requests.adapters import HTTPAdapter
from core.config import settings
from .base import BaseProvider
from typing import Optional

_session = requests.Session()
_session.mount("https://", HTTPAdapter(pool_connections=10, pool_maxsize=20))


class GeminiProvider(BaseProvider):

    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY
        self.models = ["gemini-2.5-flash", "gemini-2.0-flash"]

    def generate(
        self,
        question: str,
        context: str,
        system_prompt: Optional[str] = None,
        chat_history: Optional[list] = None,
    ) -> str:
        prompt = self._build_prompt(question, context, system_prompt, chat_history)
        last_error = None

        for m in self.models:
            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"{m}:generateContent"
            )
            try:
                res = _session.post(
                    url,
                    params={"key": self.api_key},
                    json={
                        "contents": [{"parts": [{"text": prompt}]}],
                        "generationConfig": {
                            "temperature": 0.3,
                            "maxOutputTokens": 1024,
                        },
                    },
                    timeout=8,
                )
                if not res.ok:
                    raise Exception(f"{res.status_code} {res.text[:200]}")
                data = res.json()
                return data["candidates"][0]["content"]["parts"][0]["text"]
            except Exception as e:
                last_error = e
                continue

        raise last_error
