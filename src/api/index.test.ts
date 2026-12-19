import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cancelOrder, createOrder, getOfferings, getOrders, getTemples, resetMockApi, setFailureRate } from './index'
import type { CreateOrderRequest } from './types'

const LONGEST_DELAY_MS = 1000

async function settle<T>(promise: Promise<T>): Promise<T> {
  await vi.advanceTimersByTimeAsync(LONGEST_DELAY_MS)
  return promise
}

async function expectRejection(promise: Promise<unknown>, message: RegExp): Promise<void> {
  const assertion = expect(promise).rejects.toThrow(message)
  await vi.advanceTimersByTimeAsync(LONGEST_DELAY_MS)
  await assertion
}

function pushpanjaliAndArchanaRequest(templeId: string): CreateOrderRequest {
  return {
    idempotencyKey: crypto.randomUUID(),
    templeId,
    items: [
      { offeringId: `${templeId}-pushpanjali`, quantity: 2 },
      { offeringId: `${templeId}-archana`, quantity: 1 },
    ],
    devoteeName: 'Lakshmi Nair',
    phone: '9876543210',
    nakshatra: 'Rohini',
    offeringDate: '2027-01-15',
  }
}

describe('mock API', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    setFailureRate(0)
    resetMockApi()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('seeds at least two temples, each with 8 to 10 offerings including Pushpanjali and Archana', async () => {
    const temples = await settle(getTemples())
    expect(temples.length).toBeGreaterThanOrEqual(2)

    for (const temple of temples) {
      const offerings = await settle(getOfferings(temple.id))
      expect(offerings.length).toBeGreaterThanOrEqual(8)
      expect(offerings.length).toBeLessThanOrEqual(10)
      expect(offerings).toContainEqual(expect.objectContaining({ name: 'Pushpanjali', price: 30, active: true }))
      expect(offerings).toContainEqual(expect.objectContaining({ name: 'Archana', price: 50, active: true }))
      expect(offerings.some((offering) => !offering.active)).toBe(true)
    }
  })

  it('creates an order priced from the catalogue and lists it first', async () => {
    const order = await settle(createOrder(pushpanjaliAndArchanaRequest('ettumanoor')))

    expect(order.total).toBe(110)
    expect(order.status).toBe('confirmed')
    expect(order.orderNumber).toMatch(/^TDB-\d+$/)

    const page = await settle(getOrders({ page: 1, pageSize: 10 }))
    expect(page.total).toBe(51)
    expect(page.items[0].id).toBe(order.id)
  })

  it('returns the same order when the same idempotency key is sent twice', async () => {
    const request = pushpanjaliAndArchanaRequest('sabarimala')
    const [first, second] = await settle(Promise.all([createOrder(request), createOrder(request)]))

    expect(second.id).toBe(first.id)
    expect(second.orderNumber).toBe(first.orderNumber)
    const page = await settle(getOrders({ page: 1, pageSize: 10 }))
    expect(page.total).toBe(51)
  })

  it('refuses to book an inactive offering', async () => {
    const offerings = await settle(getOfferings('sabarimala'))
    const inactive = offerings.find((offering) => !offering.active)

    await expectRejection(
      createOrder({ ...pushpanjaliAndArchanaRequest('sabarimala'), items: [{ offeringId: inactive!.id, quantity: 1 }] }),
      /not available for booking/,
    )
  })

  it('filters orders by status and phone and paginates newest offering date first', async () => {
    const confirmed = await settle(getOrders({ status: 'confirmed', page: 1, pageSize: 5 }))
    expect(confirmed.items).toHaveLength(5)
    expect(confirmed.items.every((order) => order.status === 'confirmed')).toBe(true)
    const offeringDates = confirmed.items.map((order) => order.offeringDate)
    expect(offeringDates).toEqual([...offeringDates].sort().reverse())

    const secondPage = await settle(getOrders({ status: 'confirmed', page: 2, pageSize: 5 }))
    expect(secondPage.items[0].id).not.toBe(confirmed.items[0].id)

    const created = await settle(createOrder(pushpanjaliAndArchanaRequest('sabarimala')))
    const byPhone = await settle(getOrders({ phone: '98765432', page: 1, pageSize: 10 }))
    expect(byPhone.items.map((order) => order.id)).toContain(created.id)
    expect(byPhone.items.every((order) => order.phone.includes('98765432'))).toBe(true)
  })

  it('cancels an order', async () => {
    const order = await settle(createOrder(pushpanjaliAndArchanaRequest('chettikulangara')))
    const cancelled = await settle(cancelOrder(order.id))
    expect(cancelled.status).toBe('cancelled')

    const page = await settle(getOrders({ status: 'cancelled', page: 1, pageSize: 100 }))
    expect(page.items.map((candidate) => candidate.id)).toContain(order.id)
  })

  it('rejects every call when the failure rate is 1', async () => {
    setFailureRate(1)
    await expectRejection(getTemples(), /Network error/)
  })

  it('rejects an invalid failure rate', () => {
    expect(() => setFailureRate(1.5)).toThrow(RangeError)
  })
})
