class AbsorbManualTwinsOfStoreEditions < ActiveRecord::Migration[8.1]
  def up
    Edition.where.not(external_id: nil).joins(:reading).find_each { AddBook.absorb_twins(it) }
  end

  def down; end
end
