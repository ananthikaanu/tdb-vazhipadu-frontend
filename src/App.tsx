import { NavLink, Route, Routes } from 'react-router-dom'
import CartPage from './pages/CartPage'
import ConfirmationPage from './pages/ConfirmationPage'
import OfferingsPage from './pages/OfferingsPage'
import OrdersPage from './pages/OrdersPage'

const navigationLinks = [
  { to: '/', label: 'Offerings' },
  { to: '/cart', label: 'Cart' },
  { to: '/orders', label: 'Orders' },
]

function navLinkClassName({ isActive }: { isActive: boolean }): string {
  const base = 'inline-flex min-h-11 items-center rounded px-3 py-2 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
  return isActive ? `${base} bg-white text-orange-900` : `${base} text-white hover:bg-orange-800`
}

export default function App() {
  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <a
        href="#main-content"
        className="sr-only rounded bg-white font-semibold text-orange-900 focus:not-sr-only focus:px-4 focus:py-3 focus:fixed focus:top-2 focus:left-2 focus:z-20"
      >
        Skip to main content
      </a>
      <header className="bg-orange-900">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <p className="text-lg font-bold text-white">Vazhipadu Booking</p>
          <nav aria-label="Main">
            <ul className="flex gap-1">
              {navigationLinks.map((link) => (
                <li key={link.to}>
                  <NavLink to={link.to} end className={navLinkClassName}>
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-4 py-6 focus:outline-none">
        <Routes>
          <Route path="/" element={<OfferingsPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/:orderNumber/confirmation" element={<ConfirmationPage />} />
        </Routes>
      </main>
    </div>
  )
}
