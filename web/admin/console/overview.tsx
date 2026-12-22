import { Badge, Button, Container, Heading, Text } from "@medusajs/ui";
import { Link, Page, STORE, useApi } from "./kit";

type D = { store: { name: string; created_at: string }; stats: { products: number; orders: number; customers: number }; channels: { id: string }[]; storefronts: { slug: string; name: string; status: string }[] };

export const Component = () => {
  const { data } = useApi<D>(`/platform/stores/${STORE()}`);
  const tiles: [string, string, number | undefined][] = [["Orders", "/orders", data?.stats.orders], ["Products", "/products", data?.stats.products], ["Customers", "/customers", data?.stats.customers]];
  return (
    <Page>
      <Container className="p-0">
        <div className="px-6 py-4"><Heading>{data?.store.name ?? "Store"}</Heading><Text size="small" className="text-ui-fg-subtle">Your store at a glance. Use the menu to manage everything.</Text></div>
        <div className="grid grid-cols-3 divide-x border-t">
          {tiles.map(([l, to, n]) => (
            <Link key={l} to={to} className="px-6 py-4 hover:bg-ui-bg-base-hover"><Text size="small" className="text-ui-fg-subtle">{l}</Text><div className="mt-1 text-2xl font-medium">{n ?? "–"}</div></Link>
          ))}
        </div>
      </Container>
      <Container className="p-0">
        <div className="flex items-center justify-between px-6 py-4"><Heading level="h2">Storefronts</Heading><Link to="/storefronts"><Button size="small" variant="secondary">Manage</Button></Link></div>
        <div className="divide-y border-t">
          {(data?.storefronts ?? []).map((f) => (
            <a key={f.slug} href={`/storefronts/${f.slug}`} className="flex items-center justify-between px-6 py-3 hover:bg-ui-bg-base-hover"><span className="txt-compact-small-plus">{f.name}</span><Badge size="2xsmall" color={f.status === "live" ? "green" : "grey"}>{f.status === "live" ? "Live" : f.status === "paused" ? "Paused" : "Draft"}</Badge></a>
          ))}
          {data && !data.storefronts.length && <Text size="small" className="px-6 py-4 text-ui-fg-subtle">No storefronts connected yet.</Text>}
        </div>
      </Container>
    </Page>
  );
};
