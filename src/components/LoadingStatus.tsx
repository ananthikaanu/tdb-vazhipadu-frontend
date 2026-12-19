interface LoadingStatusProps {
  label: string
}

export default function LoadingStatus({ label }: LoadingStatusProps) {
  return (
    <p role="status" className="animate-pulse py-4 text-stone-600">
      {label}
    </p>
  )
}
