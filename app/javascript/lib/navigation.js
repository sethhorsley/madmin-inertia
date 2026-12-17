// @return [Boolean] whether the nav item is the current page (or an ancestor of it, e.g. a record under its index)
export const isActive = (item, path, dashboard) =>
  Boolean(item.url) && item.url !== dashboard && (path === item.url || path.startsWith(`${item.url}/`))

// @return [Array] the trail for the breadcrumb, e.g. [section, page]; empty on the dashboard
export function trail(navigation, path, dashboard) {
  const active = (item) => isActive(item, path, dashboard)
  for (const item of navigation) {
    const child = item.children.find(active)
    if (child) return [item, child]
    if (active(item)) return [item]
  }
  return []
}

// Adds the app's JS menu items (start({ menuItems })) to the menu the server sends.
// An item is { label, url, parent }, like Madmin.menu.add(label:, url:, parent:):
// with a parent it goes under that sidebar group (created if missing), without
// one it's a top-level link. An item whose url the menu already has is skipped,
// and the navigation passed in is left as it is.
// @return [Array] navigation with the items added
export function addMenuItems(navigation, items = []) {
  const merged = navigation.map((item) => ({ ...item, children: [...item.children] }))
  const listed = new Set(merged.flatMap((item) => [item.url, ...item.children.map((child) => child.url)]))

  for (const { label, url, parent } of items) {
    if (listed.has(url)) continue
    listed.add(url)
    if (!parent) {
      merged.push({ label, url, children: [] })
      continue
    }
    let group = merged.find((item) => !item.url && item.label === parent)
    if (!group) merged.push(group = { label: parent, url: null, children: [] })
    group.children.push({ label, url })
  }
  return merged
}
