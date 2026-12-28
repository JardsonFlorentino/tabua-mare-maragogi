import * as SunCalc from 'suncalc'
import { MARAGOGI_TZ, parseDateISO } from './tideEngine'

export const MARAGOGI_LAT = -9.0122
export const MARAGOGI_LNG = -35.2225

export interface AstronomyInfo {
  sunriseMinutes: number
  sunsetMinutes: number
  sunriseLabel: string
  sunsetLabel: string
  moonPhase: number
  moonFraction: number
  moonName: string
}

function dateToMaceioMinutes(date: Date): { minutes: number; label: string } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: MARAGOGI_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0)
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0)
  return {
    minutes: hour * 60 + minute,
    label: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
  }
}

export function getMoonPhaseName(phase: number): string {
  if (phase < 0.03 || phase >= 0.97) return 'Nova'
  if (phase < 0.47) return 'Crescente'
  if (phase < 0.53) return 'Cheia'
  return 'Minguante'
}

export function getAstronomyForDate(dateISO: string): AstronomyInfo {
  const { year, month, day } = parseDateISO(dateISO)
  // 12:00 in Maragogi (UTC-3) = 15:00 UTC
  const midday = new Date(Date.UTC(year, month - 1, day, 15, 0, 0))

  const sunTimes = SunCalc.getTimes(midday, MARAGOGI_LAT, MARAGOGI_LNG)
  const moon = SunCalc.getMoonIllumination(midday)

  const sunrise = sunTimes.sunrise
    ? dateToMaceioMinutes(sunTimes.sunrise)
    : { minutes: 5 * 60 + 15, label: '05:15' }
  const sunset = sunTimes.sunset
    ? dateToMaceioMinutes(sunTimes.sunset)
    : { minutes: 17 * 60 + 45, label: '17:45' }

  return {
    sunriseMinutes: sunrise.minutes,
    sunsetMinutes: sunset.minutes,
    sunriseLabel: sunrise.label,
    sunsetLabel: sunset.label,
    moonPhase: moon.phase,
    moonFraction: Math.round(moon.fraction * 100),
    moonName: getMoonPhaseName(moon.phase),
  }
}
