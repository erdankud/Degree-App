import { render, screen, fireEvent } from '@testing-library/react'
import SearchInput from '../SearchInput'

const mockPush = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}))

beforeEach(() => mockPush.mockClear())

describe('SearchInput', () => {
  it('renders the input and submit button', () => {
    render(<SearchInput />)
    expect(screen.getByPlaceholderText(/e\.g\. computer science/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /search/i })).toBeInTheDocument()
  })

  it('navigates to /results with encoded subject on form submit', () => {
    render(<SearchInput />)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'computer science' } })
    fireEvent.click(screen.getByRole('button', { name: /search/i }))
    expect(mockPush).toHaveBeenCalledWith('/results?subject=computer%20science')
  })

  it('trims whitespace before navigating', () => {
    render(<SearchInput />)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '  economics  ' } })
    fireEvent.click(screen.getByRole('button', { name: /search/i }))
    expect(mockPush).toHaveBeenCalledWith('/results?subject=economics')
  })

  it('does not navigate when input is blank', () => {
    render(<SearchInput />)
    fireEvent.click(screen.getByRole('button', { name: /search/i }))
    expect(mockPush).not.toHaveBeenCalled()
  })
})
