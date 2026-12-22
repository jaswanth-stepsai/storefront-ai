import { useState } from "react";
import { Button, Input, Table, Text, toast } from "@medusajs/ui";
import { api, Note, Page, Section, STORE, useApi } from "./kit";

type M = { id: string; email: string; name: string; role: string };
export const Component = () => {
  const slug = STORE();
  const { data, reload } = useApi<{ members: M[] }>(`/platform/stores/${slug}/members`);
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  async function add(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    try { await api(`/platform/stores/${slug}/members`, { json: { email } }); setEmail(""); toast.success("Added"); reload(); } catch (x) { setErr((x as Error).message); }
  }
  async function remove(id: string) { try { await api(`/platform/stores/${slug}/members`, { method: "DELETE", json: { account_id: id } }); reload(); } catch (x) { toast.error((x as Error).message); } }
  return (
    <Page>
      <Section title="Team" hint="People who can manage this store. A person needs an account before you can add them.">
        <form onSubmit={add} className="flex max-w-xl gap-2"><Input type="email" required placeholder="Email of an existing account" value={email} onChange={(e) => setEmail(e.target.value)} /><Button type="submit" variant="secondary">Add</Button></form>
        <Note text={err} />
      </Section>
      <Section title="Members">
        <Table>
          <Table.Header><Table.Row><Table.HeaderCell>Name</Table.HeaderCell><Table.HeaderCell>Email</Table.HeaderCell><Table.HeaderCell>Role</Table.HeaderCell><Table.HeaderCell /></Table.Row></Table.Header>
          <Table.Body>{(data?.members ?? []).map((m) => (
            <Table.Row key={m.id}><Table.Cell>{m.name}</Table.Cell><Table.Cell>{m.email}</Table.Cell><Table.Cell className="capitalize">{m.role}</Table.Cell>
              <Table.Cell>{m.role !== "owner" && <Button variant="transparent" size="small" onClick={() => remove(m.id)}>Remove</Button>}</Table.Cell></Table.Row>
          ))}</Table.Body>
        </Table>
      </Section>
    </Page>
  );
};
