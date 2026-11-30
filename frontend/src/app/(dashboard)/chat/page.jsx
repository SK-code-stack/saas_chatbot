'use client'

import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import {
  Plus,
  Send,
  BookOpen,
  ChevronUp,
  ChevronDown,
  FileText,
  X,
} from 'lucide-react'
import api, { cachedGet, invalidateCache } from '../../../lib/api'

export default function ChatPlaygroundPage() {
  const [sessions, setSessions] = useState([])
  const [documents, setDocuments] = useState([])
  const [activeSessionId, setActiveSessionId] = useState(null)
  const [messages, setMessages] = useState([])
  const [chatInput, setChatInput] = useState('')
  const [sending, setSending] = useState(false)
  const [expandedCitations, setExpandedCitations] = useState({})

  const [newSessionModalOpen, setNewSessionModalOpen] = useState(false)
  const [newSessionDocs, setNewSessionDocs] = useState([])
  const [newSessionPrompt, setNewSessionPrompt] = useState('')

  useEffect(() => {
    Promise.all([
      cachedGet('/api/chatbot/sessions/'),
      cachedGet('/api/documents/'),
    ])
      .then(([sessData, docData]) => {
        const sessList = Array.isArray(sessData)
          ? sessData
          : sessData.results || []
        const docList = Array.isArray(docData)
          ? docData
          : docData.results || []
        setSessions(sessList)
        setDocuments(docList)
        if (sessList.length > 0) {
          setActiveSessionId(sessList[0].id)
        }
      })
      .catch(() => toast.error('Failed to load chat sessions'))
  }, [])

  useEffect(() => {
    if (!activeSessionId) {
      setMessages([])
      return
    }
    api
      .get(`/api/chatbot/${activeSessionId}/history/`)
      .then((res) => setMessages(res.data.messages || []))
      .catch(() => {})
  }, [activeSessionId])

  const activeSession = sessions.find((s) => s.id === activeSessionId)

  const handleStartSession = async (e) => {
    e.preventDefault()
    if (!newSessionDocs.length) {
      toast.error('Select at least one document')
      return
    }
    try {
      const res = await api.post('/api/chatbot/start_session/', {
        document_ids: newSessionDocs,
        system_prompt: newSessionPrompt,
        title: `RAG Session (${newSessionDocs.length} docs)`,
      })
      const created = {
        id: res.data.session_id,
        title: res.data.title,
        document_ids: res.data.document_ids,
      }
      invalidateCache('/api/chatbot/sessions/')
      setSessions((prev) => [created, ...prev])
      setActiveSessionId(created.id)
      setNewSessionModalOpen(false)
      setNewSessionDocs([])
      setNewSessionPrompt('')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not start session')
    }
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()
    if (!chatInput.trim() || !activeSessionId || sending) return
    const q = chatInput.trim()
    setChatInput('')
    setSending(true)
    setMessages((prev) => [...prev, { role: 'user', content: q }])

    try {
      const res = await api.post(`/api/chatbot/${activeSessionId}/ask/`, {
        question: q,
      })
      const assistantIdx = messages.length + 1
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.data.answer,
          sources: res.data.sources || [],
        },
      ])
      setExpandedCitations((prev) => ({ ...prev, [assistantIdx]: true }))
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to get AI response')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6 min-h-[600px]">
      {/* Left Sessions List */}
      <div className="lg:col-span-4 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] p-4 flex flex-col justify-between">
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setNewSessionModalOpen(true)}
            className="w-full py-2.5 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium inline-flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            New Chat Session
          </button>

          <div className="space-y-1.5 pt-2">
            {sessions.length === 0 ? (
              <p className="text-xs text-[#6B7280] text-center py-6">
                No sessions yet. Start one above.
              </p>
            ) : (
              sessions.map((sess) => (
                <button
                  key={sess.id}
                  type="button"
                  onClick={() => setActiveSessionId(sess.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    activeSessionId === sess.id
                      ? 'bg-[#2563EB]/10 border-[#2563EB]'
                      : 'bg-[#F8F9FA] dark:bg-[#0C0E12] border-transparent hover:border-[#E2E8F0] dark:hover:border-[#232730]'
                  }`}
                >
                  <div className="text-xs font-semibold truncate">
                    {sess.title}
                  </div>
                  <div className="text-[11px] text-[#6B7280] mt-1">
                    {(sess.document_ids || []).length} docs
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Right Chat Interface */}
      <div className="lg:col-span-8 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] flex flex-col justify-between overflow-hidden">
        <div className="p-4 border-b border-[#E2E8F0] dark:border-[#232730]">
          <h3 className="text-sm font-semibold">
            {activeSession?.title || 'Select or create a session'}
          </h3>
          {activeSession && (
            <p className="text-[11px] text-[#6B7280]">
              Scoped to {(activeSession.document_ids || []).length} Knowledge
              Base document(s)
            </p>
          )}
        </div>

        <div className="p-5 space-y-4 flex-1 overflow-y-auto max-h-[440px]">
          {messages.length === 0 ? (
            <div className="text-center text-xs text-[#6B7280] py-16">
              Ask a question grounded in your selected Knowledge Base documents.
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730]'
                  }`}
                >
                  {msg.content}
                </div>

                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-2 max-w-[85%]">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCitations((prev) => ({
                          ...prev,
                          [idx]: !prev[idx],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#2563EB] hover:underline"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      {msg.sources.length} Verified Source Citation(s)
                      {expandedCitations[idx] ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </button>

                    {expandedCitations[idx] && (
                      <div className="flex flex-wrap gap-2 mt-1.5">
                        {msg.sources.map((c, cIdx) => (
                          <span
                            key={cIdx}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-mono text-[11px] bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730]"
                          >
                            <FileText className="w-3 h-3 text-[#2563EB]" />
                            {c.document_title} · Page {c.page_number ?? '?'} ·{' '}
                            <span className="text-[#059669]">
                              {Math.round((c.similarity || 0) * 100)}% match
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleSendMessage}
          className="p-4 border-t border-[#E2E8F0] dark:border-[#232730] flex gap-2.5"
        >
          <input
            type="text"
            value={chatInput}
            disabled={!activeSessionId || sending}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Ask a question grounded in your selected documents..."
            className="flex-1 px-4 py-2.5 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm focus:outline-none focus:border-[#2563EB]"
          />
          <button
            type="submit"
            disabled={!activeSessionId || sending}
            className="px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-medium inline-flex items-center gap-2"
          >
            <Send className="w-4 h-4" />
            {sending ? 'Thinking...' : 'Send'}
          </button>
        </form>
      </div>

      {/* New Chat Session Modal */}
      {newSessionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <form
            onSubmit={handleStartSession}
            className="w-full max-w-md rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">New RAG Playground Session</h3>
              <button
                type="button"
                onClick={() => setNewSessionModalOpen(false)}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730]">
              {documents.length === 0 ? (
                <p className="text-xs text-[#6B7280]">
                  Upload documents first in Knowledge Base.
                </p>
              ) : (
                documents.map((d) => (
                  <label
                    key={d.id}
                    className="flex items-center gap-2 text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={newSessionDocs.includes(d.id)}
                      onChange={(e) =>
                        setNewSessionDocs((prev) =>
                          e.target.checked
                            ? [...prev, d.id]
                            : prev.filter((id) => id !== d.id)
                        )
                      }
                      className="accent-[#2563EB]"
                    />
                    <span className="truncate">{d.title || d.file_name}</span>
                  </label>
                ))
              )}
            </div>
            <textarea
              rows={2}
              placeholder="Optional system prompt override..."
              value={newSessionPrompt}
              onChange={(e) => setNewSessionPrompt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewSessionModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs text-[#6B7280]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-medium"
              >
                Start Chat
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
