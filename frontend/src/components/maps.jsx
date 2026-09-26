import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet.markercluster'
import { countryHtml } from './Country.jsx'

const TILE = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATTR = '&copy; OpenStreetMap contributors'
export const EP_SYMBOL = { AIRPORT: ['✈', 'air'], SEAPORT: ['⚓', 'sea'], LAND_BORDER: ['⇄', 'land'] }
const LEVEL_COLOR = { Prioritaire: '#d03b3b', 'Anomalie à vérifier': '#ec835a', 'À surveiller': '#fab219', 'Comportement habituel': '#0ca30c' }

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

/**
 * Carte de Tunisie : commerces publics (regroupés), points d'entrée (symboles distincts),
 * zones (cercles proportionnels aux dossiers, couleur = niveau), contours des gouvernorats.
 */
export function TunisiaMap({ data, layers = {}, height = 560, onZone, onEntry, selected }) {
  const el = useRef(null)
  const map = useRef(null)
  const groups = useRef({})
  const { shops = true, entries = true, zones = true, governorates = true } = layers

  useEffect(() => {
    map.current = L.map(el.current, { zoomControl: true, scrollWheelZoom: true }).setView([34.1, 9.6], 6)
    L.tileLayer(TILE, { attribution: ATTR, maxZoom: 18 }).addTo(map.current)
    return () => map.current.remove()
  }, [])

  useEffect(() => {
    const m = map.current
    if (!m || !data) return
    Object.values(groups.current).forEach((g) => m.removeLayer(g))
    groups.current = {}
    if (governorates && data.governorates) {
      const g = L.layerGroup()
      data.governorates.forEach((z) => L.geoJSON(z.geometry, {
        style: { color: '#52514e', weight: selected === z.name ? 2.5 : 0.8, opacity: 0.6, fillColor: '#2a78d6', fillOpacity: selected === z.name ? 0.12 : 0 },
      }).on('click', () => onZone?.(z.name)).bindTooltip(z.name, { sticky: true }).addTo(g))
      groups.current.gov = g.addTo(m)
    }
    if (shops && data.sellers) {
      const cl = L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 45, disableClusteringAtZoom: 15 })
      const icon = L.divIcon({ className: '', html: '<div class="pt-shop"></div>', iconSize: [7, 7] })
      data.sellers.forEach((s) => {
        cl.addLayer(L.marker([s.lat, s.lon], { icon }).bindPopup(`<b>${esc(s.name || 'Commerce (nom non publié)')}</b><br/>${esc(s.category || '')} · ${esc(s.governorate || '')}<br/><small>Activité commerciale observée (localisation publique)</small>`))
      })
      groups.current.shops = cl.addTo(m)
    }
    if (zones && data.zones) {
      const g = L.layerGroup()
      const maxC = Math.max(1, ...data.zones.map((z) => z.cases))
      data.zones.filter((z) => z.lat != null && z.cases > 0).forEach((z) => {
        const c = LEVEL_COLOR[z.level] || '#898781'
        L.circle([z.lat, z.lon], { radius: 16000 + 42000 * Math.sqrt(z.cases / maxC), color: c, weight: 2, fillColor: c, fillOpacity: 0.22 })
          .bindTooltip(`<b>${esc(z.governorate)}</b><br/>${z.cases} dossier(s) · ${z.shops} commerce(s)<br/>Indice ${Math.round(z.priority_index)}/100 — ${esc(z.level)}`, { sticky: true })
          .on('click', () => onZone?.(z.governorate)).addTo(g)
      })
      groups.current.zones = g.addTo(m)
    }
    if (entries && data.entry_points) {
      const g = L.layerGroup()
      data.entry_points.filter((e) => e.lat != null).forEach((e) => {
        const [sym, cls] = EP_SYMBOL[e.type] || ['•', '']
        const hot = e.cases > 0 ? ' hot' : ''
        const icon = L.divIcon({ className: '', html: `<div class="ep-icon ${cls}${hot}"><span>${sym}</span></div>`, iconSize: [28, 28], iconAnchor: [14, 14] })
        L.marker([e.lat, e.lon], { icon, zIndexOffset: 1000 })
          .bindPopup(`<b>${esc(e.name)}</b><br/>${esc(e.type_fr || '')}${e.governorate ? ' · ' + esc(e.governorate) : ''}<br/>` +
            `Opérations : ${e.operations == null ? 'information non disponible' : e.operations}<br/>Dossiers associés : ${e.cases}` +
            (e.source_url ? `<br/><a href="${esc(e.source_url)}" target="_blank" rel="noreferrer">Source</a>` : ''))
          .on('click', () => onEntry?.(e)).addTo(g)
      })
      groups.current.eps = g.addTo(m)
    }
  }, [data, shops, entries, zones, governorates, selected]) // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={el} className="map" style={{ height }} />
}

/** Carte mondiale : pays → Tunisie. L'épaisseur dépend de la valeur réellement déclarée. */
export function WorldFlowMap({ paths, height = 420, unit = 'USD' }) {
  const el = useRef(null)
  const map = useRef(null)
  const layer = useRef(null)
  useEffect(() => {
    map.current = L.map(el.current, { worldCopyJump: true, scrollWheelZoom: false }).setView([30, 20], 2)
    L.tileLayer(TILE, { attribution: ATTR, maxZoom: 8 }).addTo(map.current)
    return () => map.current.remove()
  }, [])
  useEffect(() => {
    const m = map.current
    if (!m || !paths) return
    if (layer.current) m.removeLayer(layer.current)
    const g = L.layerGroup()
    const tn = [36.8, 10.18]
    const max = Math.max(...paths.map((f) => f.value || 0), 1)
    paths.forEach((f) => {
      if (f.lat == null) return
      const w = 1.5 + 9 * Math.sqrt((f.value || 0) / max)
      const mid = [(f.lat + tn[0]) / 2 + 6, (f.lon + tn[1]) / 2]
      const curve = [0, 0.25, 0.5, 0.75, 1].map((t) => [
        (1 - t) ** 2 * f.lat + 2 * (1 - t) * t * mid[0] + t ** 2 * tn[0],
        (1 - t) ** 2 * f.lon + 2 * (1 - t) * t * mid[1] + t ** 2 * tn[1]])
      L.polyline(curve, { color: '#2a78d6', weight: w, opacity: 0.55, className: 'flow-line', smoothFactor: 2 })
        .bindTooltip(`<b>${esc(f.continent || '')} → ${countryHtml(f.country)} → Tunisie</b><br/>${Math.round((f.share || 0) * 100)} % de la valeur importée` +
          (f.entry ? `<br/>Entrée : ${esc(f.entry)}${f.entry_point ? ' — ' + esc(f.entry_point) : ''}` : ''), { sticky: true }).addTo(g)
      L.circleMarker([f.lat, f.lon], { radius: 4, color: '#0b0b0b', weight: 1, fillColor: '#2a78d6', fillOpacity: 1 }).addTo(g)
    })
    L.circleMarker(tn, { radius: 7, color: '#0b0b0b', fillColor: '#fff', fillOpacity: 1, weight: 2.5 }).bindTooltip('Tunisie', { permanent: true, direction: 'right' }).addTo(g)
    layer.current = g.addTo(m)
  }, [paths, unit])
  return <div ref={el} className="map" style={{ height }} />
}
