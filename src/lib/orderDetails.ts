import { addYears, format, isAfter, isBefore, isValid, parseISO, startOfDay } from 'date-fns'
import { z } from 'zod'
import { NAKSHATRAS } from './nakshatras'

export const ISO_DATE_FORMAT = 'yyyy-MM-dd'

const INDIAN_MOBILE_PATTERN = /^[6-9]\d{9}$/

function normalizePhone(phone: string): string {
  return phone.replace(/[\s-]/g, '').replace(/^\+91/, '')
}

function parseOfferingDate(value: string): Date {
  return startOfDay(parseISO(value))
}

export function todayIsoDate(): string {
  return format(new Date(), ISO_DATE_FORMAT)
}

export function latestOfferingIsoDate(): string {
  return format(addYears(new Date(), 1), ISO_DATE_FORMAT)
}

export const orderDetailsSchema = z.object({
  devoteeName: z
    .string()
    .trim()
    .min(1, 'Enter the devotee name')
    .min(2, 'Name must be at least 2 characters')
    .max(60, 'Name must be at most 60 characters'),
  phone: z
    .string()
    .trim()
    .min(1, 'Enter a phone number')
    .transform(normalizePhone)
    .refine((phone) => INDIAN_MOBILE_PATTERN.test(phone), 'Enter a 10 digit Indian mobile number starting with 6 to 9'),
  nakshatra: z.enum(NAKSHATRAS, { error: 'Choose a birth star' }),
  offeringDate: z
    .string()
    .min(1, 'Choose the date of the offering')
    .refine((value) => isValid(parseISO(value)), 'Enter a valid date')
    .refine(
      (value) => !isBefore(parseOfferingDate(value), startOfDay(new Date())),
      'The date of the offering cannot be in the past',
    )
    .refine(
      (value) => !isAfter(parseOfferingDate(value), startOfDay(addYears(new Date(), 1))),
      'The date of the offering must be within one year',
    ),
})

export type OrderDetailsInput = z.input<typeof orderDetailsSchema>
export type OrderDetails = z.output<typeof orderDetailsSchema>
