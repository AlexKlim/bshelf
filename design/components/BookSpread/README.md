# BookSpread

An open book in place of a book card: a cloth binding, two pages, the spine between them and stacks of pages along the outer edges.

**Structure:** `div.bs-book` (sets the container) > `article.bs-spread.bs-cloth--<cloth>` (a binding in the same cloth as the spine on the shelf) > `section.bs-page.bs-page--left` and `section.bs-page.bs-page--right`. Each page goes into shadow at the spine (`page-shade`), the page edge shows on the outside (`page-edge`), the page number `bs-page__folio` sits at the bottom.

**What the consumer passes:**
- left page - the title page (`bs-title-page`): the cover (`img.bs-cover`, or a `bs-cover bs-cloth--<cloth>` block with the title if there is no cover), the author in capitals, the title, the rating `bs-rating` (five star buttons, pressing the current one clears it), the `bs-ornament` divider, the colophon `bs-colophon` (one line per edition: format icon, format and store, status and date), the line "You bought this book twice" if there are two editions from different stores
- right page: a running head with the title, notes (`bs-note`, `hand` font), highlights (`bs-highlight` with `mark`), "N more highlights" after the first five, and at the bottom in small type "Unmerge editions" or "Merge"

**Width:** the layout is chosen by the width of the book itself, not the window. From 640px the two pages sit side by side. Below 640px it is the same book with the binding and page edge, one page shows and the second is reached by a swipe with snap. At any width the book opens over the bookcase in a Radix Dialog with a dimmed backdrop, the bookcase stays under it. Esc closes it, except Esc in an input field.

**Motion:** the spread lies in `div.bs-book__frame`, and over the right half lies the cover flap `bs-flap`. The book flies out of the spine (`bs-fly`), then the cover turns -180°, the spread moves to the center, and the left page opens halfway through the turn. Below 640px the cover covers one page and opens it in place. Details and durations are in the Motion section of `design/README.md`. When the animation ends, the cover is removed from the markup. With `prefers-reduced-motion` it is not there at all.

**Focus:** on open, on the book title. After close, on the spine or row it was opened from.

**States:** loading - the title page comes from the shelf data, the right page text arrives after it. No notes - a quiet "Add note" button where the notes go. Error - "Could not load the book" and "Try again" on the page.

**Don't:** do not put cards, badges or bordered rows on the pages. Do not stretch one page to the full width. Do not put a primary button on the spread.
