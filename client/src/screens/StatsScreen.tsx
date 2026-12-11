import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { getStats } from "@/api"
import { GenreStar } from "@/components/GenreStar"
import { ReadingCalendar } from "@/components/ReadingCalendar"
import { ReadingChallenge } from "@/components/ReadingChallenge"
import { Ico } from "@/components/ui"
import { YearMoments } from "@/components/YearMoments"
import type { Stats } from "@/lib/types"
import { clothStyle } from "@/lib/cloth"
import "./StatsScreen.css"

const monthName = (lng: string, month: number, style: "long" | "short") =>
  new Intl.DateTimeFormat(lng, { month: style, timeZone: "UTC" }).format(new Date(Date.UTC(2000, month - 1, 1)))

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function StatsScreen() {
  const { t, i18n } = useTranslation()
  const [year, setYear] = useState<number | undefined>()
  const [stats, setStats] = useState<Stats | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let live = true
    getStats(year).then(
      (s) => {
        if (!live) return
        setStats(s)
        setError(false)
      },
      () => live && setError(true),
    )
    return () => {
      live = false
    }
  }, [year, attempt])

  const lng = i18n.language
  const thisYear = new Date().getFullYear()
  const current = stats?.year ?? year ?? thisYear
  const years = stats ? [...new Set([...stats.years, current, thisYear])].sort((a, b) => a - b) : []
  const idx = years.indexOf(current)
  const prev = idx > 0 ? years[idx - 1] : undefined
  const next = idx >= 0 && idx < years.length - 1 ? years[idx + 1] : undefined
  const loading = !stats || stats.year !== current

  const listened = stats?.listened ?? stats?.by_format.audio
  const read = stats?.read ?? stats?.by_format.ebook
  const summary = stats
    ? [
        t("stats.total", { year: stats.year, count: stats.total }),
        listened && t("stats.listened", { count: listened }),
        read && t("stats.read", { count: read }),
      ]
        .filter(Boolean)
        .join(" · ")
    : t("stats.title")

  return (
    <div className="bs-screen">
      <h1 className="bs-sr">{t("tabs.stats")}</h1>
      {error && (
        <div className="bs-banner bs-banner--error" role="alert">
          <p className="bs-banner__text">{t("stats.loadError")}</p>
          <button type="button" className="bs-btn bs-btn--quiet" onClick={() => setAttempt((n) => n + 1)}>
            {t("book.retry")}
          </button>
        </div>
      )}
      <section className="bs-year" aria-labelledby="year-sum">
        <div className="bs-year__top">
          <h2 className="bs-year__sum" id="year-sum" aria-live="polite">
            {summary}
          </h2>
          <div className="bs-year__switch">
            {prev && (
              <button
                type="button"
                className="bs-btn bs-btn--quiet bs-btn--sm"
                aria-label={t("stats.prevYear", { year: prev })}
                onClick={() => setYear(prev)}
              >
                {prev}
              </button>
            )}
            {next && (
              <button
                type="button"
                className="bs-btn bs-btn--quiet bs-btn--sm"
                aria-label={t("stats.nextYear", { year: next })}
                onClick={() => setYear(next)}
              >
                {next}
              </button>
            )}
          </div>
        </div>
        {stats && !loading && (
          <ReadingChallenge
            key={stats.year}
            year={stats.year}
            done={stats.total}
            goal={stats.goal?.books ?? null}
            onChange={(books) => setStats({ ...stats, goal: books ? { books } : null })}
          />
        )}
        <div className="bs-year__case">
          <div className={`bs-year__scroll${!loading && stats.total === 0 ? " is-empty" : ""}`} tabIndex={0} role="group" aria-label={t("stats.title")}>
            <div className="bs-year__months">
              {(loading ? Array.from({ length: 12 }, (_, i) => ({ month: i + 1, books: [] })) : stats.months).map((m) => {
                const count = m.books.length
                if (loading) {
                  return (
                    <span className="bs-stack" key={m.month} aria-hidden="true">
                      {Array.from({ length: (m.month * 7) % 3 + 1 }, (_, i) => (
                        <span className="bs-stack__book bs-cloth--blank" key={i} />
                      ))}
                    </span>
                  )
                }
                if (!count) return <span key={m.month} aria-hidden="true" />
                return (
                  <span
                    className="bs-stack"
                    key={m.month}
                    role="img"
                    aria-label={t("stats.month", { month: capitalize(monthName(lng, m.month, "long")), count })}
                  >
                    {m.books.map((b) => (
                      <span className={`bs-stack__book bs-cloth--${b.cloth ?? "blank"}`} style={clothStyle(b)} key={b.id}>
                        <Ico name={b.formats.includes("audio") ? "audio" : "ebook"} />
                      </span>
                    ))}
                  </span>
                )
              })}
              {!loading && stats.total === 0 && <p className="bs-year__empty">{t("stats.empty", { year: stats.year })}</p>}
            </div>
            <div className="bs-year__labels" aria-hidden="true">
              {Array.from({ length: 12 }, (_, i) => (
                <span key={i}>{monthName(lng, i + 1, "long").slice(0, 3)}</span>
              ))}
            </div>
          </div>
        </div>
        {stats && !loading && (
          <dl className="bs-year__foot">
            <div>
              <dt>{t("shelf.noDate")}</dt>
              <dd>{t("count.books", { count: stats.no_date_count })}</dd>
            </div>
            {stats.top_authors.length > 0 && (
              <div>
                <dt>{t("stats.topAuthors")}</dt>
                <dd>{stats.top_authors.map((a) => `${a.author} · ${a.count}`).join(", ")}</dd>
              </div>
            )}
          </dl>
        )}
        {stats && !loading && <ReadingCalendar key={stats.year} year={stats.year} books={stats.months.flatMap((m) => m.books)} />}
        {stats && !loading && stats.moments && <YearMoments year={stats.year} moments={stats.moments} />}
        {stats && !loading && stats.by_genre && <GenreStar counts={stats.by_genre} total={stats.total} />}
      </section>
    </div>
  )
}
