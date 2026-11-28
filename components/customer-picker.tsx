'use client'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Icon } from '@/components/icons'

export type CustomerOption = { id: string; full_name: string; phone: string | null }

const MAX = 30
/** Sin tildes ni mayúsculas: "maria" encuentra "María". */
const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const digits = (s: string) => s.replace(/\D/g, '')

export function CustomerPicker({ customers, value, onChange, onCreate }: {
  customers: CustomerOption[] | null
  value: string
  onChange: (id: string) => void
  onCreate: (query: string) => void
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const listId = useId()
  const listRef = useRef<HTMLUListElement>(null)
  const selected = customers?.find((c) => c.id === value) ?? null

  const matches = useMemo(() => {
    const t = plain(query.trim())
    if (!t) return customers ?? []
    // Si solo hay números (y separadores), se busca por celular.
    const phone = /^[\d\s+()-]+$/.test(t) ? digits(t) : ''
    return (customers ?? []).filter((c) => plain(c.full_name).includes(t) || (!!phone && digits(c.phone ?? '').includes(phone)))
  }, [customers, query])

  const shown = matches.slice(0, MAX)

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  function pick(c: CustomerOption) {
    onChange(c.id)
    setQuery('')
    setOpen(false)
  }

  function create() {
    onCreate(query.trim())
    setQuery('')
    setOpen(false)
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) return setOpen(true)
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive((i) => Math.max(0, Math.min(shown.length - 1, i + step)))
    } else if (e.key === 'Enter') {
      // Nunca envía el pedido desde el buscador.
      e.preventDefault()
      if (!open) setOpen(true)
      else if (shown[active]) pick(shown[active])
      else if (query.trim()) create()
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
      <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <input
        role="combobox"
        aria-label="Cliente"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && shown[active] ? `${listId}-${shown[active].id}` : undefined}
        autoComplete="off"
        className="input pl-9 pr-10"
        placeholder={customers === null ? 'Cargando clientes…' : 'Busca por nombre o celular'}
        value={open || !selected ? query : `${selected.full_name}${selected.phone ? ` · ${selected.phone}` : ''}`}
        onChange={(e) => {
          setQuery(e.target.value)
          setActive(0)
          setOpen(true)
          if (value) onChange('')
        }}
        onFocus={() => { setActive(0); setOpen(true) }}
        onClick={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      {(selected || query) && (
        <button
          type="button"
          aria-label="Quitar cliente elegido"
          className="absolute right-1 top-1/2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-muted hover:bg-sunken hover:text-ink"
          onClick={() => { onChange(''); setQuery(''); setOpen(false) }}
        >
          <Icon name="x" size={15} />
        </button>
      )}

      {open && customers !== null && (
        // preventDefault: tocar la lista no debe quitar el foco del buscador antes del clic.
        <div className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-lg border border-line bg-surface shadow-[0_12px_28px_-10px_rgb(0_0_0/0.3)]" onMouseDown={(e) => e.preventDefault()}>
          <ul ref={listRef} id={listId} role="listbox" aria-label="Clientes" className="max-h-60 overflow-y-auto">
            {shown.map((c, i) => (
              <li
                key={c.id}
                id={`${listId}-${c.id}`}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(c)}
                className={`flex min-h-10 cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm ${i === active ? 'bg-brand-50' : ''}`}
              >
                <span className="min-w-0 truncate font-medium">{c.full_name}</span>
                <span className="num shrink-0 text-xs text-muted">{c.phone ?? 'Sin celular'}</span>
              </li>
            ))}
          </ul>
          {shown.length === 0 && (
            <p className="px-3 py-3 text-sm text-muted">
              {customers.length === 0 ? 'Todavía no tienes clientes.' : 'Ningún cliente coincide.'}
            </p>
          )}
          {matches.length > MAX && (
            <p className="border-t border-line px-3 py-2 text-xs text-muted">
              Mostrando {MAX} de {matches.length}. Escribe más para afinar.
            </p>
          )}
          {query.trim() && (
            <button type="button" className="flex w-full cursor-pointer items-center gap-2 border-t border-line px-3 py-2.5 text-left text-sm font-medium text-brand-700 hover:bg-brand-50" onClick={create}>
              <Icon name="plus" size={15} />
              <span className="truncate">Crear cliente nuevo «{query.trim()}»</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
