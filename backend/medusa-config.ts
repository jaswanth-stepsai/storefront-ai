import { loadEnv, defineConfig } from "@medusajs/framework/utils";
import "./src/tenancy/pg-hook"; // must load before any database connection is made
import { checkSecrets } from "./src/platform/secrets";
import "./src/tenancy/http-hook"; // puts each request in its store's context before Medusa sees it

loadEnv(process.env.NODE_ENV || "development", process.cwd());
const env = process.env;
checkSecrets(env);

// One set of Medusa modules serves every store. At boot (and for migrations) the template schema is used;
// during requests the tenancy hook points each connection at the store's own schema.
module.exports = defineConfig({
  // Medusa's Admin screens are part of the web app (web/admin); the backend serves only APIs.
  admin: { disable: true },
  // Stripe, SendGrid and S3 are Medusa's own providers, built per store from that store's saved keys (src/providers).
  modules: [
    { resolve: "@medusajs/medusa/payment", options: { providers: [{ resolve: "./src/providers/payment-routing", id: "stripe", options: {} }, { resolve: "./src/providers/payment-razorpay", id: "razorpay", options: {} }] } },
    { resolve: "@medusajs/medusa/fulfillment", options: { providers: [{ resolve: "@medusajs/medusa/fulfillment-manual", id: "manual", options: {} }, { resolve: "./src/providers/fulfillment-carriers", id: "carriers", options: {} }] } },
    { resolve: "@medusajs/medusa/notification", options: { providers: [{ resolve: "./src/providers/notification-routing", id: "sendgrid", options: { channels: ["email"] } }] } },
    { resolve: "@medusajs/medusa/file", options: { providers: [{ resolve: "./src/providers/file-routing", id: "s3", options: {} }] } },
  ],
  projectConfig: {
    databaseUrl: env.DATABASE_URL,
    databaseSchema: env.BOOT_SCHEMA || "public",
    http: {
      storeCors: env.STORE_CORS || "*",
      adminCors: env.ADMIN_CORS || "*",
      authCors: env.AUTH_CORS || "*",
      jwtSecret: env.JWT_SECRET || "supersecret",
      cookieSecret: env.COOKIE_SECRET || "supersecret",
    },
  },
});
