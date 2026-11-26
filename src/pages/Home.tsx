import { useNavigate } from 'react-router-dom'
import { Phone, Mail, Clock3, MessageSquare, ClipboardList, FileText, Megaphone, ShieldAlert, Lock, CalendarDays, Plus, Siren, ChevronRight } from 'lucide-react'
import { useStore, fmtDate } from '../data/store'
import { TODAY, addDays } from '../data/seed'
import { isOpen, isUpcoming, requestTone, requestWord, shortName, visitState, visitTone, poss } from '../data/family'
import { AlertBanner, Avatar, Button, CardHead, Chip, EmptyState, PageHead } from '../components/ui'
import { VisitRow } from '../components/FamilyBits'

export default function Home() {
  const s = useStore()
  const nav = useNavigate()
  if (!s.hasAccess) return <NoAccess />
  const c = s.client
  const first = c.name.split(' ')[0]
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const today = s.visits.filter(v => v.date === TODAY && v.status !== 'Cancelled')
  const now = today.find(v => v.status === 'In progress')
  const nextV = s.visits.filter(isUpcoming).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0]
  const focus = now ?? nextV
  const week = s.visits.filter(v => v.date > TODAY && v.date <= addDays(7)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  const waiting = s.requests.filter(r => r.status === 'Waiting for family')
  const open = s.requests.filter(isOpen)
  const g = focus && s.caregiver(focus.caregiverId)
  const regular = s.caregiver(mostCommon(s.visits.filter(v => v.date >= addDays(-14)).map(v => v.caregiverId)))
  return (
    <>
      <PageHead title="Home" crumb="Home" />
      <section className="hero">
        <div className="t-display" style={{ fontSize: 24 }}>{greet}, {s.me.name.split(' ')[0]}</div>
        <div style={{ opacity: .92, marginTop: 4 }}>{poss(c.name)} care with {s.agency.name}</div>
        <span className="hero-note"><CalendarDays size={15} />{c.status === 'On hold' ? 'Care is paused at the moment.' : now ? `${shortName(g?.name)} is with ${first} now` : nextV ? `Next visit ${nextV.date === TODAY ? 'today' : fmtDate(nextV.date, { weekday: 'long' })} at ${nextV.start}${g ? ` with ${shortName(g.name)}` : ''}` : 'No visits planned yet.'}</span>
        <img src="./images/corliva-symbol-light.svg" alt="" aria-hidden />
      </section>
      {c.status === 'On hold' && <AlertBanner tone="warning" title="Care is paused">{c.statusReason}. Visits restart when {s.coordinator.name} has agreed a date with you.</AlertBanner>}
      {waiting.map(r => <AlertBanner key={r.id} tone="warning" title="The office is waiting for your reply" action={<Button size="sm" onClick={() => nav(`/requests/${r.id}?from=/`)}>Reply</Button>}>{r.thread.filter(t => t.from === 'agency').slice(-1)[0]?.text}</AlertBanner>)}

      <div className="grid g-main-side" style={{ alignItems: 'start' }}>
        <div className="col" style={{ gap: 16 }}>
          {focus && <div className="card card-pad col" style={{ gap: 14 }}>
            <div className="row between wrap" style={{ gap: 8 }}><span className="t-caption t-muted" style={{ textTransform: 'uppercase', letterSpacing: '.04em', fontWeight: 600 }}>{now ? 'Visit happening now' : focus.date === TODAY ? 'Today’s visit' : 'Next visit'}</span><Chip tone={visitTone(visitState(focus))}>{visitState(focus)}</Chip></div>
            <div className="row wrap" style={{ gap: 16 }}>
              <div><div className="t-h2">{focus.start} – {focus.end}</div><div className="t-small t-muted">{fmtDate(focus.date, { weekday: 'long', day: 'numeric', month: 'long' })} · {focus.service}</div></div>
              <div className="grow" />
              <div className="row" style={{ gap: 10 }}><Avatar name={g?.name ?? '?'} /><div><div className="t-medium">{shortName(g?.name)}</div><div className="t-caption t-muted">{g?.type}{g && regular?.id === g.id ? ' · regular caregiver' : ''}</div></div></div>
            </div>
            {now && <div className="t-small t-muted">Arrived at {now.checkIn}. A summary shows here once the office has checked the visit.</div>}
            <div className="row wrap" style={{ gap: 8 }}><Button variant="secondary" onClick={() => nav(`/visits/${focus.id}?from=/`)}>See visit</Button>{!now && <Button variant="secondary" icon={MessageSquare} onClick={() => nav(`/requests/new?visit=${focus.id}&from=/`)}>Ask for a change</Button>}</div>
          </div>}
          <div className="card">
            <CardHead title="Next 7 days" action={<button className="link-btn" onClick={() => nav('/visits')}>All visits</button>} />
            <div className="card-body col" style={{ gap: 8 }}>{week.length === 0 ? <EmptyState icon={CalendarDays} tone="neutral" title="No visits planned" text={c.status === 'On hold' ? 'Visits are paused while care is on hold.' : 'The office will add visits here.'} /> : week.map(v => <VisitRow key={v.id} v={v} from="/" />)}</div>
          </div>
        </div>
        <div className="col" style={{ gap: 16 }}>
          <div className="card">
            <CardHead title="Your requests" action={<button className="link-btn" onClick={() => nav('/requests')}>All</button>} />
            <div className="card-body">
              {open.length === 0 ? <div className="t-small t-muted">Nothing open.</div> : open.map(r => (
                <button key={r.id} className="list-row clickable-row" style={{ width: '100%', textAlign: 'left' }} onClick={() => nav(`/requests/${r.id}?from=/`)}>
                  <MessageSquare size={15} color="var(--text-muted)" /><div className="grow"><div className="t-small t-medium">{r.type}</div><div className="t-caption t-muted">Sent {fmtDate(r.date, { day: 'numeric', month: 'short' })}</div></div><Chip tone={requestTone(r.status)}>{requestWord(r.status)}</Chip></button>))}
              <Button style={{ marginTop: 12, width: '100%' }} icon={Plus} onClick={() => nav('/requests/new?from=/')}>Ask for a change</Button>
            </div>
          </div>
          <div className="card">
            <CardHead title="Latest from the office" action={<button className="link-btn" onClick={() => nav('/updates')}>All</button>} />
            <div className="card-body">{s.updates.slice(0, 2).map(u => <div key={u.id} className="note"><div className="t-small t-medium">{u.title}</div><div className="t-caption t-muted">{fmtDate(u.date, { day: 'numeric', month: 'short', year: 'numeric' })} · {u.by}</div></div>)}</div>
          </div>
          <div className="card card-pad col" style={{ gap: 6 }}>
            {[{ to: '/care-plan', icon: ClipboardList, label: 'Care plan', sub: s.carePlan ? `${s.carePlan.services.join(', ')} · ${s.carePlan.hoursPerWeek} hours a week` : '' }, { to: '/documents', icon: FileText, label: 'Documents', sub: `${s.documents.length} shared with you` }, { to: '/updates', icon: Megaphone, label: 'Updates', sub: 'News about care from the office' }].map(x => (
              <button key={x.to} className="list-row clickable-row" style={{ width: '100%', textAlign: 'left' }} onClick={() => nav(x.to)}><x.icon size={16} color="var(--action-primary)" /><div className="grow"><div className="t-small t-medium">{x.label}</div><div className="t-caption t-muted">{x.sub}</div></div><ChevronRight size={14} /></button>))}
          </div>
          <ContactCard />
        </div>
      </div>
    </>
  )
}

export function ContactCard() {
  const s = useStore()
  return (
    <div className="card">
      <CardHead title="Contact us" />
      <div className="card-body col" style={{ gap: 10 }}>
        <div className="row" style={{ gap: 10 }}><Avatar name={s.coordinator.name} /><div><div className="t-small t-medium">{s.coordinator.name}</div><div className="t-caption t-muted">{s.client.name.split(' ')[0]}’s care coordinator</div></div></div>
        <a className="row t-small t-medium" style={{ gap: 8 }} href={`tel:${s.coordinator.phone.replace(/\D/g, '')}`}><Phone size={14} />{s.coordinator.phone}</a>
        <a className="row t-small t-medium" style={{ gap: 8 }} href={`mailto:${s.agency.email}`}><Mail size={14} />{s.agency.email}</a>
        <div className="row t-caption t-muted" style={{ gap: 8 }}><Clock3 size={13} />Office: {s.agency.hours} · out of hours {s.agency.outOfHours}</div>
        <div className="row t-caption" style={{ gap: 8, color: 'var(--status-danger)' }}><Siren size={13} />In an emergency, call 911 first.</div>
      </div>
    </div>
  )
}

/** Contact details alone don't give access (BR-09). A removed person loses access straight away (FAM-08). */
function NoAccess() {
  const s = useStore()
  const removed = s.me.access === 'Removed'
  return (
    <div className="card" style={{ maxWidth: 640, margin: '24px auto' }}>
      <EmptyState icon={removed ? ShieldAlert : Lock} tone="warning" title={removed ? 'Your access has been removed' : 'You don’t have access yet'}
        text={removed ? `You can no longer see ${poss(s.client.name)} information.${s.me.removedReason ? ` Reason: ${s.me.removedReason}.` : ''} If you think this is a mistake, call ${s.coordinator.name} on ${s.coordinator.phone}.`
          : `You’re listed as ${poss(s.client.name)} ${s.me.relationship.toLowerCase()}, but being a contact doesn’t give access to their care information. ${s.client.name} or their representative needs to ask ${s.coordinator.name} on ${s.coordinator.phone} to invite you.`} />
    </div>
  )
}

const mostCommon = (xs: (string | null)[]) => { const m = new Map<string, number>(); xs.forEach(x => x && m.set(x, (m.get(x) ?? 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null }
export { mostCommon }
