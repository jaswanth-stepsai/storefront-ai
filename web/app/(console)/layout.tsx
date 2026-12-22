import type { Metadata } from "next";
import "./console.css";

export const metadata: Metadata = { title: "Storefront AI" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-ui-bg-subtle text-ui-fg-base">{children}</body>
    </html>
  );
}
