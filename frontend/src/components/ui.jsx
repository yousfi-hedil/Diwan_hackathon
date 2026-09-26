import { createContext, useContext, useEffect, useState } from 'react'
import { ExternalLink, FileSearch, HelpCircle, Sparkles, Table2, X } from 'lucide-react'
import { api, fmt } from '../api.js'
import { Country } from './Country.jsx'

/** Current space ('douane' | 'finance' | 'admin') → API prefix of space-specific calls. */
export const SpaceCtx = createContext('douane')
export const useSpace = () => useContext(SpaceCtx)

export function useApi(path, deps = []) {
  const [state, set] = useState({ data: null, error: null, loading: true })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!path) { set({ data: null, error: null, loading: false }); return }
    let alive = true
    set((s) => ({ ...s, loading: true }))
    api.get(path).then((d) => alive && set({ data: d, error: null, loading: false }))
      .catch((e) => alive && set({ data: null, error: e.message, loading: false }))
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, tick, ...deps])
  return { ...state, reload: () => setTick((t) => t + 1), setData: (d) => set((s) => ({ ...s, data: d })) }
}

export function PageHead({ eyebrow, title, sub, children }) {
  return (
    <div className="page-head">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1 style={{ marginTop: eyebrow ? 6 : 0 }}>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className="row">{children}</div>}
    </div>
  )
}

/** « À quoi sert cette page ? » (≤ 2 phrases) · « Comment l'utiliser ? » (≤ 3 étapes) · « Pourquoi ce résultat ? » + panneau explicatif. */
export function PageGuide({ purpose, steps = [], why, more }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <div className="guide">
        <div className="guide-col">
          <div className="guide-label">À quoi sert cette page ?</div>
          <p>{purpose}</p>
        </div>
        <div className="guide-col">
          <div className="guide-label">Comment l'utiliser ?</div>
          <ol>{steps.slice(0, 3).map((s, i) => <li key={i}>{s}</li>)}</ol>
        </div>
        <button className="btn small ghost-help" onClick={() => setOpen(true)}><HelpCircle size={14} />Comprendre cette page</button>
      </div>
      {open && (
        <div className="drawer-bg" onClick={() => setOpen(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="row between"><h2>Comprendre cette page</h2><button className="icon-btn" onClick={() => setOpen(false)} aria-label="Fermer"><X size={18} /></button></div>
            <h3>À quoi sert cette page ?</h3><p>{purpose}</p>
            <h3>Comment l'utiliser ?</h3><ol>{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
            {why && <><h3>Pourquoi ce résultat ?</h3><p>{why}</p></>}
            {more && <><h3>Bon à savoir</h3><p>{more}</p></>}
            <h3>Règles de lecture</h3>
            <ul className="rules">
              <li>Une anomalie n'est pas une fraude : c'est une situation à vérifier.</li>
              <li>Une observation commerciale n'est pas une vente.</li>
              <li>Une corrélation n'est pas une preuve.</li>
              <li>La décision reste toujours humaine.</li>
            </ul>
          </aside>
        </div>
      )}
    </>
  )
}

export function Card({ title, sub, right, children, style, className = '' }) {
  return (
    <section className={`card ${className}`} style={style}>
      {(title || right) && (
        <div className="card-head">
          <div>{title && <h2>{title}</h2>}{sub && <div className="card-sub">{sub}</div>}</div>
          {right && <div className="row">{right}</div>}
        </div>
      )}
      {children}
    </section>
  )
}

export function Kpi({ label, value, detail, accent, icon: Icon }) {
  return (
    <div className={`card kpi ${accent ? 'accent' : ''}`}>
      <div className="kpi-top"><div className="label">{label}</div>{Icon && <span className="kpi-icon"><Icon size={18} /></span>}</div>
      <div className="value">{value}</div>
      {detail && <div className="detail">{detail}</div>}
    </div>
  )
}

export function Loading({ label = 'Chargement des données…' }) {
  return <div className="row muted small" style={{ padding: '18px 0' }}><div className="spinner" />{label}</div>
}

export function ErrorBox({ error }) {
  return <div className="empty"><strong>Information momentanément indisponible</strong>{error || 'Veuillez réessayer dans un instant.'}</div>
}

export function Empty({ title = 'Information non disponible', children }) {
  return <div className="empty"><strong>{title}</strong>{children}</div>
}

export function Note({ children }) {
  return <p className="note">{children}</p>
}

const LEVEL = {
  Prioritaire: 'var(--critical)', 'Anomalie à vérifier': 'var(--serious)', 'À surveiller': 'var(--warning)', 'Comportement habituel': 'var(--good)',
  Élevé: 'var(--serious)', Modéré: 'var(--warning)', Faible: 'var(--good)',
  'À analyser': 'var(--muted)', 'En cours': 'var(--series-1)', 'À vérifier': 'var(--serious)', 'Transmis à Finance': 'var(--ai)', Classé: 'var(--axis)',
  Transmis: 'var(--ai)', Reçu: 'var(--series-1)', 'En analyse': 'var(--warning)', Traité: 'var(--good)', Connectée: 'var(--good)',
}

export function Level({ value, children }) {
  if (!value) return <span className="badge na">—</span>
  return <span className="badge"><span className="dot" style={{ background: LEVEL[value] || 'var(--muted)' }} />{children || value}</span>
}

export function Seg({ value, options, onChange }) {
  return (
    <div className="seg" role="tablist">
      {options.map(([v, l]) => <button key={v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  )
}

export function Select({ value, onChange, options, placeholder = 'Tous', style }) {
  return (
    <select className="input select" value={value || ''} onChange={(e) => onChange(e.target.value || null)} style={style}>
      <option value="">{placeholder}</option>
      {options.map((o) => (typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
    </select>
  )
}

export function Modal({ title, onClose, children, wide }) {
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className={`modal ${wide ? 'wide' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="row between" style={{ marginBottom: 14 }}><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Fermer"><X size={18} /></button></div>
        {children}
      </div>
    </div>
  )
}

/** VOIR LES PREUVES — source, période, mise à jour, observations, informations utilisées, lien original. */
export function EvidenceButton({ evidence, lineageId, label = 'Voir les preuves', small = true }) {
  const space = useSpace()
  const [open, setOpen] = useState(false)
  const [chain, setChain] = useState(null)
  const show = () => {
    setOpen(true)
    if (lineageId) api.get(`/${space}/evidence/${lineageId}`).then(setChain).catch(() => setChain({ chain: [] }))
  }
  const sources = evidence?.sources || []
  return (
    <>
      <button className={`btn ${small ? 'small' : ''}`} onClick={show}><FileSearch size={13} />{label}</button>
      {open && (
        <Modal title="Preuves et sources" onClose={() => setOpen(false)}>
          {sources.length > 0 && (
            <div className="stack" style={{ gap: 10 }}>
              {sources.map((s, i) => (
                <div key={i} className="evidence-src">
                  <div className="row between"><b>{s.name}</b>{s.url && <a className="btn small" href={s.url} target="_blank" rel="noreferrer"><ExternalLink size={12} />Lien original</a>}</div>
                  <div className="grid g3 tiny" style={{ gap: 8, marginTop: 8 }}>
                    <div><span className="muted">Période</span><br />{s.period || 'Information non disponible'}</div>
                    <div><span className="muted">Mise à jour</span><br />{s.updated || 'Information non disponible'}</div>
                    <div><span className="muted">Observations</span><br />{s.observations != null ? fmt.num(s.observations) : '—'}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
          {evidence?.information_used?.length > 0 && (
            <div style={{ marginTop: 14 }}><div className="eyebrow">Informations utilisées</div>
              <ul className="why">{evidence.information_used.map((x) => <li key={x}>{x}</li>)}</ul></div>
          )}
          {evidence?.method && <div style={{ marginTop: 14 }}><div className="eyebrow">Comment le résultat est obtenu</div><p className="small" style={{ marginTop: 4 }}>{evidence.method}</p></div>}
          {evidence?.links?.length > 0 && <div style={{ marginTop: 14 }}><div className="eyebrow">Liens originaux</div>{evidence.links.map((l) => <div key={l} className="small"><a href={l} target="_blank" rel="noreferrer">{l}</a></div>)}</div>}
          {evidence?.extra}
          {lineageId && !chain && <Loading />}
          {chain?.chain?.map((s, i) => (
            <div key={i}>
              {i > 0 && <div className="lineage-arrow">↓</div>}
              <div className="lineage-step">
                <div className="eyebrow">{s.stage}</div>
                {s.name && <div style={{ fontWeight: 600, marginTop: 4 }}>{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.name}</a> : s.name}</div>}
                {(s.period || s.updated) && <div className="small muted">{s.period && `Période : ${s.period}`}{s.updated && ` · mise à jour le ${s.updated}`}</div>}
                {s.detail && <div className="small" style={{ marginTop: 4 }}>{s.detail}</div>}
                {s.why?.length > 0 && <ul className="why">{s.why.map((w, j) => <li key={j}>{w}</li>)}</ul>}
              </div>
            </div>
          ))}
          {!sources.length && !lineageId && !evidence?.information_used?.length && <Empty>Aucune source détaillée pour cet élément.</Empty>}
        </Modal>
      )}
    </>
  )
}

/**
 * Graphique métier : titre + question, bouton [?] (pourquoi / ce qu'il montre / comment l'interpréter),
 * vue tableau, et « Expliquer avec l'IA » (explication calculée à partir des données affichées).
 */
export function ChartCard({ title, question, help, rows, unit, kind = 'category', source, children, empty, emptyText, right, className = '', countries }) {
  const space = useSpace()
  const [showHelp, setShowHelp] = useState(false)
  const [table, setTable] = useState(false)
  const [ai, setAi] = useState({ status: 'idle', text: '' })
  const noData = empty ?? !(rows && rows.length)
  const explain = () => {
    setAi({ status: 'running', text: '' })
    api.post(`/${space}/explain-chart`, { title, question, rows: (rows || []).map((r) => ({ label: r.label, value: r.value })), unit, kind })
      .then((r) => setAi({ status: 'done', text: r.text }))
      .catch(() => setAi({ status: 'error', text: "L'explication n'a pas pu être générée. Veuillez réessayer." }))
  }
  return (
    <section className={`card chart-card ${className}`}>
      <div className="card-head">
        <div>
          <h2>{title}</h2>
          {question && <div className="chart-q">{question}</div>}
        </div>
        <div className="row" style={{ gap: 4 }}>
          {right}
          {!noData && <button className={`icon-btn ${table ? 'on' : ''}`} title="Voir les données" aria-label="Voir les données" onClick={() => setTable(!table)}><Table2 size={16} /></button>}
          {help && <button className={`icon-btn ${showHelp ? 'on' : ''}`} title="Comprendre ce graphique" aria-label="Comprendre ce graphique" onClick={() => setShowHelp(!showHelp)}><HelpCircle size={16} /></button>}
        </div>
      </div>
      {showHelp && help && (
        <div className="chart-help">
          <div><b>Pourquoi ce graphique ?</b> {help.why}</div>
          <div><b>Ce qu'il montre</b> {help.shows}</div>
          <div><b>Comment l'interpréter</b> {help.read}</div>
        </div>
      )}
      {noData ? <Empty>{emptyText || 'Information non disponible pour ce graphique.'}</Empty> : table ? (
        <div className="table-wrap" style={{ maxHeight: 320 }}>
          <table className="t"><thead><tr><th>Élément</th><th style={{ textAlign: 'right' }}>Valeur</th></tr></thead>
            <tbody>{rows.map((r, i) => <tr key={i}><td>{countries ? <Country name={r.label} /> : r.label}</td><td style={{ textAlign: 'right' }}>{unit === 'USD' || unit === 'TND' ? fmt.money(r.value, unit) : fmt.num(r.value, 1)}{unit && !['USD', 'TND'].includes(unit) ? ` ${unit}` : ''}</td></tr>)}</tbody></table>
        </div>
      ) : children}
      {source && <div className="tiny muted" style={{ marginTop: 10 }}>Source : {source}</div>}
      {!noData && (
        <div className="ai-explain">
          {ai.status === 'idle' && <button className="btn ai-link" onClick={explain}><Sparkles size={14} />Expliquer avec l'IA</button>}
          {ai.status === 'running' && <div className="row small muted"><span className="ai-orb small" />Analyse du graphique…</div>}
          {(ai.status === 'done' || ai.status === 'error') && (
            <div className="ai-explain-box">
              <div className="row between"><span className="ai-badge"><Sparkles size={12} />Explication IA</span><button className="icon-btn" onClick={() => setAi({ status: 'idle', text: '' })} aria-label="Fermer"><X size={14} /></button></div>
              {ai.text.split('\n').map((l, i) => <p key={i} className={l.startsWith('•') ? 'bullet' : ''}>{l}</p>)}
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export function Bar({ value, max = 1, color }) {
  return <div className="bar-track"><div className="bar-fill" style={{ width: `${Math.max(2, Math.min(100, (value / (max || 1)) * 100))}%`, background: color }} /></div>
}

export function Gauge({ value }) {
  const v = Math.max(0, Math.min(100, value || 0))
  const color = v >= 75 ? 'var(--critical)' : v >= 55 ? 'var(--serious)' : v >= 35 ? 'var(--warning)' : 'var(--good)'
  return (
    <div className="gauge" title="Indice de priorité">
      <div className="gauge-num">{fmt.num(v)}<span>/100</span></div>
      <div className="bar-track"><div className="bar-fill" style={{ width: `${v}%`, background: color }} /></div>
    </div>
  )
}
