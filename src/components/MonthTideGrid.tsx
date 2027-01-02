import { useMemo } from 'react'
import { getAstronomyForDate } from '../lib/astronomy'
import {
  getFilteredWalkingWindows,
  getLowestDayEvent,
  toDateISO,
} from '../lib/tideEngine'
import type { AppSettings } from '../hooks/useSettings'

interface MonthTideGridProps {
  viewYear: number
  viewMonth: number
  selectedDate: string
  todayISO: string
  settings: AppSettings
  compact?: boolean
  onSelectDate: (dateISO: string) => void
}

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

export function MonthTideGrid({
  viewYear,
  viewMonth,
  selectedDate,
  todayISO,
  settings,
  compact = false,
  onSelectDate,
}: MonthTideGridProps) {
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
      const astro = getAstronomyForDate(iso)
      const wins = getFilteredWalkingWindows(
        iso,
        settings.walkingMaxHeight,
        settings.walkingPeriod,
        astro.sunriseMinutes,
        astro.sunsetMinutes,
        settings.customStartMinute,
        settings.customEndMinute
      )
      list.push({
        dateISO: iso,
        day: d,
        lowestHeight: lowest ? lowest.height : null,
        goodWalk: wins.length > 0,
        bestPool: lowest ? lowest.flag === 'baixa_boa' : false,
      })
    }
    return list
  }, [viewYear, viewMonth, settings])

  return (
    <>
      {/* Weekday labels */}
      <div
        className={`${compact ? 'mb-1.5 text-[10.5px]' : 'mb-2 text-[11px]'} grid grid-cols-7 text-center font-semibold uppercase tracking-wide text-sky-200/60`}
      >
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
          const isToday = cell.dateISO === todayISO

          return (
            <button
              key={cell.dateISO}
              type="button"
              onClick={() => onSelectDate(cell.dateISO)}
              className={`flex ${compact ? 'min-h-[48px]' : 'min-h-[54px]'} flex-col items-center justify-between rounded-xl border px-0.5 py-1.5 transition active:scale-95 ${
                isSelected
                  ? 'border-cyan-300 bg-cyan-400/20 text-white shadow-[0_0_0_1px_rgba(34,211,238,0.28)]'
                  : isToday
                    ? 'border-amber-300/65 bg-amber-400/10 text-white'
                    : 'border-sky-300/[0.06] bg-white/[0.025] text-slate-200 hover:bg-sky-300/[0.08]'
              }`}
            >
              <span
                className={`tabular-nums ${compact ? 'text-[12.5px]' : 'text-[13px]'} font-semibold leading-none`}
              >
                {cell.day}
              </span>
              <span
                className={`tabular-nums ${compact ? 'text-[9.5px]' : 'text-[10px]'} font-medium text-sky-100/80`}
              >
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

      {/* Legend */}
      <div
        className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-2 ${
          compact
            ? 'mt-3 text-[10.5px] text-sky-200/70'
            : 'mt-3 rounded-2xl border border-sky-300/[0.09] bg-[#081F36]/55 px-3 py-2.5 text-[11px] text-sky-100/80'
        }`}
      >
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-teal-300" /> Baixa ideal (dia)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-sky-300" /> Boa p/ caminhar
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-300/75" /> Mais alta
        </span>
      </div>
    </>
  )
}
