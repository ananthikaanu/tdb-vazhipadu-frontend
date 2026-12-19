import { useEffect, useState } from 'react'
import type { OrderStatus } from '../api/types'

export const PHONE_SEARCH_DELAY_MS = 300

export interface OrderFilterValues {
  status?: OrderStatus
  date?: string
  phone?: string
}

interface OrderFiltersProps {
  filters: OrderFilterValues
  onChange: (changes: Partial<Record<keyof OrderFilterValues, string>>) => void
}

const fieldClassName = 'w-full rounded border border-stone-300 bg-white px-3 py-2'

export default function OrderFilters({ filters, onChange }: OrderFiltersProps) {
  const [phoneInput, setPhoneInput] = useState(filters.phone ?? '')
  const appliedPhone = filters.phone ?? ''

  useEffect(() => {
    const searchDigits = phoneInput.replace(/\D/g, '')
    if (searchDigits === appliedPhone) {
      return
    }
    const timer = setTimeout(() => onChange({ phone: searchDigits }), PHONE_SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [phoneInput, appliedPhone, onChange])

  return (
    <form role="search" aria-label="Filter orders" className="grid gap-3 sm:grid-cols-3" onSubmit={(event) => event.preventDefault()}>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Status
        <select
          className={fieldClassName}
          value={filters.status ?? ''}
          onChange={(event) => onChange({ status: event.target.value })}
        >
          <option value="">All</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Offering date
        <input
          type="date"
          className={fieldClassName}
          value={filters.date ?? ''}
          onChange={(event) => onChange({ date: event.target.value })}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Phone number
        <input
          type="search"
          inputMode="numeric"
          placeholder="Search by phone"
          className={fieldClassName}
          value={phoneInput}
          onChange={(event) => setPhoneInput(event.target.value)}
        />
      </label>
    </form>
  )
}
