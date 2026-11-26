import { useState } from 'react'
import { Lock, Eye, EyeOff, Smartphone, LogOut, RotateCcw, CheckCircle2, XCircle, Phone } from 'lucide-react'
import { poss } from '../data/family'
import { useStore, resetDemoData, fmtDate } from '../data/store'
import { ContactCard } from './Home'
import { AlertBanner, Button, CardHead, ConfirmDialog, Field, Input, PageHead, Toggle } from '../components/ui'

export default function Account() {
  const s = useStore()
  const [pw, setPw] = useState({ now: '', next: '', again: '' })
  const [show, setShow] = useState(false)
  const [tried, setTried] = useState(false)
  const [resetting, setResetting] = useState(false)
  const pwErr = !pw.now ? 'Enter your current password.' : pw.next.length < 8 ? 'Your new password needs at least 8 characters.' : !/[0-9]/.test(pw.next) || !/[A-Za-z]/.test(pw.next) ? 'Use at least one letter and one number.' : pw.next !== pw.again ? 'The two new passwords don’t match.' : ''

  return (
    <>
      <PageHead title="My account" crumb="My account" sub="Your details, what you can see, emails and your password." />
      <div className="grid g-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <CardHead title="Your details" />
          <div className="card-body"><dl className="kv" style={{ gridTemplateColumns: '110px 1fr' }}>
            <dt>Name</dt><dd>{s.me.name}</dd><dt>Relationship</dt><dd>{s.me.relationship} of {s.client.name}</dd>
            <dt>Email</dt><dd>{s.me.email}</dd><dt>Phone</dt><dd>{s.me.phone}</dd>
          </dl><div className="hint row" style={{ gap: 6, marginTop: 10 }}><Phone size={12} />To change these, call {s.coordinator.name} on {s.coordinator.phone}.</div></div>
        </div>
        <div className="card">
          <CardHead title="Your access" />
          <div className="card-body col" style={{ gap: 10 }}>
            {s.hasAccess ? <>
              <div className="t-small">You can see <b>{poss(s.client.name)}</b> care{s.me.representative ? ' as their representative' : ''}. Access was given by {s.me.invitedBy}{s.me.invitedOn ? ` on ${fmtDate(s.me.invitedOn, { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}.</div>
              <div className="t-caption t-muted">What you can see</div>
              {['Visits, and who is coming', 'Visit summaries the office has checked', 'The care plan in use', 'Documents shared with you', 'Your requests and the office’s replies'].map(x => <div key={x} className="row t-small" style={{ gap: 8 }}><CheckCircle2 size={14} color="var(--status-success)" />{x}</div>)}
              <div className="t-caption t-muted">Kept private</div>
              {['Staff pay and internal records', 'Investigations and staff notes', 'Other clients'].map(x => <div key={x} className="row t-small" style={{ gap: 8 }}><XCircle size={14} color="var(--text-muted)" />{x}</div>)}
              <div className="hint">If access is removed, you stop seeing {s.client.name.split(' ')[0]}’s information straight away.</div>
            </> : <div className="t-small">{s.me.access === 'Removed' ? 'Your access has been removed.' : 'You don’t have access to care information yet.'} Call {s.coordinator.name} on {s.coordinator.phone}.</div>}
          </div>
        </div>
      </div>
      {s.hasAccess && <div className="card">
        <CardHead title="Emails" sub="Emails only say there’s something new — sign in to read it. They never include care details." />
        <div className="card-body col" style={{ gap: 14 }}>
          {([['emailReplies', 'When the office replies to a request'], ['emailSchedule', 'When a visit is changed or cancelled'], ['emailSummaries', 'When a visit summary is ready']] as const).map(([k, label]) => (
            <div key={k} className="row between" style={{ gap: 12 }}><span className="t-small">{label}</span><Toggle on={s.prefs[k]} label={label} onChange={v => { s.setPrefs(p => ({ ...p, [k]: v })); s.toast(v ? 'Emails switched on' : 'Emails switched off') }} /></div>))}
        </div>
      </div>}
      <div className="card">
        <CardHead title="Change password" />
        <div className="card-body col" style={{ gap: 16, maxWidth: 620 }}>
          {tried && pwErr && <AlertBanner tone="danger" title="Password not changed">{pwErr}</AlertBanner>}
          <Field label="Current password"><Input icon={Lock} type={show ? 'text' : 'password'} value={pw.now} onChange={e => setPw({ ...pw, now: e.target.value })} /></Field>
          <Field label="New password" helper="At least 8 characters, with a letter and a number."><Input icon={Lock} type={show ? 'text' : 'password'} value={pw.next} onChange={e => setPw({ ...pw, next: e.target.value })} /></Field>
          <Field label="New password again"><Input icon={Lock} type={show ? 'text' : 'password'} value={pw.again} onChange={e => setPw({ ...pw, again: e.target.value })} /></Field>
          <div className="row between wrap">
            <button className="link-btn row" style={{ gap: 6 }} onClick={() => setShow(!show)}>{show ? <EyeOff size={15} /> : <Eye size={15} />}{show ? 'Hide passwords' : 'Show passwords'}</button>
            <Button onClick={() => { setTried(true); if (pwErr) return; setPw({ now: '', next: '', again: '' }); setTried(false); s.log({ type: 'Access', action: 'Changed own password', record: s.me.name }); s.toast('Password changed') }}>Change password</Button>
          </div>
          <div className="divider" />
          <div className="t-h3">Where you’re signed in</div>
          <div className="list-row" style={{ marginTop: 0 }}><Smartphone size={18} color="var(--text-muted)" /><div className="grow"><div className="t-medium">This phone or computer</div><div className="t-caption t-muted">Active now</div></div><span className="chip chip-success">This device</span></div>
          <div><Button variant="secondary" icon={LogOut} onClick={() => { s.log({ type: 'Access', action: 'Signed out of other devices', record: s.me.name }); s.toast('Signed out everywhere else') }}>Sign out of all other devices</Button></div>
        </div>
      </div>
      <div className="card card-pad row between wrap">
        <div><div className="t-h3">Try it: no internet</div><div className="t-small t-muted">For this preview. Shows what happens with no signal — nothing is sent and you’re told clearly.</div></div>
        <Toggle on={s.offline} label="Pretend there is no internet" onChange={v => s.setOffline(v)} />
      </div>
      <div className="card card-pad row between wrap">
        <div><div className="t-h3">Demo data</div><div className="t-small t-muted">Your changes in this preview are saved for this browser session. Reset to start again with the original sample data.</div></div>
        <Button variant="secondary" icon={RotateCcw} onClick={() => setResetting(true)}>Reset demo data</Button>
      </div>
      {s.hasAccess && <div className="hide-desktop"><ContactCard /></div>}
      {resetting && <ConfirmDialog title="Reset demo data?" text="All changes you made in this preview will be removed and the original sample data comes back. You stay signed in." confirm="Reset demo data" danger onClose={() => setResetting(false)} onConfirm={resetDemoData} />}
    </>
  )
}
