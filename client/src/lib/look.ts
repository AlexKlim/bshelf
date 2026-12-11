import tokens from "@design/tokens.json"
import { readPref, writePref } from "./cache"

// The bookcase look: one option per group from "looks" in design/tokens.json.
// Each group is a data attribute on <html>, so tokens.css and bundle.css restyle the whole room.

export type LookGroup = "wall" | "wood" | "spines" | "light" | "decor"
export type ShelfLook = Partial<Record<LookGroup, string>>

type Option = { id: string; name: string; tokens: Record<string, string> }
type Group = { name: LookGroup; default: string; options: Option[] }
export type Theme = { id: string; name: string; look: Required<ShelfLook> }

export const LOOK_GROUPS = tokens.looks.groups as Group[]
export const THEMES = tokens.looks.themes as Theme[]

const group = (name: LookGroup) => LOOK_GROUPS.find((g) => g.name === name)!

/** Every group filled in: a missing or unknown value falls back to the group's default. */
export function fullLook(look: ShelfLook | null | undefined): Required<ShelfLook> {
  return Object.fromEntries(
    LOOK_GROUPS.map((g) => {
      const value = look?.[g.name]
      return [g.name, g.options.some((o) => o.id === value) ? value : g.default]
    }),
  ) as Required<ShelfLook>
}

export function themeOf(look: ShelfLook | null | undefined) {
  const full = fullLook(look)
  return THEMES.find((theme) => LOOK_GROUPS.every((g) => theme.look[g.name] === full[g.name]))?.id ?? null
}

/** The swatch for a wall or wood chip: the token the option changes most visibly. */
export function swatch(name: LookGroup, id: string) {
  const option = group(name).options.find((o) => o.id === id)
  const base = (token: string) => tokens.color.tokens.find((t) => t.name === token)?.value
  if (name === "wall") return option?.tokens.wall ?? base("wall")
  if (name === "wood") return option?.tokens["wood-oak"] ?? base("wood-oak")
  if (name === "spines") {
    const [a, b, c] = ["oxblood", "navy", "ochre"].map((cloth) => option?.tokens[`spine-${cloth}`] ?? base(`spine-${cloth}`))
    return `linear-gradient(90deg, ${a} 0 34%, ${b} 34% 67%, ${c} 67%)`
  }
  return undefined
}

export function applyLook(look: ShelfLook | null | undefined, root: HTMLElement = document.documentElement) {
  const full = fullLook(look)
  for (const g of LOOK_GROUPS) {
    if (full[g.name] === g.default) root.removeAttribute(`data-${g.name}`)
    else root.setAttribute(`data-${g.name}`, full[g.name])
  }
  writePref("look", JSON.stringify(full))
}

/** The last look on this device, so the room is dressed before the account loads. */
export function savedLook(): ShelfLook {
  try {
    return JSON.parse(readPref("look") ?? "{}")
  } catch {
    return {}
  }
}
