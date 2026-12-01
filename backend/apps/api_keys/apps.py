from django.apps import AppConfig


def _allow_public_widget_cors(sender, request, **kwargs):
    """Allow cross-origin requests from any customer site for public widget endpoints."""
    path = request.path or ''
    return (
        path.startswith('/api/keys/chat/')
        or path.endswith('/widget-config/public/')
        or path == '/widget.js'
    )


class ApiKeysConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.api_keys'

    def ready(self):
        from corsheaders.signals import check_request_enabled
        check_request_enabled.connect(_allow_public_widget_cors)
