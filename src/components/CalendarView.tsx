import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  MAX_DATE,
  MIN_DATE,
  formatMonthYearPT,
  parseDateISO,
  type MaragogiNow,
} from '../lib/tideEngine'
import type { AppSettings } from '../hooks/useSettings'
import { MonthTideGrid } from './MonthTideGrid'

interface CalendarViewProps {
  selectedDate: string
  now: MaragogiNow
  settings: AppSettings
  onPickDate: (dateISO: string) => void
}

// Allowed range: Dec 2026 (2026-12) .. Dec 2027 (2027-12)
const MIN_MONTH_KEY = 2026 * 12 + 11
const MAX_MONTH_KEY = 2027 * 12 + 11

export function CalendarView({
  selectedDate,
  now,
  settings,
  onPickDate,
}: CalendarViewProps) {
  const initial = parseDateISO(selectedDate)
  const [viewYear, setViewYear] = useState(initial.year)
  const [viewMonth, setViewMonth] = useState(initial.month)

  const currentMonthKey = viewYear * 12 + (viewMonth - 1)
  const canPrev = currentMonthKey > MIN_MONTH_KEY
  const canNext = currentMonthKey < MAX_MONTH_KEY
  const canJumpToday = now.dateISO >= MIN_DATE && now.dateISO <= MAX_DATE

  const shiftMonth = (delta: number) => {
    const nextKey = Math.max(MIN_MONTH_KEY, Math.min(MAX_MONTH_KEY, currentMonthKey + delta))
    setViewYear(Math.floor(nextKey / 12))
    setViewMonth((nextKey % 12) + 1)
  }

  return (
    <div className="flex flex-col gap-3.5 px-3.5 pb-28">
      <header className="safe-top flex items-center justify-between gap-2">
        <div>
          <h1 className="text-[18px] font-bold tracking-tight text-white">Calendário de Marés</h1>
          <p className="text-xs text-sky-200/65">Toque em um dia para abrir a curva completa</p>
        </div>

        {canJumpToday && (
          <button
            type="button"
            onClick={() => onPickDate(now.dateISO)}
            className="shrink-0 rounded-full border border-cyan-300/35 bg-cyan-400/15 px-3 py-1.5 text-[11px] font-semibold text-cyan-200 transition active:scale-95"
          >
            Hoje
          </button>
        )}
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
        <MonthTideGrid
          viewYear={viewYear}
          viewMonth={viewMonth}
          selectedDate={selectedDate}
          todayISO={now.dateISO}
          settings={settings}
          onSelectDate={onPickDate}
        />
      </section>
    </div>
  )
}
