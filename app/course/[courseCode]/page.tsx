'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import type { Course, School, WeekEntry, CourseModule, DashboardResult } from '@/lib/types'

type SyllabusData = {
  textbook: string
  objectives: string
  weeks: WeekEntry[]
  assignments: string[]
}

export default function CoursePage() {
  const params = useParams<{ courseCode: string }>()
  const courseCode = decodeURIComponent(params.courseCode)
  const router = useRouter()

  const [course, setCourse] = useState<Course | null>(null)
  const [school, setSchool] = useState<School | null>(null)
  const [modules, setModules] = useState<CourseModule[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const stored = sessionStorage.getItem('dashboardResult')
    if (!stored) {
      router.replace('/')
      return
    }

    const result: DashboardResult = JSON.parse(stored)
    const found = result.categories.flatMap((c) => c.courses).find((c) => c.code === courseCode)

    if (!found) {
      router.replace('/results')
      return
    }

    setCourse(found)
    setSchool(result.school)

    fetch('/api/syllabus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ school: result.school, course: found }),
    })
      .then((r) => r.json())
      .then((syllabus: SyllabusData) =>
        fetch('/api/course-plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ school: result.school, course: found, weeks: syllabus.weeks }),
        })
      )
      .then((r) => r.json())
      .then((data: { modules: CourseModule[] }) => {
        sessionStorage.setItem(`courseModules_${courseCode}`, JSON.stringify(data.modules))
        setModules(data.modules)
      })
      .catch(() => setError('Failed to build your learning plan.'))
  }, [courseCode, router])

  if (error) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <button
            onClick={() => router.back()}
            className="text-sm text-[#555] hover:text-white transition-colors"
          >
            ← Go back
          </button>
        </div>
      </div>
    )
  }

  if (!modules || !course || !school) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-5 h-5 rounded-full border-2 border-[#3b82f6] border-t-transparent animate-spin" />
          <p className="text-[#555] text-sm">Building your learning plan...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Header */}
      <div className="border-b border-[#1a1a1a] px-6 py-4 flex items-start gap-4">
        <button
          onClick={() => router.back()}
          className="text-[#555] hover:text-white transition-colors mt-0.5 shrink-0"
          aria-label="Go back"
        >
          ←
        </button>
        <div>
          <p className="text-[11px] text-[#555] mb-0.5">{course.code}</p>
          <h1 className="text-lg font-semibold text-white leading-tight">{course.name}</h1>
          <p className="text-xs text-[#444] mt-0.5">{school.name} · {school.degree}</p>
        </div>
      </div>

      {/* Modules */}
      <div className="max-w-3xl mx-auto px-6 py-8 flex flex-col gap-8">
        {modules.map((mod, modIdx) => (
          <ModuleCard key={modIdx} mod={mod} modIdx={modIdx} courseCode={courseCode} />
        ))}
      </div>
    </div>
  )
}

function ModuleCard({ mod, modIdx, courseCode }: { mod: CourseModule; modIdx: number; courseCode: string }) {
  const router = useRouter()
  const [answers, setAnswers] = useState<Record<number, number>>({})

  const handleAnswer = (qIdx: number, optIdx: number) => {
    if (answers[qIdx] !== undefined) return
    setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
  }

  return (
    <div className="border border-[#1a1a1a] rounded-lg overflow-hidden">
      {/* Module header */}
      <div className="bg-[#111] px-5 py-4 flex items-center gap-3">
        <span className="text-[10px] font-medium text-[#3b82f6] bg-[#3b82f6]/10 px-2 py-0.5 rounded-full border border-[#3b82f6]/20">
          {mod.weekRange}
        </span>
        <h2 className="text-sm font-semibold text-white flex-1">{mod.title}</h2>
        <button
          onClick={() => router.push(`/learn/${encodeURIComponent(courseCode)}/${modIdx}`)}
          className="text-[11px] font-medium text-[#3b82f6] border border-[#3b82f6]/30 px-3 py-1 rounded-md hover:bg-[#3b82f6]/10 transition-colors shrink-0"
        >
          Learn
        </button>
      </div>

      <div className="px-5 py-5 flex flex-col gap-6">
        {/* Theory */}
        <section>
          <p className="text-[10px] uppercase tracking-widest text-[#3b82f6] mb-3">Concepts</p>
          <div className="flex flex-col gap-3">
            {mod.theory.split('\n').filter(Boolean).map((para, i) => (
              <p key={i} className="text-sm text-[#888] leading-relaxed">{para}</p>
            ))}
          </div>
        </section>

        {/* Questions */}
        <section>
          <p className="text-[10px] uppercase tracking-widest text-[#3b82f6] mb-4">Practice</p>
          <div className="flex flex-col gap-6">
            {mod.questions.map((q, qIdx) => {
              const selected = answers[qIdx]
              const answered = selected !== undefined
              return (
                <div key={qIdx}>
                  <p className="text-sm text-white mb-3 leading-snug">
                    <span className="text-[#555] mr-2">{qIdx + 1}.</span>
                    {q.question}
                  </p>
                  <div className="flex flex-col gap-2">
                    {q.options.map((opt, optIdx) => {
                      let className =
                        'text-left text-sm px-4 py-2.5 rounded-md border transition-colors '
                      if (!answered) {
                        className += 'border-[#222] text-[#888] hover:border-[#444] hover:text-white cursor-pointer'
                      } else if (optIdx === q.correct) {
                        className += 'border-green-800 bg-green-900/20 text-green-400 cursor-default'
                      } else if (optIdx === selected) {
                        className += 'border-red-800 bg-red-900/20 text-red-400 cursor-default'
                      } else {
                        className += 'border-[#1a1a1a] text-[#444] cursor-default'
                      }
                      return (
                        <button
                          key={optIdx}
                          className={className}
                          onClick={() => handleAnswer(qIdx, optIdx)}
                          disabled={answered}
                        >
                          <span className="text-[#555] mr-2">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
