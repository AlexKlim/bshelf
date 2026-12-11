require "rails_helper"

RSpec.describe ShelfLook do
  it "offers exactly the looks the design system draws" do
    design = JSON.parse(Rails.root.join("design/tokens.json").read)
    options = design.dig("looks", "groups").to_h { |group| [ group["name"], group["options"].pluck("id") ] }

    expect(described_class::OPTIONS).to eq(options)
  end

  it "names each unknown group or value" do
    expect(described_class.errors({ "wood" => "walnut", "light" => "lamps" })).to be_empty
    expect(described_class.errors({ "wood" => "plastic", "glow" => "on" })).to eq(%w[shelf_look.wood shelf_look.glow])
    expect(described_class.errors("walnut")).to eq([ "shelf_look" ])
  end
end
