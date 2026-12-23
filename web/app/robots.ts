import type { MetadataRoute } from "next";

// Storefronts are for search engines; carts, accounts, search results, previews and the console are not.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/s/", disallow: ["/", "/s/*/cart", "/s/*/checkout", "/s/*/account", "/s/*/search", "/s/*~"] } };
}
