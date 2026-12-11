import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import i18n from "@/i18n"
import type { CollectionDetail } from "@/lib/types"
import { book, mockFetch } from "@/test/fixtures"
import { CollectionScreen } from "./CollectionScreen"

const solaris = book({ id: "b1", title: "Solaris" })
const dune = book({ id: "b2", title: "Dune" })

const detail = (books = [solaris]): CollectionDetail => ({
  id: "c1",
  name: "Space",
  description: "Ships and planets",
  count: books.length,
  covers: books,
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
  books,
})

const renderScreen = () =>
  render(
    <MemoryRouter initialEntries={["/collections/c1"]}>
      <Routes>
        <Route path="/collections" element={<p>All collections page</p>} />
        <Route path="/collections/:id" element={<CollectionScreen />} />
      </Routes>
    </MemoryRouter>,
  )

describe("CollectionScreen", () => {
  beforeEach(() => i18n.changeLanguage("en"))
  afterEach(() => vi.unstubAllGlobals())

  it("lists the books and removes one", async () => {
    const calls: string[] = []
    let books = [solaris, dune]
    mockFetch((url, init) => {
      calls.push(`${init.method ?? "GET"} ${url}`)
      if (init.method === "DELETE") books = [dune]
      return [200, { collection: detail(books) }]
    })
    renderScreen()

    expect(await screen.findByRole("heading", { name: "Space" })).toBeInTheDocument()
    expect(screen.getByText("Ships and planets")).toBeInTheDocument()
    const list = screen.getByRole("list", { name: "Space" })
    expect(within(list).getAllByRole("listitem")).toHaveLength(2)

    await userEvent.click(screen.getByRole("button", { name: "Remove Solaris from the collection" }))

    await vi.waitFor(() => expect(within(list).getAllByRole("listitem")).toHaveLength(1))
    expect(calls).toContain("DELETE /api/v1/collections/c1/books/b1")
  })

  it("finds a book on the shelf and adds it", async () => {
    let books = [solaris]
    const posted: unknown[] = []
    mockFetch((url, init) => {
      if (url.startsWith("/api/v1/search")) return [200, { query: "du", answer: { kind: "similar", count: 2 }, books: [solaris, dune] }]
      if (init.method === "POST") {
        posted.push(JSON.parse(String(init.body)))
        books = [solaris, dune]
        return [201, { collection: detail(books) }]
      }
      return [200, { collection: detail(books) }]
    })
    renderScreen()

    await userEvent.type(await screen.findByLabelText("Find a book on your shelf"), "du")
    const add = await screen.findByRole("button", { name: "Add" })
    expect(screen.getAllByRole("button", { name: "Add" })).toHaveLength(1)
    await userEvent.click(add)

    await vi.waitFor(() => expect(within(screen.getByRole("list", { name: "Space" })).getAllByRole("listitem")).toHaveLength(2))
    expect(posted).toEqual([{ book_id: "b2" }])
  })

  it("asks before deleting and goes back to all collections", async () => {
    mockFetch((_url, init) => (init.method === "DELETE" ? [204, null] : [200, { collection: detail() }]))
    renderScreen()

    await userEvent.click(await screen.findByRole("button", { name: "Delete collection" }))
    expect(screen.getByText("Delete “Space”? The books stay on the shelf.")).toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: "Delete" }))

    expect(await screen.findByText("All collections page")).toBeInTheDocument()
  })

  it("says so when the collection is gone", async () => {
    mockFetch(() => [404, { errors: [{ code: "not_found" }] }])
    renderScreen()

    expect(await screen.findByText("Not found.")).toBeInTheDocument()
  })
})
