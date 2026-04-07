# Course Learning Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a "Start the Course" button to the syllabus panel that navigates to `/course/[courseCode]`, a page that generates and displays a module-per-week AI learning plan with theory explanations and interactive multiple-choice questions.

**Architecture:** The course page is a client component that reads `DashboardResult` from `sessionStorage`, fetches the syllabus from the existing `/api/syllabus` endpoint, then calls a new `/api/course-plan` endpoint which returns `CourseModule[]` (one per week). All modules arrive at once after a single loading wait. Demo mode returns hardcoded modules without calling Claude.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4 (`@import "tailwindcss"`), `useParams()` hook for client-side dynamic route access.

---

## File Map

| Action | File | Responsibility |
|--------|------|---------------|
| Modify | `lib/types.ts` | Add `ModuleQuestion` and `CourseModule` types |
| Modify | `lib/claude.ts` | Add `generateCoursePlan()` function |
| Modify | `lib/demo.ts` | Add `DEMO_COURSE_PLANS` data and `getDemoCoursePlan()` |
| Create | `app/api/course-plan/route.ts` | POST endpoint — returns `{ modules: CourseModule[] }` |
| Create | `app/course/[courseCode]/page.tsx` | Course learning page — loading, modules, MCQ interaction |
| Modify | `components/SyllabusPanel.tsx` | Add "Start the Course" button |

---

## Task 1: Add Types

**Files:**
- Modify: `lib/types.ts`

- [ ] **Step 1: Add `ModuleQuestion` and `CourseModule` to `lib/types.ts`**

Append to the end of `lib/types.ts`:

```ts
export type ModuleQuestion = {
  question: string
  options: string[]  // exactly 4
  correct: number    // index 0–3
}

export type CourseModule = {
  weekRange: string  // e.g. "Weeks 1–2"
  title: string
  theory: string     // 2–3 paragraphs
  questions: ModuleQuestion[]  // exactly 3
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `cd "c:/My folder/Code Projects/Degree App" && npx tsc --noEmit`
Expected: no errors

- [ ] **Step 3: Commit**

```bash
git -C "c:/My folder/Code Projects/Degree App" add lib/types.ts
git -C "c:/My folder/Code Projects/Degree App" commit -m "feat: add ModuleQuestion and CourseModule types"
```

---

## Task 2: Add `generateCoursePlan` to Claude lib

**Files:**
- Modify: `lib/claude.ts`

- [ ] **Step 1: Add import for new types at top of `lib/claude.ts`**

The existing import line is:
```ts
import type { School, Course, Category, WeekEntry } from './types'
```

Replace with:
```ts
import type { School, Course, Category, WeekEntry, CourseModule } from './types'
```

- [ ] **Step 2: Append `generateCoursePlan` to `lib/claude.ts`**

```ts
export async function generateCoursePlan(
  school: School,
  course: Course,
  weeks: WeekEntry[]
): Promise<CourseModule[]> {
  const weekList = weeks.map((w) => `${w.range}: ${w.topic}`).join('\n')
  const text = await askClaude(
    `Generate a learning plan for ${course.code}: ${course.name} at ${school.name} (${school.degree}).

For each syllabus week below, produce one learning module with:
- weekRange: the week range string exactly as given
- title: a concise topic title (5–8 words)
- theory: 2–3 paragraphs explaining the key concepts, written for a student encountering this material for the first time
- questions: exactly 3 multiple-choice questions, each with exactly 4 options and a correct index (0–3)

Syllabus weeks:
${weekList}

Return JSON exactly:
{"modules": [{"weekRange": "Weeks 1–2", "title": "...", "theory": "...", "questions": [{"question": "...", "options": ["A", "B", "C", "D"], "correct": 0}]}]}`
  )
  return (JSON.parse(text) as { modules: CourseModule[] }).modules
}
```

- [ ] **Step 3: Verify TypeScript compiles**

Run: `cd "c:/My folder/Code Projects/Degree App" && npx tsc --noEmit`
Expected: no errors

- [ ] **Step 4: Commit**

```bash
git -C "c:/My folder/Code Projects/Degree App" add lib/claude.ts
git -C "c:/My folder/Code Projects/Degree App" commit -m "feat: add generateCoursePlan to claude lib"
```

---

## Task 3: Add Demo Course Plan Data

**Files:**
- Modify: `lib/demo.ts`

- [ ] **Step 1: Add `CourseModule` to the import in `lib/demo.ts`**

The existing import:
```ts
import type { DashboardResult, PipelineStep } from './types'
```

Replace with:
```ts
import type { DashboardResult, PipelineStep, CourseModule, WeekEntry } from './types'
```

- [ ] **Step 2: Add `DEMO_COURSE_PLANS` constant and `getDemoCoursePlan` function**

Add this block before the `getSubjectKey` function in `lib/demo.ts`:

```ts
const DEMO_COURSE_PLANS: Record<string, CourseModule[]> = {
  '6.001': [
    {
      weekRange: 'Weeks 1–2',
      title: 'Building Abstractions with Procedures',
      theory: `Programming begins with the idea of combining simple operations into compound ones. In Scheme, the substitution model lets us evaluate expressions by replacing formal parameters with argument values. Recursive procedures define computations by reducing problems to smaller versions of themselves — for example, computing factorial(5) reduces to 5 × factorial(4), and so on down to the base case.\n\nThe distinction between recursive processes and iterative processes is subtle but important. A recursive process grows and contracts — it builds up a chain of deferred operations before executing them. An iterative process, by contrast, carries all its state in explicit variables and can be run in constant space, even when expressed as a recursive procedure.\n\nMastering this distinction is foundational. When you write a tail-recursive procedure, you're not just changing syntax — you're changing the shape of the computation itself. The interpreter can then run it as efficiently as a loop.`,
      questions: [
        {
          question: 'What does the substitution model describe?',
          options: [
            'How formal parameters are replaced by argument values during evaluation',
            'How memory is allocated for each function call',
            'How loops are converted into recursion',
            'How the interpreter checks types at runtime',
          ],
          correct: 0,
        },
        {
          question: 'Which characteristic distinguishes an iterative process from a recursive process?',
          options: [
            'Iterative processes must use loops rather than function calls',
            'Iterative processes carry all state in explicit variables and run in constant space',
            'Iterative processes always run faster than recursive ones',
            'Iterative processes cannot be expressed as recursive procedures',
          ],
          correct: 1,
        },
        {
          question: 'What is a tail-recursive procedure?',
          options: [
            'A procedure that always returns 0 as its base case',
            'A procedure that calls itself more than once per invocation',
            'A procedure whose recursive call is the last operation, allowing constant-space execution',
            'A procedure that avoids recursion entirely',
          ],
          correct: 2,
        },
      ],
    },
    {
      weekRange: 'Weeks 3–4',
      title: 'Higher-Order Functions, Lambda, and Closures',
      theory: `Higher-order functions treat procedures as first-class values — they can be passed as arguments, returned as results, and stored in data structures. This elevates abstraction to a new level: instead of writing a separate function for each numeric operation, you can write a single function that accepts the operation as a parameter.\n\nLambda expressions create anonymous procedures on the spot. Writing (lambda (x) (* x x)) produces a squaring function without naming it. This is useful when you need a short-lived procedure as an argument to map, filter, or fold.\n\nClosures are the mechanism that makes higher-order functions powerful. When a procedure is created inside another procedure, it captures the surrounding environment — the bindings visible at the time of its creation. This allows functions to carry private state, enabling patterns like generators and memoization without explicit mutable variables.`,
      questions: [
        {
          question: 'What makes a function "higher-order"?',
          options: [
            'It performs more arithmetic operations than a regular function',
            'It takes other functions as arguments or returns functions as results',
            'It is defined at the top level of a program',
            'It is compiled rather than interpreted',
          ],
          correct: 1,
        },
        {
          question: 'What does a closure capture?',
          options: [
            'Only the arguments passed to the enclosing function',
            'The entire source code of the program',
            'The environment (variable bindings) present at the time the closure is created',
            'A copy of all global variables',
          ],
          correct: 2,
        },
        {
          question: 'Which expression creates an anonymous squaring function in Scheme?',
          options: [
            '(define square (x) (* x x))',
            '(lambda (x) (* x x))',
            '(fun x -> x * x)',
            '(anon (x) (multiply x x))',
          ],
          correct: 1,
        },
      ],
    },
    {
      weekRange: 'Weeks 5–6',
      title: 'Building Abstractions with Data — Pairs, Lists, Trees',
      theory: `Data abstraction separates how data is used from how it is represented. A rational number can be represented as a pair of integers, but users of the rational-number package should not need to know this — they interact only through the constructors and selectors (make-rat, numer, denom). This principle of abstraction barriers is central to managing complexity.\n\nPairs are the fundamental compound data structure in Scheme. The operations cons, car, and cdr combine and decompose pairs. Lists are built from nested pairs: (list 1 2 3) is shorthand for (cons 1 (cons 2 (cons 3 '()))). Recursive list procedures mirror the recursive structure of lists — process the first element, recurse on the rest.\n\nTrees are lists whose elements may themselves be lists. Many list procedures generalize to trees: count-leaves traverses a tree recursively, branching when it encounters a sublist. Understanding how to process hierarchical data structures by structural recursion is a skill that transfers to virtually every programming language.`,
      questions: [
        {
          question: 'What is the purpose of data abstraction barriers?',
          options: [
            'To make code run faster by hiding implementation details from the CPU',
            'To separate how data is used from how it is internally represented',
            'To prevent other programmers from reading your code',
            'To enforce strict type checking at compile time',
          ],
          correct: 1,
        },
        {
          question: 'What does (cons 1 (cons 2 (cons 3 \'()))) produce?',
          options: [
            'The number 123',
            'A pair whose car is 1 and cdr is 2',
            'The list (1 2 3)',
            'An error because cons takes only two arguments',
          ],
          correct: 2,
        },
        {
          question: 'How does a tree differ from a flat list in Scheme?',
          options: [
            'A tree uses a different data type than a list',
            'A tree is a list whose elements may themselves be lists',
            'A tree is always sorted, while a list is unsorted',
            'A tree stores only numbers, while a list stores any values',
          ],
          correct: 1,
        },
      ],
    },
    {
      weekRange: 'Weeks 7–8',
      title: 'Symbolic Data, Quotation, and Metacircular Evaluation',
      theory: `Symbolic computation lets programs manipulate symbols as data, not just as variable names. The quote special form (or the shorthand \'symbol) tells the interpreter to treat its argument as a literal symbol rather than evaluating it. This makes it possible to write programs that reason about expressions — such as a symbolic differentiator that knows d/dx(x²) = 2x.\n\nThe metacircular evaluator implements Scheme in Scheme itself. It clarifies the evaluation model by making it explicit: eval dispatches on expression type, apply handles procedure application. Understanding this interpreter deepens your mental model of every language you'll ever use — the cycle of eval and apply is universal.\n\nEnvironments are the data structures the evaluator uses to track variable bindings. Each frame extends an enclosing environment, forming a chain. Variable lookup walks this chain until it finds a binding or reaches the global environment. This mechanism is exactly what gives closures their behavior.`,
      questions: [
        {
          question: 'What does the quote special form do?',
          options: [
            'Evaluates its argument twice',
            'Suppresses evaluation, treating the argument as literal data',
            'Converts a number to a string',
            'Defines a new variable in the current environment',
          ],
          correct: 1,
        },
        {
          question: 'In the metacircular evaluator, what is the role of apply?',
          options: [
            'It parses source code into an abstract syntax tree',
            'It handles procedure application — binding arguments to parameters and evaluating the body',
            'It reads expressions from a file',
            'It converts tail calls into loops',
          ],
          correct: 1,
        },
        {
          question: 'How does the evaluator look up the value of a variable?',
          options: [
            'It scans all frames globally without any order',
            'It always looks in the global environment first',
            'It walks the environment chain from the current frame outward until it finds a binding',
            'It raises an error and asks the user to provide the value',
          ],
          correct: 2,
        },
      ],
    },
    {
      weekRange: 'Weeks 9–10',
      title: 'Modularity, Objects, and State',
      theory: `Introducing assignment (set!) into a language fundamentally changes its character. Without mutation, the same expression always returns the same value — the substitution model holds. With mutation, a procedure may return different results on successive calls, because internal state has changed. This is the foundation of object-oriented programming.\n\nObjects encapsulate state within procedures. A bank account object closes over a balance variable; deposit and withdraw modify it. External code interacts only through the account's message-passing interface, not by reaching into its internals. This is encapsulation.\n\nThe price of state is complexity. The substitution model breaks down — you must now reason about when operations occur and what order matters. Concurrency, race conditions, and the need for synchronization all follow from shared mutable state. Appreciating this cost helps you choose when assignment is worth it and when a functional style is cleaner.`,
      questions: [
        {
          question: 'Why does introducing assignment break the substitution model?',
          options: [
            'Assignment changes the syntax of expressions',
            'The same expression may return different values on successive calls due to changed internal state',
            'Assignment requires a new type of environment frame',
            'The substitution model never worked — assignment just exposes the flaw',
          ],
          correct: 1,
        },
        {
          question: 'What does encapsulation mean in the context of objects?',
          options: [
            'Storing all variables in a global table',
            'Hiding internal state so external code interacts only through a defined interface',
            'Preventing any modification of data after creation',
            'Converting procedures to data at compile time',
          ],
          correct: 1,
        },
        {
          question: 'What is a key risk introduced by shared mutable state?',
          options: [
            'Programs become too short to understand',
            'The language can no longer define recursive procedures',
            'Race conditions arise when multiple processes modify the same state concurrently',
            'Higher-order functions stop working correctly',
          ],
          correct: 2,
        },
      ],
    },
    {
      weekRange: 'Weeks 11–12',
      title: 'Streams and Lazy Evaluation',
      theory: `Streams are lazy lists — sequences whose elements are computed only when needed. The key operation is delay, which wraps a computation in a thunk (a zero-argument lambda), and force, which evaluates the thunk. The stream's tail is a promise that is forced only when accessed, not when the stream is constructed.\n\nThis laziness enables infinite sequences. You can define (integers-from n) as a stream of all integers starting at n — it never terminates, but any finite prefix can be computed in finite time. Operations like stream-filter and stream-map work over potentially infinite streams, producing new lazy streams.\n\nStreams blur the distinction between data and computation. A stream of Fibonacci numbers looks like a data structure, but it is really a program that generates values on demand. This pattern reappears in many forms: generators in Python, lazy sequences in Clojure, async iterables in JavaScript.`,
      questions: [
        {
          question: 'What is a "thunk" in the context of lazy evaluation?',
          options: [
            'A special kind of recursive procedure',
            'A zero-argument lambda that wraps a deferred computation',
            'A data structure for storing key-value pairs',
            'A tail-recursive loop construct',
          ],
          correct: 1,
        },
        {
          question: 'How can a stream represent an infinite sequence?',
          options: [
            'By pre-computing all elements at startup and storing them in memory',
            'By producing only a finite prefix and discarding the rest',
            'By computing each element on demand via lazy evaluation, so only accessed elements are ever computed',
            'By using a special infinity data type built into the language',
          ],
          correct: 2,
        },
        {
          question: 'Which real-world construct most directly corresponds to Scheme streams?',
          options: [
            'Hash tables in Python',
            'Static arrays in C',
            'Generator functions in Python or async iterables in JavaScript',
            'Integer literals in any language',
          ],
          correct: 2,
        },
      ],
    },
    {
      weekRange: 'Weeks 13–14',
      title: 'Metalinguistic Abstraction — Interpreters and Compilation',
      theory: `The ultimate form of abstraction is inventing a new language tailored to a problem domain. A language's evaluator defines its semantics — change the evaluator and you change the language. The metacircular evaluator from weeks 7–8 can be extended: add non-deterministic evaluation (amb), lazy semantics, or logic programming, each by modifying eval and apply.\n\nCompilation translates high-level source code to low-level target code. A simple compiler for Scheme to register-machine instructions works by analyzing expressions at compile time and emitting code that performs the same computation without the overhead of interpretation at runtime. Understanding compilation clarifies what the interpreter was doing implicitly — allocation, environment lookup, argument passing — by making each step explicit.\n\nThis capstone topic ties the course together. You have seen that programs are data, that evaluators are programs, and that by building interpreters and compilers you can create any language you need. This is the power of Lisp, and the deepest lesson of 6.001.`,
      questions: [
        {
          question: 'What does modifying an evaluator achieve?',
          options: [
            'It only changes how errors are displayed',
            'It changes the semantics of the language being interpreted',
            'It speeds up parsing but not evaluation',
            'It modifies the underlying hardware instructions',
          ],
          correct: 1,
        },
        {
          question: 'What is the primary advantage of compilation over interpretation?',
          options: [
            'Compiled code is easier to read than interpreted code',
            'Compilation removes the need for variables',
            'Compilation performs analysis at compile time and eliminates interpretation overhead at runtime',
            'Compiled programs cannot have bugs',
          ],
          correct: 2,
        },
        {
          question: 'Which insight best captures the theme of metalinguistic abstraction?',
          options: [
            'Every program should be rewritten in assembly for maximum performance',
            'Programs are data, evaluators are programs, and you can build any language you need',
            'Only one programming language is necessary for all problems',
            'Recursion should always be replaced by iteration',
          ],
          correct: 1,
        },
      ],
    },
  ],
}

const GENERIC_MODULE_FALLBACK = (weekRange: string, topic: string): CourseModule => ({
  weekRange,
  title: topic.split('—')[0].split('–')[0].trim(),
  theory: `This module covers the foundational concepts of ${topic.toLowerCase()}. Understanding these ideas is essential for building a solid grasp of the subject. You will explore the theoretical underpinnings and see how they connect to practical applications in the field.\n\nAs you work through this material, focus on understanding the underlying principles rather than memorising surface-level details. The connections between concepts will become clearer as you progress through the course and revisit earlier ideas from new angles.\n\nBy the end of this module you should be able to explain the core concepts in your own words, apply them to straightforward problems, and identify where they appear in broader contexts.`,
  questions: [
    {
      question: `What is the primary goal when studying ${topic.split('—')[0].trim().toLowerCase()}?`,
      options: [
        'To understand the underlying principles and how they connect to the broader subject',
        'To memorise definitions without applying them',
        'To skip foundational material and jump to advanced topics',
        'To focus only on passing exams without deeper understanding',
      ],
      correct: 0,
    },
    {
      question: 'Which learning strategy is most effective for mastering new theoretical concepts?',
      options: [
        'Reading the material once quickly and moving on',
        'Avoiding practice problems until the final exam',
        'Connecting new ideas to prior knowledge and working through examples actively',
        'Focusing only on memorising formulas',
      ],
      correct: 2,
    },
    {
      question: 'What does mastery of a concept typically require?',
      options: [
        'A single reading of the textbook chapter',
        'No practice — intuition develops automatically',
        'Active engagement, spaced practice, and the ability to apply ideas to new problems',
        'Avoiding difficult problems until they become easy on their own',
      ],
      correct: 2,
    },
  ],
})

export function getDemoCoursePlan(courseCode: string, weeks: WeekEntry[]): CourseModule[] {
  const hardcoded = DEMO_COURSE_PLANS[courseCode]
  if (hardcoded) return hardcoded
  return weeks.map((w) => GENERIC_MODULE_FALLBACK(w.range, w.topic))
}
```

- [ ] **Step 3: Verify TypeScript compiles**

Run: `cd "c:/My folder/Code Projects/Degree App" && npx tsc --noEmit`
Expected: no errors

- [ ] **Step 4: Commit**

```bash
git -C "c:/My folder/Code Projects/Degree App" add lib/demo.ts
git -C "c:/My folder/Code Projects/Degree App" commit -m "feat: add getDemoCoursePlan with 6.001 hardcoded modules"
```

---

## Task 4: Create `/api/course-plan` Endpoint

**Files:**
- Create: `app/api/course-plan/route.ts`

- [ ] **Step 1: Create the file**

```ts
import { NextRequest, NextResponse } from 'next/server'
import { generateCoursePlan } from '@/lib/claude'
import { getDemoCoursePlan } from '@/lib/demo'
import type { School, Course, WeekEntry } from '@/lib/types'

export async function POST(request: NextRequest) {
  const body: { school: School; course: Course; weeks: WeekEntry[] } = await request.json()

  if (!body.school || !body.course || !body.weeks) {
    return NextResponse.json({ error: 'Missing school, course, or weeks' }, { status: 400 })
  }

  const isDemo =
    !process.env.ANTHROPIC_API_KEY?.startsWith('sk-ant-') ||
    !process.env.TAVILY_API_KEY?.startsWith('tvly-')

  if (isDemo) {
    return NextResponse.json({ modules: getDemoCoursePlan(body.course.code, body.weeks) })
  }

  try {
    const modules = await generateCoursePlan(body.school, body.course, body.weeks)
    return NextResponse.json({ modules })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate course plan'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `cd "c:/My folder/Code Projects/Degree App" && npx tsc --noEmit`
Expected: no errors

- [ ] **Step 3: Smoke test in browser (dev server must be running)**

With `npm run dev` running, in a new terminal:

```bash
curl -s -X POST http://localhost:3000/api/course-plan \
  -H "Content-Type: application/json" \
  -d '{"school":{"name":"MIT","degree":"B.S. CS","source":"","whyChosen":""},"course":{"code":"6.001","name":"SICP","duration":"14 weeks","prerequisites":"None","tags":[]},"weeks":[{"range":"Weeks 1-2","topic":"Recursion"}]}' \
  | head -c 200
```

Expected: JSON starting with `{"modules":[{` and containing `weekRange` and `questions`.

- [ ] **Step 4: Commit**

```bash
git -C "c:/My folder/Code Projects/Degree App" add app/api/course-plan/route.ts
git -C "c:/My folder/Code Projects/Degree App" commit -m "feat: add /api/course-plan endpoint"
```

---

## Task 5: Create the Course Learning Page

**Files:**
- Create: `app/course/[courseCode]/page.tsx`

- [ ] **Step 1: Create `app/course/[courseCode]/page.tsx`**

```tsx
'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import type { Course, School, WeekEntry, CourseModule, DashboardResult } from '@/lib/types'

type SyllabusData = {
  textbook: string
  objectives: string
  weeks: WeekEntry[]
  assignments: string[]
}

export default function CoursePage() {
  const params = useParams<{ courseCode: string }>()
  const courseCode = decodeURIComponent(params.courseCode)
  const router = useRouter()

  const [course, setCourse] = useState<Course | null>(null)
  const [school, setSchool] = useState<School | null>(null)
  const [modules, setModules] = useState<CourseModule[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const stored = sessionStorage.getItem('dashboardResult')
    if (!stored) {
      router.replace('/')
      return
    }

    const result: DashboardResult = JSON.parse(stored)
    const found = result.categories.flatMap((c) => c.courses).find((c) => c.code === courseCode)

    if (!found) {
      router.replace('/results')
      return
    }

    setCourse(found)
    setSchool(result.school)

    fetch('/api/syllabus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ school: result.school, course: found }),
    })
      .then((r) => r.json())
      .then((syllabus: SyllabusData) =>
        fetch('/api/course-plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ school: result.school, course: found, weeks: syllabus.weeks }),
        })
      )
      .then((r) => r.json())
      .then((data: { modules: CourseModule[] }) => setModules(data.modules))
      .catch(() => setError('Failed to build your learning plan.'))
  }, [courseCode, router])

  if (error) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <button
            onClick={() => router.back()}
            className="text-sm text-[#555] hover:text-white transition-colors"
          >
            ← Go back
          </button>
        </div>
      </div>
    )
  }

  if (!modules || !course || !school) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-5 h-5 rounded-full border-2 border-[#3b82f6] border-t-transparent animate-spin" />
          <p className="text-[#555] text-sm">Building your learning plan...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Header */}
      <div className="border-b border-[#1a1a1a] px-6 py-4 flex items-start gap-4">
        <button
          onClick={() => router.back()}
          className="text-[#555] hover:text-white transition-colors mt-0.5 shrink-0"
          aria-label="Go back"
        >
          ←
        </button>
        <div>
          <p className="text-[11px] text-[#555] mb-0.5">{course.code}</p>
          <h1 className="text-lg font-semibold text-white leading-tight">{course.name}</h1>
          <p className="text-xs text-[#444] mt-0.5">{school.name} · {school.degree}</p>
        </div>
      </div>

      {/* Modules */}
      <div className="max-w-3xl mx-auto px-6 py-8 flex flex-col gap-8">
        {modules.map((mod, modIdx) => (
          <ModuleCard key={modIdx} mod={mod} modIdx={modIdx} />
        ))}
      </div>
    </div>
  )
}

function ModuleCard({ mod, modIdx }: { mod: CourseModule; modIdx: number }) {
  const [answers, setAnswers] = useState<Record<number, number>>({})

  const handleAnswer = (qIdx: number, optIdx: number) => {
    if (answers[qIdx] !== undefined) return
    setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
  }

  return (
    <div className="border border-[#1a1a1a] rounded-lg overflow-hidden">
      {/* Module header */}
      <div className="bg-[#111] px-5 py-4 flex items-center gap-3">
        <span className="text-[10px] font-medium text-[#3b82f6] bg-[#3b82f6]/10 px-2 py-0.5 rounded-full border border-[#3b82f6]/20">
          {mod.weekRange}
        </span>
        <h2 className="text-sm font-semibold text-white">{mod.title}</h2>
      </div>

      <div className="px-5 py-5 flex flex-col gap-6">
        {/* Theory */}
        <section>
          <p className="text-[10px] uppercase tracking-widest text-[#3b82f6] mb-3">Concepts</p>
          <div className="flex flex-col gap-3">
            {mod.theory.split('\n').filter(Boolean).map((para, i) => (
              <p key={i} className="text-sm text-[#888] leading-relaxed">{para}</p>
            ))}
          </div>
        </section>

        {/* Questions */}
        <section>
          <p className="text-[10px] uppercase tracking-widest text-[#3b82f6] mb-4">Practice</p>
          <div className="flex flex-col gap-6">
            {mod.questions.map((q, qIdx) => {
              const selected = answers[qIdx]
              const answered = selected !== undefined
              return (
                <div key={qIdx}>
                  <p className="text-sm text-white mb-3 leading-snug">
                    <span className="text-[#555] mr-2">{qIdx + 1}.</span>
                    {q.question}
                  </p>
                  <div className="flex flex-col gap-2">
                    {q.options.map((opt, optIdx) => {
                      let className =
                        'text-left text-sm px-4 py-2.5 rounded-md border transition-colors '
                      if (!answered) {
                        className += 'border-[#222] text-[#888] hover:border-[#444] hover:text-white cursor-pointer'
                      } else if (optIdx === q.correct) {
                        className += 'border-green-800 bg-green-900/20 text-green-400 cursor-default'
                      } else if (optIdx === selected) {
                        className += 'border-red-800 bg-red-900/20 text-red-400 cursor-default'
                      } else {
                        className += 'border-[#1a1a1a] text-[#444] cursor-default'
                      }
                      return (
                        <button
                          key={optIdx}
                          className={className}
                          onClick={() => handleAnswer(qIdx, optIdx)}
                          disabled={answered}
                        >
                          <span className="text-[#555] mr-2">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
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
git -C "c:/My folder/Code Projects/Degree App" add "app/course"
git -C "c:/My folder/Code Projects/Degree App" commit -m "feat: add course learning page with modules and MCQs"
```

---

## Task 6: Add "Start the Course" Button to SyllabusPanel

**Files:**
- Modify: `components/SyllabusPanel.tsx`

- [ ] **Step 1: Add `useRouter` import to `SyllabusPanel.tsx`**

The existing import line:
```ts
import { useEffect, useState } from 'react'
```

Replace with:
```ts
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
```

- [ ] **Step 2: Add `router` inside the component**

The existing first line of the component body:
```ts
const [syllabus, setSyllabus] = useState<SyllabusDetail | null>(null)
```

Replace with:
```ts
const router = useRouter()
const [syllabus, setSyllabus] = useState<SyllabusDetail | null>(null)
```

- [ ] **Step 3: Add the button at the bottom of the syllabus content**

The closing `</div>` of the main container is at the end of the return, after the assignments `</section>`:

```tsx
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
```

Replace with:

```tsx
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

      <div className="pt-4 border-t border-[#1a1a1a] mt-2">
        <button
          onClick={() => router.push(`/course/${encodeURIComponent(course.code)}`)}
          className="w-full bg-white text-black py-2.5 rounded-md text-sm font-medium hover:bg-gray-200 transition-colors"
        >
          Start the Course →
        </button>
      </div>
    </div>
```

- [ ] **Step 4: Verify TypeScript compiles**

Run: `cd "c:/My folder/Code Projects/Degree App" && npx tsc --noEmit`
Expected: no errors

- [ ] **Step 5: End-to-end smoke test**

1. Start dev server: `npm run dev` in `c:/My folder/Code Projects/Degree App`
2. Open `http://localhost:3000`
3. Search "computer science" → wait for dashboard
4. Click any course (e.g. "6.001") → syllabus loads in right panel
5. Scroll to bottom of syllabus panel → "Start the Course →" button appears
6. Click it → navigates to `/course/6.001`
7. Loading spinner shows "Building your learning plan..."
8. Modules appear — verify week ranges, theory text, and MCQs
9. Click a wrong answer → option turns red, correct option turns green
10. Click another question's option → works independently
11. Click ← button → returns to `/results`

- [ ] **Step 6: Commit**

```bash
git -C "c:/My folder/Code Projects/Degree App" add components/SyllabusPanel.tsx
git -C "c:/My folder/Code Projects/Degree App" commit -m "feat: add Start the Course button to SyllabusPanel"
```
