import { useState, type FormEvent } from "react"
import { useTranslation } from "react-i18next"
import { clearGoal, saveGoal } from "@/api"
import { expectedByToday } from "@/lib/goal"
import { errorMessage } from "@/lib/vocab"
import { Field } from "./ui"

type Props = { year: number; done: number; goal: number | null; onChange: (goal: number | null) => void }

const MAX_BOOKS = 1000

export function ReadingChallenge({ year, done, goal, onChange }: Props) {
  const { t } = useTranslation()
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const thisYear = new Date().getFullYear()

  const open = () => {
    setValue(String(goal ?? 12))
    setError(null)
    setEditing(true)
  }

  const run = async (action: () => Promise<number | null>) => {
    setBusy(true)
    setError(null)
    try {
      onChange(await action())
      setEditing(false)
    } catch (e) {
      setError(errorMessage(t, e))
    } finally {
      setBusy(false)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const books = Number(value)
    if (!Number.isInteger(books) || books < 1 || books > MAX_BOOKS) {
      setError(t("challenge.invalid", { max: MAX_BOOKS }))
      return
    }
    run(() => saveGoal(year, books).then((r) => r.goal.books))
  }

  const remove = () => run(() => clearGoal(year).then(() => null))

  let pace: string | null = null
  if (goal) {
    const expected = expectedByToday(year, goal)
    if (done >= goal) pace = t("challenge.reached")
    else if (year < thisYear) pace = t("challenge.missed", { count: goal - done })
    else if (year > thisYear) pace = t("challenge.ahead_year")
    else if (done > expected) pace = t("challenge.ahead", { count: done - expected })
    else if (done < expected) pace = t("challenge.behind", { count: expected - done })
    else pace = t("challenge.onTrack")
  }
  const percent = goal ? Math.min(100, Math.round((done / goal) * 100)) : 0

  return (
    <section className="bs-challenge" aria-labelledby="challenge-title">
      <div className="bs-challenge__head">
        <h2 className="bs-challenge__title" id="challenge-title">
          {t("challenge.title", { year })}
        </h2>
        {!editing && (
          <button type="button" className="bs-btn bs-btn--quiet bs-btn--sm" onClick={open}>
            {goal ? t("challenge.change") : t("challenge.set")}
          </button>
        )}
      </div>
      {editing ? (
        <form className="bs-challenge__form" onSubmit={submit} noValidate>
          <Field
            label={t("challenge.goalLabel", { year })}
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_BOOKS}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            error={error}
            autoFocus
          />
          <div className="bs-challenge__actions">
            <button type="submit" className="bs-btn bs-btn--primary bs-btn--sm" disabled={busy}>
              {t("challenge.save")}
            </button>
            <button type="button" className="bs-btn bs-btn--quiet bs-btn--sm" disabled={busy} onClick={() => setEditing(false)}>
              {t("challenge.cancel")}
            </button>
            {goal && (
              <button type="button" className="bs-btn bs-btn--quiet bs-btn--sm bs-challenge__remove" disabled={busy} onClick={remove}>
                {t("challenge.remove")}
              </button>
            )}
          </div>
        </form>
      ) : goal ? (
        <>
          <p className="bs-challenge__count">{t("challenge.progress", { done, count: goal })}</p>
          <div
            className="bs-challenge__bar"
            role="progressbar"
            aria-label={t("challenge.progress", { done, count: goal })}
            aria-valuemin={0}
            aria-valuemax={goal}
            aria-valuenow={Math.min(done, goal)}
          >
            <span className="bs-challenge__fill" style={{ inlineSize: `${percent}%` }} />
          </div>
          <p className="bs-challenge__pace">
            {percent}% · {pace}
          </p>
        </>
      ) : (
        <p className="bs-challenge__lead">{t("challenge.lead", { year })}</p>
      )}
    </section>
  )
}
