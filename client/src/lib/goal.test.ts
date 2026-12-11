import { expectedByToday } from "./goal"

it("spreads the goal over the days of the year", () => {
  expect(expectedByToday(2026, 365, new Date(2026, 0, 1))).toBe(1)
  expect(expectedByToday(2026, 12, new Date(2026, 6, 2))).toBe(6)
  expect(expectedByToday(2026, 12, new Date(2026, 11, 31))).toBe(12)
})

it("expects the whole goal for a past year and nothing for a future one", () => {
  expect(expectedByToday(2025, 20, new Date(2026, 3, 1))).toBe(20)
  expect(expectedByToday(2027, 20, new Date(2026, 3, 1))).toBe(0)
})
