require "rails_helper"

RSpec.describe "Widget" do
  let(:user) { create(:user) }

  def book(title, **attrs) = create(:book, user:, title:, **attrs)

  it "needs a session or a token" do
    get "/api/v1/widget"

    expect(response).to have_http_status(:unauthorized)
  end

  it "answers a token, since home-screen widgets carry no cookies" do
    token = ApiToken.issue!(user:, name: "Widget").last
    book("Going", status: "in_progress")

    get "/api/v1/widget", headers: bearer(token)

    expect(response).to have_http_status(:ok)
    expect(response.headers["Cache-Control"]).to include("no-store")
    expect(json["books"].map { it["title"] }).to eq([ "Going" ])
  end

  describe "GET /api/v1/widget" do
    before { sign_in_as(user) }

    it "draws the Now shelf as spines and lists what is up next" do
      book("Listening", format: "audio", status: "in_progress", page_count: nil)
      reading = book("Reading", status: "in_progress", page_count: 800, cloth: "navy")
      book("Wanted", status: "want")
      book("Done", status: "done", finished_at: 1.day.ago)

      get "/api/v1/widget"

      expect(json["count"]).to eq(2)
      expect(json["books"].map { it["title"] }).to contain_exactly("Listening", "Reading")
      spine = json["books"].find { it["title"] == "Reading" }
      expect(spine).to include("id" => reading.uuid, "color" => "#23395b", "ink" => "#f4efe3", "width" => 44)
      expect(spine["height"]).to be_between(136, 184)
      expect(json["up_next"].map { it["title"] }).to eq([ "Wanted" ])
      expect(json["colors"]).to include("wall" => "#5b3d27", "plank" => "#b88757")
      expect(json["labels"]).to include("title" => "Reading now", "count" => "2 books")
    end

    it "keeps a cover colour and picks the ink from the cloth" do
      book("Sunny", status: "in_progress", cloth: "ochre", cloth_color: "#c09030")

      get "/api/v1/widget"

      expect(json["books"].first).to include("color" => "#c09030", "ink" => "#1e231f")
    end

    it "speaks the requested language" do
      book("Идёт", status: "in_progress")

      get "/api/v1/widget", params: { locale: "ru" }

      expect(json["labels"]).to include("title" => "Читаю сейчас", "count" => "1 книга")
    end

    it "is empty without books in progress" do
      get "/api/v1/widget"

      expect(json).to include("count" => 0, "books" => [], "up_next" => [])
      expect(json["labels"]["empty"]).to eq("Nothing on the Now shelf")
    end
  end
end
