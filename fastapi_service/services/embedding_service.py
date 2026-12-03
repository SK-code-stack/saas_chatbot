from functools import lru_cache
import requests
from requests.adapters import HTTPAdapter
from core.config import settings

_session = requests.Session()
_session.mount('https://', HTTPAdapter(pool_connections=10, pool_maxsize=20))

_GEMINI_EMBED_URL = (
    'https://generativelanguage.googleapis.com/v1beta/models/'
    'gemini-embedding-001:embedContent'
)


class EmbeddingService:

    @staticmethod
    def _embed_via_gemini(text: str) -> list:
        res = _session.post(
            _GEMINI_EMBED_URL,
            params={'key': settings.GEMINI_API_KEY},
            json={
                'model': 'models/gemini-embedding-001',
                'content': {'parts': [{'text': text}]},
                'outputDimensionality': 768,
            },
            timeout=15,
        )
        if not res.ok:
            raise Exception(f'{res.status_code} {res.text}')
        return res.json()['embedding']['values']

    @staticmethod
    def _embed_via_openrouter(text: str) -> list:
        res = _session.post(
            f'{settings.OPENROUTER_BASE_URL}/embeddings',
            headers={
                'Authorization': f'Bearer {settings.OPENROUTER_API_KEY}',
                'Content-Type': 'application/json',
            },
            json={
                'model': 'google/gemini-embedding-001',
                'input': text,
                'dimensions': 768,
            },
            timeout=15,
        )
        if not res.ok:
            raise Exception(f'{res.status_code} {res.text}')
        return res.json()['data'][0]['embedding']

    @staticmethod
    @lru_cache(maxsize=512)
    def _embed_cached(normalized_text: str) -> tuple:
        # Direct Gemini REST API requires an AIza... key; otherwise route via OpenRouter
        if settings.GEMINI_API_KEY.startswith('AIza'):
            try:
                return tuple(EmbeddingService._embed_via_gemini(normalized_text))
            except Exception:
                if settings.OPENROUTER_API_KEY:
                    return tuple(EmbeddingService._embed_via_openrouter(normalized_text))
                raise
        if settings.OPENROUTER_API_KEY:
            return tuple(EmbeddingService._embed_via_openrouter(normalized_text))
        return tuple(EmbeddingService._embed_via_gemini(normalized_text))

    @staticmethod
    def embed_query(text: str) -> list:
        normalized = ' '.join(text.strip().lower().split())
        return list(EmbeddingService._embed_cached(normalized))
