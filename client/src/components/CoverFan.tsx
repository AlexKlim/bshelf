import type { CSSProperties } from "react"
import { clothStyle } from "@/lib/cloth"
import type { CollectionCover } from "@/lib/types"

// Angles for one to four covers, from the back of the fan to the front.
const FANS: Record<number, number[]> = {
  1: [0],
  2: [-7, 6],
  3: [-11, 0, 10],
  4: [-15, -5, 5, 14],
}

type Props = { covers: CollectionCover[]; label?: string; size?: "md" | "lg" }

export function CoverFan({ covers, label, size = "md" }: Props) {
  const shown = covers.slice(0, 4)
  const angles = FANS[shown.length] ?? []
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true }
  return (
    <div className={`bs-fan bs-fan--${size}${shown.length ? "" : " is-empty"}`} {...a11y}>
      {shown.map((cover, i) => {
        const style = {
          ...clothStyle(cover),
          "--fan-turn": `${angles[i]}deg`,
          "--fan-shift": `${(i - (shown.length - 1) / 2) * 22}%`,
          zIndex: i + 1,
        } as CSSProperties
        return cover.cover_url ? (
          <img key={cover.id} className="bs-fan__cover" src={cover.cover_url} alt="" style={style} loading="lazy" />
        ) : (
          <span key={cover.id} className={`bs-fan__cover bs-fan__cover--cloth bs-cloth--${cover.cloth}`} style={style}>
            {cover.title}
          </span>
        )
      })}
    </div>
  )
}
