import { useCallback, useEffect, useState } from 'react'
import { fetchWeather, readWeatherCache, type WeatherPayload } from '../lib/weather'

export function useWeather() {
  const [weather, setWeather] = useState<WeatherPayload | null>(() => readWeatherCache())
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async (force = false) => {
    setLoading(true)
    const data = await fetchWeather(force)
    if (data) setWeather(data)
    setLoading(false)
  }, [])

  useEffect(() => {
    void refresh(false)
  }, [refresh])

  return { weather, loading, refresh }
}
