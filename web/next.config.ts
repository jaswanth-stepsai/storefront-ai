import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  agentRules: false,
  // /admin is a copy of Medusa's dashboard written for React 18 types; it is type-checked with `pnpm typecheck` separately.
  typescript: { ignoreBuildErrors: true },
};
export default config;
