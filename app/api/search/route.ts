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
    !process.env.GROQ_API_KEY?.startsWith('gsk_') ||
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
