import type { CSSProperties } from "react"
import { useTranslation } from "react-i18next"
import { ShelfDecor } from "@/components/ShelfDecor"

// Public-domain titles, so the sample shelf reads like a shelf without anyone's library in it.
const SAMPLE = [
  { title: "Anna Karenina", author: "L. Tolstoy", cloth: "oxblood", w: 40, h: 176 },
  { title: "Pride and Prejudice", author: "J. Austen", cloth: "linen", w: 34, h: 160 },
  { title: "Great Expectations", author: "C. Dickens", cloth: "bottle", w: 36, h: 168 },
  { title: "Moby-Dick", author: "H. Melville", cloth: "navy", w: 44, h: 184 },
  { title: "The Odyssey", author: "Homer", cloth: "ochre", w: 28, h: 144 },
  { title: "Jane Eyre", author: "C. Brontë", cloth: "plum", w: 38, h: 168 },
  { title: "Walden", author: "H. D. Thoreau", cloth: "sage", w: 32, h: 152 },
  { title: "Middlemarch", author: "G. Eliot", cloth: "slate", w: 42, h: 176 },
  { title: "Persuasion", author: "J. Austen", cloth: "linen", w: 36, h: 160 },
  { title: "Dracula", author: "B. Stoker", cloth: "oxblood", w: 34, h: 152 },
  { title: "Frankenstein", author: "M. Shelley", cloth: "navy", w: 30, h: 168 },
  { title: "Emma", author: "J. Austen", cloth: "ochre", w: 36, h: 144 },
]

export function LookSamplePreview() {
  const { t } = useTranslation()
  return (
    <div className="bs-case bs-look-preview" aria-hidden="true">
      <section className="bs-shelf">
        <p className="bs-shelf__plaque">{t("look.preview")}</p>
        <ul className="bs-shelf__row">
          {SAMPLE.map((book) => (
            <li key={book.title}>
              <span
                className={`bs-spine bs-cloth--${book.cloth}`}
                lang="en"
                style={{ "--spine-w": `${book.w}px`, "--spine-h": `${book.h}px` } as CSSProperties}
              >
                <span className="bs-spine__text">
                  <span className="bs-spine__title">{book.title}</span>
                  <span className="bs-spine__author">{book.author}</span>
                </span>
              </span>
            </li>
          ))}
        </ul>
        <div className="bs-shelf__plank" />
      </section>
      <ShelfDecor />
    </div>
  )
}
