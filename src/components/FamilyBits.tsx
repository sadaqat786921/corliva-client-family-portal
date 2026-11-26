import { ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ChevronRight, MessageSquare } from 'lucide-react'
import { useStore, fmtDate } from '../data/store'
import { Visit } from '../data/seed'
import { isOpen, shortName, visitState, visitTone } from '../data/family'
import { Chip } from './ui'

/** Nothing can be sent without a connection — it tells the person and saves nothing. */
export function useOnline() {
  const s = useStore()
  return () => {
    if (s.offline || (typeof navigator !== 'undefined' && navigator.onLine === false)) { s.toast('Not sent — no internet connection. Try again when you’re back online.', 'danger'); return false }
    return true
  }
}

/** Where "Back" goes: the ?from= the person came from, or a sensible default. */
export function useFrom(fallback: string, fallbackLabel: string) {
  const [params] = useSearchParams()
  const from = params.get('from') || fallback
  const LABELS: [string, string][] = [['/visits/', 'Visit'], ['/visits', 'Visits'], ['/requests/', 'Request'], ['/requests', 'Requests'], ['/care-plan', 'Care plan'], ['/documents', 'Documents'], ['/updates', 'Updates'], ['/account', 'My account']]
  const label = from === '/' ? 'Home' : LABELS.find(([p]) => from.startsWith(p))?.[1] ?? fallbackLabel
  return { from, label }
}

export function DetailHead({ back, title, chips, sub, crumb, actions }: { back: { from: string; label: string }; title: ReactNode; chips?: ReactNode; sub?: ReactNode; crumb: string; actions?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <Link to={back.from} className="row t-small t-medium" style={{ gap: 6, marginBottom: 8 }}><ArrowLeft size={15} />{back.label}</Link>
        <div className="row wrap" style={{ gap: 10 }}><h1 className="t-h1">{title}</h1>{chips}</div>
        {sub && <div className="t-small t-muted" style={{ marginTop: 4 }}>{sub}</div>}
        <div className="crumbs"><Link to="/">Home</Link><span>/</span><Link to={back.from}>{back.label}</Link><span>/</span><span>{crumb}</span></div>
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  )
}

/** One visit in a list: day, time, caregiver (first name and initial only) and status in words. */
export function VisitRow({ v, from }: { v: Visit; from: string }) {
  const s = useStore()
  const nav = useNavigate()
  const st = visitState(v)
  const g = s.caregiver(v.caregiverId)
  const asked = s.requests.some(r => r.visitId === v.id && isOpen(r))
  return (
    <button className="visit-card" onClick={() => nav(`/visits/${v.id}?from=${encodeURIComponent(from)}`)}>
      <div className="visit-time"><div className="t-strong">{v.start}</div><div className="t-caption t-muted">to {v.end}</div></div>
      <div className="grow" style={{ textAlign: 'left', minWidth: 0 }}>
        <div className="t-medium">{fmtDate(v.date, { weekday: 'long', day: 'numeric', month: 'short' })}</div>
        <div className="t-caption t-muted">{v.service} · {v.status === 'Cancelled' ? 'No visit' : shortName(g?.name)}</div>
        {asked && <div className="t-caption row" style={{ gap: 4, color: 'var(--status-info)' }}><MessageSquare size={11} />You’ve asked for a change</div>}
      </div>
      <Chip tone={visitTone(st)}>{st}</Chip>
      <ChevronRight size={16} color="var(--text-muted)" />
    </button>
  )
}
