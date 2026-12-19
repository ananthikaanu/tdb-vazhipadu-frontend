import { formatRupees } from './format'

describe('formatRupees', () => {
  it('formats whole rupees with Indian digit grouping', () => {
    expect(formatRupees(110)).toBe('₹110')
    expect(formatRupees(125000)).toBe('₹1,25,000')
  })
})
