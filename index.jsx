import React from "react"
import { createRoot } from "react-dom/client"
import { createInertiaApp } from "@inertiajs/react"
import DefaultDashboard from "./app/javascript/pages/dashboard/index"
import DefaultLayout from "./app/javascript/layouts/admin-layout"
import Settings from "./app/javascript/pages/settings/show"
import Resource from "./app/javascript/components/resource-page"
import { registry } from "./app/javascript/lib/registry"
import { pageMap } from "./app/javascript/lib/pages"
import "./app/javascript/lib/theme"

export { default as Field, FieldValue, Value } from "./app/javascript/components/field"
export { default as Filters, indexUrl } from "./app/javascript/components/filters"
export { buttonClass, inputClass } from "./app/javascript/lib/ui"
export { searchUrl, settingsUrl } from "./app/javascript/lib/admin-urls"
export { useAdminLayout } from "./app/javascript/lib/admin-layout"
export { addMenuItems } from "./app/javascript/lib/navigation"
export { default as AdminSidebar } from "./app/javascript/components/admin-sidebar"
export { default as Breadcrumbs } from "./app/javascript/components/breadcrumbs"
export { default as CommandPalette } from "./app/javascript/components/command-palette"
export { default as ThemeToggle } from "./app/javascript/components/theme-toggle"
export * from "./app/javascript/components/ui/separator"
export * from "./app/javascript/components/ui/sidebar"
export * from "./app/javascript/components/ui/card"
export * from "./app/javascript/components/ui/chart"

// Boots the admin. Pass components ejected with `rails g madmin_inertia:views`, the app's own field
// displays (named by an attribute's `component:` option), its own admin pages and extra menu items:
// start({ layout, dashboard, views: { index, "post/show": PostShow }, components: { TicketMessages },
//         pages: import.meta.glob("./pages/madmin/**/*.jsx", { eager: true }),
//         menuItems: [{ label: "Reports", url: "/madmin/reports", parent: "System" }] })
// pages follow Inertia Rails' naming: Madmin::ReportsController#index renders "madmin/reports/index",
// found at pages/madmin/reports/index.jsx (see lib/pages.js).
export function start({ layout, dashboard, views = {}, components = {}, pages = {}, menuItems = [] } = {}) {
  Object.assign(registry, { layout, dashboard, views, components, menuItems })
  const Layout = layout || DefaultLayout
  const builtIns = { "Madmin/Resource": Resource, "Madmin/Dashboard": dashboard || DefaultDashboard, "Madmin/Settings": Settings }
  const allPages = { ...pageMap(pages), ...builtIns }

  createInertiaApp({
    resolve: (name) => {
      const page = allPages[name]
      if (!page) throw new Error(`Unknown admin page: ${name}`)
      page.layout = (children) => <Layout>{children}</Layout>
      return page
    },
    setup({ el, App, props }) {
      createRoot(el).render(<App {...props} />)
    },
  })
}
