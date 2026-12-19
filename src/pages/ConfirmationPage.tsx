import { format, parseISO } from 'date-fns'
import { useEffect, useRef } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { z } from 'zod'
import type { Order } from '../api/types'
import { formatRupees } from '../lib/format'

const confirmationStateSchema = z.object({
  order: z.object({
    id: z.string(),
    orderNumber: z.string(),
    templeId: z.string(),
    items: z.array(
      z.object({
        offeringId: z.string(),
        name: z.string(),
        price: z.number(),
        quantity: z.number(),
      }),
    ),
    devoteeName: z.string(),
    phone: z.string(),
    nakshatra: z.string(),
    offeringDate: z.iso.date(),
    createdAt: z.string(),
    total: z.number(),
    status: z.enum(['confirmed', 'cancelled']),
  }),
})

function readOrderFromState(state: unknown): Order | undefined {
  const parsed = confirmationStateSchema.safeParse(state)
  return parsed.success ? parsed.data.order : undefined
}

const linkClassName = 'inline-flex min-h-11 items-center font-medium text-orange-900 underline hover:text-orange-700'

export default function ConfirmationPage() {
  const { orderNumber } = useParams()
  const location = useLocation()
  const order = readOrderFromState(location.state)
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  if (!order || order.orderNumber !== orderNumber) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Order {orderNumber}</h1>
        <div role="status" className="rounded border border-stone-200 bg-white p-4">
          <p>The confirmation details are no longer available on this page. You can find the order in the orders list.</p>
          <div className="mt-2 flex flex-wrap gap-4">
            <Link to="/orders" className={linkClassName}>
              View orders
            </Link>
            <Link to="/" className={linkClassName}>
              Book another offering
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div role="status" className="rounded border border-green-300 bg-green-50 p-4 text-green-900">
        <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-semibold focus:outline-none">
          Order placed
        </h1>
        <p className="mt-1">Thank you, {order.devoteeName}. Your offering is booked.</p>
      </div>
      <dl className="grid gap-3 rounded border border-stone-200 bg-white p-4 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-stone-600">Order number</dt>
          <dd className="text-lg font-semibold">{order.orderNumber}</dd>
        </div>
        <div>
          <dt className="text-sm text-stone-600">Total</dt>
          <dd className="text-lg font-semibold">{formatRupees(order.total)}</dd>
        </div>
        <div>
          <dt className="text-sm text-stone-600">Date of offering</dt>
          <dd>{format(parseISO(order.offeringDate), 'd MMM yyyy')}</dd>
        </div>
        <div>
          <dt className="text-sm text-stone-600">Birth star</dt>
          <dd>{order.nakshatra}</dd>
        </div>
      </dl>
      <ul aria-label="Offerings booked" className="divide-y divide-stone-200 rounded border border-stone-200 bg-white">
        {order.items.map((item) => (
          <li key={item.offeringId} className="flex justify-between gap-4 p-3">
            <span>
              {item.name} × {item.quantity}
            </span>
            <span>{formatRupees(item.price * item.quantity)}</span>
          </li>
        ))}
      </ul>
      <Link to="/" className={linkClassName}>
        Book another offering
      </Link>
    </div>
  )
}
