import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { Order } from '../api/types'
import ConfirmationPage from './ConfirmationPage'

const order: Order = {
  id: 'order-1',
  orderNumber: 'TDB-1051',
  templeId: 'ettumanoor',
  items: [{ offeringId: 'ettumanoor-dhara', name: 'Dhara', price: 120, quantity: 3 }],
  devoteeName: 'Arjun Menon',
  phone: '9876543210',
  nakshatra: 'Thiruvathira',
  offeringDate: '2027-01-15',
  createdAt: '2026-12-19T10:00:00.000Z',
  total: 360,
  status: 'confirmed',
}

function renderConfirmation(state: unknown) {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/orders/TDB-1051/confirmation', state }]}>
      <Routes>
        <Route path="/orders/:orderNumber/confirmation" element={<ConfirmationPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ConfirmationPage', () => {
  it('shows the order number, total from the API, date and booked offerings', () => {
    renderConfirmation({ order })

    expect(screen.getByRole('heading', { name: 'Order placed' })).toHaveFocus()
    expect(screen.getByText('TDB-1051')).toBeInTheDocument()
    expect(screen.getAllByText('₹360')).toHaveLength(2)
    expect(screen.getByText('15 Jan 2027')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Offerings booked' })).toHaveTextContent('Dhara × 3')
    expect(screen.getByRole('link', { name: 'Book another offering' })).toHaveAttribute('href', '/')
  })

  it('shows a fallback message when the page is opened without the order in router state', () => {
    renderConfirmation(null)

    expect(screen.getByRole('heading', { name: 'Order TDB-1051' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('no longer available')
    expect(screen.getByRole('link', { name: 'View orders' })).toHaveAttribute('href', '/orders')
  })

  it('shows the fallback message instead of crashing when router state is malformed', () => {
    renderConfirmation({ order: { orderNumber: 'TDB-1051', offeringDate: 'not a date' } })

    expect(screen.getByRole('status')).toHaveTextContent('no longer available')
  })
})
