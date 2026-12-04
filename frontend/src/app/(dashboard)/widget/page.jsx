'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import toast from 'react-hot-toast'
import { Copy, Send, X, Save, Upload, Trash2, Loader2 } from 'lucide-react'
import api, { API_BASE_URL, cachedGet, invalidateCache } from '../../../lib/api'
import SystemPromptField from '../../../components/SystemPromptField'

const DEFAULT_EMOJIS = ['🤖', '💬', '⚡', '💼', '🛡️', '📚']
const CUSTOM_ICONS_STORAGE_KEY = 'chattiai_custom_widget_icons'

function readStoredCustomIcons() {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(CUSTOM_ICONS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeStoredCustomIcons(icons) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(CUSTOM_ICONS_STORAGE_KEY, JSON.stringify(icons))
  } catch {}
}

const DEFAULT_CFG = {
  bot_name: 'AI Assistant',
  welcome_message: 'Hi! How can I help you today?',
  light_primary_color: '#2563EB',
  light_secondary_color: '#F8FAFC',
  dark_primary_color: '#3B82F6',
  dark_secondary_color: '#14171D',
  force_dark_mode: false,
  allow_user_toggle: true,
  icon_url: null,
  show_icon_bg: false,
  icon_emoji: '🤖',
  position: 'bottom-right',
  system_prompt: '',
}

function WidgetStudioInner() {
  const searchParams = useSearchParams()
  const botParam =
    searchParams.get('bot') ||
    (typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('bot')
      : null)

  const [bots, setBots] = useState([])
  const [selectedBotId, setSelectedBotId] = useState('')
  const [cfg, setCfg] = useState(DEFAULT_CFG)
  const [saving, setSaving] = useState(false)
  const [customIcons, setCustomIcons] = useState([])
  const [uploadingIcon, setUploadingIcon] = useState(false)

  const [widgetTab, setWidgetTab] = useState('branding')
  const [widgetPreviewDark, setWidgetPreviewDark] = useState(false)
  const [widgetChatOpen, setWidgetChatOpen] = useState(true)
  const [widgetInput, setWidgetInput] = useState('')
  const [widgetMessages, setWidgetMessages] = useState([
    { role: 'assistant', text: DEFAULT_CFG.welcome_message },
  ])

  useEffect(() => {
    cachedGet('/api/keys/list_keys/')
      .then((data) => {
        const list = Array.isArray(data) ? data : data.results || []
        setBots(list)
        if (list.length > 0) {
          const initial =
            list.find((b) => String(b.id) === String(botParam)) || list[0]
          setSelectedBotId(String(initial.id))
        }
      })
      .catch(() => toast.error('Failed to load chatbots'))
  }, [botParam])

  useEffect(() => {
    setCustomIcons(readStoredCustomIcons())
  }, [])

  useEffect(() => {
    if (!selectedBotId) return
    cachedGet(`/api/keys/${selectedBotId}/widget-config/`)
      .then((data) => {
        const merged = { ...DEFAULT_CFG, ...data }
        setCfg(merged)
        setWidgetMessages([
          { role: 'assistant', text: merged.welcome_message },
        ])
        if (merged.icon_url) {
          setCustomIcons((prev) => {
            if (prev.includes(merged.icon_url)) return prev
            const next = [merged.icon_url, ...prev]
            writeStoredCustomIcons(next)
            return next
          })
        }
      })
      .catch(() => {})
  }, [selectedBotId])

  const handleUploadIcon = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !selectedBotId) return
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Icon must be under 2 MB')
      return
    }
    setUploadingIcon(true)
    try {
      const formData = new FormData()
      formData.append('icon', file)
      const res = await api.post(
        `/api/keys/${selectedBotId}/widget-icon/`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      )
      const uploadedUrl = res.data?.icon_url
      if (uploadedUrl) {
        setCustomIcons((prev) => {
          const next = prev.includes(uploadedUrl)
            ? prev
            : [uploadedUrl, ...prev]
          writeStoredCustomIcons(next)
          return next
        })
        setCfg((c) => ({ ...c, icon_url: uploadedUrl }))
        invalidateCache(`/api/keys/${selectedBotId}/widget-config/`)
        toast.success('Custom icon uploaded and selected!')
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to upload custom icon')
    } finally {
      setUploadingIcon(false)
    }
  }

  const handleDeleteCustomIcon = (url) => {
    setCustomIcons((prev) => {
      const next = prev.filter((item) => item !== url)
      writeStoredCustomIcons(next)
      return next
    })
    setCfg((c) => (c.icon_url === url ? { ...c, icon_url: null } : c))
    toast.success('Custom icon removed')
  }

  const selectedBot = bots.find((b) => String(b.id) === String(selectedBotId))

  const handleSaveConfig = async () => {
    if (!selectedBotId) return
    if (!(cfg.system_prompt || '').trim()) {
      setWidgetTab('behavior')
      toast.error('System prompt is required so your chatbot behaves accurately.')
      return
    }
    setSaving(true)
    try {
      await api.put(`/api/keys/${selectedBotId}/widget-config/`, {
        ...cfg,
        system_prompt: cfg.system_prompt.trim(),
      })
      invalidateCache(`/api/keys/${selectedBotId}/widget-config/`)
      toast.success('Widget configuration published!')
    } catch {
      toast.error('Failed to save widget configuration')
    } finally {
      setSaving(false)
    }
  }

  const scriptTag = selectedBot
    ? `<script src="${API_BASE_URL}/widget.js" data-key-id="${selectedBot.id}" data-api-url="${API_BASE_URL}" async></script>`
    : ''

  const copyText = (text, label) => {
    if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {})
    toast.success(label)
  }

  const isPreviewDark = cfg.force_dark_mode || widgetPreviewDark
  const activePrimary = isPreviewDark
    ? cfg.dark_primary_color
    : cfg.light_primary_color
  const activeSecondary = isPreviewDark
    ? cfg.dark_secondary_color
    : cfg.light_secondary_color

  return (
    <div className="space-y-6">
      {/* Top Chatbot Selector Bar */}
      <div className="p-4 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-[#2563EB]">
            STEP 3 OF 3 · PER-CHATBOT WIDGET CUSTOMIZER
          </span>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Select any chatbot from your workspace to customize its unique
            theme, colors, and embed script independently.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
          <label className="text-xs font-medium text-[#6B7280] shrink-0">
            Active Chatbot:
          </label>
          <select
            value={selectedBotId}
            onChange={(e) => setSelectedBotId(e.target.value)}
            className="w-full sm:w-auto min-w-0 px-3.5 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm font-medium focus:outline-none focus:border-[#2563EB]"
          >
            {bots.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({(b.document_ids || []).length} docs)
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left Configuration Panel */}
        <div className="lg:col-span-6 min-w-0 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] shadow-sm overflow-hidden flex flex-col justify-between">
          <div>
            <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-[#E2E8F0] dark:border-[#232730] text-xs font-medium">
              {[
                { id: 'branding', label: 'Branding' },
                { id: 'colors', label: 'Colors & Theme' },
                { id: 'behavior', label: 'Behavior' },
                { id: 'embed', label: 'Embed Code' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setWidgetTab(t.id)}
                  className={`py-3 text-center border-b-2 transition-colors ${
                    widgetTab === t.id
                      ? 'border-[#2563EB] text-[#2563EB] font-semibold'
                      : 'border-transparent text-[#6B7280]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="p-4 sm:p-6 space-y-5">
              {widgetTab === 'branding' && (
                <>
                  <div>
                    <label className="block text-xs font-medium mb-1.5">
                      Widget Display Name
                    </label>
                    <input
                      type="text"
                      value={cfg.bot_name}
                      onChange={(e) =>
                        setCfg((c) => ({ ...c, bot_name: e.target.value }))
                      }
                      className="w-full px-3.5 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1.5">
                      Welcome Message
                    </label>
                    <textarea
                      rows={3}
                      value={cfg.welcome_message}
                      onChange={(e) => {
                        const val = e.target.value
                        setCfg((c) => ({ ...c, welcome_message: val }))
                        setWidgetMessages([{ role: 'assistant', text: val }])
                      }}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-sm"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label className="block text-xs font-medium">
                        Launcher Avatar &amp; Custom Icon
                      </label>
                      <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#2563EB]/10 hover:bg-[#2563EB]/20 text-[#2563EB] dark:text-[#60A5FA] text-[11px] font-semibold cursor-pointer transition-colors">
                        {uploadingIcon ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <Upload className="w-3.5 h-3.5" />
                            Upload Your Icon
                          </>
                        )}
                        <input
                          type="file"
                          disabled={uploadingIcon || !selectedBotId}
                          accept=".png,.jpg,.jpeg,.gif,.webp,.svg"
                          onChange={handleUploadIcon}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {DEFAULT_EMOJIS.map((em) => {
                        const isSelected = !cfg.icon_url && cfg.icon_emoji === em
                        return (
                          <button
                            key={em}
                            type="button"
                            onClick={() =>
                              setCfg((c) => ({
                                ...c,
                                icon_emoji: em,
                                icon_url: null,
                              }))
                            }
                            className={`w-10 h-10 rounded-lg text-lg border flex items-center justify-center transition-colors ${
                              isSelected
                                ? 'border-[#2563EB] bg-[#2563EB]/10 ring-1 ring-[#2563EB]'
                                : 'border-[#E2E8F0] dark:border-[#232730] hover:border-[#2563EB]/50'
                            }`}
                          >
                            {em}
                          </button>
                        )
                      })}

                      {customIcons.map((url) => {
                        const isSelected = cfg.icon_url === url
                        return (
                          <div key={url} className="relative group">
                            <button
                              type="button"
                              onClick={() =>
                                setCfg((c) => ({ ...c, icon_url: url }))
                              }
                              className={`w-10 h-10 rounded-lg border overflow-hidden flex items-center justify-center p-1 transition-colors ${
                                isSelected
                                  ? 'border-[#2563EB] bg-[#2563EB]/10 ring-1 ring-[#2563EB]'
                                  : 'border-[#E2E8F0] dark:border-[#232730] hover:border-[#2563EB]/50'
                              }`}
                              title="Select custom icon"
                            >
                              <img
                                src={url}
                                alt="Custom bot icon"
                                className="w-full h-full object-cover rounded"
                              />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleDeleteCustomIcon(url)
                              }}
                              title="Delete custom icon"
                              aria-label="Delete custom icon"
                              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white flex items-center justify-center shadow opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                            >
                              <Trash2 className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        )
                      })}
                    </div>
                    <p className="text-[11px] text-[#6B7280] mt-1.5">
                      Choose a default emoji or upload your own PNG, JPG, SVG, or WebP icon (max 2 MB). Hover a custom icon to delete it.
                    </p>

                    {cfg.icon_url && (
                      <label className="mt-3 p-3 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] flex items-center justify-between gap-3 text-xs cursor-pointer">
                        <div>
                          <span className="font-medium block">
                            Show Circle Background Behind Icon
                          </span>
                          <span className="text-[11px] text-[#6B7280]">
                            When enabled, clips the icon inside the colored circle. When unchecked, shows the icon cleanly without a background circle.
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={!!cfg.show_icon_bg}
                          onChange={(e) =>
                            setCfg((c) => ({
                              ...c,
                              show_icon_bg: e.target.checked,
                            }))
                          }
                          className="rounded accent-[#2563EB] w-4 h-4 shrink-0"
                        />
                      </label>
                    )}
                  </div>
                </>
              )}

              {widgetTab === 'colors' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2.5">
                      Light Mode Colors
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium mb-1.5">
                          Primary Color
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={cfg.light_primary_color}
                            onChange={(e) =>
                              setCfg((c) => ({
                                ...c,
                                light_primary_color: e.target.value,
                              }))
                            }
                            className="w-9 h-9 rounded cursor-pointer border-0"
                          />
                          <span className="font-mono text-xs">
                            {cfg.light_primary_color}
                          </span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1.5">
                          Background Color
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={cfg.light_secondary_color}
                            onChange={(e) =>
                              setCfg((c) => ({
                                ...c,
                                light_secondary_color: e.target.value,
                              }))
                            }
                            className="w-9 h-9 rounded cursor-pointer border-0"
                          />
                          <span className="font-mono text-xs">
                            {cfg.light_secondary_color}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#232730]">
                    <label className="flex items-center justify-between text-xs font-medium cursor-pointer">
                      <div>
                        <span className="block font-semibold">Add Dark Mode</span>
                        <span className="text-[11px] text-[#6B7280] font-normal">
                          Automatically matches your target website&apos;s light/dark theme
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={cfg.allow_user_toggle || cfg.force_dark_mode}
                        onChange={(e) => {
                          const enabled = e.target.checked
                          setCfg((c) => ({
                            ...c,
                            allow_user_toggle: enabled,
                            force_dark_mode: enabled ? c.force_dark_mode : false,
                          }))
                          if (!enabled) setWidgetPreviewDark(false)
                        }}
                        className="rounded accent-[#2563EB] w-4 h-4"
                      />
                    </label>

                    {(cfg.allow_user_toggle || cfg.force_dark_mode) && (
                      <div className="mt-4 p-3.5 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-medium mb-1.5">
                              Dark Mode Primary
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={cfg.dark_primary_color}
                                onChange={(e) =>
                                  setCfg((c) => ({
                                    ...c,
                                    dark_primary_color: e.target.value,
                                  }))
                                }
                                className="w-9 h-9 rounded cursor-pointer border-0"
                              />
                              <span className="font-mono text-xs">
                                {cfg.dark_primary_color}
                              </span>
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-medium mb-1.5">
                              Dark Mode Background
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={cfg.dark_secondary_color}
                                onChange={(e) =>
                                  setCfg((c) => ({
                                    ...c,
                                    dark_secondary_color: e.target.value,
                                  }))
                                }
                                className="w-9 h-9 rounded cursor-pointer border-0"
                              />
                              <span className="font-mono text-xs">
                                {cfg.dark_secondary_color}
                              </span>
                            </div>
                          </div>
                        </div>

                        <label className="flex items-center justify-between text-xs font-medium pt-2 border-t border-[#E2E8F0] dark:border-[#232730] cursor-pointer">
                          <span className="text-[#6B7280]">
                            Force Dark Mode (ignore website theme)
                          </span>
                          <input
                            type="checkbox"
                            checked={cfg.force_dark_mode}
                            onChange={(e) =>
                              setCfg((c) => ({
                                ...c,
                                force_dark_mode: e.target.checked,
                              }))
                            }
                            className="rounded accent-[#2563EB]"
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1.5">
                      Screen Position
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {['bottom-right', 'bottom-left'].map((pos) => (
                        <button
                          key={pos}
                          type="button"
                          onClick={() =>
                            setCfg((c) => ({ ...c, position: pos }))
                          }
                          className={`py-2 px-3 rounded-lg border text-xs font-medium capitalize ${
                            cfg.position === pos
                              ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#2563EB]'
                              : 'border-[#E2E8F0] dark:border-[#232730]'
                          }`}
                        >
                          {pos.replace('-', ' ')}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {widgetTab === 'behavior' && (
                <div className="space-y-4">
                  <SystemPromptField
                    label={`System Prompt for ${selectedBot?.name || 'Chatbot'}`}
                    value={cfg.system_prompt || ''}
                    onChange={(val) =>
                      setCfg((c) => ({ ...c, system_prompt: val }))
                    }
                    documentIds={selectedBot?.document_ids || []}
                    rows={5}
                    required
                  />
                  <p className="text-xs text-[#6B7280]">
                    Grounded against {(selectedBot?.document_ids || []).length}{' '}
                    linked Knowledge Base document(s).
                  </p>
                </div>
              )}

              {widgetTab === 'embed' && (
                <div className="space-y-4">
                  <p className="text-xs text-[#6B7280]">
                    Paste this 1-line snippet before the closing{' '}
                    <code className="font-mono">&lt;/body&gt;</code> tag on your
                    website:
                  </p>
                  <pre className="p-3.5 rounded-lg bg-[#0C0E12] text-slate-200 font-mono text-xs overflow-x-auto border border-[#232730]">
                    {scriptTag || 'Create an API key first to generate an embed tag.'}
                  </pre>
                  {scriptTag && (
                    <button
                      type="button"
                      onClick={() =>
                        copyText(scriptTag, 'Embed <script> tag copied!')
                      }
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy &lt;script&gt; Tag
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="p-4 border-t border-[#E2E8F0] dark:border-[#232730] bg-[#F8F9FA] dark:bg-[#0C0E12] flex items-center justify-between">
            <span className="text-xs text-[#6B7280]">
              {selectedBot ? `Editing ${selectedBot.name}` : 'No chatbot selected'}
            </span>
            <button
              type="button"
              disabled={!selectedBotId || saving}
              onClick={handleSaveConfig}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-xs font-medium"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Publishing...' : 'Publish Changes'}
            </button>
          </div>
        </div>

        {/* Right Live Interactive Preview */}
        <div className="lg:col-span-6 min-w-0 rounded-xl border border-[#E2E8F0] dark:border-[#232730] bg-[#F1F5F9] dark:bg-[#090B0E] p-4 sm:p-5 flex flex-col justify-between min-h-[440px] sm:min-h-[500px] relative overflow-hidden">
          <div className="flex items-center justify-between z-10">
            <span className="text-xs font-medium text-[#6B7280]">
              Live Preview · {selectedBot?.name || 'Widget'}
            </span>
            {cfg.allow_user_toggle && !cfg.force_dark_mode && (
              <button
                type="button"
                onClick={() => setWidgetPreviewDark(!widgetPreviewDark)}
                className="px-2.5 py-1 rounded-md bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] text-xs font-medium"
              >
                Preview: {isPreviewDark ? 'Dark' : 'Light'}
              </button>
            )}
          </div>

          <div
            className={`mt-6 flex flex-col ${
              cfg.position === 'bottom-left' ? 'items-start' : 'items-end'
            }`}
          >
            {widgetChatOpen && (
              <div
                style={{ backgroundColor: activeSecondary }}
                className={`w-full max-w-sm rounded-2xl shadow-xl border overflow-hidden mb-3 ${
                  isPreviewDark
                    ? 'border-slate-800 text-slate-100'
                    : 'border-slate-200 text-slate-900'
                }`}
              >
                <div
                  style={{ backgroundColor: activePrimary }}
                  className="px-4 py-3.5 text-white flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    {cfg.icon_url ? (
                      <img
                        src={cfg.icon_url}
                        alt={cfg.bot_name}
                        className="w-7 h-7 rounded-full object-cover bg-white/15 shrink-0"
                      />
                    ) : (
                      <span className="text-lg">{cfg.icon_emoji}</span>
                    )}
                    <div>
                      <div className="text-sm font-semibold leading-tight">
                        {cfg.bot_name}
                      </div>
                      <div className="text-[11px] opacity-85">
                        Grounded in {(selectedBot?.document_ids || []).length}{' '}
                        docs
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWidgetChatOpen(false)}
                    className="opacity-80 hover:opacity-100"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 space-y-3 h-60 overflow-y-auto text-xs">
                  {widgetMessages.map((m, i) => (
                    <div
                      key={i}
                      className={`flex ${
                        m.role === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        style={
                          m.role === 'user'
                            ? { backgroundColor: activePrimary, color: '#fff' }
                            : undefined
                        }
                        className={`px-3.5 py-2.5 rounded-xl max-w-[82%] leading-relaxed ${
                          m.role === 'user'
                            ? ''
                            : isPreviewDark
                            ? 'bg-slate-800 text-slate-100'
                            : 'bg-white border border-slate-200 text-slate-800'
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!widgetInput.trim()) return
                    const q = widgetInput.trim()
                    setWidgetInput('')
                    setWidgetMessages((prev) => [
                      ...prev,
                      { role: 'user', text: q },
                      {
                        role: 'assistant',
                        text: `Preview response for "${q}". Live visitors will receive RAG answers from ${
                          selectedBot?.name || 'your chatbot'
                        }.`,
                      },
                    ])
                  }}
                  className={`p-2.5 border-t flex gap-2 ${
                    isPreviewDark ? 'border-slate-800' : 'border-slate-200'
                  }`}
                >
                  <input
                    type="text"
                    value={widgetInput}
                    onChange={(e) => setWidgetInput(e.target.value)}
                    placeholder="Ask a question..."
                    className={`flex-1 px-3 py-1.5 rounded-lg text-xs focus:outline-none ${
                      isPreviewDark
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-900'
                    }`}
                  />
                  <button
                    type="submit"
                    style={{ backgroundColor: activePrimary }}
                    className="p-2 rounded-lg text-white"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            )}

            <button
              type="button"
              onClick={() => setWidgetChatOpen(!widgetChatOpen)}
              style={
                cfg.icon_url && !cfg.show_icon_bg
                  ? { backgroundColor: 'transparent' }
                  : { backgroundColor: activePrimary }
              }
              className={`w-12 h-12 flex items-center justify-center hover:scale-105 transition-transform ${
                cfg.icon_url
                  ? cfg.show_icon_bg
                    ? 'rounded-full shadow-lg overflow-hidden p-0'
                    : 'bg-transparent overflow-visible p-0'
                  : 'rounded-full text-white shadow-lg text-xl'
              }`}
            >
              {cfg.icon_url ? (
                <img
                  src={cfg.icon_url}
                  alt={cfg.bot_name}
                  className={
                    cfg.show_icon_bg
                      ? 'w-full h-full object-cover rounded-full'
                      : 'w-12 h-12 object-contain'
                  }
                />
              ) : (
                cfg.icon_emoji
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function WidgetStudioPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#6B7280]">Loading Widget Studio...</div>}>
      <WidgetStudioInner />
    </Suspense>
  )
}
