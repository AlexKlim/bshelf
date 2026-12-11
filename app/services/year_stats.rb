class YearStats
  TOP_AUTHORS = 5

  attr_reader :user, :year

  def self.counts(books)
    { listened: books.count { it[:formats].include?("audio") }, read: books.count { (it[:formats] - [ "audio" ]).any? } }
  end

  def initialize(user, year)
    @user = user
    @year = year
  end

  def call
    books = in_year
    {
      year:,
      years: finished_by_book.values.flatten.filter_map { it[:finished_at]&.year }.uniq.sort.reverse,
      total: books.size,
      **self.class.counts(books),
      by_format: books.flat_map { it[:formats] }.tally,
      by_genre: books.filter_map { it[:genre] }.tally,
      total_minutes: books.filter_map { it[:minutes] }.sum.nonzero?,
      months: (1..12).map { |month| { month:, books: books.select { it[:finished_at].month == month } } },
      no_date_count: finished_by_book.count { |_id, rows| rows.none? { it[:finished_at] } },
      top_authors: books.filter_map { it[:author] }.tally.sort_by { |author, count| [ -count, author ] }
        .first(TOP_AUTHORS).map { |author, count| { author:, count: } },
      goal: ReadingGoal.find_by(user:, year:)&.then { { books: it.books } },
      moments: YearMoments.new(books).call
    }
  end

  private

  def in_year
    finished_by_book.filter_map do |_id, rows|
      rows = rows.select { it[:finished_at]&.year == year }
      next if rows.empty?

      first = rows.first
      {
        id: first[:uuid], title: first[:title], author: first[:author], cloth: first[:cloth] || Cloth.for_uuid(first[:uuid]), cloth_color: first[:cloth_color],
        genre: first[:genre], cover_url: first[:cover_url], page_count: first[:page_count],
        started_at: rows.max_by { it[:finished_at] }[:started_at],
        formats: rows.map { it[:format] }.uniq.sort,
        finished_at: rows.map { it[:finished_at] }.max,
        minutes: rows.filter_map { it[:minutes] }.sum.nonzero?
      }
    end.sort_by { it[:finished_at] }
  end

  def finished_by_book
    @finished_by_book ||= user.readings.where(status: "done").joins(edition: :book)
      .pluck("books.id", "books.uuid", "books.title", "books.author", "books.cloth", "books.cloth_color", "books.genre", "books.cover_url",
        "books.page_count", "editions.format", "readings.started_at", "readings.finished_at", "readings.total_minutes")
      .map do |id, uuid, title, author, cloth, cloth_color, genre, cover_url, page_count, format, started_at, finished_at, minutes|
        { id:, uuid:, title:, author:, cloth:, cloth_color:, genre:, cover_url:, page_count:, format:, started_at:, finished_at:, minutes: }
      end
      .group_by { it[:id] }
  end
end
