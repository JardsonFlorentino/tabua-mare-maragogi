import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  Footprints,
  Moon,
  Sunrise,
  Sunset,
  Wind,
} from 'lucide-react'
import {
  MAX_DATE,
  MIN_DATE,
  addDays,
  formatDayMonthPT,
  formatDuration,
  formatHeight,
  formatWeekdayPT,
  getDayEvents,
  getFilteredWalkingWindows,
  getLowestDayEvent,
  getTideAtMinute,
  minutesToTime,
  type MaragogiNow,
} from '../lib/tideEngine'
import { getAstronomyForDate } from '../lib/astronomy'
import type { WeatherPayload } from '../lib/weather'
import type { AppSettings, WalkingPeriod } from '../hooks/useSettings'

const PERIOD_LABELS: Record<Exclude<WalkingPeriod, 'custom'>, string> = {
  daylight: 'Luz do dia',
  morning: 'Manhã',
  afternoon: 'Tarde',
  any: '24h',
}
import { MoonIcon } from './MoonIcon'
import { WeatherGlyph } from './WeatherGlyph'
import { TideChart } from './TideChart'
import { DatePickerSheet } from './DatePickerSheet'

interface HomeViewProps {
  selectedDate: string
  onSelectDate: (dateISO: string) => void
  now: MaragogiNow
  weather: WeatherPayload | null
  settings: AppSettings
  onOpenWeather: () => void
}

export function HomeView({
  selectedDate,
  onSelectDate,
  now,
  weather,
  settings,
  onOpenWeather,
}: HomeViewProps) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)

  const isToday = selectedDate === now.dateISO
  const isTomorrow = selectedDate === addDays(now.dateISO, 1)
  const isYesterday = selectedDate === addDays(now.dateISO, -1)

  const canPrev = selectedDate > MIN_DATE
  const canNext = selectedDate < MAX_DATE

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (pickerOpen) return
      const active = document.activeElement as HTMLElement | null
      if (
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'SELECT' ||
          active.tagName === 'TEXTAREA' ||
          active.isContentEditable)
      ) {
        return
      }
      if (e.key === 'ArrowLeft' && canPrev) {
        onSelectDate(addDays(selectedDate, -1))
      } else if (e.key === 'ArrowRight' && canNext) {
        onSelectDate(addDays(selectedDate, 1))
      } else if (
        e.key === 'Home' &&
        !isToday &&
        now.dateISO >= MIN_DATE &&
        now.dateISO <= MAX_DATE
      ) {
        onSelectDate(now.dateISO)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [pickerOpen, canPrev, canNext, isToday, selectedDate, now.dateISO, onSelectDate])

  const handleTopTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0]
    if (!t) return
    touchStartRef.current = { x: t.clientX, y: t.clientY }
  }

  const handleTopTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current
    touchStartRef.current = null
    if (!start) return
    const t = e.changedTouches[0]
    if (!t) return
    const dx = t.clientX - start.x
    const dy = t.clientY - start.y
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0 && canNext) onSelectDate(addDays(selectedDate, 1))
      if (dx > 0 && canPrev) onSelectDate(addDays(selectedDate, -1))
    }
  }

  const events = useMemo(() => getDayEvents(selectedDate), [selectedDate])
  const lowestEvent = useMemo(() => getLowestDayEvent(selectedDate), [selectedDate])
  const astronomy = useMemo(() => getAstronomyForDate(selectedDate), [selectedDate])
  const liveTide = useMemo(
    () => (isToday ? getTideAtMinute(selectedDate, now.minuteOfDay) : null),
    [selectedDate, isToday, now.minuteOfDay]
  )

  const activePeriodLabel =
    settings.walkingPeriod === 'custom'
      ? `${minutesToTime(settings.customStartMinute)}–${minutesToTime(settings.customEndMinute)}`
      : PERIOD_LABELS[settings.walkingPeriod]

  const walkingWindows = useMemo(
    () =>
      getFilteredWalkingWindows(
        selectedDate,
        settings.walkingMaxHeight,
        settings.walkingPeriod,
        astronomy.sunriseMinutes,
        astronomy.sunsetMinutes,
        settings.customStartMinute,
        settings.customEndMinute
      ),
    [
      selectedDate,
      settings.walkingMaxHeight,
      settings.walkingPeriod,
      astronomy.sunriseMinutes,
      astronomy.sunsetMinutes,
      settings.customStartMinute,
      settings.customEndMinute,
    ]
  )

  const nextFiveDays = useMemo(() => {
    const list: Array<{
      dateISO: string
      dayLabel: string
      shortDate: string
      bestWindow: { startMinute: number; endMinute: number; minHeight: number } | null
    }> = []

    for (let offset = 1; offset <= 5; offset++) {
      const iso = addDays(now.dateISO, offset)
      if (iso > MAX_DATE) break
      if (iso < MIN_DATE) continue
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
      // Prefer longest window; break ties by lowest tide height
      const bestWindow =
        wins.length === 0
          ? null
          : wins.reduce((best, curr) => {
              const bestDur = best.endMinute - best.startMinute
              const currDur = curr.endMinute - curr.startMinute
              if (currDur > bestDur) return curr
              if (currDur === bestDur && curr.minHeight < best.minHeight) return curr
              return best
            }, wins[0])

      list.push({
        dateISO: iso,
        dayLabel: offset === 1 ? 'Amanhã' : formatWeekdayPT(iso).split('-')[0],
        shortDate: formatDayMonthPT(iso),
        bestWindow,
      })
    }

    return list
  }, [
    now.dateISO,
    settings.walkingMaxHeight,
    settings.walkingPeriod,
    settings.customStartMinute,
    settings.customEndMinute,
  ])

  const dayWeather = useMemo(
    () => weather?.daily.find((d) => d.dateISO === selectedDate) ?? null,
    [weather, selectedDate]
  )

  const subDateLabel = isToday
    ? 'Hoje'
    : isTomorrow
      ? 'Amanhã'
      : isYesterday
        ? 'Ontem'
        : formatWeekdayPT(selectedDate).split('-')[0]

  const nextEventDiff =
    liveTide?.nextEvent ? liveTide.nextEvent.relMinutes - now.minuteOfDay : null

  const nextEventTodayTime =
    isToday && liveTide?.nextEvent?.dateISO === selectedDate ? liveTide.nextEvent.time : null

  const isGoodToWalkNow = liveTide ? liveTide.height <= settings.walkingMaxHeight : false

  return (
    <div className="flex flex-col gap-3 px-3.5 pb-28">
      {/* Swipeable Top Area (Header + Weather/Moon + Live Tide) */}
      <div
        className="flex flex-col gap-3"
        onTouchStart={handleTopTouchStart}
        onTouchEnd={handleTopTouchEnd}
      >
      {/* Top Bar + Interactive Date Pill */}
      <header className="safe-top flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <img
            src="/icon-192.png"
            alt="Maré Maragogi"
            className="h-8 w-8 shrink-0 rounded-xl border border-cyan-300/25 object-cover shadow-sm"
          />
          <div className="min-w-0">
            <h1 className="truncate text-[15px] font-bold leading-tight tracking-tight text-white">
              Maré Maragogi
            </h1>
            <p className="text-[11px] leading-tight text-sky-200/65">{subDateLabel}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {!isToday && now.dateISO >= MIN_DATE && now.dateISO <= MAX_DATE && (
            <button
              type="button"
              onClick={() => onSelectDate(now.dateISO)}
              className="rounded-full border border-cyan-300/35 bg-cyan-400/15 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-200 transition active:scale-95"
            >
              Hoje
            </button>
          )}

          <div className="flex items-center rounded-full border border-sky-300/[0.16] bg-[#081F36]/90 p-0.5 backdrop-blur-md">
            <button
              type="button"
              disabled={!canPrev}
              onClick={() => onSelectDate(addDays(selectedDate, -1))}
              aria-label="Dia anterior"
              className="flex h-7 w-7 items-center justify-center rounded-full text-sky-200 transition hover:bg-white/10 active:scale-90 disabled:opacity-25"
            >
              <ChevronLeft size={16} />
            </button>

            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              aria-label="Abrir seletor de data e mês"
              className="flex items-center gap-1 rounded-full px-2 py-1 text-[12px] font-semibold text-white transition hover:bg-white/10 active:scale-95"
            >
              <span className="tabular-nums">{formatDayMonthPT(selectedDate)}</span>
              <ChevronDown size={13} className="text-cyan-300" />
            </button>

            <button
              type="button"
              disabled={!canNext}
              onClick={() => onSelectDate(addDays(selectedDate, 1))}
              aria-label="Próximo dia"
              className="flex h-7 w-7 items-center justify-center rounded-full text-sky-200 transition hover:bg-white/10 active:scale-90 disabled:opacity-25"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* Compact Weather & Moon Card + 3 Rounded Sun/Moon Mini-Tiles */}
      <section className="rounded-2xl border border-sky-300/[0.12] bg-[#081F36]/80 p-2.5 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 px-1 pb-2.5">
          {/* Weather (tappable) */}
          <button
            type="button"
            onClick={onOpenWeather}
            className="flex min-w-0 items-center gap-2 text-left transition active:opacity-75"
            aria-label="Abrir previsão do tempo"
          >
            <WeatherGlyph
              kind={isToday && weather ? weather.current.icon : (dayWeather?.icon ?? 'partly-cloudy')}
              size={24}
              className="shrink-0"
            />
            <div className="min-w-0">
              {dayWeather ? (
                <>
                  <div className="tabular-nums flex items-baseline gap-1 leading-tight">
                    <span className="text-[13.5px] font-bold text-white">
                      {isToday && weather ? `${weather.current.temp}°` : `${dayWeather.tempMax}°`}
                    </span>
                    <span className="text-[10.5px] text-sky-200/60">
                      ({dayWeather.tempMax}°/{dayWeather.tempMin}°)
                    </span>
                  </div>
                  <div className="tabular-nums mt-0.5 flex items-center gap-1.5 text-[10.5px] text-sky-100/75">
                    <span className="inline-flex items-center gap-0.5">
                      <Wind size={10} className="text-cyan-300" />
                      {isToday && weather ? weather.current.windSpeed : dayWeather.windMax} km/h
                    </span>
                    <span className="text-sky-200/35">•</span>
                    <span className="inline-flex items-center gap-0.5">
                      <Droplets size={10} className="text-sky-300" />
                      {dayWeather.rainProb}%
                    </span>
                  </div>
                </>
              ) : (
                <div className="text-[11px] text-sky-200/55">
                  {weather ? 'Sem previsão' : 'Clima offline'}
                </div>
              )}
            </div>
          </button>

          {/* Moon */}
          <div className="flex shrink-0 items-center gap-2">
            <MoonIcon phase={astronomy.moonPhase} size={28} />
            <div className="text-right">
              <div className="text-[12.5px] font-semibold leading-tight text-white">
                {astronomy.moonName}
              </div>
              <div className="tabular-nums mt-0.5 text-[10.5px] font-medium text-cyan-200/85">
                {astronomy.moonFraction}% iluminada
              </div>
            </div>
          </div>
        </div>

        {/* 3 Sleek Rounded Mini-Tiles (matches WeatherView design) */}
        <div className="grid grid-cols-3 gap-1.5">
          <div className="flex flex-col items-center gap-0.5 rounded-xl border border-sky-300/[0.08] bg-[#041322]/50 px-1 py-1.5 text-center">
            <span className="inline-flex items-center gap-1 text-[10px] text-sky-200/65">
              <Sunrise size={11} className="text-amber-300" />
              Nascer do sol
            </span>
            <span className="tabular-nums text-[12px] font-semibold text-white">
              {astronomy.sunriseLabel}
            </span>
          </div>

          <div className="flex flex-col items-center gap-0.5 rounded-xl border border-sky-300/[0.08] bg-[#041322]/50 px-1 py-1.5 text-center">
            <span className="inline-flex items-center gap-1 text-[10px] text-sky-200/65">
              <Sunset size={11} className="text-orange-300" />
              Pôr do sol
            </span>
            <span className="tabular-nums text-[12px] font-semibold text-white">
              {astronomy.sunsetLabel}
            </span>
          </div>

          <div className="flex flex-col items-center gap-0.5 rounded-xl border border-sky-300/[0.08] bg-[#041322]/50 px-1 py-1.5 text-center">
            <span className="inline-flex items-center gap-1 text-[10px] text-sky-200/65">
              <Moon size={11} className="text-sky-300" />
              Nascer da lua
            </span>
            <span className="tabular-nums text-[12px] font-semibold text-white">
              {astronomy.moonriseLabel ?? '—'}
            </span>
          </div>
        </div>
      </section>

      {/* Compact Live Tide Strip (Below Weather & Moon, Right Above Chart) */}
      <section className="flex items-center justify-between gap-2.5 rounded-2xl border border-sky-300/[0.12] bg-[#081F36]/85 px-3.5 py-2 backdrop-blur-md">
        {isToday && liveTide ? (
          <>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-400" />
                </span>
                <span className="tabular-nums text-[20px] font-bold leading-none text-white">
                  {liveTide.height.toFixed(2)} m
                </span>
                <span
                  className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[10.5px] font-semibold leading-none ${
                    liveTide.trend === 'rising'
                      ? 'border-sky-300/30 bg-sky-400/12 text-sky-200'
                      : liveTide.trend === 'falling'
                        ? 'border-teal-300/30 bg-teal-400/12 text-teal-200'
                        : 'border-slate-300/20 bg-slate-400/10 text-slate-200'
                  }`}
                >
                  {liveTide.trend === 'rising' && (
                    <>
                      <ArrowUp size={10} /> Enchendo
                    </>
                  )}
                  {liveTide.trend === 'falling' && (
                    <>
                      <ArrowDown size={10} /> Secando
                    </>
                  )}
                  {liveTide.trend === 'slack' && 'Parada'}
                </span>
              </div>
              {liveTide.nextEvent && nextEventDiff !== null && (
                <p className="tabular-nums mt-1 flex items-center gap-1 text-[11px] text-sky-200/75">
                  <Clock size={10.5} className="shrink-0 text-cyan-300/75" />
                  <span className="truncate">
                    Próx. {liveTide.nextEvent.type}:{' '}
                    <strong className="font-semibold text-white">
                      {formatHeight(liveTide.nextEvent.height)}
                    </strong>{' '}
                    às {liveTide.nextEvent.time} • {formatDuration(nextEventDiff)}
                  </span>
                </p>
              )}
            </div>

            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold ${
                isGoodToWalkNow
                  ? 'border-teal-300/30 bg-teal-400/12 text-teal-200'
                  : 'border-amber-300/25 bg-amber-400/10 text-amber-200'
              }`}
            >
              <Footprints size={11} />
              {isGoodToWalkNow ? 'Boa p/ caminhar' : 'Maré alta'}
            </span>
          </>
        ) : (
          <div className="flex w-full items-center justify-between gap-2 text-[12px]">
            <span className="tabular-nums font-medium text-sky-100">
              Menor maré:{' '}
              <strong className="font-bold text-white">
                {lowestEvent ? `${lowestEvent.height.toFixed(2)} m` : '—'}
              </strong>
              {lowestEvent ? ` às ${lowestEvent.time}` : ''}
            </span>
            <span className="tabular-nums text-[11px] text-sky-200/65">
              {formatWeekdayPT(selectedDate).split('-')[0]} - {formatDayMonthPT(selectedDate)}
            </span>
          </div>
        )}
      </section>
      </div>

      {/* Main Interactive Curve */}
      <TideChart
        key={selectedDate}
        dateISO={selectedDate}
        astronomy={astronomy}
        isToday={isToday}
        nowMinute={now.minuteOfDay}
        walkingMaxHeight={settings.walkingMaxHeight}
        showWalkingLine={settings.showWalkingLine}
        canPrev={canPrev}
        canNext={canNext}
        onChangeDay={(delta) => onSelectDate(addDays(selectedDate, delta))}
      />

      {/* Chronological Tide Timeline (2x2 balanced cards) */}
      <section>
        <h2 className="mb-2 px-1 text-[12px] font-semibold uppercase tracking-wider text-sky-200/70">
          Marés do dia
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          {events.map((ev) => {
            const isNext = nextEventTodayTime === ev.time
            const isLow = ev.type === 'baixa'
            return (
              <div
                key={`${ev.time}-${ev.type}`}
                className={`relative rounded-2xl border p-3 transition ${
                  isNext
                    ? 'border-amber-300/55 bg-gradient-to-br from-[#0B2D4E] to-[#081F36] shadow-[0_0_0_1px_rgba(251,191,36,0.2)]'
                    : 'border-sky-300/[0.11] bg-[#081F36]/80'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                      isLow ? 'text-teal-300' : 'text-sky-300'
                    }`}
                  >
                    {isLow ? <ArrowDown size={12} /> : <ArrowUp size={12} />}
                    {isLow ? 'Baixa' : 'Alta'}
                  </span>
                  {isNext && (
                    <span className="rounded-full bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                      Próxima
                    </span>
                  )}
                </div>

                <div className="mt-1.5 flex items-baseline justify-between gap-2">
                  <span className="tabular-nums text-[20px] font-bold leading-none text-white">
                    {formatHeight(ev.height)}
                  </span>
                  <span className="tabular-nums text-[13px] font-medium text-sky-200/80">
                    {ev.time}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Compact Walking Windows Strip */}
      <section className="rounded-2xl border border-sky-300/[0.11] bg-[#081F36]/75 p-3.5">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-[13px] font-semibold text-white">
            <Footprints size={14} className="text-teal-300" />
            Janelas de caminhada
          </h2>
          <span className="tabular-nums text-[11px] font-medium text-sky-200/65">
            {activePeriodLabel} • até {formatHeight(settings.walkingMaxHeight)}
          </span>
        </div>

        {walkingWindows.length === 0 ? (
          <p className="text-xs text-sky-200/65">
            Sem janela ≥ 20 min ({activePeriodLabel.toLowerCase()}) abaixo de{' '}
            {formatHeight(settings.walkingMaxHeight)}.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {walkingWindows.map((win, idx) => (
              <div
                key={`${win.startMinute}-${idx}`}
                className="flex items-center gap-2 rounded-xl border border-teal-300/25 bg-teal-400/[0.09] px-3 py-1.5"
              >
                <span className="tabular-nums text-[13px] font-semibold text-teal-100">
                  {minutesToTime(win.startMinute)} – {minutesToTime(win.endMinute)}
                </span>
                <span className="tabular-nums text-[11px] text-teal-300/85">
                  mín. {win.minHeight.toFixed(2)}m
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Next 5 Days Quick Walking Summary */}
      {nextFiveDays.length > 0 && (
        <section className="rounded-2xl border border-sky-300/[0.11] bg-[#081F36]/75 p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-[13px] font-semibold text-white">
              <CalendarDays size={14} className="text-cyan-300" />
              Próximos 5 dias
            </h2>
            <span className="text-[11px] text-sky-200/60">Melhor caminhada</span>
          </div>

          <div className="divide-y divide-sky-300/[0.08]">
            {nextFiveDays.map((item) => {
              const active = item.dateISO === selectedDate
              return (
                <button
                  key={item.dateISO}
                  type="button"
                  onClick={() => {
                    onSelectDate(item.dateISO)
                    document.getElementById('app-scroll')?.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  className={`flex w-full items-center justify-between gap-2 py-2 text-left transition first:pt-0 last:pb-0 active:opacity-75 ${
                    active ? 'text-cyan-200' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <span className="text-[13px] font-semibold text-white">{item.dayLabel}</span>
                    <span className="tabular-nums ml-1.5 text-[11px] text-sky-200/60">
                      {item.shortDate}
                    </span>
                  </div>

                  {item.bestWindow ? (
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums text-[12px] font-semibold text-teal-200">
                        {minutesToTime(item.bestWindow.startMinute)} –{' '}
                        {minutesToTime(item.bestWindow.endMinute)}
                      </span>
                      <span className="tabular-nums rounded-md bg-teal-400/12 px-1.5 py-0.5 text-[10.5px] font-semibold text-teal-300">
                        {item.bestWindow.minHeight.toFixed(2)}m
                      </span>
                    </div>
                  ) : (
                    <span className="text-[11px] text-sky-200/45">Acima do limite</span>
                  )}
                </button>
              )
            })}
          </div>
        </section>
      )}

      {/* Quick Date & Month Picker Sheet */}
      {pickerOpen && (
        <DatePickerSheet
          open
          selectedDate={selectedDate}
          now={now}
          settings={settings}
          onClose={() => setPickerOpen(false)}
          onSelectDate={onSelectDate}
        />
      )}
    </div>
  )
}
