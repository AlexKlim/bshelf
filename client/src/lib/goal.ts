// How many books should be finished by today to stay on pace for the goal.
export function expectedByToday(year: number, goal: number, today = new Date()) {
  if (today.getFullYear() !== year) return today.getFullYear() > year ? goal : 0
  const start = Date.UTC(year, 0, 1)
  const end = Date.UTC(year + 1, 0, 1)
  const now = Date.UTC(year, today.getMonth(), today.getDate() + 1)
  return Math.floor((goal * (now - start)) / (end - start))
}
