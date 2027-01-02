import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import {
  MAX_DATE,
  MIN_DATE,
  formatMonthYearPT,
  parseDateISO,
  type MaragogiNow,
} from '../lib/tideEngine'
import type { AppSettings } from '../hooks/useSettings'
import { MonthTideGrid } from './MonthTideGrid'

interface DatePickerSheetProps {
  open: boolean
  selectedDate: string
  now: MaragogiNow
  settings: AppSettings
  onClose: () => void
  onSelectDate: (dateISO: string) => void
}

const SHORT_MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

const MONTHS_LIST: Array<{ year: number; month: number; key: number; label: string }> = []
for (let k = 2026 * 12 + 11; k <= 2027 * 12 + 11; k++) {
  const year = Math.floor(k / 12)
  const month = (k % 12) + 1
  const label =
    month === 12 ? `Dez ${String(year).slice(2)}` : month === 1 ? `Jan ${String(year).slice(2)}` : SHORT_MONTHS[month - 1]
  MONTHS_LIST.push({ year, month, key: k, label })
}

const MIN_MONTH_KEY = MONTHS_LIST[0].key
const MAX_MONTH_KEY = MONTHS_LIST[MONTHS_LIST.length - 1].key

export function DatePickerSheet({
  open,
  selectedDate,
  now,
  settings,
  onClose,
  onSelectDate,
}: DatePickerSheetProps) {
  const initial = parseDateISO(selectedDate)
  const [viewYear, setViewYear] = useState(initial.year)
  const [viewMonth, setViewMonth] = useState(initial.month)
  const activeMonthRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!open) return
    activeMonthRef.current?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [open, viewYear, viewMonth])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const currentMonthKey = viewYear * 12 + (viewMonth - 1)
  const canPrev = currentMonthKey > MIN_MONTH_KEY
  const canNext = currentMonthKey < MAX_MONTH_KEY

  const shiftMonth = (delta: number) => {
    const nextKey = Math.max(MIN_MONTH_KEY, Math.min(MAX_MONTH_KEY, currentMonthKey + delta))
    setViewYear(Math.floor(nextKey / 12))
    setViewMonth((nextKey % 12) + 1)
  }

  if (!open) return null

  const canJumpToday = now.dateISO >= MIN_DATE && now.dateISO <= MAX_DATE

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3.5 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Selecionar data"
    >
      <div
        className="max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-sky-300/20 bg-[#071C31] p-4 shadow-[0_24px_64px_rgba(0,0,0,0.72)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold text-white">Selecionar data</h2>
          <div className="flex items-center gap-2">
            {canJumpToday && (
              <button
                type="button"
                onClick={() => {
                  onSelectDate(now.dateISO)
                  onClose()
                }}
                className="rounded-full border border-cyan-300/35 bg-cyan-400/15 px-3 py-1 text-[11px] font-semibold text-cyan-200 transition active:scale-95"
              >
                Hoje
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar seletor de data"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-sky-300/[0.14] bg-white/[0.04] text-sky-200 transition active:scale-90"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Scrollable Quick Month Strip */}
        <div className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {MONTHS_LIST.map((m) => {
            const active = m.key === currentMonthKey
            return (
              <button
                key={m.key}
                ref={active ? activeMonthRef : undefined}
                type="button"
                onClick={() => {
                  setViewYear(m.year)
                  setViewMonth(m.month)
                }}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition active:scale-95 ${
                  active
                    ? 'border-cyan-300 bg-cyan-400/20 text-cyan-100'
                    : 'border-sky-300/[0.1] bg-[#041322]/55 text-sky-200/70 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            )
          })}
        </div>

        {/* Month Title + Arrows */}
        <div className="mb-2 flex items-center justify-between px-1">
          <button
            type="button"
            disabled={!canPrev}
            onClick={() => shiftMonth(-1)}
            aria-label="Mês anterior"
            className="flex h-8 w-8 items-center justify-center rounded-full text-sky-100 transition hover:bg-white/10 active:scale-90 disabled:opacity-25"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="text-[14px] font-semibold text-white">
            {formatMonthYearPT(viewYear, viewMonth)}
          </span>
          <button
            type="button"
            disabled={!canNext}
            onClick={() => shiftMonth(1)}
            aria-label="Próximo mês"
            className="flex h-8 w-8 items-center justify-center rounded-full text-sky-100 transition hover:bg-white/10 active:scale-90 disabled:opacity-25"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <MonthTideGrid
          viewYear={viewYear}
          viewMonth={viewMonth}
          selectedDate={selectedDate}
          todayISO={now.dateISO}
          settings={settings}
          compact
          onSelectDate={(iso) => {
            onSelectDate(iso)
            onClose()
          }}
        />
      </div>
    </div>
  )
}
