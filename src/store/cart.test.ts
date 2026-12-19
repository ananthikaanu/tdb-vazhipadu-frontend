import type { Offering } from '../api/types'
import { CART_STORAGE_KEY, CART_STORAGE_VERSION, cartItemCount, cartTotal, MAX_QUANTITY, useCartStore } from './cart'

const pushpanjali: Offering = { id: 'sabarimala-pushpanjali', templeId: 'sabarimala', name: 'Pushpanjali', price: 30, active: true }
const archana: Offering = { id: 'sabarimala-archana', templeId: 'sabarimala', name: 'Archana', price: 50, active: true }
const dhara: Offering = { id: 'ettumanoor-dhara', templeId: 'ettumanoor', name: 'Dhara', price: 120, active: true }

function cart() {
  return useCartStore.getState()
}

describe('cart store', () => {
  it('totals 2 Pushpanjali at 30 and 1 Archana at 50 as 110', () => {
    cart().addOffering(pushpanjali)
    cart().addOffering(pushpanjali)
    cart().addOffering(archana)

    expect(cart().lines).toEqual([
      { offeringId: 'sabarimala-pushpanjali', name: 'Pushpanjali', price: 30, quantity: 2 },
      { offeringId: 'sabarimala-archana', name: 'Archana', price: 50, quantity: 1 },
    ])
    expect(cartTotal(cart().lines)).toBe(110)
    expect(cartItemCount(cart().lines)).toBe(3)
  })

  it('keeps quantities between 1 and 10 and removes a line set below 1', () => {
    cart().addOffering(pushpanjali)
    cart().setQuantity(pushpanjali.id, 25)
    expect(cart().lines[0].quantity).toBe(MAX_QUANTITY)

    cart().addOffering(pushpanjali)
    expect(cart().lines[0].quantity).toBe(MAX_QUANTITY)

    cart().setQuantity(pushpanjali.id, 0)
    expect(cart().lines).toEqual([])
    expect(cart().templeId).toBeNull()
  })

  it('removes a single line', () => {
    cart().addOffering(pushpanjali)
    cart().addOffering(archana)

    cart().removeLine(pushpanjali.id)

    expect(cart().lines.map((line) => line.name)).toEqual(['Archana'])
  })

  it('starts a new cart when an offering from another temple is added', () => {
    cart().addOffering(pushpanjali)

    cart().addOffering(dhara)

    expect(cart().templeId).toBe('ettumanoor')
    expect(cart().lines.map((line) => line.name)).toEqual(['Dhara'])
  })

  it('saves the cart to localStorage', () => {
    cart().addOffering(archana)

    const saved = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? '{}')
    expect(saved.state).toEqual({
      templeId: 'sabarimala',
      lines: [{ offeringId: 'sabarimala-archana', name: 'Archana', price: 50, quantity: 1 }],
    })
  })

  it('restores the cart saved before a page refresh', async () => {
    localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({
        state: { templeId: 'sabarimala', lines: [{ offeringId: pushpanjali.id, name: 'Pushpanjali', price: 30, quantity: 2 }] },
        version: CART_STORAGE_VERSION,
      }),
    )

    await useCartStore.persist.rehydrate()

    expect(cartTotal(cart().lines)).toBe(60)
  })

  it.each([
    ['lines that are not a list', { templeId: 'sabarimala', lines: 'broken' }],
    ['a quantity that is not a number', { templeId: 'sabarimala', lines: [{ offeringId: pushpanjali.id, name: 'Pushpanjali', price: 30, quantity: 'abc' }] }],
  ])('starts with an empty cart when the saved cart has %s', async (_problem, savedState) => {
    cart().addOffering(archana)
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ state: savedState, version: CART_STORAGE_VERSION }))

    await useCartStore.persist.rehydrate()

    expect(cart().lines).toEqual([])
    expect(cart().templeId).toBeNull()
  })
})
