import { useTranslation } from "react-i18next"
import { clothStyle } from "@/lib/cloth"
import type { BookSummary } from "@/lib/types"
import { Ico } from "./ui"

type Props = {
  book: BookSummary
  disabled?: boolean
  onOpen: (book: BookSummary) => void
  onRemove: (book: BookSummary) => void
}

export function CollectionBookItem({ book, disabled, onOpen, onRemove }: Props) {
  const { t } = useTranslation()
  return (
    <li className="bs-collection-book">
      <button type="button" className="bs-collection-book__open" data-book={book.id} onClick={() => onOpen(book)}>
        {book.cover_url ? (
          <img className="bs-collection-book__cover" src={book.cover_url} alt="" loading="lazy" />
        ) : (
          <span className={`bs-collection-book__cover bs-cloth--${book.cloth}`} style={clothStyle(book)} aria-hidden="true">
            {book.title}
          </span>
        )}
        <span className="bs-collection-book__title">{book.title}</span>
        {book.author && <span className="bs-collection-book__author">{book.author}</span>}
      </button>
      <button
        type="button"
        className="bs-iconbtn bs-collection-book__remove"
        aria-label={t("collections.remove", { title: book.title })}
        disabled={disabled}
        onClick={() => onRemove(book)}
      >
        <Ico name="close" />
      </button>
    </li>
  )
}
