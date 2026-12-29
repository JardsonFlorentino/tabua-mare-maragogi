import { useCallback, useState } from 'react'

export type WalkingPeriod = 'daylight' | 'morning' | 'afternoon' | 'custom' | 'any'

export interface AppSettings {
  walkingMaxHeight: number
  showWalkingLine: boolean
  walkingPeriod: WalkingPeriod
  customStartMinute: number
  customEndMinute: number
}

const STORAGE_KEY = 'mare-maragogi-settings-v1'
const VALID_PERIODS: WalkingPeriod[] = ['daylight', 'morning', 'afternoon', 'custom', 'any']
const DEFAULTS: AppSettings = {
  walkingMaxHeight: 0.8,
  showWalkingLine: true,
  walkingPeriod: 'daylight',
  customStartMinute: 17 * 60, // 17:00
  customEndMinute: 20 * 60, // 20:00
}

function clampMinute(value: unknown, fallback: number): number {
  const num = Number(value)
  if (!Number.isFinite(num)) return fallback
  return Math.max(240, Math.min(1410, Math.round(num / 30) * 30))
}

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULTS
    const parsed = JSON.parse(raw) as Partial<AppSettings>
    const maxH = Number(parsed.walkingMaxHeight)
    const period = parsed.walkingPeriod
    const start = clampMinute(parsed.customStartMinute, DEFAULTS.customStartMinute)
    const endRaw = clampMinute(parsed.customEndMinute, DEFAULTS.customEndMinute)
    const end = endRaw > start ? endRaw : Math.min(1410, start + 60)
    return {
      walkingMaxHeight: Number.isFinite(maxH) ? Math.max(0.4, Math.min(1.5, maxH)) : DEFAULTS.walkingMaxHeight,
      showWalkingLine: typeof parsed.showWalkingLine === 'boolean' ? parsed.showWalkingLine : DEFAULTS.showWalkingLine,
      walkingPeriod: period && VALID_PERIODS.includes(period) ? period : DEFAULTS.walkingPeriod,
      customStartMinute: start,
      customEndMinute: end,
    }
  } catch {
    return DEFAULTS
  }
}

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(loadSettings)

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // ignore storage errors
      }
      return next
    })
  }, [])

  return { settings, updateSettings }
}
