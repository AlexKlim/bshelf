import { useCallback, useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom"
import { addToCollection, deleteCollection, getCollection, removeFromCollection, updateCollection } from "@/api"
import { BookView } from "@/components/BookView"
import { CollectionBookItem } from "@/components/CollectionBookItem"
import { CollectionBookSearch } from "@/components/CollectionBookSearch"
import { CollectionForm } from "@/components/CollectionForm"
import { CoverFan } from "@/components/CoverFan"
import { Overlay } from "@/components/Overlay"
import { findOpener } from "@/lib/opener"
import type { BookSummary, CollectionDetail } from "@/lib/types"
import { useOnline } from "@/lib/useOnline"
import { errorMessage } from "@/lib/vocab"
import "./CollectionsScreen.css"

export function CollectionScreen() {
  const { t } = useTranslation()
  const { id = "" } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const online = useOnline()
  const [collection, setCollection] = useState<CollectionDetail | null>(null)
  const [error, setError] = useState<"load" | "gone" | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view")
  const [closingId, setClosingId] = useState<string | null>(null)

  const load = useCallback(
    () =>
      getCollection(id).then(
        ({ collection: next }) => {
          setCollection(next)
          setError(null)
        },
        (e: { status?: number }) => setError(e.status === 404 ? "gone" : "load"),
      ),
    [id],
  )

  useEffect(() => {
    load()
  }, [load])

  const openId = params.get("book")
  const [bookId, setBookId] = useState(openId)
  if (openId && openId !== bookId) setBookId(openId)
  const summary = collection?.books.find((b) => b.id === bookId)
  const inCollection = useMemo(() => new Set(collection?.books.map((b) => b.id)), [collection])

  const open = (book: BookSummary) => navigate({ search: `?book=${book.id}` }, { state: { opened: true } })
  const close = () => {
    setClosingId(null)
    if ((location.state as { opened?: boolean } | null)?.opened) navigate(-1)
    else navigate({ search: "" }, { replace: true })
  }
  const fail = (e: unknown) => setActionError(errorMessage(t, e))
  const add = (book: BookSummary) => addToCollection(id, book.id).then(load, fail)
  const remove = (book: BookSummary) => {
    setCollection((c) => c && { ...c, count: c.count - 1, books: c.books.filter((b) => b.id !== book.id) })
    return removeFromCollection(id, book.id).then(load, (e) => {
      fail(e)
      load()
    })
  }

  if (error === "gone") {
    return (
      <div className="bs-screen bs-collections">
        <Link to="/collections" className="bs-btn bs-btn--quiet bs-collections__back">
          {t("collections.back")}
        </Link>
        <p className="bs-collections__empty">{t("errors.not_found")}</p>
      </div>
    )
  }

  return (
    <div className="bs-screen bs-collections">
      <Link to="/collections" className="bs-btn bs-btn--quiet bs-collections__back">
        {t("collections.back")}
      </Link>
      {error === "load" && (
        <div className="bs-banner bs-banner--error" role="alert">
          <p className="bs-banner__text">{t("collections.loadError")}</p>
          <button type="button" className="bs-btn bs-btn--quiet" onClick={load}>
            {t("book.retry")}
          </button>
        </div>
      )}
      {collection && (
        <>
          <header className="bs-collection-head">
            <CoverFan covers={collection.covers} size="lg" />
            {mode === "edit" ? (
              <CollectionForm
                initial={{ name: collection.name, description: collection.description ?? "" }}
                submitLabel={t("collections.save")}
                disabled={!online}
                onCancel={() => setMode("view")}
                onSubmit={(fields) =>
                  updateCollection(id, fields).then(({ collection: next }) => {
                    setCollection((c) => c && { ...c, ...next })
                    setMode("view")
                  })
                }
              />
            ) : (
              <div className="bs-collection-head__text">
                <h1 className="bs-screen__title">{collection.name}</h1>
                {collection.description && <p className="bs-collection-head__about">{collection.description}</p>}
                <p className="bs-collection-head__count">{t("count.books", { count: collection.count })}</p>
                {mode === "delete" ? (
                  <div className="bs-collection-head__confirm" role="alert">
                    <p>{t("collections.deleteConfirm", { name: collection.name })}</p>
                    <div className="bs-entry__actions">
                      <button type="button" className="bs-btn bs-btn--quiet bs-btn--sm" onClick={() => setMode("view")}>
                        {t("common.cancel")}
                      </button>
                      <button
                        type="button"
                        className="bs-btn bs-btn--secondary bs-btn--sm"
                        disabled={!online}
                        onClick={() => deleteCollection(id).then(() => navigate("/collections", { replace: true }), fail)}
                      >
                        {t("collections.deleteYes")}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bs-collection-head__actions">
                    <button type="button" className="bs-btn bs-btn--secondary bs-btn--sm" onClick={() => setMode("edit")}>
                      {t("collections.edit")}
                    </button>
                    <button type="button" className="bs-btn bs-btn--quiet bs-btn--sm" onClick={() => setMode("delete")}>
                      {t("collections.delete")}
                    </button>
                  </div>
                )}
              </div>
            )}
          </header>
          {actionError && (
            <p className="bs-field__error" role="alert">
              {actionError}
            </p>
          )}
          {collection.books.length > 0 ? (
            <ul className="bs-collection-books" aria-label={collection.name}>
              {collection.books.map((book) => (
                <CollectionBookItem key={book.id} book={book} disabled={!online} onOpen={open} onRemove={remove} />
              ))}
            </ul>
          ) : (
            <p className="bs-collections__empty">{t("collections.emptyBooks")}</p>
          )}
          <CollectionBookSearch inCollection={inCollection} disabled={!online} onAdd={add} />
        </>
      )}
      <Overlay
        open={!!openId}
        label={summary?.title ?? t("book.label")}
        className="bs-dialog--book"
        onClose={() => setClosingId(openId)}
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
            disabled={!online}
            onChanged={load}
            closing={closingId === bookId}
            onClosed={close}
          />
        )}
      </Overlay>
    </div>
  )
}
