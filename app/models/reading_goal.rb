# A yearly reading challenge: finish `books` books in `year`.
class ReadingGoal < ApplicationRecord
  MAX_BOOKS = 1000

  belongs_to :user

  validates :year, inclusion: { in: 1900..2200 }
  validates :books, inclusion: { in: 1..MAX_BOOKS }
end
