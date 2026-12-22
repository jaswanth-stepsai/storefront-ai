import { allCollections, allProducts, loadStore as load, type Collection, type Product } from "./medusa";

// Server-side helpers for storefront pages.
export const loadStore = load;
export const loadProducts = async (slug: string): Promise<Product[]> => allProducts(await load(slug));
export const loadCollections = async (slug: string): Promise<Collection[]> => allCollections(await load(slug)).catch(() => []);
