import { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { calendarCells, initialMonth } from "@/lib/calendar"
import type { StatsBook } from "@/lib/types"
import { BookThumb } from "./BookThumb"

type Props = { year: number; books: StatsBook[] }

const MAX_COVERS = 2

// One month of the year as a calendar; each day shows the covers of the books finished that day.
export function ReadingCalendar({ year, books }: Props) {
  const { t, i18n } = useTranslation()
  const lng = i18n.language
  const [month, setMonth] = useState(() => initialMonth(year, books))
  const [picked, setPicked] = useState<number | null>(null)
  const weekStart = lng.startsWith("ru") ? 1 : 0

  const cells = useMemo(() => calendarCells(year, month, books, weekStart), [year, month, books, weekStart])
  const inMonth = cells.reduce((sum, c) => sum + (c?.books.length ?? 0), 0)
  const day = (d: number, style: "long" | "short" = "long") =>
    new Intl.DateTimeFormat(lng, { day: "numeric", month: style, timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, d)))
  const title = new Intl.DateTimeFormat(lng, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, 1)))
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(lng, { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 7 + weekStart + i))),
  )
  const pickedBooks = picked ? cells.find((c) => c?.day === picked)?.books ?? [] : []

  const go = (to: number) => {
    setMonth(to)
    setPicked(null)
  }

  return (
    <section className="bs-cal" aria-labelledby="cal-title">
      <div className="bs-cal__head">
        <h2 className="bs-cal__title" id="cal-title">
          <span className="bs-cal__month">{title}</span>
          <span className="bs-cal__count">{t("calendar.count", { count: inMonth })}</span>
        </h2>
        <div className="bs-cal__nav">
          <button
            type="button"
            className="bs-btn bs-btn--quiet bs-btn--sm"
            aria-label={t("calendar.prev")}
            disabled={month === 1}
            onClick={() => go(month - 1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="bs-btn bs-btn--quiet bs-btn--sm"
            aria-label={t("calendar.next")}
            disabled={month === 12}
            onClick={() => go(month + 1)}
          >
            ›
          </button>
        </div>
      </div>
      <div className="bs-cal__grid" role="grid" aria-labelledby="cal-title">
        <div className="bs-cal__week" role="row">
          {weekdays.map((w) => (
            <span className="bs-cal__weekday" role="columnheader" key={w}>
              {w}
            </span>
          ))}
        </div>
        {Array.from({ length: cells.length / 7 }, (_, row) => (
          <div className="bs-cal__week" role="row" key={row}>
            {cells.slice(row * 7, row * 7 + 7).map((cell, i) => {
              if (!cell) return <span className="bs-cal__day is-out" role="gridcell" key={i} />
              const count = cell.books.length
              if (!count) {
                return (
                  <span className="bs-cal__day" role="gridcell" key={i}>
                    <span className="bs-cal__num">{cell.day}</span>
                  </span>
                )
              }
              return (
                <span className="bs-cal__day has-books" role="gridcell" key={i}>
                  <button
                    type="button"
                    className={`bs-cal__pick${picked === cell.day ? " is-picked" : ""}`}
                    aria-pressed={picked === cell.day}
                    aria-label={t("calendar.day", { day: day(cell.day), titles: cell.books.map((b) => b.title).join(", ") })}
                    onClick={() => setPicked(picked === cell.day ? null : cell.day)}
                  >
                    {cell.books.slice(0, MAX_COVERS).map((b, n) => (
                      <BookThumb key={b.id} book={b} className={`bs-cal__cover bs-cal__cover--${n}`} />
                    ))}
                    <span className="bs-cal__num">{cell.day}</span>
                    {count > MAX_COVERS && <span className="bs-cal__more">+{count - MAX_COVERS}</span>}
                  </button>
                </span>
              )
            })}
          </div>
        ))}
      </div>
      {picked && pickedBooks.length > 0 && (
        <div className="bs-cal__picked" aria-live="polite">
          <p className="bs-cal__date">{day(picked)}</p>
          <ul className="bs-cal__list">
            {pickedBooks.map((b) => (
              <li key={b.id}>
                <BookThumb book={b} className="bs-cal__listcover" />
                <span>
                  <span className="bs-cal__booktitle">{b.title}</span>
                  {b.author && <span className="bs-cal__author">{b.author}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {inMonth === 0 && <p className="bs-cal__empty">{t("calendar.empty")}</p>}
    </section>
  )
}
