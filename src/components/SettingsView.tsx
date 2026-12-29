import { CheckCircle2, Download, Footprints, Share, Smartphone } from 'lucide-react'
import { minutesToTime } from '../lib/tideEngine'
import type { AppSettings, WalkingPeriod } from '../hooks/useSettings'
import { usePwaInstall } from '../hooks/usePwaInstall'

const PERIOD_OPTIONS: Array<{ value: WalkingPeriod; label: string }> = [
  { value: 'daylight', label: 'Luz do dia' },
  { value: 'morning', label: 'Manhã' },
  { value: 'afternoon', label: 'Tarde' },
  { value: 'custom', label: 'Meu horário' },
  { value: 'any', label: '24h' },
]

// Options every 30 min from 04:00 (240) to 23:30 (1410)
const TIME_OPTIONS: number[] = []
for (let m = 240; m <= 1410; m += 30) {
  TIME_OPTIONS.push(m)
}

interface SettingsViewProps {
  settings: AppSettings
  onUpdateSettings: (patch: Partial<AppSettings>) => void
}

export function SettingsView({ settings, onUpdateSettings }: SettingsViewProps) {
  const { canInstall, isInstalled, isIOS, triggerInstall } = usePwaInstall()

  return (
    <div className="flex flex-col gap-3.5 px-3.5 pb-28">
      <header className="safe-top">
        <h1 className="text-[18px] font-bold tracking-tight text-white">Ajustes</h1>
        <p className="text-xs text-sky-200/65">Personalize seu app para caminhadas</p>
      </header>

      {/* Walking Threshold */}
      <section className="rounded-3xl border border-sky-300/[0.12] bg-[#081F36]/85 p-4 backdrop-blur-md">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Footprints size={17} className="text-teal-300" />
            <h2 className="text-[14px] font-semibold text-white">Limite para caminhar</h2>
          </div>
          <span className="tabular-nums rounded-full border border-cyan-300/30 bg-cyan-400/15 px-2.5 py-0.5 text-sm font-bold text-cyan-200">
            {settings.walkingMaxHeight.toFixed(2)} m
          </span>
        </div>

        <input
          type="range"
          min={0.4}
          max={1.5}
          step={0.05}
          value={settings.walkingMaxHeight}
          onChange={(e) => onUpdateSettings({ walkingMaxHeight: Number(e.target.value) })}
          className="tide-slider"
          aria-label="Altura máxima da maré para caminhada"
        />

        <div className="tabular-nums mt-1.5 flex justify-between text-[11px] text-sky-200/60">
          <span>0.40 m</span>
          <span>0.80 m</span>
          <span>1.50 m</span>
        </div>

        <div className="mt-4">
          <span className="mb-2 block text-[12px] font-medium text-sky-100/90">
            Horário da caminhada
          </span>
          <div className="flex flex-wrap gap-1.5">
            {PERIOD_OPTIONS.map((opt) => {
              const active = settings.walkingPeriod === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateSettings({ walkingPeriod: opt.value })}
                  className={`flex-1 basis-[30%] rounded-xl border px-2 py-2 text-[11px] font-semibold transition active:scale-95 ${
                    active
                      ? 'border-cyan-300/60 bg-cyan-400/20 text-cyan-100'
                      : 'border-sky-300/[0.1] bg-[#041322]/45 text-sky-200/70 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>

          {settings.walkingPeriod === 'custom' && (
            <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-2xl border border-cyan-300/20 bg-[#041322]/55 p-2.5">
              <label className="flex flex-col gap-1">
                <span className="text-[10.5px] font-medium text-sky-200/70">Início</span>
                <select
                  value={settings.customStartMinute}
                  onChange={(e) => {
                    const start = Number(e.target.value)
                    const patch: Partial<AppSettings> = { customStartMinute: start }
                    if (settings.customEndMinute <= start) {
                      patch.customEndMinute = Math.min(1410, start + 60)
                    }
                    onUpdateSettings(patch)
                  }}
                  className="tabular-nums rounded-xl border border-sky-300/[0.14] bg-[#081F36] px-2.5 py-2 text-[13px] font-semibold text-white outline-none focus:border-cyan-300"
                >
                  {TIME_OPTIONS.filter((m) => m < 1410).map((m) => (
                    <option key={m} value={m} className="bg-[#081F36] text-white">
                      {minutesToTime(m)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[10.5px] font-medium text-sky-200/70">Fim</span>
                <select
                  value={settings.customEndMinute}
                  onChange={(e) => onUpdateSettings({ customEndMinute: Number(e.target.value) })}
                  className="tabular-nums rounded-xl border border-sky-300/[0.14] bg-[#081F36] px-2.5 py-2 text-[13px] font-semibold text-white outline-none focus:border-cyan-300"
                >
                  {TIME_OPTIONS.filter((m) => m > settings.customStartMinute).map((m) => (
                    <option key={m} value={m} className="bg-[#081F36] text-white">
                      {minutesToTime(m)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </div>

        <label className="mt-3.5 flex cursor-pointer items-center justify-between rounded-2xl border border-sky-300/[0.08] bg-[#041322]/45 px-3.5 py-2.5">
          <span className="text-[13px] font-medium text-sky-50">
            Mostrar linha de limite no gráfico
          </span>
          <input
            type="checkbox"
            checked={settings.showWalkingLine}
            onChange={(e) => onUpdateSettings({ showWalkingLine: e.target.checked })}
            className="h-4 w-4 accent-cyan-400"
          />
        </label>
      </section>

      {/* PWA Install Card */}
      <section className="rounded-3xl border border-sky-300/[0.12] bg-[#081F36]/85 p-4 backdrop-blur-md">
        <div className="mb-2 flex items-center gap-2">
          <Smartphone size={17} className="text-cyan-300" />
          <h2 className="text-[14px] font-semibold text-white">Instalar no celular</h2>
        </div>

        {isInstalled ? (
          <div className="flex items-center gap-2 rounded-2xl border border-teal-300/25 bg-teal-400/10 px-3 py-2.5 text-xs text-teal-200">
            <CheckCircle2 size={15} className="shrink-0 text-teal-300" />
            App já instalado na sua Tela de Início.
          </div>
        ) : canInstall ? (
          <button
            type="button"
            onClick={() => void triggerInstall()}
            className="mt-1 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-sky-400 px-4 py-2.5 text-sm font-semibold text-[#041322] shadow-[0_6px_20px_rgba(34,211,238,0.28)] transition active:scale-95"
          >
            <Download size={16} />
            Adicionar à Tela de Início
          </button>
        ) : isIOS ? (
          <p className="text-xs leading-relaxed text-sky-100/80">
            No Safari, toque em{' '}
            <span className="inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 font-medium text-white">
              <Share size={12} /> Compartilhar
            </span>{' '}
            e depois em <strong className="text-white">Adicionar à Tela de Início</strong>.
          </p>
        ) : (
          <p className="text-xs leading-relaxed text-sky-100/80">
            Abra o menu do navegador e escolha <strong className="text-white">Instalar app</strong>{' '}
            ou <strong className="text-white">Adicionar à tela inicial</strong> para usar sem
            internet na praia.
          </p>
        )}
      </section>

      {/* Info Footer */}
      <section className="rounded-3xl border border-sky-300/[0.09] bg-[#081F36]/55 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <img
            src="/icon-192.png"
            alt="Maré Maragogi"
            className="h-5 w-5 rounded-md object-cover"
          />
          Maré Maragogi
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-sky-200/65">
          Dados exatos de Maragogi-AL (Dezembro 2026 a Dezembro 2027) embutidos 100% offline. A
          altura em tempo real é calculada continuamente por interpolação cossenoidal no fuso de
          Alagoas (UTC-3).
        </p>
      </section>
    </div>
  )
}
