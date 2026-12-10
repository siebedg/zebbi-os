import { useMemo, useState } from 'react'
import {
  eachDayOfInterval,
  endOfMonth,
  format,
  parseISO,
  startOfMonth,
  addMonths,
  subMonths,
  getDate,
  getDay,
  isAfter,
  isBefore,
} from 'date-fns'
import { nl } from 'date-fns/locale'
import type { DailyEntry } from '../types'
import { useTheme } from '../hooks/useTheme'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { enrichEntry } from '../lib/sessions'
import { isValidDateStr } from '../lib/utils'
import {
  DEEP_WORK_FIELDS,
  SCHOOL_FILL_FIELDS,
  isLessonCell,
  schoolDaySplit,
  getRestStyle,
  formatFieldValue,
  getCellStyle,
  getEntryField,
  getVacationZone,
  isVacationDay,
} from '../lib/colors'
import {
  REST_WORK_FIELD_SET,
  REST_WORK_FIELDS,
  PROJECT_STRIPE_BG,
  PROJECT_STRIPE_TEXT,
  getDayOffKind,
  getDayOffLabel,
  isRestDay,
  restStripeBg,
  restStripeTitle,
} from '../lib/restDays'
import { isSchoolDay, schoolStripeTitle } from '../lib/schoolDays'
import { monthColumnAverageValues, monthColumnAverages } from '../lib/monthlyStats'
import { filterMonthColumns } from '../lib/fieldVisibility'
import { useFieldVisibility } from '../hooks/useFieldVisibility'
import { FieldVisibilityPanel } from './FieldVisibilityPanel'
import { Card, MonthNav } from './ui'

const DOW = ['Z', 'M', 'D', 'W', 'D', 'V', 'Z']

/** Eerste zichtbare maand (nov 2025 en eerder verborgen) */
const FIRST_VISIBLE_MONTH = startOfMonth(new Date(2025, 11, 1))

function clampVisibleMonth(d: Date): Date {
  const m = startOfMonth(d)
  return isBefore(m, FIRST_VISIBLE_MONTH) ? FIRST_VISIBLE_MONTH : m
}

export function MonthView({
  entries,
  onSelectDate,
}: {
  entries: DailyEntry[]
  onSelectDate?: (date: string) => void
}) {
  const [cursor, setCursor] = useState(() => clampVisibleMonth(new Date()))
  const { theme, indicatorMode } = useTheme()
  const isMobile = useMediaQuery('(max-width: 767px)')

  const canGoPrev = isAfter(cursor, FIRST_VISIBLE_MONTH)
  const isMayMemorial = cursor.getMonth() === 4
  const memorialCellOpacity = isMayMemorial ? 0.38 : 1

  const entryMap = useMemo(
    () =>
      new Map(
        entries.filter((e) => isValidDateStr(e.date)).map((e) => [e.date, enrichEntry(e)]),
      ),
    [entries],
  )

  const monthDays = useMemo(() => {
    const start = startOfMonth(cursor)
    const end = endOfMonth(cursor)
    return eachDayOfInterval({ start, end }).map((d) => format(d, 'yyyy-MM-dd'))
  }, [cursor])

  const monthLabel = format(cursor, 'MMMM yyyy', { locale: nl })
  const monthKey = format(cursor, 'yyyy-MM')
  const rowH = `calc((100dvh - 220px) / ${monthDays.length})`
  const stickyBg = 'bg-[var(--color-surface-overlay)]'
  const stickyCell = `sticky z-20 ${stickyBg}`

  const { visibility } = useFieldVisibility()
  const visibleColumns = useMemo(() => filterMonthColumns(visibility), [visibility])
  const visibleRestWorkFields = useMemo(
    () => REST_WORK_FIELDS.filter((key) => visibleColumns.some((col) => col.key === key)),
    [visibleColumns],
  )

  const columnAverages = useMemo(
    () => monthColumnAverages(monthKey, entries),
    [monthKey, entries],
  )
  const columnAvgValues = useMemo(
    () => monthColumnAverageValues(monthKey, entries),
    [monthKey, entries],
  )

  return (
    <div className="osc-fade-up space-y-3 pb-8">
      <MonthNav
        label={monthLabel}
        prevDisabled={!canGoPrev}
        onPrev={() => canGoPrev && setCursor((c) => clampVisibleMonth(subMonths(c, 1)))}
        onNext={() => setCursor((c) => addMonths(c, 1))}
      />

      <div className="flex flex-col items-center gap-2">
        <FieldVisibilityPanel className="w-full max-w-sm" />
        {isMobile && (
          <p className="text-xs text-[var(--color-muted)]">Swipe horizontaal voor alle kolommen →</p>
        )}
      </div>

      <Card
        className={`relative scroll-touch scrollbar-thin overflow-x-auto p-0 ${isMayMemorial ? 'bg-[var(--color-surface)]' : ''}`}
      >
        {isMayMemorial && (
          <div
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
            aria-hidden
          >
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 55% 45% at 50% 52%, color-mix(in srgb, var(--color-muted) 7%, transparent), transparent 72%)',
              }}
            />
            <span
              className="relative select-none font-serif italic tracking-[0.55em] text-[var(--color-muted)]"
              style={{
                fontSize: 'clamp(2.75rem, 7vw, 4.25rem)',
                fontWeight: 300,
                opacity: 0.15,
                textShadow: '0 1px 28px color-mix(in srgb, var(--color-muted) 25%, transparent)',
              }}
            >
              RIP
            </span>
          </div>
        )}
        <table className="w-full min-w-[64rem] table-fixed border-collapse text-[10px] leading-tight">
          <thead>
            <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-overlay)] text-left text-[var(--color-muted)]">
              <th className={`${stickyCell} left-0 w-8 border-r border-[var(--color-border)] px-1 py-2 font-medium`}>
                #
              </th>
              <th className={`${stickyCell} left-8 w-7 border-r border-[var(--color-border)] px-1 py-2 font-medium`}>
                D
              </th>
              {visibleColumns.map((col) => (
                <th
                  key={col.key}
                  className="px-1 py-2 font-medium"
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {monthDays.map((dateStr) => {
              const entry = entryMap.get(dateStr) ?? { date: dateStr }
              const d = parseISO(dateStr)
              const isToday = dateStr === format(new Date(), 'yyyy-MM-dd')
              const isVacation = isVacationDay(entry)
              const isRest = isRestDay(entry)
              const isSchool = isSchoolDay(entry)
              const isProject = isRest && getDayOffKind(entry) === 'project'
              const specialStyle = isProject
                ? { bg: PROJECT_STRIPE_BG, text: PROJECT_STRIPE_TEXT }
                : isRest || entry.dayType === 'travel'
                  ? getRestStyle(theme)
                  : null

              return (
                <tr
                  key={dateStr}
                  style={isMobile ? { minHeight: 30 } : { height: rowH, maxHeight: rowH }}
                  onClick={() => onSelectDate?.(dateStr)}
                  className={`border-b border-[var(--color-border)] ${
                    onSelectDate ? 'cursor-pointer hover:bg-[var(--color-surface-overlay)] active:bg-[var(--color-surface-overlay)]' : ''
                  } ${isToday ? 'bg-[var(--color-accent-soft)]' : ''}`}
                  title={isSchool ? schoolStripeTitle(entry) : isRest ? restStripeTitle(entry) : undefined}
                >
                  <td
                    className={`${stickyCell} left-0 border-r border-[var(--color-border)] text-center font-mono text-[var(--color-text)] ${isToday ? '!bg-[var(--color-accent-soft)]' : stickyBg}`}
                    style={{
                      background: specialStyle?.bg,
                      color: isProject ? PROJECT_STRIPE_TEXT : undefined,
                      opacity: isMayMemorial ? memorialCellOpacity : 1,
                    }}
                  >
                    {getDate(d)}
                  </td>
                  <td
                    className={`${stickyCell} left-8 border-r border-[var(--color-border)] text-center text-[var(--color-muted)] ${isToday ? '!bg-[var(--color-accent-soft)]' : specialStyle?.bg ? '' : stickyBg}`}
                    style={{
                      background: specialStyle?.bg,
                      color: isProject ? PROJECT_STRIPE_TEXT : undefined,
                      opacity: isMayMemorial ? memorialCellOpacity : 1,
                    }}
                  >
                    {DOW[getDay(d)]}
                  </td>
                  {visibleColumns.flatMap((col) => {
                    const restStripeStart = visibleRestWorkFields[0]
                    if (
                      isRest &&
                      REST_WORK_FIELD_SET.has(col.key) &&
                      col.key !== restStripeStart
                    ) {
                      return []
                    }
                    if (isRest && col.key === restStripeStart && visibleRestWorkFields.length > 0) {
                      return [
                        <td
                          key="rest-work-stripe"
                          colSpan={visibleRestWorkFields.length}
                          className="p-0"
                        >
                          <div
                            className="flex h-full min-h-[16px] items-center justify-center rounded-none font-semibold"
                            style={{
                              background: restStripeBg(entry),
                              color: PROJECT_STRIPE_TEXT,
                              opacity: memorialCellOpacity,
                            }}
                            title={restStripeTitle(entry)}
                          >
                            {isProject ? getDayOffLabel(entry) : null}
                          </div>
                        </td>,
                      ]
                    }

                    const val = getEntryField(entry, col.key)
                    const style = getCellStyle(col.key, val, entry, theme, indicatorMode)
                    const display = formatFieldValue(col.key, val, entry)
                    const zone = isVacation ? getVacationZone(col.key) : null
                    const schoolTtFill = isSchool && SCHOOL_FILL_FIELDS.has(col.key)
                    const flushBand =
                      zone || DEEP_WORK_FIELDS.has(col.key) || schoolTtFill
                    return (
                      <td key={col.key} className={flushBand ? 'p-0' : 'p-px'}>
                        <div
                          className={`flex h-full min-h-[16px] items-center justify-center font-medium tabular-nums ${
                            flushBand ? 'rounded-none' : 'rounded'
                          }`}
                          style={{
                            background: style.bg,
                            color: style.text,
                            opacity: memorialCellOpacity,
                          }}
                          title={
                            schoolTtFill
                              ? schoolStripeTitle(entry)
                              : display && isLessonCell(entry, col.key)
                                ? `${col.label}: ${display} (les)`
                                : display && col.key === 'totalDeepWork' && schoolDaySplit(entry)
                                  ? `Tot: ${display} (${schoolDaySplit(entry)!.deepWork}u deep work + ${schoolDaySplit(entry)!.lessons}u les)`
                                  : display
                                ? `${col.label}: ${display}`
                                : col.label
                          }
                        >
                          {display}
                        </div>
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-[var(--color-text)]/20 bg-[var(--color-surface-overlay)]">
              <td
                colSpan={2}
                className={`${stickyCell} left-0 border-r border-[var(--color-border)] px-1 py-2 text-center text-[9px] font-semibold uppercase tracking-wide text-[var(--color-muted)]`}
              >
                Gem.
              </td>
              {visibleColumns.map((col) => {
                const display = columnAverages[col.key] ?? '·'
                const rawVal = columnAvgValues[col.key]
                const style =
                  rawVal != null
                    ? getCellStyle(col.key, rawVal, undefined, theme, indicatorMode)
                    : { bg: 'transparent', text: 'var(--color-muted)' }
                const flushBand = DEEP_WORK_FIELDS.has(col.key)
                return (
                  <td key={col.key} className={flushBand ? 'p-0' : 'p-px'}>
                    <div
                      className={`flex min-h-[18px] items-center justify-center font-semibold tabular-nums ${
                        flushBand ? 'rounded-none' : 'rounded'
                      }`}
                      style={{
                        background: rawVal != null ? style.bg : undefined,
                        color: rawVal != null ? style.text : 'var(--color-muted)',
                        opacity: memorialCellOpacity,
                      }}
                      title={`Gem. ${col.label}`}
                    >
                      {display}
                    </div>
                  </td>
                )
              })}
            </tr>
          </tfoot>
        </table>
      </Card>
    </div>
  )
}
