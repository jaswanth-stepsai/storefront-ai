// Single source of truth for what a design can be made of. The renderer draws these; the editor lists them.
type V = [id: string, label: string];
const v = (s: string): V[] => s.split("|").map((x) => x.split(":") as V);

// Product grids that work for a whole catalog page
const SHOP_LISTS = v("grid:Grid|dense:Dense grid|rows:Rows|table:Price list|masonry:Staggered|bento:Mosaic|leadLeft:Big first item|leadTop:Wide first item|editorial:Alternating features|stagger:Offset grid");

// Site-wide choices (spec.layout)
export const LAYOUTS = {
  header: { label: "Header and menu", variants: v("classic:Logo left|centered:Centered stack|split:Menu, logo, tools|right:Menu on the right|floating:Floating pill|double:Two rows with search|sidebar:Side column|drawer:Slide-out menu|fullscreen:Full screen menu|mega:Big dropdown|overlap:Over the banner|dock:Bottom dock|tabs:Tab bar|search:Search first|boxed:Boxed grid") },
  announcement: { label: "Announcement bar", variants: v("bar:Solid bar|accent:Accent bar|marquee:Scrolling|pill:Floating pill|split:Split ends|gradient:Gradient|outline:Outlined|corner:Corner card|thick:Large|minimal:Quiet line") },
  heading: { label: "Section headings", variants: v("left:Left|center:Centered|split:Title and text apart|underline:Underlined|bar:Side bar|overline:Line above|huge:Oversized|boxed:Boxed label|rule:Line beside|stacked:Ruled block") },
  button: { label: "Buttons", variants: v("solid:Solid|outline:Outline|soft:Soft fill|pill:Pill|brutal:Offset shadow|raised:Raised|underline:Text link|gradient:Gradient|arrow:With arrow|fill:Fill on hover|double:Double border|skew:Slanted|glow:Glow|split:Arrow box|wide:Wide caps") },
  card: { label: "Product cards", variants: v("classic:Image then details|centered:Centered|overlay:Details on image|reveal:Details on hover|framed:Framed|horizontal:Side by side|bare:Image first|polaroid:Photo print|chip:Price chip|action:Button bar|portrait:Tall portrait|circle:Round image|editorial:Title on top|spine:Side title|ticket:Ticket") },
  productPage: { label: "Product page", variants: v("classic:Gallery left|reverse:Gallery right|stacked:Centered column|sticky:Scrolling images|mosaic:Image mosaic|bleed:Full width image|columns:Three columns|rail:Thumbnail rail|carousel:Swipe gallery|halves:Two halves|overlap:Floating panel|compact:Compact|magazine:Title first|details:Wide details|buybar:Pinned buy bar") },
  shop: { label: "Shop page", variants: v("sidebar:Filters left|sidebarRight:Filters right|topbar:Filters on top|drawer:Hidden filters|chips:Filter chips|banner:Banner title|boxed:Boxed filters|centered:Centered|editorial:Large title|split:Title column") },
  productList: { label: "Product grid on shop pages", variants: SHOP_LISTS },
  footer: { label: "Footer", variants: v("columns:Columns|centered:Centered|line:Single line|wordmark:Giant name|split:Signup beside links|card:Floating card|inverse:Dark block|rows:Stacked rows|aside:Name column|signup:Signup on top|grid:Ruled grid") },
  cart: { label: "Cart page", variants: v("split:Items and summary|reverse:Summary first|stacked:Stacked|cards:Item cards|compact:Compact|wide:Wide summary bar|boxed:Boxed|centered:Centered|ruled:Ruled|tiles:Item tiles") },
};
export type LayoutKey = keyof typeof LAYOUTS;

const MEDIA = "wide:Wide|boxed:Boxed|bleed:Edge to edge|framed:Framed|card:Card|aside:Heading left|right:Heading right|arch:Arched|color:Color frame|polaroid:Photo print";

const ITEMS = "grid:Grid|cards:Raised cards|bordered:Ruled grid|list:List|slider:Slider|marquee:Scrolling|bento:Mosaic|zigzag:Zigzag|numbered:Numbered|aside:Heading beside|masonry:Staggered columns|spotlight:One at a time";
export const PRODUCT_LISTS = v("grid:Grid|dense:Dense grid|rows:Rows|table:Price list|slider:Slider|peek:Centered carousel|marquee:Scrolling|masonry:Staggered|bento:Mosaic|leadLeft:Big first item|leadTop:Wide first item|editorial:Alternating features|tabs:Tabs by collection|spotlight:One at a time|stagger:Offset grid");

// Page building blocks (section.type) and their layouts (section.variant)
export const SECTIONS: Record<string, { label: string; variants: V[] }> = {
  slideshow: { label: "Slideshow", variants: v("full:Full width|boxed:Boxed|split:Text beside|reverse:Picture first|card:Card on picture|centered:Centered|bottom:Text at bottom|peek:Next slide peeks|framed:Framed|minimal:Text under picture") },
  video: { label: "Video", variants: v(MEDIA) },
  map: { label: "Map", variants: v(MEDIA) },
  countdown: { label: "Countdown", variants: v("boxes:Boxes|plain:Numbers only|circles:Circles|strip:Strip|card:Card|inline:One line|huge:Giant|color:Color block|outline:Outlined|split:Text beside") },
  divider: { label: "Space or line", variants: v("blank:Empty space|line:Line|dashed:Dashed|dotted:Dotted|double:Double|short:Short line|thick:Thick line|dots:Three dots|wave:Wave|fade:Fading line") },
  hero: { label: "Main banner", variants: v("centered:Centered|split:Text and image|reverse:Image and text|overlay:Text on image|bleed:Full screen|below:Image below|collage:Product collage|huge:Giant headline|card:Card on image|halves:Color half|corner:Bottom corner|framed:Framed|ribbon:Product ribbon|arch:Arched image") },
  products: { label: "Products", variants: PRODUCT_LISTS },
  featured: { label: "Featured product", variants: v("split:Image and details|reverse:Details and image|stacked:Stacked|card:Card|wide:Wide image|halves:Color half|compact:Compact|arch:Arched image|framed:Framed|minimal:Quiet|bleed:Edge to edge") },
  collections: { label: "Collections", variants: v(ITEMS) },
  features: { label: "Highlights", variants: v(ITEMS) },
  testimonials: { label: "Reviews", variants: v(ITEMS) },
  stats: { label: "Numbers", variants: v(ITEMS) },
  gallery: { label: "Photo gallery", variants: v(ITEMS) },
  logos: { label: "Brand names", variants: v(ITEMS) },
  imagetext: { label: "Image and text", variants: v("left:Image left|right:Image right|overlap:Overlapping card|stacked:Image on top|wide:Wide image|narrow:Small image|bleed:Edge to edge|columns:Text in columns|arch:Arched image|frame:Offset frame") },
  banner: { label: "Banner", variants: v("strip:Strip|center:Centered|split:Text and button apart|card:Card|huge:Giant text|marquee:Scrolling|outline:Outlined|gradient:Gradient|corner:Ticket|image:Over image") },
  newsletter: { label: "Newsletter signup", variants: v("box:Color box|inline:One line|split:Two columns|card:Card|bleed:Full width|minimal:Quiet|huge:Giant title|side:Side panel|outline:Outlined|image:Over image") },
  faq: { label: "Questions", variants: v("accordion:Accordion|columns:Two columns|open:All open|aside:Heading beside|numbered:Numbered|boxed:Boxed|tiles:Tiles|timeline:Timeline|large:Large|compact:Compact") },
  text: { label: "Text", variants: v("plain:Column|center:Centered|columns:Two columns|lead:Big intro|aside:Heading beside|card:Card|wide:Wide|quote:Quote|dropcap:Drop cap|ruled:Ruled") },
  contact: { label: "Contact details", variants: v("split:Details and form|reverse:Form and details|stacked:Stacked|card:Form card|panel:Color panel|tiles:Detail tiles|centered:Centered|aside:Narrow column|boxed:Boxed|huge:Giant title") },
};

export const TONES = ["page", "surface", "primary", "accent", "inverse"] as const;
export const FONTS = ["system", "serif", "mono", "Inter", "Manrope", "DM Sans", "Space Grotesk", "Sora", "Outfit", "Work Sans", "Nunito", "Poppins", "Archivo", "Syne", "Bebas Neue", "Playfair Display", "Fraunces", "Cormorant Garamond", "DM Serif Display", "Libre Baskerville", "Lora", "Space Mono", "Caveat"] as const;
export const SCALES = {
  radius: ["none", "sm", "md", "lg", "full"], shadow: ["none", "soft", "medium", "hard", "float"],
  border: ["none", "thin", "medium", "thick"], density: ["compact", "normal", "airy"], width: ["narrow", "normal", "wide", "full"], size: ["small", "normal", "large", "huge"],
} as const;

export const STYLE_TARGETS: Record<string, { label: string; parts: V[] }> = {
  page: { label: "Whole site", parts: [] },
  announcement: { label: "Announcement bar", parts: [] },
  shop: { label: "Shop page", parts: [] },
  cart: { label: "Cart page", parts: [] },
  header: { label: "Header", parts: v("logo:Logo|menu:Menu|tools:Icons and cart") },
  footer: { label: "Footer", parts: v("logo:Logo|title:Column titles|links:Links") },
  button: { label: "All buttons", parts: [] },
  heading: { label: "All section headings", parts: v("title:Title|text:Text under title") },
  productCard: { label: "All product cards", parts: v("media:Image|title:Name|price:Price|tag:Collection|badge:Badge|cta:Button") },
  productList: { label: "All product lists", parts: [] },
  productPage: { label: "Product page", parts: v("media:Images|title:Name|price:Price|desc:Description|more:Details") },
  input: { label: "All form fields", parts: [] },
};

type Preset = {
  id: string; label: string; mood: string;
  theme: { primary: string; accent: string; background: string; text: string; headingFont: string; bodyFont: string; radius: string; shadow: string; border: string; density: string; size: string };
  pools: Partial<Record<LayoutKey | "hero" | "products", string[]>>;
};
const p = (id: string, label: string, mood: string, colors: string, fonts: string, shape: string, pools: Record<string, string>): Preset => {
  const [primary, accent, background, text] = colors.split(" ");
  const [headingFont, bodyFont] = fonts.split("/");
  const [radius, shadow, border, density, size] = shape.split(" ");
  return { id, label, mood, theme: { primary, accent, background, text, headingFont, bodyFont, radius, shadow, border, density, size }, pools: Object.fromEntries(Object.entries(pools).map(([k, s]) => [k, s.split(" ")])) };
};
// Art directions: a matched palette, type and shape, plus the layouts that suit it.
export const PRESETS: Preset[] = [
  p("editorial", "Editorial", "magazine, fashion, considered", "#1c1917 #b45309 #faf7f2 #1c1917", "Fraunces/Inter", "none none thin airy large", { header: "centered split double", hero: "huge split framed", products: "editorial leadLeft stagger", card: "editorial bare portrait", button: "underline outline wide", heading: "rule split overline", productPage: "magazine sticky stacked", footer: "wordmark rows grid" }),
  p("brutal", "Brutalist", "loud streetwear, bold, youth", "#111111 #ff4d00 #f4f1e8 #111111", "Archivo/Space Mono", "none hard thick normal huge", { header: "boxed tabs classic", hero: "huge halves ribbon", products: "dense table marquee", card: "framed ticket action", button: "brutal fill split", heading: "boxed huge bar", productPage: "halves mosaic compact", footer: "grid inverse wordmark" }),
  p("luxe", "Luxe dark", "jewellery, watches, premium evening", "#d4af6a #f3e5c0 #0f0e0c #ece7dd", "Cormorant Garamond/Manrope", "none float thin airy large", { header: "split overlap fullscreen", hero: "bleed overlay arch", products: "peek spotlight slider", card: "reveal centered bare", button: "outline double wide", heading: "center overline stacked", productPage: "bleed halves stacked", footer: "centered wordmark line" }),
  p("playful", "Playful", "kids, snacks, gifts, cheerful", "#7c3aed #fbbf24 #fffbf5 #2a1a4a", "Poppins/Nunito", "full soft none normal large", { header: "floating dock classic", hero: "collage card arch", products: "bento slider stagger", card: "circle polaroid chip", button: "pill raised skew", heading: "center boxed underline", productPage: "classic overlap carousel", footer: "card signup centered" }),
  p("tech", "Tech", "electronics, gadgets, precise", "#2563eb #06b6d4 #ffffff #0b1220", "Space Grotesk/Inter", "md soft thin compact normal", { header: "search mega right", hero: "split corner below", products: "dense grid table", card: "framed action chip", button: "solid glow arrow", heading: "left split rule", productPage: "columns rail details", footer: "columns split inverse" }),
  p("organic", "Organic", "natural food, wellness, plants", "#3f6212 #d97706 #f7f5ec #23301a", "Lora/Work Sans", "lg soft none airy normal", { header: "centered floating classic", hero: "arch reverse framed", products: "grid masonry leadTop", card: "centered classic portrait", button: "soft pill solid", heading: "center overline stacked", productPage: "reverse sticky overlap", footer: "rows centered card" }),
  p("minimal", "Minimal", "calm, design objects, restraint", "#18181b #a1a1aa #ffffff #18181b", "Manrope/Manrope", "sm none thin airy normal", { header: "classic right drawer", hero: "centered below split", products: "grid rows leadLeft", card: "classic bare centered", button: "solid underline outline", heading: "left split rule", productPage: "classic compact sticky", footer: "line columns aside" }),
  p("retro", "Retro", "vintage, records, coffee", "#c2410c #0f766e #fdf3e1 #3b2314", "DM Serif Display/DM Sans", "md hard medium normal large", { header: "double boxed centered", hero: "ribbon card halves", products: "slider bento rows", card: "ticket polaroid framed", button: "brutal double raised", heading: "stacked bar boxed", productPage: "mosaic magazine classic", footer: "inverse grid signup" }),
  p("sport", "Sport", "fitness, outdoor, energy", "#dc2626 #facc15 #0c0c0e #f4f4f5", "Bebas Neue/Archivo", "sm medium medium compact huge", { header: "tabs overlap search", hero: "bleed huge corner", products: "peek dense leadTop", card: "overlay spine action", button: "skew split fill", heading: "huge bar left", productPage: "buybar bleed carousel", footer: "inverse wordmark columns" }),
  p("pastel", "Pastel", "beauty, skincare, soft", "#be5a78 #9db4a0 #fdf6f7 #3d2830", "Playfair Display/DM Sans", "lg float none airy normal", { header: "floating split centered", hero: "arch card reverse", products: "stagger peek spotlight", card: "centered reveal circle", button: "pill soft gradient", heading: "center overline underline", productPage: "stacked overlap reverse", footer: "card centered rows" }),
  p("swiss", "Swiss", "architecture, stationery, grid logic", "#e11d48 #111111 #ffffff #111111", "Inter/Inter", "none none medium normal huge", { header: "boxed right sidebar", hero: "huge corner below", products: "table editorial dense", card: "editorial spine horizontal", button: "arrow split outline", heading: "split rule overline", productPage: "columns details magazine", footer: "grid aside columns" }),
  p("neon", "Neon", "gaming, nightlife, futuristic", "#a3e635 #e879f9 #09090f #e7e7f5", "Syne/Space Grotesk", "md float thin normal large", { header: "floating dock fullscreen", hero: "overlay collage ribbon", products: "marquee bento slider", card: "overlay chip reveal", button: "glow gradient arrow", heading: "huge boxed bar", productPage: "halves carousel buybar", footer: "wordmark card inverse" }),
  p("warmcraft", "Craft", "handmade, ceramics, home", "#8a4b2f #c9a227 #f6efe6 #33231a", "Libre Baskerville/Work Sans", "sm soft thin airy normal", { header: "sidebar centered classic", hero: "framed split arch", products: "masonry leadLeft rows", card: "polaroid portrait classic", button: "outline solid double", heading: "stacked rule center", productPage: "sticky rail classic", footer: "rows aside centered" }),
  p("market", "Marketplace", "grocery, pharmacy, many products", "#047857 #f59e0b #ffffff #12261f", "DM Sans/DM Sans", "md soft thin compact small", { header: "search double mega", hero: "split corner collage", products: "dense table tabs", card: "action horizontal framed", button: "solid pill raised", heading: "left split bar", productPage: "compact columns buybar", footer: "columns split signup" }),
  p("studio", "Studio", "art prints, portfolio, gallery", "#1d4ed8 #f43f5e #eceae6 #14141a", "Syne/Manrope", "none medium none airy large", { header: "drawer sidebar fullscreen", hero: "collage huge framed", products: "masonry editorial spotlight", card: "bare editorial reveal", button: "underline fill arrow", heading: "huge split rule", productPage: "mosaic bleed magazine", footer: "aside wordmark line" }),
  p("handwritten", "Sunny", "bakery, florist, local shop", "#db2777 #16a34a #fffdf7 #2b2118", "Caveat/Nunito", "lg soft thin normal huge", { header: "centered floating tabs", hero: "card ribbon reverse", products: "slider grid stagger", card: "polaroid circle ticket", button: "pill raised soft", heading: "center underline boxed", productPage: "classic stacked overlap", footer: "signup card centered" }),
];

export const pick = <T,>(list: T[], rand: () => number = Math.random) => list[Math.floor(rand() * list.length)];

// A layout for one component: usually one that suits the art direction, sometimes anything, so designs keep surprising.
export function pickVariant(preset: Preset | undefined, key: string, variants: V[], rand: () => number = Math.random): string {
  const pool = (preset?.pools[key as LayoutKey] ?? (key === "productList" ? ["grid", "dense", "rows", "stagger"] : undefined))?.filter((id) => variants.some((x) => x[0] === id));
  return pool?.length && rand() < 0.75 ? pick(pool, rand) : pick(variants, rand)[0];
}
export const presetById = (id?: string) => PRESETS.find((x) => x.id === id);
