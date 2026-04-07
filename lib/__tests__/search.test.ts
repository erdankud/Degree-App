import { searchTavily } from '../search'

describe('searchTavily', () => {
  beforeEach(() => {
    jest.resetAllMocks()
  })

  it('calls Tavily API with correct params and returns results', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          results: [{ title: 'MIT CS', url: 'https://mit.edu', content: 'Great program' }],
        }),
    }) as jest.Mock

    const results = await searchTavily('best CS programs', 5)

    expect(global.fetch).toHaveBeenCalledWith('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: process.env.TAVILY_API_KEY,
        query: 'best CS programs',
        search_depth: 'basic',
        max_results: 5,
      }),
    })
    expect(results).toEqual([{ title: 'MIT CS', url: 'https://mit.edu', content: 'Great program' }])
  })

  it('throws on non-ok response', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401 }) as jest.Mock
    await expect(searchTavily('test')).rejects.toThrow('Tavily search failed: 401')
  })
})
