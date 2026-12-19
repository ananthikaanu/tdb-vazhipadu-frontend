import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createOrder, getTemples } from '../api'
import type { CreateOrderRequest, Order } from '../api/types'
import CartLines from '../components/CartLines'
import OrderForm from '../components/OrderForm'
import type { OrderDetails } from '../lib/orderDetails'
import { useCartStore } from '../store/cart'

export default function CartPage() {
  const templeId = useCartStore((state) => state.templeId)
  const lines = useCartStore((state) => state.lines)
  const clearCart = useCartStore((state) => state.clearCart)
  const hasLines = lines.length > 0
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isPlacingOrder = useRef(false)
  const idempotencyKey = useRef<string | null>(null)
  const templesQuery = useQuery({ queryKey: ['temples'], queryFn: getTemples, enabled: hasLines })
  const temple = templesQuery.data?.find((candidate) => candidate.id === templeId)

  const placeOrder = useMutation({
    mutationFn: (request: CreateOrderRequest) => createOrder(request),
    retry: false,
    onSuccess: (order: Order) => {
      idempotencyKey.current = null
      clearCart()
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
      navigate(`/orders/${order.orderNumber}/confirmation`, { state: { order } })
    },
    onSettled: () => {
      isPlacingOrder.current = false
    },
  })

  function handleOrderDetails(details: OrderDetails) {
    if (isPlacingOrder.current || !templeId) {
      return
    }
    isPlacingOrder.current = true
    idempotencyKey.current ??= crypto.randomUUID()
    placeOrder.mutate({
      idempotencyKey: idempotencyKey.current,
      templeId,
      items: lines.map(({ offeringId, quantity }) => ({ offeringId, quantity })),
      ...details,
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Cart</h1>
        {hasLines && temple && <p className="text-stone-600">{temple.name}</p>}
      </div>
      {hasLines ? (
        <div className="grid gap-8 lg:grid-cols-2">
          <CartLines />
          <OrderForm
            onSubmit={handleOrderDetails}
            isSubmitting={placeOrder.isPending}
            submitError={placeOrder.error?.message ?? null}
          />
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
