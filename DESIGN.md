# DESIGN.md - Book Shelf

The source of truth for the visual system. Live version with previews: https://claude.ai/artifact/Uqv1iS8mzmUrJiVUJjU7ne (private). Copy in the repository: `design/`.

## Files

| Path | What |
| --- | --- |
| `design/README.md` | Rules: principles, copy and the RU/EN status vocabulary, color, spines, bookcase, motion, layouts, typography, icons, accessibility, states. Read it first. |
| `design/tokens.json` | Tokens: colors (one light theme), fonts and text styles, spacing, radii, sizes, shadows. |
| `design/tokens.css` | CSS variables from `tokens.json`. Built with `npm run tokens` in `client/` (`client/scripts/tokens.mjs`), do not edit by hand. The test `client/src/tokens.test.ts` fails if the file is behind `tokens.json`. |
| `design/components/bundle.css` | Component styles, `bs-*` classes, icon masks, `--dur-*` motion durations. |
| `design/components/<Name>/README.md` | What the consumer passes, states, what to do and what is not there. |
| `design/components/<Name>/preview.html` | Reference markup of the component. |

## Decisions the system rests on

- A bookcase, not a dashboard: shelves with spines, a book slides out, comes out closed and opens as a spread of two pages.
- The bookcase is always in the center of the screen. At any width a book opens over the bookcase: it flies out of the spine, turns its cover to the reader and opens.
- Shelves: "Now", "Want" (books bought but not started stand on it after the wanted ones), years in descending order, "No date". Above the bookcase there is one banner slot: "no network" beats a server banner, and a bookcase load error is a line with "Try again", not a second banner. Tabs "Bookcase", "Collections", "Stats", "Sources"; "Account" opens from the avatar.
- The spine color is one of 8 cloths, from the cover or a hash of the id. Spine text follows the book's language: Russian reads bottom to top, English top to bottom.
- The wall is Flügger IN 710 paint (`wall`), the accent is NCS S 6010-G30Y (`accent`), accent text is `accent-text`.
- Fonts: Literata (book pages), Golos Text (interface), IBM Plex Sans Condensed (spines), Caveat (handwritten entries). Google Fonts.
- Light theme only in v1. Dark is in TODOS.md. The bookcase can be dressed: themes, wall, wood, spine palette, light and decor are `looks` in `tokens.json`, rendered as `:root[data-*]` blocks in `tokens.css` (see "Looks" in `design/README.md`).
- The interface is EN and RU through i18n, with one status vocabulary for both languages: the status word follows the format ("Listened", "Read").
- Accessibility: the "List" view (`ShelfList`), `prefers-reduced-motion`, keyboard along the shelves, touch targets from 44px, a double focus ring `--ring` on every control.

## Components

Base: `Button`, `StatusMark`. Bookcase: `Spine`, `Shelf`, `ShelfList`, `EmptyCase`. Book: `BookCover`, `BookSpread`, `EntryForm`. Search: `SearchField`. Messages: `SourceBanner`. Sources: `SourceRow`, `RemoteBrowser`. Navigation: `TabBar`. Stats: `YearShelf`.

## How to use it in the client

The React client loads `tokens.css` and `bundle.css` and wraps the `bs-*` classes in components. Radix Dialog holds the spread and the form over the bookcase. Tabs are a `nav` with links and `aria-current="page"`, chips are radio buttons in `bs-choices`. New colors and sizes go into `design/tokens.json`, then `npm run tokens` in `client/` rebuilds `tokens.css`; both files are committed together.

## Built in the client from existing components

- **"Account"** (`/account`, from the `bs-avatar` in the `bs-header`, the avatar gets `aria-current` inside the section): "Profile and password", "Bookcase look" (a sample `bs-case` shelf with `bs-decor`, then the look picker: tabs "Themes", "Wall", "Shelves", `bs-tile` previews for themes, walls, woods and spine palettes, chips for light and decor; the same picker opens over the bookcase in a `bs-sheet` from the "Look" button; a change applies at once and is saved to the account, a failed save puts the look back with a `bs-field__error`), "Share shortcut", "Assistants (MCP)", "Language", "Delete account" (`danger` text). Below 768px `/account` is a list of rows on `surface` split by `hairline`, each with a caption and a chevron; a row opens `/account/<section>`, and the header shows "‹ Account" instead of the wordmark. From 768px the `content-w` column splits into a 200px submenu (the active link on `surface` with an `accent` bar on the left, `aria-current`) and the section; `/account` leads to `/account/profile`. Sections sit on `wall`, with no sheet. Profile: read-only email, password change (current and new, "Save password" is the only `primary`), "Sign out" `secondary`. Shortcut: "Create token" `secondary`, the token shown once in `bs-token` with "Copy", tokens as `bs-source` rows with a quiet "Revoke", steps for iPhone (`bs-steps`) and a line about Android. Assistants: the `/mcp` address in a frame on `paper` with "Copy", `bs-choices` chips Claude / ChatGPT / Gemini (the choice lives in `#hash`), steps with large numbers in the `page` font in `accent-text`; for Gemini the first step creates a key (Client ID and secret shown once, authorization and token URLs, "Create a new key", "Revoke key"). Sample questions are bubbles on `paper` with `shadow-sheet`. "Connected" are `bs-source` rows with a quiet "Revoke". Layout is the `ac-*` and `mc-*` classes in `AccountScreen.css`, tokens only. Language is `bs-choices` chips. Deletion is a field where the user types the word "delete" ("удалить" in RU), a `secondary` button with `danger` text, then an "Everything is deleted" screen on a `bs-entry` sheet.
- **Share answer** (Android share target, `/share`): the same `bs-answer` line as search. "Not on the shelf": "Want", "Read it", "Listened to it" on the first tap; the format on a second tap, only for "Want".
- **Landing** (`/` when signed out, `LandingScreen`): a header with the wordmark, anchors and "Sign in" `quiet` / "Create a shelf" `primary`; the first screen has a `bs-case` bookcase of two shelves with a `bs-caption` over a pulled-out book; then "How it works", `bs-answer` answers, `bs-year`, assistant bubbles, an FAQ on `details`/`summary`, a call-to-action band and `bs-footer`. Layout is the `lp-*` classes in `LandingScreen.css`, tokens only. After sign in `/` is still the bookcase.
- **Sign in and sign up:** a `bs-entry` sheet under the wordmark, `bs-field__input--plain` fields (the `ui` font, not `hand`: an email and a password are not written into a book), the error next to the field.

Added to `bundle.css`: `bs-sr`, `bs-field__input--plain`, `bs-field__hint`, `bs-btn--danger`, the header and avatar, the caption over the shelf at the book's place, `bs-scrim` and `bs-dialog` (the spread and the form over the bookcase, token `scrim`), the "fly out" (`bs-fly`) and "open" (`bs-flap`) keyframes, editing notes and edition status on the spread, the month caption on the "Year shelf" and its sideways scroll on a phone (`bs-year__scroll`), the `bs-retry` line, the `bs-shelf__end` shelf-end marker for loading more, the full-screen `RemoteBrowser`, `bs-steps`, `bs-token`. Token `header-h`: the header height, the "List" headings stick under it. Fixed: the base `.bs-spine` background overrode the `bs-cloth--*` cloth, now only the cloth sets the spine color.
