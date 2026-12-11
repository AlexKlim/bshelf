import { lookVars, type ShelfLook } from "@/lib/look"

const TILE_CLOTHS = ["oxblood", "ochre", "navy", "linen", "bottle", "plum", "sage"]

/** A tiny bookcase drawn with the look's own tokens. */
export function LookTileArt({ look }: { look: ShelfLook }) {
  return (
    <span className="bs-tile__art" style={lookVars(look)} aria-hidden="true">
      <span className="bs-tile__case">
        {TILE_CLOTHS.map((cloth, i) => (
          <i key={i} style={{ background: `var(--spine-${cloth})` }} />
        ))}
      </span>
    </span>
  )
}
