// Local PostgreSQL only. PayPal is completely mocked; this test never sends network requests.
// NEXT_PUBLIC_TREASURE_UPDATE=on DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db npx tsx scripts/test-battle-pass-checkout.ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, pool } from "../src/db";
import { accounts, battlePassPurchases } from "../src/db/schema";
import { capturePayPalBattlePassOrder, createPayPalBattlePassOrder, ensureBattlePassTables, loadBattlePassState, reconcilePendingPayPalOrders, claimBattlePassReward, equipBattlePassCosmetic } from "../src/lib/battle-pass-server";

async function main() {
  const url = new URL(process.env.DATABASE_URL ?? "");
  assert.ok(["127.0.0.1", "localhost", "::1"].includes(url.hostname), "This test only runs against local PostgreSQL");
  process.env.PAYPAL_CLIENT_ID = "local-mock-client";
  process.env.PAYPAL_CLIENT_SECRET = "local-mock-secret";
  process.env.PAYPAL_ENV = "sandbox";
  const originalFetch = globalThis.fetch;
  const accountId = randomUUID(), otherId = randomUUID();
  let orderId = "LOCALORDER123456";
  let fetchCount = 0;
  let capturedResponse: Record<string, unknown> = {};
  let failCapture = false;
  let createBody: Record<string, unknown> | null = null;
  globalThis.fetch = async (input, init) => {
    const endpoint = String(input);
    assert.ok(endpoint.startsWith("https://api-m.sandbox.paypal.com/"), `Unexpected request: ${endpoint}`);
    fetchCount++;
    if (endpoint.endsWith("/v1/oauth2/token")) return Response.json({ access_token: "local-test-only" });
    if (endpoint.endsWith("/v2/checkout/orders")) {
      createBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return Response.json({ id: orderId, links: [{ rel: "approve", href: "https://www.sandbox.paypal.com/checkoutnow?token=LOCAL" }] }, { status: 201 });
    }
    if (endpoint.endsWith("/capture")) {
      assert.equal(init?.body, "{}");
      return failCapture ? Response.json({ name: "ALREADY_CAPTURED" }, { status: 422 }) : Response.json(capturedResponse);
    }
    if (endpoint.includes("/v2/checkout/orders/")) return Response.json(capturedResponse);
    throw new Error(`Unexpected mock endpoint: ${endpoint}`);
  };
  const valid = (id = orderId, owner = accountId) => ({
    id, status: "COMPLETED", purchase_units: [{ custom_id: `bp:s1:${owner}`, payments: { captures: [{ id: "CAPTURE123", status: "COMPLETED", amount: { currency_code: "USD", value: "2.99" } }] } }],
  });
  try {
    await ensureBattlePassTables();
    for (const id of [accountId, otherId]) await db.insert(accounts).values({ id, username: "Checkout test", usernameKey: `pay-${id.slice(0, 12)}`, passwordHash: "not-a-password" });
    const order = await createPayPalBattlePassOrder(accountId, "https://example.test", "/ranked");
    assert.equal(order.orderId, orderId);
    const payload = createBody as unknown as { purchase_units: { custom_id: string; amount: { currency_code: string; value: string } }[]; application_context: { return_url: string; cancel_url: string } };
    assert.deepEqual(payload.purchase_units[0].amount, { currency_code: "USD", value: "2.99" });
    assert.equal(payload.purchase_units[0].custom_id, `bp:s1:${accountId}`);
    assert.equal(payload.application_context.return_url, "https://example.test/api/battle-pass/paypal/return?from=%2Franked");
    assert.equal(payload.application_context.cancel_url, "https://example.test/ranked?bp=cancelled");
    let [purchase] = await db.select().from(battlePassPurchases).where(eq(battlePassPurchases.orderId, orderId));
    assert.equal(purchase.status, "PENDING");
    const beforeFetch = fetchCount;
    await assert.rejects(capturePayPalBattlePassOrder("UNKNOWNORDER123", accountId), /not found/);
    await assert.rejects(capturePayPalBattlePassOrder(orderId, otherId), /different captain/);
    assert.equal(fetchCount, beforeFetch, "unknown or wrong-account order must not call PayPal");

    for (const invalid of [
      { id: orderId, status: "COMPLETED", purchase_units: [{}] },
      { id: orderId, status: "COMPLETED", purchase_units: [{ payments: { captures: [{ id: "CAPTURE123", status: "PENDING", amount: { currency_code: "USD", value: "2.99" } }] } }] },
      { id: orderId, status: "COMPLETED", purchase_units: [{ payments: { captures: [{ id: "CAPTURE123", status: "COMPLETED" }] } }] },
      { id: orderId, purchase_units: [{ payments: { captures: [{ id: "CAPTURE123", status: "COMPLETED", amount: { currency_code: "EUR", value: "2.99" } }] } }] },
      { id: orderId, purchase_units: [{ payments: { captures: [{ id: "CAPTURE123", status: "COMPLETED", amount: { currency_code: "USD", value: "2.98" } }] } }] },
      valid(orderId, otherId), valid("DIFFERENTORDER", accountId),
    ]) {
      capturedResponse = invalid;
      await assert.rejects(capturePayPalBattlePassOrder(orderId, accountId));
      assert.equal((await loadBattlePassState(accountId)).premium, false);
    }
    capturedResponse = valid();
    let state = await capturePayPalBattlePassOrder(orderId, null); // returning without a session still uses the recorded owner
    assert.equal(state.premium, true);
    [purchase] = await db.select().from(battlePassPurchases).where(eq(battlePassPurchases.orderId, orderId));
    assert.equal(purchase.status, "COMPLETED"); assert.equal(purchase.accountId, accountId); assert.equal(purchase.amountCents, 299);
    assert.equal(purchase.rawMeta?.captureId, "CAPTURE123");
    await assert.rejects(equipBattlePassCosmetic(accountId, "name_color", "cursed-gold"), /Unlock/);
    const claims = await Promise.all([claimBattlePassReward(accountId, 1, "paid"), claimBattlePassReward(accountId, 1, "paid")]);
    assert.equal(claims.filter(c => c.claimed === "Cursed Doubloon").length, 1);
    state = await equipBattlePassCosmetic(accountId, "name_color", "cursed-gold");
    assert.equal(state.equipped.nameColor, "cursed-gold");
    failCapture = true; // already captured: fallback to fetching the original order, no extra grant
    state = await capturePayPalBattlePassOrder(orderId, accountId);
    assert.equal(state.premium, true);
    assert.equal((await db.select().from(battlePassPurchases).where(eq(battlePassPurchases.accountId, accountId))).length, 1);
    await assert.rejects(createPayPalBattlePassOrder(accountId, "https://example.test"), /already own/);

    // If the buyer closes the PayPal return tab, a later pass load can recover the pending order.
    orderId = "LOCALORDER987654"; failCapture = false;
    await createPayPalBattlePassOrder(otherId, "https://example.test");
    capturedResponse = valid(orderId, otherId);
    assert.equal(await reconcilePendingPayPalOrders(otherId), true);
    assert.equal((await loadBattlePassState(otherId)).premium, true);
    console.log("Mock PayPal checkout: recorded order, ownership, capture status/amount, idempotent return, paid reward/equip and recovery verified. No real payment made.");
  } finally {
    globalThis.fetch = originalFetch;
    await db.delete(accounts).where(eq(accounts.id, accountId));
    await db.delete(accounts).where(eq(accounts.id, otherId));
    await pool.end();
  }
}
void main();
