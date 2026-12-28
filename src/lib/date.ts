export function localDayKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function streak(
  days: Readonly<Record<string, { sessions: number }>>,
  today: Date,
): number {
  let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  if ((days[localDayKey(cursor)]?.sessions ?? 0) < 1) {
    cursor = new Date(cursor.getTime())
    cursor.setDate(cursor.getDate() - 1)
  }
  let count = 0
  while ((days[localDayKey(cursor)]?.sessions ?? 0) >= 1) {
    count += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return count
}

export function weekRange(today: Date): { start: string; end: string } {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const day = start.getDay()
  start.setDate(start.getDate() - (day === 0 ? 6 : day - 1))
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  return { start: localDayKey(start), end: localDayKey(end) }
}

export function nowMilliseconds(): number {
  return Date.now()
}
