// Demo data for the CORLIVA Client / Family portal.
// The signed-in person is Susan Hale, daughter and authorised representative of Margaret Hale (North Branch).
// Everything is relative to "today" so the demo always looks current.
// The people, visits, care plan and requests are the same ones the Care Coordinator and Care Supervisor see.

export type Role = 'Agency Admin' | 'Care Coordinator' | 'Care Supervisor' | 'HR Officer' | 'Finance Officer' | 'Caregiver' | 'Client / Family'
export interface Branch { id: string; name: string }
export interface User { id: string; name: string; email: string; role: Role; branch: string; status: 'Invited' | 'Active' | 'Switched off'; phone: string }
export interface Note { by: string; at: string; text: string }

/** A person linked to a client. Seeing the client's information needs app access the agency has switched on (BR-09, FAM-01). */
export interface Account {
  personId: string; name: string; relationship: string; email: string; phone: string; clientId: string
  representative: boolean; access: 'No access' | 'Invited' | 'Active' | 'Removed'; invitedBy?: string; invitedOn?: string; removedReason?: string
}
export interface Client {
  id: string; name: string; branch: string; status: 'Active' | 'On hold' | 'Discharged'; coordinator: string
  services: string; since: string; address: string; statusReason?: string
}
/** Only what a family may see about a caregiver (FAM-02): first name, initial, job and whether they're the regular caregiver. */
export interface Caregiver { id: string; name: string; type: string }
export interface CarePlan { id: string; clientId: string; version: number; services: string[]; tasks: string[]; goals: string; hoursPerWeek: number; approvedBy: string; approvedDate: string; inUseFrom: string; reviewDate: string }
export type VisitStatus = 'Scheduled' | 'In progress' | 'Completed' | 'Cancelled'
export interface Visit {
  id: string; clientId: string; caregiverId: string | null; date: string; start: string; end: string; service: string
  status: VisitStatus; checkIn?: string; checkOut?: string; cancelReason?: string
  /** Only a visit the Care Supervisor has approved shows a summary to the family (FAM-03). */
  approval?: 'To review' | 'Sent back' | 'Approved'
  tasksDone?: string[]; tasksNotDone?: string[]
  changed?: string
}

/* ---- Requests: the same records the Care Coordinator answers in Family requests. They never change the schedule directly (FAM-06). ---- */
export type RequestType = 'Change a visit time' | 'Cancel a visit' | 'Add an extra visit' | 'Change caregiver' | 'Question'
export interface FamilyRequest {
  id: string; from: string; relationship: string; clientId: string; type: RequestType; text: string; preferred: string; visitId?: string
  date: string; time: string; status: 'New' | 'Waiting for family' | 'Approved' | 'Declined' | 'Answered'
  thread: { from: 'family' | 'agency'; by: string; at: string; text: string }[]
}
/** Documents the agency has chosen to share with the family (FAM-03). Internal documents never show here. */
export interface SharedDoc { id: string; clientId: string; name: string; kind: string; date: string; sharedBy: string; size: string }
/** Updates the office has approved for the family to see. */
export interface Update { id: string; clientId: string; date: string; title: string; text: string; by: string; link?: string; kind: 'Caregiver' | 'Care plan' | 'Schedule' | 'Care' }
export interface AuditEntry { id: string; at: string; actor: string; action: string; record: string; type: string; before?: string; after?: string; reason?: string }
/** Alerts are kept short on purpose — no health details, just "sign in to see" (BRD privacy rule). */
export interface Inbox { id: string; title: string; body: string; at: string; read: boolean; link: string; tone: 'danger' | 'warning' | 'info' | 'success' }

const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const addDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d) }
export const TODAY = addDays(0)
export const nowHM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}` }
const shift = (hm: string, mins: number) => { const [h, m] = hm.split(':').map(Number); const t = Math.max(0, Math.min(23 * 60 + 59, h * 60 + m + mins)); return `${pad(Math.floor(t / 60))}:${pad(t % 60)}` }
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const stampFor = (dayOffset: number, time: string) => { const d = new Date(); d.setDate(d.getDate() + dayOffset); return `${d.getDate()} ${MON[d.getMonth()]}, ${time}` }
const weekday = (d: string) => new Date(d + 'T12:00').toLocaleDateString('en-US', { weekday: 'long' })

export const branches: Branch[] = [{ id: 'north', name: 'North Branch' }, { id: 'south', name: 'South Branch' }]
export const users: User[] = [
  { id: 'u1', name: 'Aisha Rahman', email: 'aisha@royalityhomecare.com', role: 'Care Coordinator', branch: 'north', status: 'Active', phone: '(217) 555-0101' },
  { id: 'u2', name: 'Michael Brooks', email: 'michael@royalityhomecare.com', role: 'Care Supervisor', branch: 'all', status: 'Active', phone: '(217) 555-0102' },
]
export const AGENCY = { name: 'Royality Home Care', phone: '(217) 555-0100', outOfHours: '(217) 555-0199', email: 'hello@royalityhomecare.com', address: '210 Washington St, Springfield, IL 62701', hours: 'Monday to Friday, 8am to 6pm', timezone: 'Central Time' }

/* ---- People who can (or can't) sign in. Same people as the Coordinator's Contacts tab. ---- */
export const accounts: Account[] = [
  { personId: 'p1', name: 'Susan Hale', relationship: 'Daughter', email: 'susan.hale@example.com', phone: '(217) 555-0611', clientId: 'c1', representative: true, access: 'Active', invitedBy: 'Aisha Rahman', invitedOn: addDays(-360) },
  { personId: 'p4', name: 'Jim Fields', relationship: 'Son', email: 'jim.fields@example.com', phone: '(217) 555-0615', clientId: 'c5', representative: true, access: 'Invited', invitedBy: 'Aisha Rahman', invitedOn: addDays(-3) },
  { personId: 'p2', name: 'Tom Hale', relationship: 'Son', email: 'tom.hale@example.com', phone: '(217) 555-0612', clientId: 'c1', representative: false, access: 'No access' },
]
export const ME = accounts[0]

export const clients: Client[] = [
  { id: 'c1', name: 'Margaret Hale', branch: 'north', status: 'Active', coordinator: 'Aisha Rahman', services: 'Personal care, Medication reminders', since: 'Mar 2025', address: '14 Elm St, Springfield, IL 62701' },
  { id: 'c5', name: 'Dorothy Fields', branch: 'north', status: 'On hold', coordinator: 'Aisha Rahman', services: 'Personal care', since: 'Nov 2024', address: '31 Maple Dr, Springfield, IL 62704', statusReason: 'In hospital since 2 Nov' },
]
export const caregivers: Caregiver[] = [
  { id: 'g1', name: 'Grace Mensah', type: 'Certified aide' },
  { id: 'g9', name: 'Rosa Diaz', type: 'Home health aide' },
]
export const carePlans: CarePlan[] = [
  { id: 'cp1', clientId: 'c1', version: 2, services: ['Personal care', 'Medication reminders'], tasks: ['Help with bathing', 'Help getting dressed', 'Medication reminder', 'Prepare a meal'], goals: 'Stay safe and independent at home.', hoursPerWeek: 14, approvedBy: 'Michael Brooks', approvedDate: addDays(-183), inUseFrom: addDays(-183), reviewDate: addDays(-3) },
  { id: 'cp5', clientId: 'c5', version: 1, services: ['Personal care'], tasks: ['Help with bathing', 'Help getting dressed'], goals: 'Stay comfortable and safe at home.', hoursPerWeek: 10, approvedBy: 'Michael Brooks', approvedDate: addDays(-358), inUseFrom: addDays(-358), reviewDate: addDays(30) },
]

/* ---- Visits: every day 9:00–11:00 with Grace for Margaret (same as the Coordinator's schedule). ---- */
const REVIEW_DAYS = 5
function buildVisits(): Visit[] {
  const out: Visit[] = []
  const now = nowHM()
  let n = 8100
  const plan = carePlans[0]
  for (let day = -21; day <= 14; day++) {
    const d = new Date(); d.setDate(d.getDate() + day)
    n += 1
    const v: Visit = { id: 'v' + n, clientId: 'c1', caregiverId: 'g1', date: iso(d), start: '09:00', end: '11:00', service: 'Personal care', status: 'Scheduled' }
    if (day < 0 || (day === 0 && v.end <= now)) {
      v.status = 'Completed'; v.checkIn = shift(v.start, 2); v.checkOut = shift(v.end, 1)
      v.approval = day >= -REVIEW_DAYS || day === 0 ? 'To review' : 'Approved'
      v.tasksDone = [...plan.tasks]; v.tasksNotDone = []
      if (day === -8) { v.tasksDone = plan.tasks.filter(t => t !== 'Prepare a meal'); v.tasksNotDone = ['Prepare a meal'] }
    } else if (day === 0 && v.start <= now) { v.status = 'In progress'; v.checkIn = shift(v.start, 3) }
    out.push(v)
  }
  // Dorothy's last visits before she went into hospital (care is on hold now)
  for (let day = -40; day <= -23; day++) {
    const d = new Date(); d.setDate(d.getDate() + day)
    if (![1, 3, 5].includes(d.getDay())) continue
    n += 1
    out.push({ id: 'v' + n, clientId: 'c5', caregiverId: 'g9', date: iso(d), start: '10:00', end: '12:00', service: 'Personal care', status: 'Completed', checkIn: '10:02', checkOut: '12:01', approval: 'Approved', tasksDone: ['Help with bathing', 'Help getting dressed'], tasksNotDone: [] })
  }
  return out
}
export const visits: Visit[] = buildVisits()

const next = (minDay: number) => visits.filter(v => v.clientId === 'c1' && v.date >= addDays(minDay) && v.status === 'Scheduled').sort((a, b) => a.date.localeCompare(b.date))[0]
const m = next(2), c = next(6)
export const requests: FamilyRequest[] = [
  { id: 'f1', from: 'Susan Hale', relationship: 'Daughter', clientId: 'c1', type: 'Change a visit time', text: `Could Mum’s visit on ${m ? weekday(m.date) : 'Friday'} start at 10 instead of 9? She has an eye appointment first thing.`, preferred: '10:00 to 12:00', visitId: m?.id, date: TODAY, time: '09:10', status: 'New', thread: [] },
  { id: 'f5', from: 'Susan Hale', relationship: 'Daughter', clientId: 'c1', type: 'Cancel a visit', text: `We’re taking Mum to my sister’s for the day on ${c ? weekday(c.date) : 'Thursday'}, so she won’t need her morning visit.`, preferred: 'No visit that day', visitId: c?.id, date: addDays(-2), time: '19:40', status: 'Waiting for family', thread: [{ from: 'agency', by: 'Aisha Rahman', at: stampFor(-1, '10:15'), text: 'Thanks for letting us know. Will Margaret be home by the evening, or should we also cancel the next morning’s visit?' }] },
  { id: 'f4', from: 'Susan Hale', relationship: 'Daughter', clientId: 'c1', type: 'Change caregiver', text: 'Mum gets on really well with Grace. Can she keep Grace on weekdays?', preferred: 'Grace Mensah on weekdays', date: addDays(-6), time: '11:00', status: 'Approved', thread: [{ from: 'agency', by: 'Aisha Rahman', at: stampFor(-5, '09:30'), text: 'Yes — Grace is now her regular caregiver Monday to Friday.' }] },
  { id: 'f6', from: 'Susan Hale', relationship: 'Daughter', clientId: 'c1', type: 'Add an extra visit', text: 'Could someone come on Sunday evenings for an hour to help Mum get ready for bed?', preferred: 'Sundays 19:00 to 20:00', date: addDays(-20), time: '16:20', status: 'Declined', thread: [{ from: 'agency', by: 'Aisha Rahman', at: stampFor(-19, '11:05'), text: 'We’re sorry — we don’t have evening cover on Sundays at the moment. We’ll let you know as soon as we do.' }] },
]

export const documents: SharedDoc[] = [
  { id: 'sd1', clientId: 'c1', name: 'Service agreement (signed).pdf', kind: 'Service agreement', date: addDays(-370), sharedBy: 'Aisha Rahman', size: '240 KB' },
  { id: 'sd2', clientId: 'c1', name: 'Care plan — version 2.pdf', kind: 'Care plan', date: addDays(-183), sharedBy: 'Michael Brooks', size: '180 KB' },
  { id: 'sd3', clientId: 'c1', name: 'Welcome guide.pdf', kind: 'Guide', date: addDays(-370), sharedBy: 'Aisha Rahman', size: '1.2 MB' },
  { id: 'sd4', clientId: 'c1', name: 'How we look after your information.pdf', kind: 'Privacy notice', date: addDays(-370), sharedBy: 'Aisha Rahman', size: '95 KB' },
  { id: 'sd5', clientId: 'c5', name: 'Service agreement.pdf', kind: 'Service agreement', date: addDays(-360), sharedBy: 'Aisha Rahman', size: '230 KB' },
  { id: 'sd6', clientId: 'c5', name: 'Welcome guide.pdf', kind: 'Guide', date: addDays(-360), sharedBy: 'Aisha Rahman', size: '1.2 MB' },
]

export const updates: Update[] = [
  { id: 'up1', clientId: 'c1', date: addDays(-5), kind: 'Caregiver', title: 'Grace is Margaret’s regular caregiver on weekdays', text: 'As you asked, Grace Mensah now visits Margaret Monday to Friday.', by: 'Aisha Rahman', link: '/requests/f4' },
  { id: 'up2', clientId: 'c1', date: addDays(-183), kind: 'Care plan', title: 'Care plan updated', text: 'Medication reminders and help preparing a meal were added to Margaret’s care. Visits are 2 hours each morning.', by: 'Michael Brooks', link: '/care-plan' },
  { id: 'up3', clientId: 'c1', date: addDays(-370), kind: 'Care', title: 'Welcome to Royality Home Care', text: 'Margaret’s care started. Aisha Rahman is her care coordinator.', by: 'Aisha Rahman' },
  { id: 'up4', clientId: 'c5', date: addDays(-22), kind: 'Schedule', title: 'Care is paused while Dorothy is in hospital', text: 'We’ve paused Dorothy’s visits. Aisha will call you to plan when care restarts.', by: 'Aisha Rahman' },
]

export const audit: AuditEntry[] = []
export const inbox: Inbox[] = [
  { id: 'n1', title: 'The office replied to your request', body: 'Sign in to read it', at: 'Yesterday', read: false, link: '/requests/f5', tone: 'warning' },
  { id: 'n2', title: 'New update about Margaret', body: 'Sign in to see it', at: '5 days ago', read: true, link: '/updates', tone: 'info' },
]
export const prefs = { emailReplies: true, emailSchedule: true, emailSummaries: false }
