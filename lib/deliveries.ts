import { DELIVERY_LABEL } from './labels'

export type DeliveryGroup = { name: string; icon: 'pin' | 'truck'; order: number; orders: any[] }
export type Grouped = Record<string, DeliveryGroup>

const one = (rel: any) => (Array.isArray(rel) ? rel[0] : rel)

/** Los pedidos a punto de entrega se separan por punto; el resto se agrupa por tipo de entrega. */
export function groupDeliveries(orders: any[]): Grouped {
  const groups: Grouped = {}
  for (const o of orders) {
    const type: string = o.delivery_type ?? 'to_be_defined'
    const isPoint = type === 'delivery_point'
    const key = isPoint ? `point:${o.delivery_point_id ?? 'none'}` : `type:${type}`
    groups[key] ??= {
      name: isPoint
        ? one(o.delivery_points)?.name || 'Punto de entrega sin elegir'
        : DELIVERY_LABEL[type] ?? 'Entrega por definir',
      icon: isPoint ? 'pin' : 'truck',
      order: isPoint ? 0 : 1,
      orders: [],
    }
    groups[key].orders.push(o)
  }
  return groups
}
