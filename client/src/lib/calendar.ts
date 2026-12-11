import type { StatsBook } from "./types"

export type CalendarCell = { day: number; books: StatsBook[] } | null

// Finish dates come as UTC timestamps; the server groups months in UTC too.
const parts = (iso: string) => {
  const d = new Date(iso)
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }
}

// The month to open: today's month for the current year, else the latest month with a finished book.
export function initialMonth(year: number, books: StatsBook[], today = new Date()) {
  if (today.getFullYear() === year) return today.getMonth() + 1
  const months = books.map((b) => parts(b.finished_at)).filter((p) => p.year === year).map((p) => p.month)
  return months.length ? Math.max(...months) : 12
}

// Whole weeks covering the month: null pads the days before the 1st and after the last day.
export function calendarCells(year: number, month: number, books: StatsBook[], weekStart = 0): CalendarCell[] {
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() - weekStart + 7) % 7
  const byDay = new Map<number, StatsBook[]>()
  for (const b of books) {
    const p = parts(b.finished_at)
    if (p.year !== year || p.month !== month) continue
    byDay.set(p.day, [...(byDay.get(p.day) ?? []), b])
  }
  const cells: CalendarCell[] = Array.from({ length: lead }, () => null)
  for (let day = 1; day <= days; day++) cells.push({ day, books: byDay.get(day) ?? [] })
  while (cells.length % 7) cells.push(null)
  return cells
}
