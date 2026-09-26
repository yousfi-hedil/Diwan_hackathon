import { useState } from 'react'
import { Download, FileText } from 'lucide-react'
import { api, fmt } from '../api.js'
import { AIButton, AIProgress, useAIRun } from '../components/ai.jsx'
import { Card, Empty, Loading, PageGuide, PageHead, useApi } from '../components/ui.jsx'

const TEXT = {
  douane: { sub: "Rapport d'analyse douanière : synthèse, priorités de contrôle, dossiers prioritaires et transmissions.",
    purpose: "Cette page génère un rapport PDF de l'analyse douanière, prêt à être partagé en interne." },
  finance: { sub: "Rapport d'analyse financière : dossiers reçus, montants, concentrations, tendances et priorités.",
    purpose: "Cette page génère un rapport PDF de l'analyse financière des dossiers transmis." },
}

export default function Reports({ space }) {
  const list = useApi(`/${space}/reports`)
  const ai = useAIRun()
  const [err, setErr] = useState(null)
  const gen = async () => {
    const r = await ai.run(`/${space}/reports/stream`)
    if (r) list.reload()
  }
  const dl = (id) => api.download(`/${space}/reports/${id}/download`).catch((e) => setErr(e.message))
  return (
    <div>
      <PageHead eyebrow={space === 'douane' ? 'Espace Douane' : 'Espace Finance'} title="Rapports" sub={TEXT[space].sub} />
      <PageGuide purpose={TEXT[space].purpose} steps={['Cliquez sur « Générer le rapport ».', 'Téléchargez le fichier PDF.', 'Complétez la validation humaine en dernière page.']}
        why="Le rapport reprend uniquement des résultats calculés et leurs sources ; il rappelle qu'il s'agit d'un document d'aide à la décision soumis à vérification humaine." />
      <div className="launch-bar">
        <div><h2>Nouveau rapport</h2><p className="small muted">L'IA rassemble les résultats actuels et rédige la synthèse.</p></div>
        <AIButton big onClick={gen} disabled={ai.status === 'running'}>GÉNÉRER LE RAPPORT</AIButton>
      </div>
      {ai.status !== 'idle' && <div className="section" style={{ maxWidth: 520 }}><AIProgress steps={ai.steps} status={ai.status} title="Génération du rapport" /></div>}
      {ai.result && <div className="row section"><button className="btn primary" onClick={() => dl(ai.result.id)}><Download size={14} />Télécharger le rapport</button></div>}
      {err && <Empty title="Téléchargement impossible">{err}</Empty>}
      <Card title="Rapports générés" className="section">
        {list.loading ? <Loading /> : list.data?.length ? list.data.map((r) => (
          <div key={r.id} className="row between list-row">
            <div className="row"><FileText size={16} /><div><b className="small">{r.title}</b><div className="tiny muted">{fmt.datetime(r.created_at)}</div></div></div>
            <button className="btn small" onClick={() => dl(r.id)}><Download size={13} />Télécharger</button>
          </div>)) : <Empty title="Aucun rapport">Générez votre premier rapport ci-dessus.</Empty>}
      </Card>
    </div>
  )
}
