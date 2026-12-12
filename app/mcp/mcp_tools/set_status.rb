module McpTools
  class SetStatus < BaseTool
    tool_name "set_status"
    description "Sets the status of a book already on the user's shelf, by id (from search_shelf or list_shelf). " \
      "Use it for \"I'm listening to X now\", \"I finished X\", \"I own X\" or \"move X back to want\". " \
      "Pass format audio for listening or the format the user reads in; an edition in that format is used or added. " \
      "Without a format a book with a single edition changes that edition. Any status can be set, also back to an " \
      "earlier one, for example in_progress again for a re-read."
    input_schema(
      properties: {
        book_id: { type: "string", description: "Book id (UUID)" },
        status: { type: "string", enum: Reading::STATUSES },
        format: { type: "string", enum: Edition::FORMATS - [ "unknown" ] },
        started_at: { type: "string", description: "YYYY-MM-DD, for status in_progress" },
        finished_at: { type: "string", description: "YYYY-MM-DD, for status done" }
      },
      required: %w[book_id status]
    )
    annotations(read_only_hint: false, destructive_hint: false, idempotent_hint: true, open_world_hint: false)

    def self.required_scope = "books:write"

    def self.call(book_id:, status:, server_context:, format: nil, started_at: nil, finished_at: nil)
      user = server_context[:user]
      book = user.books.find_by(uuid: book_id) if book_id.to_s.match?(UUID)
      return fail_with(:not_found, field: :book_id) unless book
      return fail_with(:inclusion, field: :status) unless Reading::STATUSES.include?(status)
      return fail_with(:inclusion, field: :format) if format && (format == "unknown" || !Edition::FORMATS.include?(format))

      dates = ReadingDates.parse(started_at:, finished_at:).compact
      edition = book.with_lock { pick(book, format, status, dates) }
      return fail_with(:ambiguous, field: :format, formats: book.editions.map(&:format)) unless edition

      summary = Shelf.new(user).summaries([ book.id ]).first
      respond("Updated: #{describe(summary)}", { code: "updated", book: summary })
    rescue ReadingDates::Invalid => e
      fail_with(:invalid, field: e.field)
    end

    def self.pick(book, format, status, dates)
      editions = book.editions.includes(:reading).order(:id).to_a
      edition = format ? editions.find { it.format == format } : (editions.first if editions.one?)
      edition ||= editions.find { it.format == "unknown" } if format
      if edition.nil?
        return unless format

        field = StatusResolver::DEFAULT_DATE[status]
        return ::AddBook.add_edition(book, format:, status:, source: "mcp", **{ field => Time.current }.compact, **dates)
      end

      edition.update!(format:) if format && edition.format == "unknown"
      reading = edition.reading || edition.create_reading!(user: book.user, status:, status_source: "manual")
      StatusResolver.manual!(reading, status:, **dates)
      edition
    end
  end
end
