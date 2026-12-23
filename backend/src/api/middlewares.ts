import { defineMiddlewares } from "@medusajs/framework/http";
import { bootDone } from "../tenancy/middleware";
import { requireAccount } from "../platform/auth";

export default defineMiddlewares({
  routes: [
    { matcher: "*", middlewares: [bootDone] },
    { matcher: "/platform/storefronts/:slug/media", method: "POST", bodyParser: { sizeLimit: "3mb" } },
    ...["/platform/me", "/platform/stores*", "/platform/storefronts*", "/platform/design", "/platform/admin*"].map((matcher) => ({ matcher, middlewares: [requireAccount] })),
  ],
});
