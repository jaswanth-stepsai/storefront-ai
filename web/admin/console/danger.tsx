import { useEffect, useState } from "react";
import { Button, Input, Prompt, Text, toast } from "@medusajs/ui";
import { api, Note, Page, Section, STORE, useApi } from "./kit";

export const Component = () => {
  const slug = STORE();
  const { data, reload } = useApi<{ store: { name: string } }>(`/platform/stores/${slug}`);
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => { if (data) setName(data.store.name); }, [data]);
  async function rename() { setErr(""); try { await api(`/platform/stores/${slug}`, { method: "PATCH", json: { name } }); toast.success("Saved"); reload(); } catch (e) { setErr((e as Error).message); } }
  async function remove() { try { await api(`/platform/stores/${slug}`, { method: "DELETE" }); window.location.assign("/stores"); } catch (e) { setErr((e as Error).message); } }
  return (
    <Page>
      <Section title="Store name"><div className="flex max-w-xl gap-2"><Input value={name} onChange={(e) => setName(e.target.value)} /><Button variant="secondary" disabled={!name.trim() || name === data?.store.name} onClick={rename}>Save</Button></div></Section>
      <Section title="Delete this store" hint="Removes its products, orders, customers and settings for good. Storefronts connected to it stay, but won't be connected to a store.">
        <Prompt>
          <Prompt.Trigger asChild><Button variant="danger">Delete store</Button></Prompt.Trigger>
          <Prompt.Content>
            <Prompt.Header><Prompt.Title>Delete {data?.store.name}?</Prompt.Title><Prompt.Description>This can't be undone.</Prompt.Description></Prompt.Header>
            <Prompt.Footer><Prompt.Cancel>Cancel</Prompt.Cancel><Prompt.Action onClick={remove}>Delete</Prompt.Action></Prompt.Footer>
          </Prompt.Content>
        </Prompt>
        <Note text={err} />
      </Section>
      <Text size="small" className="text-ui-fg-muted">Only the owner can rename or delete a store.</Text>
    </Page>
  );
};
