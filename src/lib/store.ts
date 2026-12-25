/** What can be bought with real money. Every button opens Stripe's own checkout page for that item. */
export const PASS_PRODUCT = { id: "pass-s2", kind: "pass", name: "Season II Pass", cents: 399, url: "https://buy.stripe.com/cNifZicOMa5F9uQcdr5Rm06" } as const;
export const BERRY_PACKS = [
  { id: "berries-1000", kind: "berries", name: "Pouch of Berries", berries: 1000, cents: 99, url: "https://buy.stripe.com/8x2eVecOM3Hh0Yk5P35Rm07" },
  { id: "berries-5000", kind: "berries", name: "Sack of Berries", berries: 5000, cents: 399, url: "https://buy.stripe.com/3cI28s9CA7XxdL61yN5Rm04" },
  { id: "berries-10000", kind: "berries", name: "Hoard of Berries", berries: 10_000, cents: 749, url: "https://buy.stripe.com/cNi5kE8yw7Xx4aw0uJ5Rm05" },
] as const;
export const PRODUCTS = [PASS_PRODUCT, ...BERRY_PACKS] as const;
export type Product = (typeof PRODUCTS)[number];
export const price = (cents: number) => (cents < 100 ? `${cents}¢` : `$${(cents / 100).toFixed(2)}`);
/** How much cheaper a pack is than buying the same berries in small pouches. */
export const saving = (p: (typeof BERRY_PACKS)[number]) => Math.round((1 - p.cents / p.berries / (BERRY_PACKS[0].cents / BERRY_PACKS[0].berries)) * 100);
/** The checkout page, told which captain is paying and for what. Two products can share a price, so the price alone can't say. */
export const checkoutUrl = (p: Product, accountId: string) => `${p.url}?client_reference_id=${encodeURIComponent(`${accountId}_${p.id}`)}`;
export interface StoreState { coins: number; pass: boolean; purchases: { id: string; product: string }[] }
