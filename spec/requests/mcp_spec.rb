require "rails_helper"

RSpec.describe "MCP endpoint" do
  let(:user) { create(:user) }
  let(:token) { mcp_token(user) }
  let(:metadata_url) { "#{mcp_resource.sub(%r{/mcp\z}, "")}/.well-known/oauth-protected-resource/mcp" }

  describe "authentication" do
    it "answers 401 with a challenge pointing to the protected resource metadata" do
      mcp_call(nil, "tools/list")

      expect(response).to have_http_status(:unauthorized)
      expect(response.headers["WWW-Authenticate"])
        .to eq(%(Bearer scope="books:read books:write", resource_metadata="#{metadata_url}"))
    end

    it "rejects an unknown token as invalid_token" do
      mcp_call("nope", "tools/list")

      expect(response).to have_http_status(:unauthorized)
      expect(response.headers["WWW-Authenticate"]).to include('error="invalid_token"', "resource_metadata=")
    end

    it "rejects a token issued for another resource" do
      mcp_call(mcp_token(user, resource: "https://other.example/mcp"), "tools/list")

      expect(response).to have_http_status(:unauthorized)
      expect(json["error_description"]).to eq("Token was not issued for this resource")
    end

    it "rejects a token without a resource" do
      mcp_call(mcp_token(user, resource: nil), "tools/list")

      expect(response).to have_http_status(:unauthorized)
    end

    it "rejects an expired token" do
      raw = token
      Doorkeeper::AccessToken.last.update!(created_at: 2.hours.ago)

      mcp_call(raw, "tools/list")

      expect(response).to have_http_status(:unauthorized)
    end

    it "rejects the token once the grant is revoked from the profile" do
      raw = token
      sign_in_as(user)
      delete "/api/v1/assistants/#{claude_app.uuid}"
      expect(response).to have_http_status(:no_content)

      mcp_call(raw, "tools/list")

      expect(response).to have_http_status(:unauthorized)
      expect(response.headers["WWW-Authenticate"]).to include('error="invalid_token"')
    end

    it "does not accept a REST API token" do
      _record, raw = ApiToken.issue!(user:, name: "Shortcut")

      mcp_call(raw, "tools/list")

      expect(response).to have_http_status(:unauthorized)
    end
  end

  describe "tools" do
    it "completes the initialize handshake statelessly" do
      mcp_call(token, "initialize", { protocolVersion: "2025-11-25", capabilities: {},
        clientInfo: { name: "Claude", version: "1" } })

      expect(response).to have_http_status(:ok)
      expect(json["result"]).to include("protocolVersion" => "2025-11-25")
      expect(json.dig("result", "serverInfo", "name")).to eq("bshelf")
      expect(response.headers["Mcp-Session-Id"]).to be_nil
    end

    it "answers a tool call in claude.ai's stateless 2026-07-28 shape with typed text content" do
      create(:book, user:, title: "Solaris", status: "done", finished_at: Time.zone.local(2026, 3, 1))
      meta = { "io.modelcontextprotocol/protocolVersion" => "2026-07-28", "io.modelcontextprotocol/clientInfo" => { name: "claude-ai", version: "1" },
        "io.modelcontextprotocol/clientCapabilities" => {} }
      headers = { "Accept" => "application/json, text/event-stream", "Content-Type" => "application/json", "Host" => URI.parse(mcp_resource).host,
        "Authorization" => "Bearer #{token}", "MCP-Protocol-Version" => "2026-07-28", "Mcp-Method" => "tools/call", "Mcp-Name" => "reading_stats" }

      post "/mcp", params: { jsonrpc: "2.0", id: 7, method: "tools/call",
        params: { _meta: meta, name: "reading_stats", arguments: { year: 2026 } } }.to_json, headers: headers

      expect(response).to have_http_status(:ok)
      expect(json.dig("result", "content")).to eq([ { "type" => "text",
        "text" => "2026: 1 books, listened 0, read 1\nSolaris - Author (ebook, 2026-03-01)" } ])
    end

    it "lists only the tools the token's scopes allow" do
      mcp_call(token, "tools/list")
      expect(json.dig("result", "tools").map { it["name"] })
        .to match_array(%w[search_shelf list_shelf get_book add_book set_status remove_book reading_stats])

      mcp_call(mcp_token(user, scopes: "books:read"), "tools/list")
      expect(json.dig("result", "tools").map { it["name"] }).to match_array(%w[search_shelf list_shelf get_book reading_stats])
    end

    it "answers have I read X with the same kinds as REST search" do
      book = create(:book, user:, title: "Солярис", author: "Лем", format: "audio", status: "done",
        finished_at: Time.zone.parse("2024-03-10"))

      result = tool_result(token, "search_shelf", query: "солярис")

      expect(result["isError"]).to be(false)
      expect(result.dig("structuredContent", "answer")).to eq("kind" => "listened", "book_id" => book.uuid)
      expect(result.dig("content", 0, "text")).to eq("answer: listened\nСолярис - Лем [audio done 2024-03-10] (id #{book.uuid})")

      result = tool_result(token, "search_shelf", query: "Пикник")
      expect(result.dig("structuredContent", "answer")).to eq("kind" => "not_found")
    end

    it "never finds another user's books" do
      create(:book, title: "Чужая", status: "done")

      result = tool_result(token, "search_shelf", query: "Чужая")

      expect(result.dig("structuredContent", "answer", "kind")).to eq("not_found")
    end

    it "adds a book to Want with source mcp" do
      result = tool_result(token, "add_book", title: "Пикник на обочине", author: "Стругацкие")

      expect(result.dig("structuredContent", "code")).to eq("added")
      book = user.books.sole
      expect(result.dig("structuredContent", "book", "id")).to eq(book.uuid)
      expect(book.editions.sole).to have_attributes(source: "mcp", format: "unknown")
      expect(book.editions.sole.reading).to have_attributes(status: "want", status_source: "manual")
    end

    it "adds a listened book with its finish date" do
      tool_result(token, "add_book", title: "Дюна", status: "done", format: "audio", finished_at: "2025-02-01")

      reading = user.readings.sole
      expect(reading).to have_attributes(status: "done", finished_at: Time.zone.parse("2025-02-01"))
      expect(reading.edition.format).to eq("audio")
    end

    it "marks a book as being read now, new or from the want list" do
      tool_result(token, "add_book", title: "Дюна", status: "in_progress", format: "audio", started_at: "2026-11-20")
      expect(user.readings.sole).to have_attributes(status: "in_progress", started_at: Time.zone.parse("2026-11-20"))

      wanted = create(:book, user:, title: "Солярис", status: "want", format: "unknown")
      result = tool_result(token, "add_book", title: "Солярис", status: "in_progress", format: "ebook")

      expect(result.dig("structuredContent", "code")).to eq("updated")
      expect(wanted.editions.sole).to have_attributes(format: "ebook")
      expect(wanted.editions.sole.reading).to have_attributes(status: "in_progress", started_at: be_present)
    end

    it "reports a duplicate instead of adding it twice" do
      existing = create(:book, user:, title: "Дюна", author: "Герберт", status: "want")

      result = tool_result(token, "add_book", title: "дюна ", author: "Герберт")

      expect(result["isError"]).to be(false)
      expect(result["structuredContent"]).to include("code" => "duplicate")
      expect(result.dig("structuredContent", "book", "id")).to eq(existing.uuid)
      expect(user.books.count).to eq(1)
    end

    it "records a listen on a book already on the shelf under a transliterated or shorter title" do
      existing = create(:book, user:, title: "Rework (Бизнес без предрассудков)", author: "Джейсон Фрайд", status: "want")

      result = tool_result(token, "add_book", title: "Реворк", status: "done", format: "audio", finished_at: "2026-11-21")

      expect(result.dig("structuredContent", "code")).to eq("updated")
      expect(user.books.sole).to eq(existing)
      edition = existing.editions.sole.reload
      expect([ edition.format, edition.reading.status, edition.reading.finished_at.to_date ])
        .to eq([ "audio", "done", Date.new(2026, 11, 21) ])

      result = tool_result(token, "add_book", title: "Rework", status: "done", format: "ebook")
      expect(result.dig("structuredContent", "code")).to eq("updated")
      expect(existing.editions.map(&:format)).to match_array(%w[audio ebook])

      result = tool_result(token, "add_book", title: "Rework", status: "want", format: "audio")
      expect(result.dig("structuredContent", "code")).to eq("duplicate")
      result = tool_result(token, "add_book", title: "Rework", status: "want", format: "personal_doc")
      expect(result.dig("structuredContent", "code")).to eq("duplicate")
      expect(existing.editions.count).to eq(2)
      expect(existing.editions.joins(:reading).where(format: "audio").pick("readings.status")).to eq("done")
    end

    it "sets the status of a book on the shelf by id, adding the edition for a new format" do
      book = create(:book, user:, title: "Hyperion", format: "ebook", status: "owned")

      result = tool_result(token, "set_status", book_id: book.uuid, status: "in_progress", format: "audio", started_at: "2026-12-01")

      expect(result.dig("structuredContent", "code")).to eq("updated")
      audio = book.editions.find_by!(format: "audio")
      expect(audio).to have_attributes(source: "mcp")
      expect(audio.reading).to have_attributes(status: "in_progress", started_at: Time.zone.parse("2026-12-01"))
      expect(book.editions.find_by!(format: "ebook").reading.status).to eq("owned")
    end

    it "dates a new edition's start or finish today when no date is given" do
      book = create(:book, user:, title: "Piranesi", format: "ebook", status: "owned")

      tool_result(token, "set_status", book_id: book.uuid, status: "done", format: "audio")

      expect(book.editions.find_by!(format: "audio").reading.finished_at.to_date).to eq(Date.current)
    end

    it "changes the single edition without a format and allows going back to an earlier status" do
      book = create(:book, user:, title: "Dune", format: "audio", status: "done")

      result = tool_result(token, "set_status", book_id: book.uuid, status: "in_progress")

      expect(result.dig("structuredContent", "code")).to eq("updated")
      expect(book.editions.sole.reading).to have_attributes(status: "in_progress", started_at: be_present)
    end

    it "gives the unknown edition the asked format" do
      book = create(:book, user:, title: "Solaris", format: "unknown", status: "want")

      tool_result(token, "set_status", book_id: book.uuid, status: "in_progress", format: "audio")

      expect(book.editions.sole).to have_attributes(format: "audio")
      expect(book.editions.sole.reading.status).to eq("in_progress")
    end

    it "asks for a format when the book has several editions, and never touches another user's book" do
      book = create(:book, user:, title: "Circe", format: "ebook", status: "owned")
      AddBook.add_edition(book, format: "audio", status: "want")
      other = create(:book, title: "Circe", status: "want")

      result = tool_result(token, "set_status", book_id: book.uuid, status: "done")
      expect(result["isError"]).to be(true)
      expect(result["structuredContent"]).to include("error" => { "code" => "ambiguous", "field" => "format" })
      expect(result.dig("structuredContent", "formats")).to match_array(%w[ebook audio])

      result = tool_result(token, "set_status", book_id: other.uuid, status: "done", format: "ebook")
      expect(result["structuredContent"]).to include("error" => { "code" => "not_found", "field" => "book_id" })
      expect(other.readings.sole.status).to eq("want")
    end

    it "refuses set_status to a read-only token" do
      book = create(:book, user:, title: "Emma", status: "want")
      read_only = mcp_token(user, scopes: "books:read")

      mcp_call(read_only, "tools/call", { name: "set_status", arguments: { book_id: book.uuid, status: "done" } })

      expect(json["error"]).to be_present
      expect(book.readings.sole.status).to eq("want")
    end

    it "finds a book by a title in the other script" do
      book = create(:book, user:, title: "Реворк", format: "audio", status: "done")

      result = tool_result(token, "search_shelf", query: "Rework")

      expect(result.dig("structuredContent", "answer")).to eq("kind" => "listened", "book_id" => book.uuid)
    end

    it "removes a book, never another user's" do
      book = create(:book, user:, title: "Реворк", format: "audio", status: "done")
      create(:edition, book:, store: "litres", external_id: "L1")
      stranger = create(:book, title: "Чужая", status: "want")

      result = tool_result(token, "remove_book", book_id: book.uuid)

      expect(result.dig("structuredContent", "code")).to eq("removed")
      expect(user.books).to be_empty
      expect(user.discarded_editions.pluck(:store, :external_id)).to eq([ [ "litres", "L1" ] ])

      result = tool_result(token, "remove_book", book_id: stranger.uuid)
      expect(result.dig("structuredContent", "error")).to eq("code" => "not_found", "field" => "book_id")
      expect(stranger.reload).to be_persisted
    end

    it "returns codes for invalid input" do
      result = tool_result(token, "add_book", title: "X", finished_at: "someday")

      expect(result["isError"]).to be(true)
      expect(result.dig("structuredContent", "error")).to eq("code" => "invalid", "field" => "finished_at")
    end

    it "refuses add_book to a read-only token" do
      mcp_call(mcp_token(user, scopes: "books:read"), "tools/call", { name: "add_book", arguments: { title: "X" } })

      expect(json["error"]).to be_present
      expect(user.books.count).to eq(0)
    end

    it "returns a book by id and not_found for another user's id" do
      mine = create(:book, user:, title: "Мой", status: "want")
      foreign = create(:book, title: "Чужой", status: "want")

      expect(tool_result(token, "get_book", book_id: mine.uuid).dig("structuredContent", "book", "title")).to eq("Мой")

      [ foreign.uuid, "not-a-uuid" ].each do |id|
        result = tool_result(token, "get_book", book_id: id)
        expect(result["isError"]).to be(true)
        expect(result.dig("structuredContent", "error")).to eq("code" => "not_found", "field" => "book_id")
      end
    end

    it "counts read and listened books for a year, optionally by author" do
      create(:book, user:, title: "A", author: "Лем", format: "audio", status: "done",
        finished_at: Time.zone.parse("2025-03-01"))
      create(:book, user:, title: "B", author: "Лем", format: "ebook", status: "done",
        finished_at: Time.zone.parse("2025-04-01"))
      create(:book, user:, title: "C", author: "Кинг", format: "ebook", status: "done",
        finished_at: Time.zone.parse("2025-05-01"))
      create(:book, user:, title: "D", author: "Лем", format: "ebook", status: "done",
        finished_at: Time.zone.parse("2024-05-01"))

      result = tool_result(token, "reading_stats", year: 2025)
      expect(result["structuredContent"]).to include("year" => 2025, "total" => 3, "listened" => 1, "read" => 2)
      expect(result.dig("structuredContent", "top_authors").first).to eq("author" => "Лем", "count" => 2)
      expect(result.dig("content", 0, "text")).to eq("2025: 3 books, listened 1, read 2\n" \
        "A - Лем (audio, 2025-03-01)\nB - Лем (ebook, 2025-04-01)\nC - Кинг (ebook, 2025-05-01)")

      result = tool_result(token, "reading_stats", year: 2025, author: "лем")
      expect(result["structuredContent"]).to include("author" => "лем", "total" => 2, "listened" => 1, "read" => 1)
    end

    it "lists a shelf by status, format and year, newest first, in pages" do
      create(:book, user:, title: "A", format: "audio", status: "done", finished_at: Time.zone.parse("2025-03-01"))
      create(:book, user:, title: "B", format: "ebook", status: "done", finished_at: Time.zone.parse("2025-04-01"))
      create(:book, user:, title: "C", format: "ebook", status: "done", finished_at: Time.zone.parse("2024-05-01"))
      create(:book, user:, title: "D", status: "want")
      create(:book, user:, title: "E", format: "audio", status: "in_progress")
      create(:book, title: "Чужая", status: "done", finished_at: Time.zone.parse("2025-01-01"))
      titles = ->(result) { result.dig("structuredContent", "books").map { it["title"] } }

      result = tool_result(token, "list_shelf", status: "done")
      expect(result.dig("structuredContent", "total")).to eq(3)
      expect(titles.(result)).to eq(%w[B A C])

      expect(titles.(tool_result(token, "list_shelf", status: "done", format: "audio"))).to eq(%w[A])
      expect(titles.(tool_result(token, "list_shelf", status: "done", format: "text", year: 2025))).to eq(%w[B])
      expect(titles.(tool_result(token, "list_shelf", status: "want"))).to eq(%w[D])
      expect(titles.(tool_result(token, "list_shelf", status: "in_progress", format: "audio"))).to eq(%w[E])

      result = tool_result(token, "list_shelf", status: "done", offset: 1, limit: 1)
      expect(result["structuredContent"]).to include("total" => 3, "offset" => 1)
      expect(result.dig("content", 0, "text")).to start_with("done: 3 books, showing 2-2\nA - Author [audio done 2025-03-01]")

      expect(tool_result(token, "list_shelf", status: "read")["isError"]).to be(true)
    end
  end
end
