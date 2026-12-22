"use client";
import { use } from "react";
import { Heading, Table, Text } from "@medusajs/ui";
import { day, plural, useApi } from "@/lib/api";
import { Card, Loading, PageHeader } from "@/components/console/ui";

export default function Inbox({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { data, loading } = useApi<{ messages: { id: string; name: string; email: string; message: string; created_at: string }[]; signups: { id: string; email: string; created_at: string }[] }>(`/platform/storefronts/${slug}/inbox`);
  if (loading) return <Loading />;
  const m = data?.messages ?? [], s = data?.signups ?? [];
  return (
    <>
      <PageHeader title="Inbox" subtitle="Messages and newsletter sign-ups from this storefront." />
      <Heading level="h2" className="mb-2">Messages · {m.length}</Heading>
      {!m.length ? <Card><Text className="text-ui-fg-subtle">No messages yet. They appear when someone uses the contact form.</Text></Card> : (
        <div className="space-y-3">{m.map((x) => <Card key={x.id}><div className="flex justify-between"><Text weight="plus">{x.name || "Someone"} <span className="font-normal text-ui-fg-subtle">{x.email}</span></Text><Text size="small" className="text-ui-fg-muted">{day(x.created_at)}</Text></div><Text className="mt-1 whitespace-pre-wrap">{x.message}</Text></Card>)}</div>
      )}
      <Heading level="h2" className="mb-2 mt-8">Newsletter · {plural(s.length, "subscriber")}</Heading>
      {s.length > 0 && <Card className="p-0"><Table><Table.Header><Table.Row><Table.HeaderCell>Email</Table.HeaderCell><Table.HeaderCell>Joined</Table.HeaderCell></Table.Row></Table.Header><Table.Body>{s.map((x) => <Table.Row key={x.id}><Table.Cell>{x.email}</Table.Cell><Table.Cell>{day(x.created_at)}</Table.Cell></Table.Row>)}</Table.Body></Table></Card>}
    </>
  );
}
