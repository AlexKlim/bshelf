import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import i18n from "@/i18n"
import type { BookDetail } from "@/lib/types"
import { book, mockFetch } from "@/test/fixtures"
import { BookRating } from "./BookRating"

const detail = (rating: number | null): BookDetail => ({
  ...book({ id: "b1", rating }),
  isbn: null,
  match_source: "manual",
  notes: [],
  highlights: [],
  highlights_count: 0,
})

describe("BookRating", () => {
  beforeEach(() => i18n.changeLanguage("en"))
  afterEach(() => vi.unstubAllGlobals())

  it("sets a rating and clears it when the same star is pressed again", async () => {
    const sent: unknown[] = []
    mockFetch((url, init) => {
      const body = JSON.parse(String(init.body))
      sent.push(body)
      return [200, { book: detail(body.rating) }]
    })
    const onBook = vi.fn()
    const { rerender } = render(<BookRating book={detail(null)} onBook={onBook} />)

    await userEvent.click(screen.getByRole("button", { name: "4 stars" }))
    expect(onBook).toHaveBeenLastCalledWith(expect.objectContaining({ rating: 4 }))

    rerender(<BookRating book={detail(4)} onBook={onBook} />)
    expect(screen.getByRole("button", { name: "4 stars" })).toHaveAttribute("aria-pressed", "true")
    await userEvent.click(screen.getByRole("button", { name: "4 stars" }))

    expect(sent).toEqual([{ rating: 4 }, { rating: null }])
    expect(onBook).toHaveBeenLastCalledWith(expect.objectContaining({ rating: null }))
  })
})
