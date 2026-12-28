import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  formatMonthYearPT,
  getLowestDayEvent,
  parseDateISO,
  toDateISO,
  type MaragogiNow,
} from '../lib/tideEngine'

interface CalendarViewProps {
  selectedDate: string
  now: MaragogiNow
  walkingMaxHeight: number
  onPickDate: (dateISO: string) => void
}

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

// Allowed range: Dec 2026 (2026-12) .. Dec 2027 (2027-12)
const MIN_MONTH_KEY = 2026 * 12 + 11
const MAX_MONTH_KEY = 2027 * 12 + 11

export function CalendarView({
  selectedDate,
  now,
  walkingMaxHeight,
  onPickDate,
}: CalendarViewProps) {
  const initial = parseDateISO(selectedDate)
  const [viewYear, setViewYear] = useState(initial.year)
  const [viewMonth, setViewMonth] = useState(initial.month)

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

  return (
    <div className="flex flex-col gap-3.5 px-3.5 pb-28">
      <header className="safe-top pt-2">
        <h1 className="text-[18px] font-bold tracking-tight text-white">Calendário de Marés</h1>
        <p className="text-xs text-sky-200/65">Toque em um dia para abrir a curva completa</p>
      </header>

      {/* Month switcher */}
      <div className="flex items-center justify-between rounded-2xl border border-sky-300/[0.12] bg-[#081F36]/85 px-2 py-2 backdrop-blur-md">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => shiftMonth(-1)}
          aria-label="Mês anterior"
          className="flex h-9 w-9 items-center justify-center rounded-full text-sky-100 transition hover:bg-white/10 active:scale-90 disabled:opacity-25"
        >
          <ChevronLeft size={20} />
        </button>

        <span className="text-[15px] font-semibold text-white">
          {formatMonthYearPT(viewYear, viewMonth)}
        </span>

        <button
          type="button"
          disabled={!canNext}
          onClick={() => shiftMonth(1)}
          aria-label="Próximo mês"
          className="flex h-9 w-9 items-center justify-center rounded-full text-sky-100 transition hover:bg-white/10 active:scale-90 disabled:opacity-25"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Calendar Grid */}
      <section className="rounded-3xl border border-sky-300/[0.12] bg-[#081F36]/80 p-2.5 backdrop-blur-md">
        <div className="mb-2 grid grid-cols-7 text-center text-[11px] font-semibold uppercase tracking-wide text-sky-200/60">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="py-1">
              {wd}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((cell, idx) => {
            if (!cell) return <div key={`empty-${idx}`} />
            const isSelected = cell.dateISO === selectedDate
            const isToday = cell.dateISO === now.dateISO

            return (
              <button
                key={cell.dateISO}
                type="button"
                onClick={() => onPickDate(cell.dateISO)}
                className={`flex min-h-[54px] flex-col items-center justify-between rounded-xl border px-0.5 py-1.5 transition active:scale-95 ${
                  isSelected
                    ? 'border-cyan-300 bg-cyan-400/20 text-white shadow-[0_0_0_1px_rgba(34,211,238,0.3)]'
                    : isToday
                      ? 'border-amber-300/65 bg-amber-400/10 text-white'
                      : 'border-sky-300/[0.06] bg-white/[0.025] text-slate-200 hover:bg-sky-300/[0.07]'
                }`}
              >
                <span className="tabular-nums text-[13px] font-semibold leading-none">
                  {cell.day}
                </span>
                <span className="tabular-nums text-[10px] font-medium text-sky-100/80">
                  {cell.lowestHeight !== null ? `${cell.lowestHeight.toFixed(2)}` : '—'}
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
      </section>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-2xl border border-sky-300/[0.09] bg-[#081F36]/55 px-3 py-2.5 text-[11px] text-sky-100/80">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-teal-300" /> Baixa ideal (dia)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-sky-300" /> ≤ {walkingMaxHeight.toFixed(2)} m
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-300/75" /> Mais alta
        </span>
      </div>
    </div>
  )
}
