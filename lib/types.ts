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

export type SchoolCandidate = {
  name: string
}
