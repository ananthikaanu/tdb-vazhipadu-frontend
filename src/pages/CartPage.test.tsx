import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { format, subDays } from 'date-fns'
import { getTemples } from '../api'
import type { Offering } from '../api/types'
import { todayIsoDate } from '../lib/orderDetails'
import { CART_STORAGE_KEY, useCartStore } from '../store/cart'
import { renderWithProviders } from '../test/renderWithProviders'
import CartPage from './CartPage'

vi.mock('../api', () => ({
  getTemples: vi.fn(),
}))

const pushpanjali: Offering = { id: 'sabarimala-pushpanjali', templeId: 'sabarimala', name: 'Pushpanjali', price: 30, active: true }
const archana: Offering = { id: 'sabarimala-archana', templeId: 'sabarimala', name: 'Archana', price: 50, active: true }

function addToCart(offering: Offering, times = 1) {
  for (let count = 0; count < times; count += 1) {
    useCartStore.getState().addOffering(offering)
  }
}

function cartLine(name: string): HTMLElement {
  return screen.getByRole('listitem', { name })
}

describe('CartPage', () => {
  beforeEach(() => {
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
    expect(screen.queryByText(/Details checked/)).not.toBeInTheDocument()
  })

  it('accepts valid details with today as the offering date', async () => {
    const user = userEvent.setup()
    addToCart(pushpanjali)
    renderWithProviders(<CartPage />)

    await user.type(screen.getByLabelText('Devotee name'), '  Lakshmi Nair ')
    await user.type(screen.getByLabelText('Phone number'), '+91 98765 43210')
    await user.selectOptions(screen.getByLabelText('Birth star (nakshatra)'), 'Rohini')
    await user.type(screen.getByLabelText('Date of offering'), todayIsoDate())
    await user.click(screen.getByRole('button', { name: 'Place order' }))

    expect(await screen.findByText(/Details checked for Lakshmi Nair \(Rohini\)/)).toBeInTheDocument()
    expect(screen.getByLabelText('Devotee name')).not.toBeInvalid()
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
