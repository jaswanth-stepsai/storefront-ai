"use client";
import { useState } from "react";
import { post } from "@/lib/medusa";

export function NewsletterForm({ slug, label }: { slug: string; label: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "ok" | string>("idle");
  async function go(e: React.FormEvent) {
    e.preventDefault(); setState("busy");
    try { await post(slug, "newsletter", { email }); setState("ok"); } catch (e) { setState((e as Error).message); }
  }
  if (state === "ok") return <p className="note">Thanks for subscribing. Look out for our next email.</p>;
  return (
    <form className="inline-form" onSubmit={go}>
      <input type="email" required placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" />
      <button className="sf-btn" disabled={state === "busy"}>{label}</button>
      {state !== "idle" && state !== "busy" && <p className="note err" style={{ width: "100%" }}>{state}</p>}
    </form>
  );
}

export function ContactForm({ slug }: { slug: string }) {
  const [f, setF] = useState({ name: "", email: "", message: "" });
  const [state, setState] = useState<"idle" | "busy" | "ok" | string>("idle");
  async function go(e: React.FormEvent) {
    e.preventDefault(); setState("busy");
    try { await post(slug, "contact", f); setState("ok"); } catch (e) { setState((e as Error).message); }
  }
  if (state === "ok") return <div className="feature"><h3>Message sent</h3><p>Thank you. We will get back to you by email soon.</p></div>;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="form" onSubmit={go}>
      <div className="two"><input placeholder="Your name" value={f.name} onChange={set("name")} /><input type="email" required placeholder="Email" value={f.email} onChange={set("email")} /></div>
      <textarea required rows={5} placeholder="How can we help?" value={f.message} onChange={set("message")} />
      {state !== "idle" && state !== "busy" && <p className="note err">{state}</p>}
      <button className="sf-btn" disabled={state === "busy"}>{state === "busy" ? "Sending…" : "Send message"}</button>
    </form>
  );
}
