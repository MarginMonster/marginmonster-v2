/* THE DOORBELL'S OWN PORCHES (round 4, 2026-12-13 — "Create a porch" and "Upload your porch"). ADMIN-ONLY, like the
 * rest of the doorbell's new rows, until the owner opens them.
 *
 *   GET                         → { porches, left, perDay, unlimited, cost }
 *   POST intent=preview         { words }            → { preview: { file, img, left } }   FREE, counted (porches.ts)
 *   POST intent=use             { file, name }       → { porch }                          PORCH_CREATE_TOKENS (break-even)
 *   POST intent=upload          multipart { photo, name } → { porch }                    free: nothing is drawn
 *   POST intent=delete          { key }              → { ok }                             their own only
 *
 * Everything that decides what is kept and what it costs is read on the server: the words of a preview from the shop's
 * own ledger (porch.server.ts), never the page; a photo by its own bytes, never the browser's word for it. */
import { json, type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { getWebIdentity } from "../lib/web-auth.server";
import { readUiLang, tr } from "../lib/ui-i18n";
import { isAdminEmail } from "../lib/admin.server";
import { refundTokens, spendTokens } from "../lib/tokens.server";
import { TOKEN_COST } from "../lib/plan-config";
import { PORCH_PREVIEWS_PER_DAY, PORCH_SCREEN_QUESTION, PORCH_SCREEN_SAYS, PORCH_UPLOAD_MAX_BYTES, PORCH_WORDS_MIN, porchWordsOf, readPorchScreen, type PorchScreen } from "../lib/porches";

const noStore = { headers: { "Cache-Control": "no-store" } };

export async function loader({ request }: LoaderFunctionArgs) {
  const id = await getWebIdentity(request);
  if (!id || !isAdminEmail(id.account.email)) return json({ error: "Not found" }, { status: 404 });
  const ps = await import("../lib/porch.server");
  return json({ porches: ps.ownPorches(id.shop.id), left: ps.porchPreviewsLeft(id.shop.id), perDay: PORCH_PREVIEWS_PER_DAY, unlimited: true, cost: 0 }, noStore);
}

export async function action({ request }: ActionFunctionArgs) {
  const lang = readUiLang(request);
  const id = await getWebIdentity(request);
  // (ADMIN-ONLY: nobody else is told this exists)
  if (!id || !isAdminEmail(id.account.email)) return json({ error: "Not found" }, { status: 404 });
  const { shop, account } = id;
  const admin = isAdminEmail(account.email);
  let form: FormData;
  try { form = await request.formData(); } catch { return json({ error: tr(lang, "That didn't come through — try again.") }, { status: 400 }); }
  const intent = String(form.get("intent") || "");
  const ps = await import("../lib/porch.server");

  /* ---- describe it → a free preview (counted) ---- */
  if (intent === "preview") {
    const words = porchWordsOf(form.get("words"));
    if (words.length < PORCH_WORDS_MIN) return json({ error: tr(lang, "Describe the porch in a few words.") });
    const giveBack = ps.reservePorchPreview(shop.id, admin);
    if (!giveBack) return json({ error: tr(lang, "That's {n} porch previews today — keep one you like, or come back tomorrow.", { n: PORCH_PREVIEWS_PER_DAY }) });
    try {
      const { screenCreatePrompt } = await import("../lib/prompt-safety.server");
      const verdict = await screenCreatePrompt(words);
      if (!verdict.ok) { giveBack(); return json({ error: verdict.message }); }
      const file = await ps.makePorchPreview(shop.id, words);
      return json({ preview: { file, img: `/uploads/${file}`, left: ps.porchPreviewsLeft(shop.id) } }, noStore);
    } catch (e) {
      giveBack();
      console.error(`[porch] a preview failed for shop ${shop.id}: ${e instanceof Error ? e.message.slice(0, 200) : e}`);
      return json({ error: tr(lang, "The porch didn't draw — try again in a moment.") });
    }
  }

  /* ---- "Use it": the preview kept as one of their porches — break-even (never the app's owner) ---- */
  if (intent === "use") {
    const file = String(form.get("file") || "").trim();
    if (!ps.porchPreviewWords(shop.id, file)) return json({ error: tr(lang, "That preview isn't available any more — make a new one.") });
    if (ps.porchesFull(shop.id)) return json({ error: tr(lang, "You have the most porches you can keep — delete one first.") });
    const cost = admin ? 0 : TOKEN_COST.porchCreate;
    let fromExtra = 0;
    try { if (cost > 0) fromExtra = (await spendTokens(shop.id, cost)).fromExtra; }
    catch (e) { return json({ error: e instanceof Error && e.name === "InsufficientTokensError" ? e.message : tr(lang, "Couldn't keep it — try again in a moment.") }); }
    const p = ps.keepPorchPreview(shop.id, file, form.get("name"));
    if (!p) { if (cost > 0) await refundTokens(shop.id, cost, fromExtra).catch(() => undefined); return json({ error: tr(lang, "That preview isn't available any more — make a new one.") }); }
    return json({ porch: { key: `porch-own-${p.id}`, name: p.name, img: `/uploads/${p.file}`, kind: p.kind }, cost }, noStore);
  }

  /* ---- a photo of their own front door: jpg, png or webp; drawn again with nothing carried over ---- */
  if (intent === "upload") {
    const photo = form.get("photo");
    if (!photo || typeof photo === "string" || photo.size <= 0) return json({ error: tr(lang, "Pick a photo of your front door.") });
    if (photo.size > PORCH_UPLOAD_MAX_BYTES) return json({ error: tr(lang, "Image too large — keep it under 8 MB.") });
    const buf = Buffer.from(await photo.arrayBuffer());
    const { sniffImage } = await import("../lib/character-preview.server");
    const ext = sniffImage(buf);
    if (!ext || !["jpg", "png", "webp"].includes(ext)) return json({ error: tr(lang, "That file isn't an image — use a JPG, PNG or WebP.") });
    if (ps.porchesFull(shop.id)) return json({ error: tr(lang, "You have the most porches you can keep — delete one first.") });
    const { reencodeStill } = await import("../lib/upright-photo.server");
    const jpg = await reencodeStill(buf, 1344, 768);
    if (!jpg) return json({ error: tr(lang, "That photo couldn't be read — try another.") });
    // LOOKED AT BEFORE IT IS KEPT (porches.ts → PORCH_SCREEN_QUESTION): a home's outside, nobody in it, nothing unsafe —
    // else refused; a look that cannot be made refuses too (never kept unchecked)
    let screen: PorchScreen;
    try {
      const { anthropicVision } = await import("../lib/anthropic.server");
      screen = readPorchScreen(await anthropicVision(PORCH_SCREEN_QUESTION, [`data:image/jpeg;base64,${jpg.toString("base64")}`], { maxTokens: 120, model: "claude-sonnet-4-6" }));
    } catch (e) { console.error(`[porch] the upload could not be looked at — refused: ${e instanceof Error ? e.message.slice(0, 140) : e}`); screen = { ok: false, why: "unread" }; }
    if (!screen.ok) { console.log(`[porch] an upload was refused: ${screen.why}`); return json({ error: tr(lang, PORCH_SCREEN_SAYS[screen.why]) }); }
    const p = ps.keepPorchUpload(shop.id, jpg, form.get("name"));
    if (!p) return json({ error: tr(lang, "You have the most porches you can keep — delete one first.") });
    return json({ porch: { key: `porch-own-${p.id}`, name: p.name, img: `/uploads/${p.file}`, kind: p.kind } }, noStore);
  }

  /* ---- delete one of their own (the page arms it first) ---- */
  if (intent === "delete") {
    if (!ps.deleteOwnPorch(shop.id, form.get("key"))) return json({ error: tr(lang, "That porch is already gone.") });
    return json({ ok: true as const }, noStore);
  }
  return json({ error: tr(lang, "Unknown action.") }, { status: 400 });
}
