"""
ProviderFactory — creates and manages LLM provider instances with adaptive load balancing.

Behavior when LLM_LOAD_BALANCE=True:
  - Single / idle traffic: routes to primary provider (Gemini) for lowest latency.
  - Concurrent / burst traffic: routes to the least-loaded provider (round-robin tie-breaker),
    dividing requests across Gemini and OpenRouter while bounding concurrency via a queue.
  - Automatic failover: returns ordered fallback providers so if one fails, the next takes over.
"""
import threading
from contextlib import contextmanager
from core.config import settings
from .base import BaseProvider


class ProviderFactory:
    _instances: list[BaseProvider] = []
    _in_flight: list[int] = []
    _index: int = 0
    _lock = threading.Lock()
    _initialized: bool = False
    # Queue semaphore: allows up to 16 concurrent LLM calls, queuing excess cleanly
    _queue_semaphore = threading.Semaphore(16)

    @classmethod
    def _build_providers(cls) -> list[BaseProvider]:
        from .gemini_provider import GeminiProvider
        from .openrouter_provider import OpenRouterProvider
        from .local_provider import LocalProvider

        if settings.LLM_LOAD_BALANCE:
            providers = []
            primary = settings.LLM_PROVIDER.lower()
            has_valid_gemini = settings.GEMINI_API_KEY.startswith("AIza")
            if primary == "openrouter":
                if settings.OPENROUTER_API_KEY:
                    providers.append(OpenRouterProvider())
                if has_valid_gemini:
                    providers.append(GeminiProvider())
            else:
                if has_valid_gemini:
                    providers.append(GeminiProvider())
                if settings.OPENROUTER_API_KEY:
                    providers.append(OpenRouterProvider())
            if not providers:
                raise ValueError(
                    "LLM_LOAD_BALANCE=True but no providers are configured. "
                    "Set GEMINI_API_KEY and/or OPENROUTER_API_KEY."
                )
            return providers

        provider = settings.LLM_PROVIDER.lower()
        if provider == "gemini":
            return [GeminiProvider()]
        elif provider == "openrouter":
            return [OpenRouterProvider()]
        elif provider == "local":
            return [LocalProvider()]
        else:
            raise ValueError(
                f"Unknown LLM_PROVIDER: '{provider}'. "
                f"Choose from: gemini, openrouter, local"
            )

    @classmethod
    def _ensure_initialized(cls):
        if not cls._initialized:
            with cls._lock:
                if not cls._initialized:
                    cls._instances = cls._build_providers()
                    cls._in_flight = [0] * len(cls._instances)
                    cls._initialized = True

    @classmethod
    def get(cls) -> BaseProvider:
        cls._ensure_initialized()
        with cls._lock:
            if len(cls._instances) == 1:
                return cls._instances[0]
            # If primary (index 0) is idle, use it for lowest latency;
            # otherwise pick least-loaded provider (round-robin tie-breaker)
            if cls._in_flight[0] == 0:
                return cls._instances[0]
            min_load = min(cls._in_flight)
            for offset in range(len(cls._instances)):
                idx = (cls._index + offset) % len(cls._instances)
                if cls._in_flight[idx] == min_load:
                    cls._index = (idx + 1) % len(cls._instances)
                    return cls._instances[idx]
            return cls._instances[0]

    @classmethod
    def get_ordered_candidates(cls) -> list[tuple[int, BaseProvider]]:
        """Return providers ordered by least in-flight load (primary first when idle)."""
        cls._ensure_initialized()
        with cls._lock:
            n = len(cls._instances)
            if n == 1:
                return [(0, cls._instances[0])]
            if cls._in_flight[0] == 0:
                chosen_idx = 0
            else:
                min_load = min(cls._in_flight)
                chosen_idx = 0
                for offset in range(n):
                    idx = (cls._index + offset) % n
                    if cls._in_flight[idx] == min_load:
                        chosen_idx = idx
                        cls._index = (idx + 1) % n
                        break
            ordered = [(chosen_idx, cls._instances[chosen_idx])]
            for idx in range(n):
                if idx != chosen_idx:
                    ordered.append((idx, cls._instances[idx]))
            return ordered

    @classmethod
    @contextmanager
    def acquire_slot(cls, idx: int):
        """Queue excess burst requests and track active in-flight load per provider."""
        cls._queue_semaphore.acquire()
        with cls._lock:
            if idx < len(cls._in_flight):
                cls._in_flight[idx] += 1
        try:
            yield
        finally:
            with cls._lock:
                if idx < len(cls._in_flight) and cls._in_flight[idx] > 0:
                    cls._in_flight[idx] -= 1
            cls._queue_semaphore.release()

    @classmethod
    def reset(cls):
        with cls._lock:
            cls._instances = []
            cls._in_flight = []
            cls._index = 0
            cls._initialized = False
