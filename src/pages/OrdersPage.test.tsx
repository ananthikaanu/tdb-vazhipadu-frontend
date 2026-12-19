import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom'
import { cancelOrder, getOrders } from '../api'
import type { Order, OrdersQuery } from '../api/types'
import OrdersPage from './OrdersPage'

vi.mock('../api', () => ({
  getOrders: vi.fn(),
  cancelOrder: vi.fn(),
}))

const mockedGetOrders = vi.mocked(getOrders)
const mockedCancelOrder = vi.mocked(cancelOrder)

function buildOrder(index: number, overrides: Partial<Order> = {}): Order {
  return {
    id: `order-${index}`,
    orderNumber: `VZP-${1000 + index}`,
    templeId: 'temple-1',
    items: [
      { offeringId: 'pushpanjali', name: 'Pushpanjali', price: 50, quantity: 2 },
      { offeringId: 'payasam', name: 'Payasam', price: 150, quantity: 1 },
    ],
    devoteeName: `Devotee ${index}`,
    phone: `98765${String(index).padStart(5, '0')}`,
    nakshatra: 'Ashwathi',
    offeringDate: '2026-12-20',
    createdAt: '2026-12-01T10:00:00.000Z',
    total: 250,
    status: index % 2 === 0 ? 'cancelled' : 'confirmed',
    ...overrides,
  }
}

let serverOrders: Order[] = []

function serveOrders(query: OrdersQuery) {
  const matching = serverOrders
    .filter((order) => !query.status || order.status === query.status)
    .filter((order) => !query.date || order.offeringDate === query.date)
    .filter((order) => !query.phone || order.phone.includes(query.phone))
  const start = (query.page - 1) * query.pageSize
  return Promise.resolve(structuredClone({
    items: matching.slice(start, start + query.pageSize),
    total: matching.length,
    page: query.page,
    pageSize: query.pageSize,
  }))
}

function LocationProbe() {
  const location = useLocation()
  const navigate = useNavigate()
  return (
    <>
      <pre aria-label="Current URL">{location.search}</pre>
      <button type="button" onClick={() => navigate(-1)}>
        Back
      </button>
    </>
  )
}

function renderOrdersPage(initialUrl = '/orders') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialUrl]}>
        <OrdersPage />
        <LocationProbe />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function currentSearchParams(): URLSearchParams {
  return new URLSearchParams(screen.getByLabelText('Current URL').textContent ?? '')
}

function lastOrdersQuery(): OrdersQuery {
  return mockedGetOrders.mock.lastCall![0]
}

beforeEach(() => {
  serverOrders = Array.from({ length: 25 }, (_, index) => buildOrder(index + 1))
  mockedGetOrders.mockReset().mockImplementation(serveOrders)
  mockedCancelOrder.mockReset().mockImplementation((orderId) => {
    const order = serverOrders.find((candidate) => candidate.id === orderId)!
    order.status = 'cancelled'
    return Promise.resolve(structuredClone(order))
  })
})

describe('OrdersPage', () => {
  it('lists orders with date, devotee, offerings, total and status', async () => {
    renderOrdersPage()

    const order = await screen.findByRole('listitem', { name: 'Order VZP-1001' })
    expect(within(order).getByText('Devotee 1')).toBeInTheDocument()
    expect(within(order).getByText('20 Dec 2026')).toBeInTheDocument()
    expect(within(order).getByText('Pushpanjali × 2, Payasam')).toBeInTheDocument()
    expect(within(order).getByText('₹250')).toBeInTheDocument()
    expect(within(order).getByText('Confirmed')).toBeInTheDocument()
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(10)
  })

  it('filters by status and goes back to page 1', async () => {
    const user = userEvent.setup()
    renderOrdersPage('/orders?page=2')
    await screen.findByText('Page 2 of 3')

    await user.selectOptions(screen.getByLabelText('Status'), 'Cancelled')

    expect(await screen.findByText('Page 1 of 2')).toBeInTheDocument()
    expect(lastOrdersQuery()).toMatchObject({ status: 'cancelled', page: 1 })
    expect(currentSearchParams().get('status')).toBe('cancelled')
    expect(currentSearchParams().has('page')).toBe(false)
    const statuses = screen.getAllByRole('listitem').map((item) => within(item).getByText(/Confirmed|Cancelled/).textContent)
    expect(statuses.every((status) => status === 'Cancelled')).toBe(true)
  })

  it('restores filters and page from the URL after a refresh', async () => {
    serverOrders.forEach((order) => {
      order.status = 'confirmed'
      order.phone = '9876500000'
    })
    renderOrdersPage('/orders?status=confirmed&date=2026-12-20&phone=98765&page=2')

    expect(await screen.findByText('Page 2 of 3')).toBeInTheDocument()
    expect(screen.getByLabelText('Status')).toHaveValue('confirmed')
    expect(screen.getByLabelText('Offering date')).toHaveValue('2026-12-20')
    expect(screen.getByLabelText('Phone number')).toHaveValue('98765')
    expect(lastOrdersQuery()).toEqual({ status: 'confirmed', date: '2026-12-20', phone: '98765', page: 2, pageSize: 10 })
  })

  it('moves between pages with Next and Previous and keeps the page in the URL', async () => {
    const user = userEvent.setup()
    renderOrdersPage()
    await screen.findByText('Page 1 of 3')

    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(await screen.findByText('Page 2 of 3')).toBeInTheDocument()
    expect(currentSearchParams().get('page')).toBe('2')

    await user.click(screen.getByRole('button', { name: 'Previous' }))
    expect(await screen.findByText('Page 1 of 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
  })

  it('clamps a page beyond the last page to the last page', async () => {
    renderOrdersPage('/orders?page=9')

    expect(await screen.findByText('Page 3 of 3')).toBeInTheDocument()
    expect(currentSearchParams().get('page')).toBe('3')
    expect(screen.queryByText('No orders match these filters.')).not.toBeInTheDocument()
  })

  it('searches by phone after typing stops and resets the page', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      renderOrdersPage('/orders?page=2')
      await screen.findByText('Page 2 of 3')

      await user.type(screen.getByLabelText('Phone number'), '00007')
      expect(currentSearchParams().has('phone')).toBe(false)

      await act(() => vi.advanceTimersByTimeAsync(300))

      expect(currentSearchParams().get('phone')).toBe('00007')
      expect(currentSearchParams().has('page')).toBe(false)
      expect(await screen.findByRole('listitem', { name: 'Order VZP-1007' })).toBeInTheDocument()
      expect(screen.getAllByRole('listitem')).toHaveLength(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('clears the phone search on Back and does not push it into the URL again', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      renderOrdersPage()
      await screen.findByText('Page 1 of 3')

      await user.type(screen.getByLabelText('Phone number'), '00007')
      await act(() => vi.advanceTimersByTimeAsync(300))
      expect(currentSearchParams().get('phone')).toBe('00007')

      await user.click(screen.getByRole('button', { name: 'Back' }))
      await act(() => vi.advanceTimersByTimeAsync(300))

      expect(currentSearchParams().has('phone')).toBe(false)
      expect(screen.getByLabelText('Phone number')).toHaveValue('')
      expect(await screen.findByText('Page 1 of 3')).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('cancels an order after confirmation and shows it as cancelled without reloading', async () => {
    const user = userEvent.setup()
    renderOrdersPage()
    const order = await screen.findByRole('listitem', { name: 'Order VZP-1001' })

    await user.click(within(order).getByRole('button', { name: 'Cancel order VZP-1001' }))
    const dialog = screen.getByRole('alertdialog', { name: 'Cancel order VZP-1001?' })
    await user.click(within(dialog).getByRole('button', { name: 'Cancel order' }))

    expect(mockedCancelOrder).toHaveBeenCalledWith('order-1')
    const updatedOrder = await screen.findByRole('listitem', { name: 'Order VZP-1001' })
    expect(await within(updatedOrder).findByText('Cancelled')).toBeInTheDocument()
    expect(within(updatedOrder).queryByRole('button', { name: /Cancel order/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    const cancelledMessage = screen.getByRole('status')
    expect(cancelledMessage).toHaveTextContent('Order VZP-1001 cancelled.')
    await waitFor(() => expect(cancelledMessage).toHaveFocus())
  })

  it('moves focus into the confirmation and back to the trigger when kept', async () => {
    const user = userEvent.setup()
    renderOrdersPage()
    const order = await screen.findByRole('listitem', { name: 'Order VZP-1001' })
    const trigger = within(order).getByRole('button', { name: 'Cancel order VZP-1001' })

    await user.click(trigger)
    const dialog = screen.getByRole('alertdialog', { name: 'Cancel order VZP-1001?' })
    expect(within(dialog).getByRole('button', { name: 'Keep order' })).toHaveFocus()
    await user.tab()
    expect(within(dialog).getByRole('button', { name: 'Cancel order' })).toHaveFocus()
    await user.tab()
    expect(within(dialog).getByRole('button', { name: 'Keep order' })).toHaveFocus()

    await user.click(within(dialog).getByRole('button', { name: 'Keep order' }))
    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it('keeps the order when the confirmation is dismissed', async () => {
    const user = userEvent.setup()
    renderOrdersPage()
    const order = await screen.findByRole('listitem', { name: 'Order VZP-1001' })

    await user.click(within(order).getByRole('button', { name: 'Cancel order VZP-1001' }))
    await user.click(screen.getByRole('button', { name: 'Keep order' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()

    await user.click(within(order).getByRole('button', { name: 'Cancel order VZP-1001' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()

    expect(mockedCancelOrder).not.toHaveBeenCalled()
    expect(within(order).getByText('Confirmed')).toBeInTheDocument()
  })

  it('shows an error and keeps the status when cancelling fails', async () => {
    const user = userEvent.setup()
    mockedCancelOrder.mockRejectedValueOnce(new Error('Network error.'))
    renderOrdersPage()
    const order = await screen.findByRole('listitem', { name: 'Order VZP-1001' })

    await user.click(within(order).getByRole('button', { name: 'Cancel order VZP-1001' }))
    await user.click(screen.getByRole('button', { name: 'Cancel order' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not cancel order VZP-1001. Network error.')
    expect(within(order).getByText('Confirmed')).toBeInTheDocument()
  })

  it('shows an empty state when no orders match', async () => {
    renderOrdersPage('/orders?phone=11111')

    expect(await screen.findByText('No orders match these filters.')).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument()
  })

  it('shows a loading state and then an error with a working retry', async () => {
    const user = userEvent.setup()
    mockedGetOrders.mockRejectedValueOnce(new Error('Network error.'))
    renderOrdersPage()

    expect(screen.getByRole('status')).toHaveTextContent('Loading orders…')
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load orders. Network error.')

    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('listitem', { name: 'Order VZP-1001' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
