require "rails_helper"

RSpec.describe "Reading goals" do
  let(:user) { create(:user) }

  before { sign_in_as(user) }

  it "sets, changes and clears the goal for a year" do
    put "/api/v1/goals/2026", params: { books: 24 }, as: :json

    expect(response).to have_http_status(:ok)
    expect(json).to eq("goal" => { "year" => 2026, "books" => 24 })

    put "/api/v1/goals/2026", params: { books: 30 }, as: :json
    get "/api/v1/stats", params: { year: 2026 }

    expect(json["goal"]).to eq("books" => 30)
    expect(ReadingGoal.where(user:).count).to eq(1)

    delete "/api/v1/goals/2026"
    get "/api/v1/stats", params: { year: 2026 }

    expect(response).to have_http_status(:ok)
    expect(json["goal"]).to be_nil
  end

  it "rejects a goal outside 1 to 1000 books" do
    put "/api/v1/goals/2026", params: { books: 0 }, as: :json

    expect(response).to have_http_status(:unprocessable_content)
    expect(json["errors"]).to eq([ { "field" => "books", "code" => "inclusion" } ])
  end

  it "keeps goals per person" do
    ReadingGoal.create!(user: create(:user), year: 2026, books: 5)

    get "/api/v1/stats", params: { year: 2026 }

    expect(json["goal"]).to be_nil
  end
end
