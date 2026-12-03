'use client'

import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import {
  Plus,
  Send,
  BookOpen,
  ChevronUp,
  ChevronDown,
  FileText,
  X,
  MessageSquare,
  PanelLeft,
} from 'lucide-react'
import api, { cachedGet, invalidateCache } from '../../../lib/api'
import SystemPromptField from '../../../components/SystemPromptField'

export default function ChatPlaygroundPage() {
  const [sessions, setSessions] = useState([])
  const [documents, setDocuments] = useState([])
  const [activeSessionId, setActiveSessionId] = useState(null)
  const [messages, setMessages] = useState([])
  const [chatInput, setChatInput] = useState('')
  const [sending, setSending] = useState(false)
  const [expandedCitations, setExpandedCitations] = useState({})
  const [mobileSessionsOpen, setMobileSessionsOpen] = useState(false)

  const [newSessionModalOpen, setNewSessionModalOpen] = useState(false)
  const [newSessionTitle, setNewSessionTitle] = useState('')
  const [newSessionDocs, setNewSessionDocs] = useState([])
  const [newSessionPrompt, setNewSessionPrompt] = useState('')

  const messagesEndRef = useRef(null)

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

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  const activeSession = sessions.find((s) => s.id === activeSessionId)

  const handleStartSession = async (e) => {
    e.preventDefault()
    if (!newSessionDocs.length) {
      toast.error('Select at least one document')
      return
    }
    if (!newSessionPrompt.trim()) {
      toast.error(
        'System prompt is required. Enter your idea or click "Refine with AI".'
      )
      return
    }
    try {
      const title =
        newSessionTitle.trim() || `New Chat (${newSessionDocs.length} docs)`
      const res = await api.post('/api/chatbot/start_session/', {
        document_ids: newSessionDocs,
        system_prompt: newSessionPrompt.trim(),
        title,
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
      setMobileSessionsOpen(false)
      setNewSessionTitle('')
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
      invalidateCache('/api/billing/subscription/')
      invalidateCache('/api/chatbot/overview/')
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('chattiai:usage-updated'))
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to get AI response')
    } finally {
      setSending(false)
    }
  }

  const renderSidebarContent = () => (
    <>
      <div className="p-3 border-b border-[#E2E8F0] dark:border-[#232730] shrink-0">
        <button
          type="button"
          onClick={() => setNewSessionModalOpen(true)}
          className="w-full py-2.5 px-3.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Chat
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
        {sessions.length === 0 ? (
          <p className="text-xs text-[#6B7280] text-center py-8 px-3">
            No chats yet. Click New Chat to start.
          </p>
        ) : (
          sessions.map((sess) => {
            const active = activeSessionId === sess.id
            return (
              <button
                key={sess.id}
                type="button"
                onClick={() => {
                  setActiveSessionId(sess.id)
                  setMobileSessionsOpen(false)
                }}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-xs transition-colors flex items-center gap-2.5 ${
                  active
                    ? 'bg-[#2563EB]/10 text-[#2563EB] dark:text-[#60A5FA] font-semibold'
                    : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F8F9FA] dark:hover:bg-[#0C0E12]'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-75" />
                <span className="truncate flex-1">{sess.title}</span>
              </button>
            )
          })
        )}
      </div>
    </>
  )

  return (
    <div className="flex flex-1 h-full min-h-0 w-full overflow-hidden rounded-none sm:rounded-xl bg-white dark:bg-[#14171D] border-0 sm:border border-[#E2E8F0] dark:border-[#232730] relative">
      {/* Desktop Chat Sidebar */}
      <aside className="hidden md:flex md:w-64 lg:w-72 shrink-0 flex-col h-full min-h-0 border-r border-[#E2E8F0] dark:border-[#232730] bg-[#F8F9FA]/60 dark:bg-[#0C0E12]/40">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Chat Sidebar Drawer */}
      {mobileSessionsOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            onClick={() => setMobileSessionsOpen(false)}
            className="fixed inset-0 bg-black/40"
          />
          <div className="relative w-72 max-w-[85vw] h-full bg-white dark:bg-[#14171D] flex flex-col z-10 shadow-xl">
            <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#232730] flex items-center justify-between shrink-0">
              <span className="text-xs font-semibold">Chats</span>
              <button
                type="button"
                onClick={() => setMobileSessionsOpen(false)}
                className="p-1 text-[#6B7280]"
                aria-label="Close chats sidebar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main ChatGPT-style Conversation Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 h-full overflow-hidden">
        {/* Compact Fixed Chat Header */}
        <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#232730] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSessionsOpen(true)}
              className="md:hidden p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#232730] text-[#4B5563] dark:text-[#9CA3AF] shrink-0"
              aria-label="Open chats"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold truncate">
                {activeSession?.title || 'Start a new chat'}
              </h2>
              {activeSession && (
                <p className="text-[11px] text-[#6B7280] truncate">
                  Scoped to {(activeSession.document_ids || []).length}{' '}
                  Knowledge Base document(s)
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setNewSessionModalOpen(true)}
            className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-medium shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New
          </button>
        </div>

        {/* Inner Scrollable Messages Area (ONLY this scrolls) */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-5">
          <div className="max-w-3xl mx-auto space-y-5">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-16 px-4">
                <div className="w-11 h-11 rounded-2xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center mb-3">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold">
                  {activeSession
                    ? `Ask anything about "${activeSession.title}"`
                    : 'No active chat session'}
                </p>
                <p className="text-xs text-[#6B7280] mt-1 max-w-sm">
                  {activeSession
                    ? 'Responses are grounded in your selected Knowledge Base documents with verified page citations.'
                    : 'Create a new chat session to start querying your Knowledge Base.'}
                </p>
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
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                      msg.role === 'user'
                        ? 'bg-[#2563EB] text-white rounded-br-sm'
                        : 'bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] rounded-bl-sm'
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
                              <FileText className="w-3 h-3 text-[#2563EB] shrink-0" />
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

            {sending && (
              <div className="flex items-start">
                <div className="px-4 py-3 rounded-2xl rounded-bl-sm bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-xs text-[#6B7280]">
                  Thinking...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Fixed Bottom Input Bar */}
        <form
          onSubmit={handleSendMessage}
          className="p-3 sm:p-4 border-t border-[#E2E8F0] dark:border-[#232730] bg-white dark:bg-[#14171D] shrink-0"
        >
          <div className="max-w-3xl mx-auto flex gap-2">
            <input
              type="text"
              value={chatInput}
              disabled={!activeSessionId || sending}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={
                activeSessionId
                  ? 'Message your AI assistant...'
                  : 'Create or select a chat to start...'
              }
              className="flex-1 min-w-0 px-4 py-2.5 rounded-xl bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm focus:outline-none focus:border-[#2563EB]"
            />
            <button
              type="submit"
              disabled={!activeSessionId || sending || !chatInput.trim()}
              className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white text-sm font-medium inline-flex items-center gap-2 shrink-0 transition-colors"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </form>
      </div>

      {/* New Chat Session Modal */}
      {newSessionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <form
            onSubmit={handleStartSession}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] p-5 sm:p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">New Chat</h3>
              <button
                type="button"
                onClick={() => setNewSessionModalOpen(false)}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                Chat Name
              </label>
              <input
                type="text"
                value={newSessionTitle}
                onChange={(e) => setNewSessionTitle(e.target.value)}
                placeholder="e.g. Support Policy Q&A"
                className="w-full px-3.5 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">
                Select Documents
              </label>
              <div className="space-y-1.5 max-h-36 overflow-y-auto p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730]">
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
            </div>

            <SystemPromptField
              label="System Prompt"
              value={newSessionPrompt}
              onChange={setNewSessionPrompt}
              documentIds={newSessionDocs}
              rows={3}
              required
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
                className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium"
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
