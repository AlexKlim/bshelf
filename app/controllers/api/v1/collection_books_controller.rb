module Api
  module V1
    class CollectionBooksController < BaseController
      def create
        collection.add!(current_user.books.find_by!(uuid: params.require(:book_id)))
        render json: { collection: CollectionSerializer.single(collection, current_user) }, status: :created
      end

      def destroy
        collection.remove!(current_user.books.find_by!(uuid: params[:id]))
        render json: { collection: CollectionSerializer.single(collection, current_user) }
      end

      private

      def collection = @collection ||= current_user.collections.find_by!(uuid: params[:collection_id])
    end
  end
end
