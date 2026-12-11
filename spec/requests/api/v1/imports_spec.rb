require "rails_helper"

RSpec.describe "Imports" do
  let(:user) { create(:user) }
  let(:export) { Rack::Test::UploadedFile.new(file_fixture("goodreads/library_export.csv"), "text/csv") }

  before { sign_in_as(user) }

  describe "POST /api/v1/imports/goodreads" do
    it "previews the export without saving" do
      post "/api/v1/imports/goodreads", params: { file: export, preview: "true" }

      expect(response).to have_http_status(:ok)
      expect(json).to include("preview" => true)
      expect(json["import"]).to include("total" => 5, "added" => 4, "skipped" => 1)
      expect(user.books.count).to eq(0)
      expect(user.source_connections.count).to eq(0)
    end

    it "imports the export and records the sync for the sources screen" do
      post "/api/v1/imports/goodreads", params: { file: export }

      expect(json).to include("preview" => false)
      expect(json["import"]).to include("added" => 4)
      expect(user.books.count).to eq(4)

      get "/api/v1/sources"
      goodreads = json["sources"].find { it["kind"] == "goodreads" }
      expect(goodreads).to include("status" => "ok", "books_count" => 4)
      expect(goodreads["last_sync_at"]).to be_present
    end

    it "refuses a file that is not an export" do
      post "/api/v1/imports/goodreads", params: { file: Rack::Test::UploadedFile.new(StringIO.new("a,b\n1,2\n"), "text/csv", original_filename: "x.csv") }

      expect(response).to have_http_status(:unprocessable_content)
      expect(error_codes).to eq([ "invalid" ])
    end

    it "asks for a file" do
      post "/api/v1/imports/goodreads"

      expect(response).to have_http_status(:bad_request)
    end
  end

  describe "PATCH /api/v1/books/:id" do
    it "sets and clears the rating" do
      book = create(:book, user:)

      patch "/api/v1/books/#{book.uuid}", params: { rating: 4 }, as: :json
      expect(json["book"]["rating"]).to eq(4)

      patch "/api/v1/books/#{book.uuid}", params: { rating: nil }, as: :json
      expect(json["book"]["rating"]).to be_nil

      patch "/api/v1/books/#{book.uuid}", params: { rating: 6 }, as: :json
      expect(response).to have_http_status(:unprocessable_content)
    end
  end
end
