# Course Learning Page — Design Spec
Date: 2026-04-06

## Overview

When a user clicks "Start the Course" on the syllabus panel, they navigate to a dedicated learning page. The page generates an AI-powered study plan — one module per syllabus week — each containing a theory explanation and three multiple-choice practice questions. All modules are generated upfront in a single API call; the user waits once, then browses freely.

---

## Route & Navigation

- **URL:** `/course/[courseCode]`
- **Entry point:** "Start the Course" button in `SyllabusPanel` → `router.push('/course/' + course.code)`
- **Exit:** Back button in the page header → `router.back()` (returns to `/results`)

---

## Data Flow

1. Page mounts → reads `DashboardResult` from `sessionStorage` to get `school` and find the `Course` object by `courseCode`
2. Calls `POST /api/syllabus` with `{ school, course }` to load the syllabus weeks
3. Once syllabus loads, calls `POST /api/course-plan` with `{ school, course, weeks }` 
4. Server generates `CourseModule[]` via a single Claude call — one module per syllabus week
5. Response arrives → all modules render at once
6. In demo mode, `/api/course-plan` returns hardcoded modules without calling Claude

---

## API Endpoint: `/api/course-plan`

**Request:**
```ts
{
  school: School
  course: Course
  weeks: WeekEntry[]   // from syllabus
}
```

**Response:**
```ts
{ modules: CourseModule[] }
```

**Demo mode:** detected same way as other endpoints (`isDemo` check on API key prefixes). Returns hardcoded `CourseModule[]` for known course codes; falls back to generated placeholder modules for unknown codes.

---

## Data Types

```ts
type ModuleQuestion = {
  question: string
  options: string[]   // exactly 4
  correct: number     // index into options (0–3)
}

type CourseModule = {
  weekRange: string   // e.g. "Weeks 1–2"
  title: string
  theory: string      // 2–3 paragraph explanation
  questions: ModuleQuestion[]  // exactly 3
}
```

---

## Page Layout

### Header
- Back arrow button (left) → navigates back
- Course code + name (center/left)
- School name below course name in muted text

### Loading State
- Centered spinner with "Building your learning plan..." text
- Shown while both `/api/syllabus` and `/api/course-plan` are in flight

### Module List
- Vertical stack of cards, one per syllabus week
- Each card contains:
  - **Badge:** week range (e.g. "Weeks 1–2")
  - **Title:** module topic name
  - **Theory section:** heading "Concepts", followed by the theory text
  - **Questions section:** heading "Practice", followed by 3 MCQs

### Multiple-Choice Questions
- Each question shows 4 clickable option buttons (A/B/C/D)
- On click: correct option turns green, incorrect turns red — no submit button
- Once answered, options are disabled (can't re-answer)
- No score tracking; purely exploratory

---

## New Files

| File | Purpose |
|------|---------|
| `app/course/[courseCode]/page.tsx` | Course learning page component |
| `app/api/course-plan/route.ts` | API route — generates modules via Claude |

## Modified Files

| File | Change |
|------|--------|
| `components/SyllabusPanel.tsx` | Add "Start the Course" button |
| `lib/claude.ts` | Add `generateCoursePlan()` function |
| `lib/demo.ts` | Add `getDemoCoursePlan()` function |

---

## Error Handling

- If `DashboardResult` is missing from sessionStorage → redirect to `/`
- If course code not found in result → redirect to `/results`
- If either API call fails → show inline error with a retry button

---

## Demo Mode Modules

For known course codes (e.g. `6.001`, `ECON 101`), hardcode realistic modules in `lib/demo.ts`. For all other codes, return a hardcoded generic 3-module fallback (intro → core concepts → advanced topics) with placeholder theory and questions that mention the course name.
