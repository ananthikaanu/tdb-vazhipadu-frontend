import { addDays, addYears, format, subDays } from 'date-fns'
import { ISO_DATE_FORMAT, orderDetailsSchema, todayIsoDate } from './orderDetails'

function isoDate(date: Date): string {
  return format(date, ISO_DATE_FORMAT)
}

const validDetails = {
  devoteeName: 'Lakshmi Nair',
  phone: '9876543210',
  nakshatra: 'Rohini',
  offeringDate: todayIsoDate(),
}

function firstError(details: Partial<typeof validDetails>): string | undefined {
  const result = orderDetailsSchema.safeParse({ ...validDetails, ...details })
  return result.success ? undefined : result.error.issues[0].message
}

describe('orderDetailsSchema', () => {
  it('accepts valid details and trims the name', () => {
    const result = orderDetailsSchema.parse({ ...validDetails, devoteeName: '  Lakshmi Nair  ' })
    expect(result.devoteeName).toBe('Lakshmi Nair')
  })

  it('accepts today and dates up to one year ahead', () => {
    expect(firstError({ offeringDate: todayIsoDate() })).toBeUndefined()
    expect(firstError({ offeringDate: isoDate(addYears(new Date(), 1)) })).toBeUndefined()
  })

  it('rejects a date in the past', () => {
    expect(firstError({ offeringDate: isoDate(subDays(new Date(), 1)) })).toBe(
      'The date of the offering cannot be in the past',
    )
  })

  it('rejects a date more than one year ahead', () => {
    expect(firstError({ offeringDate: isoDate(addDays(addYears(new Date(), 1), 1)) })).toBe(
      'The date of the offering must be within one year',
    )
  })

  it('strips a +91 prefix and spaces from the phone number', () => {
    expect(orderDetailsSchema.parse({ ...validDetails, phone: '+91 98765 43210' }).phone).toBe('9876543210')
  })

  it.each(['12345', '5876543210', '98765432100', 'abcdefghij'])('rejects the phone number %s', (phone) => {
    expect(firstError({ phone })).toBe('Enter a 10 digit Indian mobile number starting with 6 to 9')
  })

  it('rejects names that are too short or too long', () => {
    expect(firstError({ devoteeName: ' ' })).toBe('Enter the devotee name')
    expect(firstError({ devoteeName: 'A' })).toBe('Name must be at least 2 characters')
    expect(firstError({ devoteeName: 'A'.repeat(61) })).toBe('Name must be at most 60 characters')
  })

  it('only accepts one of the 27 nakshatras', () => {
    expect(firstError({ nakshatra: '' })).toBe('Choose a birth star')
    expect(firstError({ nakshatra: 'Pluto' })).toBe('Choose a birth star')
  })
})
