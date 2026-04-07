import Groq from 'groq-sdk'
import type { School, Course, Category, WeekEntry, CourseModule } from './types'

async function askClaude(prompt: string): Promise<string> {
  const groq = new Groq()
  const response = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    max_tokens: 4096,
    messages: [
      { role: 'system', content: 'You respond only with valid JSON. No markdown code blocks, no explanation. Raw JSON only.' },
      { role: 'user', content: prompt },
    ],
  })
  const text = response.choices[0]?.message?.content
  if (!text) throw new Error('Empty response from Groq')
  return text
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

export async function getSchoolDetails(subject: string, schoolName: string): Promise<School> {
  const text = await askClaude(
    `Return details for the ${subject} degree program at ${schoolName}.\n\nReturn JSON exactly: {"name": "${schoolName}", "degree": "B.S. Computer Science", "source": "https://...", "whyChosen": "1–2 sentence description of why this program is notable."}`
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
