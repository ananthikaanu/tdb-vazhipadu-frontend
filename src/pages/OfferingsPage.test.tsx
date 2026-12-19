import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { getOfferings, getTemples } from '../api'
import type { Offering, Temple } from '../api/types'
import { useCartStore } from '../store/cart'
import { renderWithProviders } from '../test/renderWithProviders'
import OfferingsPage from './OfferingsPage'

vi.mock('../api', () => ({
  getTemples: vi.fn(),
  getOfferings: vi.fn(),
}))

const temples: Temple[] = [
  { id: 'sabarimala', name: 'Sabarimala Sree Dharma Sastha Temple', location: 'Pathanamthitta' },
  { id: 'ettumanoor', name: 'Ettumanoor Mahadeva Temple', location: 'Kottayam' },
]

const offeringsByTemple: Record<string, Offering[]> = {
  sabarimala: [
    { id: 'sabarimala-pushpanjali', templeId: 'sabarimala', name: 'Pushpanjali', price: 30, active: true },
    { id: 'sabarimala-archana', templeId: 'sabarimala', name: 'Archana', price: 50, active: true },
    { id: 'sabarimala-padi-pooja', templeId: 'sabarimala', name: 'Padi Pooja', price: 75000, active: false },
  ],
  ettumanoor: [{ id: 'ettumanoor-dhara', templeId: 'ettumanoor', name: 'Dhara', price: 120, active: true }],
}

const mockedGetTemples = vi.mocked(getTemples)
const mockedGetOfferings = vi.mocked(getOfferings)

function offeringNames(): string[] {
  return screen.queryAllByRole('listitem').map((item) => within(item).getByRole('heading').textContent ?? '')
}

describe('OfferingsPage', () => {
  beforeEach(() => {
    mockedGetTemples.mockReset().mockResolvedValue(temples)
    mockedGetOfferings.mockReset().mockImplementation(async (templeId) => offeringsByTemple[templeId])
  })

  it('shows the first temple offerings with rupee prices after loading', async () => {
    renderWithProviders(<OfferingsPage />)

    expect(screen.getByRole('status')).toHaveTextContent('Loading temples...')
    expect(await screen.findByText('Pushpanjali')).toBeInTheDocument()
    expect(screen.getByLabelText('Temple')).toHaveValue('sabarimala')
    expect(screen.getByText('₹30')).toBeInTheDocument()
    expect(screen.getByText('₹50')).toBeInTheDocument()
  })

  it('shows only matching offerings when typing "push"', async () => {
    const user = userEvent.setup()
    renderWithProviders(<OfferingsPage />)
    await screen.findByText('Pushpanjali')

    await user.type(screen.getByLabelText('Search offerings'), 'push')

    expect(offeringNames()).toEqual(['Pushpanjali'])
  })

  it('shows an empty state that clears the search', async () => {
    const user = userEvent.setup()
    renderWithProviders(<OfferingsPage />)
    await screen.findByText('Pushpanjali')

    await user.type(screen.getByLabelText('Search offerings'), 'zzz')
    expect(screen.getByRole('status')).toHaveTextContent('No offerings match "zzz"')

    await user.click(screen.getByRole('button', { name: 'Clear search' }))
    expect(screen.getByLabelText('Search offerings')).toHaveValue('')
    expect(offeringNames()).toHaveLength(3)
  })

  it('tells the devotee when a temple has no offerings', async () => {
    mockedGetOfferings.mockResolvedValue([])
    renderWithProviders(<OfferingsPage />)

    expect(await screen.findByText('This temple has no offerings yet.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument()
  })

  it('marks inactive offerings as unavailable', async () => {
    renderWithProviders(<OfferingsPage />)

    const inactiveCard = (await screen.findByText('Padi Pooja')).closest('li')
    expect(within(inactiveCard as HTMLElement).getByText('Unavailable')).toBeInTheDocument()
    const activeCard = screen.getByText('Pushpanjali').closest('li')
    expect(within(activeCard as HTMLElement).queryByText('Unavailable')).not.toBeInTheDocument()
  })

  it('loads the offerings of the temple the devotee picks', async () => {
    const user = userEvent.setup()
    renderWithProviders(<OfferingsPage />)
    await screen.findByText('Pushpanjali')

    await user.selectOptions(screen.getByLabelText('Temple'), 'ettumanoor')

    expect(await screen.findByText('Dhara')).toBeInTheDocument()
    expect(screen.queryByText('Pushpanjali')).not.toBeInTheDocument()
    expect(mockedGetOfferings).toHaveBeenLastCalledWith('ettumanoor')
  })

  it('selects the temple given in the URL', async () => {
    renderWithProviders(<OfferingsPage />, { route: '/?temple=ettumanoor' })

    expect(await screen.findByText('Dhara')).toBeInTheDocument()
    expect(screen.getByLabelText('Temple')).toHaveValue('ettumanoor')
  })

  it('shows an error with a way to try again when offerings fail to load', async () => {
    const user = userEvent.setup()
    mockedGetOfferings.mockRejectedValueOnce(new Error('Network error'))
    renderWithProviders(<OfferingsPage />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Could not load offerings.')

    await user.click(within(alert).getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('Pushpanjali')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows an error with a way to try again when temples fail to load', async () => {
    const user = userEvent.setup()
    mockedGetTemples.mockRejectedValueOnce(new Error('Network error'))
    renderWithProviders(<OfferingsPage />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Could not load temples.')

    await user.click(within(alert).getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('Pushpanjali')).toBeInTheDocument()
  })

  it('replaces the error with a loading status while trying again', async () => {
    const user = userEvent.setup()
    let resolveRetry: (offerings: Offering[]) => void = () => {}
    mockedGetOfferings
      .mockRejectedValueOnce(new Error('Network error'))
      .mockImplementationOnce(
        () =>
          new Promise<Offering[]>((resolve) => {
            resolveRetry = resolve
          }),
      )
    renderWithProviders(<OfferingsPage />)

    const alert = await screen.findByRole('alert')
    await user.click(within(alert).getByRole('button', { name: 'Try again' }))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Loading offerings...')

    resolveRetry(offeringsByTemple.sabarimala)
    expect(await screen.findByText('Pushpanjali')).toBeInTheDocument()
  })

  it('adds offerings to the cart and counts repeated adds', async () => {
    const user = userEvent.setup()
    renderWithProviders(<OfferingsPage />)
    await screen.findByText('Pushpanjali')

    await user.click(screen.getByRole('button', { name: 'Add Pushpanjali to cart' }))
    await user.click(screen.getByRole('button', { name: 'Add Pushpanjali to cart' }))

    expect(screen.getByText('2 in cart')).toBeInTheDocument()
    expect(useCartStore.getState().lines).toEqual([
      { offeringId: 'sabarimala-pushpanjali', name: 'Pushpanjali', price: 30, quantity: 2 },
    ])
  })

  it('does not offer an add button for unavailable offerings', async () => {
    renderWithProviders(<OfferingsPage />)
    await screen.findByText('Padi Pooja')

    expect(screen.queryByRole('button', { name: 'Add Padi Pooja to cart' })).not.toBeInTheDocument()
  })

  it('asks before replacing a cart from another temple', async () => {
    const user = userEvent.setup()
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    useCartStore.getState().addOffering(offeringsByTemple.sabarimala[0])
    renderWithProviders(<OfferingsPage />, { route: '/?temple=ettumanoor' })
    await screen.findByText('Dhara')

    await user.click(screen.getByRole('button', { name: 'Add Dhara to cart' }))
    expect(confirmSpy).toHaveBeenCalledTimes(1)
    expect(useCartStore.getState().templeId).toBe('sabarimala')

    await user.click(screen.getByRole('button', { name: 'Add Dhara to cart' }))
    expect(useCartStore.getState().templeId).toBe('ettumanoor')
    expect(useCartStore.getState().lines.map((line) => line.name)).toEqual(['Dhara'])
    confirmSpy.mockRestore()
  })
})
