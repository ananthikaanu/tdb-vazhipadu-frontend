import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { cancelOrder, getOrders } from '../api'
import type { Order, OrderStatus, Page } from '../api/types'
import ConfirmDialog from '../components/ConfirmDialog'
import OrderFilters, { type OrderFilterValues } from '../components/OrderFilters'
import OrderList from '../components/OrderList'
import Pagination from '../components/Pagination'

export const ORDERS_PAGE_SIZE = 10

const orderStatuses: OrderStatus[] = ['confirmed', 'cancelled']

function readFilters(searchParams: URLSearchParams): OrderFilterValues {
  const status = searchParams.get('status')
  return {
    status: orderStatuses.find((candidate) => candidate === status),
    date: searchParams.get('date') || undefined,
    phone: searchParams.get('phone') || undefined,
  }
}

function readPage(searchParams: URLSearchParams): number {
  const page = Number(searchParams.get('page'))
  return Number.isInteger(page) && page >= 1 ? page : 1
}

function withCancelledOrder(page: Page<Order> | undefined, cancelled: Order): Page<Order> | undefined {
  if (!page) {
    return page
  }
  return { ...page, items: page.items.map((order) => (order.id === cancelled.id ? cancelled : order)) }
}

export default function OrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = readFilters(searchParams)
  const page = readPage(searchParams)
  const queryClient = useQueryClient()
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null)
  const [cancelError, setCancelError] = useState<string | null>(null)
  const [cancelledMessage, setCancelledMessage] = useState<string | null>(null)
  const cancelledMessageRef = useRef<HTMLParagraphElement>(null)

  const ordersQuery = useQuery({
    queryKey: ['orders', { ...filters, page }],
    queryFn: () => getOrders({ ...filters, page, pageSize: ORDERS_PAGE_SIZE }),
    placeholderData: keepPreviousData,
  })

  const cancelMutation = useMutation({
    mutationFn: (order: Order) => cancelOrder(order.id),
    onSuccess: (cancelled) => {
      queryClient.setQueriesData<Page<Order>>({ queryKey: ['orders'] }, (cached) => withCancelledOrder(cached, cancelled))
      setOrderToCancel(null)
      setCancelledMessage(`Order ${cancelled.orderNumber} cancelled.`)
      return queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
    onError: (error, order) => {
      setOrderToCancel(null)
      setCancelError(`Could not cancel order ${order.orderNumber}. ${error.message}`)
    },
  })

  const updateFilters = useCallback(
    (changes: Partial<Record<keyof OrderFilterValues, string>>) => {
      setSearchParams((current) => {
        const next = new URLSearchParams(current)
        Object.entries(changes).forEach(([name, value]) => {
          if (value) {
            next.set(name, value)
          } else {
            next.delete(name)
          }
        })
        next.delete('page')
        return next
      })
    },
    [setSearchParams],
  )

  const goToPage = useCallback(
    (nextPage: number, options?: { replace: boolean }) => {
      setSearchParams((current) => {
        const next = new URLSearchParams(current)
        if (nextPage > 1) {
          next.set('page', String(nextPage))
        } else {
          next.delete('page')
        }
        return next
      }, options)
    },
    [setSearchParams],
  )

  const data = ordersQuery.data
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1
  const isPastLastPage = page > totalPages

  useEffect(() => {
    if (data && !ordersQuery.isPlaceholderData && isPastLastPage) {
      goToPage(totalPages, { replace: true })
    }
  }, [data, ordersQuery.isPlaceholderData, isPastLastPage, totalPages, goToPage])

  function focusCancelledMessage(event: Event) {
    if (cancelledMessageRef.current) {
      event.preventDefault()
      cancelledMessageRef.current.focus()
    }
  }

  function requestCancel(order: Order) {
    setCancelError(null)
    setCancelledMessage(null)
    setOrderToCancel(order)
  }

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Orders</h1>
      <OrderFilters filters={filters} onChange={updateFilters} />

      {cancelError && (
        <p role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-red-800">
          {cancelError}
        </p>
      )}

      {cancelledMessage && (
        <p
          ref={cancelledMessageRef}
          role="status"
          tabIndex={-1}
          className="rounded border border-green-300 bg-green-50 p-3 text-green-800 focus:outline-none"
        >
          {cancelledMessage}
        </p>
      )}

      {ordersQuery.isPending && <p role="status">Loading orders…</p>}

      {ordersQuery.isError && !data && (
        <div role="alert" className="space-y-2 rounded border border-red-300 bg-red-50 p-4 text-red-800">
          <p>Could not load orders. {ordersQuery.error.message}</p>
          <button
            type="button"
            onClick={() => ordersQuery.refetch()}
            className="rounded bg-red-700 px-4 py-2 font-medium text-white hover:bg-red-800"
          >
            Try again
          </button>
        </div>
      )}

      {data && data.total === 0 && (
        <p className="rounded border border-stone-200 bg-white p-4 text-stone-700">No orders match these filters.</p>
      )}

      {data && data.total > 0 && !isPastLastPage && (
        <div className={ordersQuery.isPlaceholderData ? 'opacity-60' : undefined} aria-busy={ordersQuery.isFetching}>
          <p className="mb-2 text-sm text-stone-600">
            {data.total} {data.total === 1 ? 'order' : 'orders'}
          </p>
          <OrderList orders={data.items} onCancelRequest={requestCancel} />
        </div>
      )}

      {data && data.total > 0 && !isPastLastPage && <Pagination page={page} totalPages={totalPages} onPageChange={goToPage} />}

      {orderToCancel && (
        <ConfirmDialog
          title={`Cancel order ${orderToCancel.orderNumber}?`}
          description={`This cancels the order for ${orderToCancel.devoteeName}. It cannot be undone.`}
          confirmLabel="Cancel order"
          cancelLabel="Keep order"
          isConfirming={cancelMutation.isPending}
          onConfirm={() => cancelMutation.mutate(orderToCancel)}
          onCancel={() => setOrderToCancel(null)}
          onCloseAutoFocus={focusCancelledMessage}
        />
      )}
    </section>
  )
}
