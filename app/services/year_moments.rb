# The highlights of a reading year for the wrap-up cards: firsts, records and favourites.
# Takes YearStats rows (sorted by finish) and returns only the moments the data supports.
class YearMoments
  BOOK_KEYS = %i[id title author cover_url cloth cloth_color].freeze

  def initialize(books)
    @books = books
  end

  def call
    return [] if books.empty?

    [
      { kind: "first_book", book: card(books.first) },
      (books.size > 1 && { kind: "last_book", book: card(books.last) }),
      longest_book,
      quickest_read,
      busiest_month,
      favorite_author,
      top_genre,
      pages
    ].select(&:itself)
  end

  private

  attr_reader :books

  def card(book) = book.slice(*BOOK_KEYS)

  def longest_book
    book = books.select { it[:page_count].to_i.positive? }.max_by { it[:page_count] }
    book && { kind: "longest_book", book: card(book), pages: book[:page_count] }
  end

  def quickest_read
    timed = books.filter_map do |book|
      next unless book[:started_at] && book[:started_at] <= book[:finished_at]

      [ book, [ (book[:finished_at].to_date - book[:started_at].to_date).to_i, 1 ].max ]
    end
    book, days = timed.min_by { |b, d| [ d, b[:finished_at] ] }
    book && { kind: "quickest_read", book: card(book), days: }
  end

  def busiest_month
    month, rows = books.group_by { it[:finished_at].month }.max_by { |m, rows| [ rows.size, -m ] }
    rows.size > 1 && { kind: "busiest_month", month:, count: rows.size }
  end

  def favorite_author
    author, count = books.filter_map { it[:author] }.tally.min_by { |a, c| [ -c, a ] }
    count.to_i > 1 && { kind: "favorite_author", author:, count: }
  end

  def top_genre
    genre, count = books.filter_map { it[:genre] }.tally.min_by { |g, c| [ -c, g ] }
    genre && { kind: "top_genre", genre:, count: }
  end

  def pages
    total = books.sum { it[:page_count].to_i }
    total.positive? && { kind: "pages", pages: total }
  end
end
