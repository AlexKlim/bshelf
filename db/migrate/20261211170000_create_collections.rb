class CreateCollections < ActiveRecord::Migration[8.1]
  def change
    create_table :collections do |t|
      t.uuid :uuid, null: false, default: -> { "gen_random_uuid()" }
      t.references :user, null: false, foreign_key: { on_delete: :cascade }
      t.string :name, null: false
      t.text :description
      t.timestamps
      t.index :uuid, unique: true
      t.index "user_id, lower(name)", unique: true, name: "index_collections_on_user_id_and_lower_name"
    end

    create_table :collection_books do |t|
      t.references :collection, null: false, foreign_key: { on_delete: :cascade }
      t.references :book, null: false, foreign_key: { on_delete: :cascade }
      t.datetime :created_at, null: false
      t.index %i[collection_id book_id], unique: true
    end
  end
end
