# School Picker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace auto-selection of a school with a user-facing picker that shows only schools with public curricula, then builds the dashboard for the chosen school.

**Architecture:** Split the single SSE pipeline into two phases. Phase 1 runs steps 1–2, emits a `candidates` SSE event with filtered schools, and closes. The user picks a school inline in `ProgressStream`. Phase 2 opens a new SSE with the chosen school name, runs steps 3–4, and emits `result`. `ProgressStream` manages the phase state machine.

**Tech Stack:** Next.js 16 App Router, TypeScript, Tailwind v4, Jest + Testing Library, Anthropic SDK, EventSource (SSE)

---

## File Map

| File | Change |
|------|--------|
| `lib/types.ts` | Add `SchoolCandidate` type |
| `lib/claude.ts` | Add `getSchoolDetails(subject, schoolName)` |
| `lib/demo.ts` | Add `DEMO_CANDIDATES`, `runDemoPhase1`, `runDemoPhase2` |
| `app/api/search/route.ts` | Replace `runPipeline` call with two-phase logic |
| `components/ProgressStream.tsx` | Add phase state machine, candidates state, picker UI, phase 2 SSE |
| `lib/__tests__/claude.test.ts` | Add test for `getSchoolDetails` |
| `components/__tests__/ProgressStream.test.tsx` | Update existing tests, add picker/phase-2 tests |

---

### Task 1: Add `SchoolCandidate` type

**Files:**
- Modify: `lib/types.ts`

- [ ] **Step 1: Add the type**

Open `lib/types.ts` and append after the last type:

```ts
export type SchoolCandidate = {
  name: string
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd "c:/My folder/Code Projects/Degree App"
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add lib/types.ts
git commit -m "feat: add SchoolCandidate type"
```

---

### Task 2: Add `getSchoolDetails` to `lib/claude.ts`

**Files:**
- Modify: `lib/__tests__/claude.test.ts`
- Modify: `lib/claude.ts`

- [ ] **Step 1: Write the failing test**

In `lib/__tests__/claude.test.ts`, update the import on line 9 to include `getSchoolDetails`:

```ts
import { rankSchools, evaluateCurricula, selectSchool, generateCourseList, generateSyllabus, getSchoolDetails } from '../claude'
```

Then append this describe block at the end of the file:

```ts
describe('getSchoolDetails', () => {
  it('returns a School object for the given school name', async () => {
    const expected: School = {
      name: 'MIT',
      degree: 'B.S. Computer Science',
      source: 'https://ocw.mit.edu',
      whyChosen: 'Comprehensive OCW catalog.',
    }
    mockClaudeResponse(expected)
    const school = await getSchoolDetails('computer science', 'MIT')
    expect(school).toEqual(expected)
  })
})
```

- [ ] **Step 2: Run the test to confirm it fails**

```bash
cd "c:/My folder/Code Projects/Degree App"
npx jest lib/__tests__/claude.test.ts --testNamePattern="getSchoolDetails" --no-coverage
```

Expected: FAIL — `getSchoolDetails is not a function` or similar export error.

- [ ] **Step 3: Implement `getSchoolDetails` in `lib/claude.ts`**

Append after the `selectSchool` function (after line 53):

```ts
export async function getSchoolDetails(subject: string, schoolName: string): Promise<School> {
  const text = await askClaude(
    `Return details for the ${subject} degree program at ${schoolName}.\n\nReturn JSON exactly: {"name": "${schoolName}", "degree": "B.S. Computer Science", "source": "https://...", "whyChosen": "1–2 sentence description of why this program is notable."}`
  )
  return JSON.parse(text) as School
}
```

- [ ] **Step 4: Run the test to confirm it passes**

```bash
npx jest lib/__tests__/claude.test.ts --no-coverage
```

Expected: all tests PASS including the new `getSchoolDetails` describe block.

- [ ] **Step 5: Commit**

```bash
git add lib/claude.ts lib/__tests__/claude.test.ts
git commit -m "feat: add getSchoolDetails to claude lib"
```

---

### Task 3: Add phased demo functions to `lib/demo.ts`

**Files:**
- Modify: `lib/demo.ts`

- [ ] **Step 1: Add `SchoolCandidate` to the import at the top of `lib/demo.ts`**

The current import line (line 1) reads:
```ts
import type { DashboardResult, PipelineStep, CourseModule, WeekEntry } from './types'
```

Replace it with:
```ts
import type { DashboardResult, PipelineStep, CourseModule, WeekEntry, SchoolCandidate } from './types'
```

- [ ] **Step 2: Add `DEMO_CANDIDATES` constant and two exported functions**

Append to the end of `lib/demo.ts` (after `getDemoSyllabus`):

```ts
const DEMO_CANDIDATES: SchoolCandidate[] = [
  { name: 'Massachusetts Institute of Technology' },
  { name: 'Harvard University' },
  { name: 'Stanford University' },
]

export async function runDemoPhase1(subject: string, onStep: StepCallback): Promise<SchoolCandidate[]> {
  onStep({ step: 1, status: 'in_progress', message: `Searching for top ${subject} programs...` })
  await sleep(1200)
  onStep({ step: 1, status: 'complete', message: 'Found MIT, Stanford, Harvard, Caltech, Carnegie Mellon' })

  onStep({ step: 2, status: 'in_progress', message: 'Checking public curricula...' })
  await sleep(1000)
  onStep({ step: 2, status: 'complete', message: 'Public curricula found for: MIT, Harvard, Stanford' })

  return DEMO_CANDIDATES
}

export async function runDemoPhase2(subject: string, schoolName: string, onStep: StepCallback): Promise<DashboardResult> {
  const key = getSubjectKey(subject)
  const data = DEMO_DATA[key] ?? DEMO_DATA.default

  onStep({ step: 3, status: 'in_progress', message: 'Loading school curriculum...' })
  await sleep(800)
  onStep({ step: 3, status: 'complete', message: `Loaded ${schoolName}` })

  onStep({ step: 4, status: 'in_progress', message: 'Generating course dashboard...' })
  await sleep(1000)
  const total = data.categories.reduce((sum: number, cat) => sum + cat.courses.length, 0)
  onStep({ step: 4, status: 'complete', message: `Generated ${total} courses across ${data.categories.length} categories` })

  return data
}
```

Note: `sleep` and `getSubjectKey` are already defined earlier in `lib/demo.ts` — do not redefine them.

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add lib/demo.ts
git commit -m "feat: add phased demo pipeline functions"
```

---

### Task 4: Update `/api/search/route.ts` for two-phase flow

**Files:**
- Modify: `app/api/search/route.ts`

- [ ] **Step 1: Replace the file contents**

Replace the entire contents of `app/api/search/route.ts` with:

```ts
import { NextRequest } from 'next/server'
import { searchTavily } from '@/lib/search'
import { rankSchools, evaluateCurricula, getSchoolDetails, generateCourseList } from '@/lib/claude'
import { runDemoPhase1, runDemoPhase2 } from '@/lib/demo'
import type { PipelineStep, DashboardResult, SchoolCandidate } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const subject = request.nextUrl.searchParams.get('subject')
  if (!subject) {
    return new Response('Missing subject parameter', { status: 400 })
  }
  const school = request.nextUrl.searchParams.get('school')

  const isDemo =
    !process.env.ANTHROPIC_API_KEY?.startsWith('sk-ant-') ||
    !process.env.TAVILY_API_KEY?.startsWith('tvly-')
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (
        event: string,
        data: PipelineStep | DashboardResult | { schools: SchoolCandidate[] }
      ) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        )
      }
      const onStep = (step: PipelineStep) => send('step', step)

      try {
        if (school) {
          // Phase 2: build dashboard for chosen school
          let result: DashboardResult
          if (isDemo) {
            result = await runDemoPhase2(subject, school, onStep)
          } else {
            onStep({ step: 3, status: 'in_progress', message: 'Loading school curriculum...' })
            const schoolObj = await getSchoolDetails(subject, school)
            onStep({ step: 3, status: 'complete', message: `Loaded ${schoolObj.name} — ${schoolObj.degree}` })

            onStep({ step: 4, status: 'in_progress', message: 'Generating course dashboard...' })
            const categories = await generateCourseList(schoolObj, subject)
            const total = categories.reduce((sum, cat) => sum + cat.courses.length, 0)
            onStep({ step: 4, status: 'complete', message: `Generated ${total} courses across ${categories.length} categories` })

            result = { school: schoolObj, categories }
          }
          send('result', result)
        } else {
          // Phase 1: find candidate schools
          let candidates: SchoolCandidate[]
          if (isDemo) {
            candidates = await runDemoPhase1(subject, onStep)
          } else {
            onStep({ step: 1, status: 'in_progress', message: `Searching for top ${subject} programs...` })
            const schoolResults = await searchTavily(`best ${subject} degree programs university`, 8)
            const schoolNames = await rankSchools(subject, schoolResults.map((r) => r.content).join('\n\n'))
            onStep({ step: 1, status: 'complete', message: `Found ${schoolNames.join(', ')}` })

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
            const withCurricula = evaluations.filter((e) => e.hasCurriculum)
            onStep({
              step: 2,
              status: 'complete',
              message:
                withCurricula.length > 0
                  ? `Public curricula found for: ${withCurricula.map((e) => e.school).join(', ')}`
                  : 'No public curricula found',
            })
            candidates = withCurricula.map((e) => ({ name: e.school }))
          }
          send('candidates', { schools: candidates })
        }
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

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add app/api/search/route.ts
git commit -m "feat: split search route into two-phase SSE flow"
```

---

### Task 5: Update `ProgressStream` — state machine, picker UI, phase 2

**Files:**
- Modify: `components/ProgressStream.tsx`
- Modify: `components/__tests__/ProgressStream.test.tsx`

- [ ] **Step 1: Write the failing tests first**

Replace the entire contents of `components/__tests__/ProgressStream.test.tsx` with:

```tsx
import { render, screen, fireEvent } from '@testing-library/react'
import ProgressStream from '../ProgressStream'

const mockReplace = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
}))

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

const mockESInstances: MockEventSource[] = []

beforeEach(() => {
  mockReplace.mockClear()
  mockESInstances.length = 0
  global.EventSource = jest.fn().mockImplementation((url: string) => {
    const es = new MockEventSource(url)
    mockESInstances.push(es)
    return es
  }) as unknown as typeof EventSource
})

describe('ProgressStream', () => {
  it('renders all 4 steps in pending state initially', () => {
    render(<ProgressStream subject="computer science" />)
    expect(screen.getByText(/searching for top/i)).toBeInTheDocument()
    expect(screen.getByText(/checking public curricula/i)).toBeInTheDocument()
    expect(screen.getByText(/loading school curriculum/i)).toBeInTheDocument()
    expect(screen.getByText(/generating course dashboard/i)).toBeInTheDocument()
  })

  it('opens phase 1 EventSource with the subject encoded in URL', () => {
    render(<ProgressStream subject="computer science" />)
    expect(global.EventSource).toHaveBeenCalledWith(
      '/api/search?subject=computer%20science'
    )
  })

  it('updates step text when a step event arrives', () => {
    render(<ProgressStream subject="economics" />)
    mockESInstances[0].emit('step', { step: 1, status: 'complete', message: 'Found MIT, Harvard' })
    expect(screen.getByText('Found MIT, Harvard')).toBeInTheDocument()
  })

  it('shows school picker when candidates event arrives', () => {
    render(<ProgressStream subject="computer science" />)
    mockESInstances[0].emit('candidates', { schools: [{ name: 'MIT' }, { name: 'Stanford' }] })
    expect(screen.getByText(/choose a school/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'MIT' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Stanford' })).toBeInTheDocument()
  })

  it('opens phase 2 EventSource with school param when a school is clicked', () => {
    render(<ProgressStream subject="computer science" />)
    mockESInstances[0].emit('candidates', { schools: [{ name: 'MIT' }] })
    fireEvent.click(screen.getByRole('button', { name: 'MIT' }))
    expect(global.EventSource).toHaveBeenCalledWith(
      '/api/search?subject=computer%20science&school=MIT'
    )
  })

  it('stores result in sessionStorage and navigates after school is picked and result arrives', () => {
    const setItem = jest.spyOn(Storage.prototype, 'setItem')
    render(<ProgressStream subject="economics" />)
    mockESInstances[0].emit('candidates', { schools: [{ name: 'Harvard University' }] })
    fireEvent.click(screen.getByRole('button', { name: 'Harvard University' }))
    const result = { school: { name: 'Harvard University' }, categories: [] }
    mockESInstances[1].emit('result', result)
    expect(setItem).toHaveBeenCalledWith('dashboardResult', JSON.stringify(result))
    expect(mockReplace).toHaveBeenCalledWith('/results')
  })

  it('shows error when candidates event arrives with empty schools array', () => {
    render(<ProgressStream subject="unknownsubject" />)
    mockESInstances[0].emit('candidates', { schools: [] })
    expect(screen.getByText(/no public curricula found/i)).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npx jest components/__tests__/ProgressStream.test.tsx --no-coverage
```

Expected: several FAIL — the picker tests will fail because `ProgressStream` doesn't have picker logic yet. The step-3 label test will also fail ("loading school curriculum" not found).

- [ ] **Step 3: Replace `components/ProgressStream.tsx` with the updated implementation**

Replace the entire contents of `components/ProgressStream.tsx` with:

```tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useRouter } from 'next/navigation'
import type { PipelineStep, DashboardResult, SchoolCandidate } from '@/lib/types'

const INITIAL_STEPS: PipelineStep[] = [
  { step: 1, status: 'pending', message: 'Searching for top programs' },
  { step: 2, status: 'pending', message: 'Checking public curricula' },
  { step: 3, status: 'pending', message: 'Loading school curriculum...' },
  { step: 4, status: 'pending', message: 'Generating course dashboard' },
]

type Phase = 'searching' | 'picking' | 'building' | 'done'

type Props = { subject: string }

export default function ProgressStream({ subject }: Props) {
  const [steps, setSteps] = useState<PipelineStep[]>(INITIAL_STEPS)
  const [error, setError] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>('searching')
  const [candidates, setCandidates] = useState<SchoolCandidate[]>([])
  const [selectedSchool, setSelectedSchool] = useState<string | null>(null)
  const router = useRouter()
  const receivedResult = useRef(false)

  const updateStep = (data: PipelineStep) => {
    flushSync(() => {
      setSteps((prev) => prev.map((s) => (s.step === data.step ? data : s)))
    })
  }

  // Phase 1: find candidate schools
  useEffect(() => {
    const es = new EventSource(`/api/search?subject=${encodeURIComponent(subject)}`)

    es.addEventListener('step', (e: MessageEvent) => {
      const data: PipelineStep = JSON.parse(e.data)
      if (data.status === 'error') {
        setError(data.message ?? 'Pipeline failed')
        es.close()
        return
      }
      updateStep(data)
    })

    es.addEventListener('candidates', (e: MessageEvent) => {
      const data: { schools: SchoolCandidate[] } = JSON.parse(e.data)
      if (data.schools.length === 0) {
        setError('No public curricula found. Try a different subject.')
        es.close()
        return
      }
      flushSync(() => setCandidates(data.schools))
      setPhase('picking')
      es.close()
    })

    es.addEventListener('error', () => {
      setError('Something went wrong. Please try again.')
      es.close()
    })

    return () => es.close()
  }, [subject])

  // Phase 2: build dashboard for chosen school
  const handlePickSchool = (schoolName: string) => {
    setSelectedSchool(schoolName)
    setPhase('building')

    const es = new EventSource(
      `/api/search?subject=${encodeURIComponent(subject)}&school=${encodeURIComponent(schoolName)}`
    )

    es.addEventListener('step', (e: MessageEvent) => {
      const data: PipelineStep = JSON.parse(e.data)
      if (data.status === 'error') {
        setError(data.message ?? 'Pipeline failed')
        es.close()
        return
      }
      updateStep(data)
    })

    es.addEventListener('result', (e: MessageEvent) => {
      receivedResult.current = true
      const result: DashboardResult = JSON.parse(e.data)
      sessionStorage.setItem('dashboardResult', JSON.stringify(result))
      es.close()
      router.replace('/results')
    })

    es.addEventListener('error', () => {
      if (receivedResult.current) return
      setError('Something went wrong. Please try again.')
      es.close()
    })
  }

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

        {phase === 'picking' && (
          <div className="mt-4 flex flex-col gap-2">
            <p className="text-[10px] uppercase tracking-widest text-[#555] mb-1">Choose a school</p>
            {candidates.map((c) => (
              <button
                key={c.name}
                onClick={() => handlePickSchool(c.name)}
                className="text-left text-sm px-4 py-3 rounded-md border border-[#222] text-[#888] hover:border-[#3b82f6] hover:text-white transition-colors"
              >
                {c.name}
              </button>
            ))}
          </div>
        )}

        {phase === 'building' && selectedSchool && (
          <p className="text-xs text-[#555] mt-2 pl-8">↳ {selectedSchool}</p>
        )}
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

- [ ] **Step 4: Run all tests to confirm they pass**

```bash
npx jest components/__tests__/ProgressStream.test.tsx --no-coverage
```

Expected: all 6 tests PASS.

- [ ] **Step 5: Run the full test suite to check for regressions**

```bash
npx jest --no-coverage
```

Expected: all tests PASS. If `claude.test.ts` fails on the `selectSchool` import, verify `selectSchool` is still exported from `lib/claude.ts` (it should be — we only added `getSchoolDetails`, did not remove anything).

- [ ] **Step 6: Commit**

```bash
git add components/ProgressStream.tsx components/__tests__/ProgressStream.test.tsx
git commit -m "feat: add school picker to ProgressStream with two-phase SSE"
```

---

## Verification

After all tasks are committed, start the dev server and smoke-test the full flow:

```bash
npm run dev
```

1. Open `http://localhost:3000`, type a subject, click Search
2. Steps 1–2 animate and complete
3. School picker appears below the steps with 2–3 options (demo: MIT, Harvard, Stanford)
4. Click a school → picker disappears, replaced by `↳ <school name>`
5. Steps 3–4 animate and complete
6. Navigates to `/results` with the chosen school's dashboard
