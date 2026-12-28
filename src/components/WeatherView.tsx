import { CloudRain, Droplets, RefreshCw, Sunrise, Sunset, Thermometer, Wind } from 'lucide-react'
import type { WeatherPayload } from '../lib/weather'
import { getAstronomyForDate } from '../lib/astronomy'
import { formatShortDatePT, formatWeekdayPT } from '../lib/tideEngine'
import { WeatherGlyph } from './WeatherGlyph'
import { MoonIcon } from './MoonIcon'

interface WeatherViewProps {
  weather: WeatherPayload | null
  loading: boolean
  onRefresh: () => void
  todayISO: string
}

export function WeatherView({ weather, loading, onRefresh, todayISO }: WeatherViewProps) {
  const astro = getAstronomyForDate(todayISO)

  return (
    <div className="flex flex-col gap-3.5 px-3.5 pb-28">
      <header className="safe-top flex items-center justify-between pt-2">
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
                <div className="tabular-nums text-[46px] font-bold leading-none tracking-tight text-white">
                  {weather.current.temp}°
                </div>
                <p className="mt-1.5 text-sm font-medium text-cyan-200">
                  {weather.current.description}
                </p>
              </div>
              <WeatherGlyph kind={weather.current.icon} size={56} />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-2xl border border-sky-300/[0.08] bg-[#041322]/45 px-2.5 py-2 text-center">
                <Thermometer size={14} className="mx-auto mb-1 text-amber-300" />
                <div className="tabular-nums text-xs font-semibold text-white">
                  {weather.current.feelsLike}°
                </div>
                <div className="text-[10px] text-sky-200/60">Sensação</div>
              </div>
              <div className="rounded-2xl border border-sky-300/[0.08] bg-[#041322]/45 px-2.5 py-2 text-center">
                <Wind size={14} className="mx-auto mb-1 text-cyan-300" />
                <div className="tabular-nums text-xs font-semibold text-white">
                  {weather.current.windSpeed} km/h
                </div>
                <div className="text-[10px] text-sky-200/60">Vento</div>
              </div>
              <div className="rounded-2xl border border-sky-300/[0.08] bg-[#041322]/45 px-2.5 py-2 text-center">
                <Droplets size={14} className="mx-auto mb-1 text-sky-300" />
                <div className="tabular-nums text-xs font-semibold text-white">
                  {weather.current.humidity}%
                </div>
                <div className="text-[10px] text-sky-200/60">Umidade</div>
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
                {astro.moonFraction}%
              </div>
              <div className="truncate text-[10px] text-sky-200/60">{astro.moonName}</div>
            </div>
          </section>

          {/* 7-day Forecast */}
          <section className="rounded-3xl border border-sky-300/[0.12] bg-[#081F36]/80 p-3.5 backdrop-blur-md">
            <h2 className="mb-2.5 text-[12px] font-semibold uppercase tracking-wider text-sky-200/70">
              Próximos 7 dias
            </h2>
            <div className="divide-y divide-sky-300/[0.08]">
              {weather.daily.slice(0, 7).map((day, idx) => (
                <div
                  key={day.dateISO}
                  className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold text-white">
                      {idx === 0 ? 'Hoje' : formatWeekdayPT(day.dateISO).split('-')[0]}
                    </div>
                    <div className="text-[11px] text-sky-200/60">
                      {formatShortDatePT(day.dateISO).slice(0, 6)}
                    </div>
                  </div>

                  <WeatherGlyph kind={day.icon} size={22} />

                  <div className="flex w-12 items-center justify-end gap-1 text-[11px] text-cyan-300">
                    <CloudRain size={12} />
                    <span className="tabular-nums">{day.rainProb}%</span>
                  </div>

                  <div className="tabular-nums w-16 text-right text-[13px] font-semibold text-white">
                    {day.tempMax}°{' '}
                    <span className="font-normal text-sky-200/55">{day.tempMin}°</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
