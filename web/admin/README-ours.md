# web/admin: Medusa's dashboard, inside our app

Copied from `@medusajs/dashboard@2.18.0/src` (the source Medusa ships). Every Medusa route and screen is here, unchanged. Our edits, all small:

- `virtual.ts`, `app.tsx`, `dashboard-app/links/utils.ts`: the plugin "virtual modules" are empty.
- `lib/client/client.ts`: the SDK sends the store header and our session token.
- `dashboard-app/routes/get-route.map.tsx`: login, invite and reset routes leave to the console; `/`, `/storefronts`, `/configuration`, `/team`, `/danger-zone` are ours (`console/`).
- `components/layout/main-layout/main-layout.tsx`: sidebar adds Storefronts, Configuration and Team; store menu adds "All stores" and "Rename or delete store".
- `env.d.ts`: the globals the page sets before loading (`__STORE__`, `__BASE__`, `__BACKEND_URL__`, `__AUTH_TYPE__`, ...).

Taking a Medusa upgrade: copy the new `src` over this folder, then re-apply the list above.
