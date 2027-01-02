import { useEffect, useMemo, useRef, useState } from 'react'
import {
  addDays,
  formatDayMonthPT,
  formatWeekdayPT,
  getDayEvents,
  getTideAtMinute,
  minutesToTime,
  sampleDayCurve,
} from '../lib/tideEngine'
import { getAstronomyForDate, type AstronomyInfo } from '../lib/astronomy'

interface TideChartProps {
  dateISO: string
  astronomy: AstronomyInfo
  isToday: boolean
  nowMinute: number
  walkingMaxHeight: number
  showWalkingLine: boolean
  canPrev: boolean
  canNext: boolean
  onChangeDay: (delta: -1 | 1) => void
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

const PAN_COMMIT_RATIO = 0.22
const PAN_FLICK_VELOCITY = 0.45 // px/ms

type GestureMode = 'idle' | 'mouse-pending' | 'touch-pending' | 'pan' | 'scrub' | 'scroll'

interface PanAnchor {
  clientX: number
  basePanViewX: number
  startTime: number
  lastClientX: number
  lastTime: number
  velocityPxPerMs: number
}

function xForMinute(minute: number): number {
  return PAD_LEFT + (Math.max(0, Math.min(1440, minute)) / 1440) * PLOT_W
}

function xForUnclampedMinute(minute: number): number {
  return PAD_LEFT + (minute / 1440) * PLOT_W
}

function yForHeight(height: number): number {
  const norm = (height - Y_MIN) / (Y_MAX - Y_MIN)
  return PAD_TOP + (1 - norm) * PLOT_H
}

function getAverageX(pointers: Map<number, { x: number; y: number }>): number {
  let sum = 0
  let count = 0
  pointers.forEach((p) => {
    sum += p.x
    count += 1
  })
  return count > 0 ? sum / count : 0
}

function formatWeekdayDate(dateISO: string): string {
  const weekday = formatWeekdayPT(dateISO).split('-')[0]
  return `${weekday} - ${formatDayMonthPT(dateISO)}`
}

export function TideChart({
  dateISO,
  astronomy,
  isToday,
  nowMinute,
  walkingMaxHeight,
  showWalkingLine,
  canPrev,
  canNext,
  onChangeDay,
}: TideChartProps) {
  const svgRef = useRef<SVGSVGElement | null>(null)
  const [scrubMinute, setScrubMinute] = useState<number | null>(null)
  const [panViewX, setPanViewX] = useState(0)
  const [isPanning, setIsPanning] = useState(false)
  const [isTransitioning, setIsTransitioning] = useState(false)

  const panViewXRef = useRef(0)
  const scrubMinuteRef = useRef<number | null>(null)
  const modeRef = useRef<GestureMode>('idle')
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map())
  const panAnchorRef = useRef<PanAnchor | null>(null)
  const startPointRef = useRef<{ x: number; y: number } | null>(null)
  const holdTimerRef = useRef<number | null>(null)
  const animTimerRef = useRef<number | null>(null)

  const setScrub = (value: number | null) => {
    scrubMinuteRef.current = value
    setScrubMinute(value)
  }

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
  }

  const clearAnimTimer = () => {
    if (animTimerRef.current !== null) {
      window.clearTimeout(animTimerRef.current)
      animTimerRef.current = null
    }
  }

  useEffect(() => {
    if (scrubMinute === null) return
    const handleOutsidePointerDown = (e: PointerEvent) => {
      if (svgRef.current && !svgRef.current.contains(e.target as Node)) {
        scrubMinuteRef.current = null
        setScrubMinute(null)
      }
    }
    document.addEventListener('pointerdown', handleOutsidePointerDown)
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown)
  }, [scrubMinute])

  useEffect(() => {
    return () => {
      clearHoldTimer()
      clearAnimTimer()
    }
  }, [])

  const prevDateISO = useMemo(() => addDays(dateISO, -1), [dateISO])
  const nextDateISO = useMemo(() => addDays(dateISO, 1), [dateISO])

  const combinedSamples = useMemo(() => {
    const out: Array<{ minute: number; height: number }> = []
    if (canPrev) {
      const prev = sampleDayCurve(prevDateISO, 10)
      for (let i = 0; i < prev.length - 1; i++) {
        out.push({ minute: prev[i].minute - 1440, height: prev[i].height })
      }
    }
    const curr = sampleDayCurve(dateISO, 10)
    for (let i = 0; i < curr.length; i++) {
      out.push(curr[i])
    }
    if (canNext) {
      const next = sampleDayCurve(nextDateISO, 10)
      for (let i = 1; i < next.length; i++) {
        out.push({ minute: next[i].minute + 1440, height: next[i].height })
      }
    }
    return out
  }, [dateISO, prevDateISO, nextDateISO, canPrev, canNext])

  const allEvents = useMemo(() => {
    const list: Array<{
      key: string
      minute: number
      height: number
      type: 'alta' | 'baixa'
    }> = []
    if (canPrev) {
      for (const ev of getDayEvents(prevDateISO)) {
        list.push({
          key: `-1-${ev.time}-${ev.type}`,
          minute: ev.minutes - 1440,
          height: ev.height,
          type: ev.type,
        })
      }
    }
    for (const ev of getDayEvents(dateISO)) {
      list.push({
        key: `0-${ev.time}-${ev.type}`,
        minute: ev.minutes,
        height: ev.height,
        type: ev.type,
      })
    }
    if (canNext) {
      for (const ev of getDayEvents(nextDateISO)) {
        list.push({
          key: `1-${ev.time}-${ev.type}`,
          minute: ev.minutes + 1440,
          height: ev.height,
          type: ev.type,
        })
      }
    }
    return list
  }, [dateISO, prevDateISO, nextDateISO, canPrev, canNext])

  const prevAstro = useMemo(
    () => (canPrev ? getAstronomyForDate(prevDateISO) : null),
    [canPrev, prevDateISO]
  )
  const nextAstro = useMemo(
    () => (canNext ? getAstronomyForDate(nextDateISO) : null),
    [canNext, nextDateISO]
  )

  const curvePath = useMemo(() => {
    if (combinedSamples.length === 0) return ''
    return combinedSamples
      .map((pt, i) => {
        const x = xForUnclampedMinute(pt.minute).toFixed(1)
        const y = yForHeight(pt.height).toFixed(1)
        return `${i === 0 ? 'M' : 'L'} ${x} ${y}`
      })
      .join(' ')
  }, [combinedSamples])

  const areaPath = useMemo(() => {
    if (!curvePath || combinedSamples.length === 0) return ''
    const baseY = (PAD_TOP + PLOT_H).toFixed(1)
    const firstX = xForUnclampedMinute(combinedSamples[0].minute).toFixed(1)
    const lastX = xForUnclampedMinute(combinedSamples[combinedSamples.length - 1].minute).toFixed(1)
    return `${curvePath} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`
  }, [curvePath, combinedSamples])

  const walkingY = yForHeight(walkingMaxHeight)

  const activeMinute = scrubMinute !== null ? scrubMinute : isToday ? nowMinute : null
  const activeState = useMemo(
    () => (activeMinute !== null ? getTideAtMinute(dateISO, activeMinute) : null),
    [dateISO, activeMinute]
  )
  const isScrubbing = scrubMinute !== null

  const minuteFromClientX = (clientX: number): number | null => {
    const svg = svgRef.current
    if (!svg) return null
    const rect = svg.getBoundingClientRect()
    if (rect.width <= 0) return null
    const relX = ((clientX - rect.left) / rect.width) * VIEW_W
    const ratio = Math.max(0, Math.min(1, (relX - PAD_LEFT) / PLOT_W))
    const minute = Math.round((ratio * 1440) / 5) * 5
    return Math.max(0, Math.min(1439, minute))
  }

  const updateFromClientX = (clientX: number) => {
    const minute = minuteFromClientX(clientX)
    if (minute !== null) setScrub(minute)
  }

  const pxToViewX = (dxPx: number): number => {
    const svg = svgRef.current
    if (!svg) return 0
    const rect = svg.getBoundingClientRect()
    if (rect.width <= 0) return 0
    return (dxPx / rect.width) * VIEW_W
  }

  const applyPanOffset = (rawViewX: number): number => {
    let adjusted = rawViewX
    if ((adjusted > 0 && !canPrev) || (adjusted < 0 && !canNext)) {
      adjusted *= 0.22
    }
    return Math.max(-PLOT_W, Math.min(PLOT_W, adjusted))
  }

  const updatePanFromClientX = (clientX: number) => {
    const anchor = panAnchorRef.current
    if (!anchor) return
    const now = performance.now()
    const dt = now - anchor.lastTime
    if (dt > 0) {
      const instVelocity = (clientX - anchor.lastClientX) / dt
      anchor.velocityPxPerMs = anchor.velocityPxPerMs * 0.4 + instVelocity * 0.6
      anchor.lastClientX = clientX
      anchor.lastTime = now
    }
    const nextViewX = applyPanOffset(anchor.basePanViewX + pxToViewX(clientX - anchor.clientX))
    panViewXRef.current = nextViewX
    setPanViewX(nextViewX)
  }

  const startPanAt = (clientX: number) => {
    const now = performance.now()
    modeRef.current = 'pan'
    setIsPanning(true)
    setIsTransitioning(false)
    setScrub(null)
    panAnchorRef.current = {
      clientX,
      basePanViewX: panViewXRef.current,
      startTime: now,
      lastClientX: clientX,
      lastTime: now,
      velocityPxPerMs: 0,
    }
  }

  const finishPan = (currentPanViewX: number, velocityPxPerMs: number) => {
    clearAnimTimer()
    const threshold = PLOT_W * PAN_COMMIT_RATIO
    const isFlick =
      Math.abs(velocityPxPerMs) >= PAN_FLICK_VELOCITY && Math.abs(currentPanViewX) >= 24
    const commitNext =
      canNext &&
      currentPanViewX < 0 &&
      (Math.abs(currentPanViewX) >= threshold || (isFlick && velocityPxPerMs < 0))
    const commitPrev =
      canPrev &&
      currentPanViewX > 0 &&
      (Math.abs(currentPanViewX) >= threshold || (isFlick && velocityPxPerMs > 0))

    setIsPanning(false)
    setIsTransitioning(true)
    panAnchorRef.current = null

    if (commitNext) {
      panViewXRef.current = -PLOT_W
      setPanViewX(-PLOT_W)
      animTimerRef.current = window.setTimeout(() => {
        animTimerRef.current = null
        setIsTransitioning(false)
        panViewXRef.current = 0
        setPanViewX(0)
        onChangeDay(1)
      }, 180)
    } else if (commitPrev) {
      panViewXRef.current = PLOT_W
      setPanViewX(PLOT_W)
      animTimerRef.current = window.setTimeout(() => {
        animTimerRef.current = null
        setIsTransitioning(false)
        panViewXRef.current = 0
        setPanViewX(0)
        onChangeDay(-1)
      }, 180)
    } else {
      panViewXRef.current = 0
      setPanViewX(0)
      animTimerRef.current = window.setTimeout(() => {
        animTimerRef.current = null
        setIsTransitioning(false)
      }, 200)
    }
  }

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType !== 'touch') {
      if (e.button !== 0) return
      clearAnimTimer()
      modeRef.current = 'mouse-pending'
      startPointRef.current = { x: e.clientX, y: e.clientY }
      e.currentTarget.setPointerCapture(e.pointerId)
      return
    }

    // Touch handling (1-finger or 2-finger)
    clearAnimTimer()
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    if (activePointersRef.current.size >= 2) {
      clearHoldTimer()
      const avgX = getAverageX(activePointersRef.current)
      startPanAt(avgX)
      return
    }

    modeRef.current = 'touch-pending'
    startPointRef.current = { x: e.clientX, y: e.clientY }
    const downX = e.clientX
    clearHoldTimer()
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null
      if (modeRef.current === 'touch-pending' && activePointersRef.current.size === 1) {
        modeRef.current = 'scrub'
        updateFromClientX(downX)
      }
    }, 220)
  }

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType !== 'touch') {
      if (e.buttons === 0 && modeRef.current === 'idle') {
        updateFromClientX(e.clientX)
        return
      }
      if (modeRef.current === 'mouse-pending' && startPointRef.current) {
        const dx = e.clientX - startPointRef.current.x
        if (Math.abs(dx) > 6) {
          startPanAt(startPointRef.current.x)
          updatePanFromClientX(e.clientX)
        }
        return
      }
      if (modeRef.current === 'pan') {
        updatePanFromClientX(e.clientX)
      }
      return
    }

    // Touch move
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    }

    if (modeRef.current === 'touch-pending' && startPointRef.current) {
      const dx = e.clientX - startPointRef.current.x
      const dy = e.clientY - startPointRef.current.y
      if (Math.hypot(dx, dy) > 8) {
        clearHoldTimer()
      }
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        startPanAt(e.clientX)
      } else if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
        modeRef.current = 'scroll'
      }
      return
    }

    if (modeRef.current === 'scrub') {
      updateFromClientX(e.clientX)
      return
    }

    if (modeRef.current === 'pan') {
      const refX =
        activePointersRef.current.size >= 2
          ? getAverageX(activePointersRef.current)
          : e.clientX
      updatePanFromClientX(refX)
    }
  }

  const handlePointerEnd = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType !== 'touch') {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId)
      }
      if (modeRef.current === 'pan') {
        const velocity = panAnchorRef.current?.velocityPxPerMs ?? 0
        finishPan(panViewXRef.current, velocity)
      } else if (modeRef.current === 'mouse-pending') {
        updateFromClientX(e.clientX)
      }
      modeRef.current = 'idle'
      startPointRef.current = null
      return
    }

    // Touch end / cancel
    activePointersRef.current.delete(e.pointerId)
    clearHoldTimer()

    if (activePointersRef.current.size >= 1 && modeRef.current === 'pan') {
      const remainingX = getAverageX(activePointersRef.current)
      startPanAt(remainingX)
      return
    }

    if (activePointersRef.current.size === 0) {
      if (modeRef.current === 'pan') {
        const velocity = panAnchorRef.current?.velocityPxPerMs ?? 0
        finishPan(panViewXRef.current, velocity)
      } else if (modeRef.current === 'touch-pending' && e.type === 'pointerup') {
        const tappedMinute = minuteFromClientX(e.clientX)
        if (tappedMinute !== null) {
          const prev = scrubMinuteRef.current
          if (prev !== null && Math.abs(tappedMinute - prev) <= 15) {
            setScrub(null)
          } else {
            setScrub(tappedMinute)
          }
        }
      } else if (modeRef.current === 'scrub') {
        setScrub(null)
      }
      modeRef.current = 'idle'
      startPointRef.current = null
    }
  }

  const handlePointerLeave = () => {
    if (modeRef.current === 'idle') {
      setScrub(null)
    }
  }

  const isShifted = Math.abs(panViewX) > 4
  const showDayPreview = Math.abs(panViewX) > 10
  const previewDraggingLeft = panViewX < 0
  const previewHasTarget = previewDraggingLeft ? canNext : canPrev
  const previewWillCommit = previewHasTarget && Math.abs(panViewX) >= PLOT_W * PAN_COMMIT_RATIO
  const previewText = previewDraggingLeft
    ? canNext
      ? `${formatWeekdayDate(nextDateISO)} →`
      : 'Fim do período'
    : canPrev
      ? `← ${formatWeekdayDate(prevDateISO)}`
      : 'Início do período'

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

  const slideStyle = {
    transform: `translateX(${panViewX}px)`,
    transition: isTransitioning ? 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
  }

  const dayOffsets: Array<{ offset: -1 | 0 | 1; astro: AstronomyInfo | null }> = [
    { offset: -1, astro: prevAstro },
    { offset: 0, astro: astronomy },
    { offset: 1, astro: nextAstro },
  ]

  return (
    <div className="relative select-none overflow-hidden rounded-3xl border border-sky-300/[0.14] bg-[#06182B]/90 shadow-[0_18px_42px_rgba(2,10,20,0.52)] backdrop-blur-md">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className={`block h-auto w-full ${
          isPanning || isScrubbing ? 'touch-none' : 'touch-pan-y'
        } ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerLeave={handlePointerLeave}
        role="img"
        aria-label="Gráfico interativo da maré do dia"
      >
        <defs>
          <clipPath id="tidePlotClip">
            <rect x={PAD_LEFT} y={PAD_TOP} width={PLOT_W} height={PLOT_H} />
          </clipPath>
          <clipPath id="tideAxisClip">
            <rect x={PAD_LEFT} y={PAD_TOP + PLOT_H} width={PLOT_W} height={PAD_BOTTOM} />
          </clipPath>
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
          </>
        )}

        {/* Horizontal grid lines */}
        {Y_TICKS.map((tick) => {
          const y = yForHeight(tick)
          return (
            <line
              key={tick}
              x1={PAD_LEFT}
              y1={y}
              x2={PAD_LEFT + PLOT_W}
              y2={y}
              stroke="rgba(125, 211, 252, 0.13)"
              strokeWidth="0.8"
            />
          )
        })}

        {/* Sliding 3-day curve, midnight dividers & peak/trough markers */}
        <g clipPath="url(#tidePlotClip)">
          <g style={slideStyle}>
            <path d={areaPath} fill="url(#tideFillGrad)" />
            <path
              d={curvePath}
              fill="none"
              stroke="url(#tideStrokeGrad)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {panViewX !== 0 && (
              <>
                <line
                  x1={PAD_LEFT}
                  y1={PAD_TOP}
                  x2={PAD_LEFT}
                  y2={PAD_TOP + PLOT_H}
                  stroke="rgba(125, 211, 252, 0.35)"
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                />
                <line
                  x1={PAD_LEFT + PLOT_W}
                  y1={PAD_TOP}
                  x2={PAD_LEFT + PLOT_W}
                  y2={PAD_TOP + PLOT_H}
                  stroke="rgba(125, 211, 252, 0.35)"
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                />
              </>
            )}

            {allEvents.map((ev) => {
              const cx = xForUnclampedMinute(ev.minute)
              const cy = yForHeight(ev.height)
              const dotColor = ev.type === 'baixa' ? '#2DD4BF' : '#38BDF8'
              return (
                <circle
                  key={ev.key}
                  cx={cx}
                  cy={cy}
                  r="3.4"
                  fill={dotColor}
                  stroke="#041322"
                  strokeWidth="1.4"
                />
              )
            })}
          </g>
        </g>

        {/* Y-axis labels & walking limit label rendered above curve with crisp halo */}
        {Y_TICKS.map((tick) => (
          <text
            key={`lbl-${tick}`}
            x={PAD_LEFT + 7}
            y={yForHeight(tick) - 3.5}
            fill="rgba(186, 230, 253, 0.8)"
            fontSize="10.5"
            fontWeight="500"
            stroke="#06182B"
            strokeWidth="3"
            paintOrder="stroke"
            strokeLinejoin="round"
            className="tabular-nums"
          >
            {tick.toFixed(1)} m
          </text>
        ))}

        {showWalkingLine && walkingY < PAD_TOP + PLOT_H && (
          <text
            x={VIEW_W - 10}
            y={walkingY - 4}
            textAnchor="end"
            fill="#5EEAD4"
            fillOpacity="0.95"
            fontSize="9.5"
            fontWeight="600"
            stroke="#06182B"
            strokeWidth="3"
            paintOrder="stroke"
            strokeLinejoin="round"
            className="tabular-nums"
          >
            Limite {walkingMaxHeight.toFixed(2)} m
          </text>
        )}

        {/* Day preview pill while panning horizontally */}
        {showDayPreview && (
          <g>
            <rect
              x={VIEW_W / 2 - 93}
              y={6}
              width={186}
              height={26}
              rx="13"
              fill="#061A2E"
              stroke={previewWillCommit ? '#22D3EE' : 'rgba(125, 211, 252, 0.45)'}
              strokeWidth="1.3"
            />
            <text
              x={VIEW_W / 2}
              y={23.5}
              textAnchor="middle"
              fill={previewWillCommit ? '#67E8F9' : 'rgba(186, 230, 253, 0.9)'}
              fontSize="12"
              fontWeight="700"
              className="tabular-nums"
            >
              {previewText}
            </text>
          </g>
        )}

        {/* Live (amber-gold) / Scrub (turquoise) vertical marker & dark-glass pill */}
        {!isShifted && activeMinute !== null && activeState && (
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
        <g clipPath="url(#tideAxisClip)">
          <g style={slideStyle}>
            {dayOffsets.map(({ offset, astro }) => {
              if (!astro) return null
              const sunriseX = xForUnclampedMinute(offset * 1440 + astro.sunriseMinutes)
              const sunsetX = xForUnclampedMinute(offset * 1440 + astro.sunsetMinutes)
              return (
                <rect
                  key={`sun-${offset}`}
                  x={sunriseX}
                  y={VIEW_H - 3.5}
                  width={Math.max(0, sunsetX - sunriseX)}
                  height="3.5"
                  rx="1.75"
                  fill="rgba(56, 189, 248, 0.42)"
                />
              )
            })}

            {[-1, 0, 1].flatMap((offset) => {
              if (offset === -1 && !canPrev) return []
              if (offset === 1 && !canNext) return []
              return X_TICKS.map((hour) => (
                <text
                  key={`${offset}-${hour}`}
                  x={xForUnclampedMinute(offset * 1440 + hour * 60)}
                  y={PAD_TOP + PLOT_H + 16}
                  textAnchor="middle"
                  fill="rgba(186, 230, 253, 0.68)"
                  fontSize="11"
                  fontWeight="500"
                  className="tabular-nums"
                >
                  {hour}
                </text>
              ))
            })}
          </g>
        </g>
      </svg>

      <div className="flex items-center justify-center border-t border-sky-300/[0.08] bg-[#051526] px-3 py-1.5 text-[10.5px] text-sky-200/50">
        Arraste o gráfico p/ mudar o dia • Passe ou segure p/ ver a hora
      </div>
    </div>
  )
}
