import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { MessageSquare, Plus, Send, Clock3, CalendarX, CalendarPlus, UserRoundCog, HelpCircle, CheckCircle2, XCircle, Info, Phone } from 'lucide-react'
import { useStore, fmtDate, stampNow } from '../data/store'
import { FamilyRequest, RequestType, TODAY, addDays, nowHM } from '../data/seed'
import { isOpen, isUpcoming, requestTone, requestWord } from '../data/family'
import { AlertBanner, Button, CardHead, Chip, EmptyState, Field, Input, PageHead, Select, Tabs, Textarea } from '../components/ui'
import { DetailHead, useFrom, useOnline } from '../components/FamilyBits'

const TYPES: { type: RequestType; icon: typeof Clock3; text: string }[] = [
  { type: 'Change a visit time', icon: Clock3, text: 'Move a visit to a different time' },
  { type: 'Cancel a visit', icon: CalendarX, text: 'A visit that isn’t needed' },
  { type: 'Add an extra visit', icon: CalendarPlus, text: 'One more visit on a day you choose' },
  { type: 'Change caregiver', icon: UserRoundCog, text: 'Ask for a different or the same caregiver' },
  { type: 'Question', icon: HelpCircle, text: 'Anything else you’d like to ask' },
]
const short = (d: string) => fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' })

export default function Requests() {
  const s = useStore()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'done' ? 'done' : 'open'
  const open = s.requests.filter(isOpen).sort((a, b) => Number(b.status === 'Waiting for family') - Number(a.status === 'Waiting for family') || (b.date + b.time).localeCompare(a.date + a.time))
  const done = s.requests.filter(r => !isOpen(r)).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
  const list = tab === 'open' ? open : done
  return (
    <>
      <PageHead title="Requests" crumb="Requests" sub="Ask the office for a change or a question. Your request never changes a visit by itself — the care coordinator checks it and confirms." actions={<Button icon={Plus} onClick={() => nav('/requests/new')}>Ask for a change</Button>} />
      <div className="card">
        <Tabs tabs={[{ id: 'open', label: 'Open', count: open.length }, { id: 'done', label: 'Done', count: done.length }]} value={tab} onChange={t => setParams(t === 'done' ? { tab: 'done' } : {}, { replace: true })} />
        <div className="card-body">{list.length === 0 ? <EmptyState icon={MessageSquare} tone="neutral" title={tab === 'open' ? 'No open requests' : 'Nothing here yet'} text="Ask for a change any time." action={tab === 'open' ? <Button icon={Plus} onClick={() => nav('/requests/new')}>Ask for a change</Button> : undefined} /> : list.map(r => {
          const v = s.visits.find(x => x.id === r.visitId)
          return (
            <button key={r.id} className="list-row clickable-row" style={{ width: '100%', textAlign: 'left', alignItems: 'flex-start' }} onClick={() => nav(`/requests/${r.id}?from=/requests${tab === 'done' ? '?tab=done' : ''}`)}>
              <MessageSquare size={16} color="var(--text-muted)" style={{ marginTop: 2 }} />
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="t-medium">{r.type}{v ? ` · ${short(v.date)}` : ''}</div>
                <div className="t-small t-muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.text}</div>
                <div className="t-caption t-muted">Sent {fmtDate(r.date, { day: 'numeric', month: 'short' })} by {r.from}{r.thread.length ? ` · ${r.thread.length} message${r.thread.length > 1 ? 's' : ''}` : ''}</div>
              </div>
              <Chip tone={requestTone(r.status)}>{requestWord(r.status)}</Chip>
            </button>) })}</div>
      </div>
    </>
  )
}

/** Ask for a change (FAM-04, User Flow 8 step 2). Full screen so it's easy on a phone. */
export function NewRequest() {
  const s = useStore()
  const nav = useNavigate()
  const online = useOnline()
  const [params] = useSearchParams()
  const back = useFrom('/requests', 'Requests')
  const upcoming = s.visits.filter(isUpcoming).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
  const pre = upcoming.find(v => v.id === params.get('visit'))
  const [type, setType] = useState<RequestType | ''>(TYPES.find(t => t.type === params.get('type'))?.type ?? '')
  const [visitId, setVisitId] = useState(pre?.id ?? '')
  const [from, setFrom] = useState(''); const [to, setTo] = useState('')
  const [day, setDay] = useState(addDays(2))
  const [who, setWho] = useState('')
  const [text, setText] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const needsVisit = type === 'Change a visit time' || type === 'Cancel a visit'
  const showVisit = needsVisit || type === 'Change caregiver' || type === 'Question'
  const v = upcoming.find(x => x.id === visitId)
  const dup = visitId ? s.requests.find(r => r.visitId === visitId && isOpen(r)) : undefined
  const errs = {
    type: !type ? 'Choose what you’d like.' : '',
    visit: needsVisit && !visitId ? 'Choose the visit.' : '',
    dup: dup ? 'You already have an open request about this visit.' : '',
    time: type === 'Change a visit time' || type === 'Add an extra visit' ? (!from || !to ? 'Choose the start and finish times.' : to <= from ? 'The finish time must be after the start time.' : '') : '',
    day: type === 'Add an extra visit' && (!day || day < TODAY || (day === TODAY && from && from <= nowHM())) ? 'Choose a day and time that hasn’t passed.' : '',
    who: type === 'Change caregiver' && !who.trim() ? 'Say who or what you’d prefer.' : '',
    text: text.trim().length < 10 ? 'Tell us a little more (at least 10 letters).' : '',
  }
  const preferred = type === 'Change a visit time' ? `${from} to ${to}` : type === 'Cancel a visit' ? 'No visit that day' : type === 'Add an extra visit' ? `${short(day)}, ${from} to ${to}` : type === 'Change caregiver' ? who.trim() : ''
  const send = () => {
    setTried(true); if (Object.values(errs).some(Boolean) || busy) return
    if (!online()) return
    setBusy(true)
    const d = new Date()
    const r: FamilyRequest = { id: 'f' + (100 + s.requests.length + 1) + d.getSeconds(), from: s.me.name, relationship: s.me.relationship, clientId: s.client.id, type: type as RequestType, text: text.trim(), preferred, visitId: showVisit && visitId ? visitId : undefined, date: TODAY, time: nowHM(), status: 'New', thread: [] }
    s.setRequests(x => [r, ...x])
    s.log({ type: 'Request', action: `Asked: ${r.type}`, record: r.id })
    s.toast(`Sent to ${s.coordinator.name}. We’ll let you know when they reply.`)
    nav(`/requests/${r.id}?from=/requests`, { replace: true })
  }
  return (
    <>
      <DetailHead back={back} title="Ask for a change" crumb="New request" sub={`For ${s.client.name}. ${s.coordinator.name} will look at it and reply here.`} />
      {s.client.status === 'On hold' && <AlertBanner tone="info" title="Care is paused">You can still ask a question or ask about restarting care.</AlertBanner>}
      <div className="grid g-main-side" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="card-body col" style={{ gap: 18 }}>
            <Field label="What would you like?" required error={tried ? errs.type || undefined : undefined}>
              <div className="grid g-2" style={{ gap: 10 }}>{TYPES.map(t => (
                <label key={t.type} className={`choice-card ${type === t.type ? 'on' : ''}`}>
                  <input type="radio" name="type" checked={type === t.type} onChange={() => setType(t.type)} />
                  <t.icon size={18} color="var(--action-primary)" /><span><span className="t-small t-medium" style={{ display: 'block' }}>{t.type}</span><span className="t-caption t-muted">{t.text}</span></span>
                </label>))}</div>
            </Field>
            {type && showVisit && <Field label={needsVisit ? 'Which visit?' : 'Which visit? (if it’s about one)'} required={needsVisit} error={tried ? (errs.visit || errs.dup) || undefined : undefined}>
              <Select value={visitId} onChange={e => setVisitId(e.target.value)} options={[{ value: '', label: needsVisit ? 'Choose a visit' : 'Not about one visit' }, ...upcoming.map(x => ({ value: x.id, label: `${fmtDate(x.date, { weekday: 'long', day: 'numeric', month: 'short' })} · ${x.start}–${x.end}` }))]} />
              {dup && <Link className="t-caption" to={`/requests/${dup.id}`}>See your open request</Link>}
            </Field>}
            {type === 'Add an extra visit' && <Field label="Which day?" required error={tried ? errs.day || undefined : undefined}><Input type="date" min={TODAY} value={day} onChange={e => setDay(e.target.value)} /></Field>}
            {(type === 'Change a visit time' || type === 'Add an extra visit') && <div className="grid g-2">
              <Field label={type === 'Change a visit time' ? 'New start time' : 'Start'} required error={tried ? errs.time || undefined : undefined}><Input type="time" value={from} onChange={e => setFrom(e.target.value)} /></Field>
              <Field label={type === 'Change a visit time' ? 'New finish time' : 'Finish'} required><Input type="time" value={to} onChange={e => setTo(e.target.value)} /></Field>
            </div>}
            {type === 'Change caregiver' && <Field label="Who or what would you prefer?" required error={tried ? errs.who || undefined : undefined} helper="For example the same caregiver every day, or a female caregiver."><Input value={who} onChange={e => setWho(e.target.value)} /></Field>}
            {type && <Field label={type === 'Question' ? 'Your question' : 'Tell us more'} required error={tried ? errs.text || undefined : undefined}><Textarea value={text} onChange={e => setText(e.target.value)} placeholder={type === 'Cancel a visit' ? 'For example: Mum is going to my sister’s for the day.' : 'Anything that helps the office understand.'} /></Field>}
          </div>
        </div>
        <div className="col" style={{ gap: 16 }}>
          <div className="card">
            <CardHead title="Your request" />
            <div className="card-body col" style={{ gap: 10 }}>
              <dl className="kv" style={{ gridTemplateColumns: '90px 1fr' }}>
                <dt>For</dt><dd>{s.client.name}</dd><dt>What</dt><dd>{type || '—'}</dd>
                {v && <><dt>Visit</dt><dd>{short(v.date)} · {v.start}–{v.end}</dd></>}
                {preferred && <><dt>You’d like</dt><dd>{preferred}</dd></>}
                <dt>Goes to</dt><dd>{s.coordinator.name}</dd>
              </dl>
              {v && v.date <= addDays(1) && <div className="hint row" style={{ gap: 6 }}><Phone size={12} />This visit is soon — please also phone {s.coordinator.phone}.</div>}
              <Button icon={Send} disabled={busy} onClick={send}>{busy ? 'Sending…' : 'Send to the office'}</Button>
            </div>
          </div>
          <HowItWorks />
        </div>
      </div>
    </>
  )
}

function HowItWorks() {
  const s = useStore()
  return (
    <div className="card">
      <CardHead title="How requests work" />
      <div className="card-body col t-small" style={{ gap: 8 }}>
        <span className="row" style={{ gap: 8, alignItems: 'flex-start' }}><Info size={14} style={{ marginTop: 3 }} />Nothing changes until {s.coordinator.name} confirms it. They check a caregiver is free and the change suits {s.client.name.split(' ')[0]}’s care.</span>
        <span className="row" style={{ gap: 8, alignItems: 'flex-start' }}><MessageSquare size={14} style={{ marginTop: 3 }} />They may ask you a question first. You’ll see it here{s.prefs.emailReplies ? ' and get an email' : ''}.</span>
        <span className="row" style={{ gap: 8, alignItems: 'flex-start' }}><Phone size={14} style={{ marginTop: 3 }} /><span>Urgent, or less than a day away? Phone <span style={{ whiteSpace: 'nowrap' }}>{s.coordinator.phone}</span>.</span></span>
      </div>
    </div>
  )
}

export function RequestDetail() {
  const { id = '' } = useParams()
  const s = useStore()
  const nav = useNavigate()
  const online = useOnline()
  const back = useFrom('/requests', 'Requests')
  const [reply, setReply] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const r = s.requests.find(x => x.id === id)
  if (!r) return <div className="card"><EmptyState icon={MessageSquare} tone="neutral" title="We can’t find this request" text="It may be an old link." action={<Button onClick={() => nav('/requests')}>See requests</Button>} /></div>
  const v = s.visits.find(x => x.id === r.visitId)
  const here = `/requests/${r.id}`
  const steps = ['Sent', 'With the office', ...(r.status === 'Waiting for family' || r.thread.some(t => t.from === 'agency') && isOpen(r) ? ['Your reply'] : []), 'Answer']
  const at = r.status === 'New' ? (r.thread.some(t => t.from === 'family') ? 1 : 1) : r.status === 'Waiting for family' ? 2 : steps.length - 1
  const last = r.thread.filter(t => t.from === 'agency').slice(-1)[0]
  const send = () => {
    setTried(true); if (reply.trim().length < 2 || busy) return
    if (!online()) return
    setBusy(true)
    const msg = { from: 'family' as const, by: s.me.name, at: stampNow(), text: reply.trim() }
    s.setRequests(x => x.map(y => y.id === r.id ? { ...y, status: 'New', thread: [...y.thread, msg] } : y))
    s.log({ type: 'Request', action: 'Replied to the office', record: r.id })
    s.toast(r.status === 'Waiting for family' ? 'Reply sent. It’s back with the office.' : 'Message sent to the office.')
    setReply(''); setTried(false); setBusy(false)
  }
  return (
    <>
      <DetailHead back={back} title={r.type} crumb={r.type} chips={<Chip tone={requestTone(r.status)}>{requestWord(r.status)}</Chip>} sub={`For ${s.client.name} · sent ${fmtDate(r.date, { day: 'numeric', month: 'short', year: 'numeric' })} at ${r.time} by ${r.from}`} />
      <div className="card card-pad"><div className="stepper" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>{steps.map((x, k) => (
        <div key={x} className={`stp ${k < at ? 'done' : k === at ? 'now' : ''}`}><span className="stp-dot">{k < at ? <CheckCircle2 size={16} /> : k + 1}</span><span className="stp-txt"><span className="stp-name">{x === 'Answer' && !isOpen(r) ? requestWord(r.status) : x}</span></span></div>))}</div></div>
      {r.status === 'Waiting for family' && last && <AlertBanner tone="warning" title={`${last.by} asked you`}>{last.text}</AlertBanner>}
      {r.status === 'Approved' && <AlertBanner tone="success" title="Approved">The office has made the change.{v ? ' The visit below shows what’s planned now.' : ''}</AlertBanner>}
      {r.status === 'Declined' && <AlertBanner tone="danger" title="Not possible this time">{last?.text ?? 'The office will be in touch.'}</AlertBanner>}
      <div className="grid g-main-side" style={{ alignItems: 'start' }}>
        <div className="col" style={{ gap: 16 }}>
          <div className="card">
            <CardHead title="What you asked" />
            <div className="card-body col" style={{ gap: 10 }}>
              <div className="t-small">“{r.text}”</div>
              <dl className="kv" style={{ gridTemplateColumns: '110px 1fr' }}>
                {r.preferred && <><dt>You’d like</dt><dd>{r.preferred}</dd></>}
                {v && <><dt>The visit</dt><dd><Link to={`/visits/${v.id}?from=${here}`}>{fmtDate(v.date, { weekday: 'long', day: 'numeric', month: 'short' })} · {v.start}–{v.end}</Link></dd></>}
                <dt>Sent by</dt><dd>{r.from} ({r.relationship.toLowerCase()})</dd>
              </dl>
            </div>
          </div>
          <div className="card">
            <CardHead title="Messages" sub={`Between you and ${s.coordinator.name}`} />
            <div className="card-body col" style={{ gap: 10 }}>
              {r.thread.length === 0 && <div className="t-small t-muted">No messages yet. {s.coordinator.name} will reply here.</div>}
              {r.thread.map((t, k) => <div key={k} className={`bubble ${t.from === 'family' ? 'mine' : ''}`}><div className="t-small">{t.text}</div><div className="t-caption t-muted">{t.by} · {t.at}</div></div>)}
              {isOpen(r) ? <div className="col" style={{ gap: 8, marginTop: 6 }}>
                <Field label={r.status === 'Waiting for family' ? 'Your reply' : 'Add a message'} error={tried && reply.trim().length < 2 ? 'Write your message first.' : undefined}><Textarea value={reply} onChange={e => setReply(e.target.value)} placeholder={r.status === 'Waiting for family' ? 'Type your answer' : 'Anything else the office should know'} /></Field>
                <div><Button icon={Send} disabled={busy} onClick={send}>{r.status === 'Waiting for family' ? 'Send reply' : 'Send message'}</Button></div>
              </div> : <div className="hint">This request is closed. To ask something else, start a new request.</div>}
            </div>
          </div>
        </div>
        <div className="col" style={{ gap: 16 }}>
          {r.status === 'Approved' && v && <div className="card"><CardHead title="Visit now" /><div className="card-body"><button className="list-row clickable-row" style={{ width: '100%', textAlign: 'left' }} onClick={() => nav(`/visits/${v.id}?from=${here}`)}>{fmtDate(v.date, { weekday: 'short', day: 'numeric', month: 'short' })} · {v.start}–{v.end}</button></div></div>}
          {!isOpen(r) && <div className="card card-pad row" style={{ gap: 10 }}>{r.status === 'Declined' ? <XCircle size={18} color="var(--status-danger)" /> : <CheckCircle2 size={18} color="var(--status-success)" />}<div className="t-small">{r.status === 'Approved' ? 'Done. Any change shows on the visits page.' : r.status === 'Declined' ? 'Nothing was changed.' : 'Answered.'}</div></div>}
          <HowItWorks />
        </div>
      </div>
    </>
  )
}
