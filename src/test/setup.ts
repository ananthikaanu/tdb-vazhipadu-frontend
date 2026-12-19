import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { useCartStore } from '../store/cart'

afterEach(() => {
  cleanup()
  useCartStore.getState().clearCart()
  localStorage.clear()
})
