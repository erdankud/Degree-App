'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Course, School, WeekEntry } from '@/lib/types'

type SyllabusDetail = {
  textbook: string
  objectives: string
  weeks: WeekEntry[]
  assignments: string[]
}

type Props = {
  course: Course | null
  school: School
}

export default function SyllabusPanel({ course, school }: Props) {
  const router = useRouter()
  const [syllabus, setSyllabus] = useState<SyllabusDetail | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!course) return
    setSyllabus(null)
    setLoading(true)
    setError(null)

    fetch('/api/syllabus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ school, course }),
    })
      .then((r) => r.json())
      .then((data: SyllabusDetail) => {
        setSyllabus(data)
        setLoading(false)
      })
      .catch(() => {
        setError('Failed to load syllabus')
        setLoading(false)
      })
  }, [course, school])

  if (!course) {
    return (
      <div className="flex items-center justify-center h-full text-[#444] text-sm">
        Select a course from the left to view its syllabus
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-[#555] text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#3b82f6] animate-pulse" />
          Generating syllabus...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full text-red-400 text-sm">
        {error}
      </div>
    )
  }

  if (!syllabus) return null

  return (
    <div className="overflow-y-auto h-full p-6">
      <p className="text-[11px] text-[#555] mb-1">{course.code}</p>
      <h2 className="text-lg font-semibold text-white mb-5">{course.name}</h2>

      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-[#111] rounded-md p-3">
          <p className="text-[11px] text-[#555] mb-1">Duration</p>
          <p className="text-sm text-[#ccc]">{course.duration}</p>
        </div>
        <div className="bg-[#111] rounded-md p-3">
          <p className="text-[11px] text-[#555] mb-1">Prerequisites</p>
          <p className="text-sm text-[#ccc]">{course.prerequisites || 'None'}</p>
        </div>
      </div>

      <section className="mb-6">
        <p className="text-[11px] uppercase tracking-widest text-[#3b82f6] mb-2">Objectives</p>
        <p className="text-sm text-[#888] leading-relaxed">{syllabus.objectives}</p>
      </section>

      <section className="mb-6">
        <p className="text-[11px] uppercase tracking-widest text-[#3b82f6] mb-2">Textbook</p>
        <p className="text-sm text-[#888]">{syllabus.textbook}</p>
      </section>

      <section className="mb-6">
        <p className="text-[11px] uppercase tracking-widest text-[#3b82f6] mb-3">Weekly Schedule</p>
        <div className="flex flex-col gap-2">
          {syllabus.weeks.map((w, i) => (
            <div key={i} className="flex gap-3 text-sm">
              <span className="text-[#555] shrink-0 w-24">{w.range}</span>
              <span className="text-[#888]">{w.topic}</span>
            </div>
          ))}
        </div>
      </section>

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
  )
}
