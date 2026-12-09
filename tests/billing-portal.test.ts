/* MANAGE BILLING (launch blocker B4, 2026-12-08): a paying member can reach Stripe's own billing page — update the card,
 * see and download invoices, cancel — from their plan card, on every plan that can be paid for (the marketing tiers' card
 * and the standalone Creator card). Before this, cancel existed but a card that expired had nowhere to go. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("the billing portal: Stripe's billing_portal session for the account's own customer, returning to /web", () => {
  const stripe = src("app/lib/stripe.server.ts");
  assert.ok(stripe.includes("export async function createBillingPortal(accountId: string, returnUrl: string)"));
  assert.ok(stripe.includes('stripePost("/billing_portal/sessions", { customer: account.stripeCustomerId, return_url: returnUrl })'));
  // no customer yet: a plain answer, never a Stripe error page
  assert.ok(stripe.includes("There's no billing on this account yet — pick a plan first."));
  const home = src("app/routes/web._index.tsx");
  assert.ok(home.includes('if (intent === "billingPortal") {'));
  assert.ok(home.includes("createBillingPortal(account.id, `${baseUrl}/web`)"));
  assert.ok(home.includes("redirect(r.url)"));
  // on both paid cards: the marketing tier's current card and the standalone Creator card
  assert.equal(home.split('<input type="hidden" name="intent" value="billingPortal" />').length - 1, 2);
  // the words exist in every language the app speaks
  const dict = src("app/lib/ui-i18n-dict.ts");
  assert.equal(dict.split('"Manage billing — card & invoices":').length - 1, 5);
});
