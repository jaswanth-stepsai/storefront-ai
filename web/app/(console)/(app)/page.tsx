"use client";
import Link from "next/link";
import { Button, Heading, Text } from "@medusajs/ui";
import { Plus } from "@medusajs/icons";
import { plural, useApi, type StoreRow, type StorefrontRow } from "@/lib/api";
import { useAccount } from "@/components/console/Shell";
import { Card, Empty, Loading, PageHeader, Problem, StoreCard, StorefrontCard } from "@/components/console/ui";

const Stat = ({ label, value }: { label: string; value: number }) => <Card><Text size="small" className="text-ui-fg-subtle">{label}</Text><div className="mt-1 text-2xl font-medium">{value}</div></Card>;
const Row = ({ title, href, all }: { title: string; href: string; all: string }) => <div className="mb-3 mt-8 flex items-center justify-between"><Heading level="h2">{title}</Heading><Link href={href} className="text-sm text-ui-fg-interactive">{all}</Link></div>;

export default function Home() {
  const me = useAccount();
  const st = useApi<{ stores: StoreRow[] }>("/platform/stores");
  const sf = useApi<{ storefronts: StorefrontRow[] }>("/platform/storefronts");
  const stores = st.data?.stores ?? [], fronts = sf.data?.storefronts ?? [];
  const loose = fronts.filter((f) => !f.store).length;
  if (st.loading || sf.loading) return <Loading />;
  return (
    <>
      <PageHeader title={`Welcome${me.name ? `, ${me.name.split(" ")[0]}` : ""}`} subtitle="Everything you run, in one place."
        actions={<><Link href="/stores/new"><Button variant="secondary"><Plus />New store</Button></Link><Link href="/storefronts/new"><Button><Plus />New storefront</Button></Link></>} />
      <Problem text={st.error || sf.error} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Stores" value={stores.length} /><Stat label="Storefronts" value={fronts.length} /><Stat label="Storefronts without a store" value={loose} />
      </div>
      <Row title="Stores" href="/stores" all="See all" />
      {stores.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{stores.slice(0, 3).map((s) => <StoreCard key={s.id} s={s} />)}</div>
        : <Empty title="Create your first store" text="A store holds your products, orders, customers and settings." action={<Link href="/stores/new"><Button>Create a store</Button></Link>} />}
      <Row title="Storefronts" href="/storefronts" all="See all" />
      {fronts.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{fronts.slice(0, 3).map((f) => <StorefrontCard key={f.id} f={f} />)}</div>
        : <Empty title="Design your first storefront" text="Describe your business and AI builds the site. You can change everything by hand." action={<Link href="/storefronts/new"><Button>Create a storefront</Button></Link>} />}
      {loose > 0 && <Text size="small" className="mt-4 text-ui-fg-muted">{plural(loose, "storefront")} not connected to a store yet. Open it and choose a store in Settings.</Text>}
    </>
  );
}
