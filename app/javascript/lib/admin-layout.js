import { useMemo } from "react"
import { usePage } from "@inertiajs/react"
import { registry } from "./registry"
import { addMenuItems } from "./navigation"

// What the admin layout draws from: the `admin_layout` shared prop (site name, root
// url, menu, signed-in user; shared by Madmin::InertiaProps) with the app's JS menu
// items (start({ menuItems })) added to its menu. The default layout uses it for the
// sidebar, breadcrumbs and command palette; an ejected layout should too.
// @return [Object]
export function useAdminLayout() {
  const { admin_layout: adminLayout } = usePage().props
  return useMemo(() => ({ ...adminLayout, menu: addMenuItems(adminLayout.menu, registry.menuItems) }), [adminLayout])
}
