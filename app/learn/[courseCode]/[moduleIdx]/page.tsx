'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import type { Course, School, CourseModule, DashboardResult } from '@/lib/types'

type ChatMessage = { role: 'user' | 'assistant'; content: string }

export default function LearnPage() {
  const params = useParams<{ courseCode: string; moduleIdx: string }>()
  const courseCode = decodeURIComponent(params.courseCode)
  const moduleIdx = parseInt(params.moduleIdx, 10)
  const router = useRouter()

  const [course, setCourse] = useState<Course | null>(null)
  const [school, setSchool] = useState<School | null>(null)
  const [mod, setMod] = useState<CourseModule | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [streamingText, setStreamingText] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [input, setInput] = useState('')
  const [streamError, setStreamError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const hasOpened = useRef(false)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingText])

  const streamProfessor = useCallback(
    async (msgs: ChatMessage[]) => {
      if (!school || !course || !mod) return
      setStreaming(true)
      setStreamingText('')
      setStreamError(null)

      try {
        const res = await fetch('/api/learn', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ school, course, module: mod, messages: msgs }),
        })

        if (!res.ok || !res.body) throw new Error('Request failed')

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let text = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          text += decoder.decode(value, { stream: true })
          setStreamingText(text)
        }

        setMessages((prev) => [...prev, { role: 'assistant', content: text }])
        setStreamingText('')
      } catch {
        setStreamError('Connection lost. Try sending again.')
      } finally {
        setStreaming(false)
      }
    },
    [school, course, mod]
  )

  useEffect(() => {
    const storedResult = sessionStorage.getItem('dashboardResult')
    const storedModules = sessionStorage.getItem(`courseModules_${courseCode}`)

    if (!storedResult || !storedModules) {
      router.replace('/')
      return
    }

    const result: DashboardResult = JSON.parse(storedResult)
    const mods: CourseModule[] = JSON.parse(storedModules)

    if (isNaN(moduleIdx) || moduleIdx < 0 || moduleIdx >= mods.length) {
      router.replace(`/course/${encodeURIComponent(courseCode)}`)
      return
    }

    const found = result.categories.flatMap((c) => c.courses).find((c) => c.code === courseCode)
    if (!found) {
      router.replace('/')
      return
    }

    setCourse(found)
    setSchool(result.school)
    setMod(mods[moduleIdx])
  }, [courseCode, moduleIdx, router])

  useEffect(() => {
    if (school && course && mod && !hasOpened.current) {
      hasOpened.current = true
      streamProfessor([])
    }
  }, [school, course, mod, streamProfessor])

  const handleSend = useCallback(() => {
    const text = input.trim()
    if (!text || streaming) return
    setInput('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
    const newMessages: ChatMessage[] = [...messages, { role: 'user', content: text }]
    setMessages(newMessages)
    streamProfessor(newMessages)
  }, [input, streaming, messages, streamProfessor])

  if (!mod || !course || !school) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-5 h-5 rounded-full border-2 border-[#3b82f6] border-t-transparent animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen bg-[#0a0a0a] text-white">
      <div className="border-b border-[#1a1a1a] px-6 py-4 flex items-center gap-3 shrink-0">
        <button
          onClick={() => router.back()}
          className="text-[#555] hover:text-white transition-colors shrink-0"
          aria-label="Go back"
        >
          ←
        </button>
        <span className="text-[10px] font-medium text-[#3b82f6] bg-[#3b82f6]/10 px-2 py-0.5 rounded-full border border-[#3b82f6]/20 shrink-0">
          {mod.weekRange}
        </span>
        <h1 className="text-sm font-semibold text-white truncate">{mod.title}</h1>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-2xl mx-auto flex flex-col gap-6">
          {messages.map((msg, i) =>
            msg.role === 'assistant' ? (
              <ProfessorMessage key={i} text={msg.content} />
            ) : (
              <StudentMessage key={i} text={msg.content} />
            )
          )}
          {streamingText && <ProfessorMessage text={streamingText} streaming />}
          {streamError && (
            <p className="text-red-400 text-sm text-center">{streamError}</p>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="border-t border-[#1a1a1a] px-6 py-4 shrink-0">
        <div className="max-w-2xl mx-auto flex gap-3 items-end">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onInput={(e) => {
              const el = e.currentTarget
              el.style.height = 'auto'
              el.style.height = Math.min(el.scrollHeight, 84) + 'px'
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            placeholder="Ask a question..."
            rows={1}
            className="flex-1 bg-[#1a1a1a] border border-[#333] rounded-md px-4 py-3 text-sm text-white placeholder-[#555] focus:outline-none focus:border-[#555] transition-colors resize-none"
            style={{ maxHeight: '84px' }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || streaming}
            className="bg-white text-black px-4 py-3 rounded-md text-sm font-medium disabled:opacity-30 hover:bg-gray-200 transition-colors shrink-0"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  )
}

function ProfessorMessage({ text, streaming }: { text: string; streaming?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[10px] uppercase tracking-widest text-[#3b82f6]">Professor</span>
      <div className="text-sm text-[#ccc] leading-relaxed whitespace-pre-wrap">
        {text}
        {streaming && <span className="animate-pulse">▋</span>}
      </div>
    </div>
  )
}

function StudentMessage({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-end gap-1.5">
      <span className="text-[10px] uppercase tracking-widest text-[#555]">You</span>
      <div className="bg-[#1e3a5f] text-sm text-white px-4 py-3 rounded-lg max-w-lg leading-relaxed">
        {text}
      </div>
    </div>
  )
}
