module Api
  module V1
    class WidgetsController < BaseController
      def show
        response.headers["Cache-Control"] = "private, no-store"
        render json: ShelfWidget.new(current_user).call
      end
    end
  end
end
