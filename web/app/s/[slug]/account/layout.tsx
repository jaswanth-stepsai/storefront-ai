import { AccountArea } from "@/components/sf/Account";

export default async function AccountLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  return <AccountArea slug={(await params).slug}>{children}</AccountArea>;
}
