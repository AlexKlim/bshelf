module Api
  module V1
    class CollectionsController < BaseController
      def index
        render json: { collections: CollectionSerializer.list(current_user) }
      end

      def show
        render json: { collection: CollectionSerializer.detail(collection, current_user) }
      end

      def create
        created = current_user.collections.new(collection_params)
        return render_model_errors(created) unless save(created)

        book_ids = Array(params[:book_ids]).map(&:to_s)
        current_user.books.where(uuid: book_ids).sort_by { book_ids.index(it.uuid) }.each { created.add!(it) }
        render json: { collection: CollectionSerializer.single(created, current_user) }, status: :created
      end

      def update
        collection.assign_attributes(collection_params)
        return render_model_errors(collection) unless save(collection)

        render json: { collection: CollectionSerializer.single(collection, current_user) }
      end

      def destroy
        collection.destroy!
        head :no_content
      end

      private

      def collection = @collection ||= current_user.collections.find_by!(uuid: params[:id])

      def collection_params = params.permit(:name, :description)

      # The unique index backs the uniqueness check when two requests race.
      def save(record)
        record.save
      rescue ActiveRecord::RecordNotUnique
        record.errors.add(:name, :taken)
        false
      end
    end
  end
end
