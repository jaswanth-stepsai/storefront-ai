"use client";
import Link from "next/link";
import { use } from "react";
import { Button, Heading, Text } from "@medusajs/ui";
import { ArrowUpRightOnBox } from "@medusajs/icons";
import { day, useApi, type StorefrontRow } from "@/lib/api";
import { Card, Loading, PageHeader, Problem, Status } from "@/components/console/ui";

export default function StorefrontOverview({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { data, loading, error } = useApi<{ storefront: StorefrontRow }>(`/platform/storefronts/${slug}`);
  if (loading) return <Loading />;
  const f = data?.storefront;
  if (!f) return <Problem text={error || "Storefront not found."} />;
  return (
    <>
      <PageHeader title={f.name} subtitle={`Updated ${day(f.updated_at)}`}
        actions={<><Link href={`/storefronts/${slug}/design`}><Button>Design with AI</Button></Link><a href={`/s/${slug}`} target="_blank" rel="noreferrer"><Button variant="secondary"><ArrowUpRightOnBox />View site</Button></a></>} />
      <div className="grid gap-4 md:grid-cols-2">
        <Card><Heading level="h3" className="mb-2">Status</Heading><Status value={f.status} /></Card>
        <Card>
          <Heading level="h3" className="mb-2">Connected store</Heading>
          {f.store ? <><Link className="text-ui-fg-interactive" href={`/stores/${f.store.slug}`}>{f.store.name}</Link><Text size="small" className="mt-1 text-ui-fg-subtle">Orders and customers from this site go to that store.</Text></>
            : <><Text className="text-ui-fg-subtle">Not connected. The site shows sample products.</Text><Link href={`/storefronts/${slug}/settings`}><Button className="mt-3" size="small" variant="secondary">Connect a store</Button></Link></>}
        </Card>
      </div>
    </>
  );
}
