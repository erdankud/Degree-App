import { render, screen, waitFor } from '@testing-library/react'
import SyllabusPanel from '../SyllabusPanel'
import type { School, Course } from '@/lib/types'

const mockSchool: School = { name: 'MIT', degree: 'B.S. CS', source: 'https://mit.edu', whyChosen: 'Best' }
const mockCourse: Course = { code: '6.001', name: 'SICP', duration: '14 weeks', prerequisites: 'None', tags: [] }

describe('SyllabusPanel', () => {
  it('shows placeholder text when no course is selected', () => {
    render(<SyllabusPanel course={null} school={mockSchool} />)
    expect(screen.getByText(/select a course/i)).toBeInTheDocument()
  })

  it('shows loading indicator while fetching syllabus', () => {
    global.fetch = jest.fn().mockResolvedValue({
      json: () => new Promise(() => {}), // never resolves
    }) as jest.Mock
    render(<SyllabusPanel course={mockCourse} school={mockSchool} />)
    expect(screen.getByText(/generating syllabus/i)).toBeInTheDocument()
  })

  it('renders syllabus content after fetch resolves', async () => {
    const syllabus = {
      textbook: 'SICP by Abelson',
      objectives: 'Learn functional programming.',
      weeks: [{ range: 'Weeks 1–2', topic: 'Recursion and substitution model' }],
      assignments: ['Problem Set 1: Recursive processes'],
    }
    global.fetch = jest.fn().mockResolvedValue({
      json: () => Promise.resolve(syllabus),
    }) as jest.Mock

    render(<SyllabusPanel course={mockCourse} school={mockSchool} />)

    await waitFor(() => expect(screen.getByText('SICP by Abelson')).toBeInTheDocument())
    expect(screen.getByText('Learn functional programming.')).toBeInTheDocument()
    expect(screen.getByText('Recursion and substitution model')).toBeInTheDocument()
    expect(screen.getByText('Problem Set 1: Recursive processes')).toBeInTheDocument()
  })

  it('shows error message when fetch fails', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network error')) as jest.Mock
    render(<SyllabusPanel course={mockCourse} school={mockSchool} />)
    await waitFor(() => expect(screen.getByText(/failed to load syllabus/i)).toBeInTheDocument())
  })
})
