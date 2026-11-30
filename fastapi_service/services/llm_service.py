"""
LLMService — provider-agnostic dispatcher with adaptive load balancing,
bounded request queuing, and automatic provider failover.
"""
from providers.factory import ProviderFactory
from typing import Optional


class LLMService:

    @staticmethod
    def generate_response(
        question: str,
        context: str,
        system_prompt: Optional[str] = None,
        chat_history: Optional[list] = None,
    ) -> str:
        candidates = ProviderFactory.get_ordered_candidates()
        last_error = None

        for idx, provider in candidates:
            with ProviderFactory.acquire_slot(idx):
                try:
                    return provider.generate(
                        question=question,
                        context=context,
                        system_prompt=system_prompt,
                        chat_history=chat_history,
                    )
                except Exception as e:
                    last_error = e
                    continue

        raise last_error
