'use client'

import { useEffect, useRef, useState } from 'react'

const VARIANT_HIDDEN = {
  'fade-up': 'opacity-0 translate-y-6',
  'fade-down': 'opacity-0 -translate-y-6',
  'fade-left': 'opacity-0 translate-x-6',
  'fade-right': 'opacity-0 -translate-x-6',
  'zoom-in': 'opacity-0 scale-95',
  fade: 'opacity-0',
}

const VARIANT_VISIBLE = 'opacity-100 translate-y-0 translate-x-0 scale-100'

export default function ScrollReveal({
  children,
  variant = 'fade-up',
  delay = 0,
  duration = 600,
  once = true,
  className = '',
}) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true)
            if (once) observer.unobserve(entry.target)
          } else if (!once) {
            setVisible(false)
          }
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [once])

  const hiddenClasses = VARIANT_HIDDEN[variant] || VARIANT_HIDDEN['fade-up']

  return (
    <div
      ref={ref}
      style={{
        transitionDuration: `${duration}ms`,
        transitionDelay: `${delay}ms`,
      }}
      className={`transform-gpu transition-all ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[transform,opacity] ${
        visible ? VARIANT_VISIBLE : hiddenClasses
      } ${className}`}
    >
      {children}
    </div>
  )
}
