'use client'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/icons'

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      return ok
    } catch {
      return false
    }
  }
}

/** Botón de un clic para copiar el celular del cliente. Seguro dentro de filas clicables. */
export function CopyPhone({ phone, className = '' }: { phone?: string | null; className?: string }) {
  const [done, setDone] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  if (!phone) return null
  const label = done ? 'Copiado' : 'Copiar celular'
  return (
    <button
      type="button"
      title={label}
      aria-label={`${label} ${phone}`}
      className={`inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-sunken hover:text-ink ${done ? "!text-ok" : ""} ${className}`}
      onClick={async (e) => {
        e.preventDefault()
        e.stopPropagation()
        if (await copyText(phone.trim())) {
          setDone(true)
          if (timer.current) clearTimeout(timer.current)
          timer.current = setTimeout(() => setDone(false), 1500)
        }
      }}
    >
      <Icon name={done ? 'check' : 'copy'} size={14} />
      <span className="sr-only" aria-live="polite">{done ? 'Copiado' : ''}</span>
    </button>
  )
}
