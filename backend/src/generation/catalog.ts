// Single source of truth for what a design can be made of. The renderer draws these; the editor lists them.
type V = [id: string, label: string];
const v = (s: string): V[] => s.split("|").map((x) => x.split(":") as V);

// Product grids that work for a whole catalog page
const SHOP_LISTS = v("grid:Grid|dense:Dense grid|rows:Rows|table:Price list|masonry:Staggered|bento:Mosaic|leadLeft:Big first item|leadTop:Wide first item|editorial:Alternating features|stagger:Offset grid|duo:Two big columns|frame:Ruled grid|mixed:Big and small rows|strip:Compact rows");

// Site-wide choices (spec.layout)
export const LAYOUTS = {
  header: { label: "Header and menu", variants: v("classic:Logo left|centered:Centered stack|split:Menu, logo, tools|right:Menu on the right|floating:Floating pill|double:Two rows with search|sidebar:Side column|drawer:Slide-out menu|fullscreen:Full screen menu|mega:Big dropdown|overlap:Over the banner|dock:Bottom dock|tabs:Tab bar|search:Search first|boxed:Boxed grid") },
  announcement: { label: "Announcement bar", variants: v("bar:Solid bar|accent:Accent bar|marquee:Scrolling|pill:Floating pill|split:Split ends|gradient:Gradient|outline:Outlined|corner:Corner card|thick:Large|minimal:Quiet line") },
  heading: { label: "Section headings", variants: v("left:Left|center:Centered|split:Title and text apart|underline:Underlined|bar:Side bar|overline:Line above|huge:Oversized|boxed:Boxed label|rule:Line beside|stacked:Ruled block|dot:Dot before|caps:Spaced capitals|gradient:Gradient text|marker:Marker highlight") },
  button: { label: "Buttons", variants: v("solid:Solid|outline:Outline|soft:Soft fill|pill:Pill|brutal:Offset shadow|raised:Raised|underline:Text link|gradient:Gradient|arrow:With arrow|fill:Fill on hover|double:Double border|skew:Slanted|glow:Glow|split:Arrow box|wide:Wide caps|small:Small|block:Big block|quiet:Quiet|shine:Shine on hover|leaf:Leaf corners") },
  card: { label: "Product cards", variants: v("classic:Image then details|centered:Centered|overlay:Details on image|reveal:Details on hover|framed:Framed|horizontal:Side by side|bare:Image first|polaroid:Photo print|chip:Price chip|action:Button bar|portrait:Tall portrait|circle:Round image|editorial:Title on top|spine:Side title|ticket:Ticket|lifted:Lifted card|tint:Tinted card|footer:Color footer|label:Label on image|inset:Inset image") },
  productPage: { label: "Product page", variants: v("classic:Gallery left|reverse:Gallery right|stacked:Centered column|sticky:Scrolling images|mosaic:Image mosaic|bleed:Full width image|columns:Three columns|rail:Thumbnail rail|carousel:Swipe gallery|halves:Two halves|overlap:Floating panel|compact:Compact|magazine:Title first|details:Wide details|buybar:Pinned buy bar") },
  shop: { label: "Shop page", variants: v("sidebar:Filters left|sidebarRight:Filters right|topbar:Filters on top|drawer:Hidden filters|chips:Filter chips|banner:Banner title|boxed:Boxed filters|centered:Centered|editorial:Large title|split:Title column") },
  productList: { label: "Product grid on shop pages", variants: SHOP_LISTS },
  footer: { label: "Footer", variants: v("columns:Columns|centered:Centered|line:Single line|wordmark:Giant name|split:Signup beside links|card:Floating card|inverse:Dark block|rows:Stacked rows|aside:Name column|signup:Signup on top|grid:Ruled grid") },
  cart: { label: "Cart page", variants: v("split:Items and summary|reverse:Summary first|stacked:Stacked|cards:Item cards|compact:Compact|wide:Wide summary bar|boxed:Boxed|centered:Centered|ruled:Ruled|tiles:Item tiles") },
};
export type LayoutKey = keyof typeof LAYOUTS;

const MEDIA = "wide:Wide|boxed:Boxed|bleed:Edge to edge|framed:Framed|card:Card|aside:Heading left|right:Heading right|arch:Arched|color:Color frame|polaroid:Photo print";

const ITEMS = "grid:Grid|cards:Raised cards|bordered:Ruled grid|list:List|slider:Slider|marquee:Scrolling|bento:Mosaic|zigzag:Zigzag|numbered:Numbered|aside:Heading beside|masonry:Staggered columns|spotlight:One at a time|two:Two columns|center:Centered|strip:One row|tinted:Tinted cards";
export const PRODUCT_LISTS = v("grid:Grid|dense:Dense grid|rows:Rows|table:Price list|slider:Slider|peek:Centered carousel|marquee:Scrolling|masonry:Staggered|bento:Mosaic|leadLeft:Big first item|leadTop:Wide first item|editorial:Alternating features|tabs:Tabs by collection|spotlight:One at a time|stagger:Offset grid|duo:Two big columns|frame:Ruled grid|mixed:Big and small rows|strip:Compact rows");

// Page building blocks (section.type) and their layouts (section.variant)
export const SECTIONS: Record<string, { label: string; variants: V[] }> = {
  slideshow: { label: "Slideshow", variants: v("full:Full width|boxed:Boxed|split:Text beside|reverse:Picture first|card:Card on picture|centered:Centered|bottom:Text at bottom|peek:Next slide peeks|framed:Framed|minimal:Text under picture") },
  video: { label: "Video", variants: v(MEDIA) },
  map: { label: "Map", variants: v(MEDIA) },
  countdown: { label: "Countdown", variants: v("boxes:Boxes|plain:Numbers only|circles:Circles|strip:Strip|card:Card|inline:One line|huge:Giant|color:Color block|outline:Outlined|split:Text beside") },
  divider: { label: "Space or line", variants: v("blank:Empty space|line:Line|dashed:Dashed|dotted:Dotted|double:Double|short:Short line|thick:Thick line|dots:Three dots|wave:Wave|fade:Fading line") },
  hero: { label: "Main banner", variants: v("centered:Centered|split:Text and image|reverse:Image and text|overlay:Text on image|bleed:Full screen|below:Image below|collage:Product collage|huge:Giant headline|card:Card on image|halves:Color half|corner:Bottom corner|framed:Framed|ribbon:Product ribbon|arch:Arched image|circle:Round image|slant:Slanted image|words:Words only|stage:Image on top|poster:Tall poster|panel:Color panel") },
  products: { label: "Products", variants: PRODUCT_LISTS },
  featured: { label: "Featured product", variants: v("split:Image and details|reverse:Details and image|stacked:Stacked|card:Card|wide:Wide image|halves:Color half|compact:Compact|arch:Arched image|framed:Framed|minimal:Quiet|bleed:Edge to edge") },
  collections: { label: "Collections", variants: v(ITEMS) },
  features: { label: "Highlights", variants: v(ITEMS) },
  testimonials: { label: "Reviews", variants: v(ITEMS) },
  stats: { label: "Numbers", variants: v(ITEMS) },
  gallery: { label: "Photo gallery", variants: v(ITEMS) },
  logos: { label: "Brand names", variants: v(ITEMS) },
  imagetext: { label: "Image and text", variants: v("left:Image left|right:Image right|overlap:Overlapping card|stacked:Image on top|wide:Wide image|narrow:Small image|bleed:Edge to edge|columns:Text in columns|arch:Arched image|frame:Offset frame|circle:Round image|tilt:Tilted photo|panel:Color panel|tall:Tall image") },
  banner: { label: "Banner", variants: v("strip:Strip|center:Centered|split:Text and button apart|card:Card|huge:Giant text|marquee:Scrolling|outline:Outlined|gradient:Gradient|corner:Ticket|image:Over image|pill:Rounded pill|stripes:Striped edge|tint:Soft tint") },
  newsletter: { label: "Newsletter signup", variants: v("box:Color box|inline:One line|split:Two columns|card:Card|bleed:Full width|minimal:Quiet|huge:Giant title|side:Side panel|outline:Outlined|image:Over image|pill:Rounded pill|gradient:Gradient") },
  faq: { label: "Questions", variants: v("accordion:Accordion|columns:Two columns|open:All open|aside:Heading beside|numbered:Numbered|boxed:Boxed|tiles:Tiles|timeline:Timeline|large:Large|compact:Compact|cards:Raised cards|chat:Chat bubbles") },
  text: { label: "Text", variants: v("plain:Column|center:Centered|columns:Two columns|lead:Big intro|aside:Heading beside|card:Card|wide:Wide|quote:Quote|dropcap:Drop cap|ruled:Ruled") },
  contact: { label: "Contact details", variants: v("split:Details and form|reverse:Form and details|stacked:Stacked|card:Form card|panel:Color panel|tiles:Detail tiles|centered:Centered|aside:Narrow column|boxed:Boxed|huge:Giant title") },
  steps: { label: "Steps", variants: v(ITEMS) },
  timeline: { label: "Timeline", variants: v("line:Line|alternate:Both sides|cards:Cards|sideways:Sideways|numbered:Big dates|compact:Compact|boxed:Boxed|large:Large|aside:Heading beside|ruled:Ruled") },
  team: { label: "Team", variants: v(ITEMS) },
  pricing: { label: "Plans and packages", variants: v("cards:Cards|joined:Joined|list:Rows|minimal:Quiet|bordered:Outlined|tinted:Tinted|color:Color best plan|compact:Compact|wide:Two wide|center:Centered") },
  table: { label: "Table", variants: v("plain:Plain|striped:Striped|boxed:Boxed|ruled:Ruled|card:Card|compact:Compact|color:Color header|center:Centered|aside:Heading beside|large:Large") },
  tabs: { label: "Tabs", variants: v("top:Tabs on top|side:Tabs at side|pills:Pills|boxed:Boxed|right:Tabs at right|center:Centered|picture:Big picture|card:Card|bottom:Tabs below|large:Large tabs") },
  beforeafter: { label: "Before and after", variants: v(MEDIA) },
  ticker: { label: "Moving text", variants: v("bar:Color bar|plain:Plain|outline:Outlined letters|accent:Accent bar|huge:Giant|small:Small|reverse:Other way|tilt:Tilted|double:Two rows|ruled:Ruled") },
  quote: { label: "Big quote", variants: v("center:Centered|left:Left|picture:With picture|card:Card|huge:Giant|marks:Big quote marks|bar:Side bar|color:Color block|split:Name apart|boxed:Boxed") },
  lookbook: { label: "Shop the look", variants: v("left:Picture left|right:Picture right|wide:Wide picture|below:Products below|bleed:Edge to edge|card:Card|tall:Tall picture|framed:Framed|panel:Color panel|overlap:Overlapping") },
  promos: { label: "Offer tiles", variants: v(ITEMS) },
  locations: { label: "Our shops", variants: v(ITEMS) },
};

// What a new section starts with. The AI, the templates and the editor all begin from here.
const items = (...list: object[]) => ({ items: list });
export const START: Record<string, { about: string; content: Record<string, unknown> }> = {
  slideshow: { about: "Sliding banners with pictures", content: items({ image: "", headline: "New this week", text: "Say something about it.", ctaLabel: "Shop now", ctaHref: "/products" }, { image: "", headline: "Second slide", text: "", ctaLabel: "", ctaHref: "/products" }) },
  video: { about: "A YouTube, Vimeo or video file", content: { title: "See it in action", text: "", video: "" } },
  map: { about: "Where to find you", content: { title: "Find us", text: "", address: "" } },
  countdown: { about: "Time left until a sale ends", content: { title: "Offer ends soon", text: "", end: "", ctaLabel: "Shop now", ctaHref: "/products" } },
  divider: { about: "Empty space or a line", content: { size: "m" } },
  hero: { about: "Big banner at the top", content: { headline: "Welcome", ctaLabel: "Shop now" } },
  products: { about: "A list of your products", content: { title: "Our products", columns: 3, limit: 8 } },
  featured: { about: "One product with a buy button", content: { title: "Featured" } },
  collections: { about: "Your product groups", content: { title: "Shop by collection" } },
  features: { about: "Reasons to buy from you", content: { title: "Why us", ...items({ icon: "star", title: "Quality", text: "Made to last." }, { icon: "truck", title: "Fast delivery", text: "Ships quickly." }, { icon: "shield", title: "Safe payment", text: "Your details are safe." }) } },
  testimonials: { about: "What customers say", content: { title: "What customers say", ...items({ quote: "Add a real customer review here.", name: "Customer name", role: "" }, { quote: "Add another review here.", name: "Customer name", role: "" }) } },
  stats: { about: "Big numbers", content: items({ value: "100+", label: "Edit this number" }, { value: "24h", label: "Edit this number" }, { value: "4", label: "Edit this number" }) },
  gallery: { about: "Your own photos", content: { title: "Gallery", ...items({ image: "", caption: "" }, { image: "", caption: "" }, { image: "", caption: "" }) } },
  logos: { about: "Press or partner names", content: { title: "Our partners", ...items({ name: "Brand one", image: "" }, { name: "Brand two", image: "" }, { name: "Brand three", image: "" }) } },
  imagetext: { about: "A picture beside your story", content: { title: "Our story", body: "Tell your customers who you are." } },
  banner: { about: "A short announcement or offer", content: { text: "Tell shoppers about an offer" } },
  faq: { about: "Questions and answers", content: { title: "Questions", ...items({ q: "How long does delivery take?", a: "Write your answer." }) } },
  text: { about: "Heading and paragraphs", content: { title: "Title", body: "Write something here." } },
  newsletter: { about: "Collect email addresses", content: { title: "Stay in the loop", buttonLabel: "Subscribe" } },
  contact: { about: "Your details and a message form", content: { title: "Get in touch" } },
  steps: { about: "How it works, in order", content: { title: "How it works", ...items({ icon: "bag", title: "Choose", text: "Pick what you like." }, { icon: "box", title: "We pack", text: "Packed with care." }, { icon: "truck", title: "Delivered", text: "Straight to your door." }) } },
  timeline: { about: "Your history, year by year", content: { title: "Our journey", ...items({ date: "Year one", title: "The start", text: "How it began." }, { date: "Today", title: "Where we are", text: "What you do now." }) } },
  team: { about: "The people behind the shop", content: { title: "Meet the team", ...items({ image: "", name: "Name", role: "Role", text: "" }, { image: "", name: "Name", role: "Role", text: "" }, { image: "", name: "Name", role: "Role", text: "" }) } },
  pricing: { about: "Packages, subscriptions or services", content: { title: "Choose a plan", ...items({ name: "Basic", price: "$10", note: "a month", list: "First benefit\nSecond benefit", ctaLabel: "Choose", ctaHref: "/products", best: false }, { name: "Plus", price: "$20", note: "a month", list: "Everything in Basic\nOne more benefit", ctaLabel: "Choose", ctaHref: "/products", best: true }) } },
  table: { about: "Size charts, details or a comparison", content: { title: "Size guide", rows: "Size | Chest | Length\nS | 36 | 27\nM | 38 | 28\nL | 40 | 29" } },
  tabs: { about: "Several texts in one place", content: { title: "Good to know", ...items({ title: "Materials", text: "What it is made of.", image: "" }, { title: "Care", text: "How to look after it.", image: "" }) } },
  beforeafter: { about: "Two pictures with a slider", content: { title: "See the difference", beforeLabel: "Before", afterLabel: "After" } },
  ticker: { about: "Words that scroll across the page", content: items({ text: "Made with care" }, { text: "Small batches" }, { text: "Ships fast" }) },
  quote: { about: "One big statement", content: { text: "Write one sentence you want people to remember.", name: "", role: "" } },
  lookbook: { about: "A picture and the products in it", content: { title: "Shop the look", ...items({ product: "" }, { product: "" }, { product: "" }) } },
  promos: { about: "Picture tiles that link anywhere", content: items({ image: "", title: "New in", text: "", ctaLabel: "Shop now", ctaHref: "/products" }, { image: "", title: "Gifts", text: "", ctaLabel: "See gifts", ctaHref: "/products" }, { image: "", title: "Collections", text: "", ctaLabel: "Explore", ctaHref: "/collections" }) },
  locations: { about: "Addresses and opening hours", content: { title: "Visit us", ...items({ name: "Main shop", address: "", hours: "", phone: "" }) } },
};

export const ICONS = ["truck", "shield", "heart", "star", "refresh", "leaf", "gift", "clock", "bag", "box", "card", "check", "sparkle", "sun", "moon", "drop", "flame", "bolt", "globe", "pin", "phone", "mail", "chat", "lock", "tag", "percent", "medal", "coffee", "home", "camera", "music", "scissors", "smile", "users", "calendar", "wrench"] as const;

export const TONES = ["page", "surface", "primary", "accent", "inverse", "soft", "blush", "gradient"] as const;
export const FONTS = ["system", "serif", "mono", "Inter", "Manrope", "DM Sans", "Space Grotesk", "Sora", "Outfit", "Work Sans", "Nunito", "Poppins", "Archivo", "Syne", "Bebas Neue", "Playfair Display", "Fraunces", "Cormorant Garamond", "DM Serif Display", "Libre Baskerville", "Lora", "Space Mono", "Caveat",
  "Plus Jakarta Sans", "Figtree", "Urbanist", "Montserrat", "Raleway", "Rubik", "Karla", "Josefin Sans", "Lexend", "Quicksand", "Comfortaa", "Fredoka", "Oswald", "Barlow Condensed", "Anton", "Unbounded", "Orbitron", "Righteous", "Bricolage Grotesque", "Instrument Sans", "IBM Plex Sans",
  "Instrument Serif", "EB Garamond", "Crimson Pro", "Bodoni Moda", "Cinzel", "Marcellus", "Italiana", "Tenor Sans", "Newsreader", "Spectral", "Gloock", "Young Serif", "Abril Fatface", "Zilla Slab", "Roboto Slab", "JetBrains Mono", "IBM Plex Mono", "Pacifico", "Dancing Script"] as const;
export const SCALES = {
  radius: ["none", "sm", "md", "lg", "full"], shadow: ["none", "soft", "medium", "hard", "float"],
  border: ["none", "thin", "medium", "thick"], density: ["compact", "normal", "airy"], width: ["narrow", "normal", "wide", "full"], size: ["small", "normal", "large", "huge"],
  weight: ["bold", "light", "normal", "heavy"], letters: ["normal", "tight", "wide"], capitals: ["none", "all"],
  texture: ["none", "dots", "grid", "lines", "diagonal", "paper", "glow"], pictures: ["natural", "mono", "warm", "vivid", "soft", "faded"], motion: ["normal", "still", "lively"],
} as const;

// Small switches per component (spec.options). The first choice is the default. Each becomes "key-choice" on the page.
export const OPTIONS: Record<string, { key: string; label: string; choices: V[] }[]> = {
  header: [
    { key: "headerScroll", label: "Scrolling", choices: v("stay:Stays on top|leave:Scrolls away") }, { key: "headerSize", label: "Height", choices: v("normal:Normal|slim:Slim|tall:Tall") },
    { key: "headerLine", label: "Line below", choices: v("show:Show|hide:Hide") }, { key: "headerSearch", label: "Search", choices: v("show:Show|hide:Hide") }, { key: "headerAccount", label: "Log in link", choices: v("show:Show|hide:Hide") },
  ],
  card: [
    { key: "cardRatio", label: "Picture shape", choices: v("auto:Layout decides|square:Square|portrait:Portrait|tall:Tall|wide:Wide") }, { key: "cardFit", label: "Picture fit", choices: v("fill:Fill|whole:Whole product") },
    { key: "cardHover", label: "On mouse over", choices: v("zoom:Zoom|none:Nothing|lift:Lift|dim:Dim") }, { key: "cardAlign", label: "Text", choices: v("auto:Layout decides|left:Left|center:Center") },
    { key: "cardTag", label: "Collection", choices: v("show:Show|hide:Hide") }, { key: "cardPrice", label: "Price", choices: v("show:Show|hide:Hide") }, { key: "cardText", label: "Description", choices: v("auto:Layout decides|show:Show|hide:Hide") }, { key: "cardNew", label: "New badge", choices: v("off:Off|on:First 30 days") },
  ],
  productList: [{ key: "listGap", label: "Gap", choices: v("normal:Normal|none:None|small:Small|large:Large") }, { key: "listPhone", label: "On phones", choices: v("auto:Layout decides|one:One wide|two:Two") }],
  productPage: [
    { key: "pageCrumbs", label: "Path on top", choices: v("show:Show|hide:Hide") }, { key: "pageTag", label: "Collection", choices: v("show:Show|hide:Hide") }, { key: "pageQty", label: "Quantity", choices: v("show:Show|hide:Hide") },
    { key: "pageMore", label: "Details", choices: v("show:Show|hide:Hide") }, { key: "pageRelated", label: "Similar products", choices: v("show:Show|hide:Hide") },
  ],
  button: [{ key: "buttonSize", label: "Size", choices: v("normal:Normal|small:Small|large:Large") }, { key: "buttonShape", label: "Corners", choices: v("auto:Layout decides|square:Square|round:Round|pill:Pill") }, { key: "buttonCase", label: "Capitals", choices: v("auto:Layout decides|all:AA|none:Aa") }],
  heading: [{ key: "headingMore", label: "Link to all", choices: v("show:Show|hide:Hide") }, { key: "headingText", label: "Text below", choices: v("show:Show|hide:Hide") }],
  footer: [{ key: "footerSignup", label: "Signup form", choices: v("auto:Layout decides|show:Show|hide:Hide") }, { key: "footerSocial", label: "Social links", choices: v("show:Show|hide:Hide") }, { key: "footerTone", label: "Color", choices: v("auto:Layout decides|page:Plain|primary:Main|inverse:Dark") }],
  input: [{ key: "inputStyle", label: "Style", choices: v("boxed:Boxed|line:Line below|filled:Filled|round:Rounded") }],
  shop: [{ key: "shopCount", label: "Product count", choices: v("show:Show|hide:Hide") }, { key: "shopSort", label: "Sorting", choices: v("show:Show|hide:Hide") }],
};

// Settings every section has, next to its layout and tone. The empty choice is the default and is not stored.
export const SECTION_OPTIONS = {
  pad: { label: "Space above and below", choices: v(":Normal|none:None|s:Small|l:Large|xl:Extra large") },
  wide: { label: "Width", choices: v(":Normal|narrow:Narrow|wide:Wide|full:Full") },
  align: { label: "Text", choices: v(":Layout decides|left:Left|center:Center|right:Right") },
  height: { label: "Height", choices: v(":Fits content|half:Half screen|screen:Full screen") },
  edge: { label: "Edge shape", choices: v(":Straight|slant:Slanted|curve:Curved|round:Round corners|zigzag:Zigzag|scallop:Scalloped") },
  texture: { label: "Pattern", choices: v(":None|dots:Dots|grid:Grid|lines:Lines|diagonal:Diagonal|glow:Glow") },
  show: { label: "Show on", choices: v(":All|desktop:Computer|mobile:Phone") },
  anim: { label: "Appears", choices: v(":Still|fade:Fade|up:Rise|zoom:Zoom|left:From left|right:From right|blur:Focus|flip:Flip") },
} satisfies Record<string, { label: string; choices: V[] }>;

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
  theme: { primary: string; accent: string; background: string; text: string; headingFont: string; bodyFont: string; radius: string; shadow: string; border: string; density: string; size: string; [more: string]: string };
  pools: Partial<Record<LayoutKey | "hero" | "products", string[]>>;
};
const p = (id: string, label: string, mood: string, colors: string, fonts: string, shape: string, pools: Record<string, string>, more: Record<string, string> = {}): Preset => {
  const [primary, accent, background, text] = colors.split(" ");
  const [headingFont, bodyFont] = fonts.split("/");
  const [radius, shadow, border, density, size] = shape.split(" ");
  return { id, label, mood, theme: { primary, accent, background, text, headingFont, bodyFont, radius, shadow, border, density, size, surface: "", weight: "bold", letters: "normal", capitals: "none", texture: "none", pictures: "natural", motion: "normal", ...more }, pools: Object.fromEntries(Object.entries(pools).map(([k, s]) => [k, s.split(" ")])) };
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
  p("noir", "Noir", "black and white fashion, sharp, photographic", "#ffffff #9ca3af #0a0a0a #f5f5f5", "Bodoni Moda/Inter", "none none thin airy huge", { header: "overlap fullscreen split", hero: "bleed poster huge", products: "duo peek editorial", card: "bare overlay label", button: "outline wide quiet", heading: "caps huge rule", productPage: "bleed halves sticky", footer: "wordmark inverse line" }, { pictures: "mono", letters: "tight" }),
  p("scandi", "Scandi", "furniture, home, light wood, quiet", "#3d4a3e #c8a27a #f8f6f2 #2a2d2a", "Figtree/Figtree", "sm none none airy normal", { header: "classic right split", hero: "split stage words", products: "duo grid leadLeft", card: "tint classic bare", button: "solid quiet leaf", heading: "left split dot", productPage: "sticky classic details", footer: "columns rows line" }, { weight: "normal" }),
  p("velvet", "Velvet", "perfume, wine, evening luxury", "#e3b7a0 #8c2f45 #1d0f16 #f6e9e6", "Gloock/Figtree", "sm float thin airy large", { header: "split centered overlap", hero: "overlay arch poster", products: "spotlight slider duo", card: "label reveal centered", button: "outline shine double", heading: "center gradient overline", productPage: "halves stacked bleed", footer: "centered inverse card" }, { texture: "glow" }),
  p("botanic", "Botanic", "plants, garden, herbal, green", "#14532d #a3b18a #f1f5ec #1a2e1f", "Young Serif/Karla", "lg soft none normal normal", { header: "floating centered classic", hero: "circle arch reverse", products: "grid mixed masonry", card: "tint portrait inset", button: "leaf pill soft", heading: "dot center underline", productPage: "reverse overlap classic", footer: "card rows columns" }),
  p("citrus", "Citrus", "juice, summer, fresh, energetic", "#ea580c #65a30d #fffbea #3b1d08", "Fredoka/Karla", "full soft none normal large", { header: "floating dock classic", hero: "circle panel collage", products: "slider bento mixed", card: "tint circle lifted", button: "pill raised block", heading: "marker center dot", productPage: "overlap classic carousel", footer: "card signup inverse" }, { motion: "lively" }),
  p("ocean", "Ocean", "swim, travel, surf, seafood", "#0e4f6e #f2a65a #f3f9fb #0f2a36", "Urbanist/Urbanist", "lg soft none airy large", { header: "overlap classic floating", hero: "bleed slant stage", products: "peek leadTop grid", card: "lifted overlay classic", button: "pill arrow shine", heading: "left split dot", productPage: "bleed classic rail", footer: "inverse columns split" }),
  p("alpine", "Alpine", "outdoor gear, hiking, technical", "#1f3b2d #e76f1a #eef0ea #16201b", "Barlow Condensed/IBM Plex Sans", "sm none medium normal huge", { header: "tabs classic double", hero: "slant bleed corner", products: "frame dense leadTop", card: "framed label footer", button: "solid split block", heading: "caps bar left", productPage: "columns buybar details", footer: "inverse grid columns" }, { capitals: "all" }),
  p("cyber", "Cyber", "gadgets, crypto, futuristic hardware", "#22d3ee #f472b6 #070b14 #dbeafe", "Orbitron/JetBrains Mono", "none float thin compact normal", { header: "boxed tabs floating", hero: "panel overlay split", products: "frame bento dense", card: "inset chip framed", button: "glow skew shine", heading: "caps gradient boxed", productPage: "columns halves rail", footer: "grid inverse wordmark" }, { texture: "grid" }),
  p("bauhaus", "Bauhaus", "design shop, posters, primary colours", "#d62828 #f4b400 #f7f3e8 #1b1b1b", "Josefin Sans/Josefin Sans", "none none thick normal huge", { header: "boxed classic double", hero: "circle halves panel", products: "frame bento table", card: "framed footer spine", button: "block brutal split", heading: "bar boxed huge", productPage: "halves mosaic columns", footer: "grid inverse aside" }),
  p("heritage", "Heritage", "tailoring, whisky, old and established", "#5b1a1a #b08d57 #f6f1e7 #2b1d14", "Cinzel/EB Garamond", "none none thin airy normal", { header: "centered double split", hero: "framed centered stage", products: "duo editorial rows", card: "centered inset bare", button: "double outline wide", heading: "center stacked overline", productPage: "magazine stacked classic", footer: "centered rows grid" }, { texture: "paper", letters: "wide" }),
  p("candy", "Candy", "sweets, party, children, pink", "#db2777 #7c3aed #fff1f8 #4a1035", "Righteous/Quicksand", "full hard none normal large", { header: "dock floating classic", hero: "panel circle card", products: "slider mixed bento", card: "circle tint footer", button: "raised pill block", heading: "marker gradient center", productPage: "overlap carousel classic", footer: "card signup inverse" }, { texture: "dots", motion: "lively" }),
  p("clinic", "Clinic", "supplements, medical, trust, clean", "#0f766e #0ea5e9 #ffffff #0f2f2e", "Plus Jakarta Sans/Plus Jakarta Sans", "lg soft thin normal normal", { header: "classic search right", hero: "split panel below", products: "grid tabs dense", card: "lifted action tint", button: "solid pill arrow", heading: "left center split", productPage: "details columns classic", footer: "columns split signup" }),
  p("roastery", "Roastery", "coffee, bakery, brewery, dark and warm", "#e0a458 #c8553d #1f1511 #f5e9da", "Bricolage Grotesque/Karla", "md medium none normal huge", { header: "classic split overlap", hero: "poster halves overlay", products: "mixed rows slider", card: "footer polaroid label", button: "block solid raised", heading: "huge marker left", productPage: "halves overlap sticky", footer: "wordmark inverse columns" }),
  p("atelier", "Atelier", "couture, bridal, delicate", "#6b5b53 #d8b4a0 #fbf8f5 #3a322e", "Italiana/Raleway", "none none thin airy huge", { header: "centered fullscreen split", hero: "arch stage words", products: "editorial duo stagger", card: "bare centered portrait", button: "quiet underline outline", heading: "center caps rule", productPage: "sticky stacked magazine", footer: "centered line wordmark" }, { weight: "light", pictures: "soft" }),
  p("arcade", "Arcade", "games, toys, collectibles, pixel fun", "#facc15 #22c55e #1e1b4b #eef2ff", "Righteous/Rubik", "sm hard medium compact large", { header: "tabs boxed classic", hero: "ribbon panel halves", products: "bento frame marquee", card: "ticket framed footer", button: "brutal raised skew", heading: "boxed marker bar", productPage: "mosaic buybar columns", footer: "inverse card grid" }, { texture: "dots" }),
  p("press", "Press", "books, magazines, newspaper", "#111111 #b91c1c #f5f2ea #161616", "Newsreader/Spectral", "none none thin normal huge", { header: "centered double boxed", hero: "words framed below", products: "table editorial rows", card: "editorial horizontal bare", button: "underline outline solid", heading: "stacked rule overline", productPage: "magazine columns compact", footer: "grid rows columns" }, { texture: "paper", weight: "normal" }),
  p("lavender", "Lavender", "wellness, sleep, candles, calm", "#6d5ba8 #e8a598 #f8f6fc #2f2747", "Marcellus/Nunito", "full float none airy large", { header: "floating centered split", hero: "circle arch centered", products: "stagger peek duo", card: "tint centered inset", button: "pill soft shine", heading: "center dot gradient", productPage: "stacked overlap reverse", footer: "card centered rows" }, { texture: "glow", weight: "normal" }),
  p("workshop", "Workshop", "tools, hardware, auto parts, industrial", "#f59e0b #dc2626 #18181b #f4f4f5", "Oswald/Roboto Slab", "none none medium compact large", { header: "double tabs search", hero: "slant halves corner", products: "dense table frame", card: "action framed horizontal", button: "block solid split", heading: "bar caps left", productPage: "columns details buybar", footer: "columns grid inverse" }, { capitals: "all" }),
  p("terracotta", "Terracotta", "homeware, mediterranean, sun baked", "#b4532a #2f6f73 #fbf1e6 #3b2015", "Abril Fatface/Work Sans", "lg none none airy large", { header: "classic floating sidebar", hero: "arch circle panel", products: "masonry leadLeft duo", card: "inset portrait tint", button: "leaf solid pill", heading: "underline left dot", productPage: "sticky overlap reverse", footer: "rows inverse card" }, { pictures: "warm" }),
  p("mono", "Monospace", "developer merch, stationery, utilitarian", "#111111 #2563eb #fafafa #111111", "IBM Plex Mono/IBM Plex Mono", "none none thin compact small", { header: "boxed classic sidebar", hero: "words split below", products: "table frame dense", card: "inset editorial framed", button: "small outline split", heading: "caps rule split", productPage: "compact columns details", footer: "grid line columns" }, { texture: "grid", weight: "normal" }),
  p("festive", "Festive", "gifts, celebrations, ethnic wear, bright", "#9d174d #d97706 #fff8ed #3f0d23", "Young Serif/Figtree", "lg medium none normal large", { header: "centered floating double", hero: "ribbon arch panel", products: "slider mixed tabs", card: "footer portrait label", button: "pill gradient double", heading: "center underline gradient", productPage: "mosaic classic overlap", footer: "inverse centered signup" }, { texture: "dots" }),
  p("glacier", "Glacier", "watches, audio, cool minimal hardware", "#0f172a #64748b #f1f5f9 #0f172a", "Instrument Sans/Instrument Sans", "md float none airy huge", { header: "right floating split", hero: "stage below centered", products: "duo spotlight leadTop", card: "inset lifted bare", button: "solid arrow quiet", heading: "left split huge", productPage: "bleed sticky halves", footer: "line columns split" }, { letters: "tight", weight: "normal" }),
  p("streetnight", "Street night", "sneakers, drops, hype", "#f97316 #fde047 #101012 #fafafa", "Anton/Archivo", "none hard thick compact huge", { header: "tabs overlap boxed", hero: "huge poster slant", products: "marquee duo frame", card: "label footer overlay", button: "brutal block skew", heading: "huge marker caps", productPage: "buybar halves bleed", footer: "wordmark inverse grid" }, { capitals: "all", weight: "normal" }),
  p("storybook", "Storybook", "children's books, toys, gentle", "#2f5d8a #e9a23b #fdf9ef #26323e", "Fredoka/Nunito", "lg soft none normal large", { header: "classic centered floating", hero: "collage circle reverse", products: "grid mixed slider", card: "polaroid tint circle", button: "raised leaf pill", heading: "marker left center", productPage: "classic carousel overlap", footer: "card columns signup" }, { pictures: "warm" }),
];

export const pick = <T,>(list: T[], rand: () => number = Math.random) => list[Math.floor(rand() * list.length)];

// A layout for one component: usually one that suits the art direction, sometimes anything, so designs keep surprising.
export function pickVariant(preset: Preset | undefined, key: string, variants: V[], rand: () => number = Math.random): string {
  const pool = (preset?.pools[key as LayoutKey] ?? (key === "productList" ? ["grid", "dense", "rows", "stagger"] : undefined))?.filter((id) => variants.some((x) => x[0] === id));
  return pool?.length && rand() < 0.75 ? pick(pool, rand) : pick(variants, rand)[0];
}
export const PALETTES = `ink:Ink:#111827 #f59e0b #ffffff #111827|sand:Sand:#8a5a34 #3f6b5c #faf5ec #33241a|forest:Forest:#1f4d3a #d4a24c #f5f7f2 #15291f|rose:Rose:#b4476a #7a9e87 #fdf5f6 #3f1f2a|sky:Sky:#0369a1 #f97316 #f5faff #0c2636|berry:Berry:#7e1d5f #f0a202 #fff7fb #351028|slate:Slate:#334155 #0ea5e9 #f8fafc #0f172a|clay:Clay:#a8492b #35605a #fbf3ec #35190f|olive:Olive:#5b6236 #c2703d #f7f6ec #2a2d18|plum:Plum:#5b2a86 #f2c14e #faf6ff #28113f|teal:Teal:#0f766e #f43f5e #f4fbfa #0d2b29|coffee:Coffee:#6f4427 #d99a4e #faf4ed #2c1a0e|mint:Mint:#047857 #fbbf24 #f2fcf7 #0c2f24|cherry:Cherry:#be123c #1d4ed8 #fffafa #2b0a12|denim:Denim:#1e3a8a #e0a030 #f5f7fc #111c3d|charcoal:Charcoal:#fafafa #f59e0b #1c1c1f #f4f4f5|midnight:Midnight:#93c5fd #fca5a5 #0b1224 #e5edff|espresso:Espresso:#e8b77d #e07a5f #1e1410 #f7ebdf|emerald:Emerald night:#34d399 #fcd34d #06201a #e2f7ef|wine:Wine:#f3a6b3 #e6c068 #260b14 #fbeaec|graphite:Graphite lime:#bef264 #67e8f9 #17191c #eef2f3|gold:Black and gold:#d4af37 #f5e6b8 #0b0b0b #f3efe4`
  .split("|").map((x) => { const [id, label, colors] = x.split(":"); const [primary, accent, background, text] = colors.split(" "); return { id, label, colors: { primary, accent, background, text } }; });
export const FONT_PAIRS = `Modern:Plus Jakarta Sans/Inter|Clean:Figtree/Figtree|Friendly:Fredoka/Nunito|Magazine:Playfair Display/Inter|Soft serif:Fraunces/DM Sans|Fashion:Bodoni Moda/Raleway|Quiet luxury:Cormorant Garamond/Manrope|Classic book:EB Garamond/EB Garamond|Newspaper:Newsreader/IBM Plex Sans|Elegant caps:Cinzel/Crimson Pro|Bridal:Italiana/Raleway|Boutique:Marcellus/Karla|New serif:Instrument Serif/Instrument Sans|Statement:Abril Fatface/Work Sans|Poster:Anton/Archivo|Sport:Barlow Condensed/IBM Plex Sans|Industrial:Oswald/Roboto Slab|Tech:Space Grotesk/Inter|Code:JetBrains Mono/IBM Plex Sans|Future:Orbitron/Rubik|Wide:Unbounded/Figtree|Quirky:Bricolage Grotesque/Karla|Handmade:Caveat/Nunito|Script:Pacifico/Quicksand|Slab:Zilla Slab/Work Sans|Round:Comfortaa/Quicksand`
  .split("|").map((x) => { const [label, fonts] = x.split(":"); const [headingFont, bodyFont] = fonts.split("/"); return { label, headingFont, bodyFont }; });

// Whole-site templates by kind of business: a style plus which sections the home page has, in what layout and color.
type Slot = { type: string; variant: string; tone: string };
export type Template = { id: string; label: string; words: string; preset: string; home: Slot[]; pages: string[] };
const t = (id: string, label: string, words: string, preset: string, home: string, pages = "about contact faq shipping returns privacy"): Template =>
  ({ id, label, words, preset, home: home.split(" ").map((x) => { const [type, variant, tone = "page"] = x.split("."); return { type, variant, tone }; }), pages: pages.split(" ") });
export const TEMPLATES: Template[] = [
  t("fashion", "Fashion label", "fashion clothing clothes apparel dress dresses wear boutique womenswear menswear", "noir", "hero.poster ticker.plain products.duo lookbook.left promos.two quote.huge.inverse gallery.masonry newsletter.minimal"),
  t("streetwear", "Streetwear drop", "streetwear skate skater hoodie sneakers sneaker hype urban tshirt tee", "streetnight", "hero.huge ticker.bar.accent products.duo countdown.color banner.stripes lookbook.bleed gallery.strip newsletter.huge.primary"),
  t("jewellery", "Jewellery", "jewellery jewelry ring rings necklace silver gold diamond earrings bracelet watch watches", "luxe", "hero.arch collections.center products.peek imagetext.tall quote.center.surface steps.center testimonials.spotlight newsletter.outline"),
  t("beauty", "Beauty and skincare", "beauty skincare skin cosmetics makeup serum cream soap hair", "pastel", "hero.circle features.strip products.stagger beforeafter.wide imagetext.overlap.soft testimonials.cards faq.aside newsletter.card"),
  t("wellness", "Wellness", "wellness yoga candle candles sleep meditation aromatherapy spa calm essential oils", "lavender", "hero.arch features.center.soft products.duo steps.numbered quote.center imagetext.circle testimonials.tinted newsletter.pill"),
  t("supplements", "Health and supplements", "supplement supplements vitamins vitamin health protein medical pharmacy nutrition", "clinic", "hero.panel stats.strip products.tabs steps.cards table.striped.surface testimonials.grid faq.columns pricing.cards newsletter.split"),
  t("bakery", "Bakery and sweets", "bakery cake cakes bread cookies pastry dessert sweets chocolate", "handwritten", "hero.circle products.mixed promos.cards imagetext.tilt.surface testimonials.zigzag locations.cards newsletter.box", "about contact faq shipping privacy"),
  t("coffee", "Coffee roaster", "coffee roaster roastery espresso beans tea brew", "roastery", "hero.poster ticker.ruled products.mixed table.boxed steps.bento imagetext.panel pricing.color testimonials.slider newsletter.huge"),
  t("food", "Food maker", "food sauce hot spice spices snack snacks honey jam pickle organic gourmet kitchen", "citrus", "hero.panel ticker.accent.accent products.slider features.tinted imagetext.circle steps.numbered testimonials.masonry banner.pill faq.cards newsletter.gradient"),
  t("grocery", "Grocery", "grocery groceries supermarket fresh vegetables fruit delivery daily essentials", "market", "slideshow.boxed collections.strip products.dense promos.two products.tabs features.strip.surface banner.card faq.compact newsletter.inline", "contact faq shipping returns privacy terms"),
  t("drinks", "Wine and spirits", "wine whisky whiskey gin beer brewery spirits drinks bottle cellar", "velvet", "hero.overlay products.spotlight imagetext.tall timeline.alternate featured.halves quote.marks gallery.bento newsletter.outline"),
  t("furniture", "Furniture and interiors", "furniture interior interiors sofa chair table lighting decor", "scandi", "hero.stage collections.bento products.duo lookbook.wide imagetext.wide.surface table.ruled testimonials.two newsletter.minimal"),
  t("homeware", "Homeware and ceramics", "homeware ceramic ceramics mug mugs plates pottery handmade kitchenware linen", "warmcraft", "hero.framed products.masonry imagetext.frame steps.zigzag.surface gallery.masonry quote.left testimonials.masonry newsletter.split"),
  t("plants", "Plants and garden", "plant plants garden gardening flowers florist seeds succulents bouquet", "botanic", "hero.circle collections.two products.grid tabs.side.surface steps.strip imagetext.circle faq.tiles newsletter.card.soft"),
  t("electronics", "Electronics", "electronics gadget gadgets phone audio headphones laptop computer smart device", "glacier", "hero.stage features.bento products.spotlight featured.bleed table.striped video.wide faq.large newsletter.inline.surface"),
  t("gaming", "Gaming", "gaming gamer games esports console keyboard controller collectibles", "cyber", "hero.panel ticker.outline products.frame countdown.boxes.gradient features.bento video.framed testimonials.marquee newsletter.gradient"),
  t("fitness", "Sport and fitness", "sport sports fitness gym training running cycling activewear athletic", "sport", "hero.slant ticker.bar products.leadTop stats.strip.primary beforeafter.bleed features.numbered testimonials.slider pricing.color newsletter.bleed"),
  t("outdoor", "Outdoor gear", "outdoor outdoors hiking camping mountain climbing trek fishing gear travel", "alpine", "hero.bleed collections.bento products.frame imagetext.bleed table.color stats.bordered gallery.bento faq.numbered newsletter.side"),
  t("kids", "Kids and toys", "kids children toys toy baby nursery school puzzle", "storybook", "hero.collage collections.center products.mixed features.tinted imagetext.tilt promos.cards testimonials.zigzag newsletter.pill"),
  t("pets", "Pet shop", "pet pets dog dogs cat cats puppy treats animal", "playful", "hero.circle collections.strip products.slider steps.tinted beforeafter.arch testimonials.cards.soft faq.chat banner.pill newsletter.box"),
  t("books", "Books and stationery", "book books bookshop stationery notebook notebooks pens paper magazine publisher", "press", "hero.words products.table featured.framed quote.bar collections.list tabs.boxed testimonials.bordered newsletter.inline"),
  t("art", "Art prints and studio", "art print prints poster posters artist studio illustration photography gallery design", "studio", "hero.collage gallery.masonry products.masonry quote.huge imagetext.narrow timeline.compact pricing.minimal newsletter.minimal"),
  t("auto", "Tools and auto parts", "tools tool hardware auto car motorcycle parts garage industrial machine workshop", "workshop", "hero.slant collections.strip products.dense table.color features.bordered banner.stripes faq.boxed locations.list newsletter.side", "about contact faq shipping returns terms"),
  t("ethnic", "Festive and ethnic wear", "ethnic saree sarees kurta lehenga indian festive festival wedding traditional handloom", "festive", "hero.ribbon collections.center products.slider lookbook.right countdown.card.soft imagetext.arch testimonials.spotlight faq.accordion newsletter.gradient"),
  t("gifts", "Gifts", "gift gifts hamper hampers personalised personalized occasion party birthday", "candy", "hero.panel promos.bento products.mixed steps.center.soft featured.card testimonials.tinted faq.tiles newsletter.pill"),
  t("subscription", "Subscription box", "subscription box monthly club membership", "ocean", "hero.split steps.numbered pricing.cards.surface products.grid gallery.slider testimonials.cards faq.columns newsletter.card"),
  t("single", "Single product", "single product launch one invention startup", "minimal", "hero.stage logos.strip featured.wide features.zigzag video.boxed table.plain testimonials.spotlight pricing.center faq.large banner.huge", "contact shipping returns privacy"),
  t("tailor", "Tailoring and leather", "tailor tailoring suits leather shoes bags heritage bespoke luxury", "heritage", "hero.framed imagetext.columns products.duo timeline.line steps.center.surface quote.center locations.two newsletter.minimal"),
];
export const templateById = (id?: string) => TEMPLATES.find((x) => x.id === id);
// Templates whose kind of business is named in the brief come first, then a few others to choose from.
export function suggestTemplates(brief: string, rand: () => number = Math.random): Template[] {
  const said = new Set(brief.toLowerCase().match(/[a-z]+/g) ?? []);
  const score = (x: Template) => x.words.split(" ").filter((w) => said.has(w)).length;
  const mixed = TEMPLATES.map((x) => ({ x, s: score(x), r: rand() })).sort((a, b) => b.s - a.s || a.r - b.r);
  return mixed.slice(0, 5).map((m) => m.x);
}

export const VOICES = ["Friendly", "Professional", "Playful", "Luxurious", "Bold", "Calm", "Witty", "Technical"] as const;
export const LANGUAGES = v("en:English|es:Spanish|fr:French|de:German|it:Italian|pt:Portuguese|nl:Dutch|sv:Swedish|pl:Polish|tr:Turkish|ar:Arabic|he:Hebrew|hi:Hindi|bn:Bengali|ta:Tamil|te:Telugu|mr:Marathi|ja:Japanese|ko:Korean|zh:Chinese|id:Indonesian|vi:Vietnamese");

export const presetById = (id?: string) => PRESETS.find((x) => x.id === id);
