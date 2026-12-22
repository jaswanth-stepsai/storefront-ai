"use client";
import { useState } from "react";
import { Button, Input, Label, Text, toast } from "@medusajs/ui";
import { api } from "@/lib/api";
import { useAccount } from "@/components/console/Shell";
import { Card, PageHeader, Problem } from "@/components/console/ui";

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => <div className="flex flex-col gap-1.5"><Label>{label}</Label>{children}</div>;

export default function AccountPage() {
  const a = useAccount();
  const [name, setName] = useState(a.name);
  const [cur, setCur] = useState(""); const [next, setNext] = useState("");
  const [err, setErr] = useState("");
  const save = async (json: object, ok: string, done?: () => void) => { setErr(""); try { await api("/platform/me", { method: "PATCH", json }); toast.success(ok); done?.(); } catch (e) { setErr((e as Error).message); } };
  return (
    <>
      <PageHeader title="Account" subtitle="Your details and sign-in." />
      <div className="grid max-w-3xl gap-6">
        <Card className="space-y-4">
          <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Email"><Input value={a.email} disabled /></Field>
          <div><Button variant="secondary" disabled={!name.trim() || name === a.name} onClick={() => save({ name }, "Saved")}>Save</Button></div>
          {a.is_staff && <Text size="small" className="text-ui-fg-subtle">You are platform staff.</Text>}
        </Card>
        <Card className="space-y-4">
          <Field label="Current password"><Input type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" /></Field>
          <Field label="New password"><Input type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" /></Field>
          <div><Button variant="secondary" disabled={!cur || next.length < 8} onClick={() => save({ current_password: cur, new_password: next }, "Password changed", () => { setCur(""); setNext(""); })}>Change password</Button></div>
          <Text size="small" className="text-ui-fg-muted">Use at least 8 characters.</Text>
          <Problem text={err} />
        </Card>
      </div>
    </>
  );
}
