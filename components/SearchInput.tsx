'use client'

import { useRef, useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'

export default function SearchInput() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [hasValue, setHasValue] = useState(false)
  const router = useRouter()

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = inputRef.current?.value.trim() ?? ''
    if (!trimmed) return
    router.push(`/results?subject=${encodeURIComponent(trimmed)}`)
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-xl gap-3">
      <input
        ref={inputRef}
        type="text"
        onInput={() => setHasValue(!!(inputRef.current?.value.trim()))}
        placeholder="e.g. computer science, economics..."
        className="flex-1 bg-[#1a1a1a] border border-[#333] rounded-md px-4 py-3 text-white placeholder-[#555] text-sm focus:outline-none focus:border-[#555] transition-colors"
        autoFocus
      />
      <button
        type="submit"
        disabled={!hasValue}
        className="bg-white text-black px-5 py-3 rounded-md text-sm font-medium disabled:opacity-30 hover:bg-gray-200 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-default"
      >
        Search →
      </button>
    </form>
  )
}
