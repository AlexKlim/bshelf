class CreateReadingGoals < ActiveRecord::Migration[8.1]
  def change
    create_table :reading_goals do |t|
      t.references :user, null: false, foreign_key: { on_delete: :cascade }, index: false
      t.integer :year, null: false
      t.integer :books, null: false
      t.timestamps
    end
    add_index :reading_goals, %i[user_id year], unique: true
    add_check_constraint :reading_goals, "books BETWEEN 1 AND 1000", name: "reading_goals_books"
  end
end
