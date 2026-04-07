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
