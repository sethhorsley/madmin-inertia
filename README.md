# madmin_inertia

Renders [Madmin](https://github.com/excid3/madmin) resources (index, show, new, edit, filters, search, pagination) as Inertia + React pages.

## Requirements

- Rails 7.2+ with Active Storage and Active Job loaded (Madmin needs them)
- Nothing else to run the admin: it ships a prebuilt JS and CSS bundle, so it works in importmap apps with no Node, esbuild or Tailwind.
- To customize views: jsbundling-rails with esbuild. Importmap apps can run the admin but not customize its views.

## Install

Add the gem next to Madmin, from RubyGems:

```ruby
# Gemfile
gem "madmin"
gem "madmin_inertia"
```

or straight from GitHub:

```ruby
gem "madmin"
gem "madmin_inertia", github: "sethhorsley/madmin-inertia"
```

Then:

```sh
bundle install
rails g madmin:install
rails g madmin_inertia:install   # checks the app; there is no JS setup
```

Visit `/madmin`.

## Customizing views

Like Madmin's `rails g madmin:views`, copy a gem component into your app only when you need to change it:

```sh
rails g madmin_inertia:views                 # layout, dashboard, index, show, form
rails g madmin_inertia:views:layout          # app/javascript/madmin/layouts/admin-layout.jsx
rails g madmin_inertia:views:dashboard       # app/javascript/madmin/pages/dashboard/index.jsx
rails g madmin_inertia:views:index           # app/javascript/madmin/pages/resource/index.jsx (all resources)
rails g madmin_inertia:views:index Post      # app/javascript/madmin/pages/resource/post/index.jsx (only Post)
rails g madmin_inertia:views:show Post
rails g madmin_inertia:views:form Post       # new and edit
```

Each generator registers the copied component for you. A model-specific view wins over a generic one, which wins over the gem's.

The first eject runs `rails g madmin_inertia:bundle`. It creates a six-line `app/javascript/madmin.jsx`, installs `@inertiajs/react`, `react`, `react-dom`, links the gem's `madmin-inertia` JS package (pnpm, yarn, bun or npm), patches the esbuild `build` script, and adds Tailwind `@source` lines when Tailwind is present. Components are copied as JSX under `app/javascript/madmin/`. Run `yarn build` (or `pnpm build`, `npm run build`) afterwards; once the app produces `madmin.js`, the layout loads it instead of the gem's prebuilt bundle (the gem's CSS still loads, so no Tailwind is required).

Ejecting needs a `package.json` (jsbundling-rails with esbuild). Importmap apps run the admin from the prebuilt bundle but can't customize its views, because there is no compiler for JSX; the generators stop with an error telling you to add jsbundling-rails.

## Member actions

Madmin's `member_action` blocks show on each record's page, beside Edit and Delete. They render on the server in a view, like Madmin's own show page, so a block can return anything a view can render: `button_to`, `link_to`, a partial. Only HTML-safe results (helpers like `button_to`, `link_to`, partials) are inserted as markup; a plain string is escaped and shows as text, as in ERB. Links and buttons are styled as the default shadcn Button, so they need no classes, and they post or navigate as normal pages (not Inertia visits).

```ruby
# app/madmin/resources/user_resource.rb
member_action do |record|
  button_to "Login As", main_app.impersonate_user_path(record), method: :post
end
```

`member_action(collection: true)` blocks (Madmin's index-row actions) aren't shown yet.

## Computed columns

Columns worked out from the record instead of read from a database column. A block without parameters gives the column's value (`record` is the row); `sortable:` makes it sortable, with `query` (the index's scope, search and filters applied, unordered) and `direction` (`:asc` or `:desc`):

```ruby
attribute :message_count, :integer, label: "Messages",
  sortable: -> { query.left_joins(:messages).group(:id).order(Message.arel_table[:id].count.public_send(direction)) } do
  record.messages.size
end
```

Give the type (`:integer`, `:string`, ...), since there's no column to infer it from. Computed columns show on the index and stay out of forms unless the options say otherwise (`index: false`, `form: true`), and can't be filtered. Grouped sorts are fine: Madmin's pagination counts them. A block that takes a parameter is still Madmin's config block. `sortable:` works on any attribute, not only computed ones.

## Custom field components

Render a field with your own React component on the index and show pages. Name it with `component:`, and send the data it needs (a computed column's block can return plain data):

```ruby
attribute :conversation, :json, index: false, label: "Messages", component: "TicketMessages" do
  record.messages.map { |message| {author: message.author_name, body: message.body} }
end
```

Register it by that name when booting the admin; it gets `value`, `record` and `field`:

```jsx
// app/javascript/madmin.jsx
import TicketMessages from "./madmin/ticket_messages"
start({ components: { TicketMessages } })
```

React escapes what the component renders, so send data rather than HTML. Needs the JS bundle your app builds (see Customizing views); an unregistered name logs a warning and falls back to the default display. `FieldValue` is exported for ejected views that want the same behaviour.

## Custom pages

An admin page that isn't a Madmin resource (a report, a queue, a tool) is an ordinary Inertia Rails action under `Madmin::ApplicationController`. Every Inertia render there gets the admin layout and its shared props (`admin_layout`, `flash`), so the action only sends its own data, and the component name follows Inertia Rails' convention, `controller_path/action`:

```ruby
# config/routes/madmin.rb (inside namespace :madmin)
resources :reports, only: :index

# app/controllers/madmin/reports_controller.rb
class Madmin::ReportsController < Madmin::ApplicationController
  def index
    render inertia: {reports: Report.recent.as_json, export_url: madmin_reports_path(format: :csv)}
  end   # renders "madmin/reports/index"
end
```

Put the page at the matching path and pass your pages to `start`:

```jsx
// app/javascript/pages/madmin/reports/index.jsx
export default function ReportsIndex({ reports, export_url }) { ... }

// app/javascript/madmin.jsx
import pages from "./pages/madmin/**/*.jsx"                             // esbuild-rails glob
// const pages = import.meta.glob("./pages/madmin/**/*.jsx", { eager: true })   // Vite
start({ pages })
```

`pages` can be either glob, or a plain `{ "madmin/reports/index": ReportsIndex }` map; a file's path after `pages/`, without its extension, is its name. Send any URL the page needs from the controller, built with route helpers. The gem's own pages (`Madmin/Resource`, `Madmin/Dashboard`, `Madmin/Settings`) can't be replaced here; use `layout:`, `dashboard:` and `views:` for those. Needs the JS bundle your app builds (see Customizing views).

## Menu items

The sidebar draws Madmin's menu. Add an item for a custom page on the server, with a route helper:

```ruby
# config/initializers/madmin.rb
Rails.application.config.to_prepare do
  Madmin.menu.add label: "Reports", url: Rails.application.routes.url_helpers.madmin_reports_path, parent: "System"
end
```

or in JS when booting the admin, with the same fields:

```jsx
start({ menuItems: [{ label: "Reports", url: "/madmin/reports", parent: "System" }] })
```

`parent` is the sidebar group (created if missing); leave it out for a top-level item. An item whose url the menu already has is skipped. The default layout's sidebar, breadcrumbs and command palette all show JS items. An ejected layout should draw from `useAdminLayout()` (exported from `madmin-inertia`) instead of `usePage().props.admin_layout`, which holds only the server's menu: it returns that shared prop with the JS items added.

## Polymorphic associations

Choices show each record's display name. Madmin lists only the current record unless you pass `collection:`; for a model with too many records to list, `lookup:` adds the same search picker `belongs_to` fields have, over that model's Madmin index:

```ruby
attribute :tenant, collection: -> { Account.where(issuer: true).order(:name) }
attribute :user, lookup: "User"
```

## Picking records by id

`lookup:` also works on a PostgreSQL array column that holds record ids. The form gets a picker that searches the model's Madmin index and takes several records, instead of a JSON box; the show page links to them. `lookup_scope:` limits the search to a `scope` declared on the looked-up resource (it works on polymorphic fields too; an undeclared scope is ignored and searches everything):

```ruby
class AnnouncementResource < Madmin::Resource
  attribute :account_ids, lookup: "Account", lookup_scope: :organizations
end

class AccountResource < Madmin::Resource
  scope :organizations
end
```

## Command palette

Press Cmd/Ctrl+K (or click Search in the header) to jump to a page or find a record in any resource. It follows Madmin's own resource settings, plus one option, `search: true`:

```ruby
class PostResource < Madmin::Resource
  menu false                                # hidden from the sidebar => hidden from the palette
  attribute :title, search: true            # the palette searches columns marked search: true
  attribute :published_at, index: true, search: true   # any column works; it is cast to text
  def self.display_name(record) = record.title   # the hit's title (default: "Post #1")
  def self.command_palette? = false              # leave this resource out of the palette only
end
```

The palette searches only columns marked `search: true`; a resource with none is not searched. (`searchable:` still controls the index page's own search box and is separate.) Up to 5 hits per resource, grouped by resource, from `GET /madmin/search?q=` (two characters or more). It uses the same `LIKE` search as each index page, which scans unindexed columns, so opt huge tables (events, versions, logs) out with `command_palette? = false`. On Postgres each table also gets 500 ms; one that takes longer, or errors, is skipped for that search.

## Host contract

- Every admin page gets an `admin_layout` prop, the data the layout draws: `{site_name:, root_url:, menu:, user: {name:, email:, logout_url:}}` (`user` is `null` when signed out). The gem's settings and search pages are under `root_url`; ejected components get their urls from `settingsUrl(admin_layout)` and `searchUrl(admin_layout)`, exported from `madmin-inertia`.
- Optionally define a private `admin_user_props` in `Madmin::ApplicationController` returning `{user: {name:, email:}, logout: path}` to show the signed-in user in the default layout.
- Define your own `Madmin::DashboardController#show` to replace the gem's dashboard (the gem only supplies one when the app has none).
- `Field`, `Value`, `Filters`, `indexUrl`, `buttonClass`, `inputClass`, `settingsUrl`, `searchUrl`, `useAdminLayout` and `addMenuItems` are exported from `madmin-inertia` for ejected components.
- Override `layouts/madmin/inertia` if your asset names differ (default loads `application` CSS and the `madmin` JS bundle).


### Upgrading ejected components

The shared prop was `admin` (`{name, dashboard, settings, search, navigation, user, logout}`) and is now `admin_layout`. In an ejected layout, dashboard or view: read `admin_layout` instead of `admin`, and use `site_name` for `name`, `root_url` for `dashboard`, `menu` for `navigation`, `settingsUrl(admin_layout)` and `searchUrl(admin_layout)` for `settings` and `search`, and `user.logout_url` for `logout`. The gem's `AdminSidebar`, `Breadcrumbs` and `CommandPalette` take it as `adminLayout`.
## Without Inertia

Leave the gem out of the Gemfile; Madmin renders its own ERB pages.

## Development

The prebuilt bundle in `app/assets/builds` comes from `build/`. After changing anything under `app/javascript` or `index.jsx`:

```sh
cd build && pnpm install && pnpm build
```

The UI is [shadcn/ui](https://ui.shadcn.com) (`build/components.json`, JSX, in `app/javascript/components/ui`). Add components from `build/` with `pnpm dlx shadcn@latest add <name>`; the generated `@/` imports work as is. The root `tsconfig.json` maps `@/*` to `app/javascript`, which esbuild reads per file, so it holds even when an app bundles this source (the app's own `@/` is unaffected). Vite ignores `paths`: add `vite-tsconfig-paths`, or alias `@` to the gem's `app/javascript` for files inside the gem. The CLI writes `import { cn } from "cn"` (shadcn's own `cn` package); `tsconfig.json` maps `cn` to `lib/utils` (clsx + tailwind-merge) so it builds without that package.

`pnpm build` also writes `dist/index.js`, the compiled package that `package.json` points at (esbuild ignores `tsconfig` paths inside `node_modules`, so the npm package cannot ship `@/` source). Commit the rebuilt `madmin_inertia.js`, `madmin_inertia.css` and `dist/index.js`. `build/` has its own `node_modules` on purpose: apps link the gem root, and a second copy of React there would break hooks.
