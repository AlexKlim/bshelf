FactoryBot.define do
  factory :collection do
    user
    sequence(:name) { "Collection #{it}" }
  end
end
