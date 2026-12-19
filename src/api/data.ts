import { fakerEN_IN as faker } from '@faker-js/faker'
import { addDays, format, subDays } from 'date-fns'
import { NAKSHATRAS } from '../lib/nakshatras'
import type { Offering, Order, OrderItem, Temple } from './types'

export const SEED_ORDER_COUNT = 50
export const FIRST_ORDER_NUMBER = 1001

export const temples: Temple[] = [
  { id: 'sabarimala', name: 'Sabarimala Sree Dharma Sastha Temple', location: 'Pathanamthitta' },
  { id: 'ettumanoor', name: 'Ettumanoor Mahadeva Temple', location: 'Kottayam' },
  { id: 'chettikulangara', name: 'Chettikulangara Devi Temple', location: 'Alappuzha' },
]

type OfferingSeed = [name: string, price: number, active: boolean]

const offeringSeedsByTemple: Record<string, OfferingSeed[]> = {
  sabarimala: [
    ['Pushpanjali', 30, true],
    ['Archana', 50, true],
    ['Neyyabhishekam', 100, true],
    ['Appam', 45, true],
    ['Aravana Payasam', 100, true],
    ['Ganapathi Homam', 375, true],
    ['Usha Pooja', 1500, true],
    ['Padi Pooja', 75000, false],
    ['Udayasthamana Pooja', 61800, false],
  ],
  ettumanoor: [
    ['Pushpanjali', 30, true],
    ['Archana', 50, true],
    ['Dhara', 120, true],
    ['Rudrabhishekam', 750, true],
    ['Mrityunjaya Homam', 1000, true],
    ['Palpayasam', 80, true],
    ['Vilakku', 20, true],
    ['Bhagavathi Seva', 500, false],
    ['Thulabharam', 2500, false],
    ['Nei Vilakku', 40, true],
  ],
  chettikulangara: [
    ['Pushpanjali', 30, true],
    ['Archana', 50, true],
    ['Kumkumarchana', 60, true],
    ['Chuttuvilakku', 1500, true],
    ['Neyyvilakku', 25, true],
    ['Kadumpayasam', 90, true],
    ['Bhagavathi Seva', 400, true],
    ['Kuthiyottam', 25000, false],
    ['Ponnin Kudam', 5000, false],
  ],
}

function slug(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '-')
}

export const offerings: Offering[] = temples.flatMap((temple) =>
  offeringSeedsByTemple[temple.id].map(([name, price, active]) => ({
    id: `${temple.id}-${slug(name)}`,
    templeId: temple.id,
    name,
    price,
    active,
  })),
)

export function formatOrderNumber(sequence: number): string {
  return `TDB-${sequence}`
}

function randomIndianPhone(): string {
  return faker.helpers.arrayElement(['6', '7', '8', '9']) + faker.string.numeric(9)
}

function seedOrder(sequence: number, referenceDate: Date): Order {
  const temple = faker.helpers.arrayElement(temples)
  const activeOfferings = offerings.filter((offering) => offering.templeId === temple.id && offering.active)
  const chosen = faker.helpers.arrayElements(activeOfferings, { min: 1, max: 3 })
  const items: OrderItem[] = chosen.map((offering) => ({
    offeringId: offering.id,
    name: offering.name,
    price: offering.price,
    quantity: faker.number.int({ min: 1, max: 3 }),
  }))
  const createdAt = faker.date.between({ from: subDays(referenceDate, 30), to: referenceDate })
  const offeringDate = addDays(createdAt, faker.number.int({ min: 0, max: 14 }))

  return {
    id: faker.string.uuid(),
    orderNumber: formatOrderNumber(sequence),
    templeId: temple.id,
    items,
    devoteeName: `${faker.person.firstName()} ${faker.person.lastName()}`,
    phone: randomIndianPhone(),
    nakshatra: faker.helpers.arrayElement(NAKSHATRAS),
    offeringDate: format(offeringDate, 'yyyy-MM-dd'),
    createdAt: createdAt.toISOString(),
    total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    status: faker.helpers.weightedArrayElement([
      { weight: 85, value: 'confirmed' as const },
      { weight: 15, value: 'cancelled' as const },
    ]),
  }
}

export function createSeedOrders(referenceDate: Date = new Date()): Order[] {
  faker.seed(9522)
  return Array.from({ length: SEED_ORDER_COUNT }, (_, index) => seedOrder(FIRST_ORDER_NUMBER + index, referenceDate))
}
