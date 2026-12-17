# Every Inertia render in a Madmin controller gets the admin layout and the props
# it draws from (admin_layout, flash, uploads), shared with inertia_share, so the
# app's own admin pages are plain Inertia Rails actions:
#   class Madmin::ReportsController < Madmin::ApplicationController
#     def index
#       render inertia: {reports: Report.recent.as_json}   # component "madmin/reports/index"
#     end
#   end
# The layout is set for Inertia renders only, so ERB pages keep Madmin's own.
module Madmin::InertiaProps
  extend ActiveSupport::Concern

  included do
    inertia_config layout: "madmin/inertia"
    inertia_share { admin_props }
  end

  private

  # @return [Hash]
  def admin_props
    navigation = []
    Madmin.menu.render do |item|
      navigation << {label: item.label, url: item.url, children: item.items.map { |child| {label: child.label, url: child.url} }}
    end
    {
      # What the layout draws: the site name, the admin root (the gem's settings and
      # search urls are under it, see admin-urls.js), the menu and the signed-in user.
      admin_layout: {site_name: Madmin.site_name, root_url: main_app.madmin_root_path, menu: navigation, user: admin_layout_user},
      flash: flash.to_hash.slice("notice", "alert"),
      uploads: uploads_props
    }
  end

  # Direct-upload endpoints for rich text and attachments; empty without Active Storage.
  # @return [Hash]
  def uploads_props
    return {} unless main_app.respond_to?(:rails_direct_uploads_path)

    {direct: main_app.rails_direct_uploads_path, blob: main_app.rails_service_blob_path(":signed_id", ":filename")}
  end

  # @return [Hash, nil] {name:, email:, logout_url:} from the host's admin_user_props
  def admin_layout_user
    props = admin_user_props
    props[:user]&.merge(logout_url: props[:logout])
  end

  # Host hook for the signed-in user and logout path.
  # @return [Hash] {user: {name:, email:}, logout: path}, or {} when signed out
  def admin_user_props
    {}
  end
end
