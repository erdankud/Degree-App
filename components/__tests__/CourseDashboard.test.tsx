import { render, screen, fireEvent } from '@testing-library/react'
import CourseDashboard from '../CourseDashboard'
import type { DashboardResult } from '@/lib/types'

const mockReplace = jest.fn()
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: mockReplace }) }))

// SyllabusPanel fetches on mount — mock fetch to keep it in loading state
global.fetch = jest.fn().mockResolvedValue({ json: () => new Promise(() => {}) }) as jest.Mock

const mockResult: DashboardResult = {
  school: { name: 'MIT', degree: 'B.S. Computer Science', source: 'https://mit.edu', whyChosen: 'Best OCW.' },
  categories: [
    {
      name: 'Core Requirements',
      courses: [
        { code: '6.001', name: 'SICP', duration: '14 weeks', prerequisites: 'None', tags: [] },
      ],
    },
  ],
}

describe('CourseDashboard', () => {
  it('renders the school name and degree', () => {
    render(<CourseDashboard result={mockResult} />)
    expect(screen.getByText('MIT')).toBeInTheDocument()
    expect(screen.getByText(/B\.S\. Computer Science/i)).toBeInTheDocument()
  })

  it('renders the why-chosen blurb', () => {
    render(<CourseDashboard result={mockResult} />)
    expect(screen.getByText('Best OCW.')).toBeInTheDocument()
  })

  it('renders the course list', () => {
    render(<CourseDashboard result={mockResult} />)
    expect(screen.getByText('SICP')).toBeInTheDocument()
  })

  it('shows syllabus panel placeholder initially', () => {
    render(<CourseDashboard result={mockResult} />)
    expect(screen.getByText(/select a course/i)).toBeInTheDocument()
  })

  it('clears sessionStorage and navigates home on "New search" click', () => {
    const removeItem = jest.spyOn(Storage.prototype, 'removeItem')
    render(<CourseDashboard result={mockResult} />)
    fireEvent.click(screen.getByText(/new search/i))
    expect(removeItem).toHaveBeenCalledWith('dashboardResult')
    expect(mockReplace).toHaveBeenCalledWith('/')
  })
})
