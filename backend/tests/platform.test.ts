// node -r ts-node/register tests/platform.test.ts   (no server needed)
import assert from "node:assert/strict";
import http from "node:http";
import { allow, forget } from "../src/platform/limits";
import { bucket } from "../src/platform/media";
import { becomesStaff, isLocal, weakSecrets } from "../src/platform/secrets";

// limits count within a window, per key, and start again afterwards
const t = 1_000_000;
assert.deepEqual([1, 2, 3].map(() => allow("a", 2, 1, t)), [true, true, false]);
assert(allow("b", 2, 1, t) && allow("a", 2, 1, t + 60_000));
forget("a"); assert(allow("a", 1, 1, t));

// demo secrets work on this computer only
const strong = { JWT_SECRET: "j".repeat(40), COOKIE_SECRET: "c".repeat(40), ACCOUNT_JWT_SECRET: "a".repeat(40) };
assert(isLocal(undefined) && isLocal("http://localhost:9000") && !isLocal("https://api.shop.com") && !isLocal("https://localhost.evil.com"));
assert.deepEqual(weakSecrets({}), []);
assert.deepEqual(weakSecrets({ PUBLIC_API_URL: "https://api.shop.com", ...strong }), []);
assert.deepEqual(weakSecrets({ PUBLIC_API_URL: "https://api.shop.com", ...strong, JWT_SECRET: "change-me-jwt-change-me-jwt-change-me-jwt" }), ["JWT_SECRET"]);
assert.equal(weakSecrets({ PUBLIC_API_URL: "https://api.shop.com", ...strong, COOKIE_SECRET: strong.JWT_SECRET }).length, 3, "the same secret twice");

assert(becomesStaff("a@x.co", true, {}) && !becomesStaff("a@x.co", false, {}));
assert(!becomesStaff("a@x.co", true, { PUBLIC_API_URL: "https://api.shop.com" }), "no accidental staff on a public server");
assert(becomesStaff("boss@x.co", false, { PLATFORM_ADMIN_EMAIL: "Boss@x.co" }) && !becomesStaff("a@x.co", true, { PLATFORM_ADMIN_EMAIL: "boss@x.co" }));

// pictures reach the bucket under their storefront's folder, as they were sent
const got: { method?: string; url?: string; type?: string; body: Buffer }[] = [];
const fake = http.createServer((req, res) => { const b: Buffer[] = []; req.on("data", (c) => b.push(c)); req.on("end", () => { got.push({ method: req.method, url: req.url, type: req.headers["content-type"], body: Buffer.concat(b) }); res.end(); }); });
fake.listen(0, async () => {
  assert.equal(bucket("x/"), null);
  Object.assign(process.env, { S3_BUCKET: "pics", S3_ACCESS_KEY_ID: "id", S3_SECRET_ACCESS_KEY: "key", S3_FILE_URL: "https://cdn.test", S3_ENDPOINT: `http://127.0.0.1:${(fake.address() as { port: number }).port}/` });
  const bytes = Buffer.from("89504e470d0a1a0aff00fe", "hex");
  const f = await bucket("storefronts/sf_1/").upload({ filename: "media_1.png", mimeType: "image/png", content: bytes.toString("base64"), access: "public" });
  assert(f.url.startsWith("https://cdn.test/storefronts/sf_1/media_1-") && got[0].method === "PUT" && got[0].type === "image/png");
  assert(got[0].body.includes(bytes), "the bytes changed on the way");
  await bucket("").delete([{ fileKey: f.key }]);
  assert(got[1].body.toString().includes(f.key));
  fake.close();
  console.log("platform ok");
});
