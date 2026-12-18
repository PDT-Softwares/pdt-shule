import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Turns a raw network failure into a message the screens can show
async function friendlyFetch(input, init) {
  try {
    return await fetch(input, init)
  } catch {
    const offline = typeof navigator !== 'undefined' && !navigator.onLine
    throw new Error(
      offline
        ? 'You are offline. Connect to the internet to continue.'
        : 'Could not reach the server. Check your connection and try again.'
    )
  }
}

export const supabase = createClient(url, anonKey, {
  global: { fetch: friendlyFetch },
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: 'pdt-shule-auth',
    storage: window.localStorage,
  },
})