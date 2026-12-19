import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { setFailureRate } from './api'
import App from './App'
import { renderWithProviders } from './test/renderWithProviders'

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
