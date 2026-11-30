'use client'
import Link from 'next/link'
import { Badge, Empty } from '@/components/ui'
import { Icon } from '@/components/icons'
import { customerHistory, type HistoryOrder, type MonthGroup } from '@/lib/customer-history'
import { boliviaDay, fmtDateTime, fmtDay, money, whatsappLink } from '@/lib/format'
import { PAYMENT_LABEL, STATUS_LABEL } from '@/lib/labels'

export type Customer = {
  id: string
  full_name: string
  phone: string | null
  tiktok_username: string | null
  city: string | null
  notes: string | null
}

const one = (rel: any) => (Array.isArray(rel) ? rel[0] : rel)
const monthName = (m: string) => fmtDay(`${m}-01`, { month: 'long', year: 'numeric' })
const orders = (n: number) => (n === 1 ? '1 pedido' : `${n} pedidos`)

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="bg-surface p-4 sm:p-5">
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className="num mt-1 whitespace-nowrap text-xl font-bold tracking-tight sm:text-2xl">{value}</p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </div>
  )
}

function MonthlyTotals({ months }: { months: MonthGroup[] }) {
  const max = Math.max(...months.map((m) => m.paid), 1)
  if (!months.length) return null
  return (
    <section aria-labelledby="por-mes" className="panel">
      <header className="panel-head">
        <h2 id="por-mes" className="font-bold">Total por mes</h2>
        <span className="text-xs text-muted">Compras pagadas</span>
      </header>
      <ul className="space-y-3.5 p-4">
        {months.map((m) => (
          <li key={m.month} className="text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <a href={`#mes-${m.month}`} className="link first-letter:uppercase">{monthName(m.month)}</a>
              <span className="num shrink-0 font-semibold">{money(m.paid)}</span>
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-sunken">
                {m.paid > 0 && <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.max(2, (m.paid / max) * 100)}%` }} />}
              </div>
              <span className="num w-20 shrink-0 text-right text-xs text-muted">{orders(m.count)}</span>
            </div>
            {m.pending > 0 && <p className="num mt-1 text-xs text-warn">Por cobrar {money(m.pending)}</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}

function OrderRow({ o }: { o: HistoryOrder }) {
  const live = one(o.lives)
  const items = o.order_items ?? []
  return (
    <li>
      <Link href={`/orders/${o.id}`} className="block px-4 py-3 text-sm transition-colors duration-150 hover:bg-brand-50">
        <div className="flex items-baseline justify-between gap-3">
          <p className="min-w-0">
            <span className="num font-semibold text-brand-700">#{o.order_number}</span>
            <span className="num ml-2 text-muted">{fmtDateTime(o.created_at)}</span>
          </p>
          <span className={`num shrink-0 font-semibold ${o.status === 'cancelled' ? 'text-muted line-through' : ''}`}>{money(o.total)}</span>
        </div>
        {items.length > 0 && (
          <ul className="mt-1.5 space-y-0.5">
            {items.map((it, i) => (
              <li key={i}>
                <span className="num text-muted">{it.quantity} ×</span> {it.description}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Badge value={o.payment_status} label={PAYMENT_LABEL[o.payment_status]} />
          <Badge value={o.status} label={STATUS_LABEL[o.status]} />
          {live && <span className="ml-1 text-xs text-muted">{live.title || 'Live'}</span>}
        </div>
      </Link>
    </li>
  )
}

export function CustomerProfile({ customer, orders: rows, today }: { customer: Customer; orders: HistoryOrder[]; today: string }) {
  const h = customerHistory(rows, today)
  const newOrder = `/orders/new?cliente=${customer.id}`
  const day = (iso: string) => fmtDay(boliviaDay(iso), { day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <>
      <header className="mb-6">
        <Link href="/customers" className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
          <Icon name="back" size={15} />
          Clientes
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold sm:text-3xl">{customer.full_name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
              {customer.phone && (
                <a className="link inline-flex items-center gap-1" href={whatsappLink(customer.phone)} target="_blank" rel="noreferrer">
                  <Icon name="chat" size={14} />
                  {customer.phone}
                </a>
              )}
              {customer.tiktok_username && <span>{customer.tiktok_username}</span>}
              {customer.city && (
                <span className="inline-flex items-center gap-1">
                  <Icon name="pin" size={14} />
                  {customer.city}
                </span>
              )}
              {h.first && <span>Compra desde el {day(h.first)}</span>}
            </p>
          </div>
          <Link href={newOrder} className="btn btn-primary">
            <Icon name="plus" size={16} />
            Nuevo pedido
          </Link>
        </div>
        {customer.notes && <p className="mt-3 max-w-[65ch] whitespace-pre-line rounded-lg bg-sunken px-4 py-2.5 text-sm">{customer.notes}</p>}
      </header>

      {rows.length === 0 ? (
        <Empty icon="orders" title="Todavía no tiene pedidos" action={<Link href={newOrder} className="btn btn-primary">Registrar su primer pedido</Link>}>
          Cuando le anotes un pedido, aquí verás su historial de compras y cuánto lleva cada mes.
        </Empty>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line xl:grid-cols-4">
            <Stat label="Total comprado" value={money(h.paid)} hint={h.paidCount === 1 ? '1 pedido pagado' : `${h.paidCount} pedidos pagados`} />
            <Stat label="Este mes" value={money(h.monthPaid)} hint={orders(h.monthCount)} />
            <Stat label="Ticket promedio" value={money(h.avg)} hint={h.last ? `Último pedido: ${day(h.last)}` : 'Sin pedidos vigentes'} />
            <Stat label="Por cobrar" value={money(h.pending)} hint={h.pendingCount ? `${orders(h.pendingCount)} sin pago` : 'Nada pendiente'} />
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
            <section aria-labelledby="historial" className="order-2 min-w-0 lg:order-1">
              <h2 id="historial" className="mb-3 text-lg font-bold">Historial de compras</h2>
              <div className="space-y-4">
                {h.months.map((m) => (
                  <section key={m.month} id={`mes-${m.month}`} className="panel scroll-mt-20 overflow-hidden">
                    <header className="panel-head bg-sunken">
                      <h3 className="text-sm font-bold first-letter:uppercase">{monthName(m.month)}</h3>
                      <p className="num text-xs text-muted">
                        {orders(m.orders.length)} · pagado <span className="font-semibold text-ink">{money(m.paid)}</span>
                      </p>
                    </header>
                    <ul className="divide-y divide-line">
                      {m.orders.map((o) => <OrderRow key={o.id} o={o} />)}
                    </ul>
                  </section>
                ))}
              </div>
            </section>
            <div className="order-1 lg:order-2">
              <MonthlyTotals months={h.months.filter((m) => m.count > 0)} />
            </div>
          </div>
        </>
      )}
    </>
  )
}
