module Api
  module V1
    class ImportsController < BaseController
      MAX_BYTES = 20.megabytes

      limit_rate to: 20, within: 10.minutes, only: :goodreads, by: -> { current_user.id }

      # POST /imports/goodreads with the export as `file`; `preview=true` counts what would change and saves nothing.
      def goodreads
        file = params.require(:file)
        return render_error(:invalid, field: :file, status: :unprocessable_content) unless file.respond_to?(:read)
        return render_error(:too_large, field: :file, status: :content_too_large) if file.size > MAX_BYTES

        preview = ActiveModel::Type::Boolean.new.cast(params[:preview]) || false
        started = Process.clock_gettime(Process::CLOCK_MONOTONIC)
        report = GoodreadsImport.call(current_user, read(file), dry_run: preview)
        unless preview
          SourceConnection.record_sync!(current_user, GoodreadsImport::SOURCE,
            duration_ms: ((Process.clock_gettime(Process::CLOCK_MONOTONIC) - started) * 1000).round)
        end
        render json: { import: report, preview: }
      rescue GoodreadsImport::Invalid
        render_error(:invalid, field: :file, status: :unprocessable_content)
      end

      private

      def read(file)
        text = file.read.force_encoding(Encoding::UTF_8)
        text.valid_encoding? ? text : text.encode(Encoding::UTF_8, Encoding::Windows_1252)
      end
    end
  end
end
