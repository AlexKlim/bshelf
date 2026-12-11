Book Shelf is a personal shelf for audiobooks from Litres and books from Kindle. The interface shows a real bookcase: books stand with their spines to the reader, slide out, come out and open as a spread. It is not a dashboard with cards.

## Principles

- **A bookcase, not cards.** The main screen is shelves with spines (`Shelf`, `Spine`). Do not use cards with numbers, stat tiles or nested cards anywhere, including stats: there are spines there too (`YearShelf`).
- **Answer first.** The "Have I read..." search answers in one line ("Listened in 2024 · Litres") without going into the book (`SearchField`). Matching spines slide out on their shelves.
- **One main action per screen.** One `bs-btn--primary` button per screen. Everything else is `secondary` or `quiet`.
- **One message slot.** No more than one banner over the bookcase (`SourceBanner`), by priority: source error > export ready > Litres reminder > possible duplicates.
- **Phone first.** Search on top, tabs at the bottom, every touch target at least `touch-min`.
- **Light theme only in v1.** The dark theme is postponed. The bookcase itself can be dressed (see Looks), the interface stays light.

## Copy

The voice is calm and short, like a label on a shelf. In Russian the interface uses the polite "вы". No exclamation marks, no emoji. Buttons name the action, with a capital letter only on the first word: "Add book", "Sign in to Litres", "Write it in". Show book titles and authors as the source has them, do not translate them.

The interface is in English and Russian, the language comes from the browser, with a switch in "Profile". All strings go through i18n, dates and numbers through `Intl`. One vocabulary for the app, the shortcut and MCP:

| Meaning | RU | EN | Icon |
| --- | --- | --- | --- |
| Want to read or listen | Хочу | Want | `bs-ico-want` |
| Bought, not started | На полке | Owned | `bs-ico-owned` |
| In progress | Читаю / Слушаю | Reading / Listening | `bs-ico-progress` |
| Finished | Прочитал / Прослушал | Read / Listened | `bs-ico-done` |
| Format: audio | Аудио | Audio | `bs-ico-audio` |
| Format: e-book | Книга | E-book | `bs-ico-ebook` |

The status form depends on the edition's format: audio is "Listening", e-book is "Reading". Status and date are joined with a middle dot: "Listened · Mar 2024", "Прослушал · март 2024". For the month use `Intl.DateTimeFormat` with `{month: "long", year: "numeric"}` and drop the trailing " г." in Russian.

Shelves: "Now / Сейчас", "Want / Хочу", years in descending order, "No date / Без даты".

Share and search answers:

| Case | EN | RU |
| --- | --- | --- |
| listened | "Listened · Mar 2024" | «Слушали · март 2024» |
| read | "Read · 2023" | «Читали · 2023» |
| both | "Read and listened · 2023, 2024" | «Читали и слушали · 2023, 2024» |
| in "Want" | "In Want since May 2025" | «В Хочу с мая 2025» |
| several matches | "Similar: 2 books" and a list of titles | «Похожие: 2 книги» и список названий |
| not found | "Not on the shelf" and the buttons "Want", "Read it", "Listened to it" | «Не на полке» и кнопки «Хочу», «Читал», «Слушал» |

An error says what happened and what to do: "Litres refused the sign in: wrong password." + "Sign in again". A field error goes next to the field, not in a shared toast. Be direct about passwords: "The password is not saved", "You sign in to Amazon in a browser on our server. The password is not saved, the session is deleted after the sync."

## Color

The palette comes from five places: the room, the book, the bookcase, the binding cloths, the signals.

- The page background is `wall`. The header, tabs, search and "Sources" are on `surface`.
- Book pages (the spread, the entry form) are on `page-paper`, with the `page-edge` page edge and the `page-shade` shadow at the spine. The caption over the shelf is on `paper`.
- Text is `ink`, secondary text `ink-muted`. What a person wrote by hand is only `pen` in the `hand` font.
- The `wall` is Flügger IN 710 paint, the `accent` is NCS S 6010-G30Y. Both colors come from real paints, on screen they are an approximation.
- `accent` only for the background of the one main button and for selection bars (tab, timer). Accent text (quiet buttons, the selected tab) is `accent-text`. Do not paint decoration with the accent.
- Bookcase: the back panel `wood-back`, the shelf plank `wood-oak`, the end and frame `wood-edge`, the plaque `brass`.
- Errors are `danger` on `danger-soft`. Other banner messages are `ink` on `notice-soft`.
- Kindle highlights are underlined with the `highlight` marker, as in Kindle itself.
- Search matches on a shelf get a `match` outline.

## Spines

**Color.** Take the dominant color of the cover and snap it to the nearest of the eight cloths by OKLab distance: `spine-oxblood`, `spine-bottle`, `spine-navy`, `spine-plum`, `spine-slate`, `spine-ochre`, `spine-sage`, `spine-linen`. Do not put an arbitrary cover color on a spine: the bookcase must look put together. No cover: the cloth comes from a hash of the book id, always the same one. No catalog data or still loading: `spine-blank`.

**Spine text.** The `.bs-cloth--<cloth>` classes set the background and text color as a pair: `spine-text-light` on oxblood, bottle, navy, plum, slate and `spine-text-dark` on ochre, sage, linen, blank. Do not mix them by hand.

**Size.** The width is linear in the page count or audio length, between `spine-w-min` and `spine-w-max`. The height is stable from a hash of the id, between `spine-h-min` and `spine-h-max`, in 8px steps, so the shelf looks alive. A spine narrower than 30px gets `bs-spine--narrow` and shows only the title.

**Text direction.** As on real spines: Russian books read bottom to top, English ones top to bottom. Set `lang` on the spine from the book's language, not the interface's, and CSS turns the text.

**Format.** An icon at the bottom of the spine: headphones, a book, or both.

## Bookcase

Shelves from top to bottom: "Now", "Want", 2026, 2025, ..., "No date". The plaque on the plank on the left, with the book count. A long shelf scrolls sideways, the right edge fades out to show there is more. For a screen reader each shelf is a `section` with an `h2` and a `ul` list.

The "Bookcase / List" switch is remembered. The list is rows of books with shelves as headings (`ShelfList`).

## Looks

A person can dress the bookcase from the quiet "Look" button next to "Add book": a sheet slides up from the bottom (`bs-sheet`, no dimming, so the bookcase behind changes with every pick). The same picker is in Account, "Bookcase look", under a sample shelf. The picker has three tabs, "Themes", "Wall" and "Shelves". Themes, walls, woods and spine palettes are radio tiles (`bs-tiles`, `bs-tile`): each tile is a tiny bookcase drawn with its own look's tokens, passed as inline custom properties. Light and decor are `bs-choices` chips. The options live in `looks` in `tokens.json`; `npm run tokens` writes each one as a `:root[data-<group>="<id>"]` block in `tokens.css`. The client sets the data attributes on `<html>` only for non-default choices and keeps the look in the account (`PATCH /me`, `shelf_look`) and on the device, so the room is dressed before the account loads.

- **Wall:** light paints, striped and dotted wallpaper, knit and wood panels (`wall-pattern`, one tiled layer). Only light walls: `ink-muted` keeps 4.5:1 and `rule-strong` about 3:1 on every one, so the whole interface stays readable.
- **Wood:** oak, walnut, cherry, ebony, green paint, birch, white enamel. Light woods also set `shelf-empty-text` to `ink` and soften the shade tokens.
- **Spines:** "Cover cloth" (the default, cover color snapped to a cloth) or a palette: jewel, dusty, leather, ink. A palette replaces the cover color with its cloth. Each palette keeps the cloth pairs: the first five cloths carry `spine-text-light`, the last three `spine-text-dark`, at least 4.5:1.
- **Light:** none, lamps (a brass lamp and a warm glow over each shelf, `shelf-light` and `lamp-glow`), a garland of bulbs along the top of each shelf. Static, no flicker.
- **On top:** a plant with ivy over the cornice, candles, or both (`bs-decor`, drawn in CSS, `aria-hidden`).
- **Themes** are ready sets of one option per group: Classic, Evening library, Nordic, Night study, Autumn. Changing one group after a theme makes it "Your own".

## Motion

Three steps of one gesture, curve `--ease-book`:

1. **Slide out.** Hover on desktop or the first tap on a phone. The spine rises 12px and tilts 5°, shadow `shadow-lift`, `--dur-pull` 180ms. On a phone a caption appears over the shelf (`Shelf`, caption `bs-caption`).
2. **Fly out and turn the cover.** A click, a second tap on the spine or the caption, Enter on the keyboard or a "List" row. A scrim covers the bookcase, the closed book flies from the spine's place (small and turned, `scale(.16) rotateY(75deg)`) to the center and turns its cover to the reader on the way (`bs-fly`), `--dur-take` 420ms. `--from-x` and `--from-y` set the start point: the center of the spine on screen relative to the book.
3. **Open.** The cover board (`bs-flap`: cloth and a paper label with the author and title) turns -180° on the spine, the book moves to the center, the left page opens halfway through the turn, `--dur-open` 560ms. If the book is narrower than 640px, one page shows: the cover opens it in place, without moving.

Closing is shorter: the book fades and shrinks back to the spine in `--dur-pull`. After closing, focus returns to the spine or row the book was opened from.

With `prefers-reduced-motion` there is no flight and no cover: the spread just appears over the bookcase, states change at once. There is no other motion: no springs, no parallax, no load animation.

## Layouts

There is always one bookcase, in the center; the screen is never split into a bookcase and a book. At any width the book opens over the bookcase in a dialog with a scrim.

- **Below 768px.** The bookcase fills the screen. An open book is still a spread with a binding and a page edge; one page shows, the second comes with a swipe (`BookSpread` switches by its own width, threshold 640px). Tabs at the bottom (`bs-tabs`). Side padding `space-4`.
- **768-1199px.** A two-page spread over the bookcase.
- **From 1200px.** The bookcase in the center, in the `content-w` column (720px), like stats, sources and account; search and "Add book" above it, as wide as the bookcase. Tabs on top (`bs-tabs--top`).

App sections: "Bookcase", "Collections", "Stats", "Sources". "Account" opens from the avatar: profile and password, shortcut and token, assistants (MCP), language, account deletion.

## Collections

A collection is a group of books the reader makes by hand. It shows as a fan of up to four covers standing on a short `wood-oak` plank, with the name and the book count under it: covers, not a card. The fan turns out from the bottom corner, the first book added at the back; a cover without art is its cloth with the title. An empty collection is a dashed outline on the plank. Inside a collection the books stand as covers in the order they were added, open as the usual spread, and a search under them adds more. On the spread the right page lists the book's collections as chips and has "Add to collection".

## Typography

Four families, all with Cyrillic, all from Google Fonts (`bundle.css` loads them):

- `page` (Literata) - everything inside the book: the title `book-title`, page headings `page-heading`, the description `page-body`, highlights `highlight-text`, running heads `running-head`.
- `ui` (Golos Text) - the interface: `ui-title`, `ui-body`, `ui-label`, `ui-caption`, the shelf plaque `shelf-label`, the search field `search-input`.
- `spine` (IBM Plex Sans Condensed) - spines only: `spine-title`, `spine-author`.
- `hand` (Caveat) - only what a person wrote in: `hand-entry` in the entry form, `hand-note` in notes. Do not set interface labels in this font.

Headings use `text-wrap: balance`. Numbers in columns use `tabular-nums`.

## Shapes, edges, shadows

- Books are almost rectangular: `radius-xs`, the spine has only its top corners rounded. Controls `radius-sm`, chips `radius-pill`. Search has no border and no background, only a `rule-strong` line at the bottom, like the entry fields.
- Shadows only on physical objects: the plank `shadow-shelf`, a pulled-out spine `shadow-lift`, the plaque `shadow-plaque`, the cover and the caption `shadow-sheet`, an open book `shadow-spread`. Buttons, fields and rows have no shadows.
- Dividers are `hairline` on `wall` and `surface`, `paper-gutter` on paper. Control borders are `rule-strong`.

## Icons

Our own set of 24×24 line icons, stroke 1.8, round caps, stored in `bundle.css` as masks: `.bs-ico` + `bs-ico-audio`, `bs-ico-ebook`, `bs-ico-want`, `bs-ico-owned`, `bs-ico-progress`, `bs-ico-done`, `bs-ico-search`, `bs-ico-close`, `bs-ico-pen`. The color comes from `color`. An icon always sits next to text or has an `aria-label` on its parent, the icon itself is `aria-hidden`. Do not use emoji in place of icons.

There is no logo yet: the name "Book Shelf" is set in the `page` font, semibold.

## Accessibility

- Text is at least 4.5:1 on its background, spines included. The pairs are listed in the token descriptions.
- Focus is two rings: 2px `paper` and 2px `focus` outside it. The pair shows on dark wood and on paper. In CSS it is `var(--ring)`.
- Keyboard: left and right arrows along a shelf, up and down between shelves, Enter opens a book, Esc closes the spread.
- A spine is a button with the `aria-label` "Title, author. Status, date". Format and status icons have text for the screen reader.
- The spine's touch target is at least `touch-min` high.

## States

- **Bookcase loading:** `spine-blank` spine silhouettes with `is-loading`.
- **Empty bookcase** (`EmptyCase`): three paths on `page-paper` over empty shelves: "Sign in to Litres", "Request Kindle history", "Add book". "Add book" is always on the bookcase.
- **Amazon sign in and Litres captcha:** `RemoteBrowser` screens.
- **Source error:** a `bs-banner--error` banner, the bookcase from cache.
- **Offline:** a "No network" banner, the bookcase from cache, actions disabled.
- **Spine without a cover:** cloth from the hash or `spine-blank`.
- **Duplicate on entry:** a field error "Already on the shelf: Listened · 2024".

## How to connect it

Load `tokens.css`, then `components/bundle.css`. All classes have the `bs-` prefix. There is no JS bundle: in the app (Vite + React + Radix) components wrap these classes. Use Radix for the spread over the bookcase (Dialog). Tabs are a `nav` with links and `aria-current="page"`, choice chips are radio buttons in `bs-choices`. Do the "take out" and "open" motion with `transform` and `opacity`, durations from `--dur-*`.
