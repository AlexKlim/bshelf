class CollectionBook < ApplicationRecord
  belongs_to :collection
  belongs_to :book

  validates :book_id, uniqueness: { scope: :collection_id }
  validate :same_owner

  private

  def same_owner
    errors.add(:book, :invalid) if book && collection && book.user_id != collection.user_id
  end
end
