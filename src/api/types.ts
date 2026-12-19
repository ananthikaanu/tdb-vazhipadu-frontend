export type OrderStatus = 'confirmed' | 'cancelled'

export interface Temple {
  id: string
  name: string
  location: string
}

export interface Offering {
  id: string
  templeId: string
  name: string
  price: number
  active: boolean
}

export interface OrderItem {
  offeringId: string
  name: string
  price: number
  quantity: number
}

export interface Order {
  id: string
  orderNumber: string
  templeId: string
  items: OrderItem[]
  devoteeName: string
  phone: string
  nakshatra: string
  offeringDate: string
  createdAt: string
  total: number
  status: OrderStatus
}

export interface CreateOrderRequest {
  idempotencyKey: string
  templeId: string
  items: { offeringId: string; quantity: number }[]
  devoteeName: string
  phone: string
  nakshatra: string
  offeringDate: string
}

export interface OrdersQuery {
  status?: OrderStatus
  date?: string
  phone?: string
  page: number
  pageSize: number
}

export interface Page<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}
