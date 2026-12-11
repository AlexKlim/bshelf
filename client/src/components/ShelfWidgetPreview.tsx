import type { CSSProperties } from "react"
import type { WidgetData } from "@/lib/widget"
import "./ShelfWidgetPreview.css"

const SCALE = 0.5

// The medium home-screen widget as the Scriptable script draws it: spines on a plank, the titles under them.
export function ShelfWidgetPreview({ data }: { data: WidgetData }) {
  const { colors, labels } = data
  return (
    <figure className="bs-widget" style={{ "--widget-wall": colors.wall, "--widget-ink": colors.ink } as CSSProperties} aria-label={labels.title}>
      <figcaption className="bs-widget__title">
        {labels.title} · {labels.count}
      </figcaption>
      {data.books.length === 0 ? (
        <p className="bs-widget__empty">{labels.empty}</p>
      ) : (
        <>
          <div className="bs-widget__shelf" style={{ "--widget-plank": colors.plank, "--widget-edge": colors.edge } as CSSProperties}>
            {data.books.map((book) => (
              <span
                key={book.id}
                className="bs-widget__spine"
                title={book.title}
                style={{ backgroundColor: book.color, color: book.ink, width: book.width * SCALE, height: book.height * SCALE }}
              />
            ))}
          </div>
          <p className="bs-widget__titles">{data.books.map((book) => book.title).join(" · ")}</p>
        </>
      )}
    </figure>
  )
}
