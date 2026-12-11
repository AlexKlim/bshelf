Rails.application.routes.draw do
  devise_for :users, skip: :all

  get "up" => "rails/health#show", as: :rails_health_check

  use_doorkeeper do
    controllers authorizations: "oauth/authorizations"
    skip_controllers :applications, :authorized_applications, :token_info
  end
  get ".well-known/oauth-protected-resource(/mcp)", to: "mcp#metadata"
  match "mcp", to: "mcp#handle", via: %i[get post delete]

  namespace :api, defaults: { format: :json } do
    namespace :v1 do
      resource :session, only: %i[create destroy]
      resource :registration, only: :create
      resource :confirmation, only: :create do
        post :resend
      end
      resource :password, only: %i[create update]
      resource :profile, only: %i[show update destroy], path: "me" do
        patch :password
      end
      resources :api_tokens, only: %i[index create destroy]
      resources :assistants, only: %i[index destroy] do
        collection do
          post :gemini_client, action: :create_gemini_client
          delete :gemini_client, action: :destroy_gemini_client
        end
      end

      resources :shelves, only: %i[index show], path: "shelf"
      post "library/tidy", to: "library#tidy"
      resource :search, only: :show
      resources :books, only: %i[show create update destroy] do
        post :merge, on: :member
        patch :shelf, on: :member
        post :editions, on: :member, action: :add_edition
        resources :notes, only: %i[index create update destroy], shallow: true
        resources :highlights, only: :index
      end
      resources :editions, only: %i[update destroy]
      resources :collections, only: %i[index show create update destroy] do
        resources :books, only: %i[create destroy], controller: "collection_books"
      end
      resources :merges, only: :destroy
      resources :duplicates, only: %i[index destroy]
      resource :stats, only: :show
      resources :goals, only: %i[update destroy], constraints: { id: /\d{4}/ }
      resources :sources, only: :index
      post "imports/goodreads", to: "imports#goodreads"

      resource :share, only: :create do
        post :add
      end
      resources :remote_browser_sessions, only: %i[create show destroy] do
        member do
          post :viewer
          get "view(/*path)", action: :view, as: :view, format: false
        end
      end
    end
  end

  get "*path", to: "fallback#index", constraints: ->(req) {
    req.format.html? && !req.path.start_with?("/api/")
  }
  root "fallback#index"
end
