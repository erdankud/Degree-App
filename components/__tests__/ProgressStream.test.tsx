import { render, screen, fireEvent } from '@testing-library/react'
import ProgressStream from '../ProgressStream'

const mockReplace = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
}))

class MockEventSource {
  static OPEN = 1
  url: string
  listeners: Record<string, ((e: MessageEvent) => void)[]> = {}
  close = jest.fn()

  constructor(url: string) {
    this.url = url
  }

  addEventListener(type: string, fn: (e: MessageEvent) => void) {
    if (!this.listeners[type]) this.listeners[type] = []
    this.listeners[type].push(fn)
  }

  emit(type: string, data: object) {
    const event = { data: JSON.stringify(data) } as MessageEvent
    this.listeners[type]?.forEach((fn) => fn(event))
  }
}

const mockESInstances: MockEventSource[] = []

beforeEach(() => {
  mockReplace.mockClear()
  mockESInstances.length = 0
  global.EventSource = jest.fn().mockImplementation((url: string) => {
    const es = new MockEventSource(url)
    mockESInstances.push(es)
    return es
  }) as unknown as typeof EventSource
})

describe('ProgressStream', () => {
  it('renders all 4 steps in pending state initially', () => {
    render(<ProgressStream subject="computer science" />)
    expect(screen.getByText(/searching for top/i)).toBeInTheDocument()
    expect(screen.getByText(/checking public curricula/i)).toBeInTheDocument()
    expect(screen.getByText(/loading school curriculum/i)).toBeInTheDocument()
    expect(screen.getByText(/generating course dashboard/i)).toBeInTheDocument()
  })

  it('opens phase 1 EventSource with the subject encoded in URL', () => {
    render(<ProgressStream subject="computer science" />)
    expect(global.EventSource).toHaveBeenCalledWith(
      '/api/search?subject=computer%20science'
    )
  })

  it('updates step text when a step event arrives', () => {
    render(<ProgressStream subject="economics" />)
    mockESInstances[0].emit('step', { step: 1, status: 'complete', message: 'Found MIT, Harvard' })
    expect(screen.getByText('Found MIT, Harvard')).toBeInTheDocument()
  })

  it('shows school picker when candidates event arrives', () => {
    render(<ProgressStream subject="computer science" />)
    mockESInstances[0].emit('candidates', { schools: [{ name: 'MIT' }, { name: 'Stanford' }] })
    expect(screen.getByText(/choose a school/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'MIT' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Stanford' })).toBeInTheDocument()
  })

  it('opens phase 2 EventSource with school param when a school is clicked', () => {
    render(<ProgressStream subject="computer science" />)
    mockESInstances[0].emit('candidates', { schools: [{ name: 'MIT' }] })
    fireEvent.click(screen.getByRole('button', { name: 'MIT' }))
    expect(global.EventSource).toHaveBeenCalledWith(
      '/api/search?subject=computer%20science&school=MIT'
    )
  })

  it('stores result in sessionStorage and navigates after school is picked and result arrives', () => {
    const setItem = jest.spyOn(Storage.prototype, 'setItem')
    render(<ProgressStream subject="economics" />)
    mockESInstances[0].emit('candidates', { schools: [{ name: 'Harvard University' }] })
    fireEvent.click(screen.getByRole('button', { name: 'Harvard University' }))
    const result = { school: { name: 'Harvard University' }, categories: [] }
    mockESInstances[1].emit('result', result)
    expect(setItem).toHaveBeenCalledWith('dashboardResult', JSON.stringify(result))
    expect(mockReplace).toHaveBeenCalledWith('/results')
  })

  it('shows error when candidates event arrives with empty schools array', () => {
    render(<ProgressStream subject="unknownsubject" />)
    mockESInstances[0].emit('candidates', { schools: [] })
    expect(screen.getByText(/no public curricula found/i)).toBeInTheDocument()
  })
})
