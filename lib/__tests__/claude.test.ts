const mockCreate = jest.fn()

jest.mock('@anthropic-ai/sdk', () => ({
  default: jest.fn().mockImplementation(() => ({
    messages: { create: mockCreate },
  })),
}))

import { rankSchools, evaluateCurricula, selectSchool, generateCourseList, generateSyllabus, getSchoolDetails } from '../claude'
import type { School, Course } from '../types'

function mockClaudeResponse(json: object) {
  mockCreate.mockResolvedValueOnce({
    content: [{ type: 'text', text: JSON.stringify(json) }],
  })
}

describe('rankSchools', () => {
  it('returns array of school names from Claude JSON response', async () => {
    mockClaudeResponse({ schools: ['MIT', 'Stanford', 'CMU'] })
    const schools = await rankSchools('computer science', 'some search results')
    expect(schools).toEqual(['MIT', 'Stanford', 'CMU'])
  })
})

describe('evaluateCurricula', () => {
  it('returns evaluations array from Claude JSON response', async () => {
    mockClaudeResponse({ evaluations: [{ school: 'MIT', hasCurriculum: true, source: 'https://ocw.mit.edu', notes: 'Full catalog' }] })
    const { evaluateCurricula } = await import('../claude')
    const result = await evaluateCurricula('CS', ['MIT'], 'search results')
    expect(result).toEqual([{ school: 'MIT', hasCurriculum: true, source: 'https://ocw.mit.edu', notes: 'Full catalog' }])
  })
})

describe('selectSchool', () => {
  it('returns School object from Claude JSON response', async () => {
    const expected: School = {
      name: 'MIT',
      degree: 'B.S. Computer Science',
      source: 'https://ocw.mit.edu',
      whyChosen: 'Best OCW catalog.',
    }
    mockClaudeResponse(expected)
    const school = await selectSchool('computer science', [])
    expect(school).toEqual(expected)
  })
})

describe('generateCourseList', () => {
  it('returns categories array from Claude JSON response', async () => {
    const expected = [
      {
        name: 'Core Requirements',
        courses: [
          { code: '6.001', name: 'SICP', duration: '14 weeks', prerequisites: 'None', tags: ['Programming'] },
        ],
      },
    ]
    mockClaudeResponse({ categories: expected })
    const school: School = { name: 'MIT', degree: 'B.S. CS', source: '', whyChosen: '' }
    const categories = await generateCourseList(school, 'computer science')
    expect(categories).toEqual(expected)
  })
})

describe('generateSyllabus', () => {
  it('returns syllabus detail object from Claude JSON response', async () => {
    const expected = {
      textbook: 'SICP by Abelson',
      objectives: 'Learn functional programming.',
      weeks: [{ range: 'Weeks 1–2', topic: 'Recursion' }],
      assignments: ['Problem Set 1'],
    }
    mockClaudeResponse(expected)
    const school: School = { name: 'MIT', degree: 'B.S. CS', source: '', whyChosen: '' }
    const course: Course = { code: '6.001', name: 'SICP', duration: '14 weeks', prerequisites: 'None', tags: [] }
    const syllabus = await generateSyllabus(school, course)
    expect(syllabus).toEqual(expected)
  })
})

describe('getSchoolDetails', () => {
  it('returns a School object for the given school name', async () => {
    const expected: School = {
      name: 'MIT',
      degree: 'B.S. Computer Science',
      source: 'https://ocw.mit.edu',
      whyChosen: 'Comprehensive OCW catalog.',
    }
    mockClaudeResponse(expected)
    const school = await getSchoolDetails('computer science', 'MIT')
    expect(school).toEqual(expected)
  })
})
