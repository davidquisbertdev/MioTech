'use client'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/components/auth-provider'
import { CustomerProfile, type Customer } from '@/components/customer-profile'
import { Empty, ListSkeleton } from '@/components/ui'
import type { HistoryOrder } from '@/lib/customer-history'
import { todayISO } from '@/lib/format'

type State = { status: 'loading' } | { status: 'missing' } | { status: 'error' } | { status: 'ok'; customer: Customer; orders: HistoryOrder[] }

export default function CustomerPage() {
  const { id } = useParams<{ id: string }>()
  const { store } = useAuth()
  const storeId = store?.id
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  const load = useCallback(async (): Promise<State> => {
    // Acotado a la tienda activa: un cliente de otra tienda no se muestra.
    const { data: customer, error } = await supabase
      .from('customers')
      .select('id, full_name, phone, tiktok_username, city, notes')
      .eq('id', id)
      .eq('store_id', storeId!)
      .maybeSingle()
    // 22P02: el id de la dirección no es válido.
    if (error) return { status: error.code === '22P02' ? 'missing' : 'error' }
    if (!customer) return { status: 'missing' }

    const orders: HistoryOrder[] = []
    for (let from = 0; ; from += 1000) {
      const page = await supabase
        .from('orders')
        .select('id, order_number, total, created_at, payment_status, status, delivery_type, order_items(description, quantity), lives(title)')
        .eq('store_id', storeId!)
        .eq('customer_id', id)
        .order('created_at', { ascending: false })
        .range(from, from + 999)
      if (page.error) return { status: 'error' }
      orders.push(...((page.data ?? []) as HistoryOrder[]))
      if (!page.data || page.data.length < 1000) break
    }
    return { status: 'ok', customer: customer as Customer, orders }
  }, [id, storeId])

  useEffect(() => {
    if (!storeId) return
    let alive = true
    setState({ status: 'loading' })
    load().then((s) => alive && setState(s))
    return () => { alive = false }
  }, [load, storeId, attempt])

  if (state.status === 'loading') return <ListSkeleton rows={7} />
  if (state.status === 'missing') {
    return (
      <Empty title="No encontramos este cliente" action={<Link href="/customers" className="btn btn-ghost">Volver a clientes</Link>}>
        Puede que se haya eliminado o que pertenezca a otra tienda.
      </Empty>
    )
  }
  if (state.status === 'error') {
    return (
      <Empty title="No pudimos cargar el historial" action={<button className="btn btn-ghost" onClick={() => setAttempt((n) => n + 1)}>Volver a intentar</button>}>
        Revisa tu conexión.
      </Empty>
    )
  }

  return <CustomerProfile customer={state.customer} orders={state.orders} today={todayISO()} />
}
