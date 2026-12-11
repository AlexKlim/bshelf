require "csv"

# Reads the library export Goodreads offers under My Books > Import and export and puts it on the
# person's shelves. Books already on a shelf are matched by title and author, as AddBook does, and only
# move forward: an import never takes a status back, replaces a rating, or overwrites a known date.
class GoodreadsImport
  SOURCE = "goodreads".freeze
  # Keeps one import inside a single request: about 10 ms a new book.
  MAX_ROWS = 5_000
  BATCH = 100
  REQUIRED = [ "Title", "Exclusive Shelf" ].freeze
  STATUSES = { "read" => "done", "currently-reading" => "in_progress", "to-read" => "want" }.freeze
  AUDIO = /audio|audible|mp3/i
  EBOOK = /kindle|ebook|e-book|nook|epub/i
  # "Dune (Dune Chronicles, #1)": the series part is Goodreads' own decoration, not the book's title.
  SERIES = /\s*\([^()]*#\s*\d+(?:\.\d+)?\)\z/

  class Invalid < StandardError; end

  Row = Data.define(:title, :author, :status, :shelf, :format, :rating, :finished_at, :isbn, :year,
    :page_count, :notes)

  def self.call(user, csv, dry_run: false) = new(user).call(csv, dry_run:)

  def self.parse(csv)
    table = CSV.parse(csv.to_s.delete_prefix("﻿"), headers: true, skip_blanks: true)
    raise Invalid, "not a Goodreads export" unless (REQUIRED - table.headers.compact).empty?
    raise Invalid, "too many rows" if table.size > MAX_ROWS

    table.filter_map { row(it) }
  rescue CSV::MalformedCSVError, ArgumentError, Encoding::CompatibilityError
    raise Invalid, "not a CSV file"
  end

  def self.row(cells)
    title = cells["Title"].to_s.sub(SERIES, "").squish
    return if title.empty?

    shelf = cells["Exclusive Shelf"].to_s.strip
    status = STATUSES[shelf]
    status = "owned" if status == "want" && cells["Owned Copies"].to_i.positive?
    rating = cells["My Rating"].to_i
    Row.new(title:, author: authors(cells), status:, shelf:, format: format(cells["Binding"]),
      rating: rating.between?(1, 5) ? rating : nil, finished_at: (date(cells["Date Read"]) if status == "done"),
      isbn: isbn(cells["ISBN13"]) || isbn(cells["ISBN"]), year: year(cells), page_count: positive(cells["Number of Pages"]),
      notes: [ review(cells["My Review"]), cells["Private Notes"].to_s.strip ].compact_blank.map { it[0, 10_000] })
  end

  def self.authors(cells)
    names = [ cells["Author"], *cells["Additional Authors"].to_s.split(",") ]
    names.map(&:to_s).map(&:squish).compact_blank.uniq.join(", ").presence
  end

  def self.format(binding)
    case binding.to_s
    when AUDIO then "audio"
    when EBOOK then "ebook"
    else "unknown"
    end
  end

  # Goodreads writes ISBNs as spreadsheet formulas, ="0441172717", so Excel keeps the leading zero.
  def self.isbn(value) = value.to_s.delete("^0-9Xx").upcase.presence

  def self.year(cells) = [ cells["Original Publication Year"], cells["Year Published"] ].filter_map { positive(it) }.first

  def self.positive(value) = value.to_s.strip.match?(/\A\d+\z/) && value.to_i.positive? ? value.to_i : nil

  def self.date(value)
    Date.strptime(value.to_s.strip, "%Y/%m/%d").in_time_zone if value.present?
  rescue Date::Error
    nil
  end

  def self.review(value) = value.to_s.gsub(%r{<br\s*/?>}i, "\n").gsub(/<[^>]+>/, "").strip

  def initialize(user)
    @user = user
  end

  def call(csv, dry_run: false)
    rows = self.class.parse(csv)
    report = { total: rows.size, added: 0, updated: 0, unchanged: 0, skipped: 0, ratings: 0, notes: 0,
      statuses: Reading::STATUSES.index_with(0), skipped_shelves: Hash.new(0) }
    # One transaction per batch: commits, not lookups, are most of an import's time.
    rows.each_slice(BATCH) { |batch| Book.transaction { batch.each { import(it, report, dry_run:) } } }
    report
  end

  private

  def import(row, report, dry_run:)
    unless row.status
      report[:skipped] += 1
      report[:skipped_shelves][row.shelf] += 1
      return
    end

    book = find(row.title, row.author)
    Book.transaction(requires_new: true) { apply(row, book, report, dry_run:) }
    report[:statuses][row.status] += 1
    report[:ratings] += 1 if row.rating
    report[:notes] += row.notes.size
  rescue ActiveRecord::RecordInvalid
    report[:skipped] += 1
  end

  def apply(row, book, report, dry_run:)
    if dry_run
      draft = Book.new(user: @user, title: row.title, author: row.author, rating: row.rating, title_key: TextKey.title(row.title))
      draft.validate!
      report[book ? :unchanged : :added] += 1
      index(draft) unless book
    elsif book
      report[update(book, row) ? :updated : :unchanged] += 1
    else
      add(row)
      report[:added] += 1
    end
  end

  def add(row)
    book = Book.transaction do
      created = @user.books.create!(title: row.title, author: row.author, rating: row.rating,
        isbn: row.isbn, isbn_source: row.isbn && SOURCE, year: row.year, page_count: row.page_count)
      AddBook.add_edition(created, format: row.format, status: row.status, source: SOURCE,
        status_source: SOURCE, finished_at: row.finished_at)
      row.notes.each { created.notes.create!(user: @user, body: it) }
      created
    end
    index(book)
  end

  def update(book, row)
    changed = AddBook.record(book, status: row.status, format: row.format, source: SOURCE,
      finished_at: row.finished_at).present?
    changed |= fill_finished_at(book, row.finished_at)
    details = { rating: row.rating, isbn: row.isbn, year: row.year, page_count: row.page_count }
      .select { |field, value| value && book[field].nil? }
    details[:isbn_source] = SOURCE if details[:isbn]
    changed |= book.update!(details) if details.any?
    bodies = book.notes.pluck(:body).to_set
    fresh = row.notes.reject { bodies.include?(it) }
    fresh.each { book.notes.create!(user: @user, body: it) }
    changed || fresh.any?
  end

  # A book finished before the import, without a date, takes the date Goodreads knows.
  def fill_finished_at(book, finished_at)
    return false unless finished_at

    reading = book.readings.where(status: "done", finished_at: nil).order(:id).first
    reading&.update!(finished_at:).present?
  end

  # AddBook.find_duplicate, with the person's books loaded once and indexed by both folded forms of
  # their titles that TextKey.same_title? compares, so a library of thousands of rows is not scanned per row.
  def find(title, author)
    key = TextKey.title(title)
    return if key.empty?

    full, core = folds(title)
    candidates = [ full, core ].uniq.flat_map { books_by_fold.fetch(it, []) }.uniq
    matches = candidates.filter_map do |(book, theirs, their_core)|
      same = full == theirs || full == their_core || core == theirs
      book if same && (author.blank? || TextKey.authors(author, book.author) != :different)
    end
    matches.find { it.title_key == key } || matches.min_by { it.id || Float::INFINITY }
  end

  def books_by_fold
    @books_by_fold ||= Hash.new { |hash, fold| hash[fold] = [] }.tap do |index|
      @user.books.order(:id).each { add_to(index, it) }
    end
  end

  def index(book) = add_to(books_by_fold, book)

  def add_to(index, book)
    full, core = folds(book.title)
    return if full.empty?

    entry = [ book, full, core ]
    [ full, core ].compact_blank.uniq.each { index[it] << entry }
  end

  def folds(title) = [ TextKey.folded(title), TextKey.folded(TextKey.core_title(title)) ]
end
