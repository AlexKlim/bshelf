class AddGoodreadsImport < ActiveRecord::Migration[8.1]
  CHECKS = {
    source_connections: [ "source_connections_kind", "kind", %w[litres kindle_export kindle_browser storytel] ],
    readings: [ "readings_status_source", "status_source", %w[manual litres kindle_browser kindle_export purchase storytel] ]
  }.freeze

  def up
    CHECKS.each { |table, (name, column, values)| replace(table, name, column, values + %w[goodreads]) }
    add_column :books, :rating, :integer
    add_check_constraint :books, "rating BETWEEN 1 AND 5", name: "books_rating"
  end

  def down
    remove_check_constraint :books, name: "books_rating"
    remove_column :books, :rating
    CHECKS.each { |table, (name, column, values)| replace(table, name, column, values) }
  end

  private

  def replace(table, name, column, values)
    remove_check_constraint table, name: name
    add_check_constraint table, "#{column} IN (#{values.map { "'#{it}'" }.join(", ")})", name: name
  end
end
