import { Droplets, RefreshCw, Sun, Sunrise, Sunset, Thermometer, Wind } from 'lucide-react'
import type { WeatherPayload } from '../lib/weather'
import { getAstronomyForDate } from '../lib/astronomy'
import { addDays, formatDayMonthPT, formatWeekdayPT } from '../lib/tideEngine'
import { WeatherGlyph } from './WeatherGlyph'
import { MoonIcon } from './MoonIcon'

interface WeatherViewProps {
  weather: WeatherPayload | null
  loading: boolean
  refreshError?: string | null
  onRefresh: () => void
  todayISO: string
}

export function WeatherView({ weather, loading, refreshError, onRefresh, todayISO }: WeatherViewProps) {
  const astro = getAstronomyForDate(todayISO)
  const todayDaily = weather
    ? (weather.daily.find((d) => d.dateISO === todayISO) ?? weather.daily[0] ?? null)
    : null

  return (
    <div className="flex flex-col gap-3.5 px-3.5 pb-28">
      <header className="safe-top flex items-center justify-between">
        <div>
          <h1 className="text-[18px] font-bold tracking-tight text-white">Clima em Maragogi</h1>
          <p className="text-xs text-sky-200/65">
            {weather
              ? `Atualizado às ${new Date(weather.fetchedAt).toLocaleTimeString('pt-BR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}`
              : 'Sem cache local ainda'}
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Atualizar clima"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-sky-300/[0.14] bg-[#081F36]/85 text-cyan-200 transition active:scale-90 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </header>

      {refreshError && (
        <div className="rounded-2xl border border-amber-300/30 bg-amber-400/10 px-3.5 py-2 text-xs font-medium text-amber-200">
          {refreshError}
        </div>
      )}

      {!weather ? (
        <div className="rounded-3xl border border-sky-300/[0.12] bg-[#081F36]/85 p-6 text-center backdrop-blur-md">
          <WeatherGlyph kind="partly-cloudy" size={38} className="mx-auto mb-2 opacity-60" />
          <p className="text-sm font-medium text-white">Previsão indisponível offline</p>
          <p className="mt-1 text-xs text-sky-200/65">
            Conecte à internet uma vez para carregar e salvar o clima dos próximos 14 dias.
          </p>
        </div>
      ) : (
        <>
          {/* Current Conditions */}
          <section className="relative overflow-hidden rounded-3xl border border-sky-300/[0.15] bg-gradient-to-br from-[#0B3052] via-[#08223C] to-[#06182B] p-4 shadow-[0_14px_34px_rgba(2,10,20,0.4)]">
            <div className="flex items-center justify-between">
              <div>
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-200/70">
                  Hoje • {formatDayMonthPT(todayISO)}
                </div>
                <div className="tabular-nums text-[46px] font-bold leading-none tracking-tight text-white">
                  {weather.current.temp}°
                </div>
                <p className="mt-1.5 text-sm font-medium text-cyan-200">
                  {weather.current.description}
                </p>
                {todayDaily && (
                  <p className="tabular-nums mt-1 text-xs text-sky-200/75">
                    Máx {todayDaily.tempMax}° • Mín {todayDaily.tempMin}° • Chuva {todayDaily.rainProb}%
                  </p>
                )}
              </div>
              <WeatherGlyph kind={weather.current.icon} size={56} />
            </div>

            <div className="mt-4 grid grid-cols-4 gap-1.5">
              <div className="rounded-2xl border border-sky-300/[0.08] bg-[#041322]/45 px-2 py-2 text-center">
                <Thermometer size={14} className="mx-auto mb-1 text-amber-300" />
                <div className="tabular-nums text-xs font-semibold text-white">
                  {weather.current.feelsLike}°
                </div>
                <div className="text-[10px] text-sky-200/60">Sensação</div>
              </div>
              <div className="rounded-2xl border border-sky-300/[0.08] bg-[#041322]/45 px-2 py-2 text-center">
                <Wind size={14} className="mx-auto mb-1 text-cyan-300" />
                <div className="tabular-nums text-xs font-semibold text-white">
                  {weather.current.windSpeed} km/h
                </div>
                <div className="text-[10px] text-sky-200/60">Vento</div>
              </div>
              <div className="rounded-2xl border border-sky-300/[0.08] bg-[#041322]/45 px-2 py-2 text-center">
                <Droplets size={14} className="mx-auto mb-1 text-sky-300" />
                <div className="tabular-nums text-xs font-semibold text-white">
                  {weather.current.humidity}%
                </div>
                <div className="text-[10px] text-sky-200/60">Umidade</div>
              </div>
              <div className="rounded-2xl border border-sky-300/[0.08] bg-[#041322]/45 px-2 py-2 text-center">
                <Sun size={14} className="mx-auto mb-1 text-orange-300" />
                <div className="tabular-nums text-xs font-semibold text-white">
                  {todayDaily ? todayDaily.uvMax : '—'}
                </div>
                <div className="text-[10px] text-sky-200/60">Índice UV</div>
              </div>
            </div>
          </section>

          {/* Sun & Moon */}
          <section className="grid grid-cols-3 gap-2 rounded-2xl border border-sky-300/[0.12] bg-[#081F36]/80 p-3 text-center backdrop-blur-md">
            <div>
              <Sunrise size={16} className="mx-auto mb-1 text-amber-300" />
              <div className="tabular-nums text-xs font-semibold text-white">
                {astro.sunriseLabel}
              </div>
              <div className="text-[10px] text-sky-200/60">Nascer do sol</div>
            </div>
            <div>
              <Sunset size={16} className="mx-auto mb-1 text-orange-300" />
              <div className="tabular-nums text-xs font-semibold text-white">
                {astro.sunsetLabel}
              </div>
              <div className="text-[10px] text-sky-200/60">Pôr do sol</div>
            </div>
            <div className="flex flex-col items-center">
              <MoonIcon phase={astro.moonPhase} size={18} />
              <div className="tabular-nums mt-0.5 text-xs font-semibold text-white">
                {astro.moonName} {astro.moonFraction}%
              </div>
              <div className="tabular-nums text-[10px] text-sky-200/65">
                {astro.moonriseLabel ? `Nasce ${astro.moonriseLabel}` : '—'}
              </div>
            </div>
          </section>

          {/* 7-day Forecast (Apple Weather style) */}
          {(() => {
            const weekDays = weather.daily.filter((d) => d.dateISO > todayISO).slice(0, 7)
            if (weekDays.length === 0) return null
            const weekMin = Math.min(...weekDays.map((d) => d.tempMin))
            const weekMax = Math.max(...weekDays.map((d) => d.tempMax))
            const span = Math.max(1, weekMax - weekMin)
            const tomorrowISO = addDays(todayISO, 1)

            return (
              <section className="rounded-3xl border border-sky-300/[0.12] bg-[#081F36]/80 p-3.5 backdrop-blur-md">
                <h2 className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-sky-200/70">
                  Próximos 7 dias
                </h2>

                {/* Aligned column headers */}
                <div className="mb-1 grid grid-cols-[minmax(0,1fr)_44px_76px_100px] items-center gap-1.5 border-b border-sky-300/[0.08] pb-1.5 text-[10px] font-semibold uppercase tracking-wide text-sky-200/50">
                  <span>Dia</span>
                  <span className="text-center">Chuva</span>
                  <span className="text-center">Vento</span>
                  <span className="text-center">Temp</span>
                </div>

                <div className="divide-y divide-sky-300/[0.08]">
                  {weekDays.map((day) => {
                    const leftPct = ((day.tempMin - weekMin) / span) * 100
                    const widthPct = Math.max(12, ((day.tempMax - day.tempMin) / span) * 100)

                    return (
                      <div
                        key={day.dateISO}
                        className="grid grid-cols-[minmax(0,1fr)_44px_76px_100px] items-center gap-1.5 py-2.5 last:pb-0"
                      >
                        {/* Day + date */}
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-semibold text-white">
                            {day.dateISO === tomorrowISO
                              ? 'Amanhã'
                              : formatWeekdayPT(day.dateISO).split('-')[0]}
                          </div>
                          <div className="text-[11px] text-sky-200/60">
                            {formatDayMonthPT(day.dateISO)}
                          </div>
                        </div>

                        {/* Weather icon + rain % underneath */}
                        <div className="flex flex-col items-center justify-center">
                          <WeatherGlyph kind={day.icon} size={20} />
                          <span className="tabular-nums mt-0.5 text-[10px] font-semibold leading-none text-cyan-300">
                            {day.rainProb > 0 ? `${day.rainProb}%` : '—'}
                          </span>
                        </div>

                        {/* Single-line wind pill */}
                        <div className="flex justify-center">
                          <span className="tabular-nums inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-sky-300/[0.1] bg-[#041322]/45 px-2 py-0.5 text-[10.5px] font-medium text-sky-100/85">
                            <Wind size={10} className="shrink-0 text-teal-300" />
                            {day.windMax} km/h
                          </span>
                        </div>

                        {/* Min - gradient range bar - Max */}
                        <div className="flex items-center gap-1.5">
                          <span className="tabular-nums w-6 text-right text-[11.5px] text-sky-200/65">
                            {day.tempMin}°
                          </span>
                          <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.1]">
                            <div
                              className="absolute inset-y-0 rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-300"
                              style={{ left: `${leftPct}%`, width: `${Math.min(100 - leftPct, widthPct)}%` }}
                            />
                          </div>
                          <span className="tabular-nums w-6 text-right text-[12px] font-bold text-white">
                            {day.tempMax}°
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            )
          })()}
        </>
      )}
    </div>
  )
}
