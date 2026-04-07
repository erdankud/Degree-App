# Degree Navigator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a personal Next.js web app where the user enters a field of study and gets an AI-generated interactive university curriculum dashboard with on-demand course syllabuses.

**Architecture:** Next.js 16 App Router with TypeScript and Tailwind CSS. Two API routes handle AI work: `/api/search` runs a 4-step pipeline (search → evaluate → select → generate) streamed via SSE; `/api/syllabus` generates individual course syllabuses on demand. The results page is the single page that shows either the progress tracker or the split-panel dashboard. Results travel between states via `sessionStorage`.

**Tech Stack:** Next.js 16, TypeScript, Tailwind CSS, Anthropic SDK (`claude-sonnet-4-6`), Tavily Search API, Jest + React Testing Library

---

## File Map

| File | Purpose |
|------|---------|
| `lib/types.ts` | All shared TypeScript types |
| `lib/search.ts` | Tavily API wrapper |
| `lib/claude.ts` | Claude prompt functions (rankSchools, evaluateCurricula, selectSchool, generateCourseList, generateSyllabus) |
| `lib/pipeline.ts` | Orchestrates the 4-step pipeline, emits step callbacks |
| `app/layout.tsx` | Root layout — dark background, sets font |
| `app/globals.css` | Tailwind base styles |
| `app/page.tsx` | Home screen — centered input |
| `app/results/page.tsx` | Results page — shows ProgressStream or CourseDashboard |
| `app/api/search/route.ts` | SSE endpoint — runs pipeline, streams step + result events |
| `app/api/syllabus/route.ts` | POST endpoint — generates single course syllabus |
| `components/SearchInput.tsx` | Controlled input + submit button |
| `components/ProgressStream.tsx` | Step tracker — consumes SSE, auto-navigates on completion |
| `components/CourseList.tsx` | Left sidebar — grouped course cards |
| `components/SyllabusPanel.tsx` | Right panel — fetches and renders course syllabus |
| `components/CourseDashboard.tsx` | Split-panel layout — composes CourseList + SyllabusPanel |
| `jest.config.ts` | Jest config using next/jest |
| `jest.setup.ts` | Imports @testing-library/jest-dom |
| `.env.local.example` | Documents required env vars |

---

## Task 1: Scaffold the Next.js project

**Files:**
- Create: all project root files (via create-next-app)
- Create: `jest.config.ts`
- Create: `jest.setup.ts`
- Create: `.env.local.example`

- [ ] **Step 1: Create the Next.js app**

Run inside `c:/My folder/Code Projects/Degree App`:
```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*" --yes
```
Expected: project scaffolded with `app/`, `components/` (empty), `public/`, `package.json`, `tsconfig.json`, `tailwind.config.ts`, `next.config.ts`.

- [ ] **Step 2: Install additional dependencies**

```bash
npm install @anthropic-ai/sdk
npm install -D jest jest-environment-jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @types/jest
```

- [ ] **Step 3: Create `jest.config.ts`**

```ts
import type { Config } from 'jest'
import nextJest from 'next/jest.js'

const createJestConfig = nextJest({ dir: './' })

const config: Config = {
  testEnvironment: 'jsdom',
  setupFilesAfterFramework: ['<rootDir>/jest.setup.ts'],
}

export default createJestConfig(config)
```

- [ ] **Step 4: Create `jest.setup.ts`**

```ts
import '@testing-library/jest-dom'
```

- [ ] **Step 5: Create `.env.local.example`**

```
ANTHROPIC_API_KEY=your_anthropic_api_key_here
TAVILY_API_KEY=your_tavily_api_key_here
```

- [ ] **Step 6: Add test script to `package.json`**

Add to `"scripts"` block:
```json
"test": "jest",
"test:watch": "jest --watch"
```

- [ ] **Step 7: Verify Jest works**

```bash
npx jest --passWithNoTests
```
Expected: `Test Suites: 0 passed` (no tests yet, exits 0).

- [ ] **Step 8: Commit**

```bash
git init
git add .
git commit -m "feat: scaffold Next.js project with Tailwind, TypeScript, and Jest"
```

---

## Task 2: Define shared TypeScript types

**Files:**
- Create: `lib/types.ts`

- [ ] **Step 1: Create `lib/types.ts`**

```ts
export type School = {
  name: string
  degree: string
  source: string       // URL of curriculum source
  whyChosen: string    // 1–2 sentence explanation
}

export type WeekEntry = {
  range: string        // e.g. "Weeks 1–3"
  topic: string
}

export type Course = {
  code: string
  name: string
  duration: string     // e.g. "14 weeks"
  prerequisites: string
  tags: string[]
  // Populated on demand when user clicks the course
  textbook?: string
  objectives?: string
  weeks?: WeekEntry[]
  assignments?: string[]
}

export type Category = {
  name: string         // "Core Requirements" | "Electives" | "Specializations"
  courses: Course[]
}

export type DashboardResult = {
  school: School
  categories: Category[]
}

export type StepStatus = 'pending' | 'in_progress' | 'complete' | 'error'

export type PipelineStep = {
  step: number
  status: StepStatus
  message: string
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add lib/types.ts
git commit -m "feat: add shared TypeScript types"
```

---

## Task 3: Tavily search wrapper

**Files:**
- Create: `lib/search.ts`
- Create: `lib/__tests__/search.test.ts`

- [ ] **Step 1: Write the failing test**

Create `lib/__tests__/search.test.ts`:
```ts
import { searchTavily } from '../search'

describe('searchTavily', () => {
  beforeEach(() => {
    jest.resetAllMocks()
  })

  it('calls Tavily API with correct params and returns results', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          results: [{ title: 'MIT CS', url: 'https://mit.edu', content: 'Great program' }],
        }),
    }) as jest.Mock

    const results = await searchTavily('best CS programs', 5)

    expect(global.fetch).toHaveBeenCalledWith('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: process.env.TAVILY_API_KEY,
        query: 'best CS programs',
        search_depth: 'basic',
        max_results: 5,
      }),
    })
    expect(results).toEqual([{ title: 'MIT CS', url: 'https://mit.edu', content: 'Great program' }])
  })

  it('throws on non-ok response', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401 }) as jest.Mock
    await expect(searchTavily('test')).rejects.toThrow('Tavily search failed: 401')
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
npx jest lib/__tests__/search.test.ts --no-coverage
```
Expected: FAIL — `Cannot find module '../search'`

- [ ] **Step 3: Create `lib/search.ts`**

```ts
export type TavilyResult = {
  title: string
  url: string
  content: string
}

export async function searchTavily(query: string, maxResults = 5): Promise<TavilyResult[]> {
  const response = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: process.env.TAVILY_API_KEY,
      query,
      search_depth: 'basic',
      max_results: maxResults,
    }),
  })

  if (!response.ok) {
    throw new Error(`Tavily search failed: ${response.status}`)
  }

  const data = await response.json()
  return data.results as TavilyResult[]
}
```

- [ ] **Step 4: Run test to confirm it passes**

```bash
npx jest lib/__tests__/search.test.ts --no-coverage
```
Expected: PASS — 2 tests pass.

- [ ] **Step 5: Commit**

```bash
git add lib/search.ts lib/__tests__/search.test.ts
git commit -m "feat: add Tavily search wrapper with tests"
```

---

## Task 4: Claude pipeline functions

**Files:**
- Create: `lib/claude.ts`
- Create: `lib/__tests__/claude.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `lib/__tests__/claude.test.ts`:
```ts
const mockCreate = jest.fn()

jest.mock('@anthropic-ai/sdk', () => ({
  default: jest.fn().mockImplementation(() => ({
    messages: { create: mockCreate },
  })),
}))

import { rankSchools, evaluateCurricula, selectSchool, generateCourseList, generateSyllabus } from '../claude'
import type { School, Course } from '../types'

function mockClaudeResponse(json: object) {
  mockCreate.mockResolvedValueOnce({
    content: [{ type: 'text', text: JSON.stringify(json) }],
  })
}

describe('rankSchools', () => {
  it('returns array of school names from Claude JSON response', async () => {
    mockClaudeResponse({ schools: ['MIT', 'Stanford', 'CMU'] })
    const schools = await rankSchools('computer science', 'some search results')
    expect(schools).toEqual(['MIT', 'Stanford', 'CMU'])
  })
})

describe('selectSchool', () => {
  it('returns School object from Claude JSON response', async () => {
    const expected: School = {
      name: 'MIT',
      degree: 'B.S. Computer Science',
      source: 'https://ocw.mit.edu',
      whyChosen: 'Best OCW catalog.',
    }
    mockClaudeResponse(expected)
    const school = await selectSchool('computer science', [])
    expect(school).toEqual(expected)
  })
})

describe('generateCourseList', () => {
  it('returns categories array from Claude JSON response', async () => {
    const expected = [
      {
        name: 'Core Requirements',
        courses: [
          { code: '6.001', name: 'SICP', duration: '14 weeks', prerequisites: 'None', tags: ['Programming'] },
        ],
      },
    ]
    mockClaudeResponse({ categories: expected })
    const school: School = { name: 'MIT', degree: 'B.S. CS', source: '', whyChosen: '' }
    const categories = await generateCourseList(school, 'computer science')
    expect(categories).toEqual(expected)
  })
})

describe('evaluateCurricula', () => {
  it('returns evaluations array from Claude JSON response', async () => {
    mockClaudeResponse({ evaluations: [{ school: 'MIT', hasCurriculum: true, source: 'https://ocw.mit.edu', notes: 'Full catalog' }] })
    const { evaluateCurricula } = await import('../claude')
    const result = await evaluateCurricula('CS', ['MIT'], 'search results')
    expect(result).toEqual([{ school: 'MIT', hasCurriculum: true, source: 'https://ocw.mit.edu', notes: 'Full catalog' }])
  })
})

describe('generateSyllabus', () => {
  it('returns syllabus detail object from Claude JSON response', async () => {
    const expected = {
      textbook: 'SICP by Abelson',
      objectives: 'Learn functional programming.',
      weeks: [{ range: 'Weeks 1–2', topic: 'Recursion' }],
      assignments: ['Problem Set 1'],
    }
    mockClaudeResponse(expected)
    const school: School = { name: 'MIT', degree: 'B.S. CS', source: '', whyChosen: '' }
    const course: Course = { code: '6.001', name: 'SICP', duration: '14 weeks', prerequisites: 'None', tags: [] }
    const syllabus = await generateSyllabus(school, course)
    expect(syllabus).toEqual(expected)
  })
})
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npx jest lib/__tests__/claude.test.ts --no-coverage
```
Expected: FAIL — `Cannot find module '../claude'`

- [ ] **Step 3: Create `lib/claude.ts`**

```ts
import Anthropic from '@anthropic-ai/sdk'
import type { School, Course, Category, WeekEntry } from './types'

const anthropic = new Anthropic()

async function askClaude(prompt: string): Promise<string> {
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 4096,
    system: 'You respond only with valid JSON. No markdown code blocks, no explanation. Raw JSON only.',
    messages: [{ role: 'user', content: prompt }],
  })
  const block = response.content[0]
  if (block.type !== 'text') throw new Error('Unexpected response type from Claude')
  return block.text
}

export async function rankSchools(subject: string, searchResults: string): Promise<string[]> {
  const text = await askClaude(
    `From these web search results about "${subject}" university programs, extract up to 5 of the most reputable universities mentioned.\n\nSearch results:\n${searchResults}\n\nReturn JSON exactly: {"schools": ["University Name 1", "University Name 2"]}`
  )
  return (JSON.parse(text) as { schools: string[] }).schools
}

type CurriculumEvaluation = {
  school: string
  hasCurriculum: boolean
  source: string
  notes: string
}

export async function evaluateCurricula(
  subject: string,
  schools: string[],
  searchResults: string
): Promise<CurriculumEvaluation[]> {
  const text = await askClaude(
    `For each of these universities, evaluate whether they have a publicly available ${subject} degree curriculum based on the search results. If search results are sparse, use your knowledge.\n\nUniversities: ${schools.join(', ')}\n\nSearch results:\n${searchResults}\n\nReturn JSON exactly: {"evaluations": [{"school": "MIT", "hasCurriculum": true, "source": "https://ocw.mit.edu", "notes": "Full OCW catalog"}]}`
  )
  return (JSON.parse(text) as { evaluations: CurriculumEvaluation[] }).evaluations
}

export async function selectSchool(
  subject: string,
  evaluations: CurriculumEvaluation[]
): Promise<School> {
  const text = await askClaude(
    `Select the single best university for studying ${subject} based on these curriculum evaluations. Prefer schools with publicly available complete curricula.\n\nEvaluations:\n${JSON.stringify(evaluations, null, 2)}\n\nReturn JSON exactly: {"name": "MIT", "degree": "B.S. Computer Science", "source": "https://ocw.mit.edu", "whyChosen": "MIT OCW provides the most comprehensive public curriculum with full syllabuses for every course."}`
  )
  return JSON.parse(text) as School
}

export async function generateCourseList(school: School, subject: string): Promise<Category[]> {
  const text = await askClaude(
    `Generate the complete official course list for the ${school.degree} at ${school.name}, grouped into categories (Core Requirements, Electives, Specializations). Use your knowledge of this program — include real course codes where known.\n\nReturn JSON exactly:\n{"categories": [{"name": "Core Requirements", "courses": [{"code": "6.001", "name": "Structure and Interpretation of Computer Programs", "duration": "14 weeks", "prerequisites": "None", "tags": ["Programming", "Fundamentals"]}]}]}\n\nInclude all required courses for the full degree.`
  )
  return (JSON.parse(text) as { categories: Category[] }).categories
}

type SyllabusDetail = {
  textbook: string
  objectives: string
  weeks: WeekEntry[]
  assignments: string[]
}

export async function generateSyllabus(school: School, course: Course): Promise<SyllabusDetail> {
  const text = await askClaude(
    `Generate a detailed, realistic syllabus for ${course.code}: ${course.name} at ${school.name} (${school.degree}).\n\nReturn JSON exactly:\n{"textbook": "Title by Author (Year)", "objectives": "2-4 sentence description of learning outcomes.", "weeks": [{"range": "Weeks 1–2", "topic": "Topic name and brief description"}], "assignments": ["Problem Set 1: description", "Midterm Exam", "Final Project: description"]}\n\nCover all weeks of the course (${course.duration}). Be specific and realistic.`
  )
  const parsed = JSON.parse(text)
  return {
    textbook: parsed.textbook,
    objectives: parsed.objectives,
    weeks: parsed.weeks,
    assignments: parsed.assignments,
  }
}
```

- [ ] **Step 4: Run tests to confirm they pass**

```bash
npx jest lib/__tests__/claude.test.ts --no-coverage
```
Expected: PASS — 4 tests pass.

- [ ] **Step 5: Commit**

```bash
git add lib/claude.ts lib/__tests__/claude.test.ts
git commit -m "feat: add Claude pipeline functions with tests"
```

---

## Task 5: Pipeline orchestrator

**Files:**
- Create: `lib/pipeline.ts`

No unit test for this file — it's a thin orchestration layer over already-tested functions and is best verified manually via the SSE route in Task 6.

- [ ] **Step 1: Create `lib/pipeline.ts`**

```ts
import { searchTavily } from './search'
import { rankSchools, evaluateCurricula, selectSchool, generateCourseList } from './claude'
import type { DashboardResult, PipelineStep } from './types'

export type StepCallback = (step: PipelineStep) => void

export async function runPipeline(subject: string, onStep: StepCallback): Promise<DashboardResult> {
  // Step 1: Search for schools
  onStep({ step: 1, status: 'in_progress', message: `Searching for top ${subject} programs...` })
  const schoolResults = await searchTavily(`best ${subject} degree programs university`, 8)
  const schoolNames = await rankSchools(subject, schoolResults.map((r) => r.content).join('\n\n'))
  onStep({ step: 1, status: 'complete', message: `Found ${schoolNames.join(', ')}` })

  // Step 2: Check public curricula
  onStep({ step: 2, status: 'in_progress', message: 'Checking public curricula...' })
  const curriculumResults = await searchTavily(
    `${schoolNames.slice(0, 3).join(' OR ')} ${subject} degree curriculum course list`,
    8
  )
  const evaluations = await evaluateCurricula(
    subject,
    schoolNames,
    curriculumResults.map((r) => r.content).join('\n\n')
  )
  const withCurricula = evaluations.filter((e) => e.hasCurriculum).map((e) => e.school)
  onStep({
    step: 2,
    status: 'complete',
    message:
      withCurricula.length > 0
        ? `Public curricula found for: ${withCurricula.join(', ')}`
        : "Using Claude's knowledge of program structures",
  })

  // Step 3: Select school
  onStep({ step: 3, status: 'in_progress', message: 'Selecting best school...' })
  const school = await selectSchool(subject, evaluations)
  onStep({ step: 3, status: 'complete', message: `Selected ${school.name} — ${school.degree}` })

  // Step 4: Generate course list
  onStep({ step: 4, status: 'in_progress', message: 'Generating course dashboard...' })
  const categories = await generateCourseList(school, subject)
  const total = categories.reduce((sum, cat) => sum + cat.courses.length, 0)
  onStep({
    step: 4,
    status: 'complete',
    message: `Generated ${total} courses across ${categories.length} categories`,
  })

  return { school, categories }
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add lib/pipeline.ts
git commit -m "feat: add pipeline orchestrator"
```

---

## Task 6: API routes

**Files:**
- Create: `app/api/search/route.ts`
- Create: `app/api/syllabus/route.ts`

- [ ] **Step 1: Create `app/api/search/route.ts`**

```ts
import { NextRequest } from 'next/server'
import { runPipeline } from '@/lib/pipeline'
import type { PipelineStep, DashboardResult } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const subject = request.nextUrl.searchParams.get('subject')
  if (!subject) {
    return new Response('Missing subject parameter', { status: 400 })
  }

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: PipelineStep | DashboardResult) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        )
      }

      try {
        const result = await runPipeline(subject, (step) => send('step', step))
        send('result', result)
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Pipeline failed'
        send('step', { step: 0, status: 'error', message })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}
```

- [ ] **Step 2: Create `app/api/syllabus/route.ts`**

```ts
import { NextRequest, NextResponse } from 'next/server'
import { generateSyllabus } from '@/lib/claude'
import type { School, Course } from '@/lib/types'

export async function POST(request: NextRequest) {
  const body: { school: School; course: Course } = await request.json()

  if (!body.school || !body.course) {
    return NextResponse.json({ error: 'Missing school or course' }, { status: 400 })
  }

  const syllabus = await generateSyllabus(body.school, body.course)
  return NextResponse.json(syllabus)
}
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add app/api/search/route.ts app/api/syllabus/route.ts
git commit -m "feat: add SSE search route and syllabus route"
```

---

## Task 7: Root layout and global styles

**Files:**
- Modify: `app/layout.tsx`
- Modify: `app/globals.css`

- [ ] **Step 1: Replace `app/layout.tsx`**

```tsx
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Degree Navigator',
  description: 'Find the right university curriculum for any field of study',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#0a0a0a] text-white min-h-screen antialiased">
        {children}
      </body>
    </html>
  )
}
```

- [ ] **Step 2: Replace `app/globals.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

* {
  box-sizing: border-box;
}

::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-track {
  background: #111;
}

::-webkit-scrollbar-thumb {
  background: #333;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: #444;
}
```

- [ ] **Step 3: Commit**

```bash
git add app/layout.tsx app/globals.css
git commit -m "feat: configure root layout and global styles"
```

---

## Task 8: SearchInput component and Home page

**Files:**
- Create: `components/SearchInput.tsx`
- Create: `components/__tests__/SearchInput.test.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 1: Write the failing test**

Create `components/__tests__/SearchInput.test.tsx`:
```tsx
import { render, screen, fireEvent } from '@testing-library/react'
import SearchInput from '../SearchInput'

const mockPush = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}))

beforeEach(() => mockPush.mockClear())

describe('SearchInput', () => {
  it('renders the input and submit button', () => {
    render(<SearchInput />)
    expect(screen.getByPlaceholderText(/e\.g\. computer science/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /search/i })).toBeInTheDocument()
  })

  it('navigates to /results with encoded subject on form submit', () => {
    render(<SearchInput />)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'computer science' } })
    fireEvent.click(screen.getByRole('button', { name: /search/i }))
    expect(mockPush).toHaveBeenCalledWith('/results?subject=computer%20science')
  })

  it('trims whitespace before navigating', () => {
    render(<SearchInput />)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '  economics  ' } })
    fireEvent.click(screen.getByRole('button', { name: /search/i }))
    expect(mockPush).toHaveBeenCalledWith('/results?subject=economics')
  })

  it('does not navigate when input is blank', () => {
    render(<SearchInput />)
    fireEvent.click(screen.getByRole('button', { name: /search/i }))
    expect(mockPush).not.toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
npx jest components/__tests__/SearchInput.test.tsx --no-coverage
```
Expected: FAIL — `Cannot find module '../SearchInput'`

- [ ] **Step 3: Create `components/SearchInput.tsx`**

```tsx
'use client'

import { useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'

export default function SearchInput() {
  const [value, setValue] = useState('')
  const router = useRouter()

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = value.trim()
    if (!trimmed) return
    router.push(`/results?subject=${encodeURIComponent(trimmed)}`)
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-xl gap-3">
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="e.g. computer science, economics..."
        className="flex-1 bg-[#1a1a1a] border border-[#333] rounded-md px-4 py-3 text-white placeholder-[#555] text-sm focus:outline-none focus:border-[#555] transition-colors"
        autoFocus
      />
      <button
        type="submit"
        disabled={!value.trim()}
        className="bg-white text-black px-5 py-3 rounded-md text-sm font-medium disabled:opacity-30 hover:bg-gray-200 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-default"
      >
        Search →
      </button>
    </form>
  )
}
```

- [ ] **Step 4: Run test to confirm it passes**

```bash
npx jest components/__tests__/SearchInput.test.tsx --no-coverage
```
Expected: PASS — 4 tests pass.

- [ ] **Step 5: Replace `app/page.tsx`**

```tsx
import SearchInput from '@/components/SearchInput'

export default function Home() {
  return (
    <main className="flex flex-col items-center justify-center min-h-screen px-4">
      <p className="text-xs tracking-[0.3em] uppercase text-[#555] mb-6 font-medium">
        Degree Navigator
      </p>
      <h1 className="text-3xl font-light text-white mb-8 text-center">
        What do you want to learn?
      </h1>
      <SearchInput />
    </main>
  )
}
```

- [ ] **Step 6: Commit**

```bash
git add components/SearchInput.tsx components/__tests__/SearchInput.test.tsx app/page.tsx
git commit -m "feat: add SearchInput component and home screen"
```

---

## Task 9: ProgressStream component

**Files:**
- Create: `components/ProgressStream.tsx`
- Create: `components/__tests__/ProgressStream.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `components/__tests__/ProgressStream.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react'
import ProgressStream from '../ProgressStream'

const mockReplace = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
}))

// Mock EventSource globally
class MockEventSource {
  static OPEN = 1
  url: string
  listeners: Record<string, ((e: MessageEvent) => void)[]> = {}
  close = jest.fn()

  constructor(url: string) {
    this.url = url
  }

  addEventListener(type: string, fn: (e: MessageEvent) => void) {
    if (!this.listeners[type]) this.listeners[type] = []
    this.listeners[type].push(fn)
  }

  emit(type: string, data: object) {
    const event = { data: JSON.stringify(data) } as MessageEvent
    this.listeners[type]?.forEach((fn) => fn(event))
  }
}

let mockES: MockEventSource
global.EventSource = jest.fn().mockImplementation((url: string) => {
  mockES = new MockEventSource(url)
  return mockES
}) as unknown as typeof EventSource

beforeEach(() => mockReplace.mockClear())

describe('ProgressStream', () => {
  it('renders all 4 steps in pending state initially', () => {
    render(<ProgressStream subject="computer science" />)
    expect(screen.getByText(/searching for top/i)).toBeInTheDocument()
    expect(screen.getByText(/checking public curricula/i)).toBeInTheDocument()
    expect(screen.getByText(/selecting best school/i)).toBeInTheDocument()
    expect(screen.getByText(/generating course dashboard/i)).toBeInTheDocument()
  })

  it('opens EventSource with the subject encoded in URL', () => {
    render(<ProgressStream subject="computer science" />)
    expect(global.EventSource).toHaveBeenCalledWith(
      '/api/search?subject=computer%20science'
    )
  })

  it('updates step text when a step event arrives', () => {
    render(<ProgressStream subject="economics" />)
    mockES.emit('step', { step: 1, status: 'complete', message: 'Found MIT, Harvard' })
    expect(screen.getByText('Found MIT, Harvard')).toBeInTheDocument()
  })

  it('stores result in sessionStorage and navigates on result event', () => {
    const setItem = jest.spyOn(Storage.prototype, 'setItem')
    render(<ProgressStream subject="economics" />)
    const result = { school: { name: 'MIT' }, categories: [] }
    mockES.emit('result', result)
    expect(setItem).toHaveBeenCalledWith('dashboardResult', JSON.stringify(result))
    expect(mockReplace).toHaveBeenCalledWith('/results')
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
npx jest components/__tests__/ProgressStream.test.tsx --no-coverage
```
Expected: FAIL — `Cannot find module '../ProgressStream'`

- [ ] **Step 3: Create `components/ProgressStream.tsx`**

```tsx
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { PipelineStep, DashboardResult } from '@/lib/types'

const INITIAL_STEPS: PipelineStep[] = [
  { step: 1, status: 'pending', message: 'Searching for top programs' },
  { step: 2, status: 'pending', message: 'Checking public curricula' },
  { step: 3, status: 'pending', message: 'Selecting best school' },
  { step: 4, status: 'pending', message: 'Generating course dashboard' },
]

type Props = { subject: string }

export default function ProgressStream({ subject }: Props) {
  const [steps, setSteps] = useState<PipelineStep[]>(INITIAL_STEPS)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    const es = new EventSource(`/api/search?subject=${encodeURIComponent(subject)}`)

    es.addEventListener('step', (e: MessageEvent) => {
      const data: PipelineStep = JSON.parse(e.data)
      setSteps((prev) => prev.map((s) => (s.step === data.step ? data : s)))
    })

    es.addEventListener('result', (e: MessageEvent) => {
      const result: DashboardResult = JSON.parse(e.data)
      sessionStorage.setItem('dashboardResult', JSON.stringify(result))
      es.close()
      router.replace('/results')
    })

    es.addEventListener('error', () => {
      setError('Something went wrong. Please try again.')
      es.close()
    })

    return () => es.close()
  }, [subject, router])

  if (error) {
    return (
      <main className="flex flex-col items-center justify-center min-h-screen px-4">
        <p className="text-red-400 text-sm">{error}</p>
        <a href="/" className="text-[#3b82f6] text-sm mt-4 hover:underline">← Try again</a>
      </main>
    )
  }

  return (
    <main className="flex flex-col items-center justify-center min-h-screen px-4">
      <p className="text-xs tracking-[0.3em] uppercase text-[#555] mb-8 font-medium">
        Degree Navigator
      </p>
      <p className="text-[#666] text-sm mb-8 lowercase">{subject}</p>
      <div className="flex flex-col gap-4 w-full max-w-md">
        {steps.map((step) => (
          <div key={step.step} className="flex items-start gap-3">
            <StepIndicator status={step.status} />
            <p
              className={`text-sm pt-0.5 leading-tight ${
                step.status === 'pending' ? 'text-[#444]' : 'text-[#ccc]'
              }`}
            >
              {step.message}
            </p>
          </div>
        ))}
      </div>
    </main>
  )
}

function StepIndicator({ status }: { status: PipelineStep['status'] }) {
  if (status === 'complete') {
    return (
      <div className="w-5 h-5 rounded-full bg-[#22c55e] flex items-center justify-center shrink-0 mt-0.5">
        <span className="text-[10px] text-black font-bold">✓</span>
      </div>
    )
  }
  if (status === 'in_progress') {
    return <div className="w-5 h-5 rounded-full bg-[#3b82f6] animate-pulse shrink-0 mt-0.5" />
  }
  return <div className="w-5 h-5 rounded-full bg-[#222] shrink-0 mt-0.5" />
}
```

- [ ] **Step 4: Run test to confirm it passes**

```bash
npx jest components/__tests__/ProgressStream.test.tsx --no-coverage
```
Expected: PASS — 4 tests pass.

- [ ] **Step 5: Commit**

```bash
git add components/ProgressStream.tsx components/__tests__/ProgressStream.test.tsx
git commit -m "feat: add ProgressStream component with SSE step tracker"
```

---

## Task 10: CourseList component

**Files:**
- Create: `components/CourseList.tsx`
- Create: `components/__tests__/CourseList.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `components/__tests__/CourseList.test.tsx`:
```tsx
import { render, screen, fireEvent } from '@testing-library/react'
import CourseList from '../CourseList'
import type { Category, Course } from '@/lib/types'

const mockCategories: Category[] = [
  {
    name: 'Core Requirements',
    courses: [
      { code: '6.001', name: 'SICP', duration: '14 weeks', prerequisites: 'None', tags: ['Programming'] },
      { code: '6.042', name: 'Math for CS', duration: '14 weeks', prerequisites: 'None', tags: ['Math'] },
    ],
  },
  {
    name: 'Electives',
    courses: [
      { code: '6.034', name: 'Artificial Intelligence', duration: '12 weeks', prerequisites: '6.001', tags: ['AI'] },
    ],
  },
]

describe('CourseList', () => {
  it('renders all category names', () => {
    render(<CourseList categories={mockCategories} selectedCourse={null} onSelect={jest.fn()} />)
    expect(screen.getByText(/Core Requirements · 2 courses/i)).toBeInTheDocument()
    expect(screen.getByText(/Electives · 1 courses/i)).toBeInTheDocument()
  })

  it('renders all course names', () => {
    render(<CourseList categories={mockCategories} selectedCourse={null} onSelect={jest.fn()} />)
    expect(screen.getByText('SICP')).toBeInTheDocument()
    expect(screen.getByText('Math for CS')).toBeInTheDocument()
    expect(screen.getByText('Artificial Intelligence')).toBeInTheDocument()
  })

  it('calls onSelect with the correct course when clicked', () => {
    const onSelect = jest.fn()
    render(<CourseList categories={mockCategories} selectedCourse={null} onSelect={onSelect} />)
    fireEvent.click(screen.getByText('Math for CS'))
    expect(onSelect).toHaveBeenCalledWith(mockCategories[0].courses[1])
  })

  it('applies active styles to the selected course', () => {
    const selected = mockCategories[0].courses[0]
    render(<CourseList categories={mockCategories} selectedCourse={selected} onSelect={jest.fn()} />)
    const buttons = screen.getAllByRole('button')
    const activeButton = buttons.find((b) => b.textContent?.includes('SICP'))
    expect(activeButton?.className).toContain('border-[#3b82f6]')
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
npx jest components/__tests__/CourseList.test.tsx --no-coverage
```
Expected: FAIL — `Cannot find module '../CourseList'`

- [ ] **Step 3: Create `components/CourseList.tsx`**

```tsx
import type { Category, Course } from '@/lib/types'

type Props = {
  categories: Category[]
  selectedCourse: Course | null
  onSelect: (course: Course) => void
}

export default function CourseList({ categories, selectedCourse, onSelect }: Props) {
  return (
    <div className="overflow-y-auto h-full py-2">
      {categories.map((cat) => (
        <div key={cat.name} className="mb-6">
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#555] mb-2 px-4">
            {cat.name} · {cat.courses.length} courses
          </p>
          <div className="flex flex-col gap-1 px-2">
            {cat.courses.map((course) => {
              const isActive = selectedCourse?.code === course.code
              return (
                <button
                  key={course.code}
                  onClick={() => onSelect(course)}
                  className={`text-left rounded-md px-3 py-2.5 border transition-colors ${
                    isActive
                      ? 'bg-[#1a2a3a] border-[#3b82f6] text-white'
                      : 'bg-[#111] border-[#1e1e1e] text-[#aaa] hover:border-[#333] hover:text-white'
                  }`}
                >
                  <p className="text-[11px] text-[#555] mb-0.5">{course.code}</p>
                  <p className="text-[13px] font-medium leading-tight">{course.name}</p>
                  {course.tags.length > 0 && (
                    <div className="flex gap-1 mt-1.5 flex-wrap">
                      {course.tags.slice(0, 2).map((tag) => (
                        <span key={tag} className="text-[11px] bg-[#1a1a1a] text-[#666] px-2 py-0.5 rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 4: Run test to confirm it passes**

```bash
npx jest components/__tests__/CourseList.test.tsx --no-coverage
```
Expected: PASS — 4 tests pass.

- [ ] **Step 5: Commit**

```bash
git add components/CourseList.tsx components/__tests__/CourseList.test.tsx
git commit -m "feat: add CourseList component with grouped course cards"
```

---

## Task 11: SyllabusPanel component

**Files:**
- Create: `components/SyllabusPanel.tsx`
- Create: `components/__tests__/SyllabusPanel.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `components/__tests__/SyllabusPanel.test.tsx`:
```tsx
import { render, screen, waitFor } from '@testing-library/react'
import SyllabusPanel from '../SyllabusPanel'
import type { School, Course } from '@/lib/types'

const mockSchool: School = { name: 'MIT', degree: 'B.S. CS', source: 'https://mit.edu', whyChosen: 'Best' }
const mockCourse: Course = { code: '6.001', name: 'SICP', duration: '14 weeks', prerequisites: 'None', tags: [] }

describe('SyllabusPanel', () => {
  it('shows placeholder text when no course is selected', () => {
    render(<SyllabusPanel course={null} school={mockSchool} />)
    expect(screen.getByText(/select a course/i)).toBeInTheDocument()
  })

  it('shows loading indicator while fetching syllabus', () => {
    global.fetch = jest.fn().mockResolvedValue({
      json: () => new Promise(() => {}), // never resolves
    }) as jest.Mock
    render(<SyllabusPanel course={mockCourse} school={mockSchool} />)
    expect(screen.getByText(/generating syllabus/i)).toBeInTheDocument()
  })

  it('renders syllabus content after fetch resolves', async () => {
    const syllabus = {
      textbook: 'SICP by Abelson',
      objectives: 'Learn functional programming.',
      weeks: [{ range: 'Weeks 1–2', topic: 'Recursion and substitution model' }],
      assignments: ['Problem Set 1: Recursive processes'],
    }
    global.fetch = jest.fn().mockResolvedValue({
      json: () => Promise.resolve(syllabus),
    }) as jest.Mock

    render(<SyllabusPanel course={mockCourse} school={mockSchool} />)

    await waitFor(() => expect(screen.getByText('SICP by Abelson')).toBeInTheDocument())
    expect(screen.getByText('Learn functional programming.')).toBeInTheDocument()
    expect(screen.getByText('Recursion and substitution model')).toBeInTheDocument()
    expect(screen.getByText('Problem Set 1: Recursive processes')).toBeInTheDocument()
  })

  it('shows error message when fetch fails', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network error')) as jest.Mock
    render(<SyllabusPanel course={mockCourse} school={mockSchool} />)
    await waitFor(() => expect(screen.getByText(/failed to load syllabus/i)).toBeInTheDocument())
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
npx jest components/__tests__/SyllabusPanel.test.tsx --no-coverage
```
Expected: FAIL — `Cannot find module '../SyllabusPanel'`

- [ ] **Step 3: Create `components/SyllabusPanel.tsx`**

```tsx
'use client'

import { useEffect, useState } from 'react'
import type { Course, School, WeekEntry } from '@/lib/types'

type SyllabusDetail = {
  textbook: string
  objectives: string
  weeks: WeekEntry[]
  assignments: string[]
}

type Props = {
  course: Course | null
  school: School
}

export default function SyllabusPanel({ course, school }: Props) {
  const [syllabus, setSyllabus] = useState<SyllabusDetail | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!course) return
    setSyllabus(null)
    setLoading(true)
    setError(null)

    fetch('/api/syllabus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ school, course }),
    })
      .then((r) => r.json())
      .then((data: SyllabusDetail) => {
        setSyllabus(data)
        setLoading(false)
      })
      .catch(() => {
        setError('Failed to load syllabus')
        setLoading(false)
      })
  }, [course, school])

  if (!course) {
    return (
      <div className="flex items-center justify-center h-full text-[#444] text-sm">
        Select a course from the left to view its syllabus
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-[#555] text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#3b82f6] animate-pulse" />
          Generating syllabus...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full text-red-400 text-sm">
        {error}
      </div>
    )
  }

  if (!syllabus) return null

  return (
    <div className="overflow-y-auto h-full p-6">
      <p className="text-[11px] text-[#555] mb-1">{course.code}</p>
      <h2 className="text-lg font-semibold text-white mb-5">{course.name}</h2>

      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-[#111] rounded-md p-3">
          <p className="text-[11px] text-[#555] mb-1">Duration</p>
          <p className="text-sm text-[#ccc]">{course.duration}</p>
        </div>
        <div className="bg-[#111] rounded-md p-3">
          <p className="text-[11px] text-[#555] mb-1">Prerequisites</p>
          <p className="text-sm text-[#ccc]">{course.prerequisites || 'None'}</p>
        </div>
      </div>

      <section className="mb-6">
        <p className="text-[11px] uppercase tracking-widest text-[#3b82f6] mb-2">Objectives</p>
        <p className="text-sm text-[#888] leading-relaxed">{syllabus.objectives}</p>
      </section>

      <section className="mb-6">
        <p className="text-[11px] uppercase tracking-widest text-[#3b82f6] mb-2">Textbook</p>
        <p className="text-sm text-[#888]">{syllabus.textbook}</p>
      </section>

      <section className="mb-6">
        <p className="text-[11px] uppercase tracking-widest text-[#3b82f6] mb-3">Weekly Schedule</p>
        <div className="flex flex-col gap-2">
          {syllabus.weeks.map((w, i) => (
            <div key={i} className="flex gap-3 text-sm">
              <span className="text-[#555] shrink-0 w-24">{w.range}</span>
              <span className="text-[#888]">{w.topic}</span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <p className="text-[11px] uppercase tracking-widest text-[#3b82f6] mb-2">Assignments</p>
        <ul className="flex flex-col gap-1.5">
          {syllabus.assignments.map((a, i) => (
            <li key={i} className="text-sm text-[#888] flex gap-2">
              <span className="text-[#444] shrink-0">—</span>
              {a}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
```

- [ ] **Step 4: Run test to confirm it passes**

```bash
npx jest components/__tests__/SyllabusPanel.test.tsx --no-coverage
```
Expected: PASS — 4 tests pass.

- [ ] **Step 5: Commit**

```bash
git add components/SyllabusPanel.tsx components/__tests__/SyllabusPanel.test.tsx
git commit -m "feat: add SyllabusPanel with on-demand syllabus fetching"
```

---

## Task 12: CourseDashboard component

**Files:**
- Create: `components/CourseDashboard.tsx`
- Create: `components/__tests__/CourseDashboard.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `components/__tests__/CourseDashboard.test.tsx`:
```tsx
import { render, screen, fireEvent } from '@testing-library/react'
import CourseDashboard from '../CourseDashboard'
import type { DashboardResult } from '@/lib/types'

const mockReplace = jest.fn()
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: mockReplace }) }))

// SyllabusPanel fetches on mount — mock fetch to keep it in loading state
global.fetch = jest.fn().mockResolvedValue({ json: () => new Promise(() => {}) }) as jest.Mock

const mockResult: DashboardResult = {
  school: { name: 'MIT', degree: 'B.S. Computer Science', source: 'https://mit.edu', whyChosen: 'Best OCW.' },
  categories: [
    {
      name: 'Core Requirements',
      courses: [
        { code: '6.001', name: 'SICP', duration: '14 weeks', prerequisites: 'None', tags: [] },
      ],
    },
  ],
}

describe('CourseDashboard', () => {
  it('renders the school name and degree', () => {
    render(<CourseDashboard result={mockResult} />)
    expect(screen.getByText('MIT')).toBeInTheDocument()
    expect(screen.getByText(/B\.S\. Computer Science/i)).toBeInTheDocument()
  })

  it('renders the why-chosen blurb', () => {
    render(<CourseDashboard result={mockResult} />)
    expect(screen.getByText('Best OCW.')).toBeInTheDocument()
  })

  it('renders the course list', () => {
    render(<CourseDashboard result={mockResult} />)
    expect(screen.getByText('SICP')).toBeInTheDocument()
  })

  it('shows syllabus panel placeholder initially', () => {
    render(<CourseDashboard result={mockResult} />)
    expect(screen.getByText(/select a course/i)).toBeInTheDocument()
  })

  it('clears sessionStorage and navigates home on "New search" click', () => {
    const removeItem = jest.spyOn(Storage.prototype, 'removeItem')
    render(<CourseDashboard result={mockResult} />)
    fireEvent.click(screen.getByText(/new search/i))
    expect(removeItem).toHaveBeenCalledWith('dashboardResult')
    expect(mockReplace).toHaveBeenCalledWith('/')
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
npx jest components/__tests__/CourseDashboard.test.tsx --no-coverage
```
Expected: FAIL — `Cannot find module '../CourseDashboard'`

- [ ] **Step 3: Create `components/CourseDashboard.tsx`**

```tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import CourseList from './CourseList'
import SyllabusPanel from './SyllabusPanel'
import type { Course, DashboardResult } from '@/lib/types'

type Props = { result: DashboardResult }

export default function CourseDashboard({ result }: Props) {
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const router = useRouter()
  const total = result.categories.reduce((sum, cat) => sum + cat.courses.length, 0)

  const handleNewSearch = () => {
    sessionStorage.removeItem('dashboardResult')
    router.push('/')
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-[#1a1a1a] shrink-0">
        <div>
          <h1 className="text-base font-semibold text-white">{result.school.name}</h1>
          <p className="text-xs text-[#666] mt-0.5">
            {result.school.degree} · {total} courses
          </p>
        </div>
        <button
          onClick={handleNewSearch}
          className="text-xs text-[#3b82f6] hover:text-blue-400 transition-colors"
        >
          ↩ New search
        </button>
      </div>

      {/* Why this school */}
      <div className="px-6 py-2.5 bg-[#0f1a0f] border-b border-[#1a2a1a] shrink-0">
        <span className="text-xs text-[#4ade80]">✦ Why {result.school.name}: </span>
        <span className="text-xs text-[#6b7280]">{result.school.whyChosen}</span>
      </div>

      {/* Split panel */}
      <div className="flex flex-1 overflow-hidden">
        <div className="w-80 shrink-0 border-r border-[#1a1a1a] overflow-hidden">
          <CourseList
            categories={result.categories}
            selectedCourse={selectedCourse}
            onSelect={setSelectedCourse}
          />
        </div>
        <div className="flex-1 overflow-hidden">
          <SyllabusPanel course={selectedCourse} school={result.school} />
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Run test to confirm it passes**

```bash
npx jest components/__tests__/CourseDashboard.test.tsx --no-coverage
```
Expected: PASS — 5 tests pass.

- [ ] **Step 5: Commit**

```bash
git add components/CourseDashboard.tsx components/__tests__/CourseDashboard.test.tsx
git commit -m "feat: add CourseDashboard split-panel layout"
```

---

## Task 13: Results page

**Files:**
- Create: `app/results/page.tsx`

- [ ] **Step 1: Create `app/results/page.tsx`**

```tsx
'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import ProgressStream from '@/components/ProgressStream'
import CourseDashboard from '@/components/CourseDashboard'
import type { DashboardResult } from '@/lib/types'

function ResultsContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const subject = searchParams.get('subject')
  const [result, setResult] = useState<DashboardResult | null>(null)
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    if (!subject) {
      const stored = sessionStorage.getItem('dashboardResult')
      if (stored) {
        setResult(JSON.parse(stored))
      } else {
        router.replace('/')
      }
    }
    setChecked(true)
  }, [subject, router])

  if (!checked) return null
  if (subject) return <ProgressStream subject={subject} />
  if (result) return <CourseDashboard result={result} />
  return null
}

export default function ResultsPage() {
  return (
    <Suspense>
      <ResultsContent />
    </Suspense>
  )
}
```

Note: `useSearchParams()` must be wrapped in `<Suspense>` in Next.js 16 App Router.

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```
Expected: no errors.

- [ ] **Step 3: Run full test suite**

```bash
npx jest --no-coverage
```
Expected: all tests pass.

- [ ] **Step 4: Commit**

```bash
git add app/results/page.tsx
git commit -m "feat: add results page — handles progress and dashboard states"
```

---

## Task 14: End-to-end wiring and environment setup

**Files:**
- Create: `.env.local` (from `.env.local.example`)
- Modify: `.gitignore` (ensure `.env.local` is ignored)

- [ ] **Step 1: Create `.env.local` with your API keys**

Copy `.env.local.example` to `.env.local` and fill in your keys:
```
ANTHROPIC_API_KEY=sk-ant-...
TAVILY_API_KEY=tvly-...
```

Get a free Tavily key at https://app.tavily.com (1000 searches/month free).

- [ ] **Step 2: Verify `.env.local` is in `.gitignore`**

Open `.gitignore` — it should already contain `.env.local` (create-next-app adds it). If not, add it:
```
.env.local
```

- [ ] **Step 3: Start the dev server**

```bash
npm run dev
```
Expected: server starts at http://localhost:3000 with no errors.

- [ ] **Step 4: Manual end-to-end test**

1. Open http://localhost:3000
2. Type "computer science" and click Search →
3. Verify the progress screen appears with 4 steps lighting up sequentially
4. Verify auto-navigation to the dashboard when step 4 completes
5. Verify the school name, degree, and "why chosen" are shown
6. Verify courses are listed on the left, grouped by category
7. Click any course — verify the syllabus panel loads (shows "Generating syllabus..." then content)
8. Verify clicking "↩ New search" returns to the home screen

- [ ] **Step 5: Final commit**

```bash
git add .env.local.example .gitignore
git commit -m "chore: finalize environment setup and document required API keys"
```

---

## Troubleshooting

**SSE not streaming in browser:** Make sure `export const dynamic = 'force-dynamic'` is at the top of `app/api/search/route.ts`. Next.js caches GET routes by default.

**"Tavily search failed: 401":** Your `TAVILY_API_KEY` is missing or wrong in `.env.local`. Restart `npm run dev` after editing `.env.local`.

**Claude returns invalid JSON:** The system prompt says "Raw JSON only" but Claude occasionally wraps in markdown. If this happens in production, add a JSON extraction step: strip ` ```json ` fences before `JSON.parse()`.

**`useSearchParams` error at build time:** Ensure `app/results/page.tsx` wraps `useSearchParams()` in a `<Suspense>` boundary (already done in Task 13).
