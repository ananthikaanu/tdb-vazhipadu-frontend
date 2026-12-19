import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { format, subDays } from 'date-fns'
import { Route, Routes } from 'react-router-dom'
import { createOrder, getTemples } from '../api'
import type { Offering, Order } from '../api/types'
import { todayIsoDate } from '../lib/orderDetails'
import { CART_STORAGE_KEY, useCartStore } from '../store/cart'
import { renderWithProviders } from '../test/renderWithProviders'
import CartPage from './CartPage'
import ConfirmationPage from './ConfirmationPage'

vi.mock('../api', () => ({
  getTemples: vi.fn(),
  createOrder: vi.fn(),
}))

const pushpanjali: Offering = { id: 'sabarimala-pushpanjali', templeId: 'sabarimala', name: 'Pushpanjali', price: 30, active: true }
const archana: Offering = { id: 'sabarimala-archana', templeId: 'sabarimala', name: 'Archana', price: 50, active: true }

function addToCart(offering: Offering, times = 1) {
  for (let count = 0; count < times; count += 1) {
    useCartStore.getState().addOffering(offering)
  }
}

const placedOrder: Order = {
  id: 'order-1',
  orderNumber: 'TDB-1051',
  templeId: 'sabarimala',
  items: [
    { offeringId: pushpanjali.id, name: 'Pushpanjali', price: 30, quantity: 2 },
    { offeringId: archana.id, name: 'Archana', price: 50, quantity: 1 },
  ],
  devoteeName: 'Lakshmi Nair',
  phone: '9876543210',
  nakshatra: 'Rohini',
  offeringDate: todayIsoDate(),
  createdAt: new Date().toISOString(),
  total: 110,
  status: 'confirmed',
}

function renderCheckout() {
  return renderWithProviders(
    <Routes>
      <Route path="/cart" element={<CartPage />} />
      <Route path="/orders/:orderNumber/confirmation" element={<ConfirmationPage />} />
    </Routes>,
    { route: '/cart' },
  )
}

async function fillValidDetails(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Devotee name'), 'Lakshmi Nair')
  await user.type(screen.getByLabelText('Phone number'), '9876543210')
  await user.selectOptions(screen.getByLabelText('Birth star (nakshatra)'), 'Rohini')
  await user.type(screen.getByLabelText('Date of offering'), todayIsoDate())
}

function cartLine(name: string): HTMLElement {
  return screen.getByRole('listitem', { name })
}

describe('CartPage', () => {
  beforeEach(() => {
    vi.mocked(createOrder).mockReset()
    vi.mocked(getTemples).mockResolvedValue([
      { id: 'sabarimala', name: 'Sabarimala Sree Dharma Sastha Temple', location: 'Pathanamthitta' },
    ])
  })

  it('shows 2 Pushpanjali at ₹30 and 1 Archana at ₹50 as a total of ₹110', async () => {
    addToCart(pushpanjali, 2)
    addToCart(archana)
    renderWithProviders(<CartPage />)

    expect(within(cartLine('Pushpanjali')).getByText('₹60')).toBeInTheDocument()
    expect(within(cartLine('Archana')).getByText('₹50')).toBeInTheDocument()
    expect(screen.getByLabelText('Cart total')).toHaveTextContent('₹110')
    expect(await screen.findByText('Sabarimala Sree Dharma Sastha Temple')).toBeInTheDocument()
  })

  it('changes quantities and updates the total', async () => {
    const user = userEvent.setup()
    addToCart(pushpanjali)
    renderWithProviders(<CartPage />)

    await user.click(screen.getByRole('button', { name: 'Increase Pushpanjali quantity' }))
    await user.click(screen.getByRole('button', { name: 'Increase Pushpanjali quantity' }))
    expect(screen.getByLabelText('Pushpanjali quantity')).toHaveTextContent('3')
    expect(screen.getByLabelText('Cart total')).toHaveTextContent('₹90')

    await user.click(screen.getByRole('button', { name: 'Decrease Pushpanjali quantity' }))
    expect(screen.getByLabelText('Cart total')).toHaveTextContent('₹60')
  })

  it('stops increasing at 10 per offering', async () => {
    addToCart(pushpanjali, 10)
    renderWithProviders(<CartPage />)

    expect(screen.getByRole('button', { name: 'Increase Pushpanjali quantity' })).toBeDisabled()
  })

  it('removes a line with the remove button or by decreasing below 1', async () => {
    const user = userEvent.setup()
    addToCart(pushpanjali)
    addToCart(archana)
    renderWithProviders(<CartPage />)

    await user.click(screen.getByRole('button', { name: 'Remove Archana' }))
    expect(screen.queryByRole('listitem', { name: 'Archana' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Cart total')).toHaveTextContent('₹30')
    expect(screen.getByRole('heading', { name: 'Offerings' })).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Decrease Pushpanjali quantity' }))
    expect(screen.getByRole('status')).toHaveTextContent('Your cart is empty. Add at least one offering to place an order.')
    expect(screen.queryByRole('button', { name: 'Place order' })).not.toBeInTheDocument()
  })

  it('keeps the cart after a page refresh', async () => {
    addToCart(pushpanjali, 2)
    addToCart(archana)
    const { unmount } = renderWithProviders(<CartPage />)
    unmount()
    const savedCart = localStorage.getItem(CART_STORAGE_KEY)
    useCartStore.setState({ templeId: null, lines: [] })
    localStorage.setItem(CART_STORAGE_KEY, savedCart ?? '')

    await useCartStore.persist.rehydrate()
    renderWithProviders(<CartPage />)

    expect(cartLine('Pushpanjali')).toBeInTheDocument()
    expect(cartLine('Archana')).toBeInTheDocument()
    expect(screen.getByLabelText('Cart total')).toHaveTextContent('₹110')
  })

  it('shows a message next to each invalid field when submitted empty', async () => {
    const user = userEvent.setup()
    addToCart(pushpanjali)
    renderWithProviders(<CartPage />)

    await user.click(screen.getByRole('button', { name: 'Place order' }))

    expect(screen.getByLabelText('Devotee name')).toHaveAccessibleDescription('Enter the devotee name')
    expect(screen.getByLabelText('Phone number')).toHaveAccessibleDescription(
      '10 digit mobile number, +91 is optional Enter a phone number',
    )
    expect(screen.getByLabelText('Birth star (nakshatra)')).toHaveAccessibleDescription('Choose a birth star')
    expect(screen.getByLabelText('Date of offering')).toHaveAccessibleDescription('Choose the date of the offering')
    expect(screen.getByLabelText('Devotee name')).toBeInvalid()
  })

  it('rejects a past date and an invalid phone number', async () => {
    const user = userEvent.setup()
    addToCart(pushpanjali)
    renderWithProviders(<CartPage />)

    await user.type(screen.getByLabelText('Devotee name'), 'Lakshmi Nair')
    await user.type(screen.getByLabelText('Phone number'), '12345')
    await user.selectOptions(screen.getByLabelText('Birth star (nakshatra)'), 'Rohini')
    await user.type(screen.getByLabelText('Date of offering'), format(subDays(new Date(), 1), 'yyyy-MM-dd'))
    await user.click(screen.getByRole('button', { name: 'Place order' }))

    expect(screen.getByLabelText('Phone number')).toHaveAccessibleDescription(
      '10 digit mobile number, +91 is optional Enter a 10 digit Indian mobile number starting with 6 to 9',
    )
    expect(screen.getByLabelText('Date of offering')).toHaveAccessibleDescription(
      'The date of the offering cannot be in the past',
    )
    expect(screen.getByLabelText('Devotee name')).not.toBeInvalid()
    expect(createOrder).not.toHaveBeenCalled()
  })

  it('places the order with cleaned details, shows the confirmation and empties the cart', async () => {
    const user = userEvent.setup()
    vi.mocked(createOrder).mockResolvedValue(placedOrder)
    addToCart(pushpanjali, 2)
    addToCart(archana)
    renderCheckout()

    await user.type(screen.getByLabelText('Devotee name'), '  Lakshmi Nair ')
    await user.type(screen.getByLabelText('Phone number'), '+91 98765 43210')
    await user.selectOptions(screen.getByLabelText('Birth star (nakshatra)'), 'Rohini')
    await user.type(screen.getByLabelText('Date of offering'), todayIsoDate())
    await user.click(screen.getByRole('button', { name: 'Place order' }))

    expect(await screen.findByRole('heading', { name: 'Order placed' })).toBeInTheDocument()
    expect(vi.mocked(createOrder).mock.calls[0][0]).toEqual({
      idempotencyKey: expect.any(String),
      templeId: 'sabarimala',
      items: [
        { offeringId: pushpanjali.id, quantity: 2 },
        { offeringId: archana.id, quantity: 1 },
      ],
      devoteeName: 'Lakshmi Nair',
      phone: '9876543210',
      nakshatra: 'Rohini',
      offeringDate: todayIsoDate(),
    })
    expect(screen.getByText('TDB-1051')).toBeInTheDocument()
    expect(screen.getByText('₹110')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Book another offering' })).toBeInTheDocument()
    expect(useCartStore.getState().lines).toHaveLength(0)
  })

  it('creates one order when Place order is double-clicked', async () => {
    const user = userEvent.setup()
    let resolveOrder: (order: Order) => void = () => {}
    vi.mocked(createOrder).mockReturnValue(new Promise((resolve) => (resolveOrder = resolve)))
    addToCart(pushpanjali)
    renderCheckout()

    await fillValidDetails(user)
    await user.dblClick(screen.getByRole('button', { name: 'Place order' }))

    expect(await screen.findByRole('button', { name: 'Placing order...' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Placing order...' }))
    expect(createOrder).toHaveBeenCalledTimes(1)

    resolveOrder(placedOrder)
    expect(await screen.findByRole('heading', { name: 'Order placed' })).toBeInTheDocument()
    expect(createOrder).toHaveBeenCalledTimes(1)
  })

  it('keeps the cart and form after a failure and places the order on retry', async () => {
    const user = userEvent.setup()
    vi.mocked(createOrder)
      .mockRejectedValueOnce(new Error('Network error: the server could not be reached. Please try again.'))
      .mockResolvedValueOnce(placedOrder)
    addToCart(pushpanjali, 2)
    addToCart(archana)
    renderCheckout()

    await fillValidDetails(user)
    await user.click(screen.getByRole('button', { name: 'Place order' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Your order was not placed')
    expect(alert).toHaveTextContent('Network error: the server could not be reached.')
    expect(screen.getByLabelText('Cart total')).toHaveTextContent('₹110')
    expect(useCartStore.getState().lines).toHaveLength(2)
    expect(screen.getByLabelText('Devotee name')).toHaveValue('Lakshmi Nair')
    expect(screen.getByLabelText('Phone number')).toHaveValue('9876543210')
    expect(screen.getByLabelText('Birth star (nakshatra)')).toHaveValue('Rohini')
    expect(screen.getByLabelText('Date of offering')).toHaveValue(todayIsoDate())

    await user.click(screen.getByRole('button', { name: 'Place order' }))

    expect(await screen.findByRole('heading', { name: 'Order placed' })).toBeInTheDocument()
    expect(createOrder).toHaveBeenCalledTimes(2)
    const [firstAttempt] = vi.mocked(createOrder).mock.calls[0]
    const [retryAttempt] = vi.mocked(createOrder).mock.calls[1]
    expect(retryAttempt.idempotencyKey).toBe(firstAttempt.idempotencyKey)
    expect(useCartStore.getState().lines).toHaveLength(0)
  })

  it('lists all 27 nakshatras', () => {
    addToCart(pushpanjali)
    renderWithProviders(<CartPage />)

    const options = within(screen.getByLabelText('Birth star (nakshatra)')).getAllByRole('option')
    expect(options).toHaveLength(28)
    expect(options[1]).toHaveTextContent('Ashwini')
    expect(options[27]).toHaveTextContent('Revathi')
  })
})
