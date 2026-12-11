import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router-dom"
import { createCollection, getCollections } from "@/api"
import { CollectionForm } from "@/components/CollectionForm"
import { CollectionTile } from "@/components/CollectionTile"
import { useOnline } from "@/lib/useOnline"
import type { Collection } from "@/lib/types"
import "./CollectionsScreen.css"

export function CollectionsScreen() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const online = useOnline()
  const [collections, setCollections] = useState<Collection[] | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    let live = true
    getCollections().then(
      (r) => {
        if (!live) return
        setCollections(r.collections)
        setError(false)
      },
      () => live && setError(true),
    )
    return () => {
      live = false
    }
  }, [attempt])

  return (
    <div className="bs-screen bs-collections">
      <h1 className="bs-screen__title">{t("collections.title")}</h1>
      <p className="bs-collections__lead">{t("collections.lead")}</p>
      {error && (
        <div className="bs-banner bs-banner--error" role="alert">
          <p className="bs-banner__text">{t("collections.loadError")}</p>
          <button type="button" className="bs-btn bs-btn--quiet" onClick={() => setAttempt((n) => n + 1)}>
            {t("book.retry")}
          </button>
        </div>
      )}
      {creating ? (
        <CollectionForm
          submitLabel={t("collections.create")}
          disabled={!online}
          onCancel={() => setCreating(false)}
          onSubmit={(fields) => createCollection(fields).then(({ collection }) => navigate(`/collections/${collection.id}`))}
        />
      ) : (
        <div>
          <button type="button" className="bs-btn bs-btn--primary" disabled={!online} onClick={() => setCreating(true)}>
            {t("collections.new")}
          </button>
        </div>
      )}
      {collections && collections.length === 0 && !creating && <p className="bs-collections__empty">{t("collections.empty")}</p>}
      {collections && collections.length > 0 && (
        <ul className="bs-collections__grid" aria-label={t("collections.title")}>
          {collections.map((c) => (
            <CollectionTile key={c.id} collection={c} />
          ))}
        </ul>
      )}
    </div>
  )
}
