import { useEffect, useState } from 'react'
import { getMaragogiNow, type MaragogiNow } from '../lib/tideEngine'

export function useNowMaragogi(intervalMs = 15000): MaragogiNow {
  const [now, setNow] = useState<MaragogiNow>(() => getMaragogiNow())

  useEffect(() => {
    const update = () => setNow(getMaragogiNow())
    const id = window.setInterval(update, intervalMs)
    const onVisibility = () => {
      if (document.visibilityState === 'visible') update()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('focus', update)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('focus', update)
    }
  }, [intervalMs])

  return now
}
