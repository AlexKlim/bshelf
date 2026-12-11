import { useId } from "react"
import { LookTileArt } from "@/components/LookTileArt"
import type { ShelfLook } from "@/lib/look"

/** Radio tiles, each a small bookcase in the look it stands for. */
export function LookTiles({
  legend,
  value,
  options,
  disabled,
  onChange,
}: {
  legend: string
  value: string | null
  options: { id: string; label: string; look: ShelfLook }[]
  disabled: boolean
  onChange: (id: string) => void
}) {
  const name = useId()
  return (
    <fieldset className="bs-tiles" disabled={disabled}>
      <legend>{legend}</legend>
      {options.map((o) => (
        <label key={o.id} className="bs-tile">
          <input type="radio" name={name} checked={value === o.id} onChange={() => onChange(o.id)} />
          <LookTileArt look={o.look} />
          <span className="bs-tile__label">{o.label}</span>
        </label>
      ))}
    </fieldset>
  )
}
