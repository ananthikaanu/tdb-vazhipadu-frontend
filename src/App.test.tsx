import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { setFailureRate } from './api'
import App from './App'
import { todayIsoDate } from './lib/orderDetails'
import { renderWithProviders } from './test/renderWithProviders'

type User = ReturnType<typeof userEvent.setup>

const slowApi = { timeout: 5000 }

async function tabTo(user: User, target: HTMLElement) {
  for (let presses = 0; presses < 60 && document.activeElement !== target; presses += 1) {
    await user.tab()
  }
  expect(target).toHaveFocus()
}

describe('Booking flow with the keyboard only', () => {
  beforeEach(() => {
    setFailureRate(0)
  })

  it('offers a skip link as the first tab stop', async () => {
    const user = userEvent.setup()
    renderWithProviders(<App />)

    await user.tab()

    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveFocus()
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main-content')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content')
  })

  it('books an offering from the offerings list to the confirmation', async () => {
    const user = userEvent.setup()
    renderWithProviders(<App />)

    const addPushpanjali = await screen.findByRole('button', { name: 'Add Pushpanjali to cart' }, slowApi)
    await tabTo(user, addPushpanjali)
    await user.keyboard('{Enter}')
    expect(screen.getByText('1 in cart')).toBeInTheDocument()

    await user.keyboard(' ')
    expect(screen.getByText('2 in cart')).toBeInTheDocument()

    await tabTo(user, screen.getByRole('link', { name: 'Cart' }))
    await user.keyboard('{Enter}')
    expect(screen.getByRole('heading', { level: 1, name: 'Cart' })).toBeInTheDocument()

    await tabTo(user, screen.getByRole('button', { name: 'Decrease Pushpanjali quantity' }))
    await user.keyboard('{Enter}')
    expect(screen.getByLabelText('Pushpanjali quantity')).toHaveTextContent('1')

    await tabTo(user, screen.getByRole('button', { name: 'Place order' }))
    await user.keyboard('{Enter}')

    const devoteeName = screen.getByLabelText('Devotee name')
    await waitFor(() => expect(devoteeName).toHaveFocus())
    expect(devoteeName).toHaveAttribute('aria-invalid', 'true')
    expect(devoteeName).toHaveAccessibleDescription('Enter the devotee name')
    expect(screen.getByText('Enter the devotee name')).toHaveAttribute('aria-live', 'polite')

    await user.keyboard('Lakshmi Nair')
    await user.tab()
    expect(screen.getByLabelText('Phone number')).toHaveFocus()
    await user.keyboard('9876543210')
    await user.tab()
    const nakshatra = screen.getByLabelText('Birth star (nakshatra)')
    expect(nakshatra).toHaveFocus()
    await user.selectOptions(nakshatra, 'Rohini')
    await user.tab()
    expect(screen.getByLabelText('Date of offering')).toHaveFocus()
    await user.keyboard(todayIsoDate())
    await user.tab()
    expect(screen.getByRole('button', { name: 'Place order' })).toHaveFocus()
    expect(screen.queryByText('Enter the devotee name')).not.toBeInTheDocument()

    await user.keyboard('{Enter}')

    const confirmationHeading = await screen.findByRole('heading', { name: 'Order placed' }, slowApi)
    expect(confirmationHeading).toHaveFocus()
    expect(screen.getByText('Thank you, Lakshmi Nair. Your offering is booked.')).toBeInTheDocument()
  }, 15000)
})

describe('App shell', () => {
  beforeEach(() => {
    setFailureRate(0)
  })

  it('navigates between the main pages from the header', async () => {
    const user = userEvent.setup()
    renderWithProviders(<App />)

    expect(screen.getByRole('heading', { level: 1, name: 'Offerings' })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Orders' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Orders' })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Cart' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Cart' })).toBeInTheDocument()
  })
})
