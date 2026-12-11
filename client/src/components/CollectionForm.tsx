import { useState, type FormEvent } from "react"
import { useTranslation } from "react-i18next"
import type { CollectionFields } from "@/api"
import { ApiError } from "@/lib/api"
import { errorMessage } from "@/lib/vocab"
import { Field } from "./ui"

type Props = {
  initial?: CollectionFields
  submitLabel: string
  disabled?: boolean
  onSubmit: (fields: CollectionFields) => Promise<unknown>
  onCancel: () => void
}

export function CollectionForm({ initial, submitLabel, disabled, onSubmit, onCancel }: Props) {
  const { t } = useTranslation()
  const [name, setName] = useState(initial?.name ?? "")
  const [description, setDescription] = useState(initial?.description ?? "")
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<{ name?: string; description?: string; form?: string }>({})

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setErrors({ name: t("errors.blank") })
    setBusy(true)
    try {
      await onSubmit({ name: name.trim(), description: description.trim() })
    } catch (err) {
      const field = err instanceof ApiError ? err.errors[0]?.field : undefined
      const message = err instanceof ApiError && err.code === "taken" ? t("collections.nameTaken") : errorMessage(t, err)
      setErrors(field === "name" || field === "description" ? { [field]: message } : { form: message })
      setBusy(false)
    }
  }

  return (
    <form className="bs-collection-form" onSubmit={submit} noValidate>
      <Field
        label={t("collections.name")}
        value={name}
        maxLength={80}
        autoFocus
        error={errors.name}
        onChange={(e) => setName(e.target.value)}
      />
      <Field
        label={t("collections.description")}
        value={description}
        maxLength={1000}
        hint={t("collections.optional")}
        error={errors.description}
        onChange={(e) => setDescription(e.target.value)}
      />
      {errors.form && <span className="bs-field__error">{errors.form}</span>}
      <div className="bs-entry__actions">
        <button type="button" className="bs-btn bs-btn--quiet" onClick={onCancel}>
          {t("common.cancel")}
        </button>
        <button type="submit" className="bs-btn bs-btn--secondary" disabled={disabled || busy}>
          {submitLabel}
        </button>
      </div>
    </form>
  )
}
