// The shape of a design as the backend returns it (already validated there: backend/src/generation/spec.ts).
export type Link = { label: string; href: string };
export type Section = { id: string; type: string; variant: string; tone: string; hidden?: boolean; mine?: string; [key: string]: any };
export type Decls = Record<string, string>;
// A layout made on request: extra styling on a catalog layout, or (with "tree") a new arrangement of the part's own content.
export type TreeNode = { tag?: string; class?: string; text?: string; img?: string; href?: string; show?: string; each?: string; use?: string; tone?: string; kids?: TreeNode[] };
export type Custom = { name: string; of: string; base: string; rules: { on: string; base?: Decls; hover?: Decls; mobile?: Decls }[]; tree?: TreeNode[]; full?: boolean };
export type Style = { base?: Decls; hover?: Decls; mobile?: Decls };
export type Theme = {
  preset: string; primary: string; accent: string; background: string; text: string; headingFont: string; bodyFont: string;
  radius: string; shadow: string; border: string; density: string; width: string; size: string;
  surface: string; weight: string; letters: string; capitals: string; texture: string; pictures: string; motion: string;
};
export type Site = {
  lang: string;
  seoTitle: string; seoDescription: string; shareImage: string; favicon: string; social: Record<string, string>; whatsapp: string; backToTop: boolean; announcementHref: string;
  popup: { on: boolean; title: string; text: string; image: string; button: string }; cookie: { on: boolean; text: string }; gaId: string; pixelId: string;
};
export type Spec = {
  site: Site;
  name: string; tagline: string; announcement: string; theme: Theme; brand: { logo: string; logoHeight: number; showName: boolean };
  layout: Record<string, string>; styles: Record<string, Style>; labels: Record<string, string>; options: Record<string, string>; nav: Link[];
  sections: Section[]; pages: { slug: string; title: string; description: string; sections: Section[] }[];
  footer: { text: string; columns: { title: string; links: Link[] }[] };
  mine?: Record<string, string>; custom?: Record<string, Custom>;
};
