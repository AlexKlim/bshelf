/** What stands on top of the bookcase. Drawn in CSS; data-decor on <html> decides what shows. */
export function ShelfDecor() {
  return (
    <div className="bs-decor" aria-hidden="true">
      <span className="bs-decor__candles">
        <span className="bs-decor__candle" />
        <span className="bs-decor__candle" />
        <span className="bs-decor__candle" />
      </span>
      <span className="bs-decor__plant">
        <span className="bs-decor__leaf" />
        <span className="bs-decor__leaf" />
        <span className="bs-decor__leaf" />
        <span className="bs-decor__leaf" />
        <span className="bs-decor__leaf" />
        <span className="bs-decor__pot" />
        <span className="bs-decor__ivy" />
      </span>
    </div>
  )
}
