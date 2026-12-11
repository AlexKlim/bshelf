# How a person dresses their bookcase. The options mirror "looks" in design/tokens.json
# (spec/models/shelf_look_spec.rb keeps them in step); a missing group means its default.
module ShelfLook
  OPTIONS = {
    "wall" => %w[grey ivory sage blush mist stripes sprig knit panel],
    "wood" => %w[oak walnut cherry ebony forest birch enamel],
    "spines" => %w[cloth jewel dusty leather ink],
    "light" => %w[off lamps garland],
    "decor" => %w[none plant candles both]
  }.freeze

  # Keeps the known groups with known values; anything else is an error for the field.
  def self.errors(look)
    return [ "shelf_look" ] unless look.is_a?(Hash)

    look.filter_map { |group, value| "shelf_look.#{group}" unless OPTIONS[group.to_s]&.include?(value) }
  end
end
