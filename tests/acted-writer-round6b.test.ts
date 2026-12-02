/* ROUND 6b — "THE PILLOW'S COLD NOTE" (2026-12-02: the live writer on build 6a782d57, through the customer's Horror room — the writer
 * lab's live-after2/nurse-13e.json, copied word for word below as PILLOW). The engine asked nothing of it and the lab graded it
 * 12/12; watched as a viewer, it has two faults the film would show:
 *   F1 · shots 8 and 9 — "staring at the flat, cold blanket", "lifts the pillow" — are set in the CORRIDOR after shot 6 pushes open
 *        the door marked nine, and shot 10 jumps to "beside the empty bed in room nine" (placeByWords, run inside personInserts;
 *        PLACE in the one rewrite; ACTED_PLACE_WORDS);
 *   F2 · the station clock reads 2:30 in shot 4, BEFORE the turn, "It's almost half past" is said after it, and the same clock reads
 *        2:30 again in shot 7, "changed since last shown" (clockAtTurn's story clock; HOURS in the one rewrite; ACTED_CLOCK_STORY).
 * Held too: the good script (GOOD — live-after2/nurse-13d.json: one clock, 2:30, after "It's 2:15") and the four-shot film whose
 * first shot pushes open room nine's door (FOUR — live-after/nurse-4.json) come out exactly as they went in. Every switch =off is
 * held to the old answer, byte for byte. Pure: nothing is drawn, nothing is read but this checkout's film-engine source. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  clockAtTurn, clockInserts, clockStoryOn, fixturesNamed, goesInto, heldAsk, heldFaults, hoursFaults, personInserts, placeByWords,
  placeFaults, placeNamed, placeWordsOn, soloRunOf, takeHeld, timeNotYet, turnOf,
} from "../app/lib/acted-grammar.ts";

type Scene = { visual: string; caption?: string; where?: string; beat?: string; thing?: string; reads?: string; secs?: number; who?: string[]; solo?: string; feel?: string; tone?: string; button?: string };
type Script = { idea: string; figure: string; cast: string[]; acts: Array<{ what: string; where: string; scenes: number }>; scenes: Scene[] };
/** The Pillow's Cold Note (writer lab, live-after2/nurse-13e.json) */
const PILLOW: Script = {"idea":"Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow","figure":"THE OLD PATIENT IN BED NINE","cast":["VALENTINA, a glamorous Latina woman in her late twenties with voluminous dark waves","JAMAL, a magnetic Black man in his early thirties with a big joyful laugh","THE OLD PATIENT IN BED NINE, a frail woman in her eighties with thin white hair and sunken eyes with one wet glint, wearing a pale hospital gown, who stands and sits unnaturally still"],"acts":[{"what":"VALENTINA and JAMAL sit at the nurses' station near the end of their shift, and through the open door of room nine they see THE OLD PATIENT IN BED NINE sitting up, silent, staring fixedly into the dark corner of her room as she always does. Jamal jokes about her stillness to cut the tension, but Valentina admits the staring unsettles her more each night. The ward clock ticks past two, and Valentina glances toward room nine, uneasy.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","scenes":5},{"what":"VALENTINA ALONE: at 2:30 she walks the corridor alone to check on bed nine while Jamal finishes charting, and she steps into room nine to find the bed empty, the blanket flat and cold, the patient gone. She lifts the pillow and finds a folded note tucked beneath it, and her hand trembles as she unfolds it to read a single handwritten line. She calls out for Jamal, her voice cracking, and he comes running down the corridor toward her.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","scenes":4},{"what":"Jamal reaches Valentina in room nine and reads the note over her shoulder, and together they realize it names the exact time it is right now. Valentina whispers that the corner the patient always stared at is the one place neither of them has checked, and they turn together to face it. In the dark corner by the window, THE OLD PATIENT IN BED NINE stands perfectly still, facing them, having been there the whole time.","where":"room nine, a dim hospital room with one bed, painted walls, a dark corner by the window","scenes":4}],"scenes":[{"visual":"Valentina and Jamal sit at the nurses' station, a chart open between them, the ward humming in silence.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","beat":"hold","who":["VALENTINA","JAMAL"],"secs":12},{"visual":"Jamal taps a pen twice on the counter, nodding toward the open door of room nine down the corridor.","caption":"Jamal: She hasn't moved an inch in three hours, I timed her on my break.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","tone":"light, joking to break tension","feel":"amused, a little nervous underneath"},{"visual":"Through the open door, Valentina and Jamal see The Old Patient In Bed Nine sitting up, staring at her dark corner.","caption":"Valentina: Every night it's worse, like she's waiting for the corner to finally answer her back.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","tone":"quiet, unsettled","feel":"uneasy, trying to sound steady"},{"visual":"The digital wall clock behind the nurses' station ticks forward silently, its red digits glowing in the empty corridor.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","beat":"insert","thing":"a digital wall clock behind the nurses station","reads":"2:30","secs":4},{"visual":"Valentina closes the chart slowly and glances down the corridor toward room nine's open door, her hand pausing.","caption":"Jamal: You're doing it too now, staring like she does. Come on, it's almost time to round.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","tone":"gently teasing, masking his own unease","feel":"forcing calm, watching her closely"},{"visual":"Valentina walks alone down the corridor, pushing open the door marked nine to look inside.","caption":"VALENTINA: It's almost half past, I'll just check on her before we finish the rounds.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","tone":"muttering to herself, uneasy","solo":"VALENTINA","feel":"nervous, forcing calm"},{"visual":"A digital wall clock behind the nurses station, its red digits changed since last shown.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","beat":"insert","thing":"a digital wall clock behind the nurses station","reads":"2:30","solo":"VALENTINA","secs":4},{"visual":"Valentina stands in the doorway staring at the flat, cold blanket where a body should be.","caption":"VALENTINA: Her bed's empty. The blanket's not even warm, like nobody's been in it all night.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","tone":"whispering, afraid","solo":"VALENTINA","feel":"stunned, heart pounding"},{"visual":"The trembling hand lifts the pillow and pulls out a folded note tucked beneath it.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","beat":"insert","thing":"a folded handwritten note tucked under the pillow","solo":"VALENTINA","secs":4},{"visual":"Jamal reaches Valentina beside the empty bed in room nine and leans close to read the note trembling in her hand.","caption":"JAMAL: Read it again, slow, because I don't think I heard that right the first time.","where":"room nine, a dim hospital room with one bed, painted walls, a dark corner by the window","tone":"breathless, trying to stay calm","beat":"over","feel":"shaken, forcing steadiness"},{"visual":"Close on the folded handwritten note in a hand, one line of shaky writing naming a time.","where":"room nine, a dim hospital room with one bed, painted walls, a dark corner by the window","beat":"insert","thing":"a folded handwritten note","reads":"2:30","secs":4},{"visual":"Valentina lowers the note and turns her head slowly toward the dark corner by the window, Jamal watching her.","caption":"VALENTINA: It says right now. And that corner, we never once checked that corner tonight.","where":"room nine, a dim hospital room with one bed, painted walls, a dark corner by the window","tone":"a whisper cracking with dread","beat":"two","feel":"terror dawning, barely able to speak"},{"visual":"In the dark corner by the window, THE OLD PATIENT IN BED NINE stands rigid, sunken eyes wet and fixed on Valentina and Jamal.","where":"room nine, a dim hospital room with one bed, painted walls, a dark corner by the window","button":"blackout"}]};
/** The Dark She Watches (writer lab, live-after2/nurse-13d.json) — the GOOD one: one clock insert, 2:30, after "It's 2:15" */
const GOOD: Script = {"idea":"Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow","figure":"ETTA","cast":["VALENTINA, a glamorous Latina woman in her late twenties with voluminous dark waves","JAMAL, a magnetic Black man in his early thirties with a big joyful laugh","ETTA, the old patient in bed nine — a frail woman in her eighties with thin white hair, sunken eyes with one wet glint, wearing a pale hospital gown, who never speaks and holds perfectly still"],"acts":[{"what":"VALENTINA and JAMAL sit at the nurses' station near room nine, the ward silent except for a distant monitor beep; through the open door they see ETTA, as always, sitting up and staring fixedly at the dark corner of her room, never at them, never speaking. JAMAL jokes to break the quiet, but VALENTINA admits the staring unnerves her more every night. The scene ends with VALENTINA checking the clock — 2:15 — and saying she'll do the next round alone.","where":"a quiet hospital ward corridor at night, fluorescent lights humming over empty gurneys","scenes":5},{"what":"VALENTINA ALONE: she steps into room nine for her 2:30 round and finds the bed empty, sheets flat and undisturbed, ETTA nowhere in sight. Lifting the pillow to straighten it, she finds a folded note tucked beneath, and her hand trembles as she unfolds it. She reads a single unsettling line written in a shaky old hand, then hears JAMAL's voice calling from the corridor and rushes to the door, note clutched tight.","where":"room nine, a dim patient room with one hospital bed, a dark corner, and a curtained window","scenes":4},{"what":"JAMAL arrives at the doorway and VALENTINA shows him the note, both now standing just inside room nine staring at the empty bed. They want the same thing now — an explanation, proof this is some mistake — but the room holds only silence and the deepening dark of that corner ETTA always watched. The film ends as both their eyes follow the note's words to that corner, where ETTA now stands perfectly still, facing the wall, exactly where she always stared.","where":"room nine, a dim patient room with one hospital bed, a dark corner, and a curtained window","scenes":4}],"scenes":[{"visual":"Valentina and Jamal sit at the nurses' station, fluorescent light buzzing as a distant monitor beeps once, twice.","where":"a quiet hospital ward corridor at night, fluorescent lights humming over empty gurneys","beat":"hold","secs":10},{"visual":"Jamal taps a pen against the counter while Valentina glances toward the open door of room nine.","caption":"JAMAL: You know, if this ward got any quieter, I'd start checking my own pulse for fun.","where":"a quiet hospital ward corridor at night, fluorescent lights humming over empty gurneys","tone":"light, joking to cut tension","beat":"two","feel":"amused, trying to lighten the mood"},{"visual":"Through the open door, Valentina and Jamal see Etta upright in bed nine, staring fixed at the dark corner.","caption":"VALENTINA: She hasn't blinked at that corner in an hour. It's worse every single night, I swear.","where":"a quiet hospital ward corridor at night, fluorescent lights humming over empty gurneys","tone":"quiet, unsettled","beat":"two","feel":"uneasy, trying to stay calm"},{"visual":"Jamal sets his pen down flat on the counter, no longer tapping, and looks toward the door of room nine.","caption":"JAMAL: She's just an old woman staring at nothing. There's nothing there worth losing sleep over.","where":"a quiet hospital ward corridor at night, fluorescent lights humming over empty gurneys","tone":"reassuring himself as much as her","beat":"over","feel":"forcing confidence over doubt"},{"visual":"The digital clock on the wall reads out its red digits as Valentina rises, pulling her cardigan straight.","caption":"VALENTINA: It's 2:15. I'll take the next round myself, you stay here and rest.","where":"a quiet hospital ward corridor at night, fluorescent lights humming over empty gurneys","tone":"firm but quiet, masking nerves","feel":"resolved, pushing past fear"},{"visual":"Valentina steps into room nine and finds bed nine empty, its sheets flat and undisturbed, no sign of Etta.","caption":"VALENTINA: Etta? It's just me, I'm here for the two thirty round, you can come out now.","where":"room nine, a dim patient room with one hospital bed, a dark corner, and a curtained window","tone":"uneasy, forcing calm","beat":"two","solo":"VALENTINA","feel":"unsettled, bracing herself"},{"visual":"A red-digit clock on the wall reads 2:30, glowing steady above the empty, flat-sheeted bed nine.","where":"room nine, a dim patient room with one hospital bed, a dark corner, and a curtained window","beat":"insert","thing":"a red-digit clock on the wall","reads":"2:30","secs":4},{"visual":"Valentina lifts the pillow on bed nine and pulls out a folded note, unfolding it with trembling fingers.","caption":"VALENTINA: She wrote this. She actually sat here and wrote this, with her own two hands.","where":"room nine, a dim patient room with one hospital bed, a dark corner, and a curtained window","tone":"whispering, frightened wonder","beat":"two","solo":"VALENTINA","feel":"shaken, disbelieving"},{"visual":"Hearing Jamal's distant call from the corridor, Valentina clutches the note tight and turns toward the door.","caption":"VALENTINA: In here, hurry, you need to see what she left me under the pillow.","where":"room nine, a dim patient room with one hospital bed, a dark corner, and a curtained window","tone":"urgent, voice cracking","beat":"two","solo":"VALENTINA","feel":"frightened, desperate for help"},{"visual":"Jamal hurries into room nine to Valentina, who thrusts the folded note toward him with a shaking hand.","caption":"VALENTINA: Read it. She left this under the pillow and the bed hasn't been slept in for hours.","where":"room nine, a dim patient room with one hospital bed, a dark corner, and a curtained window","tone":"breathless, barely holding it together","beat":"two","feel":"frightened, urgent"},{"visual":"The note, held open between two hands, its shaky old handwriting filling the page.","where":"room nine, a dim patient room with one hospital bed, a dark corner, and a curtained window","beat":"insert","thing":"the folded note from under the pillow","secs":4},{"visual":"Jamal lowers the note slowly, staring past Valentina at the bed's flat, undisturbed sheets, his voice dropping.","caption":"JAMAL: It says stop checking the corner. That's it. That's all she wrote, over and over.","where":"room nine, a dim patient room with one hospital bed, a dark corner, and a curtained window","tone":"hushed, unsettled","beat":"over","feel":"cold dread creeping in"},{"visual":"In the dark corner Etta stands facing the wall, thin white hair hanging still, one sunken eye catching a wet glint as it slides toward them.","where":"room nine, a dim patient room with one hospital bed, a dark corner, and a curtained window","button":"blackout"}]};
/** The Corner She Watches (writer lab, live-after/nurse-4.json) — its shot 1 pushes open room nine's door and finds the bed empty */
const FOUR: Script = {"idea":"Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow","figure":"the old patient in bed nine","cast":["VALENTINA, a glamorous Latina woman in her late twenties with voluminous dark waves","JAMAL, a magnetic Black man in his early thirties with a big joyful laugh","the old patient in bed nine, a frail woman in her eighties with thin white hair and a hospital gown, her skin oddly pale as old candle wax"],"acts":[],"scenes":[{"visual":"Valentina pushes open the door of room nine and finds the bed empty, sheets thrown back and flat.","caption":"VALENTINA: Jamal, come look at this, bed nine is completely empty right now.","where":"a quiet hospital ward corridor outside room nine at night, dim fluorescent light","tone":"tense, urgent","beat":"two","solo":"VALENTINA","feel":"alarmed, trying to stay calm"},{"visual":"Jamal walks in to join Valentina beside the empty bed, and lifts a folded note out from under the flattened pillow.","caption":"JAMAL: There's a note here, Val, tucked right under where her head would be.","where":"the inside of room nine, an empty hospital bed and a dark corner beyond it","tone":"low, uneasy","beat":"two","feel":"wary, reluctant"},{"visual":"Close on the note in Jamal's hand, its folded paper edge trembling slightly as his fingers hold it steady.","caption":"VALENTINA: What does it say? Read it, I can't just stand here guessing.","where":"the inside of room nine, an empty hospital bed and a dark corner beyond it","tone":"sharp whisper, barely controlled fear","feel":"frightened, pressing for answers"},{"visual":"In the dark corner the old patient in bed nine stands small and still, candle-wax pale, one eye open far too wide and unblinking.","where":"the inside of room nine, an empty hospital bed and a dark corner beyond it","button":"blackout"}]};

const PAIR = ["VALENTINA", "JAMAL"];
const ON = { ACTED_PLACE_WORDS: "on", ACTED_CLOCK_STORY: "on" };
const OFF = { ACTED_PLACE_WORDS: "off", ACTED_CLOCK_STORY: "off" };
const HALL = PILLOW.scenes[0].where!, ROOM = PILLOW.scenes[9].where!;
const turnAt = (s: Script): number => turnOf(s.scenes, { idea: s.idea, acts: s.acts });
/** heldFaults reads its switches off the process (as film-engine.server.ts calls it) — set for one call, then put back */
const withEnv = <R,>(env: Record<string, string>, fn: () => R): R => {
  const was = Object.fromEntries(Object.keys(env).map((k) => [k, process.env[k]]));
  Object.assign(process.env, env);
  try { return fn(); } finally { for (const [k, v] of Object.entries(was)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
};
const leads = (s: Scene[]): string[] => s.map((x) => (/^\s*([^:]{1,40}):/.exec(x.caption || "") || [])[1] || "");
/** the stretch the engine films alone (film-dialogue.server.ts calls soloRunOf with each shot's place, lead, mark and words) */
const runOf = (s: Scene[]) => soloRunOf({ pair: PAIR, places: s.map((x) => (x.where || "").toLowerCase()), leads: leads(s), solos: s.map((x) => x.solo), empty: s.map((x) => x.beat === "insert"), visuals: s.map((x) => x.visual) }).run;
const at = (s: Scene[], i: number, x: Partial<Scene>): Scene[] => s.map((y, k) => (k === i ? { ...y, ...x } : y));

/* ═════════ F1 · THE PLACE ITS WORDS PUT THEM IN ═════════ */

test("F1 · shots 8 and 9 are set in room nine — after shot 6 opens its door; shot 6 and the station's clock stay in the corridor", () => {
  const r = placeByWords(PILLOW.scenes, { people: PAIR, env: ON });
  assert.deepEqual(r.moved.map((m) => [m.at, m.why, m.door, m.to === ROOM, m.from === HALL]), [[7, "blanket", 5, true, true], [8, "pillow", 5, true, true]]);
  assert.equal(r.scenes.map((s) => (s.where === ROOM ? "R" : "H")).join(""), "HHHHHHHRRRRRR");
  // the stretch alone follows her in: the "solo" of shots 6 and 7, left in the corridor, goes
  assert.deepEqual(r.unsolo, [5, 6]);
  assert.deepEqual(r.scenes.map((s) => s.solo || ""), ["", "", "", "", "", "", "", "VALENTINA", "VALENTINA", "", "", "", ""]);
  // nothing else of any shot changes
  r.scenes.forEach((s, i) => { const { where: _a, solo: _b, ...x } = s; const { where: _c, solo: _d, ...y } = PILLOW.scenes[i]; assert.deepEqual(x, y, `shot ${i + 1}`); });
  // the script itself is not touched
  assert.equal(PILLOW.scenes[7].where, HALL);
});

test("F1 · the stretch the engine films alone: before, in the corridor (shots 6–9: the blanket and the pillow there); now, in room nine (8–9), JAMAL arriving in 10", () => {
  assert.deepEqual(runOf(PILLOW.scenes), { from: 5, to: 8, who: "VALENTINA", other: "JAMAL", place: HALL.toLowerCase(), master: 0 });
  const now = placeByWords(PILLOW.scenes, { people: PAIR, env: ON }).scenes;
  assert.deepEqual(runOf(now), { from: 7, to: 8, who: "VALENTINA", other: "JAMAL", place: ROOM.toLowerCase(), master: 9 });
  // (had only the shots moved and the marks stayed, the stretch would open on shot 6 in the corridor, and room nine's 8–9 — marked
  //  solo, outside it — would be filmed with the two: JAMAL beside the bed before he comes in)
  const kept = now.map((s, i) => (PILLOW.scenes[i].solo ? { ...s, solo: PILLOW.scenes[i].solo } : s));
  assert.equal(runOf(kept)?.place, HALL.toLowerCase());
});

test("F1 · it rides personInserts — the first of the free fixes film-engine.server.ts calls — and twice is once", () => {
  const p = personInserts(PILLOW.scenes, { figure: PILLOW.figure, people: PAIR, cast: PILLOW.cast, env: ON });
  assert.deepEqual(p.placed, [7, 8]);
  assert.deepEqual(p.changed, [], "no insert of somebody here");
  assert.deepEqual(p.scenes, placeByWords(PILLOW.scenes, { people: PAIR, env: ON }).scenes);
  const again = placeByWords(p.scenes, { people: PAIR, env: ON });
  assert.deepEqual([again.moved, again.unsolo], [[], []]);
  assert.deepEqual(again.scenes, p.scenes);
  // no wiring of its own: the engine already calls personInserts (then clockAtTurn) before its held check and before its beats
  const engine = fs.readFileSync(path.join(process.cwd(), "app", "lib", "film-engine.server.ts"), "utf8");
  assert.ok(/personInserts\(h\.scenes,/.test(engine) && /clockAtTurn\(p\.scenes,/.test(engine));
});

test("F1 · never moved: the shot at the door, a look in from where they stand, the other one's shot, anything after stepping back out", () => {
  // a look in from the doorway stays where they stand — the pillow after it still goes in
  const look = at(PILLOW.scenes, 7, { visual: "From the doorway, Valentina sees the flat, cold blanket where a body should be." });
  assert.deepEqual(placeByWords(look, { people: PAIR, env: ON }).moved.map((m) => m.at), [8]);
  // JAMAL's shot, at the station, between them: his, in the corridor
  const his = at(PILLOW.scenes, 8, { visual: "Jamal sets his pen down and rises from the chair.", caption: "JAMAL: Valentina? You've gone quiet over there, are you okay in there?", beat: undefined, thing: undefined, solo: undefined });
  const h = placeByWords(his, { people: PAIR, env: ON });
  assert.deepEqual(h.moved.map((m) => m.at), [7]);
  assert.equal(h.scenes[8].where, HALL);
  // …but once she is inside, a turn "toward the dark corner" is a turn inside the room — it goes in with her
  const turns = at(PILLOW.scenes, 8, { visual: "Valentina turns slowly toward the dark corner by the window.", beat: undefined, thing: undefined });
  assert.deepEqual(placeByWords(turns, { people: PAIR, env: ON }).moved.map((m) => [m.at, m.why]), [[7, "blanket"], [8, ""]]);
  // she steps back out: nothing from there on goes in
  const out = at(PILLOW.scenes, 8, { visual: "Valentina steps back out into the corridor, the folded note in her hand.", beat: undefined, thing: undefined });
  assert.deepEqual(placeByWords(out, { people: PAIR, env: ON }).moved.map((m) => m.at), [7]);
  // no way in at all ("toward room nine" is no door): nothing moves
  const noDoor = at(PILLOW.scenes, 5, { visual: "Valentina walks alone down the corridor toward room nine." });
  assert.deepEqual(placeByWords(noDoor, { people: PAIR, env: ON }).moved, []);
  // the four-shot film: shot 1 pushes open room nine's door and finds the bed — the shot at the door, at the threshold
  assert.equal(goesInto(FOUR.scenes[0].visual, placeNamed(FOUR.scenes[1].where)), true);
  const four = placeByWords(FOUR.scenes, { people: PAIR, env: ON });
  assert.deepEqual([four.moved, four.unsolo], [[], []]);
  assert.deepEqual(four.scenes, FOUR.scenes);
  // the good script: in room nine already
  assert.deepEqual(placeByWords(GOOD.scenes, { people: PAIR, env: ON }).scenes, GOOD.scenes);
});

test("F1 · PLACE — with no way in before it, a shot whose words have her AT room nine's things goes back in the one rewrite", () => {
  // no door shot, and shot 8 now TOUCHES the blanket: nothing can be set in code
  const v = at(at(PILLOW.scenes, 5, { visual: "Valentina walks alone down the corridor toward room nine." }), 7, { visual: "Valentina touches the flat, cold blanket where a body should be." });
  assert.deepEqual(placeByWords(v, { people: PAIR, env: ON }).moved, []);
  const f = placeFaults(v, { env: ON });
  assert.deepEqual(f.map((x) => [x.rule, x.shots]), [["PLACE", [7]]], "never the insert of the pillow: the rewrite can neither move it nor change its thing");
  assert.match(f[0].why, /^shot 8 is set in "quiet hospital ward corridor", and its words have them at the blanket of "room nine"$/);
  const truth = { idea: PILLOW.idea, turn: turnAt(PILLOW) };
  const faults = withEnv(ON, () => heldFaults({ scenes: v, figure: PILLOW.figure, truth }));
  assert.deepEqual(faults.find((x) => x.rule === "PLACE")?.shots, [7]);
  const asked = heldAsk({ idea: PILLOW.idea, figure: PILLOW.figure, two: PAIR, scenes: v, faults: [f[0]] });
  assert.deepEqual(asked.shots, [7]);
  assert.ok(asked.ask.includes("· A SHOT IS NOT WHERE ITS WORDS PUT THEM — shot 8 is set in"));
  assert.ok(asked.ask.includes("what belongs to another place is only SEEN, through its open door, far off"));
  // the one rewrite comes in only when the shot then happens where it is set
  const check = (s: Scene[]) => withEnv(ON, () => heldFaults({ scenes: s, figure: PILLOW.figure, truth }).filter((x) => x.rule === "PLACE"));
  const good = takeHeld(v, [{ shot: 8, visual: "Through room nine's open door, Valentina stares at the flat, cold blanket where a body should be.", caption: v[7].caption }], { faults: [f[0]], speakers: PAIR, check });
  assert.deepEqual([good.fixed, good.still], [["PLACE"], []]);
  assert.equal(good.scenes[7].where, HALL, "it keeps its WHERE");
  const bad = takeHeld(v, [{ shot: 8, visual: "Valentina smooths the flat, cold blanket where a body should be.", caption: v[7].caption }], { faults: [f[0]], speakers: PAIR, check });
  assert.deepEqual(bad.fixed, []);
  // the eighth film's PILLOW as the engine holds it: nothing left to ask
  const held = personInserts(PILLOW.scenes, { figure: PILLOW.figure, people: PAIR, cast: PILLOW.cast, env: ON }).scenes;
  assert.deepEqual(placeFaults(held, { env: ON }), []);
  for (const s of [GOOD, FOUR]) assert.deepEqual(placeFaults(s.scenes, { env: ON }), [], "the good scripts");
});

test("F1 · the words, read: a fixture said as a thing, a place by its WHERE, the way in", () => {
  assert.deepEqual(fixturesNamed("Valentina stands in the doorway staring at the flat, cold blanket where a body should be."), ["blanket"]);
  assert.deepEqual(fixturesNamed("Through the open door, Valentina and Jamal see The Old Patient In Bed Nine sitting up, staring at her dark corner."), ["corner"], "Bed Nine in her name is no bed");
  assert.deepEqual(fixturesNamed("She covers her mouth with both hands."), []);
  assert.deepEqual(fixturesNamed("A digital wall clock behind the nurses station, its red digits changed since last shown."), ["station"]);
  assert.deepEqual(placeNamed(ROOM), { label: ROOM, name: "room nine", noun: "room", id: "nine", fixtures: ["bed", "corner"] });
  assert.equal(placeNamed(HALL).noun, "corridor");
  assert.equal(placeNamed("a quiet hospital ward corridor outside room nine at night, dim fluorescent light").noun, "corridor", "the corridor OUTSIDE room nine is a corridor");
  assert.equal(placeNamed("the inside of room nine, an empty hospital bed and a dark corner beyond it").name, "room nine");
  const nine = placeNamed(ROOM);
  for (const yes of ["Valentina walks alone down the corridor, pushing open the door marked nine to look inside.", "Valentina steps into room nine and freezes.", "He eases open room nine's heavy door.", "She enters room 9 alone."]) assert.equal(goesInto(yes, nine), true, yes);
  for (const no of ["Jamal taps a pen twice on the counter, nodding toward the open door of room nine down the corridor.", "Valentina glances down the corridor toward room nine's open door.", "Through the open door, Valentina and Jamal see The Old Patient In Bed Nine."]) assert.equal(goesInto(no, nine), false, no);
  assert.equal(goesInto("Omar pushes open the basement door and steps down.", placeNamed("the basement, damp concrete and old boxes")), true);
});

/* ═════════ F2 · THE CLOCK AGREES WITH THE STORY ═════════ */

test("F2 · the station clock reads 2:25 before the turn and 2:30 just after it — 'It's almost half past' is said between them", () => {
  const turn = turnAt(PILLOW);
  assert.equal(turn, 5, "the turn: act 2, 'at 2:30 she walks the corridor'");
  const c = clockAtTurn(PILLOW.scenes, { idea: PILLOW.idea, turn, env: ON });
  assert.deepEqual(clockInserts(c.scenes).map((i) => [i, c.scenes[i].reads]), [[3, "2:25"], [6, "2:30"]]);
  assert.deepEqual(c.changed, [3]);
  assert.equal(c.scenes[3].visual, PILLOW.scenes[3].visual, "its picture names no time: left as it is");
  assert.equal(c.scenes[10].reads, "2:30", "the note naming the time is no clock");
  // round 5 (off): the clock before the turn read the idea's time, and the same clock read it again
  const old = clockAtTurn(PILLOW.scenes, { idea: PILLOW.idea, turn, env: OFF });
  assert.deepEqual([old.scenes[3].reads, old.scenes[6].reads, old.changed], ["2:30", "2:30", []]);
  // twice is once
  assert.deepEqual(clockAtTurn(c.scenes, { idea: PILLOW.idea, turn, env: ON }).changed, []);
  // as the engine holds it (personInserts, then clockAtTurn): nothing is held of the clock, nor of the place
  const held = clockAtTurn(personInserts(PILLOW.scenes, { figure: PILLOW.figure, people: PAIR, cast: PILLOW.cast, env: ON }).scenes, { idea: PILLOW.idea, turn, env: ON }).scenes;
  const faults = withEnv(ON, () => heldFaults({ scenes: held, figure: PILLOW.figure, truth: { idea: PILLOW.idea, turn } }));
  assert.deepEqual(faults.filter((f) => f.rule === "PLACE" || f.rule === "HOURS" || f.rule === "CLOCK"), []);
});

test("F2 · what the story says the earlier clock reads — 'It's 2:15', 'almost half past', nothing said — and when the later clock is the turn's", () => {
  const idea = PILLOW.idea;
  const film = (line: string, post: Partial<Scene> = {}, pre: Partial<Scene> = {}): Scene[] => [
    { visual: "Valentina and Jamal sit at the nurses' station.", beat: "hold" },
    { visual: "The station clock glows red.", beat: "insert", thing: "the station clock", reads: "2:30", ...pre },
    { visual: "Jamal looks up from the chart.", caption: `JAMAL: ${line}` },
    { visual: "Valentina walks down the corridor to room nine.", caption: "VALENTINA: I'll check on her before the round, stay here." },
    { visual: "The station clock again.", beat: "insert", thing: "the station clock", reads: "2:30", ...post },
    { visual: "Valentina stares at the empty bed.", caption: "VALENTINA: She isn't here, the bed is cold and empty." },
    { visual: "Jamal comes running.", caption: "JAMAL: What is it, what did you find in there tonight?" },
    { visual: "In the dark corner the old patient stands still." },
  ];
  const reads = (s: Scene[], env = ON) => clockAtTurn(s, { idea, turn: 3, env }).scenes.map((x) => x.reads).filter(Boolean);
  assert.deepEqual(reads(film("It's 2:15, we still have a few minutes before the round.")), ["2:15", "2:30"]);
  assert.deepEqual(reads(film("It's almost half past, go on then.")), ["2:25", "2:30"]);
  assert.deepEqual(reads(film("Quiet night, nothing on the monitors at all.")), ["2:15", "2:30"], "the same clock at 2:30 twice: the later one is the turn's");
  assert.deepEqual(reads(film("Quiet night, nothing on the monitors at all.", {}, { reads: "2:20" })), ["2:20", "2:30"], "an earlier reading of its own stays");
  // another clock, reading earlier, after the turn, and nothing said: round 5's answer — the clock before is the turn's
  assert.deepEqual(reads(film("Quiet night, nothing on the monitors at all.", { thing: "Valentina's wristwatch", reads: "2:10" })), ["2:30", "2:31"]);
  // off: round 5 — the clock before the turn reads the idea's time, the one after left at it
  assert.deepEqual(reads(film("It's almost half past, go on then."), OFF), ["2:30", "2:30"]);
  // the same clock shown again later, after the turn's, reads later than it
  const late: Scene[] = [...film("Quiet night, nothing on the monitors at all."), { visual: "The station clock once more.", beat: "insert", thing: "the station clock", reads: "2:30" }, { visual: "The end." }];
  assert.deepEqual(clockAtTurn(late, { idea, turn: 3, env: ON }).scenes.map((x) => x.reads).filter(Boolean), ["2:15", "2:30", "2:31"]);
});

test("F2 · nothing else moves: the good script's one clock, round 5's own cases", () => {
  const g = clockAtTurn(GOOD.scenes, { idea: GOOD.idea, turn: turnAt(GOOD), env: ON });
  assert.deepEqual([g.changed, g.scenes[6].reads], [[], "2:30"]);
  assert.deepEqual(g.scenes, clockAtTurn(GOOD.scenes, { idea: GOOD.idea, turn: turnAt(GOOD), env: OFF }).scenes);
  // (round 5's: a clock before the turn reading later is the turn's; one after reading earlier, a minute after it)
  const n13 = PILLOW.idea;
  for (const env of [ON, OFF]) {
    const clocks = clockAtTurn([{ beat: "insert", thing: "the wall clock", reads: "2:45" }, { beat: "two", thing: "" }, { beat: "insert", thing: "the wall clock", reads: "2:10" }], { idea: n13, turn: 1, env });
    assert.deepEqual(clocks.scenes.map((s) => s.reads), ["2:30", undefined, "2:31"]);
    const motif = clockAtTurn([{ beat: "hold", visual: "x" }, { beat: "insert", thing: "a red-digit clock on the station wall", reads: "2:29", visual: "A red-digit clock on the station wall reads 2:29." }, { beat: "two", visual: "y" }], { idea: n13, turn: 2, env });
    assert.deepEqual([motif.scenes[1].reads, motif.scenes[1].visual], ["2:30", "A red-digit clock on the station wall reads 2:30."]);
  }
  assert.deepEqual(hoursFaults(GOOD.scenes, { idea: GOOD.idea, turn: turnAt(GOOD), env: ON }), []);
});

test("F2 · HOURS — the clock shows the time, then 'It's almost half past', and no later clock can take it: the line goes back", () => {
  const idea = PILLOW.idea;
  const s: Scene[] = [
    { visual: "Valentina and Jamal sit at the nurses' station.", beat: "hold" },
    { visual: "The station clock glows red.", beat: "insert", thing: "the station clock", reads: "2:30" },
    { visual: "Jamal looks up from the chart.", caption: "JAMAL: Quiet night, nothing on the monitors at all." },
    { visual: "Valentina rises from her chair.", caption: "VALENTINA: It's almost half past, I'll go and check on her now." },
    { visual: "Valentina walks down the corridor to room nine.", caption: "VALENTINA: Bed nine, last round of the night, then coffee." },
    { visual: "Valentina stares at the empty bed.", caption: "VALENTINA: She isn't here, the bed is cold and empty." },
    { visual: "Jamal comes running.", caption: "JAMAL: What is it, what did you find in there tonight?" },
    { visual: "In the dark corner the old patient stands still." },
  ];
  const f = hoursFaults(s, { idea, turn: 4, env: ON });
  assert.deepEqual(f.map((x) => [x.rule, x.shots]), [["HOURS", [3]]]);
  assert.match(f[0].why, /^shot 2's clock reads 2:30, and shot 4's line says it is not that time yet/);
  assert.ok(f[0].ask!.includes("REWRITE that line so it agrees with the clock — by then it IS 2:30"));
  assert.deepEqual(withEnv(ON, () => heldFaults({ scenes: s, truth: { idea, turn: 4 } })).find((x) => x.rule === "HOURS")?.shots, [3]);
  assert.equal(withEnv(OFF, () => heldFaults({ scenes: s, truth: { idea, turn: 4 } })).find((x) => x.rule === "HOURS"), undefined);
  // the live script before its free fix had it too (shot 4 at 2:30, shot 6's "It's almost half past") — the fix reads shot 4 earlier
  assert.deepEqual(hoursFaults(PILLOW.scenes, { idea, turn: 5, env: ON }).map((x) => x.shots), [[5]]);
  // what reads as the time still coming
  assert.equal(timeNotYet("It's almost half past, I'll just check on her.", idea), true);
  assert.equal(timeNotYet("It's nearly two-thirty now, and she hasn't moved.", idea), true);
  assert.equal(timeNotYet("Come on, it's almost time to round.", idea), false);
  assert.equal(timeNotYet("Come on, it's almost time to round.", idea, { loose: true }), true);
  assert.equal(timeNotYet("It's half past, go.", idea), false);
  assert.equal(timeNotYet("Almost three and she hasn't moved.", idea), false);
});

/* ═════════ THE SWITCHES ═════════ */

test("ACTED_PLACE_WORDS=off and ACTED_CLOCK_STORY=off — every function as before, byte for byte", () => {
  assert.equal(placeWordsOn({}), true); assert.equal(clockStoryOn({}), true);
  assert.equal(placeWordsOn(OFF), false); assert.equal(clockStoryOn(OFF), false);
  const p = placeByWords(PILLOW.scenes, { people: PAIR, env: OFF });
  assert.deepEqual([p.scenes, p.moved, p.unsolo], [PILLOW.scenes, [], []]);
  // personInserts: no `placed`, the places as written
  assert.deepEqual(personInserts(PILLOW.scenes, { figure: PILLOW.figure, people: PAIR, cast: PILLOW.cast, env: OFF }), { scenes: PILLOW.scenes, changed: [] });
  assert.deepEqual(placeFaults(PILLOW.scenes, { env: OFF }), []);
  assert.deepEqual(hoursFaults(PILLOW.scenes, { idea: PILLOW.idea, turn: 5, env: OFF }), []);
  // heldFaults: off is what it held before round 6b — on adds PLACE / HOURS only
  const truth = { idea: PILLOW.idea, turn: 5 };
  for (const s of [PILLOW, GOOD, FOUR]) {
    const off = withEnv(OFF, () => heldFaults({ scenes: s.scenes, figure: s.figure, truth: { idea: s.idea, turn: turnAt(s) } }));
    const on = withEnv(ON, () => heldFaults({ scenes: s.scenes, figure: s.figure, truth: { idea: s.idea, turn: turnAt(s) } }));
    assert.deepEqual(off, on.filter((f) => f.rule !== "PLACE" && f.rule !== "HOURS"));
    assert.ok(off.every((f) => f.rule !== "PLACE" && f.rule !== "HOURS"));
  }
  assert.deepEqual(withEnv(ON, () => heldFaults({ scenes: PILLOW.scenes, figure: PILLOW.figure, truth })).filter((f) => f.rule === "HOURS").map((f) => f.shots), [[5]], "the raw script, before its free fixes");
  // clockAtTurn off: round 5's answer on the live script — both clocks at 2:30, nothing changed
  assert.deepEqual(clockAtTurn(PILLOW.scenes, { idea: PILLOW.idea, turn: 5, env: OFF }).scenes, PILLOW.scenes);
});

/* ═════════ THE REPAIR PASS (2026-12-02) — two reviews of round 6b, each finding reproduced on the scripts below first ═════════
 * PLACE held a corner, a chair, shelves (every place has them) and "in room nine's doorway"; placeByWords moved the other one's
 * shot when nothing was marked solo, moved shots after she went BACK to the station, left a shot inside room nine in the corridor
 * when it said "from the corridor", kept a way in that already had her at the bed in the corridor, and took her solo marks when
 * only an insert went in; the station clock and room nine's wall clock were read as one clock; a clock the story STOPPED was
 * moved on a minute; the turn's clock two shots after the turn was missed (a paid HOURS ask on a correct script); "almost half
 * past three" read as 2:30 still coming; "It's almost 2:20" put 2:20 on the clock. */

const ROOM_GOOD = GOOD.scenes[5].where!;

test("repair · PLACE holds another place's BED and the bed's own things only — never a corner, a chair, shelves, nor 'in room nine's doorway'", () => {
  // (room nine's WHERE naming a chair too, as the reviewer's scripts had it)
  const CHAIRED = PILLOW.scenes.map((s) => (s.where === ROOM ? { ...s, where: "room nine, a dim hospital room with one bed, a chair, painted walls, a dark corner by the window" } : s));
  const truth = { idea: PILLOW.idea, turn: turnAt(PILLOW) };
  const held = (s: Scene[]) => clockAtTurn(personInserts(s, { figure: PILLOW.figure, people: PAIR, cast: PILLOW.cast, env: ON }).scenes, { idea: PILLOW.idea, turn: truth.turn, env: ON }).scenes;
  for (const visual of ["Jamal leans in the corner by the supply cart, arms folded.", "Jamal sits on the chair behind the counter, the chart on his knee.", "Jamal waits in room nine's doorway, one hand on the frame, watching the corridor."]) {
    const v = at(CHAIRED, 4, { visual });
    assert.deepEqual(placeFaults(v, { env: ON }), [], visual);
    assert.equal(withEnv(ON, () => heldFaults({ scenes: held(v), figure: PILLOW.figure, truth })).find((f) => f.rule === "PLACE"), undefined, visual);
  }
  // the house's kitchen has shelves of its own: the basement's WHERE naming "the shelves" makes none of the kitchen's the basement's
  const KITCHEN = "the kitchen of an old rented house at night, a long wooden table", CELLAR = "the basement, damp concrete, old boxes and the shelves along the wall";
  const house: Scene[] = [
    { visual: "Omar and Mei sit at the kitchen table, a candle between them.", where: KITCHEN, beat: "hold" },
    { visual: "Omar reaches for the shelves above the sink.", caption: "OMAR: Where did we put the key to the basement, Mei?", where: KITCHEN },
    { visual: "Mei pushes open the basement door and steps down.", caption: "MEI: Bring the torch. I can't see a thing past the stairs.", where: KITCHEN },
    { visual: "Omar and Mei stand among the old boxes.", caption: "OMAR: Nobody's been in this basement for years, look at the dust.", where: CELLAR },
    { visual: "In the far corner a figure stands still.", where: CELLAR },
  ];
  assert.deepEqual(placeFaults(house, { env: ON }), []);
  // …and room nine's own: a hand at the blanket in the corridor is still held (the test above, with no way in)
  const touch = at(at(PILLOW.scenes, 5, { visual: "Valentina walks alone down the corridor toward room nine." }), 7, { visual: "Valentina touches the flat, cold blanket where a body should be." });
  assert.deepEqual(placeFaults(touch, { env: ON }).map((f) => f.shots), [[7]]);
  // a good rewrite of another rule that sits Valentina on the corridor's chair is no longer refused over a false PLACE (the
  // reviewer's probe: the R5 line put right, "it broke what held")
  const R5 = at(CHAIRED, 2, { visual: "Valentina pulls the chart closer, not looking at the open door.", caption: "Valentina: Every night it's worse, like she's waiting for that corner to finally answer her back." });
  const threat = [CHAIRED[9].where!.toLowerCase()];
  const check = (s: Scene[]) => withEnv(ON, () => heldFaults({ scenes: held(s), figure: PILLOW.figure, truth, threat }));
  const faults = check(R5);
  assert.deepEqual(faults.filter((f) => f.rule === "R5" || f.rule === "PLACE").map((f) => [f.rule, f.shots]), [["R5", [2]]]);
  const took = takeHeld(R5, [{ shot: 3, visual: "Valentina sits on the chair behind the counter, pulling the chart closer, not looking up.", caption: "Valentina: Every night it's worse. I don't like how still she keeps herself." }], { faults: faults.filter((f) => f.rule === "R5"), speakers: PAIR, check });
  assert.deepEqual([took.fixed, took.still.filter((r) => r === "R5" || r === "PLACE")], [["R5"], []]);
});

test("repair · placeByWords: with nothing marked solo the other one's cutaway stays; she going BACK to the station makes nothing certain", () => {
  const bare = PILLOW.scenes.map(({ solo: _s, ...x }) => x as Scene);
  // Jamal at the station between her shots: his, in the corridor — he arrives in shot 10 (the builder put him in room nine first)
  const cut = at(bare, 8, { visual: "Jamal glances up from his charting, pen frozen mid-word, listening to the silence.", caption: "", beat: "react", thing: undefined, who: ["JAMAL"] });
  const c = placeByWords(cut, { people: PAIR, env: ON });
  assert.deepEqual([c.moved.map((m) => m.at), c.unsolo], [[7], []]);
  assert.equal(c.scenes[8].where, HALL);
  // nothing marked, the way in names her alone: a shot of hers that names nothing of the corridor's goes in with her
  const hers = at(bare, 8, { visual: "Valentina unfolds the note with shaking fingers.", beat: undefined, thing: undefined });
  assert.deepEqual(placeByWords(hers, { people: PAIR, env: ON }).moved.map((m) => [m.at, m.why]), [[7, "blanket"], [8, ""]]);
  // she lifts the pillow, then "hurries back to the nurses' station" (no step "out"): nothing moves, and PLACE asks for the pillow
  const back = at(at(PILLOW.scenes, 7, { visual: "Valentina lifts the pillow from the empty bed and finds a folded note.", caption: "VALENTINA: Her bed's empty. There's a note under her pillow, folded twice." }), 8, { visual: "Valentina hurries back to the nurses' station, the note pressed to her chest.", caption: "VALENTINA: Jamal? Jamal, where did you go? This isn't funny.", beat: undefined, thing: undefined });
  const b = placeByWords(back, { people: PAIR, env: ON });
  assert.deepEqual([b.moved, b.unsolo, b.scenes], [[], [], back]);
  assert.deepEqual(placeFaults(back, { env: ON }).map((f) => [f.rule, f.shots]), [["PLACE", [7]]]);
});

test("repair · placeByWords: inside, 'from the corridor' is where she hears FROM; a way in already at the bed goes in; only an insert in keeps her marks", () => {
  // The Dark She Watches with act 2 written in the corridor (as 13e's writer did): its way in, "steps into room nine and finds bed
  // nine empty, its sheets flat", and "Hearing Jamal's distant call from the corridor… turns toward the door" are both inside
  const v = GOOD.scenes.map((s, i) => (i >= 5 && i <= 8 ? { ...s, where: HALL } : s));
  const g = placeByWords(v, { people: PAIR, env: ON });
  assert.deepEqual([g.moved.map((m) => m.at), g.unsolo], [[5, 6, 7, 8], []]);
  assert.deepEqual(g.scenes, GOOD.scenes.map((s, i) => (i >= 5 && i <= 8 ? { ...s, where: ROOM_GOOD } : s)));
  assert.deepEqual(runOf(g.scenes), runOf(GOOD.scenes), "the stretch alone: shots 6–9 in room nine, as the good script has it");
  // 13e with shot 9 "spins back toward the corridor" — inside room nine, the stretch alone 8–9
  const spins = at(PILLOW.scenes, 8, { visual: "Valentina spins back toward the corridor, the folded note shaking in her hand.", caption: "VALENTINA: Come here, quick, you need to see what she left under her pillow.", beat: undefined, thing: undefined });
  const s = placeByWords(spins, { people: PAIR, env: ON });
  assert.deepEqual([s.moved.map((m) => m.at), s.unsolo], [[7, 8], [5, 6]]);
  assert.deepEqual(runOf(s.scenes), { from: 7, to: 8, who: "VALENTINA", other: "JAMAL", place: ROOM.toLowerCase(), master: 9 });
  // a look in through the door, then only the pillow insert goes in: her walk and her look stay hers, alone, in the corridor
  const look = at(PILLOW.scenes, 7, { visual: "Through the half-open door, Valentina sees the flat, cold blanket and the pillow where a body should be." });
  const l = placeByWords(look, { people: PAIR, env: ON });
  assert.deepEqual([l.moved.map((m) => m.at), l.unsolo], [[8], []]);
  assert.deepEqual(runOf(l.scenes), { from: 5, to: 7, who: "VALENTINA", other: "JAMAL", place: HALL.toLowerCase(), master: 0 });
});

test("repair · the clock: two clocks in two places are two clocks; 'Half past two, right on time' keeps the one before; a STOPPED clock keeps its time", () => {
  const idea = PILLOW.idea;
  const reads = (s: Scene[], turn: number, env = ON) => clockAtTurn(s, { idea, turn, env }).scenes.map((x) => x.reads).filter(Boolean);
  const two = (line: string, later: Partial<Scene>): Scene[] => [
    { visual: "Valentina and Jamal sit at the nurses' station.", beat: "hold", where: HALL },
    { visual: "Jamal looks up from the chart.", caption: "JAMAL: Quiet night, nothing on the monitors at all.", where: HALL },
    { visual: "The station clock glows red.", beat: "insert", thing: "the station clock", reads: "2:30", where: HALL },
    { visual: "Valentina stands and heads for room nine.", caption: `VALENTINA: ${line}`, where: HALL },
    { visual: "A clock above the empty bed.", beat: "insert", thing: "the wall clock in room nine", reads: "2:30", where: ROOM, ...later },
    { visual: "Valentina stares at the empty bed.", caption: "VALENTINA: She isn't here, the bed is cold and empty.", where: ROOM },
    { visual: "Jamal comes running.", caption: "JAMAL: What is it, what did you find in there tonight?", where: ROOM },
    { visual: "In the dark corner the old patient stands still.", where: ROOM },
  ];
  // room nine's wall clock is not the station clock: the station clock, at the turn, keeps 2:30 (the builder read it 2:15)
  assert.deepEqual(reads(two("Bed nine's round, then coffee.", {}), 3), ["2:30", "2:30"]);
  // the same station clock twice, "Half past two, right on time" said between: the first is right, the second reads later
  assert.deepEqual(reads(two("Half past two, right on time. Bed nine's round.", { thing: "the station clock", where: HALL }), 3), ["2:30", "2:31"]);
  // the idea's clocks STOP at 2:30: shown again "still frozen", it reads 2:30 — its words untouched
  const stops = "Two night-shift nurses on a quiet hospital ward: at 2:30 every clock on the ward stops, and the old patient in bed nine is gone from her bed";
  const frozen: Scene[] = [
    { visual: "Valentina and Jamal sit at the nurses' station.", beat: "hold", where: HALL },
    { visual: "The station clock glows red.", beat: "insert", thing: "the station clock", reads: "2:20", where: HALL },
    { visual: "Jamal stretches at the counter.", caption: "JAMAL: It's almost half past. Go do her round.", where: HALL },
    { visual: "Valentina looks back at the station clock.", caption: "VALENTINA: Half past two. And the second hand just stopped, look.", where: HALL },
    { visual: "The station clock, frozen at 2:30.", beat: "insert", thing: "the station clock", reads: "2:30", where: HALL },
    { visual: "Jamal checks his own wristwatch, frowning.", caption: "JAMAL: Mine's stopped too. That's not possible, I wound it tonight.", where: HALL },
    { visual: "The station clock, still frozen at 2:30, not one digit changed.", beat: "insert", thing: "the station clock", reads: "2:30", where: HALL },
    { visual: "In the dark corner the old patient stands still.", where: ROOM },
  ];
  const f = clockAtTurn(frozen, { idea: stops, turn: 3, env: ON });
  assert.deepEqual(f.scenes.map((x) => x.reads).filter(Boolean), ["2:20", "2:30", "2:30"]);
  assert.equal(f.scenes[6].visual, frozen[6].visual);
  // off: round 5, as before — the clock at or before the turn reads the idea's time
  assert.deepEqual(clockAtTurn(frozen, { idea: stops, turn: 3, env: OFF }).scenes.map((x) => x.reads).filter(Boolean), ["2:30", "2:30", "2:30"]);
  assert.deepEqual(reads(two("Bed nine's round, then coffee.", {}), 3, OFF), ["2:30", "2:30"]);
});

test("repair · the clock: the turn's clock two shots after the turn — no paid ask on a script that was right; 'almost half past three', 'almost 2:20'", () => {
  const idea = PILLOW.idea;
  // the station clock at 2:20, "It's almost half past", she steps into room nine (the turn), lifts the pillow, room nine's clock 2:30
  const s: Scene[] = [
    { visual: "Valentina and Jamal sit at the nurses' station, a chart between them.", beat: "hold", where: HALL },
    { visual: "Jamal taps a pen on the counter.", caption: "JAMAL: She hasn't moved an inch in three hours, I timed her.", where: HALL },
    { visual: "The red-digit clock behind the nurses' station glows in the empty corridor.", beat: "insert", thing: "the red-digit clock behind the nurses' station", reads: "2:20", where: HALL },
    { visual: "Jamal stretches at the counter and nods toward room nine.", caption: "JAMAL: It's almost half past. Go do her round, I'll finish the charts.", where: HALL },
    { visual: "Valentina steps into room nine and finds bed nine empty, its sheets flat and cold.", caption: "VALENTINA: Hello? It's just me, I'm here for your round, you can come out.", where: ROOM, solo: "VALENTINA" },
    { visual: "Valentina lifts the pillow and pulls out a folded note, her fingers trembling.", caption: "VALENTINA: She wrote this. She actually sat here and wrote this herself.", where: ROOM, solo: "VALENTINA" },
    { visual: "A red-digit clock on the wall of room nine glows above the empty bed.", beat: "insert", thing: "a red-digit clock on the wall of room nine", reads: "2:30", where: ROOM, solo: "VALENTINA" },
    { visual: "Valentina clutches the note and turns toward the door, calling out.", caption: "VALENTINA: Jamal, in here, hurry, you have to see this note.", where: ROOM, solo: "VALENTINA" },
    { visual: "Jamal hurries into room nine to Valentina, who holds the note out to him.", caption: "JAMAL: Read it to me, slowly, because I don't believe what I'm seeing.", where: ROOM },
    { visual: "Close on the folded note in a hand, one line of shaky writing.", beat: "insert", thing: "the folded note", where: ROOM },
    { visual: "Valentina lowers the note and turns toward the dark corner, Jamal frozen beside her.", caption: "VALENTINA: It says right now. And we never once checked that corner tonight.", where: ROOM },
    { visual: "In the dark corner, The Old Patient In Bed Nine stands rigid, eyes fixed on them.", where: ROOM },
  ];
  const turn = 4; // (she steps into room nine for the round)
  const on = clockAtTurn(s, { idea, turn, env: ON });
  assert.deepEqual([on.scenes[2].reads, on.scenes[6].reads, on.changed], ["2:20", "2:30", []], "as the writer had it");
  const asks = (x: Scene[], env: Record<string, string>) => withEnv(env, () => heldFaults({ scenes: x, figure: "The Old Patient In Bed Nine", truth: { idea, turn } }).filter((f) => ["CLOCK", "HOURS"].includes(f.rule)));
  assert.deepEqual(asks(on.scenes, ON), []);
  // off: round 5's answer, as before (the station clock made the turn's, room nine's left)
  const off = clockAtTurn(s, { idea, turn, env: OFF });
  assert.deepEqual([off.scenes[2].reads, off.scenes[6].reads], ["2:30", "2:30"]);
  assert.deepEqual(asks(off.scenes, OFF), []);
  // a whole time said after "almost" is that time: "almost half past THREE" is no 2:30 still coming
  assert.equal(timeNotYet("It's almost half past three, go home.", idea), false);
  assert.equal(timeNotYet("Nearly half past four and still no sign of her.", idea), false);
  assert.equal(timeNotYet("It's almost half past two.", idea), true);
  assert.equal(timeNotYet("It's almost half past.", idea), true);
  // "It's almost 2:20": the clock before it reads a little before 2:20, never 2:20
  const film = (line: string): Scene[] => [
    { visual: "Valentina and Jamal sit at the nurses' station.", beat: "hold" },
    { visual: "The station clock glows red.", beat: "insert", thing: "the station clock", reads: "2:30" },
    { visual: "Jamal looks up from the chart.", caption: `JAMAL: ${line}` },
    { visual: "Valentina walks down the corridor to room nine.", caption: "VALENTINA: I'll check on her before the round, stay here." },
    { visual: "The station clock again.", beat: "insert", thing: "the station clock", reads: "2:30" },
    { visual: "Valentina stares at the empty bed.", caption: "VALENTINA: She isn't here, the bed is cold and empty." },
    { visual: "Jamal comes running.", caption: "JAMAL: What is it, what did you find in there tonight?" },
    { visual: "In the dark corner the old patient stands still." },
  ];
  assert.deepEqual(clockAtTurn(film("It's almost 2:20, we still have a few minutes."), { idea, turn: 3, env: ON }).scenes.map((x) => x.reads).filter(Boolean), ["2:18", "2:30"]);
  assert.deepEqual(clockAtTurn(film("It's 2:15, we still have a few minutes."), { idea, turn: 3, env: ON }).scenes.map((x) => x.reads).filter(Boolean), ["2:15", "2:30"]);
});
