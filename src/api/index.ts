import { createSeedOrders, FIRST_ORDER_NUMBER, formatOrderNumber, offerings, SEED_ORDER_COUNT, temples } from './data'
import type { CreateOrderRequest, Offering, Order, OrderItem, OrdersQuery, Page, Temple } from './types'

const MIN_DELAY_MS = 200
const MAX_DELAY_MS = 1000
const DEFAULT_FAILURE_RATE = 0.1

function failureRateFromEnv(): number {
  const rate = Number(import.meta.env.VITE_FAILURE_RATE)
  const isValidRate = Boolean(import.meta.env.VITE_FAILURE_RATE) && rate >= 0 && rate <= 1
  return isValidRate ? rate : DEFAULT_FAILURE_RATE
}

let failureRate = failureRateFromEnv()
let orders: Order[] = createSeedOrders()
let nextOrderSequence = FIRST_ORDER_NUMBER + SEED_ORDER_COUNT
let ordersByIdempotencyKey = new Map<string, Order>()

export function setFailureRate(rate: number): void {
  if (!(rate >= 0 && rate <= 1)) {
    throw new RangeError('Failure rate must be between 0 and 1')
  }
  failureRate = rate
}

export function getFailureRate(): number {
  return failureRate
}

export function resetMockApi(): void {
  orders = createSeedOrders()
  nextOrderSequence = FIRST_ORDER_NUMBER + SEED_ORDER_COUNT
  ordersByIdempotencyKey = new Map()
}

function simulateNetwork<T>(handler: () => T): Promise<T> {
  const delay = MIN_DELAY_MS + Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS)
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (Math.random() < failureRate) {
        reject(new Error('Network error: the server could not be reached. Please try again.'))
        return
      }
      try {
        resolve(structuredClone(handler()))
      } catch (error) {
        reject(error)
      }
    }, delay)
  })
}

export function getTemples(): Promise<Temple[]> {
  return simulateNetwork(() => temples)
}

export function getOfferings(templeId: string): Promise<Offering[]> {
  return simulateNetwork(() => {
    if (!temples.some((temple) => temple.id === templeId)) {
      throw new Error(`Temple ${templeId} was not found`)
    }
    return offerings.filter((offering) => offering.templeId === templeId)
  })
}

function toOrderItems(request: CreateOrderRequest): OrderItem[] {
  if (request.items.length === 0) {
    throw new Error('An order needs at least one offering')
  }
  return request.items.map(({ offeringId, quantity }) => {
    const offering = offerings.find((candidate) => candidate.id === offeringId)
    if (!offering || offering.templeId !== request.templeId) {
      throw new Error(`Offering ${offeringId} is not available at this temple`)
    }
    if (!offering.active) {
      throw new Error(`${offering.name} is not available for booking`)
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error(`Quantity for ${offering.name} must be a whole number of at least 1`)
    }
    return { offeringId, name: offering.name, price: offering.price, quantity }
  })
}

export function createOrder(request: CreateOrderRequest): Promise<Order> {
  return simulateNetwork(() => {
    const existingOrder = ordersByIdempotencyKey.get(request.idempotencyKey)
    if (existingOrder) {
      return existingOrder
    }
    const items = toOrderItems(request)
    const order: Order = {
      id: crypto.randomUUID(),
      orderNumber: formatOrderNumber(nextOrderSequence),
      templeId: request.templeId,
      items,
      devoteeName: request.devoteeName,
      phone: request.phone,
      nakshatra: request.nakshatra,
      offeringDate: request.offeringDate,
      createdAt: new Date().toISOString(),
      total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
      status: 'confirmed',
    }
    nextOrderSequence += 1
    orders.push(order)
    ordersByIdempotencyKey.set(request.idempotencyKey, order)
    return order
  })
}

export function getOrders(query: OrdersQuery): Promise<Page<Order>> {
  return simulateNetwork(() => {
    const phoneDigits = query.phone?.replace(/\D/g, '') ?? ''
    const matching = orders
      .filter((order) => !query.status || order.status === query.status)
      .filter((order) => !query.date || order.offeringDate === query.date)
      .filter((order) => !phoneDigits || order.phone.includes(phoneDigits))
      .sort(
        (first, second) =>
          second.offeringDate.localeCompare(first.offeringDate) || second.createdAt.localeCompare(first.createdAt),
      )
    const start = (query.page - 1) * query.pageSize
    return {
      items: matching.slice(start, start + query.pageSize),
      total: matching.length,
      page: query.page,
      pageSize: query.pageSize,
    }
  })
}

export function cancelOrder(orderId: string): Promise<Order> {
  return simulateNetwork(() => {
    const order = orders.find((candidate) => candidate.id === orderId)
    if (!order) {
      throw new Error(`Order ${orderId} was not found`)
    }
    if (order.status === 'cancelled') {
      throw new Error(`Order ${order.orderNumber} is already cancelled`)
    }
    order.status = 'cancelled'
    return order
  })
}
