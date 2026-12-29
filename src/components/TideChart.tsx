import { useMemo, useRef, useState } from 'react'
import { Moon, Sunrise, Sunset } from 'lucide-react'
import {
  getDayEvents,
  getTideAtMinute,
  minutesToTime,
  sampleDayCurve,
} from '../lib/tideEngine'
import type { AstronomyInfo } from '../lib/astronomy'

interface TideChartProps {
  dateISO: string
  astronomy: AstronomyInfo
  isToday: boolean
  nowMinute: number
  walkingMaxHeight: number
  showWalkingLine: boolean
}

const VIEW_W = 400
const VIEW_H = 292
const PAD_LEFT = 4
const PAD_RIGHT = 4
const PAD_TOP = 38
const PAD_BOTTOM = 26
const PLOT_W = VIEW_W - PAD_LEFT - PAD_RIGHT
const PLOT_H = VIEW_H - PAD_TOP - PAD_BOTTOM

const Y_MIN = -0.2
const Y_MAX = 2.4
const Y_TICKS = [0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4]
const X_TICKS = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22]

function xForMinute(minute: number): number {
  return PAD_LEFT + (Math.max(0, Math.min(1440, minute)) / 1440) * PLOT_W
}

function yForHeight(height: number): number {
  const norm = (height - Y_MIN) / (Y_MAX - Y_MIN)
  return PAD_TOP + (1 - norm) * PLOT_H
}

export function TideChart({
  dateISO,
  astronomy,
  isToday,
  nowMinute,
  walkingMaxHeight,
  showWalkingLine,
}: TideChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null)
  const [scrubMinute, setScrubMinute] = useState<number | null>(null)

  const samples = useMemo(() => sampleDayCurve(dateISO, 10), [dateISO])
  const events = useMemo(() => getDayEvents(dateISO), [dateISO])

  const curvePath = useMemo(() => {
    if (samples.length === 0) return ''
    return samples
      .map((pt, i) => {
        const x = xForMinute(pt.minute).toFixed(1)
        const y = yForHeight(pt.height).toFixed(1)
        return `${i === 0 ? 'M' : 'L'} ${x} ${y}`
      })
      .join(' ')
  }, [samples])

  const areaPath = useMemo(() => {
    if (!curvePath) return ''
    const baseY = (PAD_TOP + PLOT_H).toFixed(1)
    return `${curvePath} L ${(PAD_LEFT + PLOT_W).toFixed(1)} ${baseY} L ${PAD_LEFT.toFixed(1)} ${baseY} Z`
  }, [curvePath])

  const sunriseX = xForMinute(astronomy.sunriseMinutes)
  const sunsetX = xForMinute(astronomy.sunsetMinutes)
  const walkingY = yForHeight(walkingMaxHeight)

  const activeMinute = scrubMinute !== null ? scrubMinute : isToday ? nowMinute : null
  const activeState = useMemo(
    () => (activeMinute !== null ? getTideAtMinute(dateISO, activeMinute) : null),
    [dateISO, activeMinute]
  )
  const isScrubbing = scrubMinute !== null

  const updateFromClientX = (clientX: number) => {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    if (rect.width <= 0) return
    const relX = ((clientX - rect.left) / rect.width) * VIEW_W
    const ratio = Math.max(0, Math.min(1, (relX - PAD_LEFT) / PLOT_W))
    const minute = Math.round((ratio * 1440) / 5) * 5
    setScrubMinute(Math.max(0, Math.min(1439, minute)))
  }

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    updateFromClientX(e.clientX)
  }

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.buttons === 0 && e.pointerType === 'mouse') return
    if (scrubMinute !== null) updateFromClientX(e.clientX)
  }

  const handlePointerEnd = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    setScrubMinute(null)
  }

  const indicatorX = activeMinute !== null ? xForMinute(activeMinute) : 0
  const indicatorY = activeState ? yForHeight(activeState.height) : 0
  const pillW = isScrubbing ? 122 : 94
  const pillH = 26
  const pillX = Math.max(6, Math.min(VIEW_W - pillW - 6, indicatorX - pillW / 2))
  const pillY = 6
  const notchX = Math.max(pillX + 10, Math.min(pillX + pillW - 10, indicatorX))
  const trendArrow =
    activeState?.trend === 'rising' ? ' ↑' : activeState?.trend === 'falling' ? ' ↓' : ''

  const markerColor = isScrubbing ? '#22D3EE' : '#FBBF24'
  const markerText = isScrubbing ? '#67E8F9' : '#FDE68A'

  return (
    <div className="relative select-none overflow-hidden rounded-3xl border border-sky-300/[0.14] bg-[#06182B]/90 shadow-[0_18px_42px_rgba(2,10,20,0.52)] backdrop-blur-md">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="block h-auto w-full touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerLeave={() => setScrubMinute(null)}
        role="img"
        aria-label="Gráfico interativo da maré do dia"
      >
        <defs>
          <linearGradient id="tideStrokeGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="50%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
          <linearGradient id="tideFillGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.34" />
            <stop offset="55%" stopColor="#0EA5E9" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#041322" stopOpacity="0.02" />
          </linearGradient>
          <filter id="liveGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Clean uniform ocean chart base */}
        <rect x={PAD_LEFT} y={PAD_TOP} width={PLOT_W} height={PLOT_H} fill="#06182B" />

        {/* Subtle seafoam walking threshold zone */}
        {showWalkingLine && walkingY < PAD_TOP + PLOT_H && (
          <>
            <rect
              x={PAD_LEFT}
              y={Math.max(PAD_TOP, walkingY)}
              width={PLOT_W}
              height={Math.max(0, PAD_TOP + PLOT_H - Math.max(PAD_TOP, walkingY))}
              fill="#2DD4BF"
              fillOpacity="0.065"
            />
            <line
              x1={PAD_LEFT}
              y1={walkingY}
              x2={PAD_LEFT + PLOT_W}
              y2={walkingY}
              stroke="#2DD4BF"
              strokeWidth="1.1"
              strokeDasharray="4 4"
              strokeOpacity="0.62"
            />
            <text
              x={VIEW_W - 10}
              y={walkingY - 4}
              textAnchor="end"
              fill="#5EEAD4"
              fillOpacity="0.9"
              fontSize="9.5"
              fontWeight="600"
              className="tabular-nums"
            >
              Limite {walkingMaxHeight.toFixed(2)} m
            </text>
          </>
        )}

        {/* Horizontal grid lines + labels */}
        {Y_TICKS.map((tick) => {
          const y = yForHeight(tick)
          return (
            <g key={tick}>
              <line
                x1={PAD_LEFT}
                y1={y}
                x2={PAD_LEFT + PLOT_W}
                y2={y}
                stroke="rgba(125, 211, 252, 0.13)"
                strokeWidth="0.8"
              />
              <text
                x={PAD_LEFT + 7}
                y={y - 3.5}
                fill="rgba(186, 230, 253, 0.72)"
                fontSize="10.5"
                fontWeight="500"
                className="tabular-nums"
              >
                {tick.toFixed(1)} m
              </text>
            </g>
          )
        })}

        {/* Area & luminous turquoise curve */}
        <path d={areaPath} fill="url(#tideFillGrad)" />
        <path
          d={curvePath}
          fill="none"
          stroke="url(#tideStrokeGrad)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Peak/trough markers */}
        {events.map((ev) => {
          const cx = xForMinute(ev.minutes)
          const cy = yForHeight(ev.height)
          const dotColor = ev.type === 'baixa' ? '#2DD4BF' : '#38BDF8'
          return (
            <circle
              key={`${ev.time}-${ev.type}`}
              cx={cx}
              cy={cy}
              r="3.4"
              fill={dotColor}
              stroke="#041322"
              strokeWidth="1.4"
            />
          )
        })}

        {/* Live (amber-gold) / Scrub (turquoise) vertical marker & dark-glass pill */}
        {activeMinute !== null && activeState && (
          <g>
            <line
              x1={indicatorX}
              y1={pillY + pillH + 1}
              x2={indicatorX}
              y2={PAD_TOP + PLOT_H}
              stroke={markerColor}
              strokeWidth="1.8"
              strokeOpacity="0.9"
            />
            <circle
              cx={indicatorX}
              cy={indicatorY}
              r="5.5"
              fill={markerColor}
              stroke="#041322"
              strokeWidth="2"
              filter="url(#liveGlow)"
            />
            <polygon
              points={`${notchX - 5},${pillY + pillH - 1} ${notchX + 5},${pillY + pillH - 1} ${notchX},${pillY + pillH + 5}`}
              fill="#061A2E"
              stroke={markerColor}
              strokeWidth="1"
              strokeOpacity="0.6"
            />
            <rect
              x={pillX}
              y={pillY}
              width={pillW}
              height={pillH}
              rx="13"
              fill="#061A2E"
              stroke={markerColor}
              strokeWidth="1.2"
              strokeOpacity="0.72"
            />
            <text
              x={pillX + pillW / 2}
              y={pillY + 17.5}
              textAnchor="middle"
              fill={markerText}
              fontSize="12"
              fontWeight="700"
              className="tabular-nums"
            >
              {isScrubbing
                ? `${minutesToTime(activeMinute)} • ${activeState.height.toFixed(2)}m${trendArrow}`
                : `${activeState.height.toFixed(2)} m${trendArrow}`}
            </text>
          </g>
        )}

        {/* Bottom hour axis */}
        <rect x="0" y={PAD_TOP + PLOT_H} width={VIEW_W} height={PAD_BOTTOM} fill="#051526" />
        <rect
          x={sunriseX}
          y={VIEW_H - 3.5}
          width={Math.max(0, sunsetX - sunriseX)}
          height="3.5"
          rx="1.75"
          fill="rgba(56, 189, 248, 0.42)"
        />

        {X_TICKS.map((hour) => (
          <text
            key={hour}
            x={xForMinute(hour * 60)}
            y={PAD_TOP + PLOT_H + 16}
            textAnchor="middle"
            fill="rgba(186, 230, 253, 0.68)"
            fontSize="11"
            fontWeight="500"
            className="tabular-nums"
          >
            {hour}
          </text>
        ))}
      </svg>

      {/* Clean 3-column astronomical footer bar */}
      <div className="border-t border-sky-300/[0.1] bg-[#051526]">
        {isScrubbing ? (
          <div className="py-2.5 text-center text-[11px] font-medium text-cyan-200">
            Solte para voltar ao horário atual
          </div>
        ) : (
          <div className="grid grid-cols-3 divide-x divide-sky-300/[0.08] py-2">
            <div className="flex flex-col items-center gap-0.5 px-1">
              <span className="inline-flex items-center gap-1 text-[10px] text-sky-200/65">
                <Sunrise size={12} className="text-amber-300" />
                Nascer do sol
              </span>
              <span className="tabular-nums text-[12px] font-semibold text-white">
                {astronomy.sunriseLabel}
              </span>
            </div>

            <div className="flex flex-col items-center gap-0.5 px-1">
              <span className="inline-flex items-center gap-1 text-[10px] text-sky-200/65">
                <Sunset size={12} className="text-orange-300" />
                Pôr do sol
              </span>
              <span className="tabular-nums text-[12px] font-semibold text-white">
                {astronomy.sunsetLabel}
              </span>
            </div>

            <div className="flex flex-col items-center gap-0.5 px-1">
              <span className="inline-flex items-center gap-1 text-[10px] text-sky-200/65">
                <Moon size={12} className="text-sky-300" />
                Lua aparece
              </span>
              <span className="tabular-nums text-[12px] font-semibold text-white">
                {astronomy.moonriseLabel ?? '—'}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
