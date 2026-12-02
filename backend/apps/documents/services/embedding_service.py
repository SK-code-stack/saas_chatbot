import requests
from requests.adapters import HTTPAdapter
from django.conf import settings

_session = requests.Session()
_session.mount('https://', HTTPAdapter(pool_connections=10, pool_maxsize=20))

_GEMINI_EMBED_URL = (
    'https://generativelanguage.googleapis.com/v1beta/models/'
    'gemini-embedding-001:embedContent'
)
_OPENROUTER_EMBED_URL = 'https://openrouter.ai/api/v1/embeddings'


class EmbeddingService:

    def __init__(self):
        self.api_key = getattr(settings, 'GEMINI_API_KEY', '') or ''
        self.openrouter_key = getattr(settings, 'OPENROUTER_API_KEY', '') or ''

    def _embed_text(self, text: str) -> list:
        if self.api_key.startswith('AIza'):
            res = _session.post(
                _GEMINI_EMBED_URL,
                params={'key': self.api_key},
                json={
                    'model': 'models/gemini-embedding-001',
                    'content': {'parts': [{'text': text}]},
                    'outputDimensionality': 768,
                },
                timeout=15,
            )
            if res.ok:
                return res.json()['embedding']['values']
            if not self.openrouter_key:
                res.raise_for_status()

        if self.openrouter_key:
            res = _session.post(
                _OPENROUTER_EMBED_URL,
                headers={
                    'Authorization': f'Bearer {self.openrouter_key}',
                    'Content-Type': 'application/json',
                },
                json={
                    'model': 'google/gemini-embedding-001',
                    'input': text,
                    'dimensions': 768,
                },
                timeout=15,
            )
            res.raise_for_status()
            return res.json()['data'][0]['embedding']

        raise Exception('No valid embedding API key configured (AIza Gemini key or OPENROUTER_API_KEY).')

    def embed_document(self, document):
        chunks = document.chunks.filter(embedding=None)
        embedded_count = 0

        for chunk in chunks:
            try:
                chunk.embedding = self._embed_text(chunk.content)
                chunk.save(update_fields=['embedding'])
                embedded_count += 1
            except Exception as e:
                print(f"[Embedding] Error on chunk {chunk.chunk_index}: {e}")
                continue

        return embedded_count
