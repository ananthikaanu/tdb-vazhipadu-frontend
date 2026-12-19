import { matchesSearch } from './search'

describe('matchesSearch', () => {
  it('matches a trimmed, case-insensitive substring of the name', () => {
    expect(matchesSearch('Pushpanjali', '  PUSH ')).toBe(true)
    expect(matchesSearch('Archana', 'push')).toBe(false)
  })

  it('matches everything for an empty query', () => {
    expect(matchesSearch('Archana', '   ')).toBe(true)
  })
})
