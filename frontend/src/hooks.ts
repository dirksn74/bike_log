import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from './api'

export interface Loadable<T> {
  data: T | null
  error: string | null
  loading: boolean
  reload: () => void
}

export function useApi<T>(path: string | null): Loadable<T> {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState<boolean>(!!path)
  const [tick, setTick] = useState(0)
  const seq = useRef(0)
  useEffect(() => {
    if (!path) return
    const mine = ++seq.current
    setLoading(true)
    api
      .get<T>(path)
      .then((d) => {
        if (mine === seq.current) {
          setData(d)
          setError(null)
        }
      })
      .catch((e: Error) => {
        if (mine === seq.current) setError(e.message)
      })
      .finally(() => {
        if (mine === seq.current) setLoading(false)
      })
  }, [path, tick])
  const reload = useCallback(() => setTick((t) => t + 1), [])
  return { data, error, loading, reload }
}

/** True on a phone-sized screen (the same 760 px break as the CSS). */
export function useIsPhone(): boolean {
  return useMedia('(max-width: 760px)')
}

/** True while the media query matches (e.g. '(max-width: 1024px)' for phones and tablets). */
export function useMedia(q: string): boolean {
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const on = () => setPhone(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [q])
  return phone
}
