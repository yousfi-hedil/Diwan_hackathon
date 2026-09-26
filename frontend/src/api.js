// Client HTTP : toutes les analyses passent par le serveur local. Chaque requête porte le jeton de session ;
// les droits (Douane / Finance / Administration) sont vérifiés par le serveur, jamais seulement par l'interface.
const TOKEN_KEY = 'diwana-session'
let token = null
try { token = sessionStorage.getItem(TOKEN_KEY) } catch { /* stockage indisponible */ }
let onUnauthorized = () => {}

export const session = {
  get: () => token,
  set: (t) => { token = t; try { t ? sessionStorage.setItem(TOKEN_KEY, t) : sessionStorage.removeItem(TOKEN_KEY) } catch { /* ignore */ } },
  onUnauthorized: (fn) => { onUnauthorized = fn },
}

const headers = (json) => ({ ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(json ? { 'Content-Type': 'application/json' } : {}) })

async function fail(r) {
  if (r.status === 401) onUnauthorized()
  let msg = r.status === 403 ? "Accès refusé : cet espace est réservé à une autre institution." : 'Le service est momentanément indisponible. Veuillez réessayer.'
  try { const j = await r.json(); if (typeof j.detail === 'string') msg = j.detail } catch { /* ignore */ }
  const e = new Error(msg)
  e.status = r.status
  throw e
}

async function req(path, opts = {}) {
  let r
  try {
    r = await fetch(`/api${path}`, { ...opts, headers: { ...headers(opts.body && !(opts.body instanceof FormData)), ...(opts.headers || {}) } })
  } catch {
    throw new Error('Le service est momentanément indisponible. Veuillez réessayer dans un instant.')
  }
  if (!r.ok) await fail(r)
  return r.json()
}

export const api = {
  get: (p) => req(p),
  post: (p, body) => req(p, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body || {}) }),
  patch: (p, body) => req(p, { method: 'PATCH', body: JSON.stringify(body || {}) }),
  download: async (path, fallbackName = 'rapport.pdf') => {
    const r = await fetch(`/api${path}`, { headers: headers(false) })
    if (!r.ok) await fail(r)
    const blob = await r.blob()
    const cd = r.headers.get('content-disposition') || ''
    const name = (cd.match(/filename="?([^"]+)"?/) || [])[1] || fallbackName
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  },
  // Flux d'événements (une ligne JSON par événement) émis au fil des calculs réels
  stream: async (path, body, onEvent) => {
    let r
    try {
      r = await fetch(`/api${path}`, { method: 'POST', headers: headers(true), body: JSON.stringify(body || {}) })
    } catch {
      throw new Error("L'analyse n'a pas pu démarrer. Veuillez réessayer.")
    }
    if (!r.ok || !r.body) await fail(r)
    const reader = r.body.getReader()
    const dec = new TextDecoder()
    let buf = ''
    let result = null
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buf += dec.decode(value, { stream: true })
      let i
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim()
        buf = buf.slice(i + 1)
        if (!line) continue
        const ev = JSON.parse(line)
        if (ev.type === 'result') result = ev.data
        if (ev.type === 'error') throw new Error(ev.message)
        onEvent?.(ev)
      }
    }
    return result
  },
}

const nf = (v, d = 0) => Number(v).toLocaleString('fr-FR', { maximumFractionDigits: d, minimumFractionDigits: d })
export const fmt = {
  num: (v, d = 0) => (v === null || v === undefined || Number.isNaN(v) ? '—' : nf(v, d)),
  pct: (v, d = 0) => (v === null || v === undefined ? '—' : `${nf(v * 100, d)} %`),
  signed: (v, d = 0) => (v === null || v === undefined ? '—' : `${v > 0 ? '+' : ''}${nf(v, d)} %`),
  money: (v, unit = 'TND') => {
    if (v === null || v === undefined) return '—'
    const u = unit === 'USD' ? '$' : unit === 'TND' ? 'DT' : unit || ''
    if (Math.abs(v) >= 1e9) return `${nf(v / 1e9, 2)} Md ${u}`
    if (Math.abs(v) >= 1e6) return `${nf(v / 1e6, 1)} M ${u}`
    if (Math.abs(v) >= 1e3) return `${nf(v / 1e3, 0)} k ${u}`
    return `${nf(v, 0)} ${u}`
  },
  unit: (u) => (u === 'USD' ? 'dollars (statistiques internationales)' : u === 'TND' ? 'dinars' : u || ''),
  mdt: (v) => (v === null || v === undefined ? '—' : `${nf(v, 0)} M DT`),
  date: (s) => { try { return new Date(s).toLocaleDateString('fr-FR') } catch { return s } },
  datetime: (s) => { try { return new Date(s).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) } catch { return s } },
}
