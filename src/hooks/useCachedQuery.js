import { useCallback, useEffect, useRef, useState } from 'react'
import { readCache, writeCache } from '../lib/offlineCache'

const DEFAULT_TIMEOUT_MS = 10000

function withTimeout(promise, ms) {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Request timed out.')), ms)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

function friendlyError(err) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return 'You are offline, and this information has not been saved on this device yet.'
  }
  return err?.message || 'Could not load this information.'
}

// fetcher must return the data, and throw if the query fails.
//
// Returns:
//   data      the information to show (fresh, or saved if offline)
//   loading   true while a load is running
//   error     a message, only when there is nothing saved to show
//   savedAt   a timestamp when the data came from the device, otherwise null
export function useCachedQuery({ key, fetcher, enabled = true, timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(Boolean(enabled && key))
  const [error, setError] = useState('')
  const [savedAt, setSavedAt] = useState(null)

  const requestId = useRef(0)
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  const load = useCallback(async () => {
    if (!enabled || !key) {
      setLoading(false)
      return
    }
    const id = ++requestId.current
    setLoading(true)
    setError('')

    // Show what is saved for this key straight away. Never keep data from a different key.
    const cached = await readCache(key)
    if (id !== requestId.current) return
    if (cached) {
      setData(cached.value)
      setSavedAt(cached.savedAt)
    } else {
      setData(null)
      setSavedAt(null)
    }

    try {
      const fresh = await withTimeout(fetcherRef.current(), timeoutMs)
      if (id !== requestId.current) return
      setData(fresh)
      setSavedAt(null)
      writeCache(key, fresh)
    } catch (err) {
      if (id !== requestId.current) return
      if (!cached) setError(friendlyError(err))
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }, [key, enabled, timeoutMs])

  useEffect(() => {
    load()
  }, [load])

  return { data, loading, error, savedAt, reload: load }
}