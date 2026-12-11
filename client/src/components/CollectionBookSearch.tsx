import { useEffect, useId, useState } from "react"
import { useTranslation } from "react-i18next"
import { search } from "@/api"
import type { BookSummary } from "@/lib/types"

type Props = {
  inCollection: Set<string>
  disabled?: boolean
  onAdd: (book: BookSummary) => Promise<unknown>
}

export function CollectionBookSearch({ inCollection, disabled, onAdd }: Props) {
  const { t } = useTranslation()
  const id = useId()
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<BookSummary[]>([])

  const q = query.trim()
  useEffect(() => {
    if (q.length < 2) return
    let live = true
    const timer = window.setTimeout(() => {
      search(q)
        .then((r) => live && setResults(r.books))
        .catch(() => live && setResults([]))
    }, 250)
    return () => {
      live = false
      window.clearTimeout(timer)
    }
  }, [q])

  const shown = q.length < 2 ? [] : results.filter((b) => !inCollection.has(b.id))
  return (
    <div className="bs-collection-search">
      <label className="bs-field__label" htmlFor={id}>
        {t("collections.find")}
      </label>
      <input
        id={id}
        className="bs-field__input bs-field__input--plain"
        type="search"
        value={query}
        disabled={disabled}
        onChange={(e) => setQuery(e.target.value)}
      />
      {shown.length > 0 && (
        <ul className="bs-collection-search__results">
          {shown.map((book) => (
            <li key={book.id}>
              <span className="bs-collection-search__book">
                {book.title}
                {book.author && <span className="bs-collection-search__author">{book.author}</span>}
              </span>
              <button
                type="button"
                className="bs-btn bs-btn--quiet bs-btn--sm"
                disabled={disabled}
                onClick={() => onAdd(book)}
              >
                {t("collections.add")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
