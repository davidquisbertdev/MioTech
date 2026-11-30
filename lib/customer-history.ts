import { boliviaDay } from './format'

export type HistoryOrder = {
  id: string
  order_number: number
  total: number | null
  created_at: string
  payment_status: string
  status: string
  delivery_type: string
  order_items: { description: string; quantity: number }[] | null
  lives: any
}

export type MonthGroup = {
  /** YYYY-MM en hora de Bolivia. */
  month: string
  orders: HistoryOrder[]
  /** Pedidos no cancelados. */
  count: number
  paid: number
  pending: number
}

const isPaid = (o: HistoryOrder) => o.status !== 'cancelled' && o.payment_status === 'paid'
const isPending = (o: HistoryOrder) => o.status !== 'cancelled' && o.payment_status === 'pending'

/**
 * Resume las compras de un cliente. Igual que en el panel, una compra es un pedido pagado
 * y no cancelado; lo pendiente de cobro se cuenta aparte.
 */
export function customerHistory(orders: HistoryOrder[], today: string) {
  const byMonth = new Map<string, MonthGroup>()
  let paid = 0, paidCount = 0, pending = 0, pendingCount = 0, count = 0

  for (const o of [...orders].sort((a, b) => b.created_at.localeCompare(a.created_at))) {
    const month = boliviaDay(o.created_at).slice(0, 7)
    const g = byMonth.get(month) ?? { month, orders: [], count: 0, paid: 0, pending: 0 }
    byMonth.set(month, g)
    g.orders.push(o)

    if (o.status === 'cancelled') continue
    const total = Number(o.total ?? 0)
    g.count += 1
    count += 1
    if (isPaid(o)) { g.paid += total; paid += total; paidCount += 1 }
    if (isPending(o)) { g.pending += total; pending += total; pendingCount += 1 }
  }

  const thisMonth = byMonth.get(today.slice(0, 7))
  const valid = orders.filter((o) => o.status !== 'cancelled').map((o) => o.created_at).sort()

  return {
    months: [...byMonth.values()],
    count,
    paid,
    paidCount,
    pending,
    pendingCount,
    avg: paidCount ? paid / paidCount : 0,
    monthPaid: thisMonth?.paid ?? 0,
    monthCount: thisMonth?.count ?? 0,
    first: valid[0] ?? null,
    last: valid[valid.length - 1] ?? null,
  }
}
