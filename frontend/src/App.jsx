import { Navigate, Route, Routes } from 'react-router-dom'
import { AlertTriangle, BarChart3, Calculator, Compass, Database, FileText, Globe, Inbox, Info, LayoutDashboard, Lightbulb,
  Map as MapIcon, Package, ScrollText, Search, Send, ShoppingBag, TrendingUp, Users, Waypoints } from 'lucide-react'
import { AuthProvider, HOME, RequireRole, useAuth } from './auth.jsx'
import SpaceLayout from './layouts/SpaceLayout.jsx'
import Login from './pages/Login.jsx'
import Landing from './pages/Landing.jsx'
import About from './pages/About.jsx'
import DOverview from './pages/douane/Overview.jsx'
import DInvestigate from './pages/douane/Investigate.jsx'
import DCommerce from './pages/douane/Commerce.jsx'
import DAnomalies from './pages/douane/Anomalies.jsx'
import DCase from './pages/douane/CaseSheet.jsx'
import DControlMap from './pages/douane/ControlMap.jsx'
import DGeo from './pages/douane/GeoIntel.jsx'
import DProducts from './pages/douane/Products.jsx'
import DProduct from './pages/douane/Product360.jsx'
import DPathway from './pages/douane/Pathway.jsx'
import DAdvisor from './pages/douane/Advisor.jsx'
import DTransfers from './pages/douane/Transfers.jsx'
import Reports from './pages/Reports.jsx'
import FOverview from './pages/finance/Overview.jsx'
import FCases from './pages/finance/Cases.jsx'
import FCase from './pages/finance/CaseSheet.jsx'
import FAnalysis from './pages/finance/Analysis.jsx'
import FEconomic from './pages/finance/Economic.jsx'
import FStatistics from './pages/finance/Statistics.jsx'
import AUsers from './pages/admin/Users.jsx'
import AJournal from './pages/admin/Journal.jsx'
import ASources from './pages/admin/Sources.jsx'

const DOUANE_MENU = [
  { to: '/douane', end: true, icon: LayoutDashboard, label: "Vue d'ensemble" },
  { to: '/douane/investigation', icon: Search, label: 'Investigation IA' },
  { to: '/douane/anomalies', icon: AlertTriangle, label: 'Anomalies détectées' },
  { to: '/douane/conseiller', icon: Lightbulb, label: 'Conseiller IA' },
  { section: 'Terrain et flux' },
  { to: '/douane/carte', icon: MapIcon, label: 'Carte des contrôles' },
  { to: '/douane/geographie', icon: Globe, label: 'Intelligence géographique' },
  { to: '/douane/parcours', icon: Waypoints, label: 'Parcours intelligent' },
  { section: 'Marché' },
  { to: '/douane/commerce', icon: ShoppingBag, label: 'Commerce en ligne' },
  { to: '/douane/produits', icon: Package, label: 'Produits observés' },
  { section: 'Suivi' },
  { to: '/douane/transmis', icon: Send, label: 'Dossiers transmis' },
  { to: '/douane/rapports', icon: FileText, label: 'Rapports' },
  { to: '/douane/a-propos', icon: Info, label: 'À propos de la solution' },
]
const FINANCE_MENU = [
  { to: '/finance', end: true, icon: LayoutDashboard, label: "Vue d'ensemble" },
  { to: '/finance/dossiers', icon: Inbox, label: 'Dossiers reçus' },
  { to: '/finance/analyse', icon: Calculator, label: 'Analyse financière' },
  { to: '/finance/economie', icon: TrendingUp, label: 'Analyse économique' },
  { to: '/finance/statistiques', icon: BarChart3, label: 'Statistiques' },
  { to: '/finance/rapports', icon: FileText, label: 'Rapports' },
  { to: '/finance/a-propos', icon: Info, label: 'À propos de la solution' },
]
const ADMIN_MENU = [
  { to: '/administration', end: true, icon: Users, label: 'Comptes' },
  { to: '/administration/journal', icon: ScrollText, label: 'Journal des accès' },
  { to: '/administration/sources', icon: Database, label: 'Sources de données' },
]

function Douane({ children }) {
  return <RequireRole role="ROLE_DOUANE"><SpaceLayout space="douane" label="Espace Douane" tagline="L'IA détecte et explique ; la décision reste humaine." menu={DOUANE_MENU}>{children}</SpaceLayout></RequireRole>
}
function Finance({ children }) {
  return <RequireRole role="ROLE_FINANCE"><SpaceLayout space="finance" label="Espace Finance" tagline="Analyse des dossiers transmis par la Douane." menu={FINANCE_MENU}>{children}</SpaceLayout></RequireRole>
}
function Admin({ children }) {
  return <RequireRole role="ROLE_ADMIN"><SpaceLayout space="admin" label="Administration CarthaGate" tagline="Gestion des comptes et des accès." menu={ADMIN_MENU}>{children}</SpaceLayout></RequireRole>
}

function Root() {
  const { user, ready } = useAuth()
  if (!ready) return null
  return <Navigate to={user ? HOME[user.role] : '/connexion'} replace />
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/connexion" element={<Login />} />
        <Route path="/douane" element={<Douane><DOverview /></Douane>} />
        <Route path="/douane/investigation" element={<Douane><DInvestigate /></Douane>} />
        <Route path="/douane/anomalies" element={<Douane><DAnomalies /></Douane>} />
        <Route path="/douane/dossiers/:id" element={<Douane><DCase /></Douane>} />
        <Route path="/douane/conseiller" element={<Douane><DAdvisor /></Douane>} />
        <Route path="/douane/carte" element={<Douane><DControlMap /></Douane>} />
        <Route path="/douane/geographie" element={<Douane><DGeo /></Douane>} />
        <Route path="/douane/parcours" element={<Douane><DPathway /></Douane>} />
        <Route path="/douane/commerce" element={<Douane><DCommerce /></Douane>} />
        <Route path="/douane/produits" element={<Douane><DProducts /></Douane>} />
        <Route path="/douane/produits/:id" element={<Douane><DProduct /></Douane>} />
        <Route path="/douane/transmis" element={<Douane><DTransfers /></Douane>} />
        <Route path="/douane/rapports" element={<Douane><Reports space="douane" /></Douane>} />
        <Route path="/douane/a-propos" element={<Douane><About /></Douane>} />
        <Route path="/finance" element={<Finance><FOverview /></Finance>} />
        <Route path="/finance/dossiers" element={<Finance><FCases /></Finance>} />
        <Route path="/finance/dossiers/:id" element={<Finance><FCase /></Finance>} />
        <Route path="/finance/analyse" element={<Finance><FAnalysis /></Finance>} />
        <Route path="/finance/economie" element={<Finance><FEconomic /></Finance>} />
        <Route path="/finance/statistiques" element={<Finance><FStatistics /></Finance>} />
        <Route path="/finance/rapports" element={<Finance><Reports space="finance" /></Finance>} />
        <Route path="/finance/a-propos" element={<Finance><About /></Finance>} />
        <Route path="/administration" element={<Admin><AUsers /></Admin>} />
        <Route path="/administration/journal" element={<Admin><AJournal /></Admin>} />
        <Route path="/administration/sources" element={<Admin><ASources /></Admin>} />
        <Route path="*" element={<Root />} />
      </Routes>
    </AuthProvider>
  )
}
