import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CalendarDays, CheckCircle2, XCircle, MessageSquare, Info, Clock, ShieldCheck } from 'lucide-react'
import { useStore, fmtDate } from '../data/store'
import { TODAY, addDays } from '../data/seed'
import { isOpen, isUpcoming, requestTone, requestWord, shortName, visitState, visitTone, poss } from '../data/family'
import { AlertBanner, Avatar, Button, CardHead, Chip, EmptyState, PageHead, Tabs } from '../components/ui'
import { DetailHead, VisitRow, useFrom } from '../components/FamilyBits'
import { mostCommon } from './Home'

export default function Visits() {
  const s = useStore()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'past' ? 'past' : 'coming'
  const coming = s.visits.filter(v => v.date >= TODAY && (v.status === 'Scheduled' || v.status === 'In progress')).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  const past = s.visits.filter(v => !coming.includes(v)).sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start))
  const list = tab === 'coming' ? coming : past
  const from = `/visits${tab === 'past' ? '?tab=past' : ''}`
  // Group by week so a long list is easy to read
  const groups = list.reduce<{ label: string; items: typeof list }[]>((acc, v) => {
    const label = weekLabel(v.date, tab === 'coming')
    const g = acc.find(x => x.label === label); if (g) g.items.push(v); else acc.push({ label, items: [v] })
    return acc
  }, [])
  return (
    <>
      <PageHead title="Visits" crumb="Visits" sub={`${poss(s.client.name)} visits. Changes are only made by the office — ask for one from any coming visit.`} />
      <div className="card">
        <Tabs tabs={[{ id: 'coming', label: 'Coming up', count: coming.length }, { id: 'past', label: 'Past', count: past.length }]} value={tab} onChange={t => setParams(t === 'past' ? { tab: 'past' } : {}, { replace: true })} />
        <div className="card-body col" style={{ gap: 16 }}>
          {list.length === 0 ? <EmptyState icon={CalendarDays} tone="neutral" title={tab === 'coming' ? 'No visits planned' : 'No past visits'} text={s.client.status === 'On hold' ? 'Care is paused. Visits restart when the office agrees a date with you.' : 'Visits show here once the office plans them.'} />
            : groups.map(g => <div key={g.label} className="col" style={{ gap: 8 }}><div className="t-caption t-muted" style={{ textTransform: 'uppercase', letterSpacing: '.04em', fontWeight: 600 }}>{g.label}</div>{g.items.map(v => <VisitRow key={v.id} v={v} from={from} />)}</div>)}
          {tab === 'past' && <div className="hint row" style={{ gap: 6 }}><Info size={13} />A summary of each visit shows once the office has checked it.</div>}
        </div>
      </div>
    </>
  )
}
const weekLabel = (d: string, ahead: boolean) => {
  if (d === TODAY) return 'Today'
  if (ahead) return d <= addDays(7) ? 'This week' : 'Next week'
  return d >= addDays(-7) ? 'Last 7 days' : 'Earlier'
}

export function VisitDetail() {
  const { id = '' } = useParams()
  const s = useStore()
  const nav = useNavigate()
  const back = useFrom('/visits', 'Visits')
  const v = s.visits.find(x => x.id === id)
  if (!v) return <div className="card"><EmptyState icon={CalendarDays} tone="neutral" title="We can’t find this visit" text="It may be an old link." action={<Button onClick={() => nav('/visits')}>See visits</Button>} /></div>
  const st = visitState(v)
  const g = s.caregiver(v.caregiverId)
  const regular = mostCommon(s.visits.filter(x => x.date >= addDays(-14)).map(x => x.caregiverId))
  const asks = s.requests.filter(r => r.visitId === v.id)
  const openAsk = asks.find(isOpen)
  const soon = isUpcoming(v) && v.date <= addDays(1)
  const here = `/visits/${v.id}`
  return (
    <>
      <DetailHead back={back} title={fmtDate(v.date, { weekday: 'long', day: 'numeric', month: 'long' })} crumb={fmtDate(v.date, { day: 'numeric', month: 'short' })} chips={<Chip tone={visitTone(st)}>{st}</Chip>}
        sub={`${v.start} – ${v.end} · ${v.service} · ${s.client.name}`}
        actions={isUpcoming(v) && !openAsk && <Button icon={MessageSquare} onClick={() => nav(`/requests/new?visit=${v.id}&from=${here}`)}>Ask for a change</Button>} />
      {openAsk && <AlertBanner tone="info" title="You’ve asked for a change to this visit" action={<Button size="sm" variant="secondary" onClick={() => nav(`/requests/${openAsk.id}?from=${here}`)}>See request</Button>}>{requestWord(openAsk.status)}. The visit stays as it is until the office confirms a change.</AlertBanner>}
      {soon && !openAsk && <AlertBanner tone="info" title="This visit is less than a day away">If you need to change it, please also phone {s.coordinator.name} on {s.coordinator.phone} so we see it in time.</AlertBanner>}
      {v.changed && <AlertBanner tone="success" title="Changed by the office">{v.changed}</AlertBanner>}
      {st === 'Cancelled' && <AlertBanner tone="warning" title="This visit didn’t go ahead">{v.cancelReason === 'Client asked to cancel' ? 'Cancelled as you asked.' : 'The office will have been in touch about it.'}</AlertBanner>}
      <div className="grid g-main-side" style={{ alignItems: 'start' }}>
        <div className="col" style={{ gap: 16 }}>
          {st === 'Finished' && <div className="card">
            <CardHead title="Visit summary" sub="Checked by the office." />
            <div className="card-body col" style={{ gap: 12 }}>
              <div className="row wrap" style={{ gap: 24 }}><div><div className="t-caption t-muted">Arrived</div><div className="t-h3">{v.checkIn}</div></div><div><div className="t-caption t-muted">Left</div><div className="t-h3">{v.checkOut}</div></div></div>
              <div className="t-small t-medium">What was done</div>
              {(v.tasksDone ?? []).map(t => <div key={t} className="row t-small" style={{ gap: 8 }}><CheckCircle2 size={15} color="var(--status-success)" />{t}</div>)}
              {(v.tasksNotDone ?? []).map(t => <div key={t} className="row t-small" style={{ gap: 8 }}><XCircle size={15} color="var(--status-warning)" />{t} — not done this time</div>)}
              {(v.tasksNotDone ?? []).length > 0 && <div className="t-caption t-muted">If you’d like to know why, ask {s.coordinator.name}.</div>}
            </div>
          </div>}
          {st === 'Being checked' && <div className="card card-pad row" style={{ gap: 12 }}><Clock size={18} color="var(--status-warning)" /><div><div className="t-medium">The office is checking this visit</div><div className="t-small t-muted">A summary of what was done shows here once it’s checked — usually within 2 working days.</div></div></div>}
          {st === 'Caregiver is there' && <div className="card card-pad row" style={{ gap: 12 }}><Clock size={18} color="var(--status-info)" /><div><div className="t-medium">{shortName(g?.name)} arrived at {v.checkIn}</div><div className="t-small t-muted">A summary shows here once the visit is finished and checked.</div></div></div>}
          {st === 'Coming up' && <div className="card card-pad col" style={{ gap: 8 }}>
            <div className="t-medium">Need something different?</div>
            <div className="t-small t-muted">You can ask for a different time, cancel this visit or ask for a different caregiver. Nothing changes until {s.coordinator.name} confirms it.</div>
            {!openAsk && <div><Button variant="secondary" icon={MessageSquare} onClick={() => nav(`/requests/new?visit=${v.id}&from=${here}`)}>Ask for a change</Button></div>}
          </div>}
          {asks.length > 0 && <div className="card">
            <CardHead title="Your requests about this visit" />
            <div className="card-body">{asks.map(r => <button key={r.id} className="list-row clickable-row" style={{ width: '100%', textAlign: 'left' }} onClick={() => nav(`/requests/${r.id}?from=${here}`)}><MessageSquare size={15} color="var(--text-muted)" /><div className="grow"><div className="t-small t-medium">{r.type}</div><div className="t-caption t-muted">{r.preferred || r.text}</div></div><Chip tone={requestTone(r.status)}>{requestWord(r.status)}</Chip></button>)}</div>
          </div>}
        </div>
        <div className="col" style={{ gap: 16 }}>
          <div className="card">
            <CardHead title="Caregiver" />
            <div className="card-body col" style={{ gap: 10 }}>
              {g && v.status !== 'Cancelled' ? <div className="row" style={{ gap: 12 }}><Avatar name={g.name} size="lg" /><div><div className="t-medium">{shortName(g.name)}</div><div className="t-caption t-muted">{g.type}</div>{regular === g.id && <Chip tone="success">Regular caregiver</Chip>}</div></div> : <div className="t-small t-muted">{v.status === 'Cancelled' ? 'No visit.' : 'To be confirmed — the office will let you know.'}</div>}
              <div className="row t-caption t-muted" style={{ gap: 6, alignItems: 'flex-start' }}><ShieldCheck size={13} style={{ marginTop: 2 }} />Every caregiver is checked and trained by the agency. To reach them, call the office.</div>
            </div>
          </div>
          <div className="card">
            <CardHead title="Visit details" />
            <div className="card-body"><dl className="kv" style={{ gridTemplateColumns: '100px 1fr' }}>
              <dt>Planned</dt><dd>{v.start} – {v.end}</dd><dt>Care</dt><dd>{v.service}</dd><dt>Where</dt><dd>{s.client.address}</dd>
            </dl></div>
          </div>
        </div>
      </div>
    </>
  )
}
