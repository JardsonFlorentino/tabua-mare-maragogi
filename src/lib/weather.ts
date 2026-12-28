import { MARAGOGI_LAT, MARAGOGI_LNG } from './astronomy'

export type WeatherIconKind = 'sun' | 'partly-cloudy' | 'cloud' | 'rain' | 'storm'

export interface CurrentWeather {
  temp: number
  feelsLike: number
  humidity: number
  windSpeed: number
  weatherCode: number
  description: string
  icon: WeatherIconKind
}

export interface DailyWeather {
  dateISO: string
  tempMax: number
  tempMin: number
  rainProb: number
  uvMax: number
  windMax: number
  weatherCode: number
  description: string
  icon: WeatherIconKind
}

export interface WeatherPayload {
  fetchedAt: number
  current: CurrentWeather
  daily: DailyWeather[]
}

const CACHE_KEY = 'mare-maragogi-weather-v1'
const CACHE_TTL_MS = 30 * 60 * 1000 // 30 minutes

const OPEN_METEO_URL =
  `https://api.open-meteo.com/v1/forecast?latitude=${MARAGOGI_LAT}&longitude=${MARAGOGI_LNG}` +
  '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m' +
  '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,wind_speed_10m_max' +
  '&timezone=America%2FMaceio&forecast_days=14'

export function describeWmoCode(code: number): { description: string; icon: WeatherIconKind } {
  if (code === 0) return { description: 'Céu limpo', icon: 'sun' }
  if (code === 1) return { description: 'Poucas nuvens', icon: 'partly-cloudy' }
  if (code === 2) return { description: 'Parcialmente nublado', icon: 'partly-cloudy' }
  if (code === 3) return { description: 'Nublado', icon: 'cloud' }
  if (code === 45 || code === 48) return { description: 'Neblina', icon: 'cloud' }
  if ([51, 53, 55, 56, 57].includes(code)) return { description: 'Garoa leve', icon: 'rain' }
  if ([61, 63, 66, 80, 81].includes(code)) return { description: 'Chuva passageira', icon: 'rain' }
  if ([65, 67, 82].includes(code)) return { description: 'Chuva forte', icon: 'rain' }
  if ([95, 96, 99].includes(code)) return { description: 'Trovoadas', icon: 'storm' }
  return { description: 'Parcialmente nublado', icon: 'partly-cloudy' }
}

export function readWeatherCache(): WeatherPayload | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as WeatherPayload
    if (!parsed || typeof parsed.fetchedAt !== 'number' || !Array.isArray(parsed.daily)) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export async function fetchWeather(force = false): Promise<WeatherPayload | null> {
  const cached = readWeatherCache()
  if (!force && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached
  }

  try {
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 7000)
    const res = await fetch(OPEN_METEO_URL, { signal: controller.signal })
    window.clearTimeout(timer)
    if (!res.ok) return cached

    const json = await res.json()
    const curr = json.current
    const dailyRaw = json.daily
    if (!curr || !dailyRaw || !Array.isArray(dailyRaw.time)) return cached

    const currDesc = describeWmoCode(Number(curr.weather_code ?? 0))
    const daily: DailyWeather[] = dailyRaw.time.map((dateISO: string, i: number) => {
      const code = Number(dailyRaw.weather_code?.[i] ?? 0)
      const desc = describeWmoCode(code)
      return {
        dateISO,
        tempMax: Math.round(Number(dailyRaw.temperature_2m_max?.[i] ?? 0)),
        tempMin: Math.round(Number(dailyRaw.temperature_2m_min?.[i] ?? 0)),
        rainProb: Math.round(Number(dailyRaw.precipitation_probability_max?.[i] ?? 0)),
        uvMax: Math.round(Number(dailyRaw.uv_index_max?.[i] ?? 0)),
        windMax: Math.round(Number(dailyRaw.wind_speed_10m_max?.[i] ?? 0)),
        weatherCode: code,
        description: desc.description,
        icon: desc.icon,
      }
    })

    const payload: WeatherPayload = {
      fetchedAt: Date.now(),
      current: {
        temp: Math.round(Number(curr.temperature_2m ?? 0)),
        feelsLike: Math.round(Number(curr.apparent_temperature ?? 0)),
        humidity: Math.round(Number(curr.relative_humidity_2m ?? 0)),
        windSpeed: Math.round(Number(curr.wind_speed_10m ?? 0)),
        weatherCode: Number(curr.weather_code ?? 0),
        description: currDesc.description,
        icon: currDesc.icon,
      },
      daily,
    }

    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(payload))
    } catch {
      // ignore quota errors
    }

    return payload
  } catch {
    return cached
  }
}
