import type { OrderStatus } from '../api/types'

const statusStyles: Record<OrderStatus, { label: string; className: string }> = {
  confirmed: { label: 'Confirmed', className: 'bg-green-100 text-green-800' },
  cancelled: { label: 'Cancelled', className: 'bg-stone-200 text-stone-700' },
}

export default function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { label, className } = statusStyles[status]
  return <span className={`rounded-full px-2 py-0.5 text-sm font-medium ${className}`}>{label}</span>
}
