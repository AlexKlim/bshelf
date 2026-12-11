import tokens from "@design/tokens.json"
import type { CSSProperties } from "react"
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

const BASE = Object.fromEntries(tokens.color.tokens.map((t) => [t.name, t.value]))
const cssValue = (v: string) => v.replace(/^\{(.+)\}$/, "var(--$1)")

/**
 * The look's tokens as inline custom properties, for a preview tile that must show
 * this look whatever the room around it wears.
 */
export function lookVars(look: ShelfLook): CSSProperties {
  const full = fullLook(look)
  const vars: Record<string, string> = {}
  for (const g of LOOK_GROUPS) {
    const chosen = g.options.find((o) => o.id === full[g.name])!
    const names = new Set(g.options.flatMap((o) => Object.keys(o.tokens)))
    for (const name of names) vars[`--${name}`] = cssValue(chosen.tokens[name] ?? BASE[name])
  }
  return vars as CSSProperties
}
