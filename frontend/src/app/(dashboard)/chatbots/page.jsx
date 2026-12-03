'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import {
  Plus,
  Copy,
  FileText,
  Edit3,
  Palette,
  Code,
  X,
  AlertTriangle,
  Trash2,
} from 'lucide-react'
import api, { API_BASE_URL, cachedGet, invalidateCache } from '../../../lib/api'
import OvalSkeletonLoader from '../../../components/OvalSkeletonLoader'
import SystemPromptField from '../../../components/SystemPromptField'
import { useDashboardNav } from '../../../components/DashboardNavContext'

export default function ChatbotsPage() {
  const { navigateTab } = useDashboardNav()
  const [apiKeys, setApiKeys] = useState([])
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)

  const [createBotModalOpen, setCreateBotModalOpen] = useState(false)
  const [newBotName, setNewBotName] = useState('')
  const [newBotDocs, setNewBotDocs] = useState([])
  const [newBotPrompt, setNewBotPrompt] = useState('')
  const [revealedSecretKey, setRevealedSecretKey] = useState(null)

  const [editingBotId, setEditingBotId] = useState(null)
  const [editBotDocs, setEditBotDocs] = useState([])
  const [editBotPrompt, setEditBotPrompt] = useState('')

  const [expandedSnippetBotId, setExpandedSnippetBotId] = useState(null)
  const [botSnippetLang, setBotSnippetLang] = useState('curl')

  const loadData = async (force = false) => {
    try {
      if (force) {
        invalidateCache('/api/keys/')
        invalidateCache('/api/documents/')
      }
      const [keysData, docsData] = await Promise.all([
        cachedGet('/api/keys/list_keys/'),
        cachedGet('/api/documents/'),
      ])
      const keys = Array.isArray(keysData)
        ? keysData
        : keysData.results || []
      const docs = Array.isArray(docsData)
        ? docsData
        : docsData.results || []
      setApiKeys(keys)
      setDocuments(docs)
      if (keys.length && !expandedSnippetBotId) {
        setExpandedSnippetBotId(keys[0].id)
      }
    } catch {
      toast.error('Failed to load chatbots & API keys')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, []) // eslint-disable-line

  const copyText = (text, label = 'Copied to clipboard') => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {})
    }
    toast.success(label)
  }

  const handleCreateChatbot = async (e) => {
    e.preventDefault()
    if (!newBotName.trim()) return
    if (!newBotPrompt.trim()) {
      toast.error('System prompt is required. Enter your idea or click "Refine with AI".')
      return
    }
    try {
      const res = await api.post('/api/keys/create_key/', {
        name: newBotName.trim(),
        document_ids: newBotDocs,
        system_prompt: newBotPrompt.trim(),
      })
      setCreateBotModalOpen(false)
      setNewBotName('')
      setNewBotDocs([])
      setNewBotPrompt('')
      setRevealedSecretKey(res.data.raw_key)
      toast.success('Chatbot & API key created')
      loadData(true)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not create API key')
    }
  }

  const openEditBotKnowledge = (bot) => {
    setEditingBotId(bot.id)
    setEditBotDocs([...(bot.document_ids || [])])
    setEditBotPrompt(bot.widget_config?.system_prompt || '')
  }

  const saveEditBotKnowledge = async (e) => {
    e.preventDefault()
    if (!editBotPrompt.trim()) {
      toast.error('System prompt is required. Enter your idea or click "Refine with AI".')
      return
    }
    const targetId = editingBotId
    const nextDocs = [...editBotDocs]
    const nextPrompt = editBotPrompt.trim()
    const previousKeys = apiKeys

    // Optimistic update for instant UI response
    setEditingBotId(null)
    setApiKeys((prev) =>
      prev.map((k) =>
        k.id === targetId
          ? {
              ...k,
              document_ids: nextDocs,
              widget_config: { ...(k.widget_config || {}), system_prompt: nextPrompt },
            }
          : k
      )
    )
    invalidateCache('/api/keys/')
    toast.success('Chatbot Knowledge Base updated without rotating API key.')

    try {
      await api.patch(`/api/keys/${targetId}/update_key/`, {
        document_ids: nextDocs,
        system_prompt: nextPrompt,
      })
    } catch {
      setApiKeys(previousKeys)
      toast.error('Failed to update chatbot')
    }
  }

  const handleDeleteBot = async (id) => {
    const previousKeys = apiKeys
    // Optimistic delete so UI responds in 0ms
    setApiKeys((prev) => prev.filter((k) => k.id !== id))
    if (expandedSnippetBotId === id) setExpandedSnippetBotId(null)
    invalidateCache('/api/keys/')
    toast.success('Chatbot & API key deleted')

    try {
      await api.delete(`/api/keys/${id}/delete_key/`)
    } catch {
      setApiKeys(previousKeys)
      toast.error('Failed to delete API key')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-[#2563EB]">
            STEP 2 OF 3 · CHATBOTS & SCOPED API KEYS
          </span>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-0.5">
            Select which Knowledge Base documents each chatbot can access—and
            update linked docs anytime without recreating the bot.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateBotModalOpen(true)}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          Create Chatbot / API Key
        </button>
      </div>

      {loading ? (
        <OvalSkeletonLoader variant="cards" fullScreen={false} />
      ) : apiKeys.length === 0 ? (
        <div className="p-12 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] text-center space-y-3">
          <p className="text-sm font-medium">No chatbots created yet</p>
          <p className="text-xs text-[#6B7280]">
            Create your first chatbot & scoped API key to attach Knowledge Base
            documents.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {apiKeys.map((bot) => (
            <div
              key={bot.id}
              className="min-w-0 p-4 sm:p-5 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold">{bot.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <code className="text-xs font-mono px-2 py-0.5 rounded bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730]">
                        {bot.key_prefix}...
                      </code>
                      {bot.raw_key && (
                        <button
                          type="button"
                          onClick={() =>
                            copyText(bot.raw_key, 'API key copied to clipboard')
                          }
                          className="text-[#6B7280] hover:text-[#2563EB]"
                          title="Copy API Key"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        bot.is_active
                          ? 'bg-emerald-500/10 text-[#059669]'
                          : 'bg-red-500/10 text-[#DC2626]'
                      }`}
                    >
                      {bot.is_active ? 'Active' : 'Revoked'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteBot(bot.id)}
                      className="p-1 text-[#6B7280] hover:text-[#DC2626]"
                      title="Delete API Key"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] text-xs">
                  <div>
                    <span className="text-[#6B7280] block">Total Requests</span>
                    <span className="font-semibold">
                      {(bot.total_requests || 0).toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#6B7280] block">Linked Docs</span>
                    <span className="font-semibold">
                      {(bot.document_ids || []).length} files
                    </span>
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-medium text-[#6B7280] block mb-1.5">
                    Attached Knowledge Base
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(bot.document_ids || []).length === 0 ? (
                      <span className="text-[11px] text-[#6B7280]">
                        Defaults to all completed docs
                      </span>
                    ) : (
                      (bot.document_ids || []).map((docId) => {
                        const docObj = documents.find((d) => d.id === docId)
                        return (
                          <span
                            key={docId}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-[#2563EB]/10 text-[#2563EB] font-medium max-w-full truncate"
                          >
                            <FileText className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              {docObj ? docObj.title : `Doc #${docId}`}
                            </span>
                          </span>
                        )
                      })
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#232730] flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openEditBotKnowledge(bot)}
                  className="flex-1 py-2 px-3 rounded-lg border border-[#E2E8F0] dark:border-[#232730] hover:border-[#2563EB] text-xs font-medium inline-flex items-center justify-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit Knowledge Base
                </button>
                <button
                  type="button"
                  onClick={() => navigateTab(`/widget?bot=${bot.id}`)}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
                >
                  <Palette className="w-3.5 h-3.5" />
                  Customize Theme
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedSnippetBotId(
                      expandedSnippetBotId === bot.id ? null : bot.id
                    )
                  }
                  className="w-full py-1.5 px-3 rounded-lg text-xs text-[#6B7280] hover:text-[#111827] dark:hover:text-white inline-flex items-center justify-center gap-1.5"
                >
                  <Code className="w-3.5 h-3.5" />
                  {expandedSnippetBotId === bot.id
                    ? 'Hide API Quick-Start'
                    : 'Show API Quick-Start'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Expandable API Quick-Start Drawer */}
      {expandedSnippetBotId && apiKeys.length > 0 && (
        <div className="min-w-0 p-4 sm:p-6 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold">
                REST API Quick-Start ·{' '}
                <span className="text-[#2563EB]">
                  {apiKeys.find((b) => b.id === expandedSnippetBotId)?.name}
                </span>
              </h3>
              <p className="text-xs text-[#6B7280] break-all">
                Endpoint:{' '}
                <code className="font-mono">
                  POST {API_BASE_URL}/api/keys/chat/
                </code>
              </p>
            </div>
            <div className="flex items-center gap-2">
              {['curl', 'js', 'python'].map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setBotSnippetLang(lang)}
                  className={`px-3 py-1 rounded-md text-xs font-mono uppercase ${
                    botSnippetLang === lang
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-[#F8F9FA] dark:bg-[#0C0E12] text-[#6B7280]'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>
          <pre className="p-4 rounded-lg bg-[#0C0E12] text-slate-200 font-mono text-xs overflow-x-auto max-w-full leading-relaxed border border-[#232730]">
            {(() => {
              const target =
                apiKeys.find((b) => b.id === expandedSnippetBotId) || apiKeys[0]
              const keyVal = target.raw_key || `${target.key_prefix}...`
              if (botSnippetLang === 'curl') {
                return `curl -X POST ${API_BASE_URL}/api/keys/chat/ \\\n  -H "Authorization: Api-Key ${keyVal}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"question": "Summarize the onboarding prerequisites"}'`
              }
              if (botSnippetLang === 'js') {
                return `const response = await fetch("${API_BASE_URL}/api/keys/chat/", {\n  method: "POST",\n  headers: {\n    "Authorization": "Api-Key ${keyVal}",\n    "Content-Type": "application/json"\n  },\n  body: JSON.stringify({ question: "Summarize the onboarding prerequisites" })\n});\nconst data = await response.json();`
              }
              return `import requests\n\nres = requests.post(\n    "${API_BASE_URL}/api/keys/chat/",\n    headers={"Authorization": "Api-Key ${keyVal}"},\n    json={"question": "Summarize the onboarding prerequisites"}\n)\nprint(res.json())`
            })()}
          </pre>
        </div>
      )}

      {/* Create Chatbot / API Key Modal */}
      {createBotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <form
            onSubmit={handleCreateChatbot}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] p-5 sm:p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Create Chatbot / API Key</h3>
              <button
                type="button"
                onClick={() => setCreateBotModalOpen(false)}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Chatbot Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g. HR Policy Assistant"
                value={newBotName}
                onChange={(e) => setNewBotName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">
                Select Knowledge Base Documents
              </label>
              <div className="max-h-36 overflow-y-auto space-y-1.5 p-2.5 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730]">
                {documents.length === 0 ? (
                  <p className="text-xs text-[#6B7280]">
                    No documents uploaded yet.
                  </p>
                ) : (
                  documents.map((d) => (
                    <label
                      key={d.id}
                      className="flex items-center gap-2.5 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={newBotDocs.includes(d.id)}
                        onChange={(e) => {
                          setNewBotDocs((prev) =>
                            e.target.checked
                              ? [...prev, d.id]
                              : prev.filter((id) => id !== d.id)
                          )
                        }}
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
              value={newBotPrompt}
              onChange={setNewBotPrompt}
              documentIds={newBotDocs}
              rows={4}
              required
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateBotModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs text-[#6B7280]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-medium"
              >
                Generate Chatbot & Key
              </button>
            </div>
          </form>
        </div>
      )}

      {/* One-Time API Key Reveal Modal */}
      {revealedSecretKey && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 text-[#D97706]">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-base font-bold">Save Your Secret API Key</h3>
            </div>
            <p className="text-xs text-[#6B7280] leading-relaxed">
              This is the only time your raw secret key will be displayed. Store
              it securely in your environment variables.
            </p>
            <div className="p-3 rounded-lg bg-[#0C0E12] text-emerald-400 font-mono text-xs break-all border border-[#232730]">
              {revealedSecretKey}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  copyText(revealedSecretKey, 'Secret API key copied!')
                }
                className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Key
              </button>
              <button
                type="button"
                onClick={() => setRevealedSecretKey(null)}
                className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#232730] text-xs font-medium"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Knowledge Base Modal */}
      {editingBotId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <form
            onSubmit={saveEditBotKnowledge}
            className="w-full max-w-lg rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">
                Update Chatbot Knowledge Base
              </h3>
              <button type="button" onClick={() => setEditingBotId(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#6B7280]">
              Add or remove documents anytime. Your existing{' '}
              <code className="font-mono">sk_live_</code> key and widget embed
              code remain unchanged.
            </p>
            <div className="max-h-44 overflow-y-auto space-y-2 p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730]">
              {documents.map((d) => (
                <label
                  key={d.id}
                  className="flex items-center gap-2.5 text-xs cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={editBotDocs.includes(d.id)}
                    onChange={(e) => {
                      setEditBotDocs((prev) =>
                        e.target.checked
                          ? [...prev, d.id]
                          : prev.filter((id) => id !== d.id)
                      )
                    }}
                    className="accent-[#2563EB]"
                  />
                  <span className="truncate">{d.title || d.file_name}</span>
                </label>
              ))}
            </div>
            <SystemPromptField
              label="System Prompt"
              value={editBotPrompt}
              onChange={setEditBotPrompt}
              documentIds={editBotDocs}
              rows={4}
              required
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingBotId(null)}
                className="px-4 py-2 rounded-lg text-xs text-[#6B7280]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-medium"
              >
                Save Knowledge Base
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
