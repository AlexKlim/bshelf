import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import type { Collection } from "@/lib/types"
import { CoverFan } from "./CoverFan"

export function CollectionTile({ collection }: { collection: Collection }) {
  const { t } = useTranslation()
  return (
    <li className="bs-collection">
      <Link to={`/collections/${collection.id}`} className="bs-collection__link">
        <CoverFan covers={collection.covers} />
        <span className="bs-collection__name">{collection.name}</span>
        <span className="bs-collection__count">{t("count.books", { count: collection.count })}</span>
      </Link>
    </li>
  )
}
