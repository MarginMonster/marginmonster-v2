/* THE MUSIC VIDEO'S STORYBOARD, from the owner's own use of it (2027-01-02): "Props are still listed here. Need removed or replaced with a
 * describe an edit selector for scene" · after confirming, "just a boring broken screen. Should be better like the screen shifts into the
 * making screen with link to archive or make more etch explore easymode… it can't be this". */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const page = fs.readFileSync("app/routes/web.film.tsx", "utf8");
const making = fs.readFileSync("app/components/film/MakingScreen.tsx", "utf8");

test("EDIT THIS SCENE: the card's props button is gone; a change said in words is made to the picture on the card", () => {
  assert.ok(!page.includes('{pl || t("No props")}'), "no props button on a scene's card");
  assert.ok(page.includes('data-scenefix="" className={`mm-sc-act is-fix'));
  assert.ok(page.includes('{t("Edit this scene")}'));
  // (the picture that is there is what is changed — never drawn afresh — and only that one thing)
  assert.ok(page.includes('intent: "editFilmFrame", frameUrl: cur, edit: `${say}. Change only that: every face, the clothes, the place and the framing stay as they are.`'));
  // (what comes back is the scene's picture: the one that is filmed)
  assert.ok(page.includes("imgs: prev.imgs.map((u, j) => (j === idx ? nimg : u))"));
  assert.ok(page.includes('t("Only that changes in this picture. Free.")'));
  // (and it is a picture's address that comes back, never an Archive asset's id: found live, the card showed a dead picture)
  assert.ok(page.includes("return json({ frameUrl: await editStillInWords(absUrl, edit), sceneIndex });"));
  const gen = fs.readFileSync("app/lib/image-generation.server.ts", "utf8"), fn = gen.slice(gen.indexOf("export async function editStillInWords"));
  assert.ok(fn.includes("return persistRemote(r.url, \"jpg\");") && !fn.includes("db.asset"), "kept as a file, no Archive entry");
  // (the action it uses spends nothing)
  const at = page.indexOf('if (intent === "editFilmFrame") {'), body = page.slice(at, page.indexOf("// FREE — PRE-SEED the Music Video", at));
  assert.ok(at > 0 && !/spend|charge|debit/i.test(body), "free, like a re-roll");
});

test("WHAT THEY WEAR STAYS ON: a beanie that was on in the first frame of a scene was gone a second later", () => {
  const pipe = fs.readFileSync("app/lib/music-video-pipeline.server.ts", "utf8");
  assert.match(pipe, /wearing exactly what they wear in the first frame from hat to shoes — nothing taken off, put on or swapped/);
  // …in every kind of shot: a performance with gestures, a performance without, and a cut scene
  assert.equal(pipe.split(" ${same}; photoreal, real speed and real weight, true colors.").length - 1, 3);
});

test("THE MAKING SCREEN: sent, the page becomes it — Helpurr walking, and three ways on", () => {
  assert.ok(page.includes("if (actionData?.ok && tmpl?.lipSyncSinger) setMakingOpen(true);"));
  assert.ok(page.includes("{makingOpen ? <MakingScreen title="));
  // (the first real one covered the storyboard, not the window: the storyboard's moving box had caught its fixed child)
  assert.ok(making.includes("return typeof document === \"undefined\" ? node : createPortal(node, document.body);"), "drawn on the page itself, where no ancestor can catch it");
  assert.ok(making.includes('root.style.overflow = "hidden";') && making.includes("root.style.overflow = was;"), "the page behind does not scroll under it, and scrolls again after");
  for (const href of ['href="/web/archive"', 'href="/web/film?room=music"', 'href="/web"']) assert.ok(making.includes(href), href);
  assert.ok(making.includes("<HelpurrBar pct={pct} />"));
  assert.ok(making.includes('t("Back to my scenes")'), "the scenes are one tap away");
  assert.ok(making.includes("Math.min(97,"), "the walk never claims to be done");
  assert.ok(making.includes("<style dangerouslySetInnerHTML={{ __html: MAKING_CSS }} />"));
});
