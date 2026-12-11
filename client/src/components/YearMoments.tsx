import { useTranslation } from "react-i18next"
import type { Moment } from "@/lib/types"
import { BookThumb } from "./BookThumb"

type Props = { year: number; moments: Moment[] }

const monthName = (lng: string, month: number) =>
  new Intl.DateTimeFormat(lng, { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2000, month - 1, 1)))

// The year's wrap-up: a row of cards with its firsts, records and favourites.
export function YearMoments({ year, moments }: Props) {
  const { t, i18n } = useTranslation()
  if (!moments.length) return null

  const card = (m: Moment) => {
    switch (m.kind) {
      case "first_book":
      case "last_book":
        return { value: m.book.title, note: m.book.author, book: m.book }
      case "longest_book":
        return { value: m.book.title, note: t("moments.pagesCount", { count: m.pages }), book: m.book }
      case "quickest_read":
        return { value: m.book.title, note: t("moments.days", { count: m.days }), book: m.book }
      case "busiest_month": {
        const name = monthName(i18n.language, m.month)
        return { value: name.charAt(0).toUpperCase() + name.slice(1), note: t("count.books", { count: m.count }) }
      }
      case "favorite_author":
        return { value: m.author, note: t("count.books", { count: m.count }) }
      case "top_genre":
        return { value: t(`genre.${m.genre}`), note: t("count.books", { count: m.count }) }
      case "pages":
        return { value: m.pages.toLocaleString(i18n.language), note: t("moments.pagesNote") }
    }
  }

  return (
    <section className="bs-moments" aria-labelledby="moments-title">
      <h2 className="bs-moments__title" id="moments-title">
        {t("moments.title", { year })}
      </h2>
      <ul className="bs-moments__list">
        {moments.map((m) => {
          const { value, note, book } = card(m)
          return (
            <li className={`bs-moment bs-moment--${m.kind}`} key={m.kind}>
              {book && <BookThumb book={book} className="bs-moment__cover" />}
              <span className="bs-moment__body">
                <span className="bs-moment__label">{t(`moments.${m.kind}`)}</span>
                <span className="bs-moment__value">{value}</span>
                {note && <span className="bs-moment__note">{note}</span>}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
