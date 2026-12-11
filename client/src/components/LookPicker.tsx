import { useState } from "react"
import { useTranslation } from "react-i18next"
import { LookTiles } from "@/components/LookTiles"
import { Choices } from "@/components/ui"
import { LOOK_GROUPS, themeOf, THEMES, type LookGroup } from "@/lib/look"
import { useLook } from "@/lib/useLook"
import { useOnline } from "@/lib/useOnline"

type Tab = "themes" | "wall" | "shelves"

/** Themes, the wall and the shelves, as in the sheet over the bookcase and in Account. */
export function LookPicker() {
  const { t } = useTranslation()
  const online = useOnline()
  const { look, save, failed } = useLook()
  const [tab, setTab] = useState<Tab>("themes")
  const theme = themeOf(look)
  const disabled = !online
  const groupTiles = (group: LookGroup) => (
    <LookTiles
      legend={t(`look.groups.${group}`)}
      value={look[group]}
      disabled={disabled}
      onChange={(id) => save({ ...look, [group]: id })}
      options={LOOK_GROUPS.find((g) => g.name === group)!.options.map((o) => ({
        id: o.id,
        label: t(`look.${group}.${o.id}`),
        look: { ...look, [group]: o.id },
      }))}
    />
  )
  const groupChips = (group: LookGroup) => (
    <Choices
      legend={t(`look.groups.${group}`)}
      value={look[group]}
      disabled={disabled}
      onChange={(id) => save({ ...look, [group]: id })}
      options={LOOK_GROUPS.find((g) => g.name === group)!.options.map((o) => ({ value: o.id, label: t(`look.${group}.${o.id}`) }))}
    />
  )

  return (
    <div className="bs-look">
      <Choices
        legend={t("look.tabs")}
        hideLegend
        value={tab}
        onChange={setTab}
        options={[
          { value: "themes", label: t("look.tab.themes") },
          { value: "wall", label: t("look.tab.wall") },
          { value: "shelves", label: t("look.tab.shelves") },
        ]}
      />
      {tab === "themes" && (
        <>
          <LookTiles
            legend={t("look.theme")}
            value={theme}
            disabled={disabled}
            onChange={(id) => save({ ...THEMES.find((th) => th.id === id)!.look })}
            options={THEMES.map((th) => ({ id: th.id, label: t(`look.themes.${th.id}`), look: th.look }))}
          />
          {!theme && <p className="bs-look__note">{t("look.customNote")}</p>}
        </>
      )}
      {tab === "wall" && groupTiles("wall")}
      {tab === "shelves" && (
        <>
          {groupTiles("wood")}
          {groupTiles("spines")}
          {groupChips("light")}
          {groupChips("decor")}
        </>
      )}
      {failed && (
        <p className="bs-field__error" role="alert">
          {t("look.saveError")}
        </p>
      )}
    </div>
  )
}
