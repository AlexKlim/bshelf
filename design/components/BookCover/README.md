# BookCover

The closed book facing the person: the second step of the gesture, after the pulled-out spine and before the spread. In the client this role is played by the cover flap `bs-flap` over the spread: the same cloth, the same label `bs-closed__label` or dust jacket `bs-closed__jacket`.

**Structure:** `div.bs-closed.bs-cloth--<cloth>` - a binding in the same cloth as the spine and the spread. On the left a groove by the spine, on the right and at the bottom the page edge shows. If the book has a cover from the catalog, it lies on top as a dust jacket (`img.bs-closed__jacket`). If there is no cover, a paper label `bs-closed__label` with the author and title is glued onto the cloth. Format icons sit in the bottom right corner (`bs-closed__format`).

**What the consumer passes:** cloth, cover or title and author, formats, `aria-label`.

**Motion:** the book opens over the bookcase in a dialog at any width. The closed book flies out from the spine's place, small and turned (`scale(.16) rotateY(75deg)`), to the center and turns its cover to the person over `--dur-take` 420ms. Then the cover `bs-flap` (`transform-origin` on the left, back face hidden) turns -180° over `--dur-open` 560ms and reveals `BookSpread`. The cover does not wait for a tap, it is an in-between frame. With `prefers-reduced-motion` the step is skipped and the spread appears at once.

**Don't:** do not put buttons or statuses on the cover. Do not show it as a separate screen.
