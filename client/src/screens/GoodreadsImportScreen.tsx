import { useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router-dom"
import { importGoodreads } from "@/api"
import { ImportReport } from "@/components/ImportReport"
import type { ApiError } from "@/lib/api"
import { useShelf } from "@/lib/shelf"
import type { GoodreadsReport } from "@/lib/types"
import { useOnline } from "@/lib/useOnline"
import { errorMessage } from "@/lib/vocab"

const EXPORT_URL = "https://www.goodreads.com/review/import"

type State =
  | { step: "choose" }
  | { step: "reading" }
  | { step: "preview"; report: GoodreadsReport }
  | { step: "importing"; report: GoodreadsReport }
  | { step: "done"; report: GoodreadsReport }

export function GoodreadsImportScreen() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const online = useOnline()
  const { reload } = useShelf()
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [state, setState] = useState<State>({ step: "choose" })
  const [error, setError] = useState<string | null>(null)

  const fail = (e: unknown) => {
    setError((e as ApiError).code === "invalid" ? t("goodreads.error.invalid") : errorMessage(t, e))
  }

  const choose = async (chosen: File | undefined) => {
    if (!chosen) return
    setFile(chosen)
    setError(null)
    setState({ step: "reading" })
    try {
      setState({ step: "preview", report: (await importGoodreads(chosen, true)).import })
    } catch (e) {
      setState({ step: "choose" })
      fail(e)
    }
  }

  const run = async () => {
    if (!file || state.step !== "preview") return
    setError(null)
    setState({ step: "importing", report: state.report })
    try {
      const { import: report } = await importGoodreads(file, false)
      setState({ step: "done", report })
      reload()
    } catch (e) {
      setState({ step: "preview", report: state.report })
      fail(e)
    }
  }

  const busy = state.step === "reading" || state.step === "importing"

  return (
    <div className="bs-screen bs-screen--sheet">
      <h1 className="bs-screen__title">{t("goodreads.title")}</h1>
      {state.step !== "done" && (
        <ol className="bs-import__how">
          <li>
            {t("goodreads.how.open")}{" "}
            <a href={EXPORT_URL} target="_blank" rel="noreferrer">
              {t("goodreads.how.link")}
            </a>
          </li>
          <li>{t("goodreads.how.export")}</li>
          <li>{t("goodreads.how.choose")}</li>
        </ol>
      )}

      <input
        ref={input}
        className="bs-sr"
        type="file"
        accept=".csv,text/csv"
        aria-label={t("goodreads.file")}
        tabIndex={-1}
        onChange={(e) => {
          void choose(e.target.files?.[0])
          e.target.value = ""
        }}
      />

      {state.step === "reading" && <p className="bs-source__meta">{t("goodreads.reading")}</p>}
      {"report" in state && <ImportReport report={state.report} preview={state.step !== "done"} />}
      {error && <p className="bs-field__error">{error}</p>}

      <div className="bs-import__actions">
        {state.step === "done" ? (
          <>
            <button type="button" className="bs-btn bs-btn--primary" onClick={() => navigate("/")}>
              {t("sources.toBookcase")}
            </button>
            <button type="button" className="bs-btn bs-btn--quiet" onClick={() => navigate("/sources")}>
              {t("sources.backToSources")}
            </button>
          </>
        ) : (
          <>
            {"report" in state && (
              <button
                type="button"
                className="bs-btn bs-btn--primary"
                disabled={!online || busy || state.report.added + state.report.unchanged === 0}
                onClick={run}
              >
                {state.step === "importing" ? t("goodreads.importing") : t("goodreads.import", { count: state.report.added + state.report.unchanged })}
              </button>
            )}
            <button
              type="button"
              className={"report" in state ? "bs-btn bs-btn--quiet" : "bs-btn bs-btn--primary"}
              disabled={!online || busy}
              onClick={() => input.current?.click()}
            >
              {"report" in state ? t("goodreads.another") : t("goodreads.chooseFile")}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
