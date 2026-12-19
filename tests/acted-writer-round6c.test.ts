/* ROUND 6c — EVERY GENRE HELD; WHAT A SHOT SHOWED STAYS TRUE (2026-12-02: the live writer on build 6a782d57, through the
 * customer's own rooms — the writer lab's live-after2/ and FOLLOWUPS.md). Three scripts, copied word for word below:
 *   THRILLER — "The Figures Don't Lie" (live-after2/thriller-13a.json, the Thriller room, invented cast): its leather folder is shut in
 *              shot 4 and open in shot 7 with nobody opening it, and gone in shot 11 with nobody taking it (W1 · PROPS); Cordelia
 *              crosses to the door (5) and rests her hand beside the lamp (7), Radek stays seated (5) and grips the door handle (6)
 *              (W2 · POSITIONS). Its last shot speaks — a thriller may end on a line: horror's R3 is never asked of it (W5).
 *   COMEDY   — "Four Minutes to Walk", REBUILT from FOLLOWUPS.md W5 (the live script was not saved; stock cast OMAR and MEI for its
 *              invented best man and friend — round6c/fixtures/fault-comedy-13.json): MEI leaves unseen before OMAR's stretch alone
 *              (EXIT) and arrives twice, shots 9 and 10 (ARRIVE) — round 6's check, never run outside horror until now.
 *   CORNER   — "The Corner Keeps Her" (live-after2/nurse-13f.json, the Horror room): its place line pasted into shots 10–13 (W3), its
 *              act 2 set in the hallway while its own words have her at bed nine (W8, the plan) and "an empty bed wheeled into the
 *              hallway" (W8, PLACE).
 * And: COUNT (W6 — the missing shots ADDED in the same rewrite), ABSENT (W4 — named only when HEARD in the film's sound), E1 (a WHERE cut
 * whole), W7 (the better of a sighting's two takes). Every switch =off is held to the old answer. Pure: nothing is drawn, nothing
 * is read but this checkout's own source. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  absentFaults, absentUnnamedOn, arrivesTwice, countFaults, countHeldOn, endsScene, everyGenreOn, exitFaults, exitSeenOn, heldAsk, heldFaults,
  placeByWords, placeFaults, placeLineShort, placeShortOn, planPlaceByWords, planPlaceOn, positionFaults, positionsHeldOn, propFaults, propsHeldOn,
  sightRetakeOn, sightRetakePick, takeHeld, type HeldFault,
} from "../app/lib/acted-grammar.ts";
import { takePlan, whereCut } from "../app/lib/film-length.ts";

type Scene = { visual: string; caption?: string; where?: string; beat?: string; thing?: string; reads?: string; secs?: number; who?: string[]; solo?: string; feel?: string; tone?: string; button?: string };
type Script = { idea: string; cast: string[]; acts: Array<{ what: string; where: string; scenes: number }>; scenes: Scene[] };
/** The Figures Don't Lie (writer lab, live-after2/thriller-13a.json) */
const THRILLER: Script = {"idea":"An accountant shows his boss a mistake in the books after hours. It is not a mistake, and the doors lock from the security desk.","cast":["Radek, a lean 34-year-old accountant with combed-back dark hair, wire-rimmed glasses, a slightly rumpled grey button-down with the sleeves rolled, and a leather folder clutched to his chest","Cordelia, a composed 58-year-old executive with silver-streaked black hair pulled into a tight twist, sharp charcoal blazer, a thin gold watch, and a cold unreadable gaze behind red lipstick"],"acts":[{"what":"Radek lays an open ledger on Cordelia's desk after hours, pointing to a column that does not add up, wanting only her sign-off so he can go home. Cordelia studies the number too long, then asks him quietly who else has seen this page, and Radek realizes she already knows the figure by heart. The scene ends with her rising to the door and saying there is no mistake at all.","where":"a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, c","scenes":5},{"what":"Radek tries the door and finds it will not open, wanting out now more than he wants answers, while Cordelia wants him calm and listening. She tells him the doors lock from the security desk downstairs at her word, and that the real ledger has been running for years under his careful nose. The scene turns when Radek sees his own initials signed on transfers he never made, and understands the mistake she means is him.","where":"a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, c","scenes":4},{"what":"Radek wants a way out that does not end with him blamed, and Cordelia wants his silence bought or his signature taken either way. She slides a single clean page across the desk for him to sign, saying the doors open the moment it is done, and he realizes the folder he brought in is already gone from his hands. He signs it in the lamplight as the locks click open on their own, and only then he understands her first question was never about who saw the page, but who would be left holding it.","where":"a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, c","scenes":4}],"scenes":[{"visual":"Radek sets an open leather folder on the desk between them; Cordelia's hand rests flat beside the lamp.","where":"a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, c","beat":"hold","secs":8},{"visual":"Radek slides the folder closer and taps one column with his finger as Cordelia leans toward the lamp light.","caption":"Radek: There's a column here that won't balance, three nights running, and I need your signature to close it.","where":"a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, c","tone":"tired, eager to be done","beat":"two","feel":"worn out, just wanting to go home"},{"visual":"Cordelia's eyes stay fixed on the number far longer than the number should ever need.","where":"a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, c","beat":"react","who":["Cordelia"],"feel":"still, calculating behind stillness","secs":7},{"visual":"Cordelia closes the folder slowly under her palm and looks past it, straight at Radek.","caption":"Cordelia: Tell me exactly who else has laid eyes on this particular page tonight.","where":"a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, c","tone":"quiet, deliberate, too calm","beat":"over","feel":"controlled, already three steps ahead"},{"visual":"Cordelia rises and crosses to the door as Radek stays seated, folder now empty on the desk.","caption":"Cordelia: There is no mistake in that ledger at all, not one single figure.","where":"a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, c","tone":"flat, final, chilling","beat":"single","feel":"cold certainty, closing something"},{"visual":"Radek grips the door handle and shoves it twice, but the door stays sealed shut against the frame.","caption":"Radek: This door was open an hour ago, so open it again and let me leave now.","where":"a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, c","tone":"sharp, rising panic under control","beat":"two","feel":"frightened, trying to stay composed"},{"visual":"Cordelia rests her hand flat beside the lamp and slides the open folder an inch closer to Radek.","caption":"Cordelia: The doors lock from the security desk downstairs the moment I say one word.","where":"a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, c","tone":"calm, almost gentle, with quiet menace","beat":"two","feel":"in control, unhurried"},{"visual":"A finger lands on a transfer line in the open folder, tracing two small initials beside the figure.","where":"a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, c","beat":"insert","thing":"a transfer entry signed with small initials beside the number","secs":4},{"visual":"Radek stares down at his own initials on the transfer, his hand trembling against the open folder.","caption":"Radek: Those are my initials on a transfer I have never once signed in my life.","where":"a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, c","tone":"breathless, dawning horror","feel":"stunned, betrayed by his own hand"},{"visual":"Cordelia slides a single clean page across the desk to Radek, her hand lifting away from it slowly.","caption":"Cordelia: Sign this one page and the doors open the moment that pen lifts again.","where":"a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, c","tone":"calm, utterly certain","beat":"two","feel":"in control, patient"},{"visual":"Radek reaches for his leather folder beside him and finds only bare desk where it sat.","where":"a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, c","beat":"react","who":["Radek"],"feel":"cold shock, dawning understanding","secs":8},{"visual":"Radek drags the clean page closer under the lamp and presses the pen down to sign his name.","caption":"Radek: Tell me this ends it, tell me my name stops here tonight.","where":"a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, c","tone":"shaking, resigned","beat":"single","feel":"defeated, grasping for hope"},{"visual":"A sharp metal click sounds from the office doors as Cordelia watches Radek's pen lift off the signed page.","caption":"Cordelia: That first question was never who saw it, only who would keep it.","where":"a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, c","tone":"quiet, final, almost gentle","beat":"over","feel":"cold satisfaction"}]};
/** Four Minutes to Walk — rebuilt from FOLLOWUPS.md W5 (round6c/fixtures/fault-comedy-13.json) */
const COMEDY: Script = {"idea":"The best man has four minutes before the bride walks down the aisle, and he has lost the wedding rings","cast":["OMAR, a warm Middle Eastern man in his late thirties with a groomed beard","MEI, a quick-witted East Asian woman in her late twenties with a sleek bob"],"acts":[{"what":"OMAR and MEI search his suit and the hallway for the wedding rings with four minutes to the walk, and find only a pair of candy rings behind the vending machine glass.","where":"a church side hallway with a vending machine, tall windows letting in bright aft","scenes":5},{"what":"OMAR ALONE: with MEI stepped off to stall the organist, he buys the candy rings as plan B; they stick on the spiral, and he shoves his arm up the flap until it is stuck fast.","where":"a church side hallway with a vending machine, tall windows letting in bright aft","scenes":4},{"what":"MEI hurries back in to find his arm in the machine; together they pull it free, tearing his sleeve, and she sends him to the altar with candy rings and one sleeve.","where":"a church side hallway with a vending machine, tall windows letting in bright aft","scenes":4}],"scenes":[{"visual":"Omar and Mei crouch by the vending machine in the church side hallway, patting every pocket of his rented suit.","where":"a church side hallway with a vending machine, tall windows letting in bright aft","beat":"hold","secs":7},{"visual":"Mei holds his jacket open while Omar turns out a pocket full of mints and a single cufflink.","caption":"MEI: Four minutes until she walks, Omar. Turn out every pocket, the lining too.","where":"a church side hallway with a vending machine, tall windows letting in bright aft","beat":"two","tone":"urgent, trying to stay calm"},{"visual":"Omar pats his empty breast pocket, then drops to check the floor under the vending machine.","caption":"OMAR: I had the little box in my hand at the car, I swear it was right here.","where":"a church side hallway with a vending machine, tall windows letting in bright aft","beat":"over","tone":"panicked, too fast"},{"visual":"Behind the vending glass, a pair of candy rings in a plastic bubble sits in slot B4.","where":"a church side hallway with a vending machine, tall windows letting in bright aft","beat":"insert","thing":"a pair of candy rings in a plastic bubble behind the vending glass","secs":3},{"visual":"Mei taps the vending glass over slot B4 as Omar presses his face close to it.","caption":"MEI: Those are candy. Nobody is getting married with candy rings today.","where":"a church side hallway with a vending machine, tall windows letting in bright aft","beat":"two","tone":"flat, deadpan"},{"visual":"Omar feeds a crumpled dollar into the machine and punches in B4, glancing at the hallway clock.","caption":"OMAR: Okay, B4, one dollar. Plan B, this is plan B, nobody needs to know.","where":"a church side hallway with a vending machine, tall windows letting in bright aft","beat":"single","solo":"OMAR","tone":"talking himself into it"},{"visual":"The spiral turns and the candy rings tip forward, then stop, hanging over the edge.","where":"a church side hallway with a vending machine, tall windows letting in bright aft","beat":"insert","thing":"the candy rings stuck on the spiral, tipping but not falling","solo":"OMAR","secs":3},{"visual":"Omar shoves his arm up through the flap to the elbow, reaching for the rings, and his arm sticks fast.","caption":"OMAR: Come on, come on, I just need you to fall about eight more inches.","where":"a church side hallway with a vending machine, tall windows letting in bright aft","beat":"two","solo":"OMAR","tone":"strained, pleading"},{"visual":"Mei hurries back in from the chapel doors and stops dead at the sight of his arm inside the machine.","caption":"OMAR: Do not say a word. Just pull, on three, and pull gently.","where":"a church side hallway with a vending machine, tall windows letting in bright aft","beat":"two","solo":"OMAR","tone":"low, mortified"},{"visual":"Mei hurries in and grabs Omar's elbow with both hands as he winces.","caption":"MEI: The organist is on her third hymn and you are inside a vending machine.","where":"a church side hallway with a vending machine, tall windows letting in bright aft","beat":"two","tone":"incredulous"},{"visual":"Mei braces a foot against the machine and pulls while Omar grits his teeth.","where":"a church side hallway with a vending machine, tall windows letting in bright aft","beat":"hold","secs":6},{"visual":"Omar's arm pops free with a rip, his sleeve torn to the shoulder, the candy rings clutched in his fist.","caption":"OMAR: Free! And I have the rings. Well, two rings. And most of a sleeve.","where":"a church side hallway with a vending machine, tall windows letting in bright aft","beat":"two","tone":"triumphant, then deflating"},{"visual":"Mei straightens Omar's torn sleeve over the candy rings as organ music swells from the chapel doors.","caption":"MEI: Smile at the bride and keep that arm behind your back the whole way.","where":"a church side hallway with a vending machine, tall windows letting in bright aft","tone":"brisk, fond"}]};
/** The Corner Keeps Her (writer lab, live-after2/nurse-13f.json) */
const CORNER: Script = {"idea":"Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow","cast":["VALENTINA, a glamorous Latina woman in her late twenties with voluminous dark waves","JAMAL, a magnetic Black man in his early thirties with a big joyful laugh","GOLDIE, the old patient in bed nine, a frail woman in her eighties with thin white hair and sunken eyes, wearing a faded hospital gown, who never blinks when she stares"],"acts":[{"what":"VALENTINA and JAMAL do their rounds and glance in on GOLDIE, who sits up rigid in bed nine, silent, her eyes fixed on the dark corner of the room as always. JAMAL jokes to ease the quiet, but VALENTINA notices the corner seems darker than usual and GOLDIE's stare more intense. They move on down the hallway, the image of her fixed gaze lingering between them.","where":"room nine, a quiet patient room with one dark corner the light never reaches","scenes":5},{"what":"VALENTINA ALONE: at 2:30 she walks the hallway to check bed nine and finds the bed empty, the sheets undisturbed as if GOLDIE simply rose without a sound. Under the pillow she finds a folded note in shaky handwriting, and reading it her hands begin to tremble. She calls out for JAMAL, who comes running down the hallway toward her voice.","where":"a dim hospital ward hallway at night, fluorescent lights humming","scenes":4},{"what":"JAMAL reads the note over VALENTINA's shoulder: it says the corner was never empty and she was only keeping watch so it wouldn't move. They turn together toward the dark corner of the room, and standing there now, silent and still, is GOLDIE herself, facing the wall instead of them, exactly where she always stared.","where":"room nine, a quiet patient room with one dark corner the light never reaches","scenes":4}],"scenes":[{"visual":"Valentina and Jamal ease open the door of room nine, Jamal wheeling the medication cart slowly inside.","where":"room nine, a quiet patient room with one dark corner the light never reaches","beat":"hold","secs":10},{"visual":"Jamal taps a clipboard against his palm, nodding toward Goldie, who sits rigid, eyes fixed on the corner.","caption":"JAMAL: She's giving that wall more attention than she's ever given either of us, I swear.","where":"room nine, a quiet patient room with one dark corner the light never reaches","tone":"light, trying to joke through unease","beat":"two","feel":"forcing humor, a little tired"},{"visual":"Valentina and Jamal glance toward Goldie across the room, who sits unmoving, staring into the dark corner.","caption":"VALENTINA: She hasn't blinked once since we walked in, and look how dark that corner's gotten.","where":"room nine, a quiet patient room with one dark corner the light never reaches","tone":"quiet, uneasy","beat":"two","feel":"watchful, a chill creeping in"},{"visual":"Valentina's hand hovers near the light switch on the wall, not quite touching the dimmed corner's edge.","where":"room nine, a quiet patient room with one dark corner the light never reaches","beat":"react","who":["VALENTINA"],"feel":"unsettled, holding her breath","secs":8},{"visual":"Jamal eases the cart back from bed nine, and he and Valentina step together toward the hallway door.","caption":"JAMAL: Come on, let's finish the round. She's just old and tired, that's all it is.","where":"room nine, a quiet patient room with one dark corner the light never reaches","tone":"gentle, unconvinced by his own words","beat":"two","feel":"uneasy, masking it with calm"},{"visual":"Valentina walks alone down the ward hallway, fluorescent lights humming, toward bed nine's room.","caption":"VALENTINA: It's half past two already, I should've checked on her an hour ago.","where":"a dim hospital ward hallway at night, fluorescent lights humming","tone":"muttering to herself, mildly anxious","solo":"VALENTINA","feel":"tired, uneasy"},{"visual":"A close insert of a digital wall clock in the hallway, its red digits glowing.","where":"a dim hospital ward hallway at night, fluorescent lights humming","beat":"insert","thing":"a digital wall clock showing red digits","reads":"2:30","solo":"VALENTINA","secs":4},{"visual":"Valentina stands by an empty bed wheeled into the hallway, sheets flat and undisturbed, no body in it.","caption":"VALENTINA: The sheets haven't even moved, like she just stood up and floated off.","where":"a dim hospital ward hallway at night, fluorescent lights humming","tone":"whispering, disbelieving","solo":"VALENTINA","feel":"stunned, afraid"},{"visual":"The trembling hand lifts a folded note from beneath the flattened pillow on the empty bed.","where":"a dim hospital ward hallway at night, fluorescent lights humming","beat":"insert","thing":"a folded note in shaky handwriting","solo":"VALENTINA","secs":4},{"visual":"Jamal leans close as Valentina unfolds the note fully, both of them reading it in room nine, a quiet patient room with one dark corner the light never reaches.","caption":"JAMAL: It says the corner was never empty, she says she was only keeping watch.","where":"room nine, a quiet patient room with one dark corner the light never reaches","tone":"low, disbelieving, reading slowly","feel":"unsettled, trying to stay rational"},{"visual":"Valentina's hand tightens on the note in room nine, a quiet patient room with one dark corner the light never reaches, her eyes lifting toward the corner.","caption":"VALENTINA: She watched it so it wouldn't move, that's what she's telling us.","where":"room nine, a quiet patient room with one dark corner the light never reaches","tone":"whispering, voice shaking","feel":"dawning terror"},{"visual":"Jamal and Valentina turn together toward the dark corner of room nine, a quiet patient room with one dark corner the light never reaches, and go still.","where":"room nine, a quiet patient room with one dark corner the light never reaches","beat":"hold","secs":9,"feel":"frozen with dread"},{"visual":"In the dark corner of room nine, a quiet patient room with one dark corner the light never reaches, GOLDIE stands facing the wall, thin white hair unmoving, sunken eyes unseen, her head tilting slowly toward them.","where":"room nine, a quiet patient room with one dark corner the light never reaches","button":"blackout"}]};

const root = process.cwd();
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const engine = read("app", "lib", "film-engine.server.ts");
const dialogue = read("app", "lib", "film-dialogue.server.ts");
const grammarSrc = read("app", "lib", "acted-grammar.ts");
/** the round 6c switches, all off — and all on */
const ROUND6C = ["ACTED_EVERY_GENRE", "ACTED_COUNT_HELD", "ACTED_PROPS_HELD", "ACTED_POSITIONS_HELD", "ACTED_EXIT_SEEN", "ACTED_ABSENT_UNNAMED", "ACTED_PLACE_SHORT", "ACTED_PLAN_PLACE", "ACTED_SIGHT_RETAKE"];
const OFF = Object.fromEntries(ROUND6C.map((k) => [k, "off"]));
/** heldFaults reads its switches off the process (as film-engine.server.ts calls it) — set for one call, then put back */
const withEnv = <R,>(env: Record<string, string>, fn: () => R): R => {
  const was = Object.fromEntries(Object.keys(env).map((k) => [k, process.env[k]]));
  Object.assign(process.env, env);
  try { return fn(); } finally { for (const [k, v] of Object.entries(was)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
};
const at = (s: Scene[], i: number, x: Partial<Scene>): Scene[] => s.map((y, k) => (k === i ? { ...y, ...x } : y));
const rules = (f: ReadonlyArray<HeldFault>): string[] => f.map((x) => x.rule);
const OM = ["OMAR", "MEI"];
const VJ = ["VALENTINA", "JAMAL"];
const HALL = CORNER.scenes[5].where!, ROOM = CORNER.scenes[0].where!;

/* ═════════ W1 · A THING STAYS AS THE FILM LAST SHOWED IT ═════════ */

test("W1 · PROPS — the folder: shut in shot 4, open in shot 7 with nobody opening it; on the desk in shot 9, gone in shot 11 with nobody taking it", () => {
  const f = propFaults(THRILLER.scenes, { plain: true });
  assert.deepEqual(rules(f), ["PROPS"]);
  assert.deepEqual(f[0].shots, [6, 10]);
  assert.match(f[0].why, /the folder is shut in shot 4 \(shut there\) and open in shot 7, and no shot opens it/);
  assert.match(f[0].why, /the folder is there in shot 9 and gone in shot 11 \("Radek reaches for his leather folder beside him and finds only bare de/);
  assert.match(f[0].ask!, /^· A THING CHANGES WITH NOBODY CHANGING IT — /);
  assert.match(f[0].ask!, /It keeps its WHERE and its speaker/);
  // a horror film's thing may open or go by itself — that is the fright (the repair of round 6c: the folder that opens itself was
  // still held there, against FELT_BEFORE_SEEN): nothing of PROPS is held in a horror film
  assert.deepEqual(propFaults(THRILLER.scenes, { plain: false }), []);
  // the change SEEN: somebody opens it — and whoever takes it is seen taking it
  const opened = at(THRILLER.scenes, 6, { visual: "Cordelia rests her hand flat beside the lamp, opens the folder again and slides it an inch closer to Radek." });
  assert.deepEqual(propFaults(opened, { plain: true })[0].shots, [10]);
  const taken = at(opened, 9, { visual: "Cordelia slides a single clean page across the desk to Radek and draws his leather folder away into her drawer." });
  assert.deepEqual(propFaults(taken, { plain: true }), []);
  // never a door: a door opened off screen is people coming and going
  assert.deepEqual(propFaults([{ visual: "Mei pulls the door shut behind them." }, { visual: "Omar stares at the open door." }], { plain: true }), []);
  // ACTED_PROPS_HELD=off: none of it
  assert.equal(propsHeldOn({ ACTED_PROPS_HELD: "off" }), false);
  assert.deepEqual(propFaults(THRILLER.scenes, { plain: true, env: { ACTED_PROPS_HELD: "off" } }), []);
});

test("W1 · GONE (THE OVERFIT AUDIT, 2026-12-06 — §3.11, the owner: 'millions of films … all realms'): a mystery's or a thriller's vanishing is its plot — `gone` false asks nothing of it; a taking shown LATER counts", () => {
  // `gone` false (the engine: a mystery, a thriller, fantasy, sci-fi): the folder gone in shot 11 is asked nothing — its open/shut
  // half is still held in every genre
  const f = propFaults(THRILLER.scenes, { plain: true, gone: false });
  assert.deepEqual(rules(f), ["PROPS"]);
  assert.deepEqual(f[0].shots, [6], "only the folder that opened itself");
  assert.ok(!/gone in shot/.test(f[0].why));
  // unset: as before (both halves)
  assert.deepEqual(propFaults(THRILLER.scenes, { plain: true })[0].shots, [6, 10]);
  // the thief revealed LATER — in shot 12, after the folder is missed in shot 11 — counts as a taking SEEN
  const opened = at(THRILLER.scenes, 6, { visual: "Cordelia rests her hand flat beside the lamp, opens the folder again and slides it an inch closer to Radek." });
  assert.deepEqual(propFaults(opened, { plain: true })[0].shots, [10]);
  const later = at(opened, 11, { visual: "Cordelia stands by the window with his leather folder tucked under her arm." });
  assert.deepEqual(propFaults(later, { plain: true }), []);
  // …and through heldFaults' `every` (the engine's way): `gone` false rides through everyFaults
  const every = { people: [], idea: THRILLER.idea, want: 13 };
  assert.deepEqual(heldFaults({ scenes: THRILLER.scenes, every: { ...every, gone: false }, plain: true }).find((x) => x.rule === "PROPS")?.shots, [6]);
  assert.deepEqual(heldFaults({ scenes: THRILLER.scenes, every, plain: true }).find((x) => x.rule === "PROPS")?.shots, [6, 10]);
  // the engine: those four genres are told so
  assert.ok(engine.includes("const gone = ![\"mystery\", \"thriller\", \"fantasy\", \"scifi\"].includes(String(tmpl.key));"));
  assert.ok(engine.includes("idea: topic, gone, turn: "));
});

/* ═════════ W2 · A PERSON STAYS WHERE THE FILM LAST SHOWED THEM ═════════ */

test("W2 · POSITIONS — Radek seated (5) grips the door handle (6); Cordelia at the door (5) rests her hand by the lamp (7); Radek back at the desk (9) — no step taken", () => {
  const f = positionFaults(THRILLER.scenes);
  assert.deepEqual(rules(f), ["POSITIONS"]);
  // (the repair of round 6c: Radek is back at the desk in shot 9 — "his hand trembling against the open folder" — not first in 12)
  assert.deepEqual(f[0].shots, [5, 6, 8]);
  assert.match(f[0].why, /Radek is seated in shot 5 and at the door handle in shot 6, and no shot has Radek move/);
  assert.match(f[0].why, /Cordelia is at the door in shot 5 and at the lamp in shot 7, and no shot has Cordelia move/);
  assert.match(f[0].why, /Radek is at the door handle in shot 6 and at the desk in shot 9/);
  assert.match(f[0].ask!, /^· SOMEBODY IS SOMEWHERE ELSE WITH NO STEP TAKEN — /);
  // the move SEEN: each in its own shot
  let s = at(THRILLER.scenes, 5, { visual: "Radek rises, crosses to the door, grips the handle and shoves it twice, but the door stays sealed shut." });
  s = at(s, 6, { visual: "Cordelia walks back from the door, rests her hand flat beside the lamp and slides the open folder an inch closer to Radek." });
  s = at(s, 8, { visual: "Radek walks back to the desk and stares down at his own initials on the transfer, his hand trembling against the open folder." });
  assert.deepEqual(positionFaults(s), []);
  // …and the held ask's natural answers read as the move they are (the repair of round 6c — the reviewer's p6)
  for (const v of ["Radek gets to his feet, grips the door handle and shoves it twice, but it stays sealed shut.", "Radek pushes away from the desk to the door, grips the handle and shoves it twice.", "Radek is up and at the door, gripping the handle and shoving it twice."]) {
    assert.ok(!positionFaults(at(THRILLER.scenes, 5, { visual: v })).flatMap((x) => x.shots).includes(5), v);
  }
  // a look puts nobody anywhere; "where it sat" is a thing's; a new WHERE starts again
  assert.deepEqual(positionFaults([{ visual: "Mei sits at the kitchen table." }, { visual: "Mei glances toward the door." }, { visual: "Mei taps the table twice." }]), []);
  assert.deepEqual(positionFaults([{ visual: "Mei sits at the table.", where: "a kitchen" }, { visual: "Mei grips the door handle.", where: "a porch" }]), []);
  // the saved horror scripts hold
  assert.deepEqual(positionFaults(CORNER.scenes, { people: VJ }), []);
  assert.equal(positionsHeldOn({ ACTED_POSITIONS_HELD: "off" }), false);
  assert.deepEqual(positionFaults(THRILLER.scenes, { env: { ACTED_POSITIONS_HELD: "off" } }), []);
});

/* ═════════ EXIT and ARRIVE · THE COMEDY'S FRIEND ═════════ */

test("EXIT — MEI is at the vending machine in shot 5, and from shot 6 OMAR is there ALONE: nobody sees her go", () => {
  const f = exitFaults(COMEDY.scenes, { people: OM });
  assert.deepEqual(rules(f), ["EXIT"]);
  assert.deepEqual(f[0].shots, [4]);
  assert.match(f[0].why, /^MEI is in "church side hallway" in shot 5, and from shot 6 OMAR is there ALONE — nobody sees MEI go$/);
  assert.match(f[0].ask!, /REWRITE shot 5 so that, at its end, MEI LEAVES/);
  // her going SEEN, or SAID, holds
  assert.deepEqual(exitFaults(at(COMEDY.scenes, 4, { visual: "Mei taps the vending glass over slot B4, then hurries off down the hallway toward the chapel doors." }), { people: OM }), []);
  assert.deepEqual(exitFaults(at(COMEDY.scenes, 4, { caption: "MEI: Those are candy. I'll go stall the organist, you find the real ones." }), { people: OM }), []);
  // a stretch alone that opens a NEW place is a cut — the one left behind stays where they were (the nurse goes alone to room nine)
  const vestibule = COMEDY.scenes.map((x, i) => (i < 5 ? { ...x, where: "the church vestibule, coats on hooks" } : x));
  assert.deepEqual(exitFaults(vestibule, { people: OM }), []);
  assert.deepEqual(exitFaults(CORNER.scenes, { people: VJ }), []);
  // in a corridor that is one WHERE, the one alone walking off ALONE is the parting, seen (the nurse leaves the station)
  const hall = "a quiet hospital ward corridor at night, fluorescent lights humming";
  const corridor: Scene[] = [
    { where: hall, beat: "hold", visual: "Valentina and Jamal sit at the nurses' station." },
    { where: hall, visual: "Jamal taps a pen on the counter.", caption: "JAMAL: She hasn't moved an inch in three hours, I timed her on my break." },
    { where: hall, solo: "VALENTINA", visual: "Valentina walks alone down the corridor toward the door marked nine." },
    { where: hall, solo: "VALENTINA", visual: "Valentina stops at the door marked nine, listening.", caption: "VALENTINA: Hello? Are you awake in there? It's only me, for the round." },
    { where: hall, visual: "Jamal hurries in beside Valentina at the door.", caption: "JAMAL: I heard you call out, what is it, what did you see in there?" },
    { where: hall, visual: "In the dark the old patient stands facing the wall." },
  ];
  assert.deepEqual(exitFaults(corridor, { people: VJ }), []);
  assert.deepEqual(rules(exitFaults(at(corridor, 2, { visual: "Valentina checks the chart by the door marked nine." }), { people: VJ })), ["EXIT"], "…and with nothing shown or said, it is asked");
  assert.equal(exitSeenOn({ ACTED_EXIT_SEEN: "off" }), false);
  assert.deepEqual(exitFaults(COMEDY.scenes, { people: OM, env: { ACTED_EXIT_SEEN: "off" } }), []);
});

test("ARRIVE — MEI comes in twice (shot 9 \"hurries back in\", shot 10 \"hurries in\"): round 6's check, now held in a comedy too", () => {
  assert.deepEqual(arrivesTwice(COMEDY.scenes, OM), [{ who: "MEI", first: 8, again: 9 }]);
  const f = heldFaults({ scenes: COMEDY.scenes, once: { people: OM }, every: { people: OM, idea: COMEDY.idea, want: 13 }, plain: true });
  assert.deepEqual(rules(f), ["ARRIVE", "EXIT"]);
  assert.deepEqual(f.find((x) => x.rule === "ARRIVE")!.shots, [9]);
});

/* ═════════ W4 · THE ABSENT ONE IS NOT IN THE PICTURE ═════════ */

test("W4 · ABSENT — a shot of the stretch alone with the other THERE is asked; heard from off, called for, or arriving, is not", () => {
  const room = "room nine, a dim patient room with one hospital bed";
  const film = (x: string): Scene[] => [
    { where: "the nurses' station at night", beat: "hold", visual: "Valentina and Jamal sit at the nurses' station." },
    { where: "the nurses' station at night", visual: "Valentina rises from the station.", caption: "VALENTINA: It's 2:15. I'll take the next round myself, you stay here and rest." },
    { where: room, solo: "VALENTINA", visual: "Valentina steps into room nine and finds bed nine empty.", caption: "VALENTINA: Etta? It's just me, I'm here for the two thirty round." },
    { where: room, solo: "VALENTINA", visual: "Valentina lifts the pillow on bed nine and pulls out a folded note.", caption: "VALENTINA: She wrote this. She sat here and wrote this herself." },
    { where: room, solo: "VALENTINA", visual: x, caption: "VALENTINA: In here, hurry, you need to see what she left me." },
    { where: room, visual: "Jamal hurries into room nine to Valentina, who holds out the note.", caption: "JAMAL: What is it? Show me what she wrote, right now." },
    { where: room, visual: "In the dark corner the old patient stands facing the wall." },
  ];
  const there = absentFaults(film("Jamal watches from the doorway as Valentina reads the note again."), { people: VJ });
  assert.deepEqual(rules(there), ["ABSENT"]);
  assert.deepEqual(there[0].shots, [4]);
  // (the repair of round 6c: never "heard from off at most" — a call the film's sound never has is a call nobody made)
  assert.match(there[0].ask!, /only VALENTINA is in it — JAMAL not seen, and not named\. It keeps its WHERE, its line and its speaker\.$/);
  assert.doesNotMatch(there[0].ask!, /heard from off/);
  // live-after2/nurse-13d.json's shot 9, word for word: a call HEARD that is in no line — W4's own example, asked (the repair of
  // round 6c: the build had let it pass)
  const call = "Hearing Jamal's distant call from the corridor, Valentina clutches the note tight and turns toward the door.";
  assert.deepEqual(absentFaults(film(call), { people: VJ })[0].shots, [4]);
  // …heard when the film's sound has him: his own line from off, or she says what he says
  const heardLine = film(call).map((x, i) => (i === 4 ? { ...x, caption: "JAMAL: Valentina? Where are you? I can't find you anywhere." } : x));
  assert.deepEqual(absentFaults(heardLine, { people: VJ }), []);
  const reported = film(call).map((x, i) => (i === 4 ? { ...x, caption: "VALENTINA: He says he's coming. He says don't touch anything." } : x));
  assert.deepEqual(absentFaults(reported, { people: VJ }), []);
  assert.deepEqual(absentFaults(film("Valentina calls out for Jamal, clutching the note."), { people: VJ }), []);
  // a phone, a speaker, a photo is no presence (the reviewer's P15, P16, Q5)
  assert.deepEqual(absentFaults(film("Valentina listens to Jamal on speaker, her hand over her mouth."), { people: VJ }), []);
  assert.deepEqual(absentFaults(film("Valentina stares at a photo of Jamal pinned to the board."), { people: VJ }), []);
  // a shot whose words have him ARRIVE is already the two's (the engine ends the stretch before it) — ARRIVE holds the second
  assert.deepEqual(absentFaults(film("Jamal enters behind Valentina, and she turns to him with the note."), { people: VJ }), []);
  assert.equal(absentUnnamedOn({ ACTED_ABSENT_UNNAMED: "off" }), false);
  assert.deepEqual(absentFaults(film("Jamal watches from the doorway as Valentina reads the note again."), { people: VJ, env: { ACTED_ABSENT_UNNAMED: "off" } }), []);
});

/* ═════════ W6 · THE FILM IS AS LONG AS THE SLIDER SAID ═════════ */

test("W6 · COUNT — 11 shots written for 13: the two missing shots are ADDED in the one rewrite, where the short part ended", () => {
  const eleven = COMEDY.scenes.slice(0, 11);
  // where: before the last shot, with nothing said; else after the last shot of the part that came back short
  assert.deepEqual(countFaults(eleven, { want: 13 })[0].add, [{ after: 9, k: 2 }]);
  const f = countFaults(eleven, { want: 13, at: [{ after: 4, k: 2 }] });
  assert.deepEqual([f[0].rule, f[0].shots, f[0].add], ["COUNT", [], [{ after: 4, k: 2 }]]);
  assert.match(f[0].why, /^the film has 11 shots, and the maker asked for 13$/);
  assert.deepEqual(countFaults(COMEDY.scenes, { want: 13 }), []);
  // the one ask: no shot rewritten, two ADDED — and the answer's own field for them
  const ask = heldAsk({ idea: COMEDY.idea, two: OM, scenes: eleven, faults: f, genre: "comedy" });
  assert.deepEqual(ask.shots, []);
  assert.match(ask.ask, /^This is a 11-shot comedy short film, shot by shot\./);
  assert.match(ask.ask, /ADD 2 NEW shots right after shot 5 \(WHERE: a church side hallway/);
  assert.match(ask.ask, /REWRITE NO SHOT — only ADD the new ones told above\./);
  assert.match(ask.ask, /Return "scenes": \[\] \(no shot is rewritten\), and "added": exactly 2 NEW shots, each with "after"/);
  // what comes back: put in after shot 5, with its WHERE — the film has its 13
  const check = (s: Scene[]) => heldFaults({ scenes: s, every: { people: OM, want: 13, at: [{ after: 4, k: 2 }] }, plain: true, env: undefined } as Parameters<typeof heldFaults>[0]);
  const added = [
    { after: 5, visual: "Mei checks the clock over the chapel doors and winces.", caption: "MEI: Three minutes. I have to stall the organist, or she plays the march without you." },
    { after: 5, visual: "Mei hurries off down the hallway toward the chapel doors, her heels clicking.", caption: "" },
  ];
  const took = takeHeld(eleven, [], { faults: check(eleven), speakers: OM, check, added });
  assert.equal(took.scenes.length, 13);
  assert.ok(took.fixed.includes("COUNT"));
  assert.deepEqual(took.inserted, [{ after: 4, k: 2 }]);
  assert.equal(took.scenes[5].visual, added[0].visual);
  assert.equal(took.scenes[5].where, eleven[4].where);
  assert.equal(took.scenes[7].visual, eleven[5].visual, "the shots after it move on, untouched");
  // too few, or a line by somebody who is not in the film: the script as it was, and COUNT still wrong
  const one = takeHeld(eleven, [], { faults: check(eleven), speakers: OM, check, added: added.slice(0, 1) });
  assert.deepEqual([one.scenes.length, one.still.includes("COUNT")], [11, true]);
  const stranger = takeHeld(eleven, [], { faults: check(eleven), speakers: OM, check, added: [added[0], { ...added[1], caption: "THE ORGANIST: Where is the groom?" }] });
  assert.deepEqual([stranger.scenes.length, stranger.still.includes("COUNT")], [11, true]);
  assert.equal(countHeldOn({ ACTED_COUNT_HELD: "off" }), false);
  assert.deepEqual(countFaults(eleven, { want: 13, env: { ACTED_COUNT_HELD: "off" } }), []);
});

/* ═════════ W3 · A PLACE IS SAID BY ITS NAME ═════════ */

test("W3 · the place's whole line pasted into shots 10–13 is said by its name — nothing else of any shot changes", () => {
  const r = placeLineShort(CORNER.scenes);
  assert.deepEqual(r.changed, [9, 10, 11, 12]);
  assert.equal(r.scenes[9].visual, "Jamal leans close as Valentina unfolds the note fully, both of them reading it in room nine.");
  assert.equal(r.scenes[10].visual, "Valentina's hand tightens on the note in room nine, her eyes lifting toward the corner.");
  assert.equal(r.scenes[11].visual, "Jamal and Valentina turn together toward the dark corner of room nine, and go still.");
  assert.equal(r.scenes[12].visual, "In the dark corner of room nine, GOLDIE stands facing the wall, thin white hair unmoving, sunken eyes unseen, her head tilting slowly toward them.");
  r.scenes.forEach((s, i) => { const { visual: _a, ...x } = s; const { visual: _b, ...y } = CORNER.scenes[i]; assert.deepEqual(x, y, `shot ${i + 1}`); });
  // a VISUAL that describes its place in its own words keeps them ("fluorescent lights humming" in the hallway)
  assert.equal(r.scenes[5].visual, CORNER.scenes[5].visual);
  // a WHERE cut at 120: the VISUAL's own words after the cut line stay — "city lights far below" is the VISUAL's, past the comma
  const label = whereCut(THRILLER.scenes[0].where!.replace(/, c$/, ", city lights far below"));
  const cut = placeLineShort([{ where: label, visual: `Radek waits in a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, city lights far below, his folder shut.` }]);
  assert.equal(cut.scenes[0].visual, "Radek waits in a top-floor corporate office at night, city lights far below, his folder shut.");
  // …and the old cut, mid-word ("…skyline, c"): the rest of that word goes with it
  const old = placeLineShort([{ where: THRILLER.scenes[0].where!, visual: `Radek waits in a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, city lights far below.` }]);
  assert.equal(old.scenes[0].visual, "Radek waits in a top-floor corporate office at night.");
  assert.equal(placeShortOn({ ACTED_PLACE_SHORT: "off" }), false);
  assert.deepEqual(placeLineShort(CORNER.scenes, { env: { ACTED_PLACE_SHORT: "off" } }).changed, []);
});

/* ═════════ W8 · THE PLAN'S PLACE, AND A BED NEVER WHEELED OUT ═════════ */

test("W8 · the plan — act 2 (\"she walks the hallway to check bed nine and finds the bed empty… under the pillow\") is set in room nine before its scene is written", () => {
  const plan = { places: [ROOM, HALL], parts: CORNER.acts.map((a) => ({ where: a.where, what: a.what })) };
  const r = planPlaceByWords(plan, { idea: CORNER.idea });
  assert.deepEqual(r.moved.map((m) => [m.part, m.from === HALL, m.to === ROOM]), [[1, true, true]]);
  assert.match(r.moved[0].why, /^VALENTINA ALONE: at 2:30 she walks the hallway to check bed nine and finds the bed empty/);
  assert.deepEqual(r.plan.parts.map((p) => p.where === ROOM), [true, true, true]);
  assert.deepEqual(r.plan.places, [ROOM], "a place no act is set in any more is not listed");
  assert.equal(r.plan.parts[1].what, plan.parts[1].what, "its words are kept: the walk is the scene's way in");
  assert.equal(plan.parts[1].where, HALL, "the plan as it came is not touched");
  // an act that only LOOKS in ("through the open door they see her in bed nine") stays where they stand
  const looks = { places: ["the nurses' station at night", ROOM], parts: [
    { where: "the nurses' station at night", what: "VALENTINA and JAMAL sit at the station; through the open door they see the old patient in bed nine, staring at her corner." },
    { where: ROOM, what: "VALENTINA ALONE: she steps into room nine and finds the bed empty, a note under the pillow." },
    { where: ROOM, what: "JAMAL comes in, and together they see her standing in the dark corner." },
  ] };
  assert.deepEqual(planPlaceByWords(looks, { idea: CORNER.idea }).moved, []);
  // no place owns a bed, or two do with no number to choose by: nothing moves
  assert.deepEqual(planPlaceByWords({ places: ["a kitchen", "a porch"], parts: [{ where: "a kitchen", what: "They find the bed empty and the pillow cold." }, { where: "a porch", what: "They wait on the porch." }] }).moved, []);
  assert.equal(planPlaceOn({ ACTED_PLAN_PLACE: "off" }), false);
  assert.deepEqual(planPlaceByWords(plan, { idea: CORNER.idea, env: { ACTED_PLAN_PLACE: "off" } }).moved, []);
});

/** (THE OVERFIT AUDIT, 2026-12-06 — §2.3: CORNER's shot 8 with a round-6b PLACE fault that is no bed — she stands IN room nine
 *  while the shot is set in the hallway — so the tests of PLACE itself keep a fault to find) */
const CORNER_IN_NINE = at(CORNER.scenes, 7, { visual: "Valentina stands alone in room nine, the sheets flat and undisturbed, no body in it." });

test("W8 · the scene — a bed wheeled into the hallway is no PLACE fault (overfit audit §2.3); somebody IN another place still is, in the one rewrite; the bed's own shots stay", () => {
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'a patient back in bed is extremely specific yo … millions of films … all realms' —
  //  overfit audit §2.3; it was ["PLACE"] on shot 8, "…bring the bed of "room nine" into it — a room's bed never leaves it": a
  //  bed that moves — a hospital drama, a moving-day comedy, "the empty bed rolls out into the corridor by itself" — is no fault
  //  now, and spends no paid rewrite)
  assert.deepEqual(placeFaults(CORNER.scenes), [], "the bed wheeled into the hallway is no PLACE fault");
  assert.ok(!grammarSrc.includes("bedsBrought(fixed, wh, said)"), "nothing is brought");
  // round 6b's own PLACE is untouched: somebody IN another place by its name is still a fault, in the one rewrite
  const f = placeFaults(CORNER_IN_NINE);
  assert.deepEqual(rules(f), ["PLACE"]);
  assert.deepEqual(f[0].shots, [7]);
  assert.match(f[0].why, /^shot 8 is set in "dim hospital ward hallway", and its words have them in "room nine"$/);
  // ACTED_PLAN_PLACE=off changes nothing of it now; the switch for its own (ACTED_PLACE_WORDS) off, none of it
  assert.deepEqual(placeFaults(CORNER_IN_NINE, { env: { ACTED_PLAN_PLACE: "off" } }), f);
  assert.deepEqual(placeFaults(CORNER_IN_NINE, { env: { ACTED_PLACE_WORDS: "off" } }), []);
});

/* ═════════ W5 · EVERY GENRE, IN THE SAME ONE REWRITE ═════════ */

test("W5 · a thriller is held to PROPS and POSITIONS — never horror's R3: its last shot may speak", () => {
  const every = { people: [], idea: THRILLER.idea, want: 13 };
  assert.deepEqual(rules(heldFaults({ scenes: THRILLER.scenes, every, plain: true })), ["PROPS", "POSITIONS"]);
  // (without `plain` the last line would be R3's — a horror rule the engine never asks of a thriller — and PROPS not held: a horror
  //  film's thing may open by itself, the repair of round 6c)
  assert.deepEqual(rules(heldFaults({ scenes: THRILLER.scenes, every })), ["R3", "POSITIONS"]);
  // every round 6c switch off: `every` adds nothing — the hold as it was
  withEnv(OFF, () => assert.deepEqual(heldFaults({ scenes: THRILLER.scenes, every, plain: true }), []));
  withEnv(OFF, () => assert.deepEqual(heldFaults({ scenes: CORNER.scenes, figure: "GOLDIE", every: { people: VJ, idea: CORNER.idea, want: 13 } }), heldFaults({ scenes: CORNER.scenes, figure: "GOLDIE" })));
  // a horror film: PLACE and HOURS stay `truth`'s — `every` never says them twice
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'a patient back in bed is extremely specific yo … millions of films … all realms' —
  //  overfit audit §2.3; it was CORNER.scenes, whose only PLACE fault was its bed wheeled into the hallway — no fault now. The same
  //  checks are made on CORNER_IN_NINE, whose shot 8 stands IN room nine: a PLACE fault that is no bed.)
  const truth = { idea: CORNER.idea, turn: 6 };
  const horror = heldFaults({ scenes: CORNER_IN_NINE, figure: "GOLDIE", truth, every: { people: VJ, idea: CORNER.idea, want: 13 } });
  assert.equal(horror.filter((x) => x.rule === "PLACE").length, 1);
  // …and with no `truth` (ACTED_SCRIPT_TRUTH=off) a horror film holds neither, as before — `every` never brings them in
  assert.equal(heldFaults({ scenes: CORNER_IN_NINE, figure: "GOLDIE", every: { people: VJ, idea: CORNER.idea, want: 13 } }).filter((x) => x.rule === "PLACE" || x.rule === "HOURS").length, 0);
  // …while a film that is not horror is held to them through `every`
  assert.deepEqual(rules(heldFaults({ scenes: CORNER_IN_NINE, every: { people: VJ, idea: CORNER.idea, want: 13 }, plain: true })), ["PLACE"]);
  assert.deepEqual(rules(heldFaults({ scenes: CORNER.scenes, every: { people: VJ, idea: CORNER.idea, want: 13 }, plain: true })), [], "(§2.3) the wheeled bed: nothing");
  assert.equal(everyGenreOn({ ACTED_EVERY_GENRE: "off" }), false);
});

test("W5 · the one ask calls a film what it is; with no genre given it is horror's ask, word for word", () => {
  const f = heldFaults({ scenes: THRILLER.scenes, every: { people: [] }, plain: true });
  const base = { idea: THRILLER.idea, two: ["Radek", "Cordelia"], scenes: THRILLER.scenes, faults: f };
  assert.match(heldAsk({ ...base, genre: "thriller" }).ask, /^This is a 13-shot thriller short film, shot by shot\./);
  assert.match(heldAsk({ ...base, genre: "" }).ask, /^This is a 13-shot short film, shot by shot\./);
  assert.equal(heldAsk({ ...base, genre: undefined }).ask, heldAsk(base).ask);
  assert.match(heldAsk(base).ask, /^This is a 13-shot horror short film, shot by shot\./);
  assert.deepEqual(heldAsk(base).shots, [5, 6, 8, 10]);
  assert.match(heldAsk(base).ask, /REWRITE ONLY shots 6, 7, 9, 11\./);
  assert.doesNotMatch(heldAsk(base).ask, /"added"/, "no COUNT, no added shots");
});

test("W5 · takeHeld — the thriller's rewrite is taken when it holds; a new POSITIONS from another region never refuses it", () => {
  const every = { people: [], idea: THRILLER.idea, want: 13 };
  const check = (s: Scene[]) => heldFaults({ scenes: s, every, plain: true });
  const faults = check(THRILLER.scenes);
  const back = [
    { shot: 6, visual: "Radek rises, crosses to the door, grips the handle and shoves it twice, but the door stays sealed shut.", caption: THRILLER.scenes[5].caption },
    { shot: 7, visual: "Cordelia walks back from the door, rests her hand flat beside the lamp, opens the folder again and slides it an inch closer to Radek.", caption: THRILLER.scenes[6].caption },
    { shot: 9, visual: "Radek walks back to the desk and stares down at his own initials on the transfer, his hand trembling against the open folder.", caption: THRILLER.scenes[8].caption },
    { shot: 11, visual: "Radek reaches for his leather folder and finds it gone — Cordelia has slid it into her drawer and locked it.", caption: "" },
  ];
  const took = takeHeld(THRILLER.scenes, back, { faults, speakers: ["Radek", "Cordelia"], check });
  assert.deepEqual([took.fixed.sort(), took.still], [["POSITIONS", "PROPS"], []]);
  assert.equal(took.scenes[6].visual, back[1].visual);
  // (UPDATED 2026-12-02, round 11: round 11's NOTE and CALLED are soft too — tests/acted-round11.test.ts)
  assert.ok(grammarSrc.includes('const SOFT_RULES: readonly HeldRule[] = ["ARRIVE", "AGAIN", "PROPS", "POSITIONS", "EXIT", "ABSENT", "NOTE", "CALLED"];'));
});

/* ═════════ E1 · A WHERE CUT WHOLE ═════════ */

test("E1 · whereCut — at the last comma or space before 120, never mid-word; the plan, the script, the board and the editor cut alike", () => {
  const office = "a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, city lights far below";
  assert.equal(whereCut(office), "a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline");
  assert.equal(whereCut(office, 120, { ACTED_WHERE_WORDS: "off" }), office.slice(0, 120), "off: as before — \"…skyline, c\"");
  const church = "a church side hallway with a vending machine, tall windows letting in bright afternoon light across the old tiled floor by the chapel doors";
  assert.equal(whereCut(church), "a church side hallway with a vending machine, tall windows letting in bright afternoon light across the old tiled floor");
  for (const l of [office, church, "a sunny meadow by a little stream where a shy blue dragon lives in a cave with a round door and a garden of shiny blue berries growing wild"]) {
    const c = whereCut(l);
    assert.ok(c.length <= 120 && l.startsWith(c) && /[\s,;]/.test(l[c.length]), `cut whole: ${c}`);
    assert.equal(whereCut(c), c, "the same words always come back the same");
  }
  assert.equal(whereCut("room nine, a dim hospital room"), "room nine, a dim hospital room");
  // a plan's places and its parts' WHEREs, cut alike, still match letter for letter
  const p = takePlan({ title: "t", musicMood: "m", cast: ["MEI, x"], places: [office, church], parts: [{ where: office, what: "one thing happens here, and then another" }, { where: church, what: "something else happens there, and it ends" }] }, { way: "acted", parts: 2 });
  assert.deepEqual(p!.parts.map((x) => x.where), p!.places);
  // every cut that was `.slice(0, 120)` on a WHERE now cuts whole
  assert.ok(engine.includes("where: typeof s.where === \"string\" && s.where.trim() ? whereCut(s.where.trim(), asWritten ? PLACE_WORDS_MAX : 120) : undefined,"));
  assert.ok(read("app", "lib", "story-edit.ts").includes("...(str(s.where) ? { where: whereCut(oneLine(str(s.where))) } : {}),"));
  assert.ok(dialogue.includes("staging: locOrder.map((k) => ({ where: whereCut(whereAt[locFirst.get(k) ?? 0] || \"\"), as: stagingOf(masters[k]) }))"));
  const len = read("app", "lib", "film-length.ts");
  assert.ok(len.includes("return { where: whereCut(oneLine(e.where)), what: oneLine(e.what).slice(0, 600) };"));
  // (UPDATED 2026-12-14: ONE import — the engine cost table its rates are derived from, itself a pure leaf that reads only
  //  plan-config.ts, which imports nothing. Still nothing of the server's.)
  assert.deepEqual(len.match(/^import .*$/gm), ['import { DEFAULT_PRICE_ENGINE, FILM_ENGINE_COSTS, engineRate, priceEngineOf, storyEngineOf, storyEngineRate, toldFloor, type PriceEngineKey, type StoryEngineId } from "./film-engine-costs.ts";'], "film-length.ts stays pure — the page reads it too");
  assert.deepEqual(read("app", "lib", "film-engine-costs.ts").match(/^import .*$/gm), ['import { PROFIT_SHARE, TOKEN_VALUE_ANNUAL } from "./plan-config.ts";']);
  assert.equal(read("app", "lib", "plan-config.ts").match(/^import .*$/gm), null);
});

/* ═════════ W7 · A SIGHTING THAT LOST SOMEBODY IS TAKEN ONCE MORE ═════════ */

test("W7 · sightRetakePick — the take whose last frame has everyone it should; the first on a tie or an unread retake", () => {
  const lost = { both: false, figure: true }, whole = { both: true, figure: true };
  assert.equal(sightRetakePick(lost, whole, false), "second");
  assert.equal(sightRetakePick(lost, lost, false), "first");
  assert.equal(sightRetakePick(lost, null, false), "first", "a retake not read keeps the first");
  // the sighted one held there: lost in the first, there in the second
  assert.equal(sightRetakePick({ both: true, figure: false }, { both: true, figure: true }, true), "second");
  assert.equal(sightRetakePick({ both: true, figure: false }, { both: false, figure: true }, true), "first");
  assert.equal(sightRetakeOn({ ACTED_SIGHT_RETAKE: "off" }), false);
});

test("W7 · the engine: a sighting's take that lost somebody is filmed ONCE more, with NO end frame, and both reads are logged", () => {
  const block = dialogue.slice(dialogue.indexOf("if (!kept && sighted && sightRetakeOn()) {"), dialogue.indexOf("      if (!kept) {\n        twoLost = true;"));
  assert.ok(block.length > 200);
  assert.ok(block.includes("await dialogueClip(beatEngine, seedAbs, prompt, `testmovie-${i}-again`, clipSecs, aspect, undefined, alive, undefined);"), "no end frame");
  assert.ok(block.includes("const pick = sightRetakePick(seen, seenAgain, !!holding);"));
  assert.ok(block.includes("the first take's last frame: ${read(seen)}; the second's: ${read(seenAgain)}"), "both reads in the log");
  assert.ok(block.includes("shotEnds[at] = null;"), "a re-roll of the kept retake ends nowhere either");
  assert.ok(block.includes("the first take stays"), "any trouble: the first take");
  // once: no loop, a single retake
  assert.equal(dialogue.split("`testmovie-${i}-again`").length - 1, 1);
});

/* ═════════ THE ENGINE'S WIRING (read off its source) ═════════ */

test("the engine: every acted genre with the beats is held in the same ONE rewrite — horror's own rules horror's alone; the asks stay two at most", () => {
  assert.ok(engine.includes("const horrorHeld = !!grammar.restraint;\n  const everyHeld = acted && grammar.beats && !horrorHeld && everyGenreOn() && !asWritten;"));
  assert.ok(engine.includes("if (acted && grammar.beats && list.length >= 2 && (horrorHeld || everyHeld) && !asWritten) {"));
  assert.ok(engine.includes("const fig = actedThreat || !horrorHeld ? \"\" : saidFigure || entryName(planEntry);"), "no figure outside horror");
  assert.ok(engine.includes("const named = horrorHeld ? threatPlacesIn(wheres, topic) : [];"), "no threat's place outside horror");
  // (the repair of round 6c: `every` only with ACTED_EVERY_GENRE on — off, horror is held as before too)
  assert.ok(engine.includes("...(once ? { once } : {}), ...(everyOn ? { every } : {}), ...(horrorHeld ? {} : { plain: true }) });"));
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit, section 2's note on
  //  ACTED_EVERY_GENRE; it was `const everyOn = everyGenreOn();` — the switch for the other genres silently stripped horror's OWN
  //  checks (REVEAL_SET, and PLACED, WALK and NEWS_SAID, horror-only since §3.1) from horror. A horror film keeps `every`.)
  assert.ok(engine.includes("const everyOn = everyGenreOn() || horrorHeld;"));
  assert.equal((engine.match(/heldAsks\+\+/g) || []).length, 2, "no new ask");
  // COUNT: where a part came back short, and the parts' spans and acts grow where its shots went
  assert.ok(engine.includes("if (got.length < n) shortParts.push({ part: j, k: n - got.length });"));
  assert.ok(engine.includes("...(counted ? { added: { type: \"array\", items: addedItem } } : {})"));
  assert.ok(engine.includes("if (truthOn) turnAt = turnOf(list, { idea: topic, acts });"));
  // W3 before the hold and after it; W8 on the plan, after horror's own plan holds and before any scene is written
  assert.equal(engine.split("const p = placeLineShort(list);").length - 1, 2);
  const pp = engine.indexOf("const pp = planPlaceByWords(plan, { idea: topic });");
  assert.ok(pp > engine.indexOf("const cast3 = planFigureCast(plan,") && pp < engine.indexOf("const planned: FilmPlan = plan;"));
});

/* ═════════ THE REPAIR OF ROUND 6c (2026-12-02 — the two reviews: round6c/review-falsepos, round6c/review-viewer) ═════════
 * Good scripts in the live writer's style, stock cast, run through heldFaults as the engine calls it (a film that is not horror:
 * `every` + `plain`): each raised a held fault — a NEW paid rewrite — and the rewrite was told to undo good writing. */

const KITCHEN = "a small bright kitchen in the morning, sun on the counter";
const OFFICE = "a glass-walled office after hours, one desk lamp on, the city dark below";
const HOME = "Mei's cramped apartment living room at night, one floor lamp, takeout boxes on the table";
const STUDY = "an old professor's study, book-lined walls, a green-shaded desk lamp";
const speakerOf = (s: Scene): string => (/^\s*([^:]{1,40}):/.exec(String(s.caption || "")) || [])[1] || "";
/** heldFaults as film-engine.server.ts calls it for a film that is not horror */
const plainHeld = (s: Scene[], people: string[], want = s.length) => heldFaults({ scenes: s, once: { people: [...people, ...s.map(speakerOf)] }, every: { people: [...people, ...s.map(speakerOf)], want }, plain: true });
const GOOD: Array<{ name: string; people: string[]; s: Scene[] }> = [
  { name: "a phone that finds no signal (still in her hand)", people: ["MEI", "OMAR"], s: [
    { where: OFFICE, beat: "hold", visual: "Mei sets her phone face-down on the desk beside the lamp as Omar loosens his tie." },
    { where: OFFICE, visual: "Omar watches the dark city through the glass, hands in his pockets.", caption: "OMAR: Security must have locked the floor early. It happens on Fridays, apparently." },
    { where: OFFICE, visual: "Mei turns her phone over and finds no signal, the screen glowing on her face.", caption: "MEI: No bars. Forty floors up in the middle of the city and not one bar." },
  ] },
  { name: "a cup gone cold", people: ["MEI", "OMAR"], s: [
    { where: KITCHEN, beat: "hold", visual: "Omar sets a cup of tea in front of Mei at the kitchen table and sits down across from her." },
    { where: KITCHEN, visual: "Omar folds his hands on the table, not looking at her.", caption: "OMAR: I've had an offer on the house. A good one. I said I'd think about it." },
    { where: KITCHEN, visual: "Mei stares into her cup gone cold, both hands around it.", caption: "MEI: You've already thought about it. You only ever ask when you've decided." },
  ] },
  { name: "an envelope torn open with nothing inside", people: ["MEI", "OMAR"], s: [
    { where: STUDY, beat: "hold", visual: "Omar sets a thick cream envelope on the professor's desk under the lamp." },
    { where: STUDY, visual: "Mei leans over the desk and reads the name on the envelope.", caption: "MEI: It's addressed to me. In his handwriting. He knew I'd come." },
    { where: STUDY, visual: "Mei tears open the envelope and finds nothing inside.", caption: "MEI: Empty. He sealed an empty envelope and left it where I'd find it." },
  ] },
  { name: "the twist: the key PALMED earlier, then found gone", people: ["MEI", "OMAR"], s: [
    { where: OFFICE, beat: "hold", visual: "Omar drops the office key on the desk between them." },
    { where: OFFICE, visual: "Mei palms the key while Omar turns to the window.", caption: "MEI: It's colder up here than I thought. Is the heating off on Fridays too?" },
    { where: OFFICE, visual: "Omar turns back and pats the desk where the key was, finding nothing.", caption: "OMAR: Where's the key? It was right here, I put it down right here." },
  ] },
  { name: "the twist: the letter slid up her sleeve", people: ["MEI", "OMAR"], s: [
    { where: STUDY, beat: "hold", visual: "Omar unfolds a letter on the desk under the green lamp." },
    { where: STUDY, visual: "Mei slides the letter up her sleeve as Omar bends to the fireplace.", caption: "MEI: Check the ashes. He burned something in a hurry, look at the grate." },
    { where: STUDY, visual: "Omar straightens and turns to the desk, but the letter is gone.", caption: "OMAR: The letter. Mei, the letter was right here a second ago." },
  ] },
  { name: "a laptop shut at the office, open at home", people: ["MEI", "OMAR"], s: [
    { where: OFFICE, beat: "hold", visual: "Mei snaps her laptop shut as Omar leans in the office doorway." },
    { where: OFFICE, visual: "Omar steps in and drops a file on her desk.", caption: "OMAR: They want an answer by Monday. Don't make them ask you twice." },
    { where: HOME, visual: "Mei sits on the sofa with her laptop open on the coffee table, the offer letter on the screen.", caption: "MEI: Monday. As if anybody decides anything real by a Monday." },
  ] },
  { name: "the notebook shut in the morning, open that evening", people: ["MEI", "OMAR"], s: [
    { where: KITCHEN, beat: "hold", visual: "Omar and Mei sit at the pine table over breakfast." },
    { where: KITCHEN, visual: "Omar snaps his old notebook shut and slides it across the table to Mei.", caption: "OMAR: Forty years of every engine I ever fixed. It's yours now." },
    { where: KITCHEN, visual: "Mei sits alone at the table that evening, the notebook open in front of her, reading by the lamp.", caption: "MEI: He wrote down every single car. Even Mrs Patel's, three times." },
  ] },
  { name: "the desk drawer shut; the dresser's own drawer open", people: ["MEI", "OMAR"], s: [
    { where: STUDY, beat: "hold", visual: "Omar pushes the desk drawer shut and straightens the papers on the blotter." },
    { where: STUDY, visual: "Mei points to the dresser in the corner, its bottom drawer standing open.", caption: "MEI: Except that. He never left a drawer open in his life." },
    { where: STUDY, visual: "Omar kneels by the dresser and looks into the open drawer.", caption: "OMAR: His passport used to live in here. It's empty now." },
  ] },
  { name: "her book closed; an open book on the next table", people: ["VALENTINA", "RAJ"], s: [
    { where: STUDY, beat: "hold", visual: "Valentina closes her book and looks up as Raj sits down across the oak table." },
    { where: STUDY, visual: "Raj nods at an open book left on the next table, its pages full of pencil notes.", caption: "RAJ: Someone's been writing in the margins again. Same handwriting as yours." },
  ] },
  { name: "his eyes dart to the door (a look)", people: ["RAJ", "MEI"], s: [
    { where: OFFICE, beat: "hold", visual: "Raj sits across the desk from Mei, a ledger open between them." },
    { where: OFFICE, visual: "Raj's eyes dart to the door as the lock clicks.", caption: "RAJ: Did you hear that? I think the door just locked on its own." },
    { where: OFFICE, visual: "Raj presses his palm flat on the desk to steady it.", caption: "RAJ: Tell me you heard that too. Tell me I'm not the only one." },
  ] },
  { name: "she follows his gaze to the window (a look)", people: ["VALENTINA", "RAJ"], s: [
    { where: KITCHEN, beat: "hold", visual: "Valentina and Raj sit at opposite ends of the bench, coffees in hand." },
    { where: KITCHEN, visual: "Valentina follows his gaze to the window, smiling into her coffee.", caption: "VALENTINA: You never asked. I thought that was the arrangement." },
    { where: KITCHEN, visual: "Valentina sets her cup down on the bench between them.", caption: "VALENTINA: Valentina. Now you owe me a name, and a coffee." },
  ] },
  { name: "Mei watches Omar walk to the door (his walk, not hers)", people: ["MEI", "OMAR"], s: [
    { where: KITCHEN, beat: "hold", visual: "Mei and Omar sit at the kitchen table, two mugs between them." },
    { where: KITCHEN, visual: "Mei watches Omar walk to the back door and stand looking out.", caption: "OMAR: The job starts in March. I'd be gone by the end of February." },
    { where: KITCHEN, visual: "Mei sets her mug down on the table very carefully.", caption: "MEI: February. You say it like it's next week and not your whole life." },
  ] },
  { name: "Mei storms out; Omar alone in the kitchen", people: ["OMAR", "MEI"], s: [
    { where: KITCHEN, beat: "hold", visual: "Omar and Mei stand at the counter, an empty cake plate between them." },
    { where: KITCHEN, visual: "Mei storms out of the kitchen, slamming the door behind her.", caption: "MEI: Fine! Check the bin, detective. Dust it for prints while you're at it." },
    { where: KITCHEN, solo: "OMAR", visual: "Omar lifts the lid of the bin and peers in, alone in the kitchen.", caption: "OMAR: Crumbs. Crumbs and a fork. A fork with frosting on it." },
    { where: KITCHEN, solo: "OMAR", visual: "Omar holds the frosted fork up to the light like evidence.", caption: "OMAR: Nobody uses a fork for one slice. You use a fork for two." },
    { where: KITCHEN, visual: "Mei leans back in through the doorway, eyebrows raised.", caption: "MEI: Are you talking to a fork? Out loud? Omar, put the fork down." },
  ] },
  { name: "Raj marches off down the corridor; Mei alone", people: ["MEI", "RAJ"], s: [
    { where: OFFICE, beat: "hold", visual: "Mei and Raj stand over the open ledger on the desk." },
    { where: OFFICE, visual: "Raj snatches up his coat and marches off down the corridor toward the lifts.", caption: "RAJ: I'm taking this to the board in the morning. All of it." },
    { where: OFFICE, solo: "MEI", visual: "Mei, alone now, lifts the desk phone and dials three digits.", caption: "MEI: Security? Lock the lifts on forty. Nobody leaves the floor tonight." },
    { where: OFFICE, solo: "MEI", visual: "Mei sits back down behind the desk and closes the ledger.", caption: "MEI: You always were too honest for this floor, Raj." },
    { where: OFFICE, visual: "Raj walks back in, pale, and stops just inside the door.", caption: "RAJ: The lifts are dead. The stairwell's locked. What did you do?" },
  ] },
  { name: "Omar on speaker during her stretch alone", people: ["MEI", "OMAR"], s: [
    { where: HOME, beat: "hold", visual: "Mei and Omar sit on her sofa, takeout boxes on the table." },
    { where: HOME, visual: "Omar grabs his jacket and heads out the door.", caption: "OMAR: Same time tomorrow. Try not to listen in on the drive home." },
    { where: HOME, solo: "MEI", visual: "Mei puts Omar on speaker and sets the phone on the coffee table.", caption: "MEI: You're thinking about the accident again. I can hear it, Omar." },
    { where: HOME, solo: "MEI", visual: "Mei pulls her knees up and stares at the phone's glowing screen.", caption: "MEI: Pull over. Please just pull over and talk to me." },
    { where: HOME, visual: "The phone screen goes dark on the coffee table." },
  ] },
];

test("the repair · good scripts of every genre raise no held fault — no new paid rewrite, no good writing undone", () => {
  for (const c of GOOD) assert.deepEqual(plainHeld(c.s, c.people).map((f) => `${f.rule} ${f.shots.map((i) => i + 1)}: ${f.why}`), [], c.name);
  // …and the faults they were mistaken for are still caught: the folder found gone with nobody taking it, a look that is a walk
  assert.deepEqual(rules(propFaults(THRILLER.scenes, { plain: true })), ["PROPS"]);
  assert.deepEqual(rules(propFaults([{ visual: "Mei sets the letter on the desk." }, { visual: "Omar turns back to the desk, but the letter is gone." }], { plain: true })), ["PROPS"]);
  assert.deepEqual(rules(positionFaults([{ visual: "Mei sits at the kitchen table." }, { visual: "Mei grips the back door handle and rattles it." }], { people: OM })), ["POSITIONS"]);
});

test("the repair · a horror film's thing may open by itself: the diary she shut lies open again — the scare, never asked", () => {
  const ward = "the nurses' station on a quiet ward at night";
  const s: Scene[] = [
    { where: ward, beat: "hold", visual: "Valentina and Jamal sit at the nurses' station, a worn leather diary on the counter between them." },
    { where: ward, visual: "Valentina closes the diary firmly and pushes it to the far end of the counter.", caption: "VALENTINA: That's enough of that. Whoever keeps leaving it out here can take it home." },
    { where: ward, beat: "insert", visual: "The leather diary lies open on the counter again, the same page, the same date circled.", thing: "the diary lying open again at the same page" },
    { where: ward, visual: "Valentina stares at the open diary and does not touch it.", caption: "VALENTINA: I shut it. Jamal, you watched me shut it." },
  ];
  assert.deepEqual(propFaults(s, { plain: false }), []);
  assert.deepEqual(rules(propFaults(s, { plain: true })), ["PROPS"], "…a drama's diary does not open by itself");
});

test("the repair · EXIT reads the ways a comedy leaves, and a natural answer to the EXIT ask is taken", () => {
  for (const v of ["Mei taps the vending glass over slot B4, then heads for the chapel doors to stall the organist.", "Mei taps the vending glass over slot B4, turns on her heel and is gone through the chapel doors.", "Mei taps the vending glass over slot B4 and dashes off to stall the organist.", "Mei taps the vending glass over slot B4, then sprints for the chapel.", "Mei taps the vending glass over slot B4, then makes for the chapel doors.", "Mei stomps off toward the vestry, arms folded."]) {
    assert.deepEqual(exitFaults(at(COMEDY.scenes, 4, { visual: v }), { people: OM }), [], v);
  }
  // a look is no exit; "makes tea for him" is no exit
  assert.deepEqual(rules(exitFaults(at(COMEDY.scenes, 4, { visual: "Mei's eyes dart toward the chapel doors as Omar presses his face to the glass." }), { people: OM })), ["EXIT"]);
  assert.deepEqual(rules(exitFaults(at(COMEDY.scenes, 4, { visual: "Mei makes a face for Omar at the vending glass." }), { people: OM })), ["EXIT"]);
  // ARRIVE reads the same exits — and ACTED_EXIT_SEEN=off reads them as before
  const back: Scene[] = [
    { where: KITCHEN, visual: "Mei comes in from the garden." }, { where: KITCHEN, visual: "Mei storms out to the garden.", caption: "MEI: Fine. Eat it all yourself." },
    { where: KITCHEN, visual: "Mei comes back in from the garden, sheepish." },
  ];
  assert.deepEqual(arrivesTwice(back, OM), []);
  withEnv({ ACTED_EXIT_SEEN: "off" }, () => assert.deepEqual(arrivesTwice(back, OM), [{ who: "MEI", first: 0, again: 2 }]));
});

test("the repair · W3 never eats the shot's own words: a WHERE cut whole ends where its last word ends", () => {
  const where = "room nine, a quiet patient room with one dark corner the light never reaches, a narrow bed under a drawn curtain";
  const r = placeLineShort([
    { where, visual: `Valentina steps into ${where} while Goldie's bed creaks softly behind her.` },
    { where, visual: `Jamal waits in ${where} and slowly raises the torch toward the corner.` },
  ]);
  assert.deepEqual(r.scenes.map((x) => x.visual), ["Valentina steps into room nine while Goldie's bed creaks softly behind her.", "Jamal waits in room nine and slowly raises the torch toward the corner."]);
  // E1's comma only near the end: the bridge the scenes use stays in the place's picture, and no "between" is left hanging
  assert.equal(whereCut("a sunny meadow beside a sparkling stream, wildflowers everywhere, a little wooden bridge painted a shiny blue between two hills"), "a sunny meadow beside a sparkling stream, wildflowers everywhere, a little wooden bridge painted a shiny blue");
  // the old mid-word cut ("…skyline, c") with the shot's action after the rest of the place's words: kept as written, never eaten
  const old = THRILLER.scenes[0].where!;
  const v = "In a top-floor corporate office at night, glass-walled, blinds half-drawn, lit by one desk lamp against the dark skyline, city lights far below Radek grips the door handle.";
  assert.equal(placeLineShort([{ where: old, visual: v }]).scenes[0].visual, v);
});

test("the repair · W8 moves an act only for a bed they are AT — never one said, told, reported, seen on a screen", () => {
  const ST = "the nurses' station at the end of a quiet ward at night", R9 = "room nine, a dim patient room with one hospital bed and a dark corner";
  const plan = (what1: string, what3 = "JAMAL comes in, and together they see her standing in the dark corner.") => ({ places: [ST, R9], parts: [{ where: ST, what: what1 }, { where: R9, what: "VALENTINA ALONE: she steps into room nine and finds the bed empty, a note under the pillow." }, { where: ST, what: what3 }] });
  for (const w of [
    "VALENTINA and JAMAL sit at the station; she admits the old patient's stare unnerves her, and says she will check bed nine herself at 2:30 while Jamal finishes charting.",
    "JAMAL checks bed nine on the monitor and finds the bed empty on the screen, the time stamp frozen at 2:30.",
    "The night porter calls up that he finds the bed in nine stripped and empty, and VALENTINA puts the phone down slowly.",
  ]) assert.deepEqual(planPlaceByWords(plan(w), { idea: CORNER.idea }).moved, [], w);
  assert.deepEqual(planPlaceByWords(plan("VALENTINA and JAMAL do their rounds.", "Back at the station, VALENTINA tells JAMAL she found the bed empty and shows him the note."), { idea: CORNER.idea }).moved, []);
  // the act it was built for still moves (nurse-13f's act 2)
  const corner = { places: [ROOM, HALL], parts: CORNER.acts.map((a) => ({ where: a.where, what: a.what })) };
  assert.deepEqual(planPlaceByWords(corner, { idea: CORNER.idea }).moved.map((m) => m.part), [1]);
  // a corridor's spare bed, a mattress on moving day — no PLACE; nurse-13f's "empty bed wheeled into the hallway" — PLACE
  const hall = "a dim hospital corridor at night";
  const spare: Scene[] = [
    { where: R9, beat: "hold", visual: "Valentina and Jamal stand by bed nine, the old patient asleep." },
    { where: R9, visual: "Jamal checks the drip.", caption: "JAMAL: She's settled. Come on, the round won't do itself." },
    { where: hall, visual: "Valentina walks the corridor past a spare bed left in the hallway.", caption: "VALENTINA: Somebody left the lights off down here again." },
    { where: hall, visual: "Jamal follows her down the corridor.", caption: "JAMAL: The bulbs went at midnight. Nobody's come up to change them." },
    { where: hall, visual: "The two of them stop at the end of the corridor." },
  ];
  assert.deepEqual(placeFaults(spare), []);
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'a patient back in bed is extremely specific yo … millions of films … all realms' —
  //  overfit audit §2.3; it was ["PLACE"]: nurse-13f's "empty bed wheeled into the hallway" is no fault now either)
  assert.deepEqual(rules(placeFaults(CORNER.scenes)), []);
});

test("the repair · COUNT in a horror film goes BEFORE its held ending (the last line, then the ending seen) — never between", () => {
  const twelve = CORNER.scenes.slice(0, 12);
  assert.deepEqual(countFaults(twelve, { want: 13, plain: false })[0].add, [{ after: 9, k: 1 }]);
  assert.deepEqual(countFaults(twelve, { want: 13 })[0].add, [{ after: 10, k: 1 }], "a film that is not horror: before its last shot, as before");
  assert.deepEqual(heldFaults({ scenes: twelve, every: { people: VJ, want: 13 } }).find((f) => f.rule === "COUNT")!.add, [{ after: 9, k: 1 }]);
  assert.ok(engine.includes("after: x.part === spans.length - 1 ? Math.max(0, list.length - (horrorHeld ? 3 : 2)) : spans[x.part][1] - 1"));
});

test("the repair · W3's source: the ending's scene and R3 say the place by its NAME (ACTED_PLACE_SHORT=off: its whole line, as before)", () => {
  const e = endsScene({ here: ROOM, figure: "GOLDIE" });
  assert.match(e, /points at something IN "room nine", and its VISUAL shows it\./);
  assert.match(e, /Its LAST TWO shots are in "room nine, a quiet patient room with one dark corner the light never reaches"/, "where they are set: its WHERE, whole");
  withEnv({ ACTED_PLACE_SHORT: "off" }, () => assert.match(endsScene({ here: ROOM, figure: "GOLDIE" }), /points at something IN "room nine, a quiet patient room with one dark corner the light never reaches"/));
  const spoken = CORNER.scenes.map((x, i) => (i === 12 ? { ...x, caption: "VALENTINA: She was there the whole time." } : x));
  const f = heldFaults({ scenes: spoken, figure: "GOLDIE" });
  const ask = heldAsk({ idea: CORNER.idea, figure: "GOLDIE", two: VJ, scenes: spoken, faults: f });
  assert.match(ask.ask, /in the DARK part of "room nine", FAR from the two/);
  withEnv({ ACTED_PLACE_SHORT: "off" }, () => assert.match(heldAsk({ idea: CORNER.idea, figure: "GOLDIE", two: VJ, scenes: spoken, faults: f }).ask, /in the DARK part of "room nine, a quiet patient room with one dark corner the light never reaches", FAR/));
});

test("the repair · the engine: round 6b's place-by-words for every genre, `every` only with its switch, a genre's own word, a log that claims only what was checked", () => {
  // a comedy's honeymoon bed set in the hallway after "pushes open the door marked 214": moved, free, before the hold and after it
  assert.ok(engine.includes("if (everyHeld && list.length >= 3) list = placedEvery(list, \"\");"));
  assert.ok(engine.includes("if (everyHeld && list.length >= 3) list = placedEvery(list, \" (as rewritten)\");"));
  const hotel = "a narrow hotel hallway on the second floor, patterned carpet", suite = "room 214, a honeymoon suite with a heart-shaped bed";
  const door: Scene[] = [
    { where: hotel, beat: "hold", visual: "Omar and Mei hurry along the hotel hallway, a room key in his hand." },
    { where: hotel, visual: "Omar pushes open the door marked 214.", caption: "OMAR: Two minutes. The rings are in the suite, I know they are." },
    { where: hotel, visual: "Omar lifts the pillow on the heart-shaped bed and finds nothing.", caption: "OMAR: Not here. Not under the pillow. Who hides rings under a pillow anyway?" },
    { where: suite, visual: "Mei comes into the suite behind him, arms folded.", caption: "MEI: You did. Last night. You told me so yourself." },
  ];
  assert.deepEqual(placeByWords(door, { people: OM }).moved.map((m) => m.at), [2]);
  // …and PLACE reads the script as moved, so the hold asks nothing of it: the engine must make the move (placedEvery)
  assert.deepEqual(placeFaults(door), []);
  assert.ok(engine.includes("const genre = horrorHeld ? undefined : tmpl.key === \"testmovie\" ? \"drama\" : tmpl.key === \"moral\" || GENRE_FILMS.some((g) => g.key === tmpl.key) ? genreWord : \"\";"));
  assert.ok(engine.includes("`[film] held — the ${genre || \"acted\"} film's script holds (${checked || \"nothing is checked\"}): nothing asked`"));
  assert.equal((engine.match(/heldAsks\+\+/g) || []).length, 2, "still no new ask");
});
