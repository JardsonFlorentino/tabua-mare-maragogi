import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import {
  MAX_DATE,
  MIN_DATE,
  formatMonthYearPT,
  getLowestDayEvent,
  parseDateISO,
  toDateISO,
  type MaragogiNow,
} from '../lib/tideEngine'

interface DatePickerSheetProps {
  open: boolean
  selectedDate: string
  now: MaragogiNow
  walkingMaxHeight: number
  onClose: () => void
  onSelectDate: (dateISO: string) => void
}

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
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
  walkingMaxHeight,
  onClose,
  onSelectDate,
}: DatePickerSheetProps) {
  const initial = parseDateISO(selectedDate)
  const [viewYear, setViewYear] = useState(initial.year)
  const [viewMonth, setViewMonth] = useState(initial.month)
  const activeMonthRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!open) return
    const parsed = parseDateISO(selectedDate)
    setViewYear(parsed.year)
    setViewMonth(parsed.month)
  }, [open, selectedDate])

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

  const cells = useMemo(() => {
    const firstDayWeekday = new Date(Date.UTC(viewYear, viewMonth - 1, 1)).getUTCDay()
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate()

    const list: Array<{
      dateISO: string
      day: number
      lowestHeight: number | null
      goodWalk: boolean
      bestPool: boolean
    } | null> = []

    for (let i = 0; i < firstDayWeekday; i++) list.push(null)
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = toDateISO(viewYear, viewMonth, d)
      const lowest = getLowestDayEvent(iso)
      list.push({
        dateISO: iso,
        day: d,
        lowestHeight: lowest ? lowest.height : null,
        goodWalk: lowest ? lowest.height <= walkingMaxHeight : false,
        bestPool: lowest ? lowest.flag === 'baixa_boa' : false,
      })
    }
    return list
  }, [viewYear, viewMonth, walkingMaxHeight])

  if (!open) return null

  const canJumpToday = now.dateISO >= MIN_DATE && now.dateISO <= MAX_DATE

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Selecionar data"
    >
      <div
        className="safe-bottom w-full max-w-md rounded-t-3xl border-t border-sky-300/20 bg-[#071C31] px-3.5 pb-4 pt-3 shadow-[0_-18px_48px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-sky-200/25" />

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

        {/* Weekday labels */}
        <div className="mb-1.5 grid grid-cols-7 text-center text-[10.5px] font-semibold uppercase tracking-wide text-sky-200/55">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="py-1">
              {wd}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((cell, idx) => {
            if (!cell) return <div key={`empty-${idx}`} />
            const isSelected = cell.dateISO === selectedDate
            const isToday = cell.dateISO === now.dateISO
            return (
              <button
                key={cell.dateISO}
                type="button"
                onClick={() => {
                  onSelectDate(cell.dateISO)
                  onClose()
                }}
                className={`flex min-h-[48px] flex-col items-center justify-between rounded-xl border px-0.5 py-1.5 transition active:scale-95 ${
                  isSelected
                    ? 'border-cyan-300 bg-cyan-400/20 text-white shadow-[0_0_0_1px_rgba(34,211,238,0.28)]'
                    : isToday
                      ? 'border-amber-300/65 bg-amber-400/10 text-white'
                      : 'border-sky-300/[0.06] bg-white/[0.025] text-slate-200 hover:bg-sky-300/[0.08]'
                }`}
              >
                <span className="tabular-nums text-[12.5px] font-semibold leading-none">
                  {cell.day}
                </span>
                <span className="tabular-nums text-[9.5px] font-medium text-sky-100/75">
                  {cell.lowestHeight !== null ? cell.lowestHeight.toFixed(2) : '—'}
                </span>
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    cell.bestPool
                      ? 'bg-teal-300'
                      : cell.goodWalk
                        ? 'bg-sky-300'
                        : 'bg-amber-300/75'
                  }`}
                />
              </button>
            )
          })}
        </div>

        {/* Mini legend */}
        <div className="mt-3 flex items-center justify-center gap-4 text-[10.5px] text-sky-200/70">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-teal-300" /> Ideal (dia)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-sky-300" /> ≤ {walkingMaxHeight.toFixed(2)}m
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-300/75" /> Mais alta
          </span>
        </div>
      </div>
    </div>
  )
}
