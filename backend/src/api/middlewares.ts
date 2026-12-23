import { defineMiddlewares } from "@medusajs/framework/http";
import { bootDone } from "../tenancy/middleware";
import { requireAccount } from "../platform/auth";
import { onlyOfferedPayments } from "../platform/payments";
import { limitSignIn } from "../platform/limits";

export default defineMiddlewares({
  routes: [
    { matcher: "*", middlewares: [bootDone] },
    ...["/auth/customer/emailpass", "/auth/user/emailpass", "/auth/customer/emailpass/register", "/auth/customer/emailpass/reset-password", "/auth/user/emailpass/reset-password"].map((matcher) => ({ matcher, method: "POST" as const, middlewares: [limitSignIn] })),
    { matcher: "/store/payment-collections/:id/payment-sessions", method: "POST", middlewares: [onlyOfferedPayments] },
    { matcher: "/platform/storefronts/:slug/media", method: "POST", bodyParser: { sizeLimit: "3mb" } },
    ...["/platform/me", "/platform/stores*", "/platform/storefronts*", "/platform/design", "/platform/layouts*", "/platform/admin*"].map((matcher) => ({ matcher, middlewares: [requireAccount] })),
  ],
});
