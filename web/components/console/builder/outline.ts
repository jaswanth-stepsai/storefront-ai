// where each component is found on the preview page
export const SELECTOR: Record<string, string> = { announcement: ".an", header: ".hd", heading: ".sh", button: ".sf-btn", card: ".pc", productList: ".pl", productPage: ".pdp", shop: ".shop", cart: ".cart-page", footer: ".ft", input: "input" };
// and which page shows it, when not every page does
export const PAGE_OF: Record<string, string> = { productList: "/products", productPage: "/p", shop: "/products", cart: "/cart", card: "/products" };

// The structure of one part of the previewed page, for the AI: element and class names only, never words or addresses.
export function outlineOf(selector: string): string {
  const doc = document.querySelector<HTMLIFrameElement>('iframe[title="Your storefront"]')?.contentDocument;
  const root = selector ? doc?.querySelector(selector) : null;
  const out: string[] = [];
  const walk = (el: Element, depth: number) => {
    if (depth > 8 || out.length > 120 || el.tagName === "svg") return;
    const name = [el.tagName.toLowerCase(), ...el.classList].join(".");
    out.push(" ".repeat(depth) + name);
    // a list of twenty cards is described by its first two
    const seen: Record<string, number> = {};
    for (const kid of el.children) { const k = kid.tagName + kid.className; if ((seen[k] = (seen[k] ?? 0) + 1) <= 2) walk(kid, depth + 1); }
  };
  if (root) walk(root, 0);
  return out.join("\n");
}
