"use client";
import { Badge, Heading, Text } from "@medusajs/ui";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div><Heading level="h1">{title}</Heading>{subtitle && <Text className="mt-1 text-ui-fg-subtle">{subtitle}</Text>}</div>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </div>
  );
}
export const Card = ({ children, className = "" }: { children: React.ReactNode; className?: string }) =>
  <div className={`rounded-lg bg-ui-bg-base p-5 shadow-elevation-card-rest ${className}`}>{children}</div>;
export const Empty = ({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) =>
  <Card className="flex flex-col items-center gap-2 py-12 text-center"><Heading level="h2">{title}</Heading>{text && <Text className="max-w-md text-ui-fg-subtle">{text}</Text>}<div className="mt-3">{action}</div></Card>;
export const Problem = ({ text }: { text: string }) => text ? <Text className="text-ui-fg-error" role="alert">{text}</Text> : null;
export const Loading = () => <Text className="text-ui-fg-muted">Loading…</Text>;
export function Status({ value }: { value: string }) {
  const color = ({ active: "green", live: "green", draft: "grey", paused: "orange", creating: "blue", failed: "red" } as Record<string, "green" | "grey" | "orange" | "blue" | "red">)[value] ?? "grey";
  const label = ({ active: "Active", live: "Live", draft: "Draft", paused: "Paused", creating: "Setting up", failed: "Failed" } as Record<string, string>)[value] ?? value;
  return <Badge color={color} size="2xsmall">{label}</Badge>;
}

import Link from "next/link";
import { day, plural, type StoreRow, type StorefrontRow } from "@/lib/api";

export function StoreCard({ s }: { s: StoreRow }) {
  return (
    <Link href={`/stores/${s.slug}`} className="group block">
      <Card className="flex h-full flex-col gap-4 transition-shadow group-hover:shadow-elevation-card-hover">
        <div className="flex items-start justify-between gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-ui-bg-interactive text-base font-medium text-ui-fg-on-color">{s.name.slice(0, 1).toUpperCase()}</div>
          <Status value={s.status} />
        </div>
        <div className="min-w-0"><div className="truncate font-medium">{s.name}</div><Text size="small" className="truncate text-ui-fg-muted">{s.slug}</Text></div>
        <Text size="small" className="mt-auto text-ui-fg-subtle">{plural(s.storefront_count, "storefront")} · <span className="capitalize">{s.role}</span> · {day(s.created_at)}</Text>
      </Card>
    </Link>
  );
}

export function StorefrontCard({ f }: { f: StorefrontRow }) {
  const t = (f.theme ?? {}) as { primary?: string; accent?: string; background?: string };
  return (
    <Link href={`/storefronts/${f.slug}`} className="group block">
      <Card className="flex h-full flex-col gap-3 p-0 transition-shadow group-hover:shadow-elevation-card-hover">
        <div className="h-24 rounded-t-lg" style={{ background: `linear-gradient(135deg, ${t.primary ?? "#111827"}, ${t.accent ?? "#f59e0b"})` }} />
        <div className="flex flex-col gap-2 p-4 pt-1">
          <div className="flex items-center justify-between gap-2"><span className="truncate font-medium">{f.name}</span><Status value={f.status} /></div>
          {f.tagline && <Text size="small" className="line-clamp-2 text-ui-fg-subtle">{f.tagline}</Text>}
          <Text size="small" className="text-ui-fg-muted">{f.store ? `Connected to ${f.store.name}` : "Not connected to a store"}</Text>
        </div>
      </Card>
    </Link>
  );
}
