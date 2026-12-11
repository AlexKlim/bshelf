import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import type { BookDetail, CollectionRef } from "@/lib/types"
import { CollectionPicker } from "./CollectionPicker"
import "./BookCollections.css"

type Props = {
  book: BookDetail
  disabled?: boolean
  onBook: (book: BookDetail) => void
}

export function BookCollections({ book, disabled, onBook }: Props) {
  const { t } = useTranslation()
  const [picking, setPicking] = useState(false)
  const collections = book.collections ?? []
  const change = (next: CollectionRef[]) => onBook({ ...book, collections: next })

  return (
    <section className="bs-book-collections" aria-labelledby="book-collections">
      <h2 className="bs-page__h" id="book-collections">
        {t("collections.inBook")}
      </h2>
      {collections.length > 0 && (
        <ul className="bs-book-collections__list">
          {collections.map((c) => (
            <li key={c.id}>
              <Link to={`/collections/${c.id}`} className="bs-book-collections__chip">
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {picking ? (
        <CollectionPicker
          bookId={book.id}
          selected={collections}
          disabled={disabled}
          onChange={change}
          onDone={() => setPicking(false)}
        />
      ) : (
        <div>
          <button type="button" className="bs-btn bs-btn--quiet bs-btn--sm" disabled={disabled} onClick={() => setPicking(true)}>
            {t("collections.addTo")}
          </button>
        </div>
      )}
    </section>
  )
}
