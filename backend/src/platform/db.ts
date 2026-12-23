import { Pool } from "pg";

// Our own tables (accounts, stores, storefronts ...) live in schema "platform", reached through a separate pool
// that the Medusa tenancy hook never touches.
export const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 8, options: "-c search_path=platform" });

export const q = async <T = any>(sql: string, params: unknown[] = []): Promise<T[]> => (await pool.query(sql, params)).rows;
export const q1 = async <T = any>(sql: string, params: unknown[] = []): Promise<T | undefined> => (await q<T>(sql, params))[0];

const DDL = `
CREATE TABLE IF NOT EXISTS accounts (
  id text PRIMARY KEY, email text UNIQUE NOT NULL, name text NOT NULL, password_hash text NOT NULL,
  is_staff boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS stores (
  id text PRIMARY KEY, slug text UNIQUE NOT NULL, name text NOT NULL, owner_id text NOT NULL REFERENCES accounts(id),
  status text NOT NULL DEFAULT 'creating', error text, settings jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(), last_used_at timestamptz);
CREATE TABLE IF NOT EXISTS store_members (
  store_id text NOT NULL REFERENCES stores(id) ON DELETE CASCADE, account_id text NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'admin', store_user_id text, auth_identity_id text, created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (store_id, account_id));
CREATE TABLE IF NOT EXISTS storefronts (
  id text PRIMARY KEY, slug text UNIQUE NOT NULL, name text NOT NULL, owner_id text NOT NULL REFERENCES accounts(id),
  store_id text REFERENCES stores(id) ON DELETE SET NULL, sales_channel_id text, publishable_key text,
  spec jsonb, pending jsonb, status text NOT NULL DEFAULT 'draft', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE storefronts ADD COLUMN IF NOT EXISTS pending jsonb;
CREATE TABLE IF NOT EXISTS store_providers (
  store_id text NOT NULL REFERENCES stores(id) ON DELETE CASCADE, kind text NOT NULL, config text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (store_id, kind));
UPDATE store_providers SET kind='stripe' WHERE kind='payment';
CREATE TABLE IF NOT EXISTS storefront_versions (
  id text PRIMARY KEY, storefront_id text NOT NULL REFERENCES storefronts(id) ON DELETE CASCADE,
  spec jsonb NOT NULL, note text, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS storefront_media (
  id text PRIMARY KEY, storefront_id text NOT NULL REFERENCES storefronts(id) ON DELETE CASCADE,
  mime text NOT NULL, bytes bytea NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE storefronts ADD COLUMN IF NOT EXISTS draft jsonb;
ALTER TABLE storefronts ADD COLUMN IF NOT EXISTS preview_key text NOT NULL DEFAULT replace(gen_random_uuid()::text, '-', '');
ALTER TABLE storefront_versions ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'auto';
ALTER TABLE storefront_media ALTER COLUMN bytes DROP NOT NULL;
ALTER TABLE storefront_media ADD COLUMN IF NOT EXISTS file_key text;
ALTER TABLE storefronts ADD COLUMN IF NOT EXISTS rev integer NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS storefront_versions_by_storefront ON storefront_versions (storefront_id, created_at DESC);
CREATE TABLE IF NOT EXISTS design_layouts (
  id text PRIMARY KEY, owner_id text NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, part text NOT NULL,
  name text NOT NULL, request text NOT NULL, data jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE design_layouts ADD COLUMN IF NOT EXISTS saved boolean NOT NULL DEFAULT false;
ALTER TABLE design_layouts ADD COLUMN IF NOT EXISTS storefront_id text REFERENCES storefronts(id) ON DELETE SET NULL;
ALTER TABLE design_layouts ADD COLUMN IF NOT EXISTS target jsonb NOT NULL DEFAULT '{}';
CREATE INDEX IF NOT EXISTS design_layouts_by_owner ON design_layouts (owner_id, created_at DESC);
CREATE TABLE IF NOT EXISTS chat_messages (
  id text PRIMARY KEY, storefront_id text NOT NULL REFERENCES storefronts(id) ON DELETE CASCADE,
  role text NOT NULL, content text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS contact_messages (
  id text PRIMARY KEY, storefront_id text NOT NULL REFERENCES storefronts(id) ON DELETE CASCADE,
  name text, email text, message text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS newsletter_signups (
  id text PRIMARY KEY, storefront_id text NOT NULL REFERENCES storefronts(id) ON DELETE CASCADE,
  email text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (storefront_id, email));
`;
let ready: Promise<unknown> | undefined;
export const ensurePlatform = () => (ready ??= pool.query("CREATE SCHEMA IF NOT EXISTS platform").then(() => pool.query(DDL)));

export const newId = (prefix: string) => `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 24)}`;
