module Api
  module V1
    class GoalsController < BaseController
      def update
        goal = ReadingGoal.find_or_initialize_by(user: current_user, year:)
        return render_model_errors(goal) unless goal.update(books: params.require(:books))

        render json: { goal: { year: goal.year, books: goal.books } }
      end

      def destroy
        ReadingGoal.where(user: current_user, year:).delete_all
        head :no_content
      end

      private

      def year = Integer(params[:id], exception: false) || raise(ActiveRecord::RecordNotFound)
    end
  end
end
