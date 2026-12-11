# The Now shelf in the shape a home-screen widget draws: spines with their colours and sizes,
# what is up next, the wood colours and the labels in the request locale.
class ShelfWidget
  SPINES = 8
  UP_NEXT = 3

  def initialize(user)
    @user = user
  end

  def call
    shelves = Shelf.new(@user).shelves(limit: SPINES).index_by { it[:key] }
    now = shelves.fetch("now", { count: 0, books: [] })
    {
      count: now[:count],
      books: now[:books].map { spine(it) },
      up_next: shelves.fetch("want", { books: [] })[:books].first(UP_NEXT).map { it.slice(:id, :title, :author) },
      colors: {
        wall: Cloth::TOKENS.fetch("wood-back"),
        plank: Cloth::TOKENS.fetch("wood-oak"),
        edge: Cloth::TOKENS.fetch("wood-light"),
        ink: Cloth::TOKENS.fetch("spine-text-light")
      },
      labels: I18n.t("widget").slice(:title, :up_next, :empty, :open).merge(count: I18n.t("widget.count", count: now[:count]))
    }
  end

  private

  def spine(book)
    book.slice(:id, :title, :author, :cover_url).merge(
      color: book[:cloth_color] || Cloth::TOKENS.fetch("spine-#{book[:cloth]}"),
      ink: Cloth::TOKENS.fetch(Cloth::LIGHT_TEXT.include?(book[:cloth]) ? "spine-text-light" : "spine-text-dark"),
      **size(book)
    )
  end

  # Same rule as spineSize in client/src/lib/cloth.ts, so a book is as thick and tall as on the bookcase.
  def size(book)
    h = fnv(book[:id])
    t = if book[:page_count].to_i.positive? then (book[:page_count] - 150) / 650.0
    elsif book[:audio_minutes].to_i.positive? then (book[:audio_minutes] - 180) / 1320.0
    else 0.15 + ((h >> 12) % 5) / 10.0
    end
    { width: (28 + 16 * t.clamp(0.0, 1.0)).round, height: 136 + ((h >> 4) % 7) * 8 }
  end

  def fnv(id)
    id.to_s.each_char.reduce(2166136261) { |h, c| ((h ^ c.ord) * 16777619) & 0xFFFFFFFF }
  end
end
