import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import i18n from "@/i18n"
import type { Stats, StatsBook } from "@/lib/types"
import { mockFetch } from "@/test/fixtures"
import { StatsScreen } from "./StatsScreen"

const thisYear = new Date().getFullYear()

const row = (id: string, extra: Partial<StatsBook> = {}): StatsBook => ({
  id,
  title: `Book ${id}`,
  author: null,
  formats: ["audio"],
  finished_at: `${thisYear}-03-10T00:00:00.000Z`,
  minutes: null,
  ...extra,
})

function stats(year: number, overrides: Partial<Stats> = {}): Stats {
  return {
    year,
    years: [thisYear, thisYear - 2],
    total: 0,
    by_format: {},
    total_minutes: null,
    months: Array.from({ length: 12 }, (_, i) => ({ month: i + 1, books: [] as StatsBook[] })),
    no_date_count: 0,
    top_authors: [],
    ...overrides,
  }
}

const renderStats = () =>
  render(
    <MemoryRouter>
      <StatsScreen />
    </MemoryRouter>,
  )

describe("StatsScreen", () => {
  beforeEach(() => i18n.changeLanguage("en"))
  afterEach(() => vi.unstubAllGlobals())

  it("offers every year the server returns, next year included", async () => {
    mockFetch((url) => {
      const year = Number(new URL(url, "http://x").searchParams.get("year") ?? thisYear)
      return [200, stats(year, { years: [thisYear + 1, thisYear - 1] })]
    })
    renderStats()

    expect(await screen.findByRole("button", { name: `Next year ${thisYear + 1}` })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: `Previous year ${thisYear - 1}` })).toBeInTheDocument()
  })

  it("offers only years that exist plus the current one", async () => {
    mockFetch((url) => {
      const year = Number(new URL(url, "http://x").searchParams.get("year") ?? thisYear)
      return [200, stats(year)]
    })
    renderStats()

    const prev = await screen.findByRole("button", { name: `Previous year ${thisYear - 2}` })
    expect(screen.queryByRole("button", { name: /^Next year/ })).toBeNull()

    await userEvent.click(prev)

    expect(await screen.findByRole("button", { name: `Next year ${thisYear}` })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /^Previous year/ })).toBeNull()
  })

  it("draws the genre star with each genre's share of the year", async () => {
    mockFetch(() => [200, stats(thisYear, { total: 8, by_genre: { psychology: 3, fantasy: 1 } })])
    renderStats()

    const star = await screen.findByRole("img", { name: /^0% Fiction, 13% Sci-fi & fantasy, 0% Crime, 38% Psychology/ })
    expect(star).toBeInTheDocument()
  })

  it("leaves the star out until a genre is known", async () => {
    mockFetch(() => [200, stats(thisYear, { total: 4, by_genre: {} })])
    renderStats()

    await screen.findByRole("button", { name: /^Previous year/ })
    expect(screen.queryByText("Genres")).toBeNull()
  })

  it("labels the year buttons in Russian", async () => {
    await i18n.changeLanguage("ru")
    mockFetch(() => [200, stats(thisYear)])
    renderStats()
    expect(await screen.findByRole("button", { name: `Предыдущий год ${thisYear - 2}` })).toBeInTheDocument()
  })

  it("takes the cloth and the listened and read counts from the server", async () => {
    const months = stats(thisYear).months
    months[2].books = [row("a", { cloth: "plum" }), row("b"), row("c", { formats: ["ebook", "personal_doc"] })]
    mockFetch(() => [200, stats(thisYear, { total: 3, by_format: { audio: 2, ebook: 1, personal_doc: 1 }, listened: 2, read: 1, months })])
    const { container } = renderStats()

    expect(await screen.findByRole("heading", { name: `${thisYear}: 3 books · 2 listened · 1 read` })).toBeInTheDocument()
    const books = container.querySelectorAll(".bs-stack__book")
    expect(books[0]).toHaveClass("bs-cloth--plum")
    expect(books[1]).toHaveClass("bs-cloth--blank")
  })

  it("sets a reading goal and shows the progress toward it", async () => {
    const calls: { url: string; init: RequestInit }[] = []
    mockFetch((url, init) => {
      calls.push({ url, init })
      if (init.method === "PUT") return [200, { goal: { year: thisYear, books: 20 } }]
      return [200, stats(thisYear, { total: 5, goal: null })]
    })
    renderStats()

    await userEvent.click(await screen.findByRole("button", { name: "Set a goal" }))
    const input = screen.getByLabelText(`Books to finish in ${thisYear}`)
    await userEvent.clear(input)
    await userEvent.type(input, "20")
    await userEvent.click(screen.getByRole("button", { name: "Save" }))

    const bar = await screen.findByRole("progressbar", { name: "5 of 20 books" })
    expect(bar).toHaveAttribute("aria-valuenow", "5")
    const put = calls.find((c) => c.init.method === "PUT")
    expect(put?.url).toContain(`/goals/${thisYear}`)
    expect(JSON.parse(String(put?.init.body))).toEqual({ books: 20 })
  })

  it("refuses a goal that is not a whole number of books", async () => {
    mockFetch(() => [200, stats(thisYear)])
    renderStats()

    await userEvent.click(await screen.findByRole("button", { name: "Set a goal" }))
    const input = screen.getByLabelText(`Books to finish in ${thisYear}`)
    await userEvent.clear(input)
    await userEvent.type(input, "0")
    await userEvent.click(screen.getByRole("button", { name: "Save" }))

    expect(screen.getByText("Enter a whole number from 1 to 1000.")).toBeInTheDocument()
  })

  it("puts the covers of the books finished that day on the calendar", async () => {
    const year = thisYear - 2
    const months = stats(year).months
    months[2].books = [
      row("a", { title: "Dune", finished_at: `${year}-03-10T08:00:00.000Z`, cover_url: "https://covers.example/dune.jpg" }),
      row("b", { title: "Solaris", finished_at: `${year}-03-10T20:00:00.000Z`, cloth: "navy" }),
    ]
    mockFetch(() => [200, stats(year, { total: 2, months })])
    const { container } = renderStats()

    const day = await screen.findByRole("button", { name: "March 10: Dune, Solaris" })
    expect(day.querySelector("img")).toHaveAttribute("src", "https://covers.example/dune.jpg")
    expect(day.querySelector(".bs-cloth--navy")).not.toBeNull()
    expect(screen.getByText("2 books finished")).toBeInTheDocument()

    await userEvent.click(day)
    expect(container.querySelector(".bs-cal__list")).toHaveTextContent("Dune")

    await userEvent.click(screen.getByRole("button", { name: "Previous month" }))
    expect(screen.getByText("No books finished this month.")).toBeInTheDocument()
  })

  it("shows the moments of the year", async () => {
    const book = { id: "a", title: "Dune", author: "Herbert", cover_url: null, cloth: "navy" as const }
    mockFetch(() => [
      200,
      stats(thisYear, {
        total: 3,
        moments: [
          { kind: "first_book", book },
          { kind: "quickest_read", book, days: 3 },
          { kind: "busiest_month", month: 5, count: 2 },
          { kind: "pages", pages: 1200 },
        ],
      }),
    ])
    renderStats()

    const section = await screen.findByRole("region", { name: `Moments of ${thisYear}` })
    expect(section).toHaveTextContent("First book of the yearDuneHerbert")
    expect(section).toHaveTextContent("Quickest readDunein 3 days")
    expect(section).toHaveTextContent("Busiest monthMay2 books")
    expect(section).toHaveTextContent("Pages turned1,200")
  })
})
