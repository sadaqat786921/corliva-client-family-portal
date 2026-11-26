import { FamilyRequest, TODAY, Visit, nowHM } from './seed'
import type { ChipTone } from '../components/ui'

/** How a visit looks to the family. A finished visit only shows a summary once the Care Supervisor has approved it (FAM-03). */
export type FamilyVisitState = 'Coming up' | 'Caregiver is there' | 'Finished' | 'Being checked' | 'Cancelled'
export function visitState(v: Visit): FamilyVisitState {
  if (v.status === 'Cancelled') return 'Cancelled'
  if (v.status === 'In progress') return 'Caregiver is there'
  if (v.status === 'Completed') return v.approval === 'Approved' ? 'Finished' : 'Being checked'
  return 'Coming up'
}
export const visitTone = (s: FamilyVisitState): ChipTone => s === 'Finished' ? 'success' : s === 'Caregiver is there' ? 'info' : s === 'Being checked' ? 'warning' : s === 'Cancelled' ? 'danger' : 'neutral'
export const isUpcoming = (v: Visit) => v.status === 'Scheduled' && (v.date > TODAY || (v.date === TODAY && v.start > nowHM()))

/** Request status in the family's words. The office's words for the same records: New / Waiting for family / Approved / Declined / Answered. */
export const requestWord = (s: FamilyRequest['status']) => s === 'New' ? 'With the office' : s === 'Waiting for family' ? 'Waiting for your reply' : s === 'Declined' ? 'Not possible' : s
export const requestTone = (s: FamilyRequest['status']): ChipTone => s === 'Approved' || s === 'Answered' ? 'success' : s === 'Declined' ? 'danger' : s === 'Waiting for family' ? 'warning' : 'info'
export const isOpen = (r: FamilyRequest) => r.status === 'New' || r.status === 'Waiting for family'

/** "Grace M." — families see a caregiver's first name and initial only. */
export const shortName = (name?: string) => name ? `${name.split(' ')[0]} ${name.split(' ')[1]?.[0] ?? ''}.`.trim() : 'To be confirmed'

/** "Margaret Hale’s", "Dorothy Fields’" */
export const poss = (name: string) => name.endsWith('s') ? `${name}’` : `${name}’s`
