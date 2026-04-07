# Learn Page — Design Spec
Date: 2026-04-06

## Overview

Each module card on the course learning page gets a "Learn" button in its top-right corner. Clicking it opens a dedicated chat page where an AI PhD professor streams an explanation of the module's concepts and engages the student in free conversation — answering questions, going deeper, using analogies.

---

## Route & Navigation

- **URL:** `/learn/[courseCode]/[moduleIdx]`
- **Entry:** "Learn" button on `ModuleCard` → `router.push('/learn/' + courseCode + '/' + modIdx)`
- **Exit:** Back button → `router.back()` (returns to `/course/[courseCode]`)

---

## Session Storage

The course page (`app/course/[courseCode]/page.tsx`) currently stores modules only in React state. It must also save the modules array to sessionStorage after `/api/course-plan` resolves, under the key `courseModules_${courseCode}`.

The learn page reads:
- `dashboardResult` → to get `school` and find the `Course` by code
- `courseModules_${courseCode}` → to get the module by index

If either is missing → redirect to `/`

---

## Data Flow

1. Page mounts → reads `DashboardResult` and `CourseModule[]` from sessionStorage
2. Finds `course` by `courseCode`, finds `module` by `moduleIdx`
3. Auto-fires `POST /api/learn` with empty `messages` array → professor's opening message streams in
4. Student types → client appends user message to history, fires `POST /api/learn` with full history → professor's reply streams in
5. No message history limit

---

## API Endpoint: `/api/learn`

**Method:** `POST`

**Request body:**
```ts
{
  school: School
  course: Course
  module: { weekRange: string; title: string; theory: string }
  messages: { role: 'user' | 'assistant'; content: string }[]
}
```

**Response:** Plain streaming text — `Content-Type: text/plain; charset=utf-8`. Raw text chunks, no SSE envelope. Client reads via `response.body.getReader()`.

**When `messages` is empty:** server generates the professor's opening message — introducing the topic and inviting the student in.

**System prompt template:**
```
You are a PhD professor at [school.name], teaching [course.code]: [course.name] as part of the [school.degree] program.

You are currently covering the topic: "[module.title]" ([module.weekRange]).

Background material for this topic:
[module.theory]

Your role: explain this topic to a student as if in a one-on-one office hour session. Be warm, intellectually rigorous, and engaging. Use real-world analogies. Ask the student questions to check their understanding. Keep responses conversational — 2 to 4 short paragraphs unless the student asks for more depth. Never use bullet lists — speak in prose, like a professor.

When messages is empty, open with a brief, engaging introduction to the topic and invite the student to ask their first question or share what they already know.
```

**Demo mode:** same `isDemo` check. In demo mode, returns a hardcoded streaming response (a single short chunk) rather than calling Claude.

---

## Page Layout

### Header (fixed)
- Back arrow (left) → `router.back()`
- Week range badge + module title (center/left)

### Chat area (scrollable, fills remaining height)
- Auto-scrolls to bottom on new content
- **Professor messages:** left-aligned, `PROFESSOR` label in blue above, text in muted white
- **Student messages:** right-aligned, text in slightly brighter white, subtle blue background
- **Streaming indicator:** while professor is typing, show a pulsing cursor `▋` at the end of the in-progress message

### Input bar (fixed bottom)
- Text input (expands up to 3 lines)
- Send button — disabled while professor is streaming or input is empty
- Submit on Enter (Shift+Enter for newline)

---

## New Files

| File | Purpose |
|------|---------|
| `app/learn/[courseCode]/[moduleIdx]/page.tsx` | Chat page component |
| `app/api/learn/route.ts` | Streaming chat API endpoint |

## Modified Files

| File | Change |
|------|--------|
| `app/course/[courseCode]/page.tsx` | Save modules to `sessionStorage` after load; add "Learn" button to `ModuleCard` |

---

## Error Handling

- sessionStorage missing → redirect to `/`
- Module index out of range → redirect to `/course/[courseCode]`
- Fetch fails mid-stream → show inline error "Connection lost. Try sending again." — do not clear conversation history

---

## Demo Mode

`/api/learn` in demo mode returns a hardcoded short streaming response:

> *"Welcome! I'm delighted to walk you through [module.title]. This is one of the most fascinating topics in the course. What aspect would you like to start with — the intuition behind it, or shall I dive straight into the mechanics?"*

Streamed as a single chunk (no character-by-character delay needed — the client just renders it).
