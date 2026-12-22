import { Container, Heading, Text } from "@medusajs/ui";
import { Link } from "react-router-dom";
import { api, useApi } from "@/lib/api";

export { api, useApi, Link };
export const STORE = (): string => __STORE__;
export const Section = ({ title, hint, actions, children }: { title: string; hint?: string; actions?: React.ReactNode; children?: React.ReactNode }) => (
  <Container className="divide-y p-0">
    <div className="flex items-center justify-between gap-4 px-6 py-4">
      <div><Heading level="h2">{title}</Heading>{hint && <Text size="small" className="text-ui-fg-subtle">{hint}</Text>}</div>
      <div className="flex gap-2">{actions}</div>
    </div>
    {children && <div className="px-6 py-4">{children}</div>}
  </Container>
);
export const Page = ({ children }: { children: React.ReactNode }) => <div className="flex flex-col gap-y-3">{children}</div>;
export const Note = ({ text }: { text: string }) => text ? <Text size="small" className="text-ui-fg-error" role="alert">{text}</Text> : null;
