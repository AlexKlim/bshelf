import { useId, useState, type CSSProperties } from "react"
import { useTranslation } from "react-i18next"
import { saveShelfLook } from "@/api"
import { ShelfDecor } from "@/components/ShelfDecor"
import { Choices } from "@/components/ui"
import { fullLook, LOOK_GROUPS, swatch, themeOf, THEMES, type LookGroup, type ShelfLook } from "@/lib/look"
import { useSession } from "@/lib/session"
import { useOnline } from "@/lib/useOnline"

// Public-domain titles, so the sample shelf reads like a shelf without anyone's library in it.
const SAMPLE = [
  { title: "Анна Каренина", author: "Л. Толстой", lang: "ru", cloth: "oxblood", w: 40, h: 176 },
  { title: "Pride and Prejudice", author: "J. Austen", lang: "en", cloth: "linen", w: 34, h: 160 },
  { title: "Мёртвые души", author: "Н. Гоголь", lang: "ru", cloth: "bottle", w: 36, h: 168 },
  { title: "Moby-Dick", author: "H. Melville", lang: "en", cloth: "navy", w: 44, h: 184 },
  { title: "Вишнёвый сад", author: "А. Чехов", lang: "ru", cloth: "ochre", w: 28, h: 144 },
  { title: "Jane Eyre", author: "C. Brontë", lang: "en", cloth: "plum", w: 38, h: 168 },
  { title: "Евгений Онегин", author: "А. Пушкин", lang: "ru", cloth: "sage", w: 32, h: 152 },
  { title: "Middlemarch", author: "G. Eliot", lang: "en", cloth: "slate", w: 42, h: 176 },
  { title: "Обломов", author: "И. Гончаров", lang: "ru", cloth: "linen", w: 36, h: 160 },
  { title: "Dracula", author: "B. Stoker", lang: "en", cloth: "oxblood", w: 34, h: 152 },
  { title: "Отцы и дети", author: "И. Тургенев", lang: "ru", cloth: "navy", w: 30, h: 168 },
  { title: "Emma", author: "J. Austen", lang: "en", cloth: "ochre", w: 36, h: 144 },
]

const WITH_SWATCH: LookGroup[] = ["wall", "wood", "spines"]

function SamplePreview() {
  const { t } = useTranslation()
  return (
    <div className="bs-case bs-look-preview" aria-hidden="true">
      <section className="bs-shelf">
        <p className="bs-shelf__plaque">{t("look.preview")}</p>
        <ul className="bs-shelf__row">
          {SAMPLE.map((book) => (
            <li key={book.title}>
              <span
                className={`bs-spine bs-cloth--${book.cloth}`}
                lang={book.lang}
                style={{ "--spine-w": `${book.w}px`, "--spine-h": `${book.h}px` } as CSSProperties}
              >
                <span className="bs-spine__text">
                  <span className="bs-spine__title">{book.title}</span>
                  <span className="bs-spine__author">{book.author}</span>
                </span>
              </span>
            </li>
          ))}
        </ul>
        <div className="bs-shelf__plank" />
      </section>
      <ShelfDecor />
    </div>
  )
}

function GroupChoices({
  name,
  value,
  disabled,
  onChange,
}: {
  name: LookGroup
  value: string
  disabled: boolean
  onChange: (value: string) => void
}) {
  const { t } = useTranslation()
  const radio = useId()
  const group = LOOK_GROUPS.find((g) => g.name === name)!
  return (
    <fieldset className="bs-choices" disabled={disabled}>
      <legend>{t(`look.groups.${name}`)}</legend>
      {group.options.map((o) => {
        const color = WITH_SWATCH.includes(name) ? swatch(name, o.id) : undefined
        return (
          <label key={o.id} className="bs-choice">
            <input type="radio" name={radio} checked={value === o.id} onChange={() => onChange(o.id)} />
            <span>
              {color && <span className="bs-swatch" style={{ background: color }} aria-hidden="true" />}
              {t(`look.${name}.${o.id}`)}
            </span>
          </label>
        )
      })}
    </fieldset>
  )
}

export function LookSection() {
  const { t } = useTranslation()
  const { user, setUser } = useSession()
  const online = useOnline()
  const [error, setError] = useState<string | null>(null)
  const look = fullLook(user?.shelf_look)
  const theme = themeOf(look)

  const save = (next: ShelfLook) => {
    if (!user) return
    const before = user
    setError(null)
    setUser({ ...user, shelf_look: next })
    saveShelfLook(next).then(
      ({ user: saved }) => setUser(saved),
      () => {
        setUser(before)
        setError(t("look.saveError"))
      },
    )
  }

  return (
    <>
      <SamplePreview />
      <div className="ac-group">
        <Choices
          legend={t("look.theme")}
          value={theme ?? ""}
          disabled={!online}
          onChange={(id) => save({ ...THEMES.find((th) => th.id === id)!.look })}
          options={[
            ...THEMES.map((th) => ({ value: th.id, label: t(`look.themes.${th.id}`) })),
            ...(theme ? [] : [{ value: "", label: t("look.custom") }]),
          ]}
        />
      </div>
      {LOOK_GROUPS.map((g) => (
        <div className="ac-group" key={g.name}>
          <GroupChoices name={g.name} value={look[g.name]} disabled={!online} onChange={(id) => save({ ...look, [g.name]: id })} />
        </div>
      ))}
      {error && (
        <p className="bs-field__error" role="alert">
          {error}
        </p>
      )}
    </>
  )
}
