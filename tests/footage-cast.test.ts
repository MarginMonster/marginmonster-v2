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
import { CAST_LOOK_MAX, CHILD_SAFE, CHILD_SAFE_PICTURE, THING_NEVER, THING_PERSON, castBrief, castHeld, castIsChild, castJob, castPictured, castRecord, castThing, castable, childSafe, cleanFootageCast, FAR_PICTURE, farPicture } from "../app/lib/footage-cast.ts";
import { FOOTAGE_BUILD, footageDirectionBrief, footageFilmJob, footageOutlineBrief, footageScenePrompt, castOutline } from "../app/lib/footage-film.ts";
import { TAKE_WRONG, footageJob, takeOpensPrompt, takePrompt, takeStillPrompt, takeWriterBrief } from "../app/lib/take.ts";
import { HOUSE_ROOMS, houseTakePrompt, houseWriterBrief } from "../app/lib/house-cam.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const TEST_CAST = { id: "crook", name: "Crook", look: "a gaunt TEST woman whose arms are far too long, in a torn grey nightdress, barefoot", pic: "/avatars/crook_0.jpg?v=3", moves: "jerks and snaps between poses" };
const IDEA = "My TEST flatmate filmed the hallway at night and something was standing at the end of it";

test("WHO MAY BE CAST: anybody real, never a cartoon — a child may be picked (the owner, 2026-12-12: \"Kids are okay as long as not sexualized or tortured\"), and 'young' alone is an adult in their twenties", () => {
  for (const kid of ["a little girl in a nightie", "a TEST child of eight", "a 12-year-old boy", "two toddlers", "a teenager in a hoodie", "a schoolgirl", "a baby"]) assert.ok(castIsChild(kid), kid);
  for (const adult of ["a young man in his twenties", "a tall pale woman", "an old man in a cardigan", "a 30-year-old nurse"]) assert.ok(!castIsChild(adult), adult);
  assert.ok(!castable({ kind: "cartoon", desc: "a cheerful TEST fox" }), "a drawn character is never in found footage");
  assert.ok(castable({ kind: "person", desc: "a TEST child in pyjamas" }), "a child may be picked");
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
  // a child: kept, marked — in the film as themselves, never THE THING, their portrait never handed over as the thing's
  const kid = cleanFootageCast({ ...TEST_CAST, id: "custom:kid", name: "TEST Kid", look: "a TEST little girl of seven in a yellow party dress" })!;
  assert.equal(kid.child, true);
  assert.equal(castPictured(kid), null);
  assert.equal(castPictured(cleanFootageCast(TEST_CAST))?.pic, TEST_CAST.pic);
  const kb = castBrief(kid);
  assert.ok(kb.startsWith("A CHILD IS IN IT, as themselves") && kb.includes("NOT the thing: nothing is wrong with them, nothing is done to them") && kb.includes(CHILD_SAFE));
  const o0 = { kind: "scare", camera: "vhs", aspect: "16:9", place: "a TEST kitchen", thing: "a TEST thin man in a brown coat" } as const;
  assert.equal(castOutline(o0, kid), o0, "a child's words are never THE THING's");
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
  assert.equal(thing, "a gaunt TEST woman whose arms are far too long, in a torn grey nightdress, barefoot. Only where the idea does not say how it moves, it moves like this: jerks and snaps between poses — the idea's own words for how (slowly, suddenly…) always win.");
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
  assert.ok(ui.includes("footageCastRoster(shop.id, isAdminEmail(account.email))") && ui.includes('cast.footageCastFor(shop.id, admin, form.get("cast"))'));
  assert.ok(ui.includes("const outline = await writer.writeFootageOutline({ ...ask, cast, nobody: nobodyPov });") && ui.includes("const cast = await castOf(surprise());") && ui.includes("cast: await castOf(surprise()) }") && ui.includes("cast: await castOf(cleanFootageOutline(form.get(\"outline\"))?.thing.trim() ? surprise() : undefined) }"));
  // the queue hands it to every maker
  const q = read("app/lib/job-queue.server.ts");
  assert.equal(q.split('cast: ck("takeCast")').length - 1, 3, "a film, a house take, one take");
  const ff = read("app/lib/footage-film.server.ts");
  assert.ok(ff.includes("const cast = cleanFootageCast(opts.cast);") && ff.includes("const pictured = castPictured(cast);") && ff.includes("const givenThing = pictured?.pic || carriedThing;"));
  assert.ok(read("app/lib/take.server.ts").includes("...(pictured ? { image_input: [imageRef(base, pictured.pic)] } : {})"));
  { const srv = read("app/lib/house-take.server.ts"); assert.ok(srv.includes('const known = o.thingPic || castPic || thingImg(house, scare.thing.key);') && srv.includes('const castPic = o.scare || scare.uncast ? "" : castPictured(cleanFootageCast(o.cast))?.pic || "";') && srv.includes('const theirs = !!known && (known === castPic || !!figCast);') && srv.includes('const held = theirs ? ` ${castHeld("the second reference image", placeLightWords({ camera: "house", tod: o.tod, ir }), pose)}` : castNow && !castPictured(castNow) ? ` WHO IT IS — exactly this, word for word: ${castWords(castNow)}.` : "";')); }
  // every new word, in every language
  const dict = read("app/lib/ui-i18n-dict.ts");
  for (const w of ["Surprise me", "Figures & legends", "Actors", "Your characters", "{name} is the one on the tape. They never speak.", "Nobody picked — one of the monsters is cast at random. You'll see who before it's filmed."]) assert.equal(dict.split(`  ${JSON.stringify(w)}:`).length - 1, 5, w);
});

/* ---- FREE SCENES + THE KIDS RULE (the owner, 2026-12-12) ----
 * "if prompted for example 'camcorder recording of a kids birthday with something headglitching the hallway door frame'
 * it needs to be able to do this. Kids are okay as long as not sexualized or tortured." */
const BIRTHDAY = "camcorder recording of a kids birthday with something headglitching the hallway door frame";

test("THE KIDS RULE is said once, plainly, to every writer — and to every picture and motion prompt with a child in it (and to none without)", () => {
  assert.ok(CHILD_SAFE.includes("never sexualized, never shown being hurt, tortured, grabbed or killed, and never the body the wrongness is done to") && CHILD_SAFE.includes("what the CAMERA sees that the child does not"));
  for (const b of [footageOutlineBrief(BIRTHDAY, "camcorder", 3), takeWriterBrief(BIRTHDAY, "camcorder"), houseWriterBrief(BIRTHDAY, HOUSE_ROOMS[0])]) assert.equal(b.split(CHILD_SAFE).length - 1, 1, "once");
  assert.equal(childSafe("kids round a cake"), ` ${CHILD_SAFE_PICTURE}`);
  assert.equal(childSafe("an empty hallway", "a man in a coat"), "");
  assert.ok(takeStillPrompt({ still: "Five kids round a birthday cake at the kitchen table.", genre: "horror" }, "16:9").includes(CHILD_SAFE_PICTURE));
  assert.ok(!takeStillPrompt({ still: "An empty hallway at night.", genre: "horror" }, "16:9").includes(CHILD_SAFE_PICTURE));
  assert.ok(houseTakePrompt({ beats: ["A little boy sleeps in the bed."], never: "It never runs.", sound: "a fan" }).includes(CHILD_SAFE_PICTURE));
  const o = { kind: "scare", camera: "camcorder", aspect: "16:9", place: "A TEST kitchen with balloons; six children in party hats round the table.", thing: "a thin pale man" } as const;
  assert.ok(footageScenePrompt(o, { still: "The kids lean in to blow out the candles.", seen: false }, 1).includes(CHILD_SAFE_PICTURE));
});

test("FREE SCENES — the birthday idea, as written: the people fill the frame, the thing is small, far and brief, and nothing in the briefs contradicts it", () => {
  // the outline: people who are not the thing, once; a glimpse stays a glimpse; the face-filling end only when the idea brings it close
  const ob = footageOutlineBrief(BIRTHDAY, "camcorder", 3);
  assert.ok(ob.includes(`THE IDEA: ${BIRTHDAY}`));
  assert.ok(ob.includes("AND THE PEOPLE IN IT WHO ARE NOT THE THING, when THE IDEA has any (a family, kids round a birthday cake, guests)"));
  assert.ok(ob.includes("A THING THE IDEA KEEPS SMALL, FAR OR BRIEF (a head leaning out past a door frame for a second, then gone") && ob.includes("it never approaches"));
  assert.ok(ob.includes("AND WHEN THE IDEA BRINGS IT CLOSE, IT IS SEEN") && ob.includes("A face fills the frame ONLY when THE IDEA asks for it."));
  assert.ok(!ob.includes("AND IT IS SEEN: in the last moment"), "the close-up end no longer binds every film");
  assert.ok(ob.includes("A scare is at night, or somewhere dark, unless THE IDEA says otherwise (a party, a birthday: the room's own light)."));
  assert.ok(FOOTAGE_BUILD.includes("never in how close it comes to the lens"));
  // one take: the way in may hold the people; a glimpse may snap back; it comes at the lens only when the idea keeps it neither small nor brief
  const tb = takeWriterBrief(BIRTHDAY, "camcorder");
  assert.ok(tb.includes("THE IDEA DECIDES THE SCENE") && tb.includes("a \"headglitch\"") && tb.includes("it never approaches"));
  assert.ok(!tb.includes("and nobody is in the picture.") && !tb.includes("same place with NOBODY in it, in one or two sentences"));
  assert.ok(tb.includes("Only when the idea gives no ending and does not keep the thing small, far or brief does IT COME"));
  assert.ok(tb.includes("(The one exception is a glimpse THE IDEA asks for: a head that snaps back out of sight, once.)"));
  // the direction of a film: a glimpse stays a glimpse, the people are the same people
  const outline = { v: 1 as const, title: "TEST Party", camera: "camcorder" as const, aspect: "16:9" as const, kind: "scare" as const, place: "A TEST kitchen with balloons; six children in party hats round the table, a mum in a green cardigan.", thing: "a thin man in a brown coat",
    moments: [{ when: "4:12 PM", line: "The kids sing round the cake; behind them a head leans out past the hallway door frame and snaps back.", seconds: 8 }, { when: "4:13 PM", line: "Candles out; the doorway is empty.", seconds: 8 }] };
  const db = footageDirectionBrief(outline as never);
  assert.ok(db.includes("A GLIMPSE STAYS A GLIMPSE") && db.includes("snapping back out of sight") && db.includes("the same people in every moment") && db.includes(CHILD_SAFE));
  // the pictures: a way in with the kids keeps them; the motion lets the snap-back through
  const opens = takeOpensPrompt({ opens: "The kids round the kitchen table in party hats, the cake in the middle.", genre: "horror" }, "16:9");
  assert.ok(opens.includes("Only the people these words name are in the picture") && !opens.includes("NOBODY is in the picture") && opens.includes(CHILD_SAFE_PICTURE));
  assert.ok(takeOpensPrompt({ opens: "The empty hallway floor.", genre: "horror" }, "16:9").includes("NOBODY is in the picture"), "a way in with nobody named: as before");
  const take = { title: "TEST", who: "the head", still: "Kids round a birthday cake; far behind them, a man's head leans out past the hallway door frame.", opens: "The kids round the table.", first: "the camera pans along the table", finds: "drifts to the hallway behind them",
    beats: ["The kids sing; far behind them a head leans out past the door frame.", "It stays there one second, looking.", "It snaps back out of sight."], says: [], asks: "found", ends: "stays", sound: "singing" };
  const tp = takePrompt(take as never, "camcorder");
  assert.ok(tp.includes("never comes toward the camera — its one quick movement is the one above") && tp.includes(CHILD_SAFE_PICTURE));
  assert.ok(!takePrompt({ ...take, beats: ["It stands still.", "Its head tilts.", "It comes closer."], still: "A figure in the hall." } as never, "camcorder").includes("its one quick movement"), "no glimpse: as before");
  assert.ok(!castIsChild(BIRTHDAY.replace("kids", "")), "(the idea's child word is 'kids')");
  // a still that keeps it far or peeking is told so outright (the first test draw stood it mid-size at a near door)
  assert.ok(farPicture("far behind them a head leans out past the door frame").startsWith(` ${FAR_PICTURE} `));
  assert.equal(farPicture("it stands at the foot of the bed"), "");
  assert.ok(takeStillPrompt({ still: take.still, genre: "horror" }, "16:9").includes(FAR_PICTURE) && footageScenePrompt(outline as never, { still: take.still, seen: true }, 1).includes(FAR_PICTURE));
  assert.ok(!footageScenePrompt(outline as never, { still: take.still, seen: false }, 1).includes(FAR_PICTURE), "not seen: never named");
});
