import tokens from "@design/tokens.json"
import en from "@/locales/en/common.json"
import ru from "@/locales/ru/common.json"
import { applyLook, fullLook, LOOK_GROUPS, savedLook, themeOf, THEMES } from "./look"

describe("bookcase look", () => {
  it("fills missing or unknown groups with their defaults", () => {
    expect(fullLook({ wood: "walnut", light: "disco" })).toEqual({
      wall: "grey",
      wood: "walnut",
      spines: "cloth",
      light: "off",
      decor: "none",
    })
    expect(fullLook(undefined)).toEqual(fullLook({}))
  })

  it("recognizes a theme only when every group matches it", () => {
    expect(themeOf({})).toBe("classic")
    expect(themeOf(THEMES[1].look)).toBe(THEMES[1].id)
    expect(themeOf({ ...THEMES[1].look, wood: "birch" })).toBeNull()
  })

  it("sets data attributes only for choices that differ from the default and remembers them", () => {
    const root = document.createElement("html")
    applyLook({ wood: "ebony", wall: "grey" }, root)

    expect(root.getAttribute("data-wood")).toBe("ebony")
    expect(root.hasAttribute("data-wall")).toBe(false)
    expect(savedLook()).toMatchObject({ wood: "ebony", wall: "grey" })

    applyLook({}, root)
    expect(root.hasAttribute("data-wood")).toBe(false)
  })

  it("names every option and theme in both languages", () => {
    for (const locale of [en, ru]) {
      for (const g of LOOK_GROUPS) {
        expect(locale.look.groups).toHaveProperty(g.name)
        for (const o of g.options) expect(locale.look[g.name]).toHaveProperty(o.id)
      }
      for (const theme of THEMES) expect(locale.look.themes).toHaveProperty(theme.id)
    }
  })

  it("builds themes only from options that exist", () => {
    for (const theme of tokens.looks.themes) expect(fullLook(theme.look)).toEqual(theme.look)
  })
})
