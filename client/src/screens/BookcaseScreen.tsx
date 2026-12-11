import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { useLocation, useNavigate, useSearchParams } from "react-router-dom"
import { deleteBook, getSources, moveBook } from "@/api"
import { Bookcase, BookcaseSkeleton } from "@/components/Bookcase"
import { BookView } from "@/components/BookView"
import { EmptyCase } from "@/components/EmptyCase"
import { EntryForm, type EntryDraft } from "@/components/EntryForm"
import { LibrarianDesk } from "@/components/LibrarianDesk"
import { LookSheet } from "@/components/LookSheet"
// import { LibraryHall } from "@/components/LibraryHall"
import { Overlay } from "@/components/Overlay"
import { SearchField } from "@/components/SearchField"
import { ShelfList } from "@/components/ShelfList"
import { SourceBanner } from "@/components/SourceBanner"
import { Choices, Ico } from "@/components/ui"
import { arrangeShelves, isEmptyCase, movedBook, shelfStatus } from "@/lib/arrange"
import { pickBanner, type BannerEvent } from "@/lib/banner"
import { readPref, writePref } from "@/lib/cache"
import { findOpener } from "@/lib/opener"
import { useShelf } from "@/lib/shelf"
import type { Banner, BookSummary, ShelfKey } from "@/lib/types"
import { useOnline } from "@/lib/useOnline"

type View = "case" | "list"

const UNDO_MS = 6000

const FIELD = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])'

function readDismissed() {
  try {
    return new Set<string>(JSON.parse(readPref("dismissed") ?? "[]"))
  } catch {
    return new Set<string>()
  }
}

function neighboursOnShelf(row: BookSummary[], index: number, same: (b: BookSummary) => boolean) {
  const before = row.slice(0, index).filter(same).at(-1)
  const after = row.slice(index).find(same)
  return [before, after] as const
}

export function BookcaseScreen() {
  const { t } = useTranslation()
  const shelf = useShelf()
  const online = useOnline()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const openId = params.get("book")

  const [view, setView] = useState<View>(() => {
    const saved = readPref("view")
    return saved === "list" ? "list" : "case"
  })
  const [matches, setMatches] = useState<Set<string>>(new Set())
  const [entry, setEntry] = useState<EntryDraft | null>(null)
  const [lookOpen, setLookOpen] = useState(false)
  const [serverBanner, setServerBanner] = useState<Banner | null>(null)
  const [dismissed, setDismissed] = useState(readDismissed)

  const offline = !online || shelf.error === "network"

  useEffect(() => {
    getSources()
      .then((r) => setServerBanner(r.banner))
      .catch(() => {})
  }, [])

  const open = useCallback(
    (book: BookSummary) => navigate({ search: `?book=${book.id}` }, { state: { opened: true } }),
    [navigate],
  )
  const [closingId, setClosingId] = useState<string | null>(null)
  const [shownId, setShownId] = useState(openId)
  if (openId !== shownId) {
    setShownId(openId)
    if (openId) setClosingId(null)
  }
  const close = useCallback(() => {
    if ((location.state as { opened?: boolean } | null)?.opened) navigate(-1)
    else navigate({ search: "" }, { replace: true })
  }, [location.state, navigate])

  const { reload, place, swap, remove } = shelf
  const [thrown, setThrown] = useState<BookSummary | null>(null)
  const pending = useRef<{ id: string; timer: number } | null>(null)
  const commit = useCallback(() => {
    const throwing = pending.current
    if (!throwing) return
    pending.current = null
    window.clearTimeout(throwing.timer)
    deleteBook(throwing.id).then(() => remove(throwing.id), reload)
  }, [reload, remove])
  const discard = useCallback(
    (book: BookSummary) => {
      commit()
      remove(book.id)
      setThrown(book)
      const timer = window.setTimeout(() => {
        commit()
        setThrown(null)
      }, UNDO_MS)
      pending.current = { id: book.id, timer }
    },
    [commit, remove],
  )
  const undo = () => {
    if (pending.current) window.clearTimeout(pending.current.timer)
    pending.current = null
    setThrown(null)
    reload()
  }
  const saving = useRef(new Map<string, Promise<void>>())
  const shelves = useMemo(() => (shelf.shelves ? arrangeShelves(shelf.shelves) : null), [shelf.shelves])
  const move = useCallback(
    (book: BookSummary, to: ShelfKey, index: number) => {
      const key = to === "want" && book.editions.some((e) => e.store) ? "owned" : to
      const row = (shelves?.find((s) => s.key === to)?.books ?? []).filter((b) => b.id !== book.id)
      const [before, after] = neighboursOnShelf(row, index, (b) => to !== "want" || b.shelf === key)
      place(movedBook(book, key, book.editions.map((e) => shelfStatus(e, to))), before?.id, after?.id)
      const save: Promise<void> = (saving.current.get(book.id) ?? Promise.resolve())
        .then(() => moveBook(book.id, { shelf: to, before: before?.id, after: after?.id }))
        .then(
          ({ book: saved }) => {
            if (saving.current.get(book.id) === save) swap(saved)
          },
          () => {
            if (saving.current.get(book.id) === save) reload()
          },
        )
        .finally(() => {
          if (saving.current.get(book.id) === save) saving.current.delete(book.id)
        })
      saving.current.set(book.id, save)
    },
    [shelves, reload, place, swap],
  )

  const [bookId, setBookId] = useState(openId)
  if (openId && openId !== bookId) setBookId(openId)
  const closing = !!bookId && closingId === bookId

  const summary = shelves?.flatMap((s) => s.books).find((b) => b.id === bookId)

  const banner = pickBanner([offline ? { kind: "offline" } : null, serverBanner], dismissed)

  const dismiss = (event: BannerEvent) => {
    if (event.kind === "offline" || !event.dismissible) return
    const next = new Set(dismissed).add(event.key)
    setDismissed(next)
    writePref("dismissed", JSON.stringify([...next]))
  }

  const changeView = (next: View) => {
    setView(next)
    writePref("view", next)
  }

  let body
  if (!shelves && shelf.error) {
    body = (
      <p className="bs-retry">
        {t("shelf.loadError")}
        <button type="button" className="bs-btn bs-btn--quiet" onClick={shelf.reload}>
          {t("book.retry")}
        </button>
      </p>
    )
  } else if (!shelves) {
    body = <BookcaseSkeleton />
  } else if (isEmptyCase(shelves)) {
    body = (
      <EmptyCase
        disabled={offline}
        onAdd={() => setEntry({})}
      />
    )
  } else if (view === "list") {
    body = <ShelfList shelves={shelves} onOpen={open} onMore={shelf.loadMore} />
  // } else if (view === "hall") {
  //   body = (
  //     <LibraryHall
  //       shelves={shelves}
  //       matches={matches}
  //       onOpen={open}
  //       onMore={shelf.loadMore}
  //       onMove={offline ? undefined : move}
  //       disabled={offline}
  //       onTidied={shelf.reload}
  //       onAdd={() => setEntry({})}
  //       onList={() => changeView("list")}
  //       onFind={() => document.querySelector<HTMLInputElement>(".bs-search__input")?.focus()}
  //     />
  //   )
  } else {
    body = (
      <Bookcase
        shelves={shelves}
        matches={matches}
        onOpen={open}
        onMore={shelf.loadMore}
        onMove={offline ? undefined : move}
        onDiscard={discard}
      />
    )
  }

  const hasBooks = shelves && !isEmptyCase(shelves)

  return (
    <div className="bs-shelfscreen">
      <div className="bs-shelfscreen__case">
        <h1 className="bs-sr">{t("tabs.shelf")}</h1>
        <SearchField disabled={offline} onMatches={setMatches} onWrite={setEntry} onAdded={shelf.reload} />
        {banner && <SourceBanner event={banner} onDismiss={() => dismiss(banner)} />}
        {hasBooks && (
          <div className="bs-shelfscreen__tools">
            <Choices
              legend={t("shelf.view")}
              hideLegend
              value={view}
              onChange={changeView}
              options={[
                // { value: "hall", label: t("shelf.viewHall") },
                { value: "case", label: t("shelf.viewCase") },
                { value: "list", label: t("shelf.viewList") },
              ]}
            />
            <span className="bs-shelfscreen__actions">
              <button type="button" className="bs-btn bs-btn--quiet" onClick={() => setLookOpen(true)}>
                {t("shelf.customize")}
              </button>
              <button type="button" className="bs-btn bs-btn--secondary" disabled={offline} onClick={() => setEntry({})}>
                <Ico name="pen" />
                {t("shelf.addBook")}
              </button>
            </span>
          </div>
        )}
        {body}
        {thrown && (
          <div className="bs-toast" role="status">
            <span className="bs-toast__text">{t("shelf.discarded", { title: thrown.title })}</span>
            <button type="button" className="bs-btn bs-btn--quiet bs-btn--sm" onClick={undo}>
              {t("shelf.undo")}
            </button>
          </div>
        )}
        {hasBooks && <LibrarianDesk disabled={offline} onTidied={shelf.reload} />}
      </div>
      <Overlay
        open={!!openId}
        label={summary?.title ?? t("book.label")}
        className="bs-dialog--book"
        onClose={() => setClosingId(openId)}
        onEscapeKeyDown={(e) => {
          if ((e.target as Element).closest?.(FIELD)) e.preventDefault()
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          if (bookId) findOpener(bookId)?.focus()
        }}
      >
        {bookId && (
          <BookView
            key={bookId}
            bookId={bookId}
            summary={summary}
            disabled={offline}
            onChanged={shelf.reload}
            closing={closing}
            onClosed={close}
          />
        )}
      </Overlay>
      <LookSheet open={lookOpen} onClose={() => setLookOpen(false)} />
      <Overlay open={!!entry} label={t("entry.title")} onClose={() => setEntry(null)}>
        {entry && (
          <EntryForm
            draft={entry}
            disabled={offline}
            onCancel={() => setEntry(null)}
            onSaved={() => {
              setEntry(null)
              shelf.reload()
            }}
          />
        )}
      </Overlay>
    </div>
  )
}
