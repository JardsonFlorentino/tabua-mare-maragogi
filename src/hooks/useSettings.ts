import { useCallback, useState } from 'react'

export type WalkingPeriod = 'daylight' | 'morning' | 'afternoon' | 'any'

export interface AppSettings {
  walkingMaxHeight: number
  showWalkingLine: boolean
  walkingPeriod: WalkingPeriod
}

const STORAGE_KEY = 'mare-maragogi-settings-v1'
const VALID_PERIODS: WalkingPeriod[] = ['daylight', 'morning', 'afternoon', 'any']
const DEFAULTS: AppSettings = {
  walkingMaxHeight: 0.8,
  showWalkingLine: true,
  walkingPeriod: 'daylight',
}

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULTS
    const parsed = JSON.parse(raw) as Partial<AppSettings>
    const maxH = Number(parsed.walkingMaxHeight)
    const period = parsed.walkingPeriod
    return {
      walkingMaxHeight: Number.isFinite(maxH) ? Math.max(0.4, Math.min(1.5, maxH)) : DEFAULTS.walkingMaxHeight,
      showWalkingLine: typeof parsed.showWalkingLine === 'boolean' ? parsed.showWalkingLine : DEFAULTS.showWalkingLine,
      walkingPeriod: period && VALID_PERIODS.includes(period) ? period : DEFAULTS.walkingPeriod,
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
