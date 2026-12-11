import { calendarCells, initialMonth } from "./calendar"
import type { StatsBook } from "./types"

const book = (id: string, finished_at: string): StatsBook => ({ id, title: id, author: null, formats: ["ebook"], finished_at, minutes: null })

it("lays a month out in whole weeks from the chosen first weekday", () => {
  // 1 March 2025 is a Saturday.
  const sunday = calendarCells(2025, 3, [])
  expect(sunday.length % 7).toBe(0)
  expect(sunday.findIndex((c) => c?.day === 1)).toBe(6)

  const monday = calendarCells(2025, 3, [])
  const fromMonday = calendarCells(2025, 3, [], 1)
  expect(fromMonday.findIndex((c) => c?.day === 1)).toBe(5)
  expect(monday.filter(Boolean)).toHaveLength(31)
})

it("puts each book on its UTC finish day", () => {
  const cells = calendarCells(2025, 3, [book("a", "2025-03-10T23:30:00Z"), book("b", "2025-03-10T01:00:00Z"), book("c", "2025-04-01T00:00:00Z")])
  expect(cells.find((c) => c?.day === 10)?.books.map((b) => b.id)).toEqual(["a", "b"])
  expect(cells.flatMap((c) => c?.books ?? [])).toHaveLength(2)
})

it("opens today's month this year and the latest month with a book otherwise", () => {
  expect(initialMonth(2026, [], new Date(2026, 5, 15))).toBe(6)
  expect(initialMonth(2024, [book("a", "2024-02-01T00:00:00Z"), book("b", "2024-09-30T12:00:00Z")], new Date(2026, 5, 15))).toBe(9)
  expect(initialMonth(2023, [], new Date(2026, 5, 15))).toBe(12)
})
