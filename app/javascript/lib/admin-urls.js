// The gem draws its settings and search routes inside the app's `namespace :madmin`
// (config/routes.rb), so they sit under the admin root the server sends.
// @param adminLayout [Object] the `admin_layout` shared prop
export const settingsUrl = (adminLayout) => `${adminLayout.root_url}/settings`
export const searchUrl = (adminLayout) => `${adminLayout.root_url}/search`
