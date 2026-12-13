/* WHO'S IN IT — found footage, cast (app/lib/footage-cast.ts; its roster: app/lib/footage-cast.server.ts).
 *
 * The owner, 2026-12-12: "Can you cast who is in the vhs tapes and ring door bells btw".
 *
 * Held here: who may be cast (never a cartoon, never a child) and what is trusted of a cast (an own-site portrait, an id,
 * a look of words); the cast carried by every way a found-footage piece is queued; the cast's look as THE THING, word for
 * word, in every writer's brief and in the outline; its portrait named as the reference picture; the default thing —
 * nobody cast — an ordinary-looking person with one or two wrongnesses, and never the bald chalk-white black-socketed
 * movie monster the model kept drawing; and, as source pins, the roster's order and gate, the page's one pick, the
 * action reading the id back against the shop's own roster, and the queue carrying it to every maker.
 *
 * Every name in a fixture is made up and says TEST, or is a stock figure. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { CAST_LOOK_MAX, THING_NEVER, THING_PERSON, castBrief, castHeld, castIsChild, castJob, castRecord, castThing, castable, cleanFootageCast } from "../app/lib/footage-cast.ts";
import { footageFilmJob, footageOutlineBrief, footageScenePrompt, castOutline } from "../app/lib/footage-film.ts";
import { TAKE_WRONG, footageJob, takeStillPrompt, takeWriterBrief } from "../app/lib/take.ts";
import { HOUSE_ROOMS, houseWriterBrief } from "../app/lib/house-cam.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const TEST_CAST = { id: "crook", name: "Crook", look: "a gaunt TEST woman whose arms are far too long, in a torn grey nightdress, barefoot", pic: "/avatars/crook_0.jpg?v=3", moves: "jerks and snaps between poses" };
const IDEA = "My TEST flatmate filmed the hallway at night and something was standing at the end of it";

test("WHO MAY BE CAST: never a cartoon, never a child — and 'young' alone is an adult in their twenties", () => {
  for (const kid of ["a little girl in a nightie", "a TEST child of eight", "a 12-year-old boy", "two toddlers", "a teenager in a hoodie", "a schoolgirl", "a baby"]) assert.ok(castIsChild(kid), kid);
  for (const adult of ["a young man in his twenties", "a tall pale woman", "an old man in a cardigan", "a 30-year-old nurse"]) assert.ok(!castIsChild(adult), adult);
  assert.ok(!castable({ kind: "cartoon", desc: "a cheerful TEST fox" }), "the kids' characters are never the thing");
  assert.ok(!castable({ kind: "person", desc: "a TEST child in pyjamas" }));
  assert.ok(castable({ kind: "monster", desc: "a gaunt woman with long arms" }) && castable({ kind: "person", desc: "a young man in a denim jacket" }));
});

test("WHAT IS TRUSTED OF A CAST: an id, a name, a look of words, a portrait on our own site — anything else is nobody", () => {
  const c = cleanFootageCast(TEST_CAST);
  assert.deepEqual(c, TEST_CAST);
  assert.deepEqual(cleanFootageCast(JSON.stringify(TEST_CAST)), TEST_CAST, "as a job carries it");
  assert.equal(cleanFootageCast({ ...TEST_CAST, pic: "https://example.test/face.jpg" }), null, "a picture from anywhere else is never handed over as who somebody is");
  assert.equal(cleanFootageCast({ ...TEST_CAST, pic: "/avatars/../../etc/passwd" }), null);
  assert.equal(cleanFootageCast({ ...TEST_CAST, id: "bad id; drop" }), null);
  assert.equal(cleanFootageCast({ ...TEST_CAST, look: "short" }), null, "a look too thin to draw from");
  assert.equal(cleanFootageCast({ ...TEST_CAST, look: "a TEST little girl in a nightdress" }), null, "never a child, whatever the payload says");
  assert.equal(cleanFootageCast({ ...TEST_CAST, name: "" }), null);
  for (const nothing of [null, undefined, "", "{", "[]", 7]) assert.equal(cleanFootageCast(nothing), null);
  assert.ok(cleanFootageCast({ ...TEST_CAST, pic: "/renders/abc123.png" }), "a shop's own registered character's portrait");
  assert.ok(cleanFootageCast({ ...TEST_CAST, look: `"${"x".repeat(600)}"` })!.look.length <= CAST_LOOK_MAX, "the look is THE THING's own length, and quotes are taken out");
  // what a job carries, and what the piece keeps
  assert.deepEqual(castJob(null), {});
  assert.deepEqual(JSON.parse(castJob(TEST_CAST).takeCast!), TEST_CAST);
  assert.deepEqual(castRecord(JSON.stringify(TEST_CAST)), { cast: { id: "crook", name: "Crook" } });
  assert.deepEqual(castRecord(undefined), {});
});

test("THE CAST IS THE THING: its look word for word (and how it moves), in every writer's brief — never re-invented, never named, never speaking", () => {
  const thing = castThing(TEST_CAST);
  assert.equal(thing, "a gaunt TEST woman whose arms are far too long, in a torn grey nightdress, barefoot. It moves like this: jerks and snaps between poses.");
  assert.ok(castThing({ ...TEST_CAST, look: "y".repeat(280), moves: "z".repeat(120) }).length <= CAST_LOOK_MAX);
  const brief = castBrief(TEST_CAST);
  assert.ok(brief.includes(`"${thing}"`) && brief.includes("word for word") && brief.includes("never give it a name") && brief.includes("It never speaks."));
  // one take, a house take, a film's outline — the cast replaces the invented thing
  const take = takeWriterBrief(IDEA, "vhs", undefined, TEST_CAST);
  const house = houseWriterBrief(IDEA, HOUSE_ROOMS[0], undefined, TEST_CAST);
  const outline = footageOutlineBrief(IDEA, "vhs", 3, undefined, null, false, undefined, TEST_CAST);
  for (const [name, b] of [["take", take], ["house", house], ["outline", outline]] as const) {
    assert.ok(b.includes(brief), `${name}: the cast is the thing`);
    assert.ok(!b.includes(THING_PERSON), `${name}: and the writer is not told to invent one`);
  }
  // the outline the writer returns is held to the cast's words, whatever it wrote
  const o = { kind: "scare", camera: "vhs", aspect: "16:9", place: "a TEST bedroom", thing: "something the writer made up" } as const;
  assert.equal(castOutline(o, cleanFootageCast(TEST_CAST)).thing, thing);
  assert.equal(castOutline(o, null), o, "nobody cast: the writer's own thing, untouched");
});

test("NOBODY CAST — THE DEFAULT THING: an ordinary-looking person, one or two exact wrongnesses, and never the movie monster", () => {
  assert.ok(THING_PERSON.includes("an ordinary-looking living person — normal skin and hair, real everyday clothes — with ONE or TWO exact wrongnesses and no more") && THING_PERSON.includes(THING_NEVER));
  assert.ok(THING_NEVER.includes("Never a bald chalk-white head, never black empty eye sockets, never glowing eyes"));
  assert.ok(TAKE_WRONG.includes("an ordinary living person — normal skin and hair, real everyday clothes") && TAKE_WRONG.includes(THING_NEVER), "every seen picture is told it too");
  for (const b of [takeWriterBrief(IDEA, "vhs"), houseWriterBrief(IDEA, HOUSE_ROOMS[0]), footageOutlineBrief(IDEA, "vhs", 3)]) {
    assert.ok(b.includes(THING_PERSON), "the writers are told what the thing is");
    for (const gone of ["dark sockets", "candle wax", "waxy and bloodless"]) assert.ok(!b.includes(gone), `no "${gone}" — it drew the chalk-white monster`);
  }
  for (const gone of ["dark sockets", "candle wax", "waxy and bloodless"]) assert.ok(!TAKE_WRONG.includes(gone), gone);
});

test("THE CAST'S PORTRAIT IS NAMED AS THE REFERENCE PICTURE: one take's still, a film's thing moment, its other seen moments", () => {
  // one take's still: the portrait is the only reference, and it is held to it instead of the default wrongness
  const still = takeStillPrompt({ still: "She is standing at the end of the TEST hallway.", genre: "horror" }, "16:9", true);
  assert.ok(still.includes(castHeld("the reference image")) && !still.includes(TAKE_WRONG));
  assert.ok(takeStillPrompt({ still: "She is standing at the end of the TEST hallway.", genre: "horror" }, "16:9").includes(TAKE_WRONG), "nobody cast: as before");
  const o = castOutline({ kind: "scare", camera: "vhs", aspect: "16:9", place: "a TEST bedroom with a floral quilt", thing: "x" }, cleanFootageCast(TEST_CAST));
  const m = { still: "She crawls out from under the bed.", seen: true, who: "she" };
  // the place and the portrait: "the second reference image"
  const two = footageScenePrompt(o, m, 2, { on: true });
  assert.ok(two.includes(castHeld("the second reference image")) && !two.includes(TAKE_WRONG));
  // the portrait alone (the thing's first moment, no place yet): "the reference image" — and no "same place as" wording
  const only = footageScenePrompt(o, m, 0, { on: true, only: true });
  assert.ok(only.includes(castHeld("the reference image")) && !only.includes("SAME place"));
  // a moment where it is not seen: the portrait is never named
  const unseen = footageScenePrompt(o, { ...m, seen: false }, 2, { on: true });
  assert.ok(!unseen.includes("It is EXACTLY the one in"));
});

test("THE CAST RIDES EVERY JOB: one take, a film, a film cut to one moment — and nothing at all when nobody was picked", () => {
  const form = { scare: "own", own: IDEA, camera: "vhs" };
  const cast = cleanFootageCast(TEST_CAST);
  const one = footageJob({ ...form, cast });
  assert.ok(one.ok && JSON.parse(String(one.payload.takeCast)).id === "crook");
  const none = footageJob(form);
  assert.ok(none.ok && !("takeCast" in none.payload), "nobody picked: today's payload");
  for (const moments of ["1", "3"]) {
    const j = footageFilmJob({ ...form, moments, cast });
    assert.ok(j.ok && JSON.parse(String(j.payload.takeCast)).id === "crook", `moments ${moments}`);
  }
});

test("wiring: the roster (figures and legends first, the preview gate kept, actors, the shop's READY own), the page's one pick, the action, the queue, the makers", () => {
  const srv = read("app/lib/footage-cast.server.ts");
  assert.ok(srv.includes('stockCharactersFor(admin).filter((a) => a.kind === "monster" || a.legend).filter(castable)'), "the stock figures, behind the gate stockCharactersFor keeps");
  assert.ok(srv.includes("LIVE_AVATARS.filter(castable)") && srv.includes('if (c.status !== "ready" || !c.img || !castable(c)) continue;'));
  assert.ok(srv.indexOf('group: "figures"') < srv.indexOf('group: "actors"') && srv.indexOf('group: "actors"') < srv.indexOf('group: "yours"'));
  assert.ok(srv.includes("const f = (await rosterOf(shopId, admin)).find((x) => x.id === want);"), "the id is read back against the shop's own roster");
  // the page: one row inside card 1, a hidden field in every form, and the id only
  const ui = read("app/routes/web.found-footage.tsx");
  assert.ok(ui.includes("<CastPick roster={d.castRoster} value={castId}"));
  assert.equal(ui.split('{castId ? <input type="hidden" name="cast" value={castId} /> : null}').length - 1, 3, "the writer's form, one take's, the reel's");
  assert.ok(ui.includes('const [castId, setCastId] = useState("");'), "nobody, unless they pick");
  assert.ok(ui.includes("footageCastRoster(shop.id, isAdminEmail(account.email))") && ui.includes('footageCastFor(shop.id, isAdminEmail(account.email), form.get("cast"))'));
  assert.ok(ui.includes("writer.writeFootageOutline({ ...ask, cast: await castOf() })") && ui.split("cast: await castOf() }").length - 1 === 3);
  // the queue hands it to every maker
  const q = read("app/lib/job-queue.server.ts");
  assert.equal(q.split('cast: ck("takeCast")').length - 1, 3, "a film, a house take, one take");
  const ff = read("app/lib/footage-film.server.ts");
  assert.ok(ff.includes("const cast = cleanFootageCast(opts.cast);") && ff.includes("const givenThing = cast?.pic || carriedThing;"));
  assert.ok(read("app/lib/take.server.ts").includes("...(cast ? { image_input: [imageRef(base, cast.pic)] } : {})"));
  { const srv = read("app/lib/house-take.server.ts"); assert.ok(srv.includes('const known = o.thingPic || castPic || thingImg(house, scare.thing.key);') && srv.includes('const castPic = o.scare ? "" : cleanFootageCast(o.cast)?.pic || "";') && srv.includes('const held = known && known === castPic ? ` ${castHeld("the second reference image")}` : "";')); }
  // every new word, in every language
  const dict = read("app/lib/ui-i18n-dict.ts");
  for (const w of ["The writer picks", "Figures & legends", "Actors", "Your characters", "{name} is the one on the tape. They never speak.", "Nobody picked — the writer invents who it is."]) assert.equal(dict.split(`  ${JSON.stringify(w)}:`).length - 1, 5, w);
});
