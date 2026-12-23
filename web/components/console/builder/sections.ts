import type { Section } from "@/lib/spec";

export const newId = () => Math.random().toString(36).slice(2, 8);

export const START: Record<string, { about: string; content: object }> = {
  slideshow: { about: "Sliding banners with pictures", content: { items: [{ image: "", headline: "New this week", text: "Say something about it.", ctaLabel: "Shop now", ctaHref: "/products" }, { image: "", headline: "Second slide", text: "", ctaLabel: "", ctaHref: "/products" }] } },
  video: { about: "A YouTube, Vimeo or video file", content: { title: "See it in action", text: "", video: "" } },
  map: { about: "Where to find you", content: { title: "Find us", text: "", address: "" } },
  countdown: { about: "Time left until a sale ends", content: { title: "Offer ends soon", text: "", end: "", ctaLabel: "Shop now", ctaHref: "/products" } },
  divider: { about: "Empty space or a line", content: { size: "m" } },
  hero: { about: "Big banner at the top", content: { headline: "Welcome", subheadline: "", eyebrow: "", ctaLabel: "Shop now", ctaHref: "/products", style: "gradient", image: "" } },
  products: { about: "A list of your products", content: { title: "Our products", subtitle: "", columns: 3, limit: 8, collection: "" } },
  featured: { about: "One product with a buy button", content: { title: "Featured", product: "", image: "" } },
  collections: { about: "Your product groups", content: { title: "Shop by collection", subtitle: "" } },
  features: { about: "Reasons to buy from you", content: { title: "Why us", subtitle: "", items: [{ icon: "star", title: "Quality", text: "Made to last." }, { icon: "truck", title: "Fast delivery", text: "Ships quickly." }, { icon: "shield", title: "Safe payment", text: "Your details are safe." }] } },
  testimonials: { about: "What customers say", content: { title: "What customers say", subtitle: "", items: [{ quote: "Love it.", name: "A customer", role: "" }, { quote: "Will order again.", name: "Another customer", role: "" }] } },
  stats: { about: "Big numbers", content: { title: "", items: [{ value: "10k", label: "Happy customers" }, { value: "4.9", label: "Average rating" }, { value: "48h", label: "To your door" }] } },
  gallery: { about: "Your own photos", content: { title: "Gallery", subtitle: "", items: [{ image: "", caption: "" }, { image: "", caption: "" }, { image: "", caption: "" }] } },
  logos: { about: "Press or partner names", content: { title: "As seen in", items: [{ name: "Brand one", image: "" }, { name: "Brand two", image: "" }, { name: "Brand three", image: "" }] } },
  imagetext: { about: "A picture beside your story", content: { title: "Our story", body: "Tell your customers who you are.", ctaLabel: "", ctaHref: "/products", style: "gradient", image: "" } },
  banner: { about: "A short announcement or offer", content: { text: "Free shipping on orders over $50", ctaLabel: "", ctaHref: "/products", image: "" } },
  faq: { about: "Questions and answers", content: { title: "Questions", items: [{ q: "Question", a: "Answer" }] } },
  text: { about: "Heading and paragraphs", content: { title: "Title", body: "Write something here." } },
  newsletter: { about: "Collect email addresses", content: { title: "Stay in the loop", text: "", buttonLabel: "Subscribe", image: "" } },
  contact: { about: "Your details and a message form", content: { title: "Get in touch", text: "", email: "", phone: "", address: "", hours: "" } },
};
export const make = (type: string, variant: string): Section => ({ ...structuredClone(START[type].content), type, id: newId(), variant, tone: "page" }) as Section;
// the fields a merchant writes, as opposed to how the section looks
const LOOK = new Set(["id", "type", "variant", "tone", "hidden", "card", "show", "anim"]);
// the drawn picture style comes last, and only matters while there is no picture
export const contentOf = (s: Section) => Object.entries(s).filter(([k]) => !LOOK.has(k) && !(k === "style" && s.image)).sort(([a], [b]) => Number(a === "style") - Number(b === "style"));
export const summary = (s: Section) => String(s.headline || s.title || s.text || s.product || s.items?.[0]?.headline || "").slice(0, 40);
export const move = <T,>(list: T[], from: number, to: number) => { const n = [...list]; const [m] = n.splice(from, 1); n.splice(to, 0, m); return n; };
