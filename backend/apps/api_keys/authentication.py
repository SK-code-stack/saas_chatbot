import hashlib
import threading
import time
from django.db.models import F
from django.utils import timezone
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
from .models import APIKey

# Lightweight 60s in-memory cache for APIKey lookups to avoid remote DB round-trips
_KEY_CACHE = {}
_CACHE_TTL = 60.0


def _bump_usage_async(api_key_id: int):
    try:
        APIKey.objects.filter(id=api_key_id).update(
            total_requests=F('total_requests') + 1,
            last_used_at=timezone.now(),
        )
    except Exception:
        pass


class APIKeyAuthentication(BaseAuthentication):
    """
    Custom DRF authentication class.
    Developers send: Authorization: Api-Key sk_live_xxxx
    We hash it and look it up in DB (cached in-memory for 60s).
    """

    def authenticate(self, request):
        auth_header = request.headers.get('Authorization', '')
        raw_key = None

        if auth_header.startswith('Api-Key '):
            raw_key = auth_header[8:].strip()
        elif auth_header.startswith('Bearer sk_'):
            raw_key = auth_header[7:].strip()
        elif request.headers.get('X-Api-Key'):
            raw_key = request.headers.get('X-Api-Key').strip()

        if not raw_key:
            return None

        now = time.monotonic()
        cached = _KEY_CACHE.get(raw_key)
        if cached and (now - cached[1]) < _CACHE_TTL:
            api_key = cached[0]
        else:
            try:
                qs = APIKey.objects.select_related('user', 'widget_config')
                if raw_key.isdigit():
                    api_key = qs.get(id=int(raw_key), is_active=True)
                else:
                    key_hash = hashlib.sha256(raw_key.encode()).hexdigest()
                    try:
                        api_key = qs.get(key_hash=key_hash, is_active=True)
                    except APIKey.DoesNotExist:
                        api_key = qs.get(key_hash=raw_key, is_active=True)
            except APIKey.DoesNotExist:
                raise AuthenticationFailed('Invalid or revoked API key')
            _KEY_CACHE[raw_key] = (api_key, now)

        # Update usage stats asynchronously so it doesn't add remote DB latency
        threading.Thread(
            target=_bump_usage_async, args=(api_key.id,), daemon=True
        ).start()

        request.api_key = api_key
        return (api_key.user, api_key)
