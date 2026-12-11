import { useState } from "react"
import { useTranslation } from "react-i18next"
import { rateBook } from "@/api"
import type { BookDetail } from "@/lib/types"
import { errorMessage } from "@/lib/vocab"

const STARS = [1, 2, 3, 4, 5] as const

type Props = {
  book: BookDetail
  disabled?: boolean
  onBook: (book: BookDetail) => void
}

// Five stars under the title. Pressing the current rating again clears it.
export function BookRating({ book, disabled, onBook }: Props) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const rating = book.rating ?? null

  const rate = async (value: number) => {
    setBusy(true)
    setError(null)
    try {
      const next = value === rating ? null : value
      onBook({ ...book, ...(await rateBook(book.id, next)).book })
    } catch (e) {
      setError(errorMessage(t, e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="bs-rating">
      <div className="bs-rating__stars" role="group" aria-label={t("rating.label")}>
        {STARS.map((value) => (
          <button
            key={value}
            type="button"
            className="bs-rating__star"
            data-on={rating !== null && value <= rating ? true : undefined}
            aria-pressed={value === rating}
            aria-label={t("rating.stars", { count: value })}
            disabled={disabled || busy}
            onClick={() => rate(value)}
          >
            <span aria-hidden="true">{rating !== null && value <= rating ? "★" : "☆"}</span>
          </button>
        ))}
      </div>
      {error && <p className="bs-field__error">{error}</p>}
    </div>
  )
}
