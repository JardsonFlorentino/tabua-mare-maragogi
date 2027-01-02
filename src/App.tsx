import { useEffect, useRef, useState } from 'react'
import { CalendarDays, CloudSun, SlidersHorizontal, Waves } from 'lucide-react'
import { clampDateISO } from './lib/tideEngine'
import { useNowMaragogi } from './hooks/useNowMaragogi'
import { useSettings } from './hooks/useSettings'
import { useWeather } from './hooks/useWeather'
import { HomeView } from './components/HomeView'
import { CalendarView } from './components/CalendarView'
import { WeatherView } from './components/WeatherView'
import { SettingsView } from './components/SettingsView'

type TabKey = 'home' | 'calendar' | 'weather' | 'settings'

const NAV_ITEMS: Array<{ key: TabKey; label: string; Icon: typeof Waves }> = [
  { key: 'home', label: 'Maré', Icon: Waves },
  { key: 'calendar', label: 'Calendário', Icon: CalendarDays },
  { key: 'weather', label: 'Clima', Icon: CloudSun },
  { key: 'settings', label: 'Ajustes', Icon: SlidersHorizontal },
]

export default function App() {
  const now = useNowMaragogi(15000)
  const { settings, updateSettings } = useSettings()
  const { weather, loading: weatherLoading, refreshError, refresh: refreshWeather } = useWeather()

  const [tab, setTab] = useState<TabKey>('home')
  const [selectedDate, setSelectedDate] = useState<string>(() => clampDateISO(now.dateISO))
  const prevTodayRef = useRef(now.dateISO)

  // Auto-advance to the new day at midnight if the user was viewing "Hoje"
  useEffect(() => {
    const prevToday = prevTodayRef.current
    if (now.dateISO !== prevToday) {
      setSelectedDate((curr) => (curr === prevToday ? clampDateISO(now.dateISO) : curr))
      prevTodayRef.current = now.dateISO
    }
  }, [now.dateISO])

  const switchTab = (next: TabKey) => {
    setTab(next)
    document.getElementById('app-scroll')?.scrollTo({ top: 0 })
  }

  const handleSelectDate = (dateISO: string) => {
    setSelectedDate(clampDateISO(dateISO))
  }

  const handlePickFromCalendar = (dateISO: string) => {
    setSelectedDate(clampDateISO(dateISO))
    switchTab('home')
  }

  return (
    <div className="h-dvh overflow-hidden bg-[#030E1A] text-slate-100">
      <div
        id="app-scroll"
        className="ocean-canvas mx-auto flex h-dvh max-w-md flex-col overflow-y-auto overscroll-none shadow-[0_0_70px_rgba(0,0,0,0.75)]"
      >
        <main className="flex-1">
          {tab === 'home' && (
            <HomeView
              selectedDate={selectedDate}
              onSelectDate={handleSelectDate}
              now={now}
              weather={weather}
              settings={settings}
              onOpenWeather={() => switchTab('weather')}
            />
          )}

          {tab === 'calendar' && (
            <CalendarView
              selectedDate={selectedDate}
              now={now}
              settings={settings}
              onPickDate={handlePickFromCalendar}
            />
          )}

          {tab === 'weather' && (
            <WeatherView
              weather={weather}
              loading={weatherLoading}
              refreshError={refreshError}
              onRefresh={() => void refreshWeather(true)}
              todayISO={now.dateISO}
            />
          )}

          {tab === 'settings' && (
            <SettingsView settings={settings} onUpdateSettings={updateSettings} />
          )}
        </main>

        {/* Floating Glass Bottom Dock */}
        <div className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto max-w-md px-3.5">
          <nav
            aria-label="Navegação principal"
            className="pointer-events-auto rounded-2xl border border-sky-300/[0.15] bg-[#06182B]/88 p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.55)] backdrop-blur-xl"
          >
            <div className="grid grid-cols-4 gap-1">
              {NAV_ITEMS.map(({ key, label, Icon }) => {
                const active = tab === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => switchTab(key)}
                    className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 transition active:scale-95 ${
                      active
                        ? 'bg-cyan-400/18 text-cyan-200 shadow-[inset_0_0_0_1px_rgba(34,211,238,0.28)]'
                        : 'text-sky-200/60 hover:text-sky-100'
                    }`}
                  >
                    <Icon size={20} strokeWidth={active ? 2.2 : 1.7} />
                    <span className="text-[10.5px] font-semibold">{label}</span>
                  </button>
                )
              })}
            </div>
          </nav>
        </div>
      </div>
    </div>
  )
}
