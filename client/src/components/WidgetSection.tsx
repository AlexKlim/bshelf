import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { createToken } from "@/api"
import { TABLET_UP, useMediaQuery } from "@/lib/useMediaQuery"
import { useOnline } from "@/lib/useOnline"
import { errorMessage } from "@/lib/vocab"
import { getWidget, widgetScript, type WidgetData } from "@/lib/widget"
import { ShelfWidgetPreview } from "./ShelfWidgetPreview"

const SCRIPTABLE_URL = "https://apps.apple.com/app/scriptable/id1405459188"

export function WidgetSection() {
  const { t, i18n } = useTranslation()
  const online = useOnline()
  const Sub = useMediaQuery(TABLET_UP) ? "h3" : "h2"
  const [data, setData] = useState<WidgetData | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getWidget().then(setData, () => {})
  }, [i18n.language])

  const create = async () => {
    setError(null)
    try {
      setToken((await createToken(t("widget.tokenName"))).token)
    } catch (e) {
      setError(errorMessage(t, e))
    }
  }

  const copy = (value: string) => {
    const script = widgetScript(window.location.origin, value, { revoked: t("widget.revoked"), offline: t("widget.offline") })
    navigator.clipboard.writeText(script).then(
      () => setCopied(true),
      () => setCopied(false),
    )
  }

  return (
    <>
      {data && (
        <div className="ac-group">
          <ShelfWidgetPreview data={data} />
        </div>
      )}
      <div className="ac-group">
        <Sub className="mc-h2">iPhone</Sub>
        <ol className="bs-steps">
          <li>
            {t("widget.installScriptable")}{" "}
            <a href={SCRIPTABLE_URL} target="_blank" rel="noreferrer">
              Scriptable
            </a>
          </li>
          {(t("widget.iphoneSteps", { returnObjects: true }) as string[]).map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>
      <div className="ac-group ac-group--start">
        {token ? (
          <>
            <button type="button" className="bs-btn bs-btn--primary" onClick={() => copy(token)}>
              {copied ? t("widget.copied") : t("widget.copyScript")}
            </button>
            <p className="bs-path__note">{t("widget.scriptOnce")}</p>
          </>
        ) : (
          <button type="button" className="bs-btn bs-btn--secondary" disabled={!online} onClick={create}>
            {t("widget.createToken")}
          </button>
        )}
        {error && <p className="bs-field__error">{error}</p>}
      </div>
      <div className="ac-group">
        <Sub className="mc-h2">Android</Sub>
        <p className="mc-text">{t("widget.androidText")}</p>
      </div>
    </>
  )
}
