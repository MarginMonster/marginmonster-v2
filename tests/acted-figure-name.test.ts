/* ONE NAME FOR THE IDEA'S OWN FIGURE — 2026-12-02, the live writer on build b0aafe07, through the customer's Horror room, stock
 * VALENTINA + JAMAL, 13 acted shots, the nurse idea (IDEA, below). Two runs ten minutes apart cast the patient as
 *   14:00Z "The Corner's Own Note": "THE PATIENT IN BED NINE's role, named here as CORDELIA, a frail woman in her eighties with…"
 *   14:10Z "The Pillow Note":       "THE PATIENT IN BED NINE's own patient (as the idea names her: the old patient in bed nine)"
 * and the treatment's figure became "THE PATIENT IN BED NINE's role" / "THE PATIENT IN BED NINE's own patient". No code wrote it:
 * it is the PLAN's own third "cast" entry. The plan was told two things at once — FIGURE_PLAN: "its name exactly as the idea calls
 * it"; and, since the shop had rendered two nurse films whose third entry was "THE PATIENT IN BED NINE" (SEVENTH and EIGHTH below,
 * copied from writer-lab live-after/nurse-13b-rendered.json and live-after2/nurse-13c.json), freshBrief's "Never one of these, which
 * this maker's stories have already used …: THE PATIENT IN BED NINE". It glued the two. Everything before an entry's first comma is
 * the figure's NAME (entryName), so the glued head went to every scene, the held ending and the Cast card — and VISUALs that called
 * her Cordelia were "not SEEN": R2 and R3 fired on a fault that was not there.
 * Held here: the never-list as live built it, and without the idea's own words; the glued entries made ONE name, their look kept;
 * every clean entry the live writer has sent for this idea (ETTA, GOLDIE, THE OLD PATIENT IN BED NINE, THE PATIENT IN BED NINE, the
 * old patient in bed nine) left exactly as it came; and ACTED_FIGURE_NAME=off held to the old answer. Pure: nothing is drawn or
 * asked; nothing is read but this checkout's film-engine source. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { FIGURE_ONE_NAME, FIGURE_PLAN, castFigureNamed, entryName, figureEntryOf, figureNameOn, figureRenamed, figureUnglued, heldFaults } from "../app/lib/acted-grammar.ts";
import { freshBrief, namesToAvoid, usedBefore, type Fresh } from "../app/lib/story-variety.ts";

const IDEA = "Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow";
const PAIR = ["VALENTINA", "JAMAL"];
const VALENTINA = "VALENTINA, a glamorous Latina woman in her late twenties with voluminous dark waves";
const JAMAL = "JAMAL, a magnetic Black man in his early thirties with a big joyful laugh";
/** the seventh film (rendered) and the eighth — their treatments' title and cast, word for word */
const SEVENTH = { title: "The Hollow Between Shifts", cast: [VALENTINA, JAMAL, "THE PATIENT IN BED NINE — a frail elderly woman, thin white hair, sunken eyes with one wet glint catching the light, wearing a pale hospital gown, sitting unnaturally still"] };
const EIGHTH = { title: "The Note Under Nine", cast: [VALENTINA, JAMAL, "THE PATIENT IN BED NINE, an old woman, thin white hair pinned back, deep-lined face, wearing a pale hospital gown, who never speaks and sits perfectly still, always facing the dark corner of her room"] };
/** the third entries the live writer sent for this idea before (13d ETTA, 13e, 13f GOLDIE — live-after2; nurse-4 — live-after) */
const CLEAN = [
  SEVENTH.cast[2], EIGHTH.cast[2],
  "ETTA, the old patient in bed nine — a frail woman in her eighties with thin white hair, sunken eyes with one wet glint, wearing a pale hospital gown, who never speaks and holds perfectly still",
  "THE OLD PATIENT IN BED NINE, a frail woman in her eighties with thin white hair and sunken eyes with one wet glint, wearing a pale hospital gown, who stands and sits unnaturally still",
  "GOLDIE, the old patient in bed nine, a frail woman in her eighties with thin white hair and sunken eyes, wearing a faded hospital gown, who never blinks when she stares",
  "the old patient in bed nine, a frail woman in her eighties with thin white hair and a hospital gown, her skin oddly pale as old candle wax",
  // (…and figures of other ideas whose names are possessive, bracketed or a creature's)
  "THE KEEPER'S DAUGHTER, a pale girl of ten in a wet white nightdress, barefoot",
  "THE FARMER'S OWN SON, a thin boy of twelve in muddy overalls",
  "THE WOMAN IN THE LAKE (seen only from the shoulders up), a drowned woman with long black hair",
  "THE GUEST, an elderly man in a buttoned nightshirt",
];
/** the two glued entries, as live sent them (14:00Z's look after "with" as the code lens's e2e replay had it) */
const GLUED_1400 = "THE PATIENT IN BED NINE's role, named here as CORDELIA, a frail woman in her eighties with thin white hair and sunken eyes, wearing a faded hospital gown";
const GLUED_1410 = "THE PATIENT IN BED NINE's own patient (as the idea names her: the old patient in bed nine)";

type Scene = { visual: string; caption?: string; where?: string; beat?: string; thing?: string; reads?: string; solo?: string };
/** The Corner Keeps Her (live-after2/nurse-13f.json, word for word) — GOLDIE */
const ROOM = "room nine, a quiet patient room with one dark corner the light never reaches", HALL = "a dim hospital ward hallway at night, fluorescent lights humming";
const GOLDIE_ACTS = [
  { what: "VALENTINA and JAMAL do their rounds and glance in on GOLDIE, who sits up rigid in bed nine, silent, her eyes fixed on the dark corner of the room as always. JAMAL jokes to ease the quiet, but VALENTINA notices the corner seems darker than usual and GOLDIE's stare more intense. They move on down the hallway, the image of her fixed gaze lingering between them.", where: ROOM },
  { what: "VALENTINA ALONE: at 2:30 she walks the hallway to check bed nine and finds the bed empty, the sheets undisturbed as if GOLDIE simply rose without a sound. Under the pillow she finds a folded note in shaky handwriting, and reading it her hands begin to tremble. She calls out for JAMAL, who comes running down the hallway toward her voice.", where: HALL },
  { what: "JAMAL reads the note over VALENTINA's shoulder: it says the corner was never empty and she was only keeping watch so it wouldn't move. They turn together toward the dark corner of the room, and standing there now, silent and still, is GOLDIE herself, facing the wall instead of them, exactly where she always stared.", where: ROOM },
];
const GOLDIE_SCENES: Scene[] = [{"visual":"Valentina and Jamal ease open the door of room nine, Jamal wheeling the medication cart slowly inside.","where":ROOM,"beat":"hold"},{"visual":"Jamal taps a clipboard against his palm, nodding toward Goldie, who sits rigid, eyes fixed on the corner.","caption":"JAMAL: She's giving that wall more attention than she's ever given either of us, I swear.","where":ROOM,"beat":"two"},{"visual":"Valentina and Jamal glance toward Goldie across the room, who sits unmoving, staring into the dark corner.","caption":"VALENTINA: She hasn't blinked once since we walked in, and look how dark that corner's gotten.","where":ROOM,"beat":"two"},{"visual":"Valentina's hand hovers near the light switch on the wall, not quite touching the dimmed corner's edge.","where":ROOM,"beat":"react"},{"visual":"Jamal eases the cart back from bed nine, and he and Valentina step together toward the hallway door.","caption":"JAMAL: Come on, let's finish the round. She's just old and tired, that's all it is.","where":ROOM,"beat":"two"},{"visual":"Valentina walks alone down the ward hallway, fluorescent lights humming, toward bed nine's room.","caption":"VALENTINA: It's half past two already, I should've checked on her an hour ago.","where":HALL,"solo":"VALENTINA"},{"visual":"A close insert of a digital wall clock in the hallway, its red digits glowing.","where":HALL,"beat":"insert","thing":"a digital wall clock showing red digits","reads":"2:30","solo":"VALENTINA"},{"visual":"Valentina stands by an empty bed wheeled into the hallway, sheets flat and undisturbed, no body in it.","caption":"VALENTINA: The sheets haven't even moved, like she just stood up and floated off.","where":HALL,"solo":"VALENTINA"},{"visual":"The trembling hand lifts a folded note from beneath the flattened pillow on the empty bed.","where":HALL,"beat":"insert","thing":"a folded note in shaky handwriting","solo":"VALENTINA"},{"visual":"Jamal leans close as Valentina unfolds the note fully, both of them reading it in room nine, a quiet patient room with one dark corner the light never reaches.","caption":"JAMAL: It says the corner was never empty, she says she was only keeping watch.","where":ROOM},{"visual":"Valentina's hand tightens on the note in room nine, a quiet patient room with one dark corner the light never reaches, her eyes lifting toward the corner.","caption":"VALENTINA: She watched it so it wouldn't move, that's what she's telling us.","where":ROOM},{"visual":"Jamal and Valentina turn together toward the dark corner of room nine, a quiet patient room with one dark corner the light never reaches, and go still.","where":ROOM,"beat":"hold"},{"visual":"In the dark corner of room nine, a quiet patient room with one dark corner the light never reaches, GOLDIE stands facing the wall, thin white hair unmoving, sunken eyes unseen, her head tilting slowly toward them.","where":ROOM}];
/** …the same film with 14:00Z's dealt name (its visuals called her Cordelia), and with 14:10Z's (THE PATIENT IN BED NINE) */
const renamed = <T extends { visual?: string; what?: string }>(xs: T[], to: string): T[] => xs.map((x) => JSON.parse(JSON.stringify(x).replace(/Goldie|GOLDIE/g, to)));
const CORDELIA_SCENES = renamed(GOLDIE_SCENES, "Cordelia"), CORDELIA_ACTS = renamed(GOLDIE_ACTS, "CORDELIA");
const PATIENT_SCENES = renamed(GOLDIE_SCENES, "THE PATIENT IN BED NINE");
const DEALT: Fresh = { names: { f: ["Cordelia", "Verity", "Lourdes", "Hana", "Farida"], m: ["Rhodri", "Idris", "Kenji", "Etienne", "Lubomir"], small: ["Tuck", "Crumb", "Inch"] }, hook: "start in the middle of something" };
const brief = (names: string[]): string => freshBrief({ template: "horror", fresh: DEALT, used: { ...usedBefore([{ bodyJson: { treatment: EIGHTH } }, { bodyJson: { treatment: SEVENTH } }]), names }, narrated: false, open: true, english: true });
const r23 = (scenes: Scene[], figure: string): string[] => heldFaults({ scenes, figure, early: true }).map((f) => f.rule).filter((r) => r === "R2" || r === "R3");

/* ═════════ THE CAUSE, AS LIVE BUILT IT ═════════ */

test("the cause · the shop's two rendered nurse films put the idea's own figure on the plan's never-list, beside FIGURE_PLAN's 'exactly as the idea calls it'", () => {
  const used = usedBefore([{ bodyJson: { treatment: EIGHTH } }, { bodyJson: { treatment: SEVENTH } }]);
  assert.deepEqual(used.names, ["VALENTINA", "JAMAL", "THE PATIENT IN BED NINE"]);
  // as film-engine.server.ts built it until now: only the chosen cast kept off the list
  const live = brief(used.names.filter((n) => !PAIR.some((k) => k.toLowerCase() === n.toLowerCase())));
  assert.ok(live.includes("Never one of these, which this maker's stories have already used, nor a name that sounds like one: THE PATIENT IN BED NINE."));
  assert.ok(live.includes("Cordelia"), "the name 14:00Z glued on was in the hand beside it");
  assert.ok(FIGURE_PLAN.includes("its name exactly as the idea calls it"));
});

test("the cause · a glued entry's whole head is read as the figure's NAME, and R2/R3 then miss the woman the film shows", () => {
  const cast = [VALENTINA, JAMAL, GLUED_1400];
  const head = entryName(figureEntryOf(cast, PAIR, { ending: CORDELIA_SCENES[12].visual, idea: IDEA }));
  assert.equal(head, "THE PATIENT IN BED NINE's role");
  assert.deepEqual(r23(CORDELIA_SCENES, head), ["R2", "R3"], "she is in shots 2, 3 and 13 — as Cordelia");
  assert.equal(entryName(GLUED_1410), "THE PATIENT IN BED NINE's own patient");
  // (the same film as GOLDIE held nothing)
  assert.deepEqual(r23(GOLDIE_SCENES, "GOLDIE"), []);
});

/* ═════════ 1 · THE IDEA'S OWN WORDS ARE NEVER ON THE NEVER-LIST ═════════ */

test("1 · namesToAvoid keeps the idea's own words off the list — and only them", () => {
  const used = usedBefore([{ bodyJson: { treatment: EIGHTH } }, { bodyJson: { treatment: SEVENTH } }]).names;
  assert.deepEqual(namesToAvoid(used, { keep: PAIR, idea: IDEA }), []);
  const fixed = brief(namesToAvoid(used, { keep: PAIR, idea: IDEA }));
  assert.ok(!/PATIENT IN BED NINE/i.test(fixed) && !fixed.includes("Never one of these"));
  // (said with or without its "old"; never somebody else's name — ETTA and GOLDIE stay used up)
  assert.deepEqual(namesToAvoid(["THE OLD PATIENT IN BED NINE", "ETTA", "GOLDIE", "Patient", "BED NINE", "THE NURSE IN BED TEN", "Dorian"], { keep: PAIR, idea: IDEA }), ["ETTA", "GOLDIE", "THE NURSE IN BED TEN", "Dorian"]);
  // no idea (ACTED_FIGURE_NAME=off): exactly the old filter
  const many = ["VALENTINA", "jamal", "THE PATIENT IN BED NINE", "ETTA", "Marla"];
  assert.deepEqual(namesToAvoid(many, { keep: PAIR }), many.filter((n) => !PAIR.some((k) => k.toLowerCase() === n.toLowerCase())));
  assert.deepEqual(namesToAvoid(many, { keep: PAIR, idea: "" }), namesToAvoid(many, { keep: PAIR }));
});

/* ═════════ 2 · THE PLAN IS TOLD THE NAME IS SAID ONE WAY ═════════ */

test("2 · FIGURE_ONE_NAME follows FIGURE_PLAN, which is unchanged", () => {
  assert.ok(FIGURE_ONE_NAME.includes("STARTS with the idea's own words for it") && FIGURE_ONE_NAME.includes("no second name, no possessive"));
  assert.ok(FIGURE_ONE_NAME.includes("for the people YOU invent — never for this one"));
  assert.ok(FIGURE_PLAN.startsWith("WHOSE FIGURE IT IS") && !FIGURE_PLAN.includes("THE FIGURE'S NAME"));
});

/* ═════════ 3 · A GLUED ENTRY IS MADE ONE NAME — THE ONE ITS FILM USES ═════════ */

test("3 · 14:00Z — the plan's scenes call her CORDELIA: she is CORDELIA, the patient in bed nine, her look kept", () => {
  const plan = castFigureNamed([VALENTINA, JAMAL, GLUED_1400], { chosen: PAIR, idea: IDEA, seen: CORDELIA_ACTS.map((a) => a.what), ending: CORDELIA_ACTS[2].what });
  assert.equal(plan.was, GLUED_1400);
  assert.equal(plan.name, "CORDELIA");
  assert.deepEqual(plan.cast, [VALENTINA, JAMAL, "CORDELIA, the patient in bed nine, a frail woman in her eighties with thin white hair and sunken eyes, wearing a faded hospital gown"]);
  // every reader of the figure now reads CORDELIA — and the held ending sees the woman the film shows
  const fig = entryName(figureEntryOf(plan.cast, PAIR, { ending: CORDELIA_SCENES[12].visual, idea: IDEA }));
  assert.equal(fig, "CORDELIA");
  assert.deepEqual(r23(CORDELIA_SCENES, fig), []);
  // (the same, read off the script's VISUALs — a film written in one answer)
  assert.equal(castFigureNamed([VALENTINA, JAMAL, GLUED_1400], { chosen: PAIR, idea: IDEA, seen: CORDELIA_SCENES.map((s) => s.visual) }).name, "CORDELIA");
});

test("3 · 14:10Z — the film calls her THE PATIENT IN BED NINE: that is her name, and nothing is invented for a look it never had", () => {
  const plan = castFigureNamed([VALENTINA, JAMAL, GLUED_1410], { chosen: PAIR, idea: IDEA, seen: PATIENT_SCENES.map((s) => s.visual) });
  assert.equal(plan.name, "THE PATIENT IN BED NINE");
  assert.deepEqual(plan.cast, [VALENTINA, JAMAL, "THE PATIENT IN BED NINE"]);
  assert.deepEqual(r23(PATIENT_SCENES, entryName(plan.cast[2])), []);
});

test("3 · which name: the one its film says — else its one word — else the second name given", () => {
  const nothing = figureUnglued(GLUED_1400, { seen: [] });
  assert.equal(nothing.name, "CORDELIA");
  // a film that only ever says "the old patient" keeps the role
  assert.equal(figureUnglued(GLUED_1400, { seen: ["Through the open door they see the old patient staring at her corner."] }).name, "THE PATIENT IN BED NINE");
  // other glue the same conflict makes
  assert.deepEqual(figureUnglued("THE PATIENT IN BED NINE's role — CORDELIA — a frail woman in a pale gown", { seen: ["Cordelia sits up in bed nine."] }), { entry: "CORDELIA, the patient in bed nine, a frail woman in a pale gown", name: "CORDELIA", head: "THE PATIENT IN BED NINE's role", was: "THE PATIENT IN BED NINE's role — CORDELIA — a frail woman in a pale gown" });
  assert.equal(figureUnglued("CORDELIA (as the idea names her: the old patient in bed nine), a frail woman in a pale gown", { seen: ["Cordelia sits up."] }).entry, "CORDELIA, the old patient in bed nine, a frail woman in a pale gown");
  assert.equal(figureUnglued("THE PATIENT IN BED NINE, named as the idea names it, a frail woman", { seen: [] }).entry, "THE PATIENT IN BED NINE, a frail woman");
  assert.equal(figureUnglued("THE PATIENT IN BED NINE's role", { seen: [] }).entry, "THE PATIENT IN BED NINE");
  // once is enough
  for (const g of [GLUED_1400, GLUED_1410]) { const a = figureUnglued(g, { seen: CORDELIA_SCENES.map((s) => s.visual) }); assert.equal(figureUnglued(a.entry, { seen: CORDELIA_SCENES.map((s) => s.visual) }).was, ""); }
});

test("3 · a VISUAL or a plan scene that wrote the glued head says the one name", () => {
  assert.equal(figureRenamed("Through the open door they see THE PATIENT IN BED NINE's role sitting up in bed.", "THE PATIENT IN BED NINE's role", "CORDELIA"), "Through the open door they see CORDELIA sitting up in bed.");
  assert.equal(figureRenamed("THE PATIENT IN BED NINE’s own patient stands in the corner.", "THE PATIENT IN BED NINE's own patient", "THE PATIENT IN BED NINE"), "THE PATIENT IN BED NINE stands in the corner.");
  assert.equal(figureRenamed("Cordelia stares at the corner.", "THE PATIENT IN BED NINE's role", "CORDELIA"), "Cordelia stares at the corner.");
});

test("3 · every clean entry the live writer has sent comes out exactly as it went in", () => {
  for (const e of CLEAN) {
    const f = figureUnglued(e, { seen: GOLDIE_SCENES.map((s) => s.visual) });
    assert.deepEqual([f.entry, f.was], [e, ""], e);
    const c = castFigureNamed([VALENTINA, JAMAL, e], { chosen: PAIR, idea: IDEA, seen: GOLDIE_ACTS.map((a) => a.what) });
    assert.deepEqual([c.cast, c.was, c.name], [[VALENTINA, JAMAL, e], "", entryName(e)], e);
  }
  // (a cast of the two: nothing to name)
  assert.deepEqual(castFigureNamed([VALENTINA, JAMAL], { chosen: PAIR, idea: IDEA }), { cast: [VALENTINA, JAMAL], name: "", head: "", was: "" });
});

/* ═════════ THE SWITCH, AND WHERE THE ENGINE ASKS ═════════ */

test("ACTED_FIGURE_NAME — on unless =off; film-engine.server.ts asks all three behind it, the plan's before any scene is written", () => {
  assert.equal(figureNameOn({}), true);
  assert.equal(figureNameOn({ ACTED_FIGURE_NAME: "on" }), true);
  assert.equal(figureNameOn({ ACTED_FIGURE_NAME: " OFF " }), false);
  const engine = fs.readFileSync(path.join(process.cwd(), "app", "lib", "film-engine.server.ts"), "utf8").replace(/\r\n/g, "\n");
  assert.ok(engine.includes("const avoidNames = namesToAvoid(usedByMaker.names, { keep: keptNames, idea: figureNameOn() ? topic : \"\" });"));
  assert.equal((engine.match(/names: avoidNames \}/g) || []).length, 2, "the hand is dealt, and the brief written, from the same list");
  assert.ok(!engine.includes("usedByMaker.names.filter("));
  assert.ok(engine.includes("ownFigure ? FIGURE_PLAN : \"\", ownFigure && figureNameOn() ? FIGURE_ONE_NAME : \"\","));
  const plan = engine.indexOf("const named = castFigureNamed(plan.cast,");
  assert.ok(plan > engine.indexOf("const cast3 = planFigureCast(") && plan < engine.indexOf("const planned: FilmPlan = plan;"));
  const script = engine.indexOf("const named = castFigureNamed(Array.isArray(parsed.cast)");
  assert.ok(script > engine.indexOf("if (!parsed) throw lastErr") && script < engine.indexOf("const castSaid = Array.isArray(parsed.cast) ? parsed.cast : [];"), "before the held check reads the cast");
  assert.equal((engine.match(/&& !actedThreat && figureNameOn\(\)\) \{/g) || []).length, 2);
});
