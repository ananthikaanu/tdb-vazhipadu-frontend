import { formatRupees } from '../lib/format'
import { useRef } from 'react'
import { cartTotal, MAX_QUANTITY, MIN_QUANTITY, useCartStore, type CartLine } from '../store/cart'

const stepButtonClassName =
  'flex h-11 w-11 items-center justify-center rounded border border-stone-300 bg-white text-lg font-semibold hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-orange-800 disabled:cursor-not-allowed disabled:text-stone-400'

export default function CartLines() {
  const lines = useCartStore((state) => state.lines)
  const setQuantity = useCartStore((state) => state.setQuantity)
  const removeLine = useCartStore((state) => state.removeLine)
  const headingRef = useRef<HTMLHeadingElement>(null)

  function removeAndKeepFocus(offeringId: string) {
    removeLine(offeringId)
    headingRef.current?.focus()
  }

  function decreaseQuantity(line: CartLine) {
    if (line.quantity <= MIN_QUANTITY) {
      removeAndKeepFocus(line.offeringId)
      return
    }
    setQuantity(line.offeringId, line.quantity - 1)
  }

  return (
    <section aria-labelledby="cart-lines-heading" className="space-y-3">
      <h2 id="cart-lines-heading" ref={headingRef} tabIndex={-1} className="text-xl font-semibold focus:outline-none">
        Offerings
      </h2>
      <ul className="divide-y divide-stone-200 rounded border border-stone-200 bg-white">
        {lines.map((line) => (
          <li key={line.offeringId} aria-label={line.name} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="font-semibold break-words">{line.name}</p>
              <p className="text-sm text-stone-600">{formatRupees(line.price)} each</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={`Decrease ${line.name} quantity`}
                  onClick={() => decreaseQuantity(line)}
                  className={stepButtonClassName}
                >
                  −
                </button>
                <output aria-label={`${line.name} quantity`} className="w-6 text-center font-semibold">
                  {line.quantity}
                </output>
                <button
                  type="button"
                  aria-label={`Increase ${line.name} quantity`}
                  onClick={() => setQuantity(line.offeringId, line.quantity + 1)}
                  disabled={line.quantity >= MAX_QUANTITY}
                  className={stepButtonClassName}
                >
                  +
                </button>
              </div>
              <p className="w-20 text-right font-semibold">{formatRupees(line.price * line.quantity)}</p>
              <button
                type="button"
                aria-label={`Remove ${line.name}`}
                onClick={() => removeAndKeepFocus(line.offeringId)}
                className="font-medium text-red-800 underline hover:text-red-900"
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
      <p className="flex justify-between rounded bg-orange-50 p-4 text-lg font-semibold">
        <span>Total</span>
        <output aria-label="Cart total">{formatRupees(cartTotal(lines))}</output>
      </p>
    </section>
  )
}
