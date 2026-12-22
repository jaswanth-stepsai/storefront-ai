import Medusa from "@medusajs/js-sdk"

export const backendUrl = __BACKEND_URL__ ?? "/"

// Signed in as the person who opened the store (token from the console), talking to the backend for this store only.
export const sdk = new Medusa({
  baseUrl: backendUrl,
  auth: { type: "jwt", jwtTokenStorageMethod: "session", jwtTokenStorageKey: "sf_admin_token" },
  globalHeaders: { "x-store": __STORE__ },
})

if (typeof window !== "undefined") {
  ;(window as any).__sdk = sdk
}
