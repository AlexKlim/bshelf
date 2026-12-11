require "rails_helper"

RSpec.describe YearMoments do
  let(:user) { create(:user) }

  def done(title, finished_at, author: "Lem", started_at: nil, pages: nil, genre: nil)
    book = create(:book, user:, title:, author:, status: "done", started_at: started_at && Time.zone.parse(started_at),
      finished_at: Time.zone.parse(finished_at))
    book.update_columns(page_count: pages, genre:)
    book
  end

  def moments(year = 2025) = YearStats.new(user, year).call[:moments].index_by { it[:kind] }

  it "finds the firsts, records and favourites of the year" do
    first = done("Eden", "2025-01-05", pages: 200, genre: "fantasy")
    done("Dune", "2025-03-01", author: "Herbert", started_at: "2025-01-10", pages: 600, genre: "fantasy")
    quick = done("Solaris", "2025-03-20", started_at: "2025-03-18", pages: 300, genre: "fiction")
    last = done("Fiasco", "2025-11-02", started_at: "2025-12-30")

    found = moments

    expect(found["first_book"][:book]).to include(id: first.uuid, title: "Eden")
    expect(found["last_book"][:book]).to include(id: last.uuid)
    expect(found["longest_book"]).to include(pages: 600)
    expect(found["longest_book"][:book][:title]).to eq("Dune")
    expect(found["quickest_read"]).to include(days: 2)
    expect(found["quickest_read"][:book][:id]).to eq(quick.uuid)
    expect(found["busiest_month"]).to eq(kind: "busiest_month", month: 3, count: 2)
    expect(found["favorite_author"]).to eq(kind: "favorite_author", author: "Lem", count: 3)
    expect(found["top_genre"]).to eq(kind: "top_genre", genre: "fantasy", count: 2)
    expect(found["pages"]).to eq(kind: "pages", pages: 1100)
  end

  it "leaves out moments the year cannot support" do
    done("Eden", "2025-01-05")

    expect(moments.keys).to eq(%w[first_book])
    expect(moments(2024)).to eq({})
  end
end
