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
    !process.env.GROQ_API_KEY?.startsWith('gsk_') ||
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
