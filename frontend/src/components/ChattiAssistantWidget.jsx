'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Send, X } from 'lucide-react'
import InteractiveRobot3D from './InteractiveRobot3D'
import { useThemeStore } from '../store/themeStore'
import { API_BASE_URL } from '../lib/api'

const ASSISTANT_KEY_ID =
  process.env.NEXT_PUBLIC_CHATTI_ASSISTANT_KEY_ID || '16'

const WELCOME_MSG =
  'Hi! I am Chatti Assistant. Ask me anything about ChattiAI, where to find features in your dashboard, or how to integrate your chatbot!'

const QUICK_PROMPTS = [
  'How do I embed my chatbot?',
  'Where is Widget Studio?',
  'Free plan limits?',
]

export default function ChattiAssistantWidget() {
  const pathname = usePathname()
  const darkMode = useThemeStore((s) => s.darkMode)
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [sessionId, setSessionId] = useState(null)
  const [messages, setMessages] = useState([
    { role: 'assistant', content: WELCOME_MSG },
  ])
  // Flight states: 'visible' | 'flying-away' | 'hidden-below'
  const [flightState, setFlightState] = useState('visible')
  const [instantReset, setInstantReset] = useState(false)
  const flightStateRef = useRef('visible')
  const resetTimerRef = useRef(null)
  const endRef = useRef(null)

  // Dragging state (null = default bottom-right; { x, y } = custom viewport coords)
  const [dragPos, setDragPos] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const buttonRef = useRef(null)
  const dragMetaRef = useRef({
    active: false,
    didDrag: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    btnW: 96,
    btnH: 118,
  })

  useEffect(() => {
    if (typeof window === 'undefined') return
    const clampToViewport = () => {
      setDragPos((prev) => {
        if (!prev) return prev
        const rect = buttonRef.current?.getBoundingClientRect()
        const w = rect?.width || 96
        const h = rect?.height || 118
        const maxX = Math.max(8, window.innerWidth - w - 8)
        const maxY = Math.max(72, window.innerHeight - h - 8)
        return {
          x: Math.min(Math.max(8, prev.x), maxX),
          y: Math.min(Math.max(72, prev.y), maxY),
        }
      })
    }
    window.addEventListener('resize', clampToViewport, { passive: true })
    return () => window.removeEventListener('resize', clampToViewport)
  }, [])

  const handlePointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return
    const el = buttonRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    dragMetaRef.current = {
      active: true,
      didDrag: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
      btnW: rect.width,
      btnH: rect.height,
    }

    const onPointerMove = (moveEvent) => {
      const m = dragMetaRef.current
      if (!m.active) return
      const dx = moveEvent.clientX - m.startX
      const dy = moveEvent.clientY - m.startY
      if (!m.didDrag && Math.hypot(dx, dy) > 6) {
        m.didDrag = true
        setIsDragging(true)
      }
      if (m.didDrag) {
        const maxX = Math.max(8, window.innerWidth - m.btnW - 8)
        const maxY = Math.max(72, window.innerHeight - m.btnH - 8)
        const nextX = Math.min(Math.max(8, m.origX + dx), maxX)
        const nextY = Math.min(Math.max(72, m.origY + dy), maxY)
        setDragPos({ x: nextX, y: nextY })
      }
    }

    const onPointerUp = () => {
      const m = dragMetaRef.current
      m.active = false
      setIsDragging(false)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
    }

    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
  }

  const handleLauncherClick = () => {
    if (dragMetaRef.current.didDrag) {
      dragMetaRef.current.didDrag = false
      return
    }
    setIsOpen((prev) => !prev)
  }

  const getChatWindowStyle = () => {
    if (!dragPos || typeof window === 'undefined') return undefined
    const vw = window.innerWidth
    const vh = window.innerHeight
    const chatW = Math.min(350, vw - 32)
    const chatH = Math.min(470, vh - 128)
    const btnW = dragMetaRef.current.btnW || 96
    const btnH = dragMetaRef.current.btnH || 118

    // Center/align near robot horizontally, clamped inside viewport
    let left = dragPos.x + btnW - chatW
    left = Math.min(Math.max(16, left), Math.max(16, vw - chatW - 16))

    // Prefer opening above the robot; open below if not enough room above
    let top = dragPos.y - chatH - 10
    if (top < 74) {
      top = dragPos.y + btnH + 10
    }
    top = Math.min(Math.max(74, top), Math.max(74, vh - chatH - 16))

    return { left: `${left}px`, top: `${top}px`, right: 'auto', bottom: 'auto' }
  }

  const updateFlightState = (next, instant = false) => {
    flightStateRef.current = next
    setInstantReset(instant)
    setFlightState(next)
  }

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (pathname !== '/') {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
      updateFlightState('visible', false)
      return
    }

    const evaluateHeroOverlap = (isInitial = false) => {
      if (isOpen) {
        updateFlightState('visible', false)
        return
      }
      const heroEl = document.getElementById('hero-robot-anchor')
      if (!heroEl) {
        updateFlightState('visible', false)
        return
      }

      const rect = heroEl.getBoundingClientRect()
      const vh = window.innerHeight || 800
      // Big hero robot is visibly occupying the screen
      const heroOnScreen = rect.top < vh - 60 && rect.bottom > 100

      if (heroOnScreen) {
        if (isInitial) {
          // Desktop initial load: big hero robot already visible -> stage small bot below screen
          updateFlightState('hidden-below', true)
        } else if (flightStateRef.current === 'visible') {
          // User scrolled into the big hero robot -> raise hand & blast upward off screen!
          updateFlightState('flying-away', false)
          if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
          resetTimerRef.current = setTimeout(() => {
            if (flightStateRef.current === 'flying-away') {
              // Quietly stage below bottom edge while invisible so it enters from below next
              updateFlightState('hidden-below', true)
            }
          }, 750)
        }
      } else {
        // Big hero robot is off-screen (above or below) -> fly into bottom-right from below
        if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
        if (flightStateRef.current !== 'visible') {
          // Ensure we enter from below if coming from flying-away
          if (flightStateRef.current === 'flying-away') {
            updateFlightState('hidden-below', true)
            requestAnimationFrame(() => {
              requestAnimationFrame(() => updateFlightState('visible', false))
            })
          } else {
            updateFlightState('visible', false)
          }
        }
      }
    }

    // Run once on mount (after hero mounts) and on scroll/resize
    const initTimer = setTimeout(() => evaluateHeroOverlap(true), 40)
    const onScrollOrResize = () => evaluateHeroOverlap(false)

    window.addEventListener('scroll', onScrollOrResize, { passive: true })
    window.addEventListener('resize', onScrollOrResize, { passive: true })

    return () => {
      clearTimeout(initTimer)
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
      window.removeEventListener('scroll', onScrollOrResize)
      window.removeEventListener('resize', onScrollOrResize)
    }
  }, [pathname, isOpen])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('chatti_assistant_session_id')
      if (saved) setSessionId(saved)
    }
  }, [])

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, sending, isOpen])

  const sendQuestion = async (text) => {
    const q = (text || '').trim()
    if (!q || sending) return
    setInput('')
    setSending(true)
    setMessages((prev) => [...prev, { role: 'user', content: q }])

    try {
      const res = await fetch(`${API_BASE_URL}/api/keys/chat/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Api-Key ${ASSISTANT_KEY_ID}`,
        },
        body: JSON.stringify({
          question: q,
          session_id: sessionId || undefined,
        }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      if (data.session_id) {
        setSessionId(data.session_id)
        if (typeof window !== 'undefined') {
          localStorage.setItem(
            'chatti_assistant_session_id',
            String(data.session_id)
          )
        }
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.answer || 'I could not generate a response right now.',
        },
      ])
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Sorry, something went wrong. Please try again in a moment.',
        },
      ])
    } finally {
      setSending(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    sendQuestion(input)
  }

  return (
    <>
      {/* Floating Chat Window */}
      {isOpen && (
        <div
          style={getChatWindowStyle()}
          className={`fixed ${
            dragPos ? '' : 'bottom-[92px] sm:bottom-[104px] right-4 sm:right-5'
          } z-50 w-[min(350px,calc(100vw-32px))] h-[min(450px,calc(100dvh-120px))] sm:h-[min(470px,calc(100dvh-128px))] rounded-2xl shadow-2xl border flex flex-col overflow-hidden transition-colors ${
            darkMode
              ? 'bg-[#14171D] border-[#232730] text-[#F3F4F6]'
              : 'bg-white border-[#E2E8F0] text-[#111827]'
          }`}
        >
          {/* Header */}
          <div className="px-4 py-3 bg-[#2563EB] text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-semibold leading-tight truncate">
                  Chatti Assistant
                </div>
                <div className="text-[11px] opacity-85 truncate">
                  Website &amp; Dashboard Guide
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-md bg-white/15 hover:bg-white/25 transition-colors"
              aria-label="Close Chatti Assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${
                  m.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[84%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap break-words ${
                    m.role === 'user'
                      ? 'bg-[#2563EB] text-white rounded-br-sm'
                      : darkMode
                      ? 'bg-[#1F2430] text-[#E5E7EB] rounded-bl-sm'
                      : 'bg-[#F3F4F6] text-[#111827] rounded-bl-sm'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}

            {messages.length === 1 && !sending && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => sendQuestion(qp)}
                    className={`px-2.5 py-1.5 rounded-full text-[11px] font-medium border transition-colors ${
                      darkMode
                        ? 'border-[#232730] bg-[#0C0E12] text-[#93C5FD] hover:border-[#3B82F6]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#2563EB] hover:border-[#2563EB]'
                    }`}
                  >
                    {qp}
                  </button>
                ))}
              </div>
            )}

            {sending && (
              <div className="flex justify-start">
                <div
                  className={`px-3.5 py-2.5 rounded-2xl rounded-bl-sm text-xs ${
                    darkMode
                      ? 'bg-[#1F2430] text-[#9CA3AF]'
                      : 'bg-[#F3F4F6] text-[#6B7280]'
                  }`}
                >
                  Thinking...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className={`p-2.5 border-t flex gap-2 shrink-0 ${
              darkMode
                ? 'border-[#232730] bg-[#14171D]'
                : 'border-[#E2E8F0] bg-white'
            }`}
          >
            <input
              type="text"
              value={input}
              disabled={sending}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Chatti Assistant..."
              className={`flex-1 min-w-0 px-3 py-2 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[#2563EB] ${
                darkMode
                  ? 'bg-[#0C0E12] border-[#232730] text-white placeholder-[#6B7280]'
                  : 'bg-[#F8F9FA] border-[#E2E8F0] text-[#111827] placeholder-[#9CA3AF]'
              }`}
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="px-3 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white flex items-center justify-center shrink-0 transition-colors"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* 3D Robot Floating Launcher with Animated Glowing Purple Fire Thruster (Draggable) */}
      <button
        ref={buttonRef}
        type="button"
        onPointerDown={handlePointerDown}
        onClick={handleLauncherClick}
        style={
          dragPos
            ? { left: `${dragPos.x}px`, top: `${dragPos.y}px`, right: 'auto', bottom: 'auto' }
            : undefined
        }
        title={isOpen ? 'Close Chatti Assistant' : 'Drag or click to chat with Chatti Assistant'}
        aria-label="Toggle Chatti Assistant"
        className={`group fixed ${
          dragPos ? '' : 'bottom-3 right-3 sm:bottom-4 sm:right-4'
        } z-50 w-[84px] h-[106px] sm:w-[96px] sm:h-[118px] bg-transparent border-0 p-0 flex flex-col items-center justify-start focus:outline-none touch-none select-none will-change-transform ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        } ${
          instantReset || isDragging
            ? 'transition-none'
            : flightState === 'flying-away'
            ? 'transition-all duration-700 ease-in'
            : 'transition-all duration-500 ease-out'
        } ${
          flightState === 'flying-away'
            ? '-translate-y-[110vh] opacity-0 pointer-events-none'
            : flightState === 'hidden-below'
            ? 'translate-y-[160px] opacity-0 pointer-events-none'
            : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="relative w-full h-full flex flex-col items-center animate-bot-hover transition-transform duration-300 group-hover:-translate-y-1.5">
          {/* 3D Robot (raises one hand when blasting off upward) */}
          <div className="relative z-10 w-[80px] h-[80px] sm:w-[92px] sm:h-[92px] pointer-events-none">
            <InteractiveRobot3D
              key="launcher-robot-clean"
              darkMode={darkMode}
              compact
              blastOff={flightState === 'flying-away'}
            />
          </div>

          {/* Glowing Purple Fire Thruster directly beneath the robot's jet base */}
          <div
            aria-hidden="true"
            className={`relative -mt-[14px] sm:-mt-[16px] z-0 flex flex-col items-center pointer-events-none transition-transform duration-200 ${
              flightState === 'flying-away' || isDragging
                ? 'scale-y-150 scale-x-110'
                : 'group-hover:scale-y-125'
            }`}
          >
            {/* Ambient purple plasma halo */}
            <div
              className="absolute -top-1 w-10 h-10 rounded-full blur-md opacity-80"
              style={{
                background:
                  'radial-gradient(circle, rgba(168,85,247,0.85) 0%, rgba(124,58,237,0.45) 55%, transparent 100%)',
              }}
            />

            {/* Outer flickering purple flame jet */}
            <div
              className="animate-thruster-flame w-[18px] h-[28px] sm:w-[20px] sm:h-[32px] blur-[1px]"
              style={{
                borderRadius: '45% 45% 50% 50% / 18% 18% 82% 82%',
                background:
                  'linear-gradient(to bottom, #F3E8FF 0%, #C084FC 28%, #9333EA 65%, rgba(107,33,168,0) 100%)',
                boxShadow:
                  '0 0 14px rgba(168,85,247,0.9), 0 0 26px rgba(124,58,237,0.65)',
              }}
            />

            {/* Inner hot white-violet plasma core */}
            <div
              className="animate-thruster-core absolute top-0 w-[9px] h-[17px] sm:w-[10px] sm:h-[20px]"
              style={{
                borderRadius: '50% 50% 50% 50% / 20% 20% 80% 80%',
                background:
                  'linear-gradient(to bottom, #FFFFFF 0%, #E9D5FF 45%, rgba(168,85,247,0) 100%)',
              }}
            />

            {/* Animated purple ember sparks shooting downward */}
            <span
              className="animate-thruster-spark absolute top-3 -left-2 w-1.5 h-1.5 rounded-full bg-[#D8B4FE]"
              style={{ animationDelay: '0s', boxShadow: '0 0 6px #A855F7' }}
            />
            <span
              className="animate-thruster-spark absolute top-4 left-1.5 w-1 h-1 rounded-full bg-[#C084FC]"
              style={{ animationDelay: '0.22s', boxShadow: '0 0 6px #9333EA' }}
            />
            <span
              className="animate-thruster-spark absolute top-3.5 left-0 w-1 h-1 rounded-full bg-white"
              style={{ animationDelay: '0.44s', boxShadow: '0 0 6px #C084FC' }}
            />
          </div>
        </div>
      </button>
    </>
  )
}
