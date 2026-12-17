import React from "react"
import { Link } from "@inertiajs/react"
import { trail } from "@/lib/navigation"
import { settingsUrl } from "@/lib/admin-urls"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"

// Admin name > section > page, like the sidebar's grouping. "Account / Notifier" reads "Account - Notifier".
export default function Breadcrumbs({ adminLayout, path }) {
  const [section, page] = trail(adminLayout.menu, path, adminLayout.root_url)
  const current = (page || section)?.label.replaceAll(" / ", " - ") || (path === settingsUrl(adminLayout) ? "Settings" : "Dashboard")

  return <Breadcrumb>
    <BreadcrumbList>
      <BreadcrumbItem className="hidden md:block"><BreadcrumbLink asChild><Link href={adminLayout.root_url}>{adminLayout.site_name} Admin</Link></BreadcrumbLink></BreadcrumbItem>
      {section && page && <><BreadcrumbSeparator className="hidden md:block" /><BreadcrumbItem className="hidden md:block">{section.label}</BreadcrumbItem></>}
      <BreadcrumbSeparator className="hidden md:block" />
      <BreadcrumbItem><BreadcrumbPage>{current}</BreadcrumbPage></BreadcrumbItem>
    </BreadcrumbList>
  </Breadcrumb>
}
