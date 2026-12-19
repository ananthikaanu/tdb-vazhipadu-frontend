import { format, parseISO } from 'date-fns'
import type { Order } from '../api/types'
import { formatRupees } from '../lib/format'
import OrderStatusBadge from './OrderStatusBadge'

interface OrderListProps {
  orders: Order[]
  onCancelRequest: (order: Order) => void
}

function describeItems(order: Order): string {
  return order.items.map((item) => (item.quantity > 1 ? `${item.name} × ${item.quantity}` : item.name)).join(', ')
}

export default function OrderList({ orders, onCancelRequest }: OrderListProps) {
  return (
    <ul aria-label="Orders" className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
      {orders.map((order) => (
        <li key={order.id} aria-label={`Order ${order.orderNumber}`} className="grid gap-2 p-4 sm:grid-cols-[1fr_auto] sm:items-start">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold">{order.devoteeName}</p>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="text-sm text-stone-600">
              {order.orderNumber} · <time dateTime={order.offeringDate}>{format(parseISO(order.offeringDate), 'd MMM yyyy')}</time> · {order.phone}
            </p>
            <p className="break-words text-sm">{describeItems(order)}</p>
          </div>
          <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
            <p className="font-semibold">{formatRupees(order.total)}</p>
            {order.status === 'confirmed' && (
              <button
                type="button"
                onClick={() => onCancelRequest(order)}
                aria-label={`Cancel order ${order.orderNumber}`}
                className="rounded border border-red-700 px-3 py-1 text-sm font-medium text-red-700 hover:bg-red-50"
              >
                Cancel
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}
