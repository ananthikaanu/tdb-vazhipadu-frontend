import type { ReactNode } from 'react'
import type { Offering } from '../api/types'
import { formatRupees } from '../lib/format'

interface OfferingCardProps {
  offering: Offering
  action?: ReactNode
}

export default function OfferingCard({ offering, action }: OfferingCardProps) {
  const cardTone = offering.active ? 'border-stone-200 bg-white' : 'border-stone-200 bg-stone-100 text-stone-600'
  return (
    <li
      aria-disabled={!offering.active || undefined}
      className={`flex flex-wrap items-center justify-between gap-3 rounded border p-4 ${cardTone}`}
    >
      <div className="min-w-0">
        <h2 className="font-semibold break-words">{offering.name}</h2>
        <p className="text-sm">{formatRupees(offering.price)}</p>
      </div>
      {offering.active ? (
        action
      ) : (
        <span className="rounded-full bg-stone-300 px-3 py-1 text-xs font-semibold text-stone-700">Unavailable</span>
      )}
    </li>
  )
}
