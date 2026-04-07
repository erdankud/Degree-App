'use client'

import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useRouter } from 'next/navigation'
import type { PipelineStep, DashboardResult, SchoolCandidate } from '@/lib/types'

const INITIAL_STEPS: PipelineStep[] = [
  { step: 1, status: 'pending', message: 'Searching for top programs' },
  { step: 2, status: 'pending', message: 'Checking public curricula' },
  { step: 3, status: 'pending', message: 'Loading school curriculum...' },
  { step: 4, status: 'pending', message: 'Generating course dashboard' },
]

type Phase = 'searching' | 'picking' | 'building' | 'done'

type Props = { subject: string }

export default function ProgressStream({ subject }: Props) {
  const [steps, setSteps] = useState<PipelineStep[]>(INITIAL_STEPS)
  const [error, setError] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>('searching')
  const [candidates, setCandidates] = useState<SchoolCandidate[]>([])
  const [selectedSchool, setSelectedSchool] = useState<string | null>(null)
  const router = useRouter()
  const receivedResult = useRef(false)
  const phase2ESRef = useRef<EventSource | null>(null)

  const updateStep = (data: PipelineStep) => {
    flushSync(() => {
      setSteps((prev) => prev.map((s) => (s.step === data.step ? data : s)))
    })
  }

  // Phase 1: find candidate schools
  useEffect(() => {
    const es = new EventSource(`/api/search?subject=${encodeURIComponent(subject)}`)

    es.addEventListener('step', (e: MessageEvent) => {
      const data: PipelineStep = JSON.parse(e.data)
      if (data.status === 'error') {
        setError(data.message ?? 'Pipeline failed')
        es.close()
        return
      }
      updateStep(data)
    })

    es.addEventListener('candidates', (e: MessageEvent) => {
      const data: { schools: SchoolCandidate[] } = JSON.parse(e.data)
      if (data.schools.length === 0) {
        flushSync(() => setError('No public curricula found. Try a different subject.'))
        es.close()
        return
      }
      flushSync(() => {
        setCandidates(data.schools)
        setPhase('picking')
      })
      es.close()
    })

    es.addEventListener('error', () => {
      setError('Something went wrong. Please try again.')
      es.close()
    })

    return () => es.close()
  }, [subject])

  useEffect(() => {
    return () => { phase2ESRef.current?.close() }
  }, [])

  // Phase 2: build dashboard for chosen school
  const handlePickSchool = (schoolName: string) => {
    setSelectedSchool(schoolName)
    setPhase('building')

    const es = new EventSource(
      `/api/search?subject=${encodeURIComponent(subject)}&school=${encodeURIComponent(schoolName)}`
    )
    phase2ESRef.current = es

    es.addEventListener('step', (e: MessageEvent) => {
      const data: PipelineStep = JSON.parse(e.data)
      if (data.status === 'error') {
        setError(data.message ?? 'Pipeline failed')
        es.close()
        return
      }
      updateStep(data)
    })

    es.addEventListener('result', (e: MessageEvent) => {
      receivedResult.current = true
      const result: DashboardResult = JSON.parse(e.data)
      sessionStorage.setItem('dashboardResult', JSON.stringify(result))
      es.close()
      setPhase('done')
      router.replace('/results')
    })

    es.addEventListener('error', () => {
      if (receivedResult.current) return
      setError('Something went wrong. Please try again.')
      es.close()
    })
  }

  if (error) {
    return (
      <main className="flex flex-col items-center justify-center min-h-screen px-4">
        <p className="text-red-400 text-sm">{error}</p>
        <a href="/" className="text-[#3b82f6] text-sm mt-4 hover:underline">← Try again</a>
      </main>
    )
  }

  return (
    <main className="flex flex-col items-center justify-center min-h-screen px-4">
      <p className="text-xs tracking-[0.3em] uppercase text-[#555] mb-8 font-medium">
        Degree Navigator
      </p>
      <p className="text-[#666] text-sm mb-8 lowercase">{subject}</p>
      <div className="flex flex-col gap-4 w-full max-w-md">
        {steps.map((step) => (
          <div key={step.step} className="flex items-start gap-3">
            <StepIndicator status={step.status} />
            <p
              className={`text-sm pt-0.5 leading-tight ${
                step.status === 'pending' ? 'text-[#444]' : 'text-[#ccc]'
              }`}
            >
              {step.message}
            </p>
          </div>
        ))}

        {phase === 'picking' && (
          <div className="mt-4 flex flex-col gap-2">
            <p className="text-[10px] uppercase tracking-widest text-[#555] mb-1">Choose a school</p>
            {candidates.map((c) => (
              <button
                key={c.name}
                onClick={() => handlePickSchool(c.name)}
                className="text-left text-sm px-4 py-3 rounded-md border border-[#222] text-[#888] hover:border-[#3b82f6] hover:text-white transition-colors"
              >
                {c.name}
              </button>
            ))}
          </div>
        )}

        {phase === 'building' && selectedSchool && (
          <p className="text-xs text-[#555] mt-2 pl-8">↳ {selectedSchool}</p>
        )}
      </div>
    </main>
  )
}

function StepIndicator({ status }: { status: PipelineStep['status'] }) {
  if (status === 'complete') {
    return (
      <div className="w-5 h-5 rounded-full bg-[#22c55e] flex items-center justify-center shrink-0 mt-0.5">
        <span className="text-[10px] text-black font-bold">✓</span>
      </div>
    )
  }
  if (status === 'in_progress') {
    return <div className="w-5 h-5 rounded-full bg-[#3b82f6] animate-pulse shrink-0 mt-0.5" />
  }
  return <div className="w-5 h-5 rounded-full bg-[#222] shrink-0 mt-0.5" />
}
