/* ROUND 5 — THE LIVE LAB, READ AS A VIEWER (2026-12-02). Five scripts the LIVE writer wrote on build e7bdad7f through the
 * customer's Horror room — LIVE, below, copied from the writer lab's live-after/ records, word for word: the hotel and the house
 * at 8 shots, the nurse idea at 13 twice (the second, "nurse-13b-rendered", was rendered as the seventh film). The engine's own
 * hold asked nothing of four of them; read as a viewer they had the nine faults this round fixes (acted-grammar.ts, "THE LIVE
 * LAB, READ AS A VIEWER — ROUND 5"; film-engine.server.ts; film-length.ts), each held here on the very text that showed it:
 *   1 · the hotel's GUEST, shown by its plan's last act and never cast (planFigureCast; "guest ledger" is no guest);
 *   2 · an eight-shot horror film opening on a spoken line (heldFaults R8);
 *   3 · the idea's 2:30 never on a clock, its note never close, one insert in eight or thirteen shots (clockAtTurn, CLOCK, FOUND,
 *       INSERTS, insertsOwned);
 *   4 · the house's figure written as an insert (personInserts);
 *   5 · "Almost nine o'clock check", "three in the morning", "Three a.m. silence" (timesHeld);
 *   6 · "watching that corner" over a picture that looks through the open door at it (pointsInView);
 *   7 · "So why is it just standing open like that." (questionsAsked);
 *   8 · "There's nothing under here" over a hand pulling out a note (deniesPicture, DENIES);
 *   9 · thirteen acted shots said to take 37–46 minutes; measured 49 to 80 (renderMinutes, laneMinutes).
 * ACTED_SCRIPT_TRUTH=off: none of 1–8 (the last test). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  LINE_NEVER_DENIES, clockAtTurn, deniesPicture, entryName, figureEntryOf, figureFromStart, figureSeenIn, heldAsk, heldFaults, hoursAgree, ideaFigureWord,
  ideaObject, ideaTime, insertsOwned, namedFigure, partsFigure, personInserts, planFigureCast, pointsInView, questionsAsked, scriptTruthOn, takeHeld,
  threatPlacesIn, timesHeld, timesIn, turnOf,
} from "../app/lib/acted-grammar.ts";
import { laneMinutes, maxShots, renderMinutes } from "../app/lib/film-length.ts";

type Scene = { visual: string; caption?: string; where?: string; beat?: string; thing?: string; reads?: string; secs?: number; who?: string[] };
type Live = { idea: string; cast: string[]; figure: string | null; acts: Array<{ what: string; where: string; scenes: number }>; scenes: Scene[] };
/** the live writer's own scripts, build e7bdad7f (writer lab, live-after/*.json: idea, cast, figure, acts, and each shot's words) */
const LIVE: Record<string, Live> = {
"hotel-8": {"idea":"Two night clerks at an old hotel: a guest keeps calling the front desk from a suite that has been locked for years","cast":["OMAR, a warm Middle Eastern man in his late thirties with a groomed beard","JAMAL, a magnetic Black man in his early thirties with a big joyful laugh"],"figure":"none","acts":[{"what":"OMAR wants to finish the overnight log quietly while JAMAL teases him about the slow shift, both settled and at ease. The switchboard lights up for Suite 9, the room both know has sat locked and empty for years, and OMAR answers to only static and breathing. JAMAL checks the old guest ledger and his joyful laugh fades when he sees the suite has no listed occupant and hasn't since it was sealed, and the phone rings again on its own.","where":"a hotel front desk at night, dim lamps and a wall of old brass room keys","scenes":4},{"what":"OMAR and JAMAL walk the hallway together to settle it themselves, OMAR gripping the master key and JAMAL holding a flashlight with his usual grin gone tight. They find the suite door already unlocked a crack despite its old chain and dust, and push it open to find the room spotless, the bed turned down, and the telephone receiver lifted off its cradle. As they step back into the hall the phone behind them rings once more, and they turn to see a GUEST, an elderly man in a buttoned nightshirt, standing perfectly still at the far end of the hallway, his face in shadow except for one wet glint of ","where":"a locked suite door at the end of a dark hallway, faded carpet and a cold draft","scenes":4}],"scenes":[{"visual":"Omar closes the thick overnight log and slides it aside while Jamal leans on the counter, grinning.","caption":"JAMAL: You've written the same line four times now, you know that overnight log isn't a novel.","where":"a hotel front desk at night, dim lamps and a wall of old brass room keys","beat":"two"},{"visual":"A single light on the old switchboard blinks awake behind them, and Omar lifts the receiver to answer it.","caption":"OMAR: It's lit up for nine again, must be a short in the old wiring somewhere behind that wall.","where":"a hotel front desk at night, dim lamps and a wall of old brass room keys","beat":"single"},{"visual":"Jamal drags the heavy guest ledger across the counter and flips it open, his grin fading as he scans the page.","caption":"JAMAL: There's no name booked into nine, not since they sealed it, that room's been empty for years.","where":"a hotel front desk at night, dim lamps and a wall of old brass room keys","beat":"over"},{"visual":"The switchboard light for nine blinks on again by itself as the brass keys on the wall tremble faintly.","where":"a hotel front desk at night, dim lamps and a wall of old brass room keys","beat":"insert","thing":"the switchboard light for suite nine, blinking on its own"},{"visual":"Omar and Jamal arrive at the locked suite door, Omar's hand tight on the master key.","caption":"OMAR: Nine years I've worked this desk and I've never once stood in front of this door.","where":"a locked suite door at the end of a dark hallway, faded carpet and a cold draft"},{"visual":"Jamal's flashlight finds the old chain hanging loose, the door already cracked open past it.","caption":"JAMAL: That chain's been rusted shut since before either of us got hired, and now look at it.","where":"a locked suite door at the end of a dark hallway, faded carpet and a cold draft"},{"visual":"Omar pushes the door wider, revealing the turned-down bed and the receiver lifted off its cradle.","caption":"OMAR: The bed's turned down like someone's expected, and that phone's already off the hook.","where":"a locked suite door at the end of a dark hallway, faded carpet and a cold draft"},{"visual":"The lifted telephone receiver lying off its cradle beside the spotless, turned-down bed, cord swaying slightly.","where":"a locked suite door at the end of a dark hallway, faded carpet and a cold draft"}]},
"house-8": {"idea":"Two friends house-sitting a big old house for the weekend: the basement door they locked an hour ago is standing open, and the dog will not go near it","cast":["MEI, a gentle East Asian woman in her mid twenties with sleek dark hair and a soft smile","OMAR, a warm Middle Eastern man in his late thirties with a groomed beard"],"figure":null,"acts":[{"what":"MEI and OMAR stand near the basement door, which they both locked an hour ago, and find it standing wide open onto the dark stairs below. They call for the dog, but it presses flat against the far wall and will not come near, trembling and refusing every step toward the doorway. OMAR checks the lock with his hand and finds it undamaged and still turned to locked, though the door swings loose on its hinge. The scene ends with MEI reaching for the light switch inside the frame, her hand hovering at the edge of the dark.","where":"a hallway at the top of the basement stairs in a big old house, painted walls and a plain door","scenes":4},{"what":"MEI flips the switch and the stairwell light comes on, and both she and OMAR look down into the stair at last. Something stands motionless at the bottom of the steps in the thrown light, a shape neither of them placed there, and the dog whines and backs further away behind them. OMAR says nothing can be down there and starts toward the top step, but MEI grips his arm and does not let him go further. The film ends on what they see at the bottom of the stairs: a thin, upright figure standing perfectly still in the dim light, unmoving, facing up toward them.","where":"a hallway at the top of the basement stairs in a big old house, painted walls and a plain door","scenes":4}],"scenes":[{"visual":"MEI and OMAR stand before the basement door, which they locked an hour ago, now standing wide open onto dark stairs.","where":"a hallway at the top of the basement stairs in a big old house, painted walls and a plain door","beat":"hold"},{"visual":"OMAR crouches, calling the big black dog, but it presses flat against the far wall, trembling, refusing to come.","caption":"OMAR: Come on, it's fine, nothing's down there, just come here to me.","where":"a hallway at the top of the basement stairs in a big old house, painted walls and a plain door"},{"visual":"OMAR runs his hand over the lock plate on the open door, finding it undamaged, still turned to locked.","caption":"MEI: You said you turned that lock yourself, you checked it twice before we left it.","where":"a hallway at the top of the basement stairs in a big old house, painted walls and a plain door"},{"visual":"MEI reaches toward the light switch inside the door frame, her fingers stopping at the edge of the dark.","caption":"MEI: It's still locked, Omar. So why is it just standing open like that.","where":"a hallway at the top of the basement stairs in a big old house, painted walls and a plain door"},{"visual":"Mei flips the switch and the stairwell light comes on, both she and Omar look down into the stairs.","caption":"MEI: The light's on now, so just tell me there's nothing there.","where":"a hallway at the top of the basement stairs in a big old house, painted walls and a plain door","beat":"two"},{"visual":"Far down at the bottom of the lit stairs the thin figure stands motionless in the grey coat, facing up toward them.","where":"a hallway at the top of the basement stairs in a big old house, painted walls and a plain door","beat":"insert","thing":"the thin figure standing motionless at the bottom of the stairs"},{"visual":"The big black dog whines once, low and long, and backs further away behind Mei and Omar, claws scraping the floor.","caption":"OMAR: Nothing can be down there, Mei, I'm going to go look.","where":"a hallway at the top of the basement stairs in a big old house, painted walls and a plain door","beat":"over"},{"visual":"Mei grips Omar's arm hard, holding him back at the top step, both staring down at the thin figure, unmoving.","where":"a hallway at the top of the basement stairs in a big old house, painted walls and a plain door"}]},
"nurse-13": {"idea":"Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow","cast":["JAMAL, a magnetic Black man in his early thirties with a big joyful laugh","VALENTINA, a glamorous Latina woman in her late twenties with voluminous dark waves","THE PATIENT IN BED NINE, an old woman, thin white hair, deeply lined face, wears a pale hospital gown, never speaks, one wrongness: she never blinks"],"figure":"THE PATIENT IN BED NINE","acts":[{"what":"JAMAL and VALENTINA sit at the night station doing rounds, trading quiet tired jokes to stay awake. Through the open door of room nine they both see THE PATIENT sitting up, perfectly still, staring at the dark corner of her room as she always does. Valentina checks the clock, says it's almost time for the nine o'clock check, and the two settle back into the silence of the corridor.","where":"a dim hospital ward corridor at night, pale fluorescent light humming","scenes":5},{"what":"VALENTINA ALONE: she goes in at 2:30 to check on the patient and finds the bed empty, the blanket still shaped like a body, the monitors still quietly beeping as if someone were attached. She lifts the pillow and finds a folded note tucked beneath it, and her hand trembles as she reads a single line written in shaky old handwriting: 'She is not looking at the corner. She is listening for you to come in.' JAMAL arrives at her call, and the two of them stand together over the empty bed, note between them.","where":"room nine, a single hospital bed by a dark corner, machines softly beeping","scenes":4},{"what":"JAMAL and VALENTINA want only to understand where the patient went, searching the small room with flashlights while the machines keep beeping for a body that isn't there. Slowly they both turn toward the dark corner the old woman always stared at, and the beam of light catches THE PATIENT standing pressed into the corner, facing the wall, utterly motionless, her bare feet together on the floor. The light holds on her unmoving back as neither nurse moves or speaks, and the film ends there.","where":"room nine, a single hospital bed by a dark corner, machines softly beeping","scenes":4}],"scenes":[{"visual":"Jamal taps a pen twice on the night station desk while Valentina slowly rolls a chart cart to a stop beside him.","where":"a dim hospital ward corridor at night, pale fluorescent light humming","beat":"hold"},{"visual":"Jamal slides a half-eaten sandwich across the desk toward Valentina, who waves it off with a tired smile.","caption":"JAMAL: Eat something, Valentina, you've been running on coffee since midnight again, honestly.","where":"a dim hospital ward corridor at night, pale fluorescent light humming","beat":"two"},{"visual":"Valentina pushes the sandwich back toward Jamal and taps the cart's folder shut with one finger.","caption":"VALENTINA: Coffee doesn't judge me at three in the morning, your sandwich definitely would.","where":"a dim hospital ward corridor at night, pale fluorescent light humming","beat":"over"},{"visual":"Through room nine's open door, Jamal and Valentina both see THE PATIENT IN BED NINE sitting upright, staring into the dark corner.","caption":"JAMAL: She's at it again, same corner, same stillness, every single night like clockwork.","where":"a dim hospital ward corridor at night, pale fluorescent light humming","beat":"two"},{"visual":"Valentina glances down at the wall clock, then squeezes Jamal's arm once before letting go.","caption":"VALENTINA: Almost nine o'clock check, I'll go first, you finish that sandwich of yours.","where":"a dim hospital ward corridor at night, pale fluorescent light humming","beat":"over"},{"visual":"Valentina pushes open the door of room nine and crosses to the bed, which lies flat and empty.","caption":"VALENTINA: Okay, time for your two-thirty check, let's see how you're doing tonight.","where":"room nine, a single hospital bed by a dark corner, machines softly beeping","beat":"two"},{"visual":"The blanket still holds the shape of a body, flat and sunken where the patient lay, the bed empty.","where":"room nine, a single hospital bed by a dark corner, machines softly beeping","beat":"insert","thing":"the hospital bed, blanket still shaped like a body, nobody in it"},{"visual":"Valentina lifts the pillow and finds a folded note tucked beneath it, her hand trembling as she opens it.","caption":"VALENTINA: She's gone, but the monitors are still beeping like she's right here, that's not possible.","where":"room nine, a single hospital bed by a dark corner, machines softly beeping","beat":"single"},{"visual":"Valentina reads the note again, her eyes widening as the paper shakes harder in her fingers.","where":"room nine, a single hospital bed by a dark corner, machines softly beeping","beat":"react"},{"visual":"Jamal hurries in to Valentina, sweeping his flashlight beam low across the flat, empty bed between them.","caption":"JAMAL: I came as fast as I could, tell me again exactly what that note said to you.","where":"room nine, a single hospital bed by a dark corner, machines softly beeping","beat":"two"},{"visual":"Valentina sweeps her flashlight along the skirting board and under the bed frame, finding only bare floor.","caption":"VALENTINA: It said she isn't looking at the corner, she's listening for us to come in.","where":"room nine, a single hospital bed by a dark corner, machines softly beeping","beat":"two"},{"visual":"Jamal's flashlight beam drifts, trembling, toward the dark corner the old woman always stared at.","where":"room nine, a single hospital bed by a dark corner, machines softly beeping","beat":"react"},{"visual":"The combined flashlight beams settle on THE PATIENT IN BED NINE pressed into the dark corner, bare feet together, facing the wall, unmoving, her thin white hair hanging still, and slowly her head begins to tilt to one side as neither nurse moves.","where":"room nine, a single hospital bed by a dark corner, machines softly beeping"}]},
"nurse-13b-rendered": {"idea":"Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow","cast":["VALENTINA, a glamorous Latina woman in her late twenties with voluminous dark waves","JAMAL, a magnetic Black man in his early thirties with a big joyful laugh","THE PATIENT IN BED NINE — a frail elderly woman, thin white hair, sunken eyes with one wet glint catching the light, wearing a pale hospital gown, sitting unnaturally still"],"figure":"THE PATIENT IN BED NINE","acts":[{"what":"VALENTINA and JAMAL sit at the near-empty nurses' station near 2 a.m., the ward silent except for a distant monitor beep. Through the open door of room nine down the hall they see THE PATIENT IN BED NINE sitting upright, utterly still, staring into the dark corner of her room as she always does. JAMAL jokes to ease the quiet, but VALENTINA admits the staring unsettles her more tonight than usual, and the scene ends with the corridor clock ticking toward 2:30 as VALENTINA rises to do her rounds alone.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","scenes":5},{"what":"VALENTINA ALONE: she walks into room nine for her 2:30 check and finds the bed empty, sheets cold and undisturbed as if no one rose from them, the dark corner now empty too. Her hand finds a folded note tucked beneath the pillow, and she unfolds it to read words that make her breath catch. JAMAL arrives at the doorway when she calls his name, and the scene ends with both of them staring down at the note together, the room suddenly feeling far too quiet.","where":"room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light","scenes":4},{"what":"VALENTINA and JAMAL stand over the empty bed, JAMAL insisting there must be an explanation while VALENTINA reads the note aloud, its words describing the corner itself as a place that has been watching back. A sound draws their eyes to the dark corner of the room, and the night-light flickers once. In the final shot they see THE PATIENT IN BED NINE standing perfectly still inside the dark corner, facing the wall instead of the room, exactly where she always stared from, as if she had been part of it all along.","where":"room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light","scenes":4}],"scenes":[{"visual":"Valentina and Jamal sit at the nurses' station, a distant monitor beeping once as Jamal slowly stirs a cup.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","beat":"hold"},{"visual":"Jamal taps a pen twice on the desk while Valentina slides a clipboard across toward him.","caption":"JAMAL: Three a.m. silence always makes me feel like the building's holding its breath.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors"},{"visual":"Valentina and Jamal look down the corridor where, through the open door, Patient In Bed Nine sits upright, staring into the dark corner.","caption":"VALENTINA: She hasn't moved an inch since my last round, just watching that corner like something's there.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors"},{"visual":"Jamal sets his cup down firmly while Valentina rubs at her bare arm, chasing off a sudden chill.","caption":"JAMAL: She's done that every shift for weeks, nothing's changed, it's just the medication, you know that.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors"},{"visual":"The wall clock above the station ticks forward, pushing her chair in without a word.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","beat":"insert","thing":"a round wall clock above the nurses station","reads":"2:28"},{"visual":"Valentina walks into room nine and stops short, staring at the bed where the covers lie flat and empty.","caption":"VALENTINA: She was right here, I checked her myself not twenty minutes ago.","where":"room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light","beat":"single"},{"visual":"A close shot of the bed shows the sheets smooth and cold, no wrinkle or warmth where a body should have pressed down.","where":"room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light","beat":"insert","thing":"the smooth, undisturbed bedsheet"},{"visual":"Valentina's hand slides under the pillow and pulls out a folded note, her fingers trembling as she opens it.","caption":"VALENTINA: There's nothing under here, there shouldn't be anything under here at all.","where":"room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light","beat":"single"},{"visual":"Valentina looks up toward the doorway as Jamal steps into room nine, his eyes dropping to the note in her hand.","caption":"VALENTINA: Jamal, look at this, tell me I'm not seeing what I think I'm seeing.","where":"room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light"},{"visual":"Jamal steps beside the empty bed where Valentina stands, taking the folded note gently from her trembling hand.","caption":"JAMAL: There's a logical explanation, someone moved her, a doctor signed a transfer, something ordinary like that.","where":"room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light","beat":"two"},{"visual":"Valentina holds the note up toward the little light, her eyes tracing the handwriting as her voice drops.","caption":"VALENTINA: It says the corner has been watching this whole time, that it isn't empty, that it never was.","where":"room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light","beat":"single"},{"visual":"A soft wet scrape, low and slow, drags once across the floor from the dark corner as the night-light flickers one time.","caption":"JAMAL: Val, that corner, tell me you heard that too, tell me I'm not losing my mind right now.","where":"room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light"},{"visual":"In the dark corner untouched by the night-light, Patient In Bed Nine stands rigid, facing the wall, thin white hair unmoving, one wet eye catching the faint glow as Valentina and Jamal freeze near the empty bed.","where":"room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light"}]},
};

const root = process.cwd();
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const engine = read("app", "lib", "film-engine.server.ts");
const shotsOf = (faults: ReadonlyArray<{ rule: string; shots: number[] }>, rule: string): number[] | undefined => faults.find((f) => f.rule === rule)?.shots.map((i) => i + 1);
const truthOf = (k: string) => ({ idea: LIVE[k].idea, turn: turnOf(LIVE[k].scenes, { idea: LIVE[k].idea, acts: LIVE[k].acts }) });
const withEnv = <T,>(k: string, v: string, f: () => T): T => { const was = process.env[k]; process.env[k] = v; try { return f(); } finally { if (was === undefined) delete process.env[k]; else process.env[k] = was; } };
const PATIENT = "THE PATIENT IN BED NINE";

/* ═════════ 1 · THE IDEA'S OWN FIGURE, BY ITS ROLE ═════════ */

test("1 · the hotel's GUEST — the idea's figure by its role, cast from the plan's own words, and read downstream as THE figure", () => {
  const h = LIVE["hotel-8"];
  assert.equal(ideaFigureWord(h.idea), "guest");
  assert.equal(ideaFigureWord(LIVE["nurse-13"].idea), "patient");
  assert.equal(ideaFigureWord(LIVE["house-8"].idea), "");
  assert.equal(ideaFigureWord("A late-night radio host keeps getting calls from a listener who describes, exactly, what the host is doing right now"), "listener");
  assert.equal(ideaFigureWord("A security guard on his last night shift at an empty shopping mall sees the mannequins have moved"), "mannequin");
  assert.equal(ideaFigureWord("Two night-shift nurses on a quiet hospital ward: one nurse hears a cart roll by"), "", "never the two's own role");
  // the live plan: cast only the two, while its LAST act shows "a GUEST, an elderly man in a buttoned nightshirt"
  const plan = { cast: h.cast, parts: h.acts.map((a) => ({ where: a.where, what: a.what })) };
  assert.equal(h.cast.length, 2);
  assert.equal(h.figure, "none");
  assert.equal(figureEntryOf(plan.cast, ["OMAR", "JAMAL"], { ending: plan.parts[1].what, idea: h.idea }), "");
  const cast3 = planFigureCast(plan, { chosen: ["OMAR", "JAMAL"], idea: h.idea });
  assert.equal(cast3.added, "THE GUEST, an elderly man in a buttoned nightshirt");
  assert.deepEqual(cast3.plan.cast, [...h.cast, cast3.added]);
  // …and everything downstream reads it as the figure: the plan's entry (every scene is told it), the treatment's `figure`
  // (partsFigure), and the "cast" line film-dialogue draws the portrait from (namedFigure)
  const entry = figureEntryOf(cast3.plan.cast, ["OMAR", "JAMAL"], { ending: plan.parts[1].what, idea: h.idea });
  assert.equal(entry, cast3.added);
  assert.equal(partsFigure(entryName(entry), null), "THE GUEST");
  assert.equal(namedFigure({ figure: "THE GUEST", cast: cast3.plan.cast, speakers: ["OMAR", "JAMAL"] })?.entry, cast3.added);
  // a guest who keeps CALLING is only heard at the start: no early look asked — the ending is his one look, and it is held (R3)
  assert.equal(figureFromStart(h.idea, "THE GUEST", entry), false);
  assert.deepEqual(shotsOf(heldFaults({ scenes: h.scenes, figure: "THE GUEST", shows: true }), "R3"), [7, 8], "the live last shot is the phone off the hook");
  // a plan that has its figure, or whose last act shows nobody of the idea's, comes back as it came
  const n13 = LIVE["nurse-13"];
  assert.equal(planFigureCast({ cast: n13.cast, parts: n13.acts }, { chosen: ["JAMAL", "VALENTINA"], idea: n13.idea }).added, "");
  assert.equal(planFigureCast({ cast: h.cast, parts: [h.acts[0], { where: h.acts[1].where, what: "They push the door open on the spotless bed and find the receiver lifted off its cradle." }] }, { chosen: ["OMAR", "JAMAL"], idea: h.idea }).added, "");
  // "the heavy guest ledger" is a ledger — never the guest SEEN (it was, in the replay's setUpOf). ACTED_SCRIPT_TRUTH=off: as before
  assert.equal(h.scenes[2].visual, "Jamal drags the heavy guest ledger across the counter and flips it open, his grin fading as he scans the page.");
  assert.equal(figureSeenIn(h.scenes[2].visual, "THE GUEST"), false);
  assert.equal(withEnv("ACTED_SCRIPT_TRUTH", "off", () => figureSeenIn(h.scenes[2].visual, "THE GUEST")), true);
  assert.equal(figureSeenIn("At the far end of the dark hallway THE GUEST stands perfectly still in his buttoned nightshirt.", "THE GUEST"), true);
  // the engine: after the dead-only check, with the grammar's restraint and beats, nobody picked a monster
  assert.ok(engine.includes("if (acted && tmpl.key === \"horror\" && grammar.restraint && grammar.beats && !actedThreat && scriptTruthOn()) {\n      const cast3 = planFigureCast(plan, { chosen: castChosen.map((c) => c.name), idea: topic });"));
  assert.ok(engine.indexOf("const cast3 = planFigureCast(") > engine.indexOf("const held = planFigureHeld(plan,") && engine.indexOf("const cast3 = planFigureCast(") < engine.indexOf("const planned: FilmPlan = plan;"));
});

/* ═════════ 2 · THE OPENING HOLD ═════════ */

test("2 · an eight-shot horror film opens on a wordless hold — the hotel's spoken shot 1 goes back in the ONE rewrite, and comes in", () => {
  const h = LIVE["hotel-8"];
  const truth = truthOf("hotel-8");
  const f = heldFaults({ scenes: h.scenes, truth });
  assert.deepEqual(shotsOf(f, "R8"), [1, 2], "shot 1 becomes the hold; shot 2 carries its line");
  assert.equal(shotsOf(heldFaults({ scenes: h.scenes }), "R8"), undefined, "without `truth`: not held, as before");
  assert.equal(shotsOf(heldFaults({ scenes: LIVE["house-8"].scenes, truth: truthOf("house-8") }), "R8"), undefined, "the house film opens on a hold");
  const r8 = f.filter((x) => x.rule === "R8");
  const asked = heldAsk({ idea: h.idea, two: ["OMAR", "JAMAL"], scenes: h.scenes, faults: r8 });
  assert.deepEqual(asked.shots, [0, 1]);
  assert.ok(asked.ask.includes("· THE FILM DOES NOT OPEN ON A HOLD — shot 1 has a spoken line (\"You've written the same line four times now"));
  assert.ok(asked.ask.includes("What its line said, if the story needs it, is said in shot 2's line instead"));
  assert.ok(asked.ask.includes("REWRITE ONLY shots 1, 2. KEEP everything else") && asked.ask.includes("(or has no line, or carries another shot's words, where that is told above)"));
  const back = [{ shot: 1, visual: h.scenes[0].visual, caption: "", beat: "hold", secs: 7 }, { shot: 2, visual: h.scenes[1].visual, caption: h.scenes[1].caption, beat: "single" }];
  const took = takeHeld(h.scenes, back, { faults: r8, speakers: ["OMAR", "JAMAL"], check: (s) => heldFaults({ scenes: s, truth }).filter((x) => x.rule === "R8") });
  assert.deepEqual(took.fixed, ["R8"]);
  assert.equal(took.scenes[0].beat, "hold");
  assert.equal(took.scenes[0].caption, "");
  // …and an answer that leaves shot 1 spoken is not taken
  const again = takeHeld(h.scenes, [{ shot: 1, visual: h.scenes[0].visual, caption: h.scenes[0].caption }, { shot: 2, visual: h.scenes[1].visual, caption: h.scenes[1].caption }], { faults: r8, speakers: ["OMAR", "JAMAL"], check: (s) => heldFaults({ scenes: s, truth }).filter((x) => x.rule === "R8") });
  assert.deepEqual(again.fixed, []);
  assert.deepEqual(again.still, ["R8"]);
});

/* ═════════ 3 · THE INSERTS THE IDEA IS OWED ═════════ */

test("3 · the idea's 2:30 on a clock at the turn, its note close, two inserts at least — on the live nurse, seventh-film and hotel scripts", () => {
  const n13 = LIVE["nurse-13"], n13b = LIVE["nurse-13b-rendered"];
  assert.deepEqual([ideaTime(n13.idea)?.h, ideaTime(n13.idea)?.m], [2, 30]);
  assert.equal(ideaObject(n13.idea), "note");
  assert.equal(ideaObject(LIVE["hotel-8"].idea), "");
  assert.equal(ideaObject(LIVE["house-8"].idea), "");
  // THE TURN: the part that has 2:30 HAPPEN ("she goes in at 2:30"; "for her 2:30 check") — never one "ticking toward 2:30"
  assert.equal(turnOf(n13.scenes, { idea: n13.idea, acts: n13.acts }), 5);
  assert.ok(n13b.acts[0].what.includes("ticking toward 2:30"));
  assert.equal(turnOf(n13b.scenes, { idea: n13b.idea, acts: n13b.acts }), 5);
  assert.equal(turnOf(n13.scenes, { idea: n13.idea }), 5, "…else the first line that says it: 'your two-thirty check'");
  assert.equal(turnOf(LIVE["hotel-8"].scenes, { idea: LIVE["hotel-8"].idea, acts: LIVE["hotel-8"].acts }), -1, "an idea with no time has no turn");
  // nurse-13: one insert (the bed) — no clock at 2:30, the note never close
  const f13 = heldFaults({ scenes: n13.scenes, figure: PATIENT, truth: truthOf("nurse-13") });
  assert.deepEqual(shotsOf(f13, "CLOCK"), [5, 6], "the shot before the turn becomes the clock; the turn's shot carries its line");
  assert.deepEqual(shotsOf(f13, "FOUND"), [9], "the silent close-up after she finds it becomes the note");
  assert.equal(shotsOf(f13, "INSERTS"), undefined, "with the clock and the note it has three");
  const said = heldAsk({ idea: n13.idea, figure: PATIENT, two: ["VALENTINA", "JAMAL"], scenes: n13.scenes, faults: f13 }).ask;
  assert.ok(said.includes("· THE IDEA'S TIME IS NEVER SEEN — the idea's time, 2:30, is never on a clock — its turn (shot 6) comes with no clock showing it. Shot 5 becomes an \"insert\""));
  assert.ok(said.includes("the wall clock, its hands (or its digits) at 2:30 — \"thing\": \"the wall clock\", \"reads\": \"2:30\""));
  assert.ok(said.includes("· WHAT IS FOUND IS NEVER SEEN CLOSE — the note the idea names is found in shot 8 but never shown close. Shot 9 becomes an \"insert\" (CAPTION \"\", \"beat\" \"insert\"): a folded note in a hand"));
  // the one rewrite comes in region by region, each only when its insert is there
  const back = [
    { shot: 5, visual: "The wall clock above the nurses' station, its hands at half past two.", caption: "", beat: "insert", thing: "the wall clock above the nurses' station", reads: "2:30" },
    { shot: 6, visual: n13.scenes[5].visual, caption: n13.scenes[5].caption, beat: "two" },
    { shot: 9, visual: "A folded note in a trembling hand, its shaky handwriting unreadable.", caption: "", beat: "insert", thing: "the folded note in a trembling hand" },
  ];
  const check = (s: Scene[]) => heldFaults({ scenes: s, figure: PATIENT, truth: truthOf("nurse-13") });
  const took = takeHeld(n13.scenes, back, { faults: f13, speakers: ["VALENTINA", "JAMAL"], check });
  assert.deepEqual(took.fixed.slice().sort(), ["CLOCK", "FOUND"]);
  assert.equal(took.scenes[4].reads, "2:30");
  // the seventh film: its station clock (shot 5) had no reading, and was drawn at 2:28 — in code it reads 2:30, and no CLOCK is asked
  const ck = clockAtTurn(n13b.scenes, { idea: n13b.idea, turn: 5 });
  assert.deepEqual(ck.changed, [4]);
  assert.equal(ck.scenes[4].thing, "a round wall clock above the nurses station");
  assert.equal(ck.scenes[4].reads, "2:30");
  assert.equal(shotsOf(heldFaults({ scenes: ck.scenes, figure: PATIENT, truth: truthOf("nurse-13b-rendered") }), "CLOCK"), undefined);
  // …a clock before the turn that reads later is the minute before it; one after it that reads earlier, the minute after
  const clocks = clockAtTurn([{ beat: "insert", thing: "the wall clock", reads: "2:45" }, { beat: "two", thing: "" }, { beat: "insert", thing: "the wall clock", reads: "2:10" }], { idea: n13.idea, turn: 1 });
  assert.deepEqual(clocks.scenes.map((s) => s.reads), ["2:30", undefined, "2:31"]);
  // (the lab's scripted station clock read 2:29 just before the turn: it reads 2:30, and its VISUAL says so too)
  const motif = clockAtTurn([{ beat: "hold", visual: "x" }, { beat: "insert", thing: "a red-digit clock on the station wall", reads: "2:29", visual: "A red-digit clock on the station wall reads 2:29." }, { beat: "two", visual: "y" }], { idea: n13.idea, turn: 2 });
  assert.deepEqual([motif.scenes[1].reads, motif.scenes[1].visual], ["2:30", "A red-digit clock on the station wall reads 2:30."]);
  // the hotel: one insert in eight shots — one more asked, of what a VISUAL handles (the chain); never a shot of the ending
  const fh = heldFaults({ scenes: LIVE["hotel-8"].scenes, truth: truthOf("hotel-8") });
  assert.deepEqual(shotsOf(fh, "INSERTS"), [5, 6]);
  assert.ok(fh.find((x) => x.rule === "INSERTS")!.ask!.includes("Shot 6 becomes an \"insert\" (CAPTION \"\", \"beat\" \"insert\"): the old chain hanging loose"));
  // what each scene is told: the scene the time HAPPENS in, and the one the note is found in — and nothing to the others
  const told = insertsOwned({ idea: n13.idea, shots: 13, what: n13.acts[1].what, part: true });
  assert.ok(told.startsWith("THE INSERTS THIS SCENE OWES THE IDEA — the idea's time, 2:30, comes in this scene"));
  assert.ok(told.includes("\"reads\": \"2:30\"") && told.includes("the note the idea names is found in this scene"));
  assert.equal(insertsOwned({ idea: n13.idea, shots: 13, what: n13.acts[0].what, part: true }), "");
  assert.equal(insertsOwned({ idea: n13b.idea, shots: 13, what: n13b.acts[0].what, part: true }), "", "'ticking toward 2:30' is not the time happening");
  assert.equal(insertsOwned({ idea: n13.idea, shots: 4 }), "", "a four-shot film has one insert at most");
  assert.ok(engine.includes("const c = clockAtTurn(p.scenes, { idea: topic, turn: turnAt });"));
});

/* ═════════ 4 · NOBODY IS IN AN INSERT ═════════ */

test("4 · the house film's figure written as an insert is a hold — the two looking, the figure far and dark", () => {
  const hs = LIVE["house-8"];
  assert.equal(hs.scenes[5].beat, "insert");
  assert.equal(hs.scenes[5].thing, "the thin figure standing motionless at the bottom of the stairs");
  const p = personInserts(hs.scenes, { figure: "the thin figure", people: ["MEI", "OMAR"] });
  assert.deepEqual(p.changed, [5]);
  const s6 = p.scenes[5];
  assert.equal(s6.beat, "hold");
  assert.equal(s6.caption, "");
  assert.equal(s6.thing, undefined);
  assert.equal(s6.secs, 6);
  // (round 5's repair: the hold keeps the insert's own words — the grey coat, the lit stairs — tests/acted-writer-round5-repair.test.ts)
  assert.equal(s6.visual, "Omar and Mei stand still where they are, looking toward the bottom of the stairs: far down at the bottom of the lit stairs the thin figure stands motionless in the grey coat, facing up toward them, small and still.");
  // read off its words alone too (a film that names no figure)
  assert.deepEqual(personInserts(hs.scenes, { people: ["MEI", "OMAR"] }).changed, [5]);
  // a hold beside it: a silent close-up of the first of the two instead (never two holds in a row) — for a figure its own cast line
  // describes (round 5's repair: with none, the insert's words are its only look, and it stays a hold)
  const besideHold = hs.scenes.map((s, i) => (i === 4 ? { ...s, caption: "", beat: "hold" } : s));
  const r = personInserts(besideHold, { figure: "the thin figure", people: ["MEI", "OMAR"], cast: ["MEI, a woman", "OMAR, a man", "THE THIN FIGURE, a gaunt man in a grey coat"] }).scenes[5];
  assert.equal(r.beat, "react");
  assert.deepEqual(r.who, ["Omar"]);
  assert.equal(r.visual, "Omar stares toward the bottom of the stairs, frozen, breath held.");
  // a thing stays a thing: the empty bed, the clock, the bedsheet, the switchboard light; and the last shot is the ending's own
  assert.deepEqual(personInserts(LIVE["nurse-13"].scenes, { figure: PATIENT, people: ["JAMAL", "VALENTINA"] }).changed, []);
  assert.deepEqual(personInserts(LIVE["nurse-13b-rendered"].scenes, { figure: PATIENT, people: ["VALENTINA", "JAMAL"] }).changed, []);
  assert.deepEqual(personInserts(LIVE["hotel-8"].scenes, { people: ["OMAR", "JAMAL"] }).changed, []);
  const things = ["a small wooden figure standing on the mantel", "a figure carved into the old door", "a photo of a smiling man by the bed"];
  assert.deepEqual(personInserts([...things.map((t) => ({ visual: t, caption: "", beat: "insert", thing: t })), { visual: "MEI and OMAR stare." }], { people: ["MEI", "OMAR"] }).changed, [], "a figure that is a thing stays an insert");
  // the engine: before the script is held (so the hold sees it), and again before the beats are tidied (a rewrite may write one)
  assert.ok(engine.includes("if (truthOn) list = truthFixed(list, heldAs);"));
  assert.ok(engine.includes("if (truthOn) list = truthFixed(list, heldFigure);\n    const held = tidyBeats(list,"));
});

/* ═════════ 5 · EVERY HOUR AGREES ═════════ */

test("5 · the bed's NINE is never the hour, and nothing is 'three in the morning' before the 2:30 clock — the words around them kept", () => {
  const n13 = LIVE["nurse-13"];
  const t = timesHeld(n13.scenes, { idea: n13.idea, turn: 5 });
  assert.deepEqual(t.changed.map((c) => c.at), [2, 4]);
  assert.equal(t.scenes[2].caption, "VALENTINA: Coffee doesn't judge me at two in the morning, your sandwich definitely would.");
  assert.equal(t.scenes[4].caption, "VALENTINA: Almost two-thirty check, I'll go first, you finish that sandwich of yours.");
  assert.equal(t.scenes[5].caption, n13.scenes[5].caption, "'your two-thirty check', at the turn, stays");
  assert.ok(n13.scenes[1].caption!.includes("since midnight") && t.scenes[1].caption === n13.scenes[1].caption, "'since midnight' stays");
  const b = LIVE["nurse-13b-rendered"];
  const tb = timesHeld(b.scenes, { idea: b.idea, turn: 5 });
  assert.deepEqual(tb.changed.map((c) => c.at), [1]);
  assert.equal(tb.scenes[1].caption, "JAMAL: Two a.m. silence always makes me feel like the building's holding its breath.");
  // what is no hour, or no hour now
  assert.deepEqual(timesIn("Bed nine has stared at that corner for nine nights, and two of us are on shift."), []);
  assert.deepEqual(timesIn("Nine thirty-year-olds came in, two fifteen minutes later."), []);
  assert.equal(timesHeld([{ caption: "JAMAL: We're stuck here until three, so eat something." }, { caption: "VALENTINA: I've been up since midnight." }], { idea: n13.idea, turn: 5 }).changed.length, 0);
  // after the turn, an hour earlier than the idea's is the idea's
  assert.equal(timesHeld([{ caption: "A: x" }, { caption: "JAMAL: It's only two o'clock, she can't have gone far." }], { idea: n13.idea, turn: 0 }).scenes[1].caption, "JAMAL: It's only two-thirty, she can't have gone far.");
  // an idea with no time: nothing; an idea set by DAY is not held to a night's order — only its room's number is never the hour
  assert.equal(timesHeld(LIVE["hotel-8"].scenes, { idea: LIVE["hotel-8"].idea, turn: -1 }).changed.length, 0);
  const day = "Two cleaners in an empty school: at 3 p.m. the bell in room nine rings by itself";
  const byDay = timesHeld([{ caption: "A: It's only four o'clock, we've got an hour." }, { caption: "B: Nine o'clock check on room nine, then we go." }, { caption: "A: Nine o'clock tomorrow we start again." }], { idea: day, turn: 1 });
  assert.deepEqual(byDay.changed.map((c) => c.now), ["Three o'clock check on room nine, then we go."], "the room's nine is never the hour; four o'clock by day and 'tomorrow' stay");
  // (…and by night: an hour of another day is no hour of this night)
  assert.equal(timesHeld([{ caption: "JAMAL: She was fine at nine o'clock last night, I checked." }], { idea: n13.idea, turn: 5 }).changed.length, 0);
  // the writer is told; the engine holds it on the lines as they finally stand
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "a patient back in bed is extremely specific yo" — overfit audit §4.3; it was "a
  //  number the idea gives a room or a bed is that room's or bed's" with "bed …" said for ANY number. The example is the idea's
  //  own words for it now — here "bed nine", a cabin's "cabin six")
  assert.equal(hoursAgree(n13.idea), "EVERY HOUR AGREES — the idea's time is 2:30: no line and no clock says an hour that is not it or that runs against the story's order — before it happens it is not yet 2:30, after it, it is later (never \"three a.m.\" before a clock that reads 2:30); a number the idea gives a room, a bed or a seat is that one's own, never an hour (\"bed nine\", never \"nine o'clock\").");
  assert.ok(hoursAgree("Two friends rent cabin six by the lake. At midnight someone knocks.").includes("(\"cabin six\", never \"six o'clock\")"));
  assert.ok(hoursAgree("A ghost rides in Carriage Four of the last train.").includes("(\"carriage four\", never \"four o'clock\")"));
  assert.equal(hoursAgree(LIVE["house-8"].idea), "");
  assert.ok(engine.includes("const times = timesHeld(list, { idea: topic, turn: turnAt });"));
  assert.ok(engine.indexOf("const times = timesHeld(") > engine.indexOf("const again = namesOnce(list,"), "after the last names pass: on the lines as they finally stand");
});

/* ═════════ 6 · A LINE MAY POINT AT WHAT ITS OWN PICTURE SHOWS ═════════ */

test("6 · 'watching that corner' over a picture that looks through the open door at it is no R5 — 'that's her corner' at the station still is", () => {
  const b = LIVE["nurse-13b-rendered"];
  assert.equal(b.scenes[2].visual, "Valentina and Jamal look down the corridor where, through the open door, Patient In Bed Nine sits upright, staring into the dark corner.");
  assert.ok(pointsInView(b.scenes[2].caption, b.scenes[2].visual));
  const threat = threatPlacesIn(b.scenes.map((s) => s.where || ""), b.idea);
  assert.deepEqual(shotsOf(heldFaults({ scenes: b.scenes, threat }), "R5"), [3], "as it was live: R5 on shot 3, and its rewrite kept it");
  assert.equal(shotsOf(heldFaults({ scenes: b.scenes, threat, truth: truthOf("nurse-13b-rendered") }), "R5"), undefined);
  // nothing in the picture shows it from here: still held
  assert.equal(pointsInView("JAMAL: That's her corner, the one she never stopped looking at.", "JAMAL looks down the dark ward."), false);
  assert.equal(pointsInView("VALENTINA: She just keeps staring at that corner.", "VALENTINA glances down the corridor toward room nine while JAMAL listens."), false);
  assert.equal(pointsInView("OMAR: It's right behind you.", "Through the open door the patient stands in the dark corner."), false, "'behind you' never points that far");
  const atStation = b.scenes.map((s, i) => (i === 2 ? { ...s, caption: "JAMAL: That's her corner, the one she never stopped looking at.", visual: "Jamal looks down the dark ward." } : s));
  assert.deepEqual(shotsOf(heldFaults({ scenes: atStation, threat, truth: truthOf("nurse-13b-rendered") }), "R5"), [3]);
});

/* ═════════ 7 · A QUESTION IS ASKED ═════════ */

test("7 · a question said flat ends in '?' — and a statement or an order stays one", () => {
  assert.equal(LIVE["house-8"].scenes[3].caption, "MEI: It's still locked, Omar. So why is it just standing open like that.");
  assert.equal(questionsAsked(LIVE["house-8"].scenes[3].caption), "MEI: It's still locked, Omar. So why is it just standing open like that?");
  const asked: Array<[string, string]> = [
    ["MEI: Is Jamal here.", "MEI: Is Jamal here?"], ["MEI: Did you lock it before we left.", "MEI: Did you lock it before we left?"],
    ["OMAR: Where did she go.", "OMAR: Where did she go?"], ["OMAR: What happened to her.", "OMAR: What happened to her?"],
    ["MEI: How long has she been standing there.", "MEI: How long has she been standing there?"], ["MEI: She's gone, right.", "MEI: She's gone, right?"],
    ["OMAR: Okay, where's the dog.", "OMAR: Okay, where's the dog?"], ["MEI: Omar, why is it open.", "MEI: Omar, why is it open?"], ["OMAR: Can anyone else hear that.", "OMAR: Can anyone else hear that?"],
  ];
  for (const [was, now] of asked) assert.equal(questionsAsked(was), now, was);
  // (decided: an exclamation, a clause, an order, a "what's done is done" are no questions — "What a night." stays)
  for (const same of ["MEI: What a night.", "MEI: How strange.", "MEI: When I got there, she was gone.", "OMAR: Do it now.", "OMAR: Don't move.", "OMAR: Have a look.", "MEI: What's done is done.", "OMAR: Who knows!", "OMAR: Had a feeling you'd say that.", "MEI: Could be the wiring.", "MEI: Is it? Yes."])
    assert.equal(questionsAsked(same), same, same);
  assert.equal(questionsAsked(""), "");
  // every other live line is left as it was
  for (const k of Object.keys(LIVE)) LIVE[k].scenes.forEach((s, i) => { if (!(k === "house-8" && i === 3)) assert.equal(questionsAsked(s.caption || ""), s.caption || "", `${k} shot ${i + 1}`); });
  assert.ok(engine.includes("if (langCode === \"en\") list = list.map((s, i) => { const q = s.caption ? questionsAsked(s.caption) : s.caption;"), "an English film's lines only");
});

/* ═════════ 8 · A LINE NEVER DENIES ITS OWN PICTURE ═════════ */

test("8 · 'There's nothing under here' over a hand pulling out a note goes back in the one rewrite — a line about something else does not", () => {
  const b = LIVE["nurse-13b-rendered"];
  assert.equal(b.scenes[7].caption, "VALENTINA: There's nothing under here, there shouldn't be anything under here at all.");
  assert.equal(deniesPicture(b.scenes[7].caption, b.scenes[7].visual), "a folded note");
  const f = heldFaults({ scenes: b.scenes, truth: truthOf("nurse-13b-rendered") });
  assert.deepEqual(shotsOf(f, "DENIES"), [8]);
  assert.ok(f.find((x) => x.rule === "DENIES")!.ask!.includes("A line never says the opposite of what its own picture shows: rewrite that line so it fits the picture"));
  assert.equal(deniesPicture("VALENTINA: There's nothing written on it, not one word.", b.scenes[7].visual), "");
  assert.equal(deniesPicture("VALENTINA: There's nothing under here at all.", "Valentina lifts the pillow: the sheet beneath it is bare and cold."), "");
  assert.equal(deniesPicture("JAMAL: There's no note, she took it with her.", "Jamal pulls out a folded note from under the pillow."), "a folded note");
  assert.equal(deniesPicture("JAMAL: There's no name on it.", "Jamal pulls out a folded note from under the pillow."), "");
  // every other live line agrees with its picture
  for (const k of Object.keys(LIVE)) LIVE[k].scenes.forEach((s, i) => { if (!(k === "nurse-13b-rendered" && i === 7)) assert.equal(deniesPicture(s.caption, s.visual), "", `${k} shot ${i + 1}`); });
  assert.ok(LINE_NEVER_DENIES.startsWith("A LINE NEVER SAYS THE OPPOSITE OF ITS OWN PICTURE"));
  // the one rewrite is extended — there is still ONE held ask
  assert.equal(engine.split("jsonSchema: { name: \"held_rewrite\"").length - 1, 1);
});

/* ═════════ 9 · THE RENDER TIME ═════════ */

test("9 · thirteen acted shots are said to take 49–89 minutes (measured 49 to 80); the lane is held past the top", () => {
  // (RAISED ON PURPOSE — the shot gate, 2026-12-05: every still, end frame and take of a gated film is read, and a repair or a retake
  //  is made where one fails — film-length.ts → renderMinutes, 3 + 4.0 a shot to 8 + 8.7 a shot. It was [49, 89] and [17, 33].)
  assert.deepEqual(renderMinutes("acted", 13), [55, 121]);
  assert.deepEqual(renderMinutes("acted", 4), [19, 43]);
  for (let n = 1; n <= maxShots("acted"); n++) assert.ok(laneMinutes("acted", n) >= renderMinutes("acted", n)[1], `${n}`);
  assert.ok(laneMinutes("acted", 13) > 80, "the 80-minute film keeps its lane");
  assert.deepEqual(renderMinutes("narrated", 6), [4, 6], "a told story, as it was");
});

/* ═════════ THE SWITCH ═════════ */

test("ACTED_SCRIPT_TRUTH=off: none of it — heldFaults holds what it held, the writer is told nothing new, the engine changes nothing", () => {
  assert.equal(scriptTruthOn({}), true);
  assert.equal(scriptTruthOn({ ACTED_SCRIPT_TRUTH: "off" }), false);
  for (const k of Object.keys(LIVE)) {
    const s = LIVE[k].scenes;
    for (const f of heldFaults({ scenes: s, voices: true, threat: threatPlacesIn(s.map((x) => x.where || ""), LIVE[k].idea) })) assert.ok(["R2", "R3", "R4", "R5", "VOICE"].includes(f.rule), `${k}: ${f.rule}`);
  }
  // (a horror film's only — round 5's repair: grammar.restraint, horrorFilm)
  assert.ok(engine.includes("const truthOn = acted && grammar.beats && grammar.restraint && scriptTruthOn() && !asWritten;"));
  // (round 6c: `let` — COUNT may add shots in the held rewrite, and the turn is read again on the script as it then is)
  assert.ok(engine.includes("let turnAt = truthOn ? turnOf(list, { idea: topic, acts }) : -1;"));
  assert.ok(engine.includes("const truthSaid = (p: PartOf | null): string[] => (horrorFilm && grammar.beats && scriptTruthOn() ? ["));
  assert.ok(engine.includes("...(truthOn ? { truth: { idea: topic, turn: turnAt } } : {})"));
});
