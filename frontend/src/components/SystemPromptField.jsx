'use client'

import { useState } from 'react'
import toast from 'react-hot-toast'
import { Sparkles, Loader2 } from 'lucide-react'
import api from '../lib/api'

const DEFAULT_PLACEHOLDER =
  'Add your chatbot role (e.g. Shopping Assistant, Customer Support), your business name, and your raw idea — then click "Refine with AI"...'

export default function SystemPromptField({
  label = 'System Prompt',
  value,
  onChange,
  documentIds = [],
  rows = 4,
  required = true,
  placeholder = DEFAULT_PLACEHOLDER,
}) {
  const [refining, setRefining] = useState(false)

  const handleRefine = async () => {
    setRefining(true)
    try {
      const res = await api.post('/api/chatbot/refine_prompt/', {
        prompt: (value || '').trim(),
        document_ids: documentIds,
      })
      const refined = (res.data?.refined_prompt || '').trim()
      if (refined) {
        onChange(refined)
        toast.success('System prompt refined! You can edit it anytime.')
      } else {
        toast.error('Could not generate a refined prompt. Please try again.')
      }
    } catch (err) {
      toast.error(
        err.response?.data?.error || 'Failed to refine prompt with AI'
      )
    } finally {
      setRefining(false)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
        <label className="text-xs font-medium flex items-center gap-1">
          <span>{label}</span>
          {required && <span className="text-[#DC2626]">*</span>}
        </label>
        <button
          type="button"
          disabled={refining}
          onClick={handleRefine}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#2563EB]/10 hover:bg-[#2563EB]/20 text-[#2563EB] dark:text-[#60A5FA] text-[11px] font-semibold transition-colors disabled:opacity-60"
        >
          {refining ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Refining...
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              Refine with AI
            </>
          )}
        </button>
      </div>
      <textarea
        rows={rows}
        required={required}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F9FA] dark:bg-[#0C0E12] border border-[#E2E8F0] dark:border-[#232730] focus:outline-none focus:border-[#2563EB] text-xs leading-relaxed"
      />
      <p className="text-[11px] text-[#6B7280] mt-1">
        Required. Enter a rough idea and click{' '}
        <span className="font-medium text-[#2563EB] dark:text-[#60A5FA]">
          Refine with AI
        </span>
        , then edit as needed.
      </p>
    </div>
  )
}
