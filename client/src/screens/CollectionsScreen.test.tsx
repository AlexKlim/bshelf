import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import i18n from "@/i18n"
import type { Collection } from "@/lib/types"
import { mockFetch } from "@/test/fixtures"
import { CollectionsScreen } from "./CollectionsScreen"

const collection = (overrides: Partial<Collection> = {}): Collection => ({
  id: "c1",
  name: "Space",
  description: null,
  count: 2,
  covers: [
    { id: "b1", title: "Solaris", author: "Lem", cover_url: null, cloth: "navy" },
    { id: "b2", title: "Dune", author: "Herbert", cover_url: "/dune.jpg", cloth: "ochre" },
  ],
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
  ...overrides,
})

const renderScreen = () =>
  render(
    <MemoryRouter initialEntries={["/collections"]}>
      <Routes>
        <Route path="/collections" element={<CollectionsScreen />} />
        <Route path="/collections/:id" element={<p>Opened collection</p>} />
      </Routes>
    </MemoryRouter>,
  )

describe("CollectionsScreen", () => {
  beforeEach(() => i18n.changeLanguage("en"))
  afterEach(() => vi.unstubAllGlobals())

  it("shows each collection as a fan of covers with its name and count", async () => {
    mockFetch(() => [200, { collections: [collection()] }])
    renderScreen()

    const link = await screen.findByRole("link", { name: /Space/ })
    expect(link).toHaveAttribute("href", "/collections/c1")
    expect(link).toHaveTextContent("2 books")
    expect(link.querySelectorAll(".bs-fan__cover")).toHaveLength(2)
  })

  it("invites to make the first collection when there are none", async () => {
    mockFetch(() => [200, { collections: [] }])
    renderScreen()

    expect(await screen.findByText(/No collections yet/)).toBeInTheDocument()
  })

  it("creates a collection and opens it", async () => {
    const bodies: unknown[] = []
    mockFetch((_url, init) => {
      if (init.method === "POST") {
        bodies.push(JSON.parse(String(init.body)))
        return [201, { collection: collection({ id: "c9", name: "Trip", count: 0, covers: [] }) }]
      }
      return [200, { collections: [] }]
    })
    renderScreen()

    await userEvent.click(await screen.findByRole("button", { name: "New collection" }))
    await userEvent.type(screen.getByLabelText("Name"), "Trip")
    await userEvent.click(screen.getByRole("button", { name: "Create" }))

    expect(await screen.findByText("Opened collection")).toBeInTheDocument()
    expect(bodies).toEqual([{ name: "Trip", description: "" }])
  })

  it("shows a taken name next to the field", async () => {
    mockFetch((_url, init) =>
      init.method === "POST"
        ? [422, { errors: [{ field: "name", code: "taken" }] }]
        : [200, { collections: [collection()] }],
    )
    renderScreen()

    await userEvent.click(await screen.findByRole("button", { name: "New collection" }))
    await userEvent.type(screen.getByLabelText("Name"), "space")
    await userEvent.click(screen.getByRole("button", { name: "Create" }))

    expect(await screen.findByText("You already have a collection with this name.")).toBeInTheDocument()
  })
})
