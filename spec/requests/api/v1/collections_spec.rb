require "rails_helper"

RSpec.describe "Collections" do
  let(:user) { create(:user) }
  let!(:dune) { create(:book, user:, title: "Dune", status: "done", finished_at: Time.zone.parse("2024-03-10")) }
  let!(:solaris) { create(:book, user:, title: "Solaris", status: "want") }

  before { sign_in_as(user) }

  it "creates a collection with books, lists it with covers and shows its books" do
    post "/api/v1/collections", params: { name: " Space  opera ", description: "Ships", book_ids: [ solaris.uuid, dune.uuid ] },
      as: :json

    expect(response).to have_http_status(:created)
    id = json["collection"]["id"]
    expect(json["collection"]).to include("name" => "Space opera", "description" => "Ships", "count" => 2)
    expect(json["collection"]["covers"].map { it["title"] }).to eq(%w[Solaris Dune])

    get "/api/v1/collections"
    expect(json["collections"].map { it.slice("id", "count") }).to eq([ { "id" => id, "count" => 2 } ])

    get "/api/v1/collections/#{id}"
    expect(json["collection"]["books"].map { it.slice("title", "shelf") })
      .to eq([ { "title" => "Solaris", "shelf" => "want" }, { "title" => "Dune", "shelf" => "2024" } ])
  end

  it "shows at most four covers, in the order the books were added" do
    collection = create(:collection, user:)
    books = Array.new(5) { create(:book, user:) }
    books.each { collection.add!(it) }

    get "/api/v1/collections"

    expect(json["collections"].first["count"]).to eq(5)
    expect(json["collections"].first["covers"].map { it["id"] }).to eq(books.first(4).map(&:uuid))
  end

  it "adds and removes a book, and the book lists its collections" do
    collection = create(:collection, user:, name: "Lem")

    2.times { post "/api/v1/collections/#{collection.uuid}/books", params: { book_id: solaris.uuid }, as: :json }

    expect(response).to have_http_status(:created)
    expect(json["collection"]["count"]).to eq(1)
    get "/api/v1/books/#{solaris.uuid}"
    expect(json["book"]["collections"]).to eq([ { "id" => collection.uuid, "name" => "Lem" } ])

    delete "/api/v1/collections/#{collection.uuid}/books/#{solaris.uuid}"

    expect(response).to have_http_status(:ok)
    expect(json["collection"]["count"]).to eq(0)
  end

  it "renames, rejects a taken name and deletes without touching the books" do
    create(:collection, user:, name: "Favourites")
    collection = create(:collection, user:, name: "Old")
    collection.add!(dune)

    patch "/api/v1/collections/#{collection.uuid}", params: { name: "favourites" }, as: :json
    expect(response).to have_http_status(:unprocessable_content)
    expect(json["errors"]).to eq([ { "field" => "name", "code" => "taken" } ])

    patch "/api/v1/collections/#{collection.uuid}", params: { name: "New", description: "" }, as: :json
    expect(json["collection"]).to include("name" => "New", "description" => nil)

    delete "/api/v1/collections/#{collection.uuid}"
    expect(response).to have_http_status(:no_content)
    expect(dune.reload).to be_persisted
    expect(CollectionBook.count).to eq(0)
  end

  it "requires a name" do
    post "/api/v1/collections", params: { name: " " }, as: :json

    expect(response).to have_http_status(:unprocessable_content)
    expect(json["errors"]).to eq([ { "field" => "name", "code" => "blank" } ])
  end

  it "keeps other readers' collections and books out" do
    theirs = create(:collection)
    their_book = create(:book)

    get "/api/v1/collections/#{theirs.uuid}"
    expect(response).to have_http_status(:not_found)

    mine = create(:collection, user:)
    post "/api/v1/collections/#{mine.uuid}/books", params: { book_id: their_book.uuid }, as: :json
    expect(response).to have_http_status(:not_found)

    post "/api/v1/collections", params: { name: "Mine", book_ids: [ their_book.uuid ] }, as: :json
    expect(json["collection"]["count"]).to eq(0)
  end

  it "drops a deleted book from its collections" do
    collection = create(:collection, user:)
    collection.add!(dune)

    delete "/api/v1/books/#{dune.uuid}"

    get "/api/v1/collections/#{collection.uuid}"
    expect(json["collection"]).to include("count" => 0, "books" => [])
  end

  it "needs the cookie session to change collections" do
    _token, raw = ApiToken.issue!(user:, name: "Shortcut")

    post "/api/v1/collections", params: { name: "Token" }, headers: bearer(raw), as: :json

    expect(response).to have_http_status(:forbidden)
    expect(error_codes).to eq([ "session_required" ])
  end

  describe "with merges" do
    let!(:twin) { create(:book, user:, title: "Dune (audio)", status: "want") }
    let(:both) { create(:collection, user:, name: "Both") }
    let(:only_twin) { create(:collection, user:, name: "Twin") }

    before do
      both.add!(dune)
      both.add!(twin)
      only_twin.add!(twin)
    end

    it "moves the absorbed book's places to the survivor and gives them back on unmerge" do
      event = MergeEvent.merge!(dune, twin)

      expect(both.books.reload).to eq([ dune ])
      expect(only_twin.books.reload).to eq([ dune ])

      _, restored = event.unmerge!

      expect(only_twin.books.reload).to eq([ restored ])
      expect(both.books.reload).to eq([ dune ])
    end
  end
end
