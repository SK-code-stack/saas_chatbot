'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import {
  ArrowRight,
  Upload,
  Plus,
  Search,
  FileText,
  CheckCircle2,
  Clock,
  Trash2,
  AlertCircle,
} from 'lucide-react'
import api, { cachedGet, invalidateCache } from '../../../lib/api'
import OvalSkeletonLoader from '../../../components/OvalSkeletonLoader'
import { useDashboardNav } from '../../../components/DashboardNavContext'

export default function DocumentsPage() {
  const { navigateTab } = useDashboardNav()
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [docSearch, setDocSearch] = useState('')
  const [isDragging, setIsDragging] = useState(false)

  const fetchDocuments = async (force = false) => {
    try {
      if (force) invalidateCache('/api/documents/')
      const data = await cachedGet('/api/documents/')
      setDocuments(Array.isArray(data) ? data : data.results || [])
    } catch {
      toast.error('Failed to load documents')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDocuments()
  }, [])

  const handleUploadFiles = async (fileList) => {
    const files = Array.from(fileList || [])
    if (!files.length) return
    setUploading(true)
    for (const file of files) {
      const formData = new FormData()
      formData.append('file', file)
      try {
        await api.post('/api/documents/upload/', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        toast.success(`Uploaded & indexed ${file.name}`)
      } catch (err) {
        toast.error(
          err.response?.data?.error || `Failed to upload ${file.name}`
        )
      }
    }
    setUploading(false)
    fetchDocuments(true)
  }

  const handleDelete = async (id) => {
    const previousDocs = documents
    // Optimistic delete so UI responds in 0ms
    setDocuments((prev) => prev.filter((d) => d.id !== id))
    invalidateCache('/api/documents/')
    toast.success('Document removed from Knowledge Base.')

    try {
      await api.delete(`/api/documents/${id}/`)
    } catch {
      setDocuments(previousDocs)
      toast.error('Failed to delete document')
    }
  }

  const filteredDocs = documents.filter((d) =>
    (d.title || d.file_name || '')
      .toLowerCase()
      .includes(docSearch.toLowerCase())
  )

  return (
    <div className="space-y-6">
      {/* Step 1 Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730]">
        <div>
          <span className="text-xs font-semibold text-[#2563EB]">
            STEP 1 OF 3 · KNOWLEDGE BASE
          </span>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-0.5">
            Upload your documents here, then assign them to any new or existing
            chatbot without recreating API keys.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigateTab('/chatbots')}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium shrink-0"
        >
          Next: Select Docs in Chatbot
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setIsDragging(false)
          handleUploadFiles(e.dataTransfer.files)
        }}
        className={`p-8 rounded-xl border-2 border-dashed text-center transition-colors ${
          isDragging
            ? 'border-[#2563EB] bg-[#2563EB]/5'
            : 'border-[#E2E8F0] dark:border-[#232730] bg-white dark:bg-[#14171D]'
        }`}
      >
        <div className="w-11 h-11 rounded-xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center mx-auto mb-3">
          <Upload className="w-5 h-5" />
        </div>
        <h3 className="text-sm font-semibold">
          {uploading
            ? 'Uploading, chunking, and embedding vectors...'
            : 'Drag & drop files to vectorize into your Knowledge Base'}
        </h3>
        <p className="text-xs text-[#6B7280] mt-1 mb-4">
          Supports PDF, DOCX, XLSX, and TXT
        </p>
        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium cursor-pointer">
          <Plus className="w-4 h-4" />
          {uploading ? 'Processing...' : 'Choose Files'}
          <input
            type="file"
            multiple
            disabled={uploading}
            accept=".pdf,.docx,.xlsx,.txt"
            className="hidden"
            onChange={(e) => handleUploadFiles(e.target.files)}
          />
        </label>
      </div>

      {/* Documents Table */}
      <div className="rounded-xl bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#232730] shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#E2E8F0] dark:border-[#232730] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">
            Indexed Documents ({filteredDocs.length})
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Filter documents..."
              value={docSearch}
              onChange={(e) => setDocSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto w-full">
          <table className="w-full min-w-[640px] text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] dark:border-[#232730] text-xs text-[#6B7280] bg-[#F8F9FA] dark:bg-[#0C0E12]">
                <th className="py-3 px-4 font-medium">Title</th>
                <th className="py-3 px-4 font-medium">Type</th>
                <th className="py-3 px-4 font-medium">Pages</th>
                <th className="py-3 px-4 font-medium">Chunks</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Uploaded</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#232730] text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-0">
                    <OvalSkeletonLoader variant="table" fullScreen={false} />
                  </td>
                </tr>
              ) : filteredDocs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#6B7280]">
                    No documents found. Upload a file above to get started.
                  </td>
                </tr>
              ) : (
                filteredDocs.map((doc) => (
                  <tr
                    key={doc.id}
                    className="hover:bg-[#F8F9FA] dark:hover:bg-[#0C0E12]/60"
                  >
                    <td className="py-3.5 px-4 font-medium flex items-center gap-2.5">
                      <FileText className="w-4 h-4 text-[#2563EB] shrink-0" />
                      <span className="truncate max-w-xs">
                        {doc.title || doc.file_name}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded font-mono text-[11px] uppercase bg-slate-100 dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730]">
                        {doc.file_type || 'FILE'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#6B7280]">
                      {doc.page_count ?? 0}
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      {doc.chunk_count ?? 0}
                    </td>
                    <td className="py-3.5 px-4">
                      {doc.status === 'completed' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-[#059669] font-medium">
                          <CheckCircle2 className="w-3 h-3" />
                          Completed
                        </span>
                      ) : doc.status === 'failed' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/10 text-[#DC2626] font-medium">
                          <AlertCircle className="w-3 h-3" />
                          Failed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 text-[#D97706] font-medium capitalize">
                          <Clock className="w-3 h-3 animate-spin" />
                          {doc.status}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-[#6B7280]">
                      {doc.uploaded_at
                        ? new Date(doc.uploaded_at).toLocaleDateString()
                        : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => navigateTab('/chatbots')}
                        className="px-2.5 py-1 rounded-md border border-[#E2E8F0] dark:border-[#232730] hover:border-[#2563EB] text-[11px] font-medium"
                      >
                        Bind to Bot
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(doc.id)}
                        className="p-1.5 rounded-md text-[#6B7280] hover:text-[#DC2626]"
                        aria-label="Delete document"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
