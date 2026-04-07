import { render, screen, fireEvent } from '@testing-library/react'
import CourseList from '../CourseList'
import type { Category, Course } from '@/lib/types'

const mockCategories: Category[] = [
  {
    name: 'Core Requirements',
    courses: [
      { code: '6.001', name: 'SICP', duration: '14 weeks', prerequisites: 'None', tags: ['Programming'] },
      { code: '6.042', name: 'Math for CS', duration: '14 weeks', prerequisites: 'None', tags: ['Math'] },
    ],
  },
  {
    name: 'Electives',
    courses: [
      { code: '6.034', name: 'Artificial Intelligence', duration: '12 weeks', prerequisites: '6.001', tags: ['AI'] },
    ],
  },
]

describe('CourseList', () => {
  it('renders all category names', () => {
    render(<CourseList categories={mockCategories} selectedCourse={null} onSelect={jest.fn()} />)
    expect(screen.getByText(/Core Requirements · 2 courses/i)).toBeInTheDocument()
    expect(screen.getByText(/Electives · 1 courses/i)).toBeInTheDocument()
  })

  it('renders all course names', () => {
    render(<CourseList categories={mockCategories} selectedCourse={null} onSelect={jest.fn()} />)
    expect(screen.getByText('SICP')).toBeInTheDocument()
    expect(screen.getByText('Math for CS')).toBeInTheDocument()
    expect(screen.getByText('Artificial Intelligence')).toBeInTheDocument()
  })

  it('calls onSelect with the correct course when clicked', () => {
    const onSelect = jest.fn()
    render(<CourseList categories={mockCategories} selectedCourse={null} onSelect={onSelect} />)
    fireEvent.click(screen.getByText('Math for CS'))
    expect(onSelect).toHaveBeenCalledWith(mockCategories[0].courses[1])
  })

  it('applies active styles to the selected course', () => {
    const selected = mockCategories[0].courses[0]
    render(<CourseList categories={mockCategories} selectedCourse={selected} onSelect={jest.fn()} />)
    const buttons = screen.getAllByRole('button')
    const activeButton = buttons.find((b) => b.textContent?.includes('SICP'))
    expect(activeButton?.className).toContain('border-[#3b82f6]')
  })
})
