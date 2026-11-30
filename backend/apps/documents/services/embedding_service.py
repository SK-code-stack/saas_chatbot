import requests
from requests.adapters import HTTPAdapter
from django.conf import settings

_session = requests.Session()
_session.mount('https://', HTTPAdapter(pool_connections=10, pool_maxsize=20))

_EMBED_URL = (
    'https://generativelanguage.googleapis.com/v1beta/models/'
    'gemini-embedding-001:embedContent'
)


class EmbeddingService:

    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY

    def embed_document(self, document):
        chunks = document.chunks.filter(embedding=None)
        embedded_count = 0

        for chunk in chunks:
            try:
                res = _session.post(
                    _EMBED_URL,
                    params={'key': self.api_key},
                    json={
                        'model': 'models/gemini-embedding-001',
                        'content': {'parts': [{'text': chunk.content}]},
                        'outputDimensionality': 768,
                    },
                    timeout=15,
                )
                res.raise_for_status()
                chunk.embedding = res.json()['embedding']['values']
                chunk.save(update_fields=['embedding'])
                embedded_count += 1
            except Exception as e:
                print(f"[Embedding] Error on chunk {chunk.chunk_index}: {e}")
                continue

        return embedded_count
