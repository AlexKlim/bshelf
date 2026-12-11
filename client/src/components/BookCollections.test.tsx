import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router-dom"
import i18n from "@/i18n"
import type { BookDetail } from "@/lib/types"
import { book, mockFetch } from "@/test/fixtures"
import { BookCollections } from "./BookCollections"

const detail = (overrides: Partial<BookDetail> = {}): BookDetail => ({
  ...book({ id: "b1", title: "Solaris" }),
  isbn: null,
  match_source: "manual",
  notes: [],
  highlights: [],
  highlights_count: 0,
  collections: [],
  ...overrides,
})

const all = [
  { id: "c1", name: "Space", description: null, count: 1, covers: [], created_at: "", updated_at: "" },
  { id: "c2", name: "Gifts", description: null, count: 0, covers: [], created_at: "", updated_at: "" },
]

describe("BookCollections", () => {
  beforeEach(() => i18n.changeLanguage("en"))
  afterEach(() => vi.unstubAllGlobals())

  it("links to the collections the book is in", () => {
    render(
      <MemoryRouter>
        <BookCollections book={detail({ collections: [{ id: "c1", name: "Space" }] })} onBook={() => {}} />
      </MemoryRouter>,
    )

    expect(screen.getByRole("link", { name: "Space" })).toHaveAttribute("href", "/collections/c1")
  })

  it("puts the book into a collection and makes a new one with it", async () => {
    const calls: string[] = []
    mockFetch((url, init) => {
      calls.push(`${init.method ?? "GET"} ${url} ${init.body ?? ""}`.trim())
      if (url === "/api/v1/collections" && init.method === "POST") return [201, { collection: { ...all[0], id: "c3", name: "Trip" } }]
      if (init.method === "POST") return [201, { collection: all[1] }]
      return [200, { collections: all }]
    })
    const onBook = vi.fn()
    const { rerender } = render(
      <MemoryRouter>
        <BookCollections book={detail()} onBook={onBook} />
      </MemoryRouter>,
    )

    await userEvent.click(screen.getByRole("button", { name: "Add to collection" }))
    await userEvent.click(await screen.findByRole("checkbox", { name: "Gifts" }))
    expect(onBook).toHaveBeenLastCalledWith(expect.objectContaining({ collections: [{ id: "c2", name: "Gifts" }] }))

    rerender(
      <MemoryRouter>
        <BookCollections book={detail({ collections: [{ id: "c2", name: "Gifts" }] })} onBook={onBook} />
      </MemoryRouter>,
    )
    await userEvent.type(screen.getByLabelText("New collection"), "Trip")
    await userEvent.click(screen.getByRole("button", { name: "Create" }))

    await vi.waitFor(() =>
      expect(onBook).toHaveBeenLastCalledWith(
        expect.objectContaining({ collections: [{ id: "c2", name: "Gifts" }, { id: "c3", name: "Trip" }] }),
      ),
    )
    expect(calls).toContain('POST /api/v1/collections/c2/books {"book_id":"b1"}')
    expect(calls).toContain('POST /api/v1/collections {"name":"Trip","book_ids":["b1"]}')
  })
})
