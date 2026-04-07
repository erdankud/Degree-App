import { NextRequest, NextResponse } from 'next/server'
import { generateSyllabus } from '@/lib/claude'
import { getDemoSyllabus } from '@/lib/demo'
import type { School, Course } from '@/lib/types'

export async function POST(request: NextRequest) {
  const body: { school: School; course: Course } = await request.json()

  if (!body.school || !body.course) {
    return NextResponse.json({ error: 'Missing school or course' }, { status: 400 })
  }

  const isDemo = !process.env.GROQ_API_KEY?.startsWith('gsk_') ||
                 !process.env.TAVILY_API_KEY?.startsWith('tvly-')

  if (isDemo) {
    return NextResponse.json(getDemoSyllabus(body.course.code))
  }

  const syllabus = await generateSyllabus(body.school, body.course)
  return NextResponse.json(syllabus)
}
