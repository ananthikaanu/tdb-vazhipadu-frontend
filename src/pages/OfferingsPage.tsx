import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getOfferings, getTemples } from '../api'
import type { Temple } from '../api/types'
import AddToCartButton from '../components/AddToCartButton'
import LoadingStatus from '../components/LoadingStatus'
import OfferingCard from '../components/OfferingCard'
import QueryError from '../components/QueryError'
import { matchesSearch } from '../lib/search'

const fieldClassName =
  'w-full rounded border border-stone-300 bg-white px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-orange-800'

function OfferingsList({ temple }: { temple: Temple }) {
  const [search, setSearch] = useState('')
  const offeringsQuery = useQuery({
    queryKey: ['offerings', temple.id],
    queryFn: () => getOfferings(temple.id),
  })

  const visibleOfferings = (offeringsQuery.data ?? []).filter((offering) => matchesSearch(offering.name, search))

  return (
    <section aria-label={`Offerings at ${temple.name}`} className="space-y-4">
      <div>
        <label htmlFor="offering-search" className="mb-1 block font-medium">
          Search offerings
        </label>
        <input
          id="offering-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="e.g. Pushpanjali"
          className={fieldClassName}
        />
      </div>
      {offeringsQuery.isPending && <LoadingStatus label="Loading offerings..." />}
      {offeringsQuery.isError && (
        <QueryError
          title="Could not load offerings."
          error={offeringsQuery.error}
          onRetry={() => void offeringsQuery.refetch()}
        />
      )}
      {offeringsQuery.isSuccess && visibleOfferings.length === 0 && (
        <div role="status" className="rounded border border-stone-200 bg-white p-4">
          {search.trim() ? (
            <>
              <p>No offerings match "{search.trim()}"</p>
              <button
                type="button"
                onClick={() => setSearch('')}
                className="mt-2 font-medium text-orange-900 underline hover:text-orange-700"
              >
                Clear search
              </button>
            </>
          ) : (
            <p>This temple has no offerings yet.</p>
          )}
        </div>
      )}
      {visibleOfferings.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {visibleOfferings.map((offering) => (
            <OfferingCard
              key={offering.id}
              offering={offering}
              action={<AddToCartButton offering={offering} temple={temple} />}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

export default function OfferingsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const templesQuery = useQuery({ queryKey: ['temples'], queryFn: getTemples })

  const temples = templesQuery.data ?? []
  const selectedTemple = temples.find((temple) => temple.id === searchParams.get('temple')) ?? temples[0]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Offerings</h1>
      {templesQuery.isPending && <LoadingStatus label="Loading temples..." />}
      {templesQuery.isError && (
        <QueryError
          title="Could not load temples."
          error={templesQuery.error}
          onRetry={() => void templesQuery.refetch()}
        />
      )}
      {selectedTemple && (
        <>
          <div>
            <label htmlFor="temple-select" className="mb-1 block font-medium">
              Temple
            </label>
            <select
              id="temple-select"
              value={selectedTemple.id}
              onChange={(event) => setSearchParams({ temple: event.target.value })}
              className={fieldClassName}
            >
              {temples.map((temple) => (
                <option key={temple.id} value={temple.id}>
                  {temple.name}, {temple.location}
                </option>
              ))}
            </select>
          </div>
          <OfferingsList key={selectedTemple.id} temple={selectedTemple} />
        </>
      )}
    </div>
  )
}
