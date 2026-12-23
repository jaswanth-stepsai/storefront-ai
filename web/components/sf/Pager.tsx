import Link from "next/link";

// First, last and the pages around this one: 1 … 6 7 8 … 40
export function Pager({ page, pages, link }: { page: number; pages: number; link: (n: number) => string }) {
  if (pages < 2) return null;
  const shown = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 2);
  return (
    <nav className="pager" aria-label="Pages">
      {shown.map((n, i) => <span key={n} style={{ display: "contents" }}>{i > 0 && n - shown[i - 1] > 1 && <span className="muted">…</span>}<Link href={link(n)} className={n === page ? "on" : ""} aria-current={n === page ? "page" : undefined}>{n}</Link></span>)}
    </nav>
  );
}
