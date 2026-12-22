import { randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import type { MedusaContainer } from "@medusajs/framework/types";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { createUserAccountWorkflow, updateStoresWorkflow } from "@medusajs/medusa/core-flows";
import { q, q1, newId } from "./db";
import { seedStore } from "./seed";
import { createStoreSchema, dropStoreSchema } from "../tenancy/clone";
import { runWithTenant } from "../tenancy/context";
import { forgetStore } from "../tenancy/registry";
import type { Account } from "./auth";

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").replace(/^[^a-z]+/, "").slice(0, 32);

// Adds a person to a store as their own Medusa user (random password nobody needs: they get in through the console).
export async function addStoreUser(scope: MedusaContainer, account: Pick<Account, "email" | "name">) {
  const auth = scope.resolve(Modules.AUTH);
  const res = await auth.register("emailpass", { body: { email: account.email, password: randomBytes(18).toString("base64url") } } as never);
  if (!res.success || !res.authIdentity) throw new Error("could not create store user");
  const [first, ...rest] = account.name.split(" ");
  const { result: user } = await createUserAccountWorkflow(scope).run({
    input: { authIdentityId: res.authIdentity.id, userData: { email: account.email, first_name: first, last_name: rest.join(" ") || undefined } },
  });
  return { store_user_id: user.id as string, auth_identity_id: res.authIdentity.id as string };
}

export async function createStore(scope: MedusaContainer, owner: Account, name: string) {
  const base = slugify(name) || "store";
  let slug = base;
  for (let i = 2; await q1("SELECT 1 FROM stores WHERE slug=$1", [slug]); i++) slug = `${base.slice(0, 28)}_${i}`;
  const id = newId("store");
  await q("INSERT INTO stores (id,slug,name,owner_id) VALUES ($1,$2,$3,$4)", [id, slug, name, owner.id]);
  try {
    await createStoreSchema(slug);
    const { seed, user } = await runWithTenant(slug, async () => ({
      seed: await seedStore(scope, name),
      user: await addStoreUser(scope, owner),
    }));
    await q("INSERT INTO store_members (store_id,account_id,role,store_user_id,auth_identity_id) VALUES ($1,$2,'owner',$3,$4)", [id, owner.id, user.store_user_id, user.auth_identity_id]);
    await q("UPDATE stores SET status='active', settings=settings||$2::jsonb WHERE id=$1", [id, JSON.stringify(seed)]);
    forgetStore(slug);
  } catch (e) {
    await dropStoreSchema(slug).catch(() => {});
    await q("UPDATE stores SET status='failed', error=$2 WHERE id=$1", [id, String((e as Error).message).slice(0, 500)]);
    throw e;
  }
  return q1("SELECT * FROM stores WHERE id=$1", [id]);
}

export async function deleteStore(slug: string) {
  await q("DELETE FROM stores WHERE slug=$1", [slug]);
  forgetStore(slug);
  await dropStoreSchema(slug);
}

// Store session for the Medusa Admin screens: a normal Medusa user token plus the store it belongs to.
export async function storeSession(scope: MedusaContainer, slug: string, account: Account) {
  const store = await q1("SELECT * FROM stores WHERE slug=$1 AND status='active'", [slug]);
  if (!store) return null;
  let m = await q1("SELECT * FROM store_members WHERE store_id=$1 AND account_id=$2", [store.id, account.id]);
  if (!m) return null;
  if (!m.store_user_id) {
    const u = await runWithTenant(slug, () => addStoreUser(scope, account));
    await q("UPDATE store_members SET store_user_id=$3, auth_identity_id=$4 WHERE store_id=$1 AND account_id=$2", [store.id, account.id, u.store_user_id, u.auth_identity_id]);
    m = { ...m, ...u };
  }
  const secret = scope.resolve(ContainerRegistrationKeys.CONFIG_MODULE).projectConfig.http.jwtSecret as string;
  const token = jwt.sign({
    actor_id: m.store_user_id, actor_type: "user", auth_identity_id: m.auth_identity_id, auth_provider: "emailpass",
    app_metadata: { user_id: m.store_user_id }, user_metadata: {}, store: slug,
  }, secret, { expiresIn: "8h" });
  await q("UPDATE stores SET last_used_at=now() WHERE id=$1", [store.id]);
  return { token, store_user_id: m.store_user_id };
}

export async function renameStore(scope: MedusaContainer, slug: string, name: string) {
  await q("UPDATE stores SET name=$2 WHERE slug=$1", [slug, name]);
  await runWithTenant(slug, async () => {
    const stores = scope.resolve(Modules.STORE);
    const [st] = await stores.listStores();
    if (st) await updateStoresWorkflow(scope).run({ input: { selector: { id: st.id }, update: { name } } });
  });
}
