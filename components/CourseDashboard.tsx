'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import CourseList from './CourseList'
import SyllabusPanel from './SyllabusPanel'
import type { Course, DashboardResult } from '@/lib/types'

type Props = { result: DashboardResult }

export default function CourseDashboard({ result }: Props) {
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const router = useRouter()
  const total = result.categories.reduce((sum, cat) => sum + cat.courses.length, 0)

  const handleNewSearch = () => {
    sessionStorage.removeItem('dashboardResult')
    router.push('/')
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-[#1a1a1a] shrink-0">
        <div>
          <h1 className="text-base font-semibold text-white">{result.school.name}</h1>
          <p className="text-xs text-[#666] mt-0.5">
            {result.school.degree} · {total} courses
          </p>
        </div>
        <button
          onClick={handleNewSearch}
          className="text-xs text-[#3b82f6] hover:text-blue-400 transition-colors"
        >
          ↩ New search
        </button>
      </div>

      {/* Why this school */}
      <div className="px-6 py-2.5 bg-[#0f1a0f] border-b border-[#1a2a1a] shrink-0">
        <span className="text-xs text-[#4ade80]">✦ Why {result.school.name}: </span>
        <span className="text-xs text-[#6b7280]">{result.school.whyChosen}</span>
      </div>

      {/* Split panel */}
      <div className="flex flex-1 overflow-hidden">
        <div className="w-80 shrink-0 border-r border-[#1a1a1a] overflow-hidden">
          <CourseList
            categories={result.categories}
            selectedCourse={selectedCourse}
            onSelect={setSelectedCourse}
          />
        </div>
        <div className="flex-1 overflow-hidden">
          <SyllabusPanel course={selectedCourse} school={result.school} />
        </div>
      </div>
    </div>
  )
}
