import { useNavigate } from 'react-router-dom'
import { ClipboardList, CheckCircle2, FileText, Download, Megaphone, UserRound, CalendarDays, HeartHandshake, Info, MessageSquare } from 'lucide-react'
import { poss } from '../data/family'
import { useStore, fmtDate } from '../data/store'
import { TODAY } from '../data/seed'
import { Button, CardHead, Chip, EmptyState, PageHead } from '../components/ui'

const long = (d: string) => fmtDate(d, { day: 'numeric', month: 'long', year: 'numeric' })

/** The care plan in use — only the version the Care Supervisor approved (FAM-03). Drafts and internal instructions are not shown. */
export function CarePlan() {
  const s = useStore()
  const nav = useNavigate()
  const p = s.carePlan
  if (!p) return <><PageHead title="Care plan" crumb="Care plan" /><div className="card"><EmptyState icon={ClipboardList} tone="neutral" title="No care plan yet" text="It shows here once the office has approved it." /></div></>
  const pattern = s.visits.filter(v => v.date >= TODAY).slice(0, 14)
  const times = pattern[0] ? `${pattern[0].start} to ${pattern[0].end}` : ''
  const days = new Set(pattern.map(v => new Date(v.date + 'T12:00').getDay())).size
  const reviewDue = p.reviewDate < TODAY
  return (
    <>
      <PageHead title="Care plan" crumb="Care plan" sub={`What care ${s.client.name} gets and why. This is the plan in use, approved by the agency.`} actions={<><Button variant="secondary" icon={FileText} onClick={() => nav('/documents')}>Download a copy</Button><Button icon={MessageSquare} onClick={() => nav('/requests/new?type=Question&from=/care-plan')}>Ask about the plan</Button></>} />
      <div className="card card-pad row wrap" style={{ gap: 12 }}>
        <ClipboardList size={20} color="var(--action-primary)" />
        <div className="grow"><div className="t-medium">Version {p.version} · in use since {long(p.inUseFrom)}</div><div className="t-small t-muted">Approved by {p.approvedBy}, Care Supervisor</div></div>
        <Chip tone="success">In use</Chip>
      </div>
      {s.client.status === 'On hold' && <div className="hint row" style={{ gap: 6 }}><Info size={13} />Care is paused at the moment. The plan will be checked again before care restarts.</div>}
      <div className="grid g-main-side" style={{ alignItems: 'start' }}>
        <div className="col" style={{ gap: 16 }}>
          <div className="card">
            <CardHead title="What care includes" />
            <div className="card-body col" style={{ gap: 10 }}>{p.tasks.map(t => <div key={t} className="row t-small" style={{ gap: 10 }}><CheckCircle2 size={16} color="var(--status-success)" />{t}</div>)}</div>
          </div>
          <div className="card">
            <CardHead title="What we’re working towards" />
            <div className="card-body row" style={{ gap: 10 }}><HeartHandshake size={18} color="var(--action-primary)" /><span className="t-small">{p.goals || 'Agreed with you at the last review.'}</span></div>
          </div>
        </div>
        <div className="col" style={{ gap: 16 }}>
          <div className="card">
            <CardHead title="At a glance" />
            <div className="card-body"><dl className="kv" style={{ gridTemplateColumns: '110px 1fr' }}>
              <dt>Care</dt><dd className="row wrap" style={{ gap: 6 }}>{p.services.map(x => <Chip key={x} tone="info">{x}</Chip>)}</dd>
              <dt>Hours a week</dt><dd>{p.hoursPerWeek}</dd>
              {times && <><dt>Visits</dt><dd>{days >= 7 ? 'Every day' : `${days} days a week`}, {times}</dd></>}
              <dt>Coordinator</dt><dd>{s.coordinator.name}</dd>
              <dt>Next review</dt><dd>{reviewDue ? 'Due now — the office will be in touch to arrange it' : long(p.reviewDate)}</dd>
            </dl></div>
          </div>
          <div className="card card-pad t-small col" style={{ gap: 6 }}>
            <span className="t-medium">Has something changed?</span>
            <span className="t-muted">If {s.client.name.split(' ')[0]}’s health or needs have changed, tell the office. A new plan only starts once the Care Supervisor approves it.</span>
          </div>
        </div>
      </div>
    </>
  )
}

/** Only documents the office has shared with the family (FAM-03). */
export function Documents() {
  const s = useStore()
  const download = (name: string) => {
    try {
      const url = URL.createObjectURL(new Blob([`${name}\n\n${s.agency.name} — demo copy for ${s.client.name}.`], { type: 'text/plain' }))
      const a = document.createElement('a'); a.href = url; a.download = name.replace(/\.pdf$/, '.txt'); document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch { /* preview may block downloads */ }
    s.log({ type: 'Document', action: 'Downloaded', record: name })
    s.toast('Download started.')
  }
  return (
    <>
      <PageHead title="Documents" crumb="Documents" sub={`Documents the office has shared with you about ${poss(s.client.name)} care. Other records stay with the agency.`} />
      <div className="card">
        <div className="card-body">{s.documents.length === 0 ? <EmptyState icon={FileText} tone="neutral" title="Nothing shared yet" text="The office will add documents here." /> : s.documents.map(d => (
          <div key={d.id} className="list-row">
            <FileText size={18} color="var(--action-primary)" />
            <div className="grow" style={{ minWidth: 0 }}><div className="t-medium" style={{ wordBreak: 'break-word' }}>{d.name}</div><div className="t-caption t-muted">{d.kind} · shared by {d.sharedBy} on {long(d.date)} · {d.size}</div></div>
            <Button size="sm" variant="secondary" icon={Download} onClick={() => download(d.name)}>Download</Button>
          </div>))}</div>
      </div>
      <div className="hint row" style={{ gap: 6 }}><Info size={13} />Need a document that isn’t here? Ask the office with a request.</div>
    </>
  )
}

const KIND_ICON = { Caregiver: UserRound, 'Care plan': ClipboardList, Schedule: CalendarDays, Care: HeartHandshake }
/** News the office has approved for the family to see. */
export function Updates() {
  const s = useStore()
  const nav = useNavigate()
  const list = [...s.updates].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <>
      <PageHead title="Updates" crumb="Updates" sub={`News from the office about ${poss(s.client.name)} care.`} />
      <div className="card">
        <div className="card-body">{list.length === 0 ? <EmptyState icon={Megaphone} tone="neutral" title="No updates yet" text="News from the office shows here." /> : list.map(u => { const Icon = KIND_ICON[u.kind]; return (
          <div key={u.id} className="timeline-item">
            <div className="stat-icon tone-info" style={{ width: 36, height: 36, flexShrink: 0 }}><Icon size={16} /></div>
            <div className="grow">
              <div className="row wrap between" style={{ gap: 8 }}><span className="t-medium">{u.title}</span><span className="t-caption t-muted">{long(u.date)}</span></div>
              <div className="t-small" style={{ marginTop: 4 }}>{u.text}</div>
              <div className="row wrap" style={{ gap: 10, marginTop: 6 }}><span className="t-caption t-muted">From {u.by}</span>{u.link && <button className="link-btn t-small" onClick={() => nav(`${u.link}${u.link!.includes('?') ? '&' : '?'}from=/updates`)}>See more</button>}</div>
            </div>
          </div>) })}</div>
      </div>
    </>
  )
}
