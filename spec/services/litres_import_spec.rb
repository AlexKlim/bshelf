require "rails_helper"

RSpec.describe LitresImport do
  let(:user) { create(:user) }

  def art(id, title, art_type: 1, persons: [ { "role" => "author", "full_name" => "Аркадий Стругацкий" } ])
    { "id" => id, "title" => title, "art_type" => art_type, "persons" => persons }
  end

  def edition(id) = user.editions.find_by(store: "litres", external_id: id.to_s)

  it "puts bought audiobooks and texts on the shelf as owned" do
    result = described_class.call(user, [ art(1, "Пикник на обочине"), art(2, "Солярис", art_type: 0, persons: []) ])

    expect(result).to eq(books: 2, highlights: 0)
    expect(edition(1)).to have_attributes(format: "audio", source: "litres")
    expect(edition(1).reading).to have_attributes(status: "owned", status_source: "litres")
    expect(edition(1).book.author).to eq("Аркадий Стругацкий")
    expect(edition(2).format).to eq("ebook")
  end

  it "does not bring back a book the person threw away" do
    described_class.call(user, [ art(1, "Пикник на обочине") ])
    edition(1).book.discard!

    expect(described_class.call(user, [ art(1, "Пикник на обочине") ])).to eq(books: 0, highlights: 0)
  end

  it "does not add a book twice or override a status set by hand" do
    described_class.call(user, [ art(1, "Пикник на обочине") ])
    StatusResolver.manual!(edition(1).reading, status: "done")

    result = described_class.call(user, [ art(1, "Пикник на обочине") ])

    expect(result[:books]).to eq(0)
    expect(edition(1).reading.status).to eq("done")
  end

  it "takes the status from the Litres list the book came from" do
    described_class.call(user, [ art(1, "Пикник на обочине") ])

    described_class.call(user, [ art(1, "Пикник на обочине").merge("status" => "done"), art(2, "Солярис").merge("status" => "in_progress") ])

    expect(edition(1).reading).to have_attributes(status: "done", status_source: "litres")
    expect(edition(2).reading.status).to eq("in_progress")
  end

  it "takes the store's cover and keeps one already set" do
    described_class.call(user, [ art(1, "Пикник на обочине").merge("cover_url" => "/pub/c/cover_415/1.jpg") ])
    expect(edition(1).book.cover_url).to eq("https://www.litres.ru/pub/c/cover_415/1.jpg")

    described_class.call(user, [ art(1, "Пикник на обочине").merge("cover_url" => "https://cv0.litres.ru/2.jpg") ])
    expect(edition(1).book.reload.cover_url).to eq("https://www.litres.ru/pub/c/cover_415/1.jpg")

    expect(described_class.call(user, [ art(2, "Солярис").merge("cover_url" => "http://[bad") ])[:books]).to eq(1)
    expect(edition(2).book.cover_url).to be_nil
  end

  it "takes over the edition added by hand instead of adding a second one" do
    book = create(:book, user:, title: "Начни с «Зачем?»", author: "Саймон Синек", format: "audio", status: "done",
      finished_at: Time.zone.parse("2026-11-28"))
    hand_reading = book.editions.sole.reading
    plain = create(:book, user:, title: "От хорошего к великому", author: "Джим Коллинз", format: "unknown", status: "want")

    described_class.call(user, [
      art(1, "Начни с «Зачем?»", persons: [ { "role" => "author", "full_name" => "Саймон Синек" } ]).merge("status" => "in_progress"),
      art(2, "От хорошего к великому", persons: [ { "role" => "author", "full_name" => "Джим Коллинз" } ])
    ])

    expect(book.editions.reload.sole).to eq(edition(1))
    expect(edition(1).reading).to have_attributes(status: "done", status_source: "manual",
      finished_at: Time.zone.parse("2026-11-28"))
    expect(StatusChange.where(reading_id: hand_reading.id)).to be_empty
    expect(plain.editions.reload.sole).to eq(edition(2))
    expect(edition(2).reading).to have_attributes(status: "owned", status_source: "litres")
  end

  it "keeps the start date entered by hand when the store knows more about the status" do
    book = create(:book, user:, title: "Солярис", author: "Станислав Лем", format: "audio", status: "in_progress",
      started_at: Time.zone.parse("2026-11-20"))

    described_class.call(user, [ art(1, "Солярис", persons: [ { "role" => "author", "full_name" => "Станислав Лем" } ]).merge("status" => "done") ])

    expect(book.editions.reload.sole.reading).to have_attributes(status: "done", status_source: "litres",
      started_at: Time.zone.parse("2026-11-20"))
  end

  it "skips entries without an id or a title" do
    expect(described_class.call(user, [ { "id" => 3 }, { "title" => "x" } ])[:books]).to eq(0)
  end
end
