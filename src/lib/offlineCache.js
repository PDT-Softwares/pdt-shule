// Saves school data on the device using IndexedDB, which holds far more than localStorage.
const DB_NAME = 'pdt-shule-offline'
const STORE = 'kv'
let dbPromise = null

function openDb() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => req.result.createObjectStore(STORE)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => {
        dbPromise = null
        reject(req.error)
      }
    })
  }
  return dbPromise
}

// Runs one operation inside a transaction and resolves with its result
function run(mode, action) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        if (!db) return resolve(null)
        const tx = db.transaction(STORE, mode)
        const req = action(tx.objectStore(STORE))
        tx.oncomplete = () => resolve(req ? req.result : null)
        tx.onerror = () => reject(tx.error)
        tx.onabort = () => reject(tx.error)
      })
  )
}

// Every saved item is keyed by user, school and name, so accounts never see each other's data
export function cacheKey(userId, schoolId, name) {
  return `${userId}:${schoolId}:${name}`
}

// Returns { value, savedAt } or null
export async function readCache(key) {
  try {
    return (await run('readonly', (s) => s.get(key))) ?? null
  } catch {
    return null
  }
}

export async function writeCache(key, value) {
  try {
    await run('readwrite', (s) => s.put({ value, savedAt: Date.now() }, key))
  } catch {
    // Saving is best-effort. The app still works without it.
  }
}

export async function deleteCache(key) {
  try {
    await run('readwrite', (s) => s.delete(key))
  } catch {
    // Nothing more can be done if storage is blocked
  }
}

// Lists every saved key that starts with the prefix, in sorted order
export async function listCacheKeys(prefix) {
  try {
    const db = await openDb()
    if (!db) return []
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly')
      const req = tx.objectStore(STORE).getAllKeys(IDBKeyRange.bound(prefix, `${prefix}\uffff`))
      req.onsuccess = () => resolve(req.result ?? [])
      req.onerror = () => reject(req.error)
    })
  } catch {
    return []
  }
}

// Called on sign-out so a shared phone keeps no school data
export async function clearOfflineCache() {
  try {
    await run('readwrite', (s) => s.clear())
  } catch {
    // Nothing more can be done if storage is blocked
  }
}