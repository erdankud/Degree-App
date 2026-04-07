'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import ProgressStream from '@/components/ProgressStream'
import CourseDashboard from '@/components/CourseDashboard'
import type { DashboardResult } from '@/lib/types'

function ResultsContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const subject = searchParams.get('subject')
  const [result, setResult] = useState<DashboardResult | null>(null)
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    if (!subject) {
      const stored = sessionStorage.getItem('dashboardResult')
      if (stored) {
        setResult(JSON.parse(stored))
      } else {
        router.replace('/')
      }
    }
    setChecked(true)
  }, [subject, router])

  if (!checked) return null
  if (subject) return <ProgressStream subject={subject} />
  if (result) return <CourseDashboard result={result} />
  return null
}

export default function ResultsPage() {
  return (
    <Suspense>
      <ResultsContent />
    </Suspense>
  )
}
