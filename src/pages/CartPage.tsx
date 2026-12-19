import { useQuery } from '@tanstack/react-query'
import { format, parseISO } from 'date-fns'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getTemples } from '../api'
import CartLines from '../components/CartLines'
import OrderForm from '../components/OrderForm'
import type { OrderDetails } from '../lib/orderDetails'
import { useCartStore } from '../store/cart'

export default function CartPage() {
  const templeId = useCartStore((state) => state.templeId)
  const hasLines = useCartStore((state) => state.lines.length > 0)
  const [checkedDetails, setCheckedDetails] = useState<OrderDetails | null>(null)
  const templesQuery = useQuery({ queryKey: ['temples'], queryFn: getTemples, enabled: hasLines })
  const temple = templesQuery.data?.find((candidate) => candidate.id === templeId)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Cart</h1>
        {hasLines && temple && <p className="text-stone-600">{temple.name}</p>}
      </div>
      {hasLines ? (
        <div className="grid gap-8 lg:grid-cols-2">
          <CartLines />
          <div className="space-y-4">
            <OrderForm onSubmit={setCheckedDetails} />
            {checkedDetails && (
              <p role="status" className="rounded border border-green-300 bg-green-50 p-4 text-green-900">
                Details checked for {checkedDetails.devoteeName} ({checkedDetails.nakshatra}) on{' '}
                {format(parseISO(checkedDetails.offeringDate), 'd MMM yyyy')}.
              </p>
            )}
          </div>
        </div>
      ) : (
        <div role="status" className="rounded border border-stone-200 bg-white p-4">
          <p>Your cart is empty. Add at least one offering to place an order.</p>
          <Link to="/" className="mt-2 inline-block font-medium text-orange-900 underline hover:text-orange-700">
            Browse offerings
          </Link>
        </div>
      )}
    </div>
  )
}
