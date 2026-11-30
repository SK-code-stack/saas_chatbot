import requests
from requests.adapters import HTTPAdapter
from core.config import settings

_session = requests.Session()
_session.mount('https://', HTTPAdapter(pool_connections=10, pool_maxsize=20))

_EMBED_URL = (
    'https://generativelanguage.googleapis.com/v1beta/models/'
    'gemini-embedding-001:embedContent'
)


class EmbeddingService:

    @staticmethod
    def embed_query(text: str) -> list:
        res = _session.post(
            _EMBED_URL,
            params={'key': settings.GEMINI_API_KEY},
            json={
                'model': 'models/gemini-embedding-001',
                'content': {'parts': [{'text': text}]},
                'outputDimensionality': 768,
            },
            timeout=20,
        )
        if not res.ok:
            raise Exception(f'{res.status_code} {res.text}')
        return res.json()['embedding']['values']
