import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchWeather, readWeatherCache, type WeatherPayload } from '../lib/weather'

export function useWeather() {
  const [weather, setWeather] = useState<WeatherPayload | null>(() => readWeatherCache())
  const [loading, setLoading] = useState(false)
  const [refreshError, setRefreshError] = useState<string | null>(null)
  const lastFetchedAtRef = useRef<number>(weather?.fetchedAt ?? 0)

  const refresh = useCallback(async (force = false) => {
    const prevFetchedAt = lastFetchedAtRef.current
    setLoading(true)
    setRefreshError(null)
    const data = await fetchWeather(force)
    if (data) {
      setWeather(data)
      lastFetchedAtRef.current = data.fetchedAt
    }
    if (force && (!data || data.fetchedAt === prevFetchedAt)) {
      setRefreshError(
        data
          ? 'Sem conexão — exibindo último clima salvo.'
          : 'Sem conexão para atualizar o clima.'
      )
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    let cancelled = false
    void fetchWeather(false).then((data) => {
      if (cancelled || !data) return
      setWeather(data)
      lastFetchedAtRef.current = data.fetchedAt
    })
    return () => {
      cancelled = true
    }
  }, [])

  return { weather, loading, refreshError, refresh }
}
