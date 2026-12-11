import { useTranslation } from "react-i18next"
import type { GoodreadsReport, Status } from "@/lib/types"

const STATUSES: Status[] = ["done", "in_progress", "want", "owned"]

type Props = {
  report: GoodreadsReport
  preview: boolean
}

// What a Goodreads export holds (preview) or what the import changed (result).
export function ImportReport({ report, preview }: Props) {
  const { t } = useTranslation()
  const shelves = Object.entries(report.skipped_shelves)
  const statuses = STATUSES.filter((s) => report.statuses[s] > 0)
    .map((s) => t(`goodreads.status.${s}`, { count: report.statuses[s] }))
    .join(" · ")

  return (
    <ul className="bs-import" aria-label={t(preview ? "goodreads.previewTitle" : "goodreads.doneTitle")}>
      <li className="bs-import__line bs-import__line--lead">
        {preview
          ? t("goodreads.preview", { count: report.total, added: report.added, unchanged: report.unchanged })
          : t("goodreads.done", { count: report.added, updated: report.updated })}
      </li>
      {statuses && <li className="bs-import__line">{statuses}</li>}
      {(report.ratings > 0 || report.notes > 0) && (
        <li className="bs-import__line">
          {[report.ratings > 0 && t("goodreads.ratings", { count: report.ratings }), report.notes > 0 && t("goodreads.notes", { count: report.notes })]
            .filter(Boolean)
            .join(" · ")}
        </li>
      )}
      {report.skipped > 0 && (
        <li className="bs-import__line bs-import__line--muted">
          {shelves.length > 0
            ? t("goodreads.skippedShelves", { count: report.skipped, shelves: shelves.map(([name]) => name).join(", ") })
            : t("goodreads.skipped", { count: report.skipped })}
        </li>
      )}
    </ul>
  )
}
