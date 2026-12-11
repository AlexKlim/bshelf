class Collection < ApplicationRecord
  COVERS = 4

  belongs_to :user
  has_many :collection_books, -> { order(:id) }, dependent: :delete_all
  has_many :books, through: :collection_books

  normalizes :name, with: -> { it.squish }
  normalizes :description, with: -> { it.strip.presence }
  validates :name, presence: true, length: { maximum: 80 }, uniqueness: { scope: :user_id, case_sensitive: false }
  validates :description, length: { maximum: 1000 }

  # Adding a book twice keeps the first place, so a double tap is harmless.
  def add!(book)
    collection_books.find_or_create_by!(book:)
    touch
  rescue ActiveRecord::RecordNotUnique
    retry
  end

  def remove!(book)
    touch if collection_books.where(book:).delete_all.positive?
  end
end
