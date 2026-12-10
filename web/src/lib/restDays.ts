import type { DailyEntry, DayOffKind } from '../types'
import { REST_DATES } from '../types'

/** Foc%, DW1–DW5, Tot, TT — één doorlopende rust-streep in maandweergave */
export const REST_WORK_FIELDS = [
  'avgFocus',
  'deepWork1',
  'deepWork2',
  'deepWork3',
  'deepWork4',
  'deepWork5',
  'totalDeepWork',
  'timetable',
] as const

export const REST_WORK_FIELD_SET = new Set<string>(REST_WORK_FIELDS)

/** Intended rest day */
export const REST_STRIPE_BG = '#4A86E8'
/** Day off that wasn't the plan — darker teal */
export const REST_OTHER_STRIPE_BG = '#2E7480'
/** Full day on one project — the gold of the Anegria site */
export const PROJECT_STRIPE_BG = '#F4D06F'
export const PROJECT_STRIPE_TEXT = '#3D2F05'

/** Days filled in here as project day; wins over the day type saved in the log. */
const PROJECT_DAYS: Record<string, string> = {
  '2026-12-09': 'Anegria website',
}

export function isProjectDate(date: string): boolean {
  return date in PROJECT_DAYS
}

export function isKnownRestDate(date: string): boolean {
  return isProjectDate(date) || (REST_DATES as readonly string[]).includes(date)
}

export function isRestDay(entry: Pick<DailyEntry, 'date' | 'dayType'>): boolean {
  if (isProjectDate(entry.date)) return true
  if (entry.dayType === 'school') return false
  return entry.dayType === 'rest' || isKnownRestDate(entry.date)
}

export function getDayOffKind(
  entry: Pick<DailyEntry, 'date' | 'dayType' | 'dayOffKind'>,
): DayOffKind {
  if (entry.dayOffKind) return entry.dayOffKind
  return isProjectDate(entry.date) ? 'project' : 'planned'
}

export function getDayOffLabel(
  entry: Pick<DailyEntry, 'date' | 'dayType' | 'dayOffKind' | 'dayOffLabel'>,
): string | undefined {
  const kind = getDayOffKind(entry)
  if (kind === 'planned') return undefined
  const label = entry.dayOffLabel?.trim()
  return label || (kind === 'project' ? PROJECT_DAYS[entry.date] : undefined)
}

export function dayOffStripeBg(kind: DayOffKind): string {
  if (kind === 'project') return PROJECT_STRIPE_BG
  return kind === 'other' ? REST_OTHER_STRIPE_BG : REST_STRIPE_BG
}

export function restStripeBg(
  entry: Pick<DailyEntry, 'date' | 'dayType' | 'dayOffKind'>,
): string {
  return dayOffStripeBg(getDayOffKind(entry))
}

export function restStripeTitle(
  entry: Pick<DailyEntry, 'date' | 'dayType' | 'dayOffKind' | 'dayOffLabel'>,
): string {
  const kind = getDayOffKind(entry)
  const label = getDayOffLabel(entry)
  if (kind === 'project') return label ? `Projectdag: ${label}` : 'Projectdag'
  if (kind === 'other') {
    return label ? `Day off — ${label}` : 'Day off (niet gepland)'
  }
  return 'Rustdag'
}

export function clearWorkFields(entry: DailyEntry): DailyEntry {
  const e = { ...entry }
  delete e.sessions
  delete e.avgFocus
  delete e.totalHoursWorked
  delete e.totalHoursNet
  delete e.timetable
  delete e.deepWork1
  delete e.deepWork2
  delete e.deepWork3
  delete e.deepWork4
  delete e.deepWork5
  delete e.deepWork6
  delete e.totalDeepWork
  return e
}

export function applyRestDay(entry: DailyEntry): DailyEntry {
  if (!isRestDay(entry)) return entry
  const kind = getDayOffKind(entry)
  const next: DailyEntry = {
    ...entry,
    dayType: 'rest',
    dayOffKind: kind,
  }
  const label = getDayOffLabel(entry)
  if (label) next.dayOffLabel = label
  else delete next.dayOffLabel
  return clearWorkFields(next)
}
