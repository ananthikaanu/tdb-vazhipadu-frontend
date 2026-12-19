import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Offering } from '../api/types'

export const MIN_QUANTITY = 1
export const MAX_QUANTITY = 10
export const CART_STORAGE_KEY = 'vazhipadu-cart'

export interface CartLine {
  offeringId: string
  name: string
  price: number
  quantity: number
}

interface CartState {
  templeId: string | null
  lines: CartLine[]
  addOffering: (offering: Offering) => void
  setQuantity: (offeringId: string, quantity: number) => void
  removeLine: (offeringId: string) => void
  clearCart: () => void
}

const emptyCart = { templeId: null, lines: [] }

function clampQuantity(quantity: number): number {
  return Math.min(MAX_QUANTITY, Math.max(MIN_QUANTITY, Math.trunc(quantity)))
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      ...emptyCart,
      addOffering: (offering) =>
        set((state) => {
          const lines = state.templeId === offering.templeId ? state.lines : []
          const existing = lines.find((line) => line.offeringId === offering.id)
          if (existing) {
            return {
              lines: lines.map((line) =>
                line === existing ? { ...line, quantity: clampQuantity(line.quantity + 1) } : line,
              ),
            }
          }
          const newLine = { offeringId: offering.id, name: offering.name, price: offering.price, quantity: MIN_QUANTITY }
          return { templeId: offering.templeId, lines: [...lines, newLine] }
        }),
      setQuantity: (offeringId, quantity) =>
        set((state) => {
          if (quantity < MIN_QUANTITY) {
            return withoutLine(state, offeringId)
          }
          return {
            lines: state.lines.map((line) =>
              line.offeringId === offeringId ? { ...line, quantity: clampQuantity(quantity) } : line,
            ),
          }
        }),
      removeLine: (offeringId) => set((state) => withoutLine(state, offeringId)),
      clearCart: () => set(emptyCart),
    }),
    {
      name: CART_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ templeId, lines }) => ({ templeId, lines }),
    },
  ),
)

function withoutLine(state: CartState, offeringId: string): Pick<CartState, 'templeId' | 'lines'> {
  const lines = state.lines.filter((line) => line.offeringId !== offeringId)
  return { templeId: lines.length > 0 ? state.templeId : null, lines }
}

export function cartTotal(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.price * line.quantity, 0)
}

export function cartItemCount(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0)
}
