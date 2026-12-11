require "rails_helper"

RSpec.describe GoodreadsImport do
  let(:user) { create(:user) }
  let(:csv) { file_fixture("goodreads/library_export.csv").read }

  def book(title) = user.books.find_by(title:)

  it "puts the export on the shelves with statuses, formats, ratings, dates, details and reviews" do
    report = described_class.call(user, csv)

    expect(report).to include(total: 5, added: 4, updated: 0, unchanged: 0, skipped: 1, ratings: 1, notes: 2,
      statuses: { "want" => 1, "owned" => 1, "in_progress" => 1, "done" => 1 }, skipped_shelves: { "did-not-finish" => 1 })

    dune = book("Dune")
    expect(dune).to have_attributes(author: "Frank Herbert", rating: 5, isbn: "9780441172719", isbn_source: "goodreads",
      year: 1965, page_count: 604)
    expect(dune.editions.first).to have_attributes(format: "unknown", source: "goodreads")
    expect(dune.readings.first).to have_attributes(status: "done", status_source: "goodreads",
      finished_at: Time.zone.parse("2024-03-10"))
    expect(dune.notes.pluck(:body)).to eq([ "Spice must flow.\n\nStill the best." ])

    solaris = book("Solaris")
    expect(solaris).to have_attributes(author: "Stanisław Lem, Bill Johnston", rating: nil, isbn: nil)
    expect(solaris.editions.first.format).to eq("ebook")
    expect(solaris.readings.first.status).to eq("in_progress")
    expect(solaris.notes.pluck(:body)).to eq([ "Reread the ocean chapters" ])

    expect(book("Lord of the Flies").editions.first.format).to eq("audio")
    expect(book("Lord of the Flies").readings.first.status).to eq("want")
    expect(book("The Shining").readings.first.status).to eq("owned")
    expect(book("Twilight")).to be_nil
  end

  it "counts without saving on a preview" do
    create(:book, user:, title: "Solaris", author: "Stanisław Lem", status: "want")

    report = described_class.call(user, csv, dry_run: true)

    expect(report).to include(added: 3, unchanged: 1, skipped: 1)
    expect(user.books.count).to eq(1)
  end

  it "moves books already on the shelf forward and fills what they lack, never back" do
    dune = create(:book, user:, title: "Dune", author: "Frank Herbert", status: "want")
    shining = create(:book, user:, title: "The Shining", author: "Stephen King", status: "done", rating: 3)

    report = described_class.call(user, csv)

    expect(report).to include(added: 2, updated: 2)
    expect(dune.reload).to have_attributes(rating: 5, year: 1965)
    expect(dune.readings.first).to have_attributes(status: "done", finished_at: Time.zone.parse("2024-03-10"))
    expect(dune.notes.count).to eq(1)
    expect(shining.reload.rating).to eq(3)
    expect(shining.readings.first.status).to eq("done")
    expect(user.books.count).to eq(4)
  end

  it "changes nothing when the same export comes in again" do
    described_class.call(user, csv)

    report = described_class.call(user, csv)

    expect(report).to include(added: 0, updated: 0, unchanged: 4)
    expect(user.books.count).to eq(4)
    expect(Note.where(user:).count).to eq(2)
  end

  it "counts a book listed twice in one export once" do
    rows = csv.lines.first(3).join + csv.lines[1]

    expect(described_class.call(user, rows, dry_run: true)).to include(added: 2, unchanged: 1)
    expect(described_class.call(user, rows)).to include(added: 2, unchanged: 1)
  end

  it "skips a row the shelf cannot hold and goes on" do
    rows = csv.lines.first(2).join + csv.lines[1].sub("Dune (Dune Chronicles, #1)", "x" * 600)

    expect(described_class.call(user, rows, dry_run: true)).to include(added: 1, skipped: 1)
    expect(described_class.call(user, rows)).to include(added: 1, skipped: 1, statuses: hash_including("done" => 1))
    expect(user.books.pluck(:title)).to eq([ "Dune" ])
  end

  it "refuses a file that is not a Goodreads export" do
    expect { described_class.call(user, "name,email\nAnn,a@b.c\n") }.to raise_error(GoodreadsImport::Invalid)
    expect { described_class.call(user, "\"unclosed\n") }.to raise_error(GoodreadsImport::Invalid)
  end
end
