// Storefronts have their own look, separate from the console.
export default function StorefrontRoot({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body style={{ margin: 0 }}>{children}</body></html>;
}
