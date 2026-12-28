import { Cloud, CloudLightning, CloudRain, CloudSun, Sun } from 'lucide-react'
import type { WeatherIconKind } from '../lib/weather'

interface WeatherGlyphProps {
  kind: WeatherIconKind
  size?: number
  className?: string
}

export function WeatherGlyph({ kind, size = 24, className = '' }: WeatherGlyphProps) {
  switch (kind) {
    case 'sun':
      return <Sun size={size} className={`text-amber-300 ${className}`} strokeWidth={1.9} />
    case 'partly-cloudy':
      return <CloudSun size={size} className={`text-amber-200 ${className}`} strokeWidth={1.8} />
    case 'cloud':
      return <Cloud size={size} className={`text-slate-300 ${className}`} strokeWidth={1.8} />
    case 'rain':
      return <CloudRain size={size} className={`text-sky-300 ${className}`} strokeWidth={1.8} />
    case 'storm':
      return <CloudLightning size={size} className={`text-yellow-300 ${className}`} strokeWidth={1.8} />
  }
}
