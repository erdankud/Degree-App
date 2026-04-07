# School Picker — Design Spec
Date: 2026-04-07

## Overview

After searching for a degree subject, instead of auto-selecting a school, the user sees a list of candidate schools with public curricula and picks one. The existing SSE-based pipeline is split into two phases: phase 1 finds and evaluates schools, phase 2 builds the dashboard for the chosen school.

---

## User Flow

1. User types subject → search begins → `ProgressStream` shows steps 1–2 animating
2. Steps 1–2 complete → `candidates` SSE event arrives → school picker renders inline below the steps
3. User clicks a school name → picker collapses to a "selected" label → steps 3–4 animate
4. Step 4 completes → `result` event → navigate to `/results` as before

---

## API: `/api/search`

The same GET route handles both phases via the presence/absence of the `school` query param.

### Phase 1 — `?subject=<subject>`

Runs steps 1–2 as today:
- Step 1: Tavily search → `rankSchools` → list of school names
- Step 2: Tavily curriculum search → `evaluateCurricula` → evaluations

After step 2, filters `evaluations` to `hasCurriculum: true`. Emits a `candidates` SSE event:

```
event: candidates
data: { "schools": [{ "name": "MIT" }, { "name": "Stanford University" }] }
```

Then closes the stream. Steps 3–4 do not run in phase 1.

### Phase 2 — `?subject=<subject>&school=<schoolName>`

Skips steps 1–2 entirely.
- Step 3: calls `getSchoolDetails(subject, schoolName)` → returns full `School` object
- Step 4: calls `generateCourseList(school, subject)` → returns `Category[]`

Emits step events and `result` as before, then closes.

### Step 3 label change

Step 3's initial pending message changes from `"Selecting best school"` to `"Loading school curriculum..."` since the user has already selected.

### Demo mode

Phase 1 emits two hardcoded candidates: `[{ name: "MIT" }, { name: "Harvard University" }]`. Phase 2 returns the existing `DEMO_DATA.default` result regardless of which school was picked.

---

## New Claude function: `getSchoolDetails`

```ts
getSchoolDetails(subject: string, schoolName: string): Promise<School>
```

Replaces `selectSchool` in phase 2. Asks Claude to return a `School` object for the one chosen school:
- `name` — the school name as provided
- `degree` — the canonical degree name (e.g. "B.S. Computer Science")
- `source` — URL of the school's public curriculum page
- `whyChosen` — 1–2 sentence description of the program

System prompt tells Claude to treat the school name as given and just fill in the program details.

---

## Types

Add to `lib/types.ts`:

```ts
export type SchoolCandidate = {
  name: string
}
```

No changes to existing types needed. The `candidates` SSE event carries `SchoolCandidate[]`.

---

## ProgressStream UI

### State machine

```
searching → picking → building → done
```

- **`searching`** — initial state; steps 1–2 animate; steps 3–4 are grey/pending
- **`picking`** — entered when `candidates` event arrives; picker renders below steps 1–2; steps 3–4 remain pending
- **`building`** — entered when user clicks a school; phase 2 SSE fires; picker replaced by selected school label; steps 3–4 animate
- **`done`** — `result` event arrives; navigate to `/results`

### Picker UI

Renders below the four step rows, separated by a small gap. Contains:
- A short label: `"Choose a school"`
- A vertical list of school name buttons (one per candidate)
- Each button: full-width, dark background, school name in white, hover border highlight
- Single click selects and immediately starts phase 2 — no confirm step

### Post-selection

Once a school is selected, the picker is replaced by a single line:
```
↳ <SchoolName>
```
in muted grey, indicating the selection that was made. Steps 3–4 then animate below as before.

### INITIAL_STEPS update

Step 3's pending message changes from `"Selecting best school"` to `"Loading school curriculum..."`.

---

## Modified Files

| File | Change |
|------|--------|
| `lib/types.ts` | Add `SchoolCandidate` type |
| `lib/claude.ts` | Add `getSchoolDetails(subject, schoolName)` function |
| `lib/demo.ts` | Add `DEMO_CANDIDATES` constant; add `getDemoSchoolDetails()` |
| `app/api/search/route.ts` | Branch on `school` param: phase 1 emits `candidates` and closes; phase 2 calls `getSchoolDetails` + `generateCourseList` |
| `components/ProgressStream.tsx` | Add phase state machine, candidates state, school picker UI, phase 2 SSE trigger |

No new files.

---

## Error Handling

- Phase 1 returns no candidates (no school has a public curriculum) → emit a special `candidates` event with empty array → `ProgressStream` shows inline message: `"No public curricula found. Try a different subject."` with a link back to `/`
- Phase 2 fetch error mid-stream → existing error handling in `ProgressStream` applies (`setError`, show retry link)
