interface QueryErrorProps {
  title: string
  error: Error
  onRetry: () => void
}

export default function QueryError({ title, error, onRetry }: QueryErrorProps) {
  return (
    <div role="alert" className="rounded border border-red-300 bg-red-50 p-4 text-red-900">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm">{error.message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 rounded bg-red-800 px-4 py-2 font-medium text-white hover:bg-red-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-800"
      >
        Try again
      </button>
    </div>
  )
}
