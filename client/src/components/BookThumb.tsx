import type { MomentBook } from "@/lib/types"
import { clothStyle } from "@/lib/cloth"

// A small cover for the calendar and the year wrap-up: the cover image, or the book's cloth with its title.
export function BookThumb({ book, className = "" }: { book: MomentBook; className?: string }) {
  if (book.cover_url) return <img className={`bs-thumb ${className}`} src={book.cover_url} alt="" loading="lazy" />
  return (
    <span className={`bs-thumb bs-thumb--cloth bs-cloth--${book.cloth ?? "blank"} ${className}`} style={clothStyle(book)} aria-hidden="true">
      <span className="bs-thumb__title">{book.title}</span>
    </span>
  )
}
