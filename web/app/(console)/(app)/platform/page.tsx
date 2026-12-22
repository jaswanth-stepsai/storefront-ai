"use client";
import { Table, Text } from "@medusajs/ui";
import { day, useApi } from "@/lib/api";
import { Card, Loading, PageHeader, Problem, Status } from "@/components/console/ui";

const mb = (b: number) => `${(b / 1048576).toFixed(1)} MB`;
export default function Platform() {
  const { data, loading, error } = useApi<{ stores: { id: string; slug: string; name: string; status: string; owner_email: string; storefront_count: number; bytes: number; created_at: string; last_used_at: string | null }[]; accounts: number; storefronts: number }>("/platform/admin/stores");
  if (loading) return <Loading />;
  if (!data) return <Problem text={error} />;
  return (
    <>
      <PageHeader title="Platform" subtitle="Every store on this system. For platform staff." />
      <div className="mb-6 grid max-w-xl grid-cols-3 gap-3">
        {[["Accounts", data.accounts], ["Stores", data.stores.length], ["Storefronts", data.storefronts]].map(([l, v]) => <Card key={l}><Text size="small" className="text-ui-fg-subtle">{l}</Text><div className="text-2xl font-semibold">{v}</div></Card>)}
      </div>
      <Card className="p-0"><Table>
        <Table.Header><Table.Row><Table.HeaderCell>Store</Table.HeaderCell><Table.HeaderCell>Owner</Table.HeaderCell><Table.HeaderCell>Status</Table.HeaderCell><Table.HeaderCell>Storefronts</Table.HeaderCell><Table.HeaderCell>Size</Table.HeaderCell><Table.HeaderCell>Last opened</Table.HeaderCell></Table.Row></Table.Header>
        <Table.Body>{data.stores.map((s) => <Table.Row key={s.id}><Table.Cell>{s.name}<Text size="small" className="text-ui-fg-muted">{s.slug}</Text></Table.Cell><Table.Cell>{s.owner_email}</Table.Cell><Table.Cell><Status value={s.status} /></Table.Cell><Table.Cell>{s.storefront_count}</Table.Cell><Table.Cell>{mb(s.bytes)}</Table.Cell><Table.Cell>{s.last_used_at ? day(s.last_used_at) : "Never"}</Table.Cell></Table.Row>)}</Table.Body></Table></Card>
    </>
  );
}
