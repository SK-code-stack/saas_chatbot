'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Bot, MessageSquare, Database, Zap } from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { cachedGet } from '../../../lib/api'
import { useThemeStore } from '../../../store/themeStore'
import { useDashboardNav } from '../../../components/DashboardNavContext'

const FALLBACK_CHART = [
  { name: '00:00', messages: 0 },
  { name: '04:00', messages: 0 },
  { name: '08:00', messages: 0 },
  { name: '12:00', messages: 0 },
  { name: '16:00', messages: 0 },
  { name: '20:00', messages: 0 },
  { name: '23:59', messages: 0 },
]

export default function DashboardOverviewPage() {
  const { darkMode } = useThemeStore()
  const { navigateTab } = useDashboardNav()
  const [mounted, setMounted] = useState(false)
  const [overview, setOverview] = useState(null)
  const [documents, setDocuments] = useState([])
  const [sessions, setSessions] = useState([])
  const [subscription, setSubscription] = useState(null)

  useEffect(() => {
    setMounted(true)
    cachedGet('/api/chatbot/overview/').then(setOverview).catch(() => {})
    cachedGet('/api/documents/')
      .then((d) => setDocuments(Array.isArray(d) ? d : d.results || []))
      .catch(() => {})
    cachedGet('/api/chatbot/sessions/')
      .then((d) => setSessions(Array.isArray(d) ? d : d.results || []))
      .catch(() => {})
    cachedGet('/api/billing/subscription/', 5000)
      .then(setSubscription)
      .catch(() => {})
  }, [])

  const metrics = overview?.metrics || {}
  const activeBots = metrics.active_chatbots ?? 0
  const totalMessages = metrics.total_messages ?? 0
  const totalDocs = metrics.total_documents ?? documents.length
  const totalChunks =
    metrics.total_chunks ??
    documents.reduce((acc, d) => acc + (d.chunk_count || 0), 0)

  const reqUsed = subscription?.requests_this_month ?? 0
  const reqLimit = subscription?.plan?.max_requests_per_month ?? 100
  const quotaPct =
    reqLimit === -1
      ? 0
      : Math.min(100, Math.round((reqUsed / Math.max(1, reqLimit)) * 100))

  const chartData = overview?.message_volume?.length
    ? overview.message_volume.map((pt) => ({
        name: pt.time || pt.day || pt.label || '',
        messages: pt.messages ?? pt.count ?? 0,
      }))
    : FALLBACK_CHART

  return (
    <div className="space-y-6">
      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: 'Active Chatbots',
            value: activeBots,
            sub: 'Production API & widget keys',
            icon: Bot,
          },
          {
            label: 'Total Messages',
            value: totalMessages.toLocaleString(),
            sub: 'Across playground & public API',
            icon: MessageSquare,
          },
          {
            label: 'Indexed Documents',
            value: totalDocs,
            sub: `${totalChunks.toLocaleString()} semantic vector chunks`,
            icon: Database,
          },
          {
            label: 'Monthly Quota Used',
            value: `${quotaPct}%`,
            sub: `${reqUsed.toLocaleString()} / ${
              reqLimit === -1 ? '∞' : reqLimit.toLocaleString()
            } reqs`,
            icon: Zap,
          },
        ].map((stat) => {
          const Icon = stat.icon
          return (
            <div
              key={stat.label}
              className="p-5 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-[#6B7280]">
                  {stat.label}
                </span>
                <div className="w-8 h-8 rounded-lg bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-[#6B7280] mt-1">{stat.sub}</p>
            </div>
          )
        })}
      </div>

      {/* Main Chart + Secondary Activity */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 min-w-0 p-4 sm:p-6 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <div className="min-w-0">
              <h2 className="text-base font-semibold">
                RAG Chat Volume & Grounded Citations
              </h2>
              <p className="text-xs text-[#6B7280]">
                Completions across widget embeds, playground, and REST API keys
              </p>
            </div>
            <span className="self-start sm:self-auto shrink-0 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-500/10 text-[#059669]">
              pgvector HNSW Active
            </span>
          </div>
          <div className="h-72 w-full">
            {mounted && (
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="msgGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={darkMode ? '#232730' : '#E2E8F0'}
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: '#6B7280' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#6B7280' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: darkMode ? '#14171D' : '#FFFFFF',
                    borderColor: darkMode ? '#232730' : '#E2E8F0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="messages"
                  stroke="#2563EB"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#msgGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 min-w-0 space-y-6">
          <div className="p-5 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold">Knowledge Base Files</h3>
              <button
                type="button"
                onClick={() => navigateTab('/documents')}
                className="text-xs text-[#2563EB] hover:underline"
              >
                View all
              </button>
            </div>
            <div className="space-y-3">
              {documents.length === 0 ? (
                <p className="text-xs text-[#6B7280]">
                  No documents uploaded yet.
                </p>
              ) : (
                documents.slice(0, 3).map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between gap-2 text-xs p-2.5 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12]"
                  >
                    <div className="truncate font-medium">
                      {doc.title || doc.file_name}
                    </div>
                    <span className="font-mono text-[#6B7280] shrink-0">
                      {doc.chunk_count || 0} chunks
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="p-5 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold">Recent Chat Sessions</h3>
              <button
                type="button"
                onClick={() => navigateTab('/chat')}
                className="text-xs text-[#2563EB] hover:underline"
              >
                Open logs
              </button>
            </div>
            <div className="space-y-3">
              {sessions.length === 0 ? (
                <p className="text-xs text-[#6B7280]">No chat sessions yet.</p>
              ) : (
                sessions.slice(0, 3).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => navigateTab('/chat')}
                    className="block w-full text-left p-2.5 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] hover:border-[#2563EB] border border-transparent transition-colors"
                  >
                    <div className="text-xs font-medium truncate">{s.title}</div>
                    <div className="text-[11px] text-[#6B7280] mt-0.5">
                      {(s.document_ids || []).length} linked docs
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
