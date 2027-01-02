import rawData from '../data/mares-maragogi.json'

export type TideType = 'alta' | 'baixa'
export type TideFlag = 'alta' | 'baixa_boa' | 'baixa_ruim'

interface RawTideEvent {
  hora: string
  altura: number
  tipo: TideType
  cor: TideFlag
}

interface RawTideDataset {
  local: string
  fonte: string
  periodo: string
  dias: Record<string, RawTideEvent[]>
}

export interface TideEvent {
  time: string
  height: number
  type: TideType
  flag: TideFlag
  minutes: number
}

export interface ExtendedExtremum extends TideEvent {
  dateISO: string
  /** Minutes relative to selected day 00:00 (can be < 0 or >= 1440) */
  relMinutes: number
}

export interface TideInstant {
  height: number
  trend: 'rising' | 'falling' | 'slack'
  ratePerHour: number
  prevEvent: ExtendedExtremum | null
  nextEvent: ExtendedExtremum | null
}

export interface TideSamplePoint {
  minute: number
  height: number
}

export interface WalkingWindow {
  startMinute: number
  endMinute: number
  minHeight: number
}

export interface MaragogiNow {
  dateISO: string
  year: number
  month: number
  day: number
  minuteOfDay: number
  seconds: number
  timeLabel: string
}

export const MARAGOGI_TZ = 'America/Maceio'
export const MIN_DATE = '2026-12-01'
export const MAX_DATE = '2027-12-31'

const dataset = rawData as RawTideDataset

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.round(totalMinutes)))
  const h = Math.floor(clamped / 60)
  const m = clamped % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function formatHeight(meters: number, decimals = 2): string {
  return `${meters.toFixed(decimals)} m`
}

export function formatDuration(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes))
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h === 0) return `${m} min`
  if (m === 0) return `${h}h`
  return `${h}h ${m}min`
}

export function parseDateISO(dateISO: string): { year: number; month: number; day: number } {
  const [year, month, day] = dateISO.split('-').map(Number)
  return { year, month, day }
}

export function toDateISO(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function addDays(dateISO: string, delta: number): string {
  const { year, month, day } = parseDateISO(dateISO)
  const dt = new Date(Date.UTC(year, month - 1, day + delta))
  return toDateISO(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate())
}

export function clampDateISO(dateISO: string): string {
  if (dateISO < MIN_DATE) return MIN_DATE
  if (dateISO > MAX_DATE) return MAX_DATE
  return dateISO
}

export function getMaragogiNow(referenceDate = new Date()): MaragogiNow {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: MARAGOGI_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(referenceDate)

  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0)
  const year = get('year')
  const month = get('month')
  const day = get('day')
  const hour = get('hour')
  const minute = get('minute')
  const seconds = get('second')

  return {
    dateISO: toDateISO(year, month, day),
    year,
    month,
    day,
    minuteOfDay: hour * 60 + minute + seconds / 60,
    seconds,
    timeLabel: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  }
}

export function getDayEvents(dateISO: string): TideEvent[] {
  const raw = dataset.dias[dateISO]
  if (!Array.isArray(raw)) return []
  return raw
    .map((item) => ({
      time: item.hora,
      height: Number(item.altura),
      type: item.tipo,
      flag: item.cor,
      minutes: timeToMinutes(item.hora),
    }))
    .sort((a, b) => a.minutes - b.minutes)
}

export function getContinuousExtrema(dateISO: string): ExtendedExtremum[] {
  const prevISO = addDays(dateISO, -1)
  const nextISO = addDays(dateISO, 1)

  const prevEvents = getDayEvents(prevISO)
  const currEvents = getDayEvents(dateISO)
  const nextEvents = getDayEvents(nextISO)

  const out: ExtendedExtremum[] = []

  if (prevEvents.length > 0) {
    const last = prevEvents[prevEvents.length - 1]
    out.push({ ...last, dateISO: prevISO, relMinutes: last.minutes - 1440 })
  } else if (currEvents.length >= 2) {
    // Smooth mirror if previous boundary day is unavailable
    const first = currEvents[0]
    const second = currEvents[1]
    const interval = second.minutes - first.minutes
    out.push({
      time: minutesToTime((first.minutes - interval + 1440) % 1440),
      height: second.height,
      type: first.type === 'alta' ? 'baixa' : 'alta',
      flag: first.type === 'alta' ? 'baixa_ruim' : 'alta',
      minutes: first.minutes - interval,
      dateISO: prevISO,
      relMinutes: first.minutes - interval,
    })
  }

  for (const ev of currEvents) {
    out.push({ ...ev, dateISO, relMinutes: ev.minutes })
  }

  if (nextEvents.length > 0) {
    const first = nextEvents[0]
    out.push({ ...first, dateISO: nextISO, relMinutes: first.minutes + 1440 })
  } else if (currEvents.length >= 2) {
    // Smooth mirror if next boundary day (after 2027-12-31) is unavailable
    const last = currEvents[currEvents.length - 1]
    const beforeLast = currEvents[currEvents.length - 2]
    const interval = last.minutes - beforeLast.minutes
    out.push({
      time: minutesToTime((last.minutes + interval) % 1440),
      height: beforeLast.height,
      type: last.type === 'alta' ? 'baixa' : 'alta',
      flag: last.type === 'alta' ? 'baixa_ruim' : 'alta',
      minutes: last.minutes + interval,
      dateISO: nextISO,
      relMinutes: last.minutes + interval,
    })
  }

  return out.sort((a, b) => a.relMinutes - b.relMinutes)
}

export function getTideAtMinute(dateISO: string, minuteOfDay: number): TideInstant {
  const extrema = getContinuousExtrema(dateISO)
  if (extrema.length === 0) {
    return { height: 0, trend: 'slack', ratePerHour: 0, prevEvent: null, nextEvent: null }
  }

  if (extrema.length === 1) {
    return {
      height: extrema[0].height,
      trend: 'slack',
      ratePerHour: 0,
      prevEvent: extrema[0],
      nextEvent: extrema[0],
    }
  }

  let prev = extrema[0]
  let next = extrema[extrema.length - 1]

  for (let i = 0; i < extrema.length - 1; i++) {
    const a = extrema[i]
    const b = extrema[i + 1]
    if (minuteOfDay >= a.relMinutes && minuteOfDay <= b.relMinutes) {
      prev = a
      next = b
      break
    }
  }

  const dt = next.relMinutes - prev.relMinutes
  if (dt <= 0) {
    return { height: prev.height, trend: 'slack', ratePerHour: 0, prevEvent: prev, nextEvent: next }
  }

  const phase = Math.max(0, Math.min(1, (minuteOfDay - prev.relMinutes) / dt))
  const mid = (prev.height + next.height) / 2
  const amp = (prev.height - next.height) / 2
  const height = mid + amp * Math.cos(Math.PI * phase)

  // Derivative dh/dt in meters per hour
  const ratePerMin = -amp * (Math.PI / dt) * Math.sin(Math.PI * phase)
  const ratePerHour = ratePerMin * 60

  let trend: TideInstant['trend'] = 'slack'
  if (Math.abs(ratePerHour) >= 0.025) {
    trend = ratePerHour > 0 ? 'rising' : 'falling'
  } else if (phase < 0.98 && phase > 0.02) {
    trend = next.height > prev.height ? 'rising' : 'falling'
  }

  return { height, trend, ratePerHour, prevEvent: prev, nextEvent: next }
}

export function sampleDayCurve(dateISO: string, stepMinutes = 10): TideSamplePoint[] {
  const pts: TideSamplePoint[] = []
  for (let m = 0; m < 1440; m += stepMinutes) {
    pts.push({ minute: m, height: getTideAtMinute(dateISO, m).height })
  }
  pts.push({ minute: 1440, height: getTideAtMinute(dateISO, 1440).height })
  return pts
}

export function getWalkingWindows(dateISO: string, maxHeight: number): WalkingWindow[] {
  const step = 5
  const windows: WalkingWindow[] = []
  let activeStart: number | null = null
  let activeMin = Infinity

  for (let m = 0; m <= 1440; m += step) {
    const h = getTideAtMinute(dateISO, m).height
    const good = h <= maxHeight
    if (good) {
      if (activeStart === null) {
        activeStart = m
        activeMin = h
      } else if (h < activeMin) {
        activeMin = h
      }
    } else if (activeStart !== null) {
      windows.push({ startMinute: activeStart, endMinute: m - step, minHeight: activeMin })
      activeStart = null
      activeMin = Infinity
    }
  }

  if (activeStart !== null) {
    windows.push({ startMinute: activeStart, endMinute: 1440, minHeight: activeMin })
  }

  return windows
}

export type WalkingPeriodFilter = 'daylight' | 'morning' | 'afternoon' | 'custom' | 'any'

export function getFilteredWalkingWindows(
  dateISO: string,
  maxHeight: number,
  period: WalkingPeriodFilter,
  sunriseMinutes: number,
  sunsetMinutes: number,
  customStartMinute = 1020,
  customEndMinute = 1200
): WalkingWindow[] {
  const [clipStart, clipEnd] =
    period === 'daylight'
      ? [sunriseMinutes, sunsetMinutes]
      : period === 'morning'
        ? [sunriseMinutes, 720]
        : period === 'afternoon'
          ? [720, sunsetMinutes]
          : period === 'custom'
            ? [
                customStartMinute,
                customEndMinute > customStartMinute
                  ? customEndMinute
                  : Math.min(1440, customStartMinute + 120),
              ]
            : [0, 1440]

  const baseWindows = getWalkingWindows(dateISO, maxHeight)
  const clipped: WalkingWindow[] = []

  for (const win of baseWindows) {
    const startMinute = Math.max(win.startMinute, clipStart)
    const endMinute = Math.min(win.endMinute, clipEnd)
    if (endMinute - startMinute < 20) continue

    let minHeight = Infinity
    for (let m = startMinute; m <= endMinute; m += 5) {
      const h = getTideAtMinute(dateISO, m).height
      if (h < minHeight) minHeight = h
    }
    const endH = getTideAtMinute(dateISO, endMinute).height
    if (endH < minHeight) minHeight = endH

    clipped.push({
      startMinute,
      endMinute,
      minHeight: Number.isFinite(minHeight) ? minHeight : win.minHeight,
    })
  }

  return clipped
}

export function getLowestDayEvent(dateISO: string): TideEvent | null {
  const lows = getDayEvents(dateISO).filter((e) => e.type === 'baixa')
  if (lows.length === 0) return null
  return lows.reduce((min, curr) => (curr.height < min.height ? curr : min), lows[0])
}

export function getMonthDomain(year: number, month: number): { min: number; max: number } {
  const prefix = `${year}-${String(month).padStart(2, '0')}-`
  let min = Infinity
  let max = -Infinity
  for (const [k, events] of Object.entries(dataset.dias)) {
    if (!k.startsWith(prefix)) continue
    for (const ev of events) {
      if (ev.altura < min) min = ev.altura
      if (ev.altura > max) max = ev.altura
    }
  }
  if (!Number.isFinite(min)) return { min: 0, max: 2.2 }
  return { min, max }
}

export function formatDayMonthPT(dateISO: string): string {
  const { month, day } = parseDateISO(dateISO)
  const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  return `${day} ${months[month - 1]}`
}

export function formatShortDatePT(dateISO: string): string {
  const { year } = parseDateISO(dateISO)
  return `${formatDayMonthPT(dateISO)} ${year}`
}

export function formatWeekdayPT(dateISO: string): string {
  const { year, month, day } = parseDateISO(dateISO)
  const dt = new Date(Date.UTC(year, month - 1, day, 12, 0, 0))
  const label = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', timeZone: 'UTC' }).format(dt)
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function formatMonthYearPT(year: number, month: number): string {
  const months = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
  ]
  return `${months[month - 1]} ${year}`
}
