"""
Centralized subscription plan quota helpers for documents, API keys, and monthly chat requests.
"""
import time
from django.db.models import F
from django.utils import timezone
from .models import Plan, Subscription

# Lightweight 30s in-memory cache for request quota checks to avoid extra remote Neon RTTs
_QUOTA_CACHE = {}
_QUOTA_TTL = 30.0


def get_or_create_subscription(user) -> Subscription:
    """Return the user's Subscription (auto-creating a Free plan subscription if missing)."""
    sub = Subscription.objects.select_related('plan').filter(user=user).first()
    if sub is None:
        free_plan, _ = Plan.objects.get_or_create(
            name=Plan.FREE,
            defaults={
                'display_name': 'Free',
                'description': 'For testing RAG retrieval on personal docs.',
                'price_monthly': 0,
                'price_yearly': 0,
                'max_documents': 3,
                'max_api_keys': 1,
                'max_requests_per_month': 100,
                'max_file_size_mb': 5,
            },
        )
        sub = Subscription.objects.create(
            user=user,
            plan=free_plan,
            status=Subscription.STATUS_ACTIVE,
        )

    # Auto-reset counter if a new calendar month has started
    now = timezone.now()
    if sub.requests_reset_at.month != now.month or sub.requests_reset_at.year != now.year:
        sub.requests_this_month = 0
        sub.requests_reset_at = now
        sub.save(update_fields=['requests_this_month', 'requests_reset_at'])

    return sub


def check_request_quota(user):
    """Return (allowed: bool, error_message: str | None, subscription: Subscription | None)."""
    now = time.monotonic()
    cached = _QUOTA_CACHE.get(user.id)
    if cached and (now - cached['ts']) < _QUOTA_TTL:
        limit = cached['limit']
        if limit != -1 and cached['used'] >= limit:
            return (
                False,
                f"Monthly request limit ({limit}) reached on your {cached['plan_name']} plan. Please upgrade to continue.",
                None,
            )
        return True, None, None

    sub = get_or_create_subscription(user)
    limit = sub.plan.max_requests_per_month
    _QUOTA_CACHE[user.id] = {
        'used': sub.requests_this_month,
        'limit': limit,
        'plan_name': sub.plan.display_name,
        'ts': now,
    }
    if limit != -1 and sub.requests_this_month >= limit:
        return (
            False,
            f"Monthly request limit ({limit}) reached on your {sub.plan.display_name} plan. Please upgrade to continue.",
            sub,
        )
    return True, None, sub


def record_request_usage(user):
    """Increment the user's monthly chat request counter (resets monthly)."""
    cached = _QUOTA_CACHE.get(user.id)
    if cached:
        cached['used'] += 1
    try:
        sub = get_or_create_subscription(user)
        Subscription.objects.filter(id=sub.id).update(
            requests_this_month=F('requests_this_month') + 1
        )
    except Exception:
        pass


def check_document_quota(user, file_size_bytes: int = 0):
    """Return (allowed: bool, error_message: str | None)."""
    from apps.documents.models import Document

    sub = get_or_create_subscription(user)
    plan = sub.plan

    if plan.max_documents != -1:
        current_count = Document.objects.filter(user=user).count()
        if current_count >= plan.max_documents:
            return (
                False,
                f"Document limit ({plan.max_documents} files) reached on your {plan.display_name} plan. Delete a file or upgrade your plan.",
            )

    if file_size_bytes and plan.max_file_size_mb and plan.max_file_size_mb > 0:
        max_bytes = plan.max_file_size_mb * 1024 * 1024
        if file_size_bytes > max_bytes:
            return (
                False,
                f"File exceeds the {plan.max_file_size_mb} MB limit for your {plan.display_name} plan.",
            )

    return True, None


def check_api_key_quota(user):
    """Return (allowed: bool, error_message: str | None)."""
    from apps.api_keys.models import APIKey

    sub = get_or_create_subscription(user)
    plan = sub.plan

    if plan.max_api_keys != -1:
        current_count = APIKey.objects.filter(user=user).count()
        if current_count >= plan.max_api_keys:
            return (
                False,
                f"Chatbot / API key limit ({plan.max_api_keys}) reached on your {plan.display_name} plan. Upgrade your plan to create more.",
            )

    return True, None
