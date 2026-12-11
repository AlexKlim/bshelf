import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import i18n from "@/i18n"
import type { GoodreadsReport } from "@/lib/types"
import { mockFetch } from "@/test/fixtures"
import { GoodreadsImportScreen } from "./GoodreadsImportScreen"

const report = (overrides: Partial<GoodreadsReport> = {}): GoodreadsReport => ({
  total: 5,
  added: 3,
  updated: 0,
  unchanged: 1,
  skipped: 1,
  ratings: 2,
  notes: 1,
  statuses: { done: 2, in_progress: 1, want: 1, owned: 0 },
  skipped_shelves: { "did-not-finish": 1 },
  ...overrides,
})

const csv = () => new File(["Title,Exclusive Shelf\nDune,read\n"], "goodreads_library_export.csv", { type: "text/csv" })

const renderScreen = () =>
  render(
    <MemoryRouter>
      <GoodreadsImportScreen />
    </MemoryRouter>,
  )

describe("Goodreads import", () => {
  beforeEach(() => i18n.changeLanguage("en"))
  afterEach(() => vi.unstubAllGlobals())

  it("shows what the file holds, then imports it", async () => {
    const fetch = mockFetch((url, init) => {
      if (url !== "/api/v1/imports/goodreads") return [404, {}]
      const preview = (init.body as FormData).get("preview") === "true"
      return [200, { preview, import: preview ? report() : report({ added: 3, updated: 1, unchanged: 0 }) }]
    })
    renderScreen()

    await userEvent.upload(screen.getByLabelText("Goodreads export file"), csv())

    expect(await screen.findByText("5 books in the file: 3 new, 1 already on the shelf")).toBeInTheDocument()
    expect(screen.getByText("2 read · 1 reading · 1 want")).toBeInTheDocument()
    expect(screen.getByText("2 ratings · 1 review or note")).toBeInTheDocument()
    expect(screen.getByText("1 book skipped, it is on the shelf did-not-finish")).toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: "Import 4 books" }))

    expect(await screen.findByText("Added 3 books, updated 1")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "To the bookcase" })).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledTimes(2)
    expect((fetch.mock.calls[1][1].body as FormData).get("file")).toBeInstanceOf(File)
  })

  it("says when the file is not a Goodreads export", async () => {
    mockFetch(() => [422, { errors: [{ code: "invalid", field: "file" }] }])
    renderScreen()

    await userEvent.upload(screen.getByLabelText("Goodreads export file"), csv())

    expect(await screen.findByText("This is not a Goodreads export. Choose the CSV file from Export Library.")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Choose CSV file" })).toBeInTheDocument()
  })
})
