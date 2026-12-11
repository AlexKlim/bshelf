module Api
  module V1
    class ProfilesController < BaseController
      before_action :require_session!, only: %i[update destroy password]
      limit_rate to: 10, within: 1.hour, only: :password, by: -> { current_user.id }

      def show
        render json: { user: UserSerializer.call(current_user) }
      end

      # Only the bookcase look is editable here; the email and password have their own flows.
      def update
        user = current_user
        look = params.require(:shelf_look)
        look = look.respond_to?(:to_unsafe_h) ? look.to_unsafe_h : look
        # The lock keeps two quick saves from dropping each other's groups.
        saved = user.with_lock do
          user.update(shelf_look: look.is_a?(Hash) ? user.shelf_look.merge(look) : look)
        end
        return render_model_errors(user) unless saved

        render json: { user: UserSerializer.call(user) }
      end

      def password
        user = current_user
        new_password = params.require(:password).to_s
        updated = user.update_with_password(current_password: params.require(:current_password).to_s,
          password: new_password, password_confirmation: new_password)
        return render_model_errors(user) unless updated

        user.revoke_access!
        warden.set_user(user, scope: :user)
        AuditEvent.record!("password_changed", request:, user:)
        head :no_content
      end

      def destroy
        user = current_user
        user.remote_browser_sessions.active.find_each { it.finish!(interruption: "aborted") }
        User.transaction do
          user.audit_events.update_all(ip: nil)
          user.destroy!
          AuditEvent.create!(action: "account_deleted", metadata: { user_uuid: user.uuid })
        end
        warden.logout(:user)
        head :no_content
      end
    end
  end
end
