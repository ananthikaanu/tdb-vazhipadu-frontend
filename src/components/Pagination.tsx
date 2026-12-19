interface PaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

const buttonClassName =
  'rounded border border-stone-300 bg-white px-3 py-2 font-medium hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50'

export default function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-2">
      <button type="button" className={buttonClassName} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        Previous
      </button>
      <p aria-live="polite" className="text-sm text-stone-700">
        Page {page} of {totalPages}
      </p>
      <button
        type="button"
        className={buttonClassName}
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </button>
    </nav>
  )
}
