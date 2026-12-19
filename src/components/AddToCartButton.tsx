import type { Offering, Temple } from '../api/types'
import { MAX_QUANTITY, useCartStore } from '../store/cart'

interface AddToCartButtonProps {
  offering: Offering
  temple: Temple
}

export default function AddToCartButton({ offering, temple }: AddToCartButtonProps) {
  const cartTempleId = useCartStore((state) => state.templeId)
  const quantityInCart = useCartStore(
    (state) => state.lines.find((line) => line.offeringId === offering.id)?.quantity ?? 0,
  )
  const addOffering = useCartStore((state) => state.addOffering)
  const isAtLimit = quantityInCart >= MAX_QUANTITY

  function handleAdd() {
    const cartBelongsToAnotherTemple = cartTempleId !== null && cartTempleId !== offering.templeId
    if (
      cartBelongsToAnotherTemple &&
      !window.confirm(`Your cart has offerings from another temple. Replace them with ${offering.name} at ${temple.name}?`)
    ) {
      return
    }
    addOffering(offering)
  }

  return (
    <div className="flex items-center gap-3">
      {quantityInCart > 0 && <span className="text-sm text-stone-600">{quantityInCart} in cart</span>}
      <button
        type="button"
        aria-label={`Add ${offering.name} to cart`}
        onClick={handleAdd}
        disabled={isAtLimit}
        className="rounded bg-orange-800 px-4 py-2 font-medium text-white hover:bg-orange-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-800 disabled:cursor-not-allowed disabled:bg-stone-400"
      >
        Add
      </button>
    </div>
  )
}
