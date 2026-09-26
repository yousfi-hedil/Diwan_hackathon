import { Area, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fmt } from '../api.js'
import { CountryTick } from './Country.jsx'

const compact = (v) => (Math.abs(v) >= 1e9 ? `${+(v / 1e9).toFixed(1)} Md` : Math.abs(v) >= 1e6 ? `${+(v / 1e6).toFixed(1)} M` : Math.abs(v) >= 1e3 ? `${+(v / 1e3).toFixed(1)} k` : `${+Number(v).toFixed(1)}`)
const axis = { stroke: 'var(--axis)', tick: { fill: 'var(--muted)', fontSize: 11 }, tickLine: false }
const tip = { contentStyle: { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, fontSize: 12, color: 'var(--ink)', boxShadow: 'var(--shadow)' }, labelStyle: { color: 'var(--ink-2)', fontWeight: 600 }, cursor: { fill: 'var(--surface-2)' } }
const decimals = (unit) => ['USD', 'TND', '%', 'M DT', '/100'].includes(unit)
export const valueFmt = (unit) => (v) => (unit === 'USD' || unit === 'TND' ? fmt.money(v, unit) : `${fmt.num(v, unit === '%' ? 1 : 0)}${unit ? ` ${unit}` : ''}`)

export const STATUS_COLORS = { Prioritaire: 'var(--critical)', 'Anomalie à vérifier': 'var(--serious)', 'À surveiller': 'var(--warning)', 'Comportement habituel': 'var(--good)' }

/** Évolution dans le temps : barres (≤ 24 périodes) ou ligne. Une seule série → pas de légende, le titre la nomme. */
export function TimeChart({ rows, unit, height = 240, line }) {
  const asLine = line ?? rows.length > 24
  const f = valueFmt(unit)
  return (
    <ResponsiveContainer width="100%" height={height}>
      {asLine ? (
        <LineChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--grid)" vertical={false} />
          <XAxis dataKey="label" {...axis} minTickGap={24} />
          <YAxis {...axis} width={56} tickFormatter={compact} allowDecimals={decimals(unit)} />
          <Tooltip {...tip} formatter={(v) => [f(v), 'Valeur']} cursor={{ stroke: 'var(--axis)' }} />
          <Line type="monotone" dataKey="value" stroke="var(--series-1)" strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: 'var(--surface)', strokeWidth: 2 }} />
        </LineChart>
      ) : (
        <BarChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--grid)" vertical={false} />
          <XAxis dataKey="label" {...axis} minTickGap={8} />
          <YAxis {...axis} width={56} tickFormatter={compact} allowDecimals={decimals(unit)} />
          <Tooltip {...tip} formatter={(v) => [f(v), 'Valeur']} />
          <Bar dataKey="value" fill="var(--series-1)" radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      )}
    </ResponsiveContainer>
  )
}

/** Comparaison de catégories : barres horizontales triées. `colorBy` = couleur d'état (niveaux de priorité). */
export function HBars({ rows, unit, height, colorBy, max = 12, countries }) {
  const data = rows.slice(0, max)
  const f = valueFmt(unit)
  return (
    <ResponsiveContainer width="100%" height={height || Math.max(150, data.length * 32 + 20)}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 28, bottom: 0, left: 0 }} barCategoryGap={6}>
        <CartesianGrid stroke="var(--grid)" horizontal={false} />
        <XAxis type="number" {...axis} tickFormatter={compact} allowDecimals={decimals(unit)} />
        <YAxis type="category" dataKey="label" {...axis} width={168} tick={countries ? <CountryTick /> : { fill: 'var(--ink-2)', fontSize: 11.5 }} />
        <Tooltip {...tip} formatter={(v) => [f(v), 'Valeur']} />
        <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={16}>
          {data.map((r, i) => <Cell key={i} fill={(colorBy && colorBy[r.label]) || 'var(--series-1)'} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

/** Catégorie × niveau : barres empilées (≤ 4 niveaux, légende + ordre fixe). */
export function StackedBars({ rows, keys, unit, colors = STATUS_COLORS, height }) {
  const f = valueFmt(unit)
  return (
    <ResponsiveContainer width="100%" height={height || Math.max(170, rows.length * 38 + 50)}>
      <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="var(--grid)" horizontal={false} />
        <XAxis type="number" {...axis} tickFormatter={compact} />
        <YAxis type="category" dataKey="category" {...axis} width={168} tick={{ fill: 'var(--ink-2)', fontSize: 11.5 }} />
        <Tooltip {...tip} formatter={(v, n) => [f(v), n]} />
        <Legend iconType="square" wrapperStyle={{ fontSize: 12, color: 'var(--ink-2)' }} />
        {keys.map((k, i) => <Bar key={k} dataKey={k} stackId="s" fill={colors[k] || `var(--series-${i + 1})`} stroke="var(--surface)" strokeWidth={2} barSize={18} />)}
      </BarChart>
    </ResponsiveContainer>
  )
}

/** Historique (trait plein) + projection (pointillé) avec bande d'incertitude. Une seule échelle. */
export function OutlookChart({ rows, lastActual, height = 340, label }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={rows} margin={{ top: 12, right: 16, bottom: 0, left: 4 }}>
        <CartesianGrid stroke="var(--grid)" vertical={false} />
        <XAxis dataKey="year" {...axis} />
        <YAxis {...axis} width={70} tickFormatter={(v) => fmt.num(v)} />
        <Tooltip {...tip} formatter={(v) => (Array.isArray(v) ? `${fmt.num(v[0])} – ${fmt.num(v[1])} M DT` : fmt.mdt(v))} />
        <ReferenceArea x1={lastActual + 0.5} x2={rows[rows.length - 1]?.year} fill="var(--surface-2)" fillOpacity={0.6} />
        <ReferenceLine x={lastActual + 0.5} stroke="var(--axis)" strokeDasharray="3 3" label={{ value: 'PROJECTION →', position: 'insideTopRight', fill: 'var(--muted)', fontSize: 11 }} />
        <Area dataKey="band" name="Incertitude" stroke="none" fill="var(--series-1)" fillOpacity={0.14} />
        <Line dataKey="actual" name={`${label} — historique`} stroke="var(--series-1)" strokeWidth={2.2} dot={{ r: 3 }} connectNulls={false} />
        <Line dataKey="forecast" name={`${label} — projection`} stroke="var(--series-1)" strokeWidth={2} strokeDasharray="6 4" dot={false} />
        <Legend iconType="plainline" wrapperStyle={{ fontSize: 12, color: 'var(--ink-2)' }} />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

/** Répartition en parts (%) : barre unique segmentée + étiquettes directes (≤ 6 éléments). */
export function ShareBar({ rows, colors }) {
  const tot = rows.reduce((a, r) => a + (r.value || 0), 0) || 1
  return (
    <div>
      <div className="sharebar">
        {rows.map((r, i) => <div key={r.label} title={`${r.label} : ${fmt.num((r.value / tot) * 100, 1)} %`} style={{ width: `${(r.value / tot) * 100}%`, background: colors?.[r.label] || `var(--series-${(i % 8) + 1})` }} />)}
      </div>
      <div className="share-legend">
        {rows.map((r, i) => (
          <div key={r.label} className="row" style={{ gap: 8 }}>
            <i style={{ background: colors?.[r.label] || `var(--series-${(i % 8) + 1})` }} />
            <span>{r.label}</span><b>{fmt.num((r.value / tot) * 100, 1)} %</b>
          </div>
        ))}
      </div>
    </div>
  )
}
