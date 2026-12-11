class AddShelfLookToUsers < ActiveRecord::Migration[8.1]
  def change
    add_column :users, :shelf_look, :jsonb, null: false, default: {}
  end
end
