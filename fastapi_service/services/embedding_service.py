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
    def embed_query(text: str) -> list:
        # Direct Gemini REST API requires an AIza... key; otherwise route via OpenRouter
        if settings.GEMINI_API_KEY.startswith('AIza'):
            try:
                return EmbeddingService._embed_via_gemini(text)
            except Exception:
                if settings.OPENROUTER_API_KEY:
                    return EmbeddingService._embed_via_openrouter(text)
                raise
        if settings.OPENROUTER_API_KEY:
            return EmbeddingService._embed_via_openrouter(text)
        return EmbeddingService._embed_via_gemini(text)
