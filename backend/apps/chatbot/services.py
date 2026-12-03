import requests
from requests.adapters import HTTPAdapter
from django.conf import settings

_session = requests.Session()
_adapter = HTTPAdapter(pool_connections=10, pool_maxsize=20)
_session.mount('http://', _adapter)
_session.mount('https://', _adapter)


class ChatbotService:

    @staticmethod
    def ask(question, document_ids, system_prompt, chat_history=None, top_k=3):
        try:
            payload = {
                'question': question,
                'document_ids': document_ids,
                'system_prompt': system_prompt or "",
                'chat_history': chat_history or [],
                'top_k': top_k,
            }

            response = _session.post(
                f"{settings.FASTAPI_URL}/chat/ask",
                json=payload,
                headers={
                    'x-internal-secret': settings.FASTAPI_INTERNAL_SECRET
                },
                timeout=30,
            )
            response.raise_for_status()
            return response.json()

        except requests.exceptions.Timeout:
            raise Exception('AI service timed out.')
        except requests.exceptions.ConnectionError:
            raise Exception('AI service unavailable.')
        except Exception as e:
            raise Exception(f'Chat failed: {str(e)}')
