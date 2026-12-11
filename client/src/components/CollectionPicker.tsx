import { useEffect, useId, useState, type FormEvent } from "react"
import { useTranslation } from "react-i18next"
import { addToCollection, createCollection, getCollections, removeFromCollection } from "@/api"
import { ApiError } from "@/lib/api"
import type { Collection, CollectionRef } from "@/lib/types"
import { errorMessage } from "@/lib/vocab"

type Props = {
  bookId: string
  selected: CollectionRef[]
  disabled?: boolean
  onChange: (collections: CollectionRef[]) => void
  onDone: () => void
}

export function CollectionPicker({ bookId, selected, disabled, onChange, onDone }: Props) {
  const { t } = useTranslation()
  const nameId = useId()
  const [all, setAll] = useState<Collection[] | null>(null)
  const [name, setName] = useState("")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    getCollections().then(
      (r) => live && setAll(r.collections),
      (e) => live && setError(errorMessage(t, e)),
    )
    return () => {
      live = false
    }
  }, [t])

  const chosen = new Set(selected.map((c) => c.id))
  const fail = (e: unknown) =>
    setError(e instanceof ApiError && e.code === "taken" ? t("collections.nameTaken") : errorMessage(t, e))

  const toggle = (collection: Collection, on: boolean) => {
    setError(null)
    const ref = { id: collection.id, name: collection.name }
    const before = selected
    onChange(on ? [...selected, ref] : selected.filter((c) => c.id !== ref.id))
    const request = on ? addToCollection(collection.id, bookId) : removeFromCollection(collection.id, bookId)
    request.catch((e) => {
      onChange(before)
      fail(e)
    })
  }

  const create = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setError(null)
    try {
      const { collection } = await createCollection({ name: name.trim(), book_ids: [bookId] })
      setAll((list) => [...(list ?? []), collection])
      onChange([...selected, { id: collection.id, name: collection.name }])
      setName("")
    } catch (err) {
      fail(err)
    }
  }

  return (
    <div className="bs-merge">
      {all && all.length > 0 && (
        <fieldset className="bs-choices">
          <legend>{t("collections.addTo")}</legend>
          {all.map((c) => (
            <label className="bs-choice" key={c.id}>
              <input
                type="checkbox"
                checked={chosen.has(c.id)}
                disabled={disabled}
                onChange={(e) => toggle(c, e.target.checked)}
              />
              <span>{c.name}</span>
            </label>
          ))}
        </fieldset>
      )}
      <form className="bs-collection-picker__new" onSubmit={create}>
        <label className="bs-field__label" htmlFor={nameId}>
          {t("collections.newName")}
        </label>
        <div className="bs-collection-picker__row">
          <input
            id={nameId}
            className="bs-field__input bs-field__input--plain"
            value={name}
            maxLength={80}
            disabled={disabled}
            onChange={(e) => setName(e.target.value)}
          />
          <button type="submit" className="bs-btn bs-btn--quiet bs-btn--sm" disabled={disabled || !name.trim()}>
            {t("collections.create")}
          </button>
        </div>
      </form>
      {error && <span className="bs-field__error">{error}</span>}
      <div className="bs-note-edit__actions">
        <button type="button" className="bs-btn bs-btn--secondary bs-btn--sm" onClick={onDone}>
          {t("collections.done")}
        </button>
      </div>
    </div>
  )
}
