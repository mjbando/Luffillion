import { createHmac, timingSafeEqual } from "crypto";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { accounts, battlePassPurchases, coinLedger } from "@/db/schema";
import { RequestProblem } from "./account-server";
import { ensureBattlePassTables } from "./battle-pass-server";
import { creditCoins } from "./currency-server";
import { BERRY_PACKS, PASS_PRODUCT, PRODUCTS, type Product, type StoreState } from "./store";

/** Season II's pass. The entitlement row is what "owns the pass" means. */
const PASS_SEASON = 2, TOLERANCE_S = 300;

/** Checks that a message really came from Stripe: https://docs.stripe.com/webhooks#verify-manually */
export function verifyStripe(payload: string, header: string | null, secret: string, now = Date.now()): boolean {
  const parts = (header ?? "").split(",").map((p) => p.split("=") as [string, string]), t = Number(parts.find(([k]) => k === "t")?.[1]);
  if (!Number.isFinite(t) || Math.abs(now / 1000 - t) > TOLERANCE_S) return false;
  const want = Buffer.from(createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex"));
  return parts.some(([k, v]) => { const got = Buffer.from(v ?? ""); return k === "v1" && got.length === want.length && timingSafeEqual(got, want); });
}

interface Session { id: string; payment_status?: string; client_reference_id?: string | null; amount_subtotal?: number | null; currency?: string | null; payment_link?: string | null }
/** What the pass used to cost: its payment link may still ask for this until the price is changed in Stripe. */
const OLD_PASS_CENTS = 299;
/** Splits "<account>_<product>", the note our own buttons put on every checkout. */
const reference = (s: Session) => { const [account = "", ...rest] = (s.client_reference_id ?? "").split("_"); return { account, item: rest.join("_") }; };
/**
 * What a payment was for. STRIPE_LINKS can name each payment link ("plink_123=berries-1000,plink_456=pass-s2").
 * Otherwise the button's own note says, as long as the money matches it: a note can be edited, the amount can't.
 */
export function productOf(s: Session): Product | null {
  const named = (process.env.STRIPE_LINKS ?? "").split(",").map((x) => x.trim().split("=")).find(([link]) => link && link === s.payment_link)?.[1];
  if (named) return PRODUCTS.find((p) => p.id === named) ?? null;
  if (s.currency !== "usd") return null;
  const paid = (p: Product) => p.cents === s.amount_subtotal || (p.id === PASS_PRODUCT.id && s.amount_subtotal === OLD_PASS_CENTS);
  const fits = PRODUCTS.filter(paid), { item } = reference(s);
  if (item) return fits.find((p) => p.id === item) ?? null;
  return fits.length === 1 ? fits[0] : null;
}

/** Hands over what was paid for. Stripe may send the same payment more than once; it is only ever given once. */
export async function fulfil(s: Session): Promise<boolean> {
  const product = productOf(s), accountId = reference(s).account;
  if (s.payment_status === "paid" && !product) console.error("stripe: paid, but not matched to an item", s.id, s.amount_subtotal, s.payment_link);
  if (s.payment_status !== "paid" || !product || !/^[0-9a-f-]{36}$/i.test(accountId)) return false;
  await ensureBattlePassTables();
  return db.transaction(async (tx) => {
    const [account] = await tx.select({ id: accounts.id }).from(accounts).where(eq(accounts.id, accountId)).for("update").limit(1);
    if (!account) return false;
    if (product.kind === "berries") return (await creditCoins(tx, accountId, { source: "stripe", ref: `${product.berries}:${s.id}`.slice(0, 64), amount: product.berries })) > 0;
    const added = await tx.insert(battlePassPurchases).values({ orderId: s.id.slice(0, 64), accountId, provider: "stripe", amountCents: s.amount_subtotal ?? product.cents, status: "COMPLETED", rawMeta: { product: product.id } }).onConflictDoNothing().returning({ id: battlePassPurchases.orderId });
    if (added.length) await tx.execute(sql`INSERT INTO battle_pass_entitlements (account_id, season, source) VALUES (${accountId}::uuid, ${PASS_SEASON}, 'stripe') ON CONFLICT DO NOTHING`);
    return added.length > 0;
  });
}

export async function handleStripeEvent(payload: string, signature: string | null): Promise<{ received: true; given: boolean }> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new RequestProblem(503, "Payments aren't set up yet.");
  if (!verifyStripe(payload, signature, secret)) throw new RequestProblem(400, "Bad signature.");
  const event = JSON.parse(payload) as { type: string; data: { object: Session } };
  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") return { received: true, given: false };
  return { received: true, given: await fulfil(event.data.object) };
}

export async function readStore(accountId: string): Promise<StoreState> {
  await ensureBattlePassTables();
  const [[account], berries, passes, owned] = await Promise.all([
    db.select({ coins: accounts.coins }).from(accounts).where(eq(accounts.id, accountId)).limit(1),
    db.select({ ref: coinLedger.ref, amount: coinLedger.amount }).from(coinLedger).where(and(eq(coinLedger.accountId, accountId), eq(coinLedger.source, "stripe"), inArray(coinLedger.amount, BERRY_PACKS.map((p) => p.berries)))).orderBy(desc(coinLedger.createdAt)).limit(20),
    db.select({ id: battlePassPurchases.orderId }).from(battlePassPurchases).where(and(eq(battlePassPurchases.accountId, accountId), eq(battlePassPurchases.provider, "stripe"))).limit(5),
    db.execute(sql`SELECT 1 FROM battle_pass_entitlements WHERE account_id = ${accountId}::uuid AND season = ${PASS_SEASON}`),
  ]);
  return { coins: account?.coins ?? 0, pass: owned.rows.length > 0, purchases: [...berries.map((b) => ({ id: b.ref, product: `berries-${b.amount}` })), ...passes.map((p) => ({ id: p.id, product: PASS_PRODUCT.id }))] };
}
