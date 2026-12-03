from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .authentication import APIKeyAuthentication
from apps.chatbot.models import ChatSession, ChatMessage
from apps.chatbot.services import ChatbotService


class PublicChatView(APIView):
    """
    The endpoint developers call from their apps.
    Auth: Api-Key sk_live_xxxx
    This is what the script tag widget also calls.
    """
    authentication_classes = [APIKeyAuthentication]
    permission_classes = []

    def post(self, request):
        question = request.data.get('question', '').strip()
        document_ids = request.data.get('document_ids', [])
        system_prompt = request.data.get('system_prompt', None)
        session_id = request.data.get('session_id', None)
        chat_history = []

        if not question:
            return Response(
                {'error': 'question is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Enforce monthly request quota
        from apps.billing.quota import check_request_quota, record_request_usage
        allowed, quota_err, _ = check_request_quota(request.user)
        if not allowed:
            return Response(
                {'error': quota_err},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        # Use system prompt from WidgetConfig if not provided in request
        if not system_prompt and hasattr(request, 'api_key') and request.api_key:
            try:
                wc = request.api_key.widget_config
                if wc and wc.system_prompt:
                    system_prompt = wc.system_prompt
            except Exception:
                pass

        if not document_ids and hasattr(request, 'api_key') and request.api_key:
            document_ids = request.api_key.document_ids or []

        # If still empty, default to all completed documents of the user
        if not document_ids:
            from apps.documents.models import Document
            document_ids = list(
                Document.objects.filter(user=request.user, status='completed')
                .values_list('id', flat=True)
            )

        if not document_ids:
            return Response(
                {'error': 'No document knowledge base assigned to this chatbot key.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Get or create session
        session = None
        if session_id:
            try:
                session = ChatSession.objects.get(id=session_id, user=request.user)
                chat_history = list(
                    session.messages.values('role', 'content').order_by('-created_at')[:6]
                )
                chat_history.reverse()
            except ChatSession.DoesNotExist:
                session = None

        if session is None:
            session = ChatSession.objects.create(
                user=request.user,
                title=question[:50],
                document_ids=document_ids,
                system_prompt=system_prompt,
            )

        # Call FastAPI RAG first so user doesn't wait for DB message writes
        try:
            result = ChatbotService.ask(
                question=question,
                document_ids=document_ids,
                system_prompt=system_prompt,
                chat_history=chat_history,
            )
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        # Persist user + assistant messages in background so HTTP response returns immediately
        import threading
        def _save_messages():
            try:
                ChatMessage.objects.bulk_create([
                    ChatMessage(session=session, role='user', content=question),
                    ChatMessage(
                        session=session,
                        role='assistant',
                        content=result['answer'],
                        sources=result['sources'],
                    ),
                ])
                record_request_usage(request.user)
            except Exception:
                pass

        threading.Thread(target=_save_messages, daemon=True).start()

        return Response({
            'answer': result['answer'],
            'session_id': session.id,
            'sources': result['sources'],
            'chunks_used': result['chunks_used'],
        })