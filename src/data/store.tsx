import { createContext, useCallback, useContext, useEffect, useState, ReactNode, Dispatch, SetStateAction } from 'react'
import * as seed from './seed'
import type { AuditEntry } from './seed'

export type Tone = 'success' | 'danger' | 'info' | 'warning'
interface Toast { id: number; text: string; tone: Tone }

const ss = {
  get(k: string) { try { return sessionStorage.getItem(k) } catch { return null } },
  set(k: string, v: string) { try { sessionStorage.setItem(k, v) } catch { /* ignore */ } },
  del(k: string) { try { sessionStorage.removeItem(k) } catch { /* ignore */ } },
}
const DATA_PREFIX = 'corliva.fam.data.'

/** useState that is saved in sessionStorage, so demo changes survive a page refresh. */
function usePersist<T>(key: string, init: T): [T, Dispatch<SetStateAction<T>>] {
  const [v, setV] = useState<T>(() => {
    const raw = ss.get(DATA_PREFIX + key)
    if (raw) { try { return JSON.parse(raw) as T } catch { /* ignore */ } }
    return init
  })
  useEffect(() => { ss.set(DATA_PREFIX + key, JSON.stringify(v)) }, [key, v])
  return [v, setV]
}

/** Clears every saved demo change and reloads the original sample data. Keeps the user signed in. */
export function resetDemoData() {
  try { Object.keys(sessionStorage).filter(k => k.startsWith(DATA_PREFIX)).forEach(k => sessionStorage.removeItem(k)) } catch { /* ignore */ }
  window.location.reload()
}

export const stampNow = () => { const d = new Date(); return `${d.getDate()} ${d.toLocaleDateString('en-US', { month: 'short' })}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }

function useStoreValue() {
  const [signedIn, setSignedIn] = useState(ss.get('corliva.fam.auth') === '1')
  const [me, setMe] = usePersist('me', seed.ME)
  const agency = seed.AGENCY
  const [accounts, setAccounts] = usePersist('accounts', seed.accounts)
  const [visits] = usePersist('visits', seed.visits)
  const [requests, setRequests] = usePersist('requests', seed.requests)
  const [updates] = usePersist('updates', seed.updates)
  const [audit, setAudit] = usePersist('audit', seed.audit)
  const [inboxAll, setInboxAll] = usePersist('inbox', seed.inbox)
  const [prefs, setPrefs] = usePersist('prefs', seed.prefs)
  const [offline, setOffline] = usePersist<boolean>('offline', false)
  const [toasts, setToasts] = useState<Toast[]>([])

  const toast = useCallback((text: string, tone: Tone = 'success') => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, text, tone }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3600)
  }, [])

  /** Keep a record of a change. */
  const log = useCallback((e: Omit<AuditEntry, 'id' | 'at' | 'actor'>) => {
    setAudit(a => [{ id: 'au' + Date.now() + Math.random(), at: stampNow(), actor: me.name, ...e }, ...a])
  }, [setAudit, me.name])

  const account = accounts.find(a => a.personId === me.personId) ?? me
  /** The client this person is linked to. Only shown when the agency has switched their access on (FAM-01, FAM-08, BR-09). */
  const hasAccess = account.access === 'Active'
  const client = seed.clients.find(c => c.id === account.clientId)!
  const caregiver = (id: string | null | undefined) => seed.caregivers.find(g => g.id === id)
  const coordinator = seed.users.find(u => u.name === client.coordinator)!
  const mine = <T extends { clientId: string }>(xs: T[]) => hasAccess ? xs.filter(x => x.clientId === client.id) : []
  // Alerts only for Margaret's family (Susan); other demo people start with none
  const inbox = me.personId === seed.ME.personId ? inboxAll : []
  const setInbox = setInboxAll

  /** Demo: Susan (has access), Jim (invited — sets up his account) or Tom (contact only, no access). */
  const signIn = (personId: string = seed.ME.personId) => { setMe(accounts.find(a => a.personId === personId) ?? seed.ME); setSignedIn(true); ss.set('corliva.fam.auth', '1') }
  const signOut = () => { setSignedIn(false); ss.del('corliva.fam.auth') }

  return {
    signedIn, signIn, signOut, me: account, setMe, accounts, setAccounts, hasAccess, agency, client, caregiver, coordinator, users: seed.users,
    visits: mine(visits), requests: mine(requests), setRequests, updates: mine(updates), documents: mine(seed.documents), carePlan: mine(seed.carePlans)[0],
    prefs, setPrefs, offline, setOffline, audit, log, inbox, setInbox, toasts, toast,
  }
}

export type Store = ReturnType<typeof useStoreValue>
const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue()
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore must be used inside StoreProvider')
  return v
}

export const fmtDate = (isoDate: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) => {
  if (!isoDate) return ''
  const [y, m, d] = isoDate.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', opts)
}
/** Shows a stored note time: ISO dates become "12 Nov", stamps are shown as they are. */
export const showAt = (at: string) => /^\d{4}-\d\d-\d\d$/.test(at) ? fmtDate(at, { day: 'numeric', month: 'short' }) : at
export const hoursBetween = (a: string, b: string) => { const [h1, m1] = a.split(':').map(Number); const [h2, m2] = b.split(':').map(Number); return ((h2 * 60 + m2) - (h1 * 60 + m1)) / 60 }
