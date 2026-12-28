interface MoonIconProps {
  /** SunCalc moon phase from 0 (new) through 0.5 (full) to 1 (new) */
  phase: number
  size?: number
}

export function MoonIcon({ phase, size = 34 }: MoonIconProps) {
  const r = 16
  const cx = 18
  const cy = 18
  const p = ((phase % 1) + 1) % 1

  // Build lit portion path mathematically using hemisphere + terminator ellipse
  let litPath = ''
  if (p < 0.015 || p > 0.985) {
    litPath = '' // New moon
  } else if (Math.abs(p - 0.5) < 0.015) {
    litPath = `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`
  } else {
    const waxing = p < 0.5
    // Angle of terminator: cos(2*pi*p) * r gives horizontal semi-axis of inner ellipse
    const rx = Math.abs(Math.cos(2 * Math.PI * p)) * r
    const outerSweep = waxing ? 1 : 0
    // Crescent vs gibbous flips inner ellipse sweep direction
    const isGibbous = waxing ? p > 0.25 : p < 0.75
    const innerSweep = waxing ? (isGibbous ? 1 : 0) : isGibbous ? 0 : 1

    litPath = [
      `M ${cx} ${cy - r}`,
      `A ${r} ${r} 0 0 ${outerSweep} ${cx} ${cy + r}`,
      `A ${rx.toFixed(2)} ${r} 0 0 ${innerSweep} ${cx} ${cy - r}`,
      'Z',
    ].join(' ')
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      role="img"
      aria-label="Fase da lua"
      className="shrink-0 drop-shadow-[0_0_8px_rgba(226,232,240,0.22)]"
    >
      <circle cx={cx} cy={cy} r={r} fill="#1E293B" stroke="rgba(148,163,184,0.35)" strokeWidth="1" />
      {litPath && <path d={litPath} fill="#F1F5F9" />}
    </svg>
  )
}
