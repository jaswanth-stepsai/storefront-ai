import { defineMiddlewares } from "@medusajs/framework/http";
import { bootDone } from "../tenancy/middleware";
import { requireAccount } from "../platform/auth";

export default defineMiddlewares({
  routes: [
    { matcher: "*", middlewares: [bootDone] },
    ...["/platform/me", "/platform/stores*", "/platform/storefronts*", "/platform/admin*"].map((matcher) => ({ matcher, middlewares: [requireAccount] })),
  ],
});
