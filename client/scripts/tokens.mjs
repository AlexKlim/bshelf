import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const design = (file) => fileURLToPath(new URL(`../../design/${file}`, import.meta.url))

export function renderTokens(tokens) {
  const value = (v) => String(v).replace(/^\{(.+)\}$/, "var(--$1)")
  const groups = [tokens.color, tokens.spacing, tokens.radius, tokens.size, tokens.shadow]
  const lines = [
    ...groups.flatMap((group) => group.tokens.map((t) => `  --${t.name}: ${value(t.value)};`)),
    ...Object.entries(tokens.type.families).map(([name, family]) => `  --font-${name}: ${family};`),
  ]
  const looks = (tokens.looks?.groups ?? []).flatMap((group) =>
    group.options
      .filter((option) => Object.keys(option.tokens).length > 0)
      .map((option) => {
        const vars = Object.entries(option.tokens).map(([name, v]) => `  --${name}: ${value(v)};`)
        return `\n:root[data-${group.name}="${option.id}"] {\n${vars.join("\n")}\n}\n`
      }),
  )
  return `/* Book Shelf - generated from design/tokens.json */\n:root {\n${lines.join("\n")}\n}\n${looks.join("")}`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(design("tokens.css"), renderTokens(JSON.parse(readFileSync(design("tokens.json"), "utf8"))))
}
