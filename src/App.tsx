import type { ReactElement } from 'react'
import { HashRouter, Navigate, Route, Routes, Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { StoreProvider, useStore } from './data/store'
import Shell from './components/Shell'
import { EmptyState } from './components/ui'
import { Login, Forgot, Invite } from './pages/Auth'
import Home from './pages/Home'
import Visits, { VisitDetail } from './pages/Visits'
import Requests, { NewRequest, RequestDetail } from './pages/Requests'
import { CarePlan, Documents, Updates } from './pages/Info'
import Account from './pages/Account'

function Guard({ children }: { children: ReactElement }) {
  const s = useStore()
  if (!s.signedIn) return <Navigate to="/login" replace />
  return children
}

/** Without active access (contact only, invite not used, or access removed) a person sees nothing about the client (FAM-01, FAM-08, BR-09). */
function Linked({ children }: { children: ReactElement }) {
  const s = useStore()
  return s.hasAccess ? children : <Navigate to="/" replace />
}

function NotFound() {
  return <div className="card"><EmptyState icon={Compass} tone="info" title="We can’t find that page" text="The link may be old, or you may not have access to it." action={<Link className="btn btn-primary" to="/">Go to my home screen</Link>} /></div>
}

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/forgot" element={<Forgot />} />
          <Route path="/invite" element={<Invite />} />
          <Route element={<Guard><Shell /></Guard>}>
            <Route index element={<Home />} />
            <Route path="visits" element={<Linked><Visits /></Linked>} />
            <Route path="visits/:id" element={<Linked><VisitDetail /></Linked>} />
            <Route path="requests" element={<Linked><Requests /></Linked>} />
            <Route path="requests/new" element={<Linked><NewRequest /></Linked>} />
            <Route path="requests/:id" element={<Linked><RequestDetail /></Linked>} />
            <Route path="care-plan" element={<Linked><CarePlan /></Linked>} />
            <Route path="documents" element={<Linked><Documents /></Linked>} />
            <Route path="updates" element={<Linked><Updates /></Linked>} />
            <Route path="account" element={<Account />} />
            <Route path="settings" element={<Navigate to="/account" replace />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </HashRouter>
    </StoreProvider>
  )
}
