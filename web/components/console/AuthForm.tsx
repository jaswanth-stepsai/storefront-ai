"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Heading, Input, Label, Text } from "@medusajs/ui";
import { api, setToken } from "@/lib/api";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const d = await api<{ token: string }>(`/platform/auth/${mode}`, { json: f, token: "" });
      setToken(d.token); router.replace("/");
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  }
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-lg bg-ui-bg-base p-8 shadow-elevation-card-rest">
        <Heading level="h1" className="mb-1">{signup ? "Create your account" : "Welcome back"}</Heading>
        <Text className="mb-6 text-ui-fg-subtle">{signup ? "Start building stores and storefronts." : "Sign in to manage your stores."}</Text>
        <div className="flex flex-col gap-4">
          {signup && <div className="flex flex-col gap-1.5"><Label htmlFor="name">Your name</Label><Input id="name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></div>}
          <div className="flex flex-col gap-1.5"><Label htmlFor="email">Email</Label><Input id="email" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></div>
          <div className="flex flex-col gap-1.5"><Label htmlFor="pw">Password</Label><Input id="pw" type="password" required minLength={signup ? 8 : 1} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete={signup ? "new-password" : "current-password"} /></div>
          {err && <Text className="text-ui-fg-error" role="alert">{err}</Text>}
          <Button type="submit" isLoading={busy}>{signup ? "Create account" : "Sign in"}</Button>
        </div>
        <Text size="small" className="mt-6 text-center text-ui-fg-subtle">
          {signup ? <>Already have an account? <Link className="text-ui-fg-interactive" href="/login">Sign in</Link></> : <>New here? <Link className="text-ui-fg-interactive" href="/signup">Create an account</Link></>}
        </Text>
      </form>
    </div>
  );
}
