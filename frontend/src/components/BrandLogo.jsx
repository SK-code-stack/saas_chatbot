'use client'

import Link from 'next/link'

export default function BrandLogo({ size = 'md', href = '/', onClick }) {
  const content = (
    <span
      className={`font-bold tracking-tight text-[#111827] dark:text-[#F3F4F6] group-hover:opacity-90 transition-opacity ${
        size === 'sm' ? 'text-lg' : 'text-xl'
      }`}
    >
      Chatti<span className="text-[#2563EB]">AI</span>
    </span>
  )

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center select-none group focus:outline-none"
      >
        {content}
      </button>
    )
  }

  return (
    <Link
      href={href}
      className="inline-flex items-center select-none group focus:outline-none"
    >
      {content}
    </Link>
  )
}
