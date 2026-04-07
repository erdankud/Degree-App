# Learn Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a "Learn" button to each module card that opens a streaming chat page where an AI PhD professor teaches the module's concepts to the student in real time.

**Architecture:** The course page saves the generated modules array to `sessionStorage` so the learn page can read them without re-fetching. The learn page auto-triggers a professor opening message on load, then enables free back-and-forth chat. A new `/api/learn` route streams raw text chunks via `ReadableStream`; the client reads with `response.body.getReader()`.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4 (`@import "tailwindcss"`), Anthropic SDK `^0.82.0` (streaming).

---

## File Map

| Action | File | Responsibility |
|--------|------|----------------|
| Modify | `app/course/[courseCode]/page.tsx` | Save modules to sessionStorage after load; pass `courseCode` to `ModuleCard`; add "Learn" button |
| Create | `app/api/learn/route.ts` | POST endpoint — streams professor response as plain text |
| Create | `app/learn/[courseCode]/[moduleIdx]/page.tsx` | Chat page — reads sessionStorage, streams chat, renders conversation |

---

## Task 1: Update Course Page — sessionStorage + Learn Button

**Files:**
- Modify: `app/course/[courseCode]/page.tsx`

- [ ] **Step 1: Read the current file**

Read `c:/My folder/Code Projects/Degree App/app/course/[courseCode]/page.tsx` in full.

- [ ] **Step 2: Save modules to sessionStorage after `/api/course-plan` resolves**

Find this line in the `useEffect`:
```ts
      .then((data: { modules: CourseModule[] }) => setModules(data.modules))
```

Replace with:
```ts
      .then((data: { modules: CourseModule[] }) => {
        sessionStorage.setItem(`courseModules_${courseCode}`, JSON.stringify(data.modules))
        setModules(data.modules)
      })
```

- [ ] **Step 3: Pass `courseCode` to `ModuleCard`**

Find:
```ts
        {modules.map((mod, modIdx) => (
          <ModuleCard key={modIdx} mod={mod} modIdx={modIdx} />
        ))}
```

Replace with:
```ts
        {modules.map((mod, modIdx) => (
          <ModuleCard key={modIdx} mod={mod} modIdx={modIdx} courseCode={courseCode} />
        ))}
```

- [ ] **Step 4: Update `ModuleCard` props and add `useRouter` + "Learn" button**

Find the `ModuleCard` function signature and header section:
```ts
function ModuleCard({ mod, modIdx }: { mod: CourseModule; modIdx: number }) {
  const [answers, setAnswers] = useState<Record<number, number>>({})
```

Replace with:
```ts
function ModuleCard({ mod, modIdx, courseCode }: { mod: CourseModule; modIdx: number; courseCode: string }) {
  const router = useRouter()
  const [answers, setAnswers] = useState<Record<number, number>>({})
```

Then find the module header div:
```tsx
      {/* Module header */}
      <div className="bg-[#111] px-5 py-4 flex items-center gap-3">
        <span className="text-[10px] font-medium text-[#3b82f6] bg-[#3b82f6]/10 px-2 py-0.5 rounded-full border border-[#3b82f6]/20">
          {mod.weekRange}
        </span>
        <h2 className="text-sm font-semibold text-white">{mod.title}</h2>
      </div>
```

Replace with:
```tsx
      {/* Module header */}
      <div className="bg-[#111] px-5 py-4 flex items-center gap-3">
        <span className="text-[10px] font-medium text-[#3b82f6] bg-[#3b82f6]/10 px-2 py-0.5 rounded-full border border-[#3b82f6]/20">
          {mod.weekRange}
        </span>
        <h2 className="text-sm font-semibold text-white flex-1">{mod.title}</h2>
        <button
          onClick={() => router.push(`/learn/${encodeURIComponent(courseCode)}/${modIdx}`)}
          className="text-[11px] font-medium text-[#3b82f6] border border-[#3b82f6]/30 px-3 py-1 rounded-md hover:bg-[#3b82f6]/10 transition-colors shrink-0"
        >
          Learn
        </button>
      </div>
```

- [ ] **Step 5: Verify TypeScript compiles**

Run: `cd "c:/My folder/Code Projects/Degree App" && npx tsc --noEmit`
Expected: no errors

- [ ] **Step 6: Commit**

```bash
git -C "c:/My folder/Code Projects/Degree App" add app/course
git -C "c:/My folder/Code Projects/Degree App" commit -m "feat: save modules to sessionStorage and add Learn button to ModuleCard"
```

---

## Task 2: Create `/api/learn` Streaming Endpoint

**Files:**
- Create: `app/api/learn/route.ts`

- [ ] **Step 1: Create the file**

```ts
import { NextRequest } from 'next/server'
import type { School, Course } from '@/lib/types'

// eslint-disable-next-line @typescript-eslint/no-require-imports
const AnthropicSDK = require('@anthropic-ai/sdk')
const AnthropicClass = AnthropicSDK.default ?? AnthropicSDK

type ChatMessage = { role: 'user' | 'assistant'; content: string }
type LearnModule = { weekRange: string; title: string; theory: string }

function buildSystemPrompt(school: School, course: Course, mod: LearnModule): string {
  return `You are a PhD professor at ${school.name}, teaching ${course.code}: ${course.name} as part of the ${school.degree} program.

You are currently covering the topic: "${mod.title}" (${mod.weekRange}).

Background material for this topic:
${mod.theory}

Your role: explain this topic to a student as if in a one-on-one office hour session. Be warm, intellectually rigorous, and engaging. Use real-world analogies. Ask the student questions to check their understanding. Keep responses conversational — 2 to 4 short paragraphs unless the student asks for more depth. Never use bullet lists — speak in prose, like a professor.

When the conversation history is empty, open with a brief, engaging introduction to the topic and invite the student to ask their first question or share what they already know.`
}

export async function POST(request: NextRequest) {
  const body: { school: School; course: Course; module: LearnModule; messages: ChatMessage[] } =
    await request.json()

  if (!body.school || !body.course || !body.module) {
    return new Response('Missing required fields', { status: 400 })
  }

  const isDemo =
    !process.env.ANTHROPIC_API_KEY?.startsWith('sk-ant-') ||
    !process.env.TAVILY_API_KEY?.startsWith('tvly-')

  if (isDemo) {
    const demoText = `Welcome! I'm delighted to walk you through ${body.module.title}. This is one of the most fascinating topics in the course. What aspect would you like to start with — the intuition behind it, or shall I dive straight into the mechanics?`
    return new Response(demoText, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }

  const systemPrompt = buildSystemPrompt(body.school, body.course, body.module)
  const anthropic = new AnthropicClass()

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const response = await anthropic.messages.create({
          model: 'claude-sonnet-4-6',
          max_tokens: 1024,
          system: systemPrompt,
          messages: body.messages.length > 0 ? body.messages : [{ role: 'user', content: 'Please begin.' }],
          stream: true,
        })
        for await (const event of response) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            controller.enqueue(new TextEncoder().encode(event.delta.text))
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Streaming failed'
        controller.enqueue(new TextEncoder().encode(`[Error: ${msg}]`))
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `cd "c:/My folder/Code Projects/Degree App" && npx tsc --noEmit`
Expected: no errors

- [ ] **Step 3: Smoke test (dev server must be running)**

```bash
curl -s -X POST http://localhost:3000/api/learn \
  -H "Content-Type: application/json" \
  -d '{"school":{"name":"MIT","degree":"B.S. CS","source":"","whyChosen":""},"course":{"code":"6.001","name":"SICP","duration":"14 weeks","prerequisites":"None","tags":[]},"module":{"weekRange":"Weeks 1-2","title":"Recursion","theory":"Recursion is..."},"messages":[]}' \
  | head -c 300
```

Expected: plain text starting with "Welcome!" (demo mode) or a professor-style intro.

- [ ] **Step 4: Commit**

```bash
git -C "c:/My folder/Code Projects/Degree App" add app/api/learn
git -C "c:/My folder/Code Projects/Degree App" commit -m "feat: add /api/learn streaming endpoint"
```

---

## Task 3: Create the Learn Chat Page

**Files:**
- Create: `app/learn/[courseCode]/[moduleIdx]/page.tsx`

- [ ] **Step 1: Create the directory and file**

Create `app/learn/[courseCode]/[moduleIdx]/page.tsx` with this exact content:

```tsx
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

  // Auto-scroll to bottom whenever messages or streaming text changes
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

  // Load from sessionStorage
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

  // Auto-fire opening message once school/course/mod are set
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
      {/* Fixed header */}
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

      {/* Scrollable chat area */}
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

      {/* Fixed input bar */}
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
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `cd "c:/My folder/Code Projects/Degree App" && npx tsc --noEmit`
Expected: no errors

- [ ] **Step 3: Commit**

```bash
git -C "c:/My folder/Code Projects/Degree App" add "app/learn"
git -C "c:/My folder/Code Projects/Degree App" commit -m "feat: add Learn chat page with streaming professor"
```

- [ ] **Step 4: End-to-end smoke test**

1. Start dev server: `npm run dev`
2. Open `http://localhost:3000`, search "computer science"
3. Wait for dashboard → click "6.001 — Structure and Interpretation of Computer Programs"
4. Syllabus loads in right panel → click "Start the Course →"
5. Course learning page loads → each module card has a "Learn" button in the top-right corner
6. Click "Learn" on any module → navigates to `/learn/6.001/0` (or whichever index)
7. Page loads, professor's opening message streams in character-by-character
8. Type a question in the input, press Enter → your message appears right-aligned
9. Professor reply streams in
10. Shift+Enter in input → adds a newline, does not send
11. Click ← → returns to course page

Expected: all steps work, no console errors
