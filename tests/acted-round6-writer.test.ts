/* ROUND 6 — THE EIGHTH FILM, THE WRITER'S HALF (2026-12-02, "The Note Under Nine", built at 480dc454). Held here on the very
 * script that film was made from — EIGHTH, below, copied word for word from the writer lab's live-after2/nurse-13c.json (the
 * idea, the figure, the cast lines and every shot) — and on the seventh film's (SEVENTH: live-after/nurse-13b-rendered.json),
 * which must come out as it did. Pure: no picture is drawn, nothing is read.
 *   2 · the silent close-up "Jamal's smile fades as he looks past Valentina" was of VALENTINA (subjectFirst);
 *   4 · the PATIENT's "thin white hair pinned back" switched the two's same-hair hold off (heldOwnWords);
 *   6 · the stretch alone opened seated, with the note found two shots later; shot 9, "Jamal enters behind Valentina", was
 *       filmed with nobody coming in (soloRunOwn, arrivesIn, soloRunOf's `visuals`, soloRunPicture's `gone`/`stands`);
 *   7 · the page posted the patient as a faceless TALKING row with a voice (scriptThing tries namedFigure first);
 *  10 · JAMAL came in twice, "read it with me" was said twice (arrivesTwice, saidTwice → heldFaults' ARRIVE and AGAIN).
 * Every switch =off is held to the old answer, byte for byte. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import {
  arriveOnceOn, arrivesIn, arrivesTwice, beatWho, heldAsk, heldFaults, heldOwnWords, namedFigure, namedFigureOn, reactSubjectOn,
  restyleScopeOn, saidTwice, soloOwnOn, soloPlaces, soloRunLine, soloRunOf, soloRunOwn, soloRunPicture, storyRestyles, subjectFirst,
  takeHeld, withoutAbsent,
} from "../app/lib/acted-grammar.ts";
import { storyThreat, threatFromWords } from "../app/lib/acted-staging.ts";
import { castEntry } from "../app/lib/story-picture.ts";
import { nameTok } from "../app/lib/character-prompts.ts";
import { autoCastVoices } from "../app/lib/avatar-voice-catalog.ts";

type Scene = { visual: string; caption?: string; where?: string; beat?: string; thing?: string; reads?: string; secs?: number; who?: string[]; solo?: string; feel?: string; tone?: string; button?: string };
type Script = { idea: string; figure: string; cast: string[]; scenes: Scene[] };
/** the eighth film's script, as the engine received it (writer lab, live-after2/nurse-13c.json) */
const EIGHTH: Script = {"idea":"Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow","figure":"THE PATIENT IN BED NINE","cast":["VALENTINA, a glamorous Latina woman in her late twenties with voluminous dark waves","JAMAL, a magnetic Black man in his early thirties with a big joyful laugh","THE PATIENT IN BED NINE, an old woman, thin white hair pinned back, deep-lined face, wearing a pale hospital gown, who never speaks and sits perfectly still, always facing the dark corner of her room"],"scenes":[{"visual":"Valentina and Jamal sit at the nurses' station, a cold cup pushed aside as Jamal slowly stretches his arms.","where":"a quiet hospital ward corridor at night, dim nurses' station light, rows of closed doors","beat":"hold","who":["VALENTINA","JAMAL"],"secs":8},{"visual":"Through the open door down the hall, THE PATIENT IN BED NINE sits small and distant, facing her dark corner, as Jamal and Valentina sit at the nurses' station watching her.","where":"a quiet hospital ward corridor at night, dim nurses' station light, rows of closed doors","beat":"hold","who":["VALENTINA","JAMAL","THE PATIENT IN BED NINE"],"secs":8,"feel":"amused, restless"},{"visual":"Valentina and Jamal both glance toward the open doorway, where the old woman in bed nine sits facing her corner.","caption":"VALENTINA: Has she blinked once since we came on shift, or have I just stopped counting?","where":"a quiet hospital ward corridor at night, dim nurses' station light, rows of closed doors","tone":"quiet, unsettled","feel":"uneasy, trying to sound casual"},{"visual":"Jamal's smile fades as he looks past Valentina toward the open doorway down the hall.","where":"a quiet hospital ward corridor at night, dim nurses' station light, rows of closed doors","beat":"react","feel":"unsettled beneath the usual humor","secs":8},{"visual":"Valentina lifts her wrist to check her watch against the clock above the station, both reading the same time.","caption":"VALENTINA: Rounds in fifteen minutes. Let's just get through the rest of this night.","where":"a quiet hospital ward corridor at night, dim nurses' station light, rows of closed doors","tone":"steadying herself, low","feel":"tense, bracing"},{"visual":"Valentina steps inside room nine and finds the bed empty, its sheets smoothed flat with no wrinkle.","caption":"VALENTINA: She was sitting right here fifteen minutes ago, I watched her, I know I did.","where":"room nine, a dark hospital patient room with one weak lamp and an empty shadowed corner","tone":"whispering, disbelief rising into fear","beat":"two","solo":"VALENTINA","feel":"shaken, refusing to believe it"},{"visual":"Close on the empty bed: sheets pulled tight and flat, no dent, no fold, as if never slept in.","where":"room nine, a dark hospital patient room with one weak lamp and an empty shadowed corner","beat":"insert","thing":"an empty hospital bed with flat, smoothed sheets","solo":"VALENTINA","secs":4},{"visual":"Valentina lifts the pillow and finds a folded note tucked beneath it, pulling it free with trembling fingers.","caption":"VALENTINA: Why would there be anything under here, why would she leave something for me to find.","where":"room nine, a dark hospital patient room with one weak lamp and an empty shadowed corner","tone":"quiet, unsteady, almost pleading with herself","beat":"single","solo":"VALENTINA","feel":"afraid and hiding it"},{"visual":"Jamal enters behind Valentina, and she turns toward him holding the note, her hand not quite steady.","caption":"VALENTINA: I don't understand any of this, but I think you need to read it with me.","where":"room nine, a dark hospital patient room with one weak lamp and an empty shadowed corner","tone":"low, urgent, barely holding it together","beat":"over","solo":"VALENTINA","feel":"frightened, grateful not to be alone"},{"visual":"Jamal steps quickly in beside the empty hospital bed, and Valentina turns, holding the note out with an unsteady hand.","caption":"VALENTINA: Read it with me, I can't make my eyes stay on the words long enough.","where":"room nine, a dark hospital patient room with one weak lamp and an empty shadowed corner","tone":"shaken, trying to hold steady","beat":"two","feel":"frightened, grasping for help"},{"visual":"Jamal lowers the note and stares past Valentina toward the dark corner, his jaw tightening.","caption":"JAMAL: It says the time right now, and it says the corner she always stares at.","where":"room nine, a dark hospital patient room with one weak lamp and an empty shadowed corner","tone":"low, disbelieving","beat":"over","feel":"cold dread rising"},{"visual":"The weak lamp gutters and steadies, and Valentina and Jamal turn together toward the corner it now lights.","caption":"VALENTINA: It's empty, it has to be empty, it's always been empty.","where":"room nine, a dark hospital patient room with one weak lamp and an empty shadowed corner","tone":"whispering, desperate to believe it","feel":"terror barely contained"},{"visual":"In the far corner THE PATIENT IN BED NINE stands pressed flat to the wall, facing it, unmoving, her thin white hair catching the lamp's weak light.","where":"room nine, a dark hospital patient room with one weak lamp and an empty shadowed corner","button":"blackout"}]};
/** the seventh film's (writer lab, live-after/nurse-13b-rendered.json) */
const SEVENTH: Script = {"idea":"Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow","figure":"THE PATIENT IN BED NINE","cast":["VALENTINA, a glamorous Latina woman in her late twenties with voluminous dark waves","JAMAL, a magnetic Black man in his early thirties with a big joyful laugh","THE PATIENT IN BED NINE — a frail elderly woman, thin white hair, sunken eyes with one wet glint catching the light, wearing a pale hospital gown, sitting unnaturally still"],"scenes":[{"visual":"Valentina and Jamal sit at the nurses' station, a distant monitor beeping once as Jamal slowly stirs a cup.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","beat":"hold","secs":9},{"visual":"Jamal taps a pen twice on the desk while Valentina slides a clipboard across toward him.","caption":"JAMAL: Three a.m. silence always makes me feel like the building's holding its breath.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","tone":"light, teasing to break the quiet","feel":"playful, a little restless"},{"visual":"Valentina and Jamal look down the corridor where, through the open door, Patient In Bed Nine sits upright, staring into the dark corner.","caption":"VALENTINA: She hasn't moved an inch since my last round, just watching that corner like something's there.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","tone":"quiet, uneasy","feel":"unsettled, trying to stay calm"},{"visual":"Jamal sets his cup down firmly while Valentina rubs at her bare arm, chasing off a sudden chill.","caption":"JAMAL: She's done that every shift for weeks, nothing's changed, it's just the medication, you know that.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","tone":"reassuring, but a touch forced","feel":"trying to convince himself too"},{"visual":"The wall clock above the station ticks forward, pushing her chair in without a word.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","beat":"insert","thing":"a round wall clock above the nurses station","reads":"2:28"},{"visual":"Valentina walks into room nine and stops short, staring at the bed where the covers lie flat and empty.","caption":"VALENTINA: She was right here, I checked her myself not twenty minutes ago.","where":"room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light","tone":"shaky disbelief","beat":"single","solo":"VALENTINA","feel":"startled, uneasy"},{"visual":"A close shot of the bed shows the sheets smooth and cold, no wrinkle or warmth where a body should have pressed down.","where":"room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light","beat":"insert","thing":"the smooth, undisturbed bedsheet"},{"visual":"Valentina's hand slides under the pillow and pulls out a folded note, her fingers trembling as she opens it.","caption":"VALENTINA: There's nothing under here, there shouldn't be anything under here at all.","where":"room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light","tone":"whispering to herself, dread rising","beat":"single","solo":"VALENTINA","feel":"afraid, bracing herself"},{"visual":"Valentina looks up toward the doorway as Jamal steps into room nine, his eyes dropping to the note in her hand.","caption":"VALENTINA: Jamal, look at this, tell me I'm not seeing what I think I'm seeing.","where":"room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light","tone":"urgent, voice catching","feel":"frightened, needing him there"},{"visual":"Jamal steps beside the empty bed where Valentina stands, taking the folded note gently from her trembling hand.","caption":"JAMAL: There's a logical explanation, someone moved her, a doctor signed a transfer, something ordinary like that.","where":"room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light","tone":"forcing calm he doesn't feel","beat":"two","feel":"shaken, grasping for order"},{"visual":"Valentina holds the note up toward the little light, her eyes tracing the handwriting as her voice drops.","caption":"VALENTINA: It says the corner has been watching this whole time, that it isn't empty, that it never was.","where":"room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light","tone":"quietly, barely holding it together","beat":"single","feel":"cold dread rising"},{"visual":"A soft wet scrape, low and slow, drags once across the floor from the dark corner as the night-light flickers one time.","caption":"JAMAL: Val, that corner, tell me you heard that too, tell me I'm not losing my mind right now.","where":"room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light","tone":"whispering, fear breaking through","feel":"frightened, bracing"},{"visual":"In the dark corner untouched by the night-light, Patient In Bed Nine stands rigid, facing the wall, thin white hair unmoving, one wet eye catching the faint glow as Valentina and Jamal freeze near the empty bed.","where":"room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light","button":"blackout"}]};
const PAIR = ["VALENTINA", "JAMAL"];

const root = process.cwd();
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const ui = read("app", "routes", "web.film.tsx");
const engine = read("app", "lib", "film-engine.server.ts");
const grammarSrc = read("app", "lib", "acted-grammar.ts");
const between = (s: string, from: string, to: string) => {
  const a = s.indexOf(from);
  assert.ok(a >= 0, `missing: ${from}`);
  const b = s.indexOf(to, a + from.length);
  assert.ok(b > a, `missing after ${from}: ${to}`);
  return s.slice(a, b);
};
const ts = createRequire(import.meta.url)("typescript");
/** Compile a slice of the route as it stands and hand back what it defines — with what it uses given in. */
const compile = <T,>(src: string, names: string[], deps: Record<string, unknown>): T => {
  const js: string = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  return new Function(...Object.keys(deps), `${js}\nreturn { ${names.join(", ")} };`)(...Object.values(deps)) as T;
};

/* ═══ 2 · WHOSE CLOSE-UP IT IS ═══ */

/** the engine's react `named` line before round 6 (film-dialogue.server.ts): the names the words hold, in SPEAKING order */
const oldNamed = (visual: string, pair: string[]) => pair.filter((n) => !!n && new RegExp(`(?<![\\p{L}\\p{N}])${n.trim().split(/\s+/)[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu").test(visual || ""));

test("2 · shot 4's close-up is JAMAL's — the sentence's subject, not the first of the two to speak", () => {
  const v = EIGHTH.scenes[3].visual;
  assert.equal(EIGHTH.scenes[3].beat, "react");
  assert.equal(EIGHTH.scenes[3].who, undefined, "no `who`: the engine reads the names off its words");
  // the eighth film: VALENTINA (she spoke first, and was last to speak before it — and still got the close-up)
  assert.deepEqual(oldNamed(v, PAIR), ["VALENTINA", "JAMAL"]);
  assert.equal(beatWho({ who: oldNamed(v, PAIR), pair: PAIR, lastSpeaker: "VALENTINA" }), "VALENTINA");
  // round 6
  assert.deepEqual(subjectFirst(v, PAIR), ["JAMAL", "VALENTINA"]);
  assert.equal(beatWho({ who: subjectFirst(v, PAIR), pair: PAIR, lastSpeaker: "VALENTINA" }), "JAMAL");
});

test("2 · the other cases (diag8/fault3/repro-react.mts): both named, an object, the subject late, nobody", () => {
  const who = (v: string, last = "VALENTINA") => beatWho({ who: subjectFirst(v, PAIR), pair: PAIR, lastSpeaker: last });
  assert.deepEqual(subjectFirst("Valentina and Jamal both glance toward the open doorway.", PAIR), ["VALENTINA", "JAMAL"]);
  assert.equal(who("Valentina and Jamal both glance toward the open doorway."), "VALENTINA");
  assert.deepEqual(subjectFirst("Valentina stares at Jamal, frozen.", PAIR), ["VALENTINA", "JAMAL"]);
  assert.deepEqual(subjectFirst("He looks past Valentina as Jamal's smile fades.", PAIR), ["JAMAL", "VALENTINA"]);
  assert.deepEqual(subjectFirst("The lamp flickers; Jamal's jaw tightens.", PAIR), ["JAMAL"]);
  assert.deepEqual(subjectFirst("The corridor is silent.", PAIR), []);
  assert.equal(who("The corridor is silent."), "JAMAL", "nobody named: the one who did not speak last, as before");
  // the same names as before, only the order changes — on every shot of both films
  for (const s of [...EIGHTH.scenes, ...SEVENTH.scenes]) assert.deepEqual([...subjectFirst(s.visual, PAIR)].sort(), [...oldNamed(s.visual, PAIR)].sort(), s.visual);
  // (a pair member missing, or the same name twice: nothing breaks)
  assert.deepEqual(subjectFirst("Jamal waits.", ["JAMAL", null, undefined, "JAMAL"]), ["JAMAL"]);
});

test("2 · the switch: ACTED_REACT_SUBJECT=off", () => {
  assert.equal(reactSubjectOn({}), true);
  assert.equal(reactSubjectOn({ ACTED_REACT_SUBJECT: "off" }), false);
  assert.equal(reactSubjectOn({ ACTED_REACT_SUBJECT: " OFF " }), false);
});

/* ═══ 4 · WHOSE WORDS RESTYLE WHOSE HAIR ═══ */

/** what the engine asked storyRestyles before round 6 (film-dialogue.server.ts `restyled` and `readsHair`) */
const oldWords = (s: Script) => [s.idea, ...s.scenes.map((x) => `${x.visual || ""} ${x.where || ""}`), ...s.cast];
const scopedOf = (s: Script, extra: Scene[] = [], env: Record<string, string> = {}) => heldOwnWords({ held: PAIR, topic: s.idea, cast: s.cast, scenes: [...s.scenes, ...extra], figure: s.figure, env });

test("4 · the eighth film's hold was switched off by the PATIENT's cast line alone", () => {
  assert.ok(EIGHTH.cast[2].startsWith("THE PATIENT IN BED NINE, an old woman, thin white hair pinned back"));
  assert.equal(storyRestyles(...oldWords(EIGHTH)), true, "the eighth film: NOT held");
  assert.equal(storyRestyles(EIGHTH.cast[2]), true);
  assert.equal(storyRestyles(EIGHTH.idea, ...EIGHTH.scenes.map((s) => `${s.visual} ${s.where}`), EIGHTH.cast[0], EIGHTH.cast[1]), false, "nothing of VALENTINA's or JAMAL's");
});

test("4 · scoped to the held cast's own words: held on the real script; still off when a held one's words restyle", () => {
  const scoped = scopedOf(EIGHTH);
  assert.equal(storyRestyles(...scoped), false, "the eighth film's script: HELD");
  assert.ok(!scoped.some((w) => /pinned back/.test(w)), "the patient's cast line is not theirs");
  assert.ok(!scoped.some((w) => w.startsWith("In the far corner THE PATIENT IN BED NINE")), "a shot that names only the patient is not theirs");
  assert.ok(!scoped.some((w) => w.includes("hospital ward corridor at night")), "the places' WHERE is nobody's hair");
  assert.ok(scoped.includes(EIGHTH.cast[0]) && scoped.includes(EIGHTH.cast[1]));
  // …the story DOES restyle a held one: still not held
  const tie = (v: string) => storyRestyles(...scopedOf(EIGHTH, [{ visual: v, where: "" }]));
  assert.equal(tie("Valentina ties her hair back and pushes the door."), true);
  assert.equal(tie("She pulls her hair into a ponytail before the rounds."), true, "a line that names nobody counts for everyone");
  assert.equal(tie("THE PATIENT IN BED NINE turns; her hair is pinned back."), false, "a sentence that names only the patient");
  assert.equal(storyRestyles(...heldOwnWords({ held: ["MEI"], cast: ["MEI, her hair in a tight ponytail, counts the pills"], scenes: [], env: {} })), true, "a held one's OWN cast line");
  // (the figure is never held, even when the engine's held list has it)
  assert.ok(!heldOwnWords({ held: [...PAIR, "THE PATIENT IN BED NINE"], topic: EIGHTH.idea, cast: EIGHTH.cast, scenes: EIGHTH.scenes, figure: EIGHTH.figure, env: {} }).some((w) => /pinned back/.test(w)));
  // the seventh film: held either way (nothing in it restyles)
  assert.equal(storyRestyles(...scopedOf(SEVENTH)), false);
  assert.equal(storyRestyles(...oldWords(SEVENTH)), false);
});

test("4 · the switch: ACTED_RESTYLE_SCOPE=off gives the engine's old words, exactly", () => {
  assert.equal(restyleScopeOn({}), true);
  assert.equal(restyleScopeOn({ ACTED_RESTYLE_SCOPE: "off" }), false);
  assert.deepEqual(scopedOf(EIGHTH, [], { ACTED_RESTYLE_SCOPE: "off" }), oldWords(EIGHTH));
  assert.equal(storyRestyles(...scopedOf(EIGHTH, [], { ACTED_RESTYLE_SCOPE: "off" })), true);
  assert.deepEqual(heldOwnWords({ held: PAIR, scenes: [{ visual: null, where: "x" }], env: { ACTED_RESTYLE_SCOPE: "off" } }), ["", " x"]);
});

/* ═══ 6 · THE STRETCH ALONE, FROM ITS OWN FIRST MOMENT ═══ */

/** the stretch, read the way the engine reads it (film-dialogue.server.ts → soloRunOf: each shot's place, its speaker, its inserts) */
const runOf = (s: Script, extra: { visuals?: unknown[]; env?: Record<string, string> } = {}) => {
  const places = s.scenes.map((x) => String(x.where || "").toLowerCase().replace(/\s+/g, " ").trim().slice(0, 60));
  const leads = s.scenes.map((x) => { const m = /^\s*([A-Z][A-Z .'-]+?)\s*:/.exec(x.caption || ""); return x.caption ? (m ? m[1].trim() : "") : null; });
  const empty = s.scenes.map((x) => String(x.beat || "").toLowerCase() === "insert");
  const whole = soloPlaces({ pair: PAIR, places, leads, solos: s.scenes.map((x) => x.solo), visuals: s.scenes.map((x) => x.visual), empty });
  return soloRunOf({ pair: PAIR, places, leads, solos: s.scenes.map((x) => x.solo), empty, whole, ...extra });
};
const visualsOf = (s: Script) => s.scenes.map((x) => x.visual);

test("6 · shot 9 (JAMAL enters) is not in the stretch: shots 6–8 alone, and shot 9 is the straight cut to the two", () => {
  const before = runOf(EIGHTH).run!;
  assert.deepEqual([before.from, before.to, before.master], [5, 8, 9], "the eighth film: shots 6–9, the room drawn from shot 10");
  const now = runOf(EIGHTH, { visuals: visualsOf(EIGHTH), env: {} }).run!;
  assert.deepEqual([now.from, now.to, now.master], [5, 7, 8]);
  assert.match(soloRunLine(now), /shots 6–8: VALENTINA ALONE .* drawn from shot 9; shot 9 cuts straight to it/);
  // the seventh film's stretch (6–8, nobody comes in inside it) is untouched
  const seventh = runOf(SEVENTH, { visuals: visualsOf(SEVENTH), env: {} });
  assert.deepEqual(seventh, runOf(SEVENTH));
  assert.deepEqual([seventh.run!.from, seventh.run!.to, seventh.run!.master], [5, 7, 8]);
  // the other comes in in the FIRST marked shot: no stretch — the arrival is seen, with the two
  const early = { ...EIGHTH, scenes: EIGHTH.scenes.map((x, i) => (i === 5 ? { ...x, visual: "Jamal enters room nine behind Valentina as she finds the bed empty." } : x)) };
  const none = runOf(early, { visuals: visualsOf(early), env: {} });
  assert.equal(none.run, null);
  assert.match(none.note, /shot 6 is marked solo for VALENTINA, and JAMAL arrives in it/);
});

test("6 · the switch: ACTED_SOLO_OWN=off — the stretch as before, even with the words given", () => {
  assert.equal(soloOwnOn({}), true);
  assert.equal(soloOwnOn({ ACTED_SOLO_OWN: "off" }), false);
  assert.deepEqual(runOf(EIGHTH, { visuals: visualsOf(EIGHTH), env: { ACTED_SOLO_OWN: "off" } }), runOf(EIGHTH));
  assert.deepEqual(soloRunOwn({ masterWords: EIGHTH.scenes[8].visual, moment: EIGHTH.scenes[5].visual, later: [EIGHTH.scenes[7].visual], env: { ACTED_SOLO_OWN: "off" } }), { gone: [], stands: false });
});

test("6 · the stretch's picture: shot 6's own moment — standing, hands empty, no note (it is found in shot 8)", () => {
  const run = runOf(EIGHTH, { visuals: visualsOf(EIGHTH), env: {} }).run!;
  const later = EIGHTH.scenes.slice(run.from + 1, run.to + 1).map((x) => `${x.visual} ${x.thing || ""}`);
  const own = soloRunOwn({ masterWords: EIGHTH.scenes[run.master].visual, moment: EIGHTH.scenes[run.from].visual, later, absent: run.other, env: {} });
  assert.deepEqual(own, { gone: ["the note"], stands: true });
  // (…and from the picture the eighth film drew it from — shot 10's "holding the note out" — the same)
  assert.deepEqual(soloRunOwn({ masterWords: EIGHTH.scenes[9].visual, moment: EIGHTH.scenes[5].visual, later: EIGHTH.scenes.slice(6, 9).map((x) => `${x.visual} ${x.thing || ""}`), absent: "JAMAL", env: {} }), { gone: ["the note"], stands: true });
  const p = soloRunPicture({ name: "VALENTINA", absent: "JAMAL", side: "right", moment: withoutAbsent(EIGHTH.scenes[5].visual, "JAMAL"), ...own });
  assert.match(p, /JUST WALKED IN: STANDING upright on both feet/);
  assert.match(p, /any chair in the room stands empty/);
  assert.match(p, /VALENTINA's hands are EMPTY, and there is NO note anywhere in this picture/);
  assert.match(p, /Apart from that, nothing else in the room is added, removed or moved\./);
  assert.doesNotMatch(p, /in the same part of the room/);
  // nothing is taken out that the first moment names, nor the room's furniture; a later shot's find is
  assert.deepEqual(soloRunOwn({ masterWords: "Jamal steps in as Valentina sits on the bed holding the note.", moment: "Valentina sits on the bed and unfolds the note.", env: {} }), { gone: [], stands: false });
  assert.deepEqual(soloRunOwn({ masterWords: "Omar grips the rail, holding his phone up.", moment: "Mei walks into the stairwell.", later: ["Mei finds a brass key under the mat."], env: {} }), { gone: ["the phone", "the key"], stands: true });
});

test("6 · soloRunPicture with neither change: the words before round 6, byte for byte", () => {
  const o1 = { name: "VALENTINA", absent: "JAMAL", side: "right" as const, moment: "Valentina steps inside room nine and finds the bed empty.", faceRef: true, face: "F.", notes: "N." };
  const o2 = { name: "MEI", absent: "OMAR", moment: "Mei walks into the stairwell \"alone\"." };
  // (captured from 9043aa1a's acted-grammar.ts before any round-6 edit)
  const was1 = "Reference image 1 is a frame of a film, with two people in it. Make THIS EXACT PICTURE again — the same room, its furniture and things in the same places, the same light, colour grade, lens and framing — with ONE change: JAMAL is NOT in it. The room where JAMAL stood is simply the room: the wall, the floor and the furniture that were behind JAMAL, carried on naturally — no figure, no shadow, no outline and no blur where JAMAL was. ONLY VALENTINA is here — the one on the right side of reference image 1: the same person, in exactly the same clothes and hair, in the same part of the room, the face clearly seen. At this moment: Valentina steps inside room nine and finds the bed empty. Reference image 2 is VALENTINA's own photo: the same face, exactly — with the face of this moment. F. ONE person in the picture and nobody else: no second person anywhere, nobody in the doorway or the background, no shoulder, arm or hand of anybody at the edge. Nothing else in the room is added, removed or moved. N. Photoreal, a real photographed film frame. No caption, no subtitle, no watermark.";
  const was2 = "Reference image 1 is a frame of a film, with two people in it. Make THIS EXACT PICTURE again — the same room, its furniture and things in the same places, the same light, colour grade, lens and framing — with ONE change: OMAR is NOT in it. The room where OMAR stood is simply the room: the wall, the floor and the furniture that were behind OMAR, carried on naturally — no figure, no shadow, no outline and no blur where OMAR was. ONLY MEI is here: the same person, in exactly the same clothes and hair, in the same part of the room, the face clearly seen. At this moment: Mei walks into the stairwell alone. ONE person in the picture and nobody else: no second person anywhere, nobody in the doorway or the background, no shoulder, arm or hand of anybody at the edge. Nothing else in the room is added, removed or moved. Photoreal, a real photographed film frame. No caption, no subtitle, no watermark.";
  assert.equal(soloRunPicture(o1), was1);
  assert.equal(soloRunPicture({ ...o1, gone: [], stands: false }), was1);
  assert.equal(soloRunPicture({ ...o1, gone: null }), was1);
  assert.equal(soloRunPicture(o2), was2);
});

test("6 · arrivesIn: somebody comes in, in their own clause", () => {
  assert.equal(arrivesIn(EIGHTH.scenes[8].visual, "JAMAL"), true, "Jamal enters behind Valentina");
  assert.equal(arrivesIn(EIGHTH.scenes[8].visual, "VALENTINA"), false);
  assert.equal(arrivesIn(EIGHTH.scenes[9].visual, "JAMAL"), true, "Jamal steps quickly in beside the empty hospital bed");
  assert.equal(arrivesIn(EIGHTH.scenes[5].visual, "VALENTINA"), true, "Valentina steps inside room nine — her one arrival there (soloRunOf only asks it of the OTHER)");
  assert.equal(arrivesIn(EIGHTH.scenes[5].visual, "JAMAL"), false);
  assert.equal(arrivesIn(SEVENTH.scenes[8].visual, "JAMAL"), true, "as Jamal steps into room nine");
  assert.equal(arrivesIn(SEVENTH.scenes[8].visual, "VALENTINA"), false, "Valentina looks up … AS Jamal steps into room nine: his arrival, not hers");
  assert.equal(arrivesIn(SEVENTH.scenes[9].visual, "JAMAL"), false, "Jamal steps beside the empty bed — no arrival");
  assert.equal(arrivesIn("Jamal hurries in to Valentina, sweeping his flashlight beam low.", "JAMAL"), true);
  assert.equal(arrivesIn("Mei watches Omar walk in.", "MEI"), false, "somebody else's name between");
  assert.equal(arrivesIn("", "JAMAL"), false);
  assert.equal(arrivesIn("Jamal enters.", ""), false);
});

/* ═══ 7 · THE FIGURE THE SCRIPT NAMES — THE PAGE ═══ */

/** the page's scriptThing and deriveCast, compiled from the route as they stand; `named` the loader's switch; `stars` the
 *  people the maker picked (the eighth film: VALENTINA and JAMAL) */
const page = (named: boolean, stars: string[] = PAIR) => {
  const h = compile<{ scriptThing: (tr: unknown, picked?: string | null, idea?: string | null, names?: string[], named?: { stars?: string[] } | false | null) => { entry: string; name: string; look: string } | null }>(
    between(ui, "function scriptThing(", "\n\n// Backdrop presets"), ["scriptThing"], { storyThreat, threatFromWords, castEntry, nameTok, namedFigure });
  const derive = compile<{ deriveCast: (tr: unknown) => Array<{ name: string; desc: string; faceUrl: string | null; voiceId: string | null }> }>(
    between(ui, "  const TITLE_WORD =", "  /** Re-pick the voices"), ["deriveCast"],
    { monsterOn: true, narrated: false, pickedMonster: null, pickedStars: stars.map((name) => ({ name })), d: { namedFigure: named }, scriptThing: h.scriptThing, autoCastVoices });
  return { scriptThing: (tr: unknown, picked?: string | null, idea?: string | null, names?: string[]) => h.scriptThing(tr, picked, idea, names, named && { stars }), deriveCast: derive.deriveCast };
};

test("7 · the page: the eighth film's patient is the film's thing — no faceless PATIENT row with a voice", () => {
  const tr = { scenes: EIGHTH.scenes, cast: EIGHTH.cast, figure: EIGHTH.figure, musicMood: "" };
  // before: neither storyThreat nor threatFromWords finds her, and she is posted as a third TALKING row
  assert.equal(storyThreat({ cast: EIGHTH.cast, speakers: PAIR, last: EIGHTH.scenes[12].visual }), null);
  assert.equal(threatFromWords({ visuals: EIGHTH.scenes.map((s) => s.visual), said: EIGHTH.scenes.map((s) => s.caption), idea: EIGHTH.idea, speakers: PAIR, cast: EIGHTH.cast, names: [] }), null);
  const old = page(false);
  assert.equal(old.scriptThing(tr, null, EIGHTH.idea, PAIR), null);
  const was = old.deriveCast(tr);
  assert.deepEqual(was.map((c) => c.name), ["VALENTINA", "JAMAL", "PATIENT"]);
  assert.equal(was[2].faceUrl, null);
  assert.ok(was[2].voiceId, "the eighth film: a voice for somebody who never speaks");
  // round 6: the figure the script names, by its own line
  const now = page(true);
  const thing = now.scriptThing(tr, null, EIGHTH.idea, PAIR)!;
  assert.equal(thing.entry, EIGHTH.cast[2]);
  assert.equal(thing.name, "THE PATIENT IN BED NINE");
  assert.match(thing.look, /^an old woman, thin white hair pinned back/);
  assert.equal(thing.entry, namedFigure({ figure: EIGHTH.figure, cast: EIGHTH.cast, speakers: PAIR })!.entry, "exactly the engine's reading");
  assert.deepEqual(now.deriveCast(tr).map((c) => c.name), ["VALENTINA", "JAMAL"], "the Cast card reads VALENTINA · JAMAL");
  // the seventh film's line ("THE PATIENT IN BED NINE — a frail elderly woman…"), and a cast line with stray spaces — left out as the cast has it
  assert.equal(now.scriptThing({ scenes: SEVENTH.scenes, cast: SEVENTH.cast, figure: SEVENTH.figure })!.entry, SEVENTH.cast[2]);
  const spaced = [...EIGHTH.cast.slice(0, 2), `${EIGHTH.cast[2].replace(", an old", ",  an old")} `];
  assert.deepEqual(now.deriveCast({ ...tr, cast: spaced }).map((c) => c.name), ["VALENTINA", "JAMAL"]);
});

test("7 · the page: with no figure named (or named \"none\"), and a picked monster, everything as before", () => {
  const LAKE = {
    cast: ["MEI, TEST — thirties, a fleece over a flannel shirt", "OMAR, TEST — thirties, a beanie and a down vest", "the woman in the lake, a pale woman in a soaked white nightgown, her smile far too wide"],
    scenes: [{ visual: "Inside the tent at 3am, the two of them wake.", caption: "MEI: Did you hear that?" }, { visual: "Omar shines the flashlight at the water.", caption: "OMAR: There's someone in the lake." }, { visual: "The woman in the lake stands close behind them in the dark.", caption: "" }],
  };
  const [now, old] = [page(true), page(false)];
  assert.deepEqual(now.scriptThing(LAKE), old.scriptThing(LAKE));
  assert.equal(now.scriptThing(LAKE)!.name, "the woman in the lake");
  assert.deepEqual(now.scriptThing({ ...LAKE, figure: "none" }), old.scriptThing(LAKE));
  const howl = { ...LAKE, cast: [...LAKE.cast.slice(0, 2), "Howl, TEST — a huge werewolf"], figure: "the woman in the lake" };
  assert.equal(now.scriptThing(howl, "Howl")!.entry, "Howl, TEST — a huge werewolf", "a picked monster wins, as before");
  // one who TALKS is never the thing, even when the script calls them its figure
  const talks = { cast: ["MEI, TEST", "the old man, TEST — a neighbour"], scenes: [{ visual: "x", caption: "MEI: Hello?" }, { visual: "y", caption: "the old man: Go home." }], figure: "the old man" };
  assert.equal(now.scriptThing(talks), null);
  assert.deepEqual(now.deriveCast(talks).map((c) => c.name), old.deriveCast(talks).map((c) => c.name));
  // …nor a star the maker PICKED who never speaks (the engine: one with a photo is never the figure) — their row stays
  const silentStar = { cast: ["MEI, TEST", "OMAR, TEST", "RAJ, TEST — stands at the window all night"], scenes: [{ visual: "Mei and Omar watch Raj at the window.", caption: "MEI: He hasn't moved." }, { visual: "Omar looks away.", caption: "OMAR: Don't look at him." }], figure: "RAJ" };
  const picked = page(true, ["MEI", "OMAR", "RAJ"]);
  assert.equal(picked.scriptThing(silentStar), old.scriptThing(silentStar));
  assert.deepEqual(picked.deriveCast(silentStar).map((c) => c.name), ["MEI", "OMAR", "RAJ"]);
  assert.equal(page(true, ["MEI", "OMAR"]).scriptThing(silentStar)!.entry, silentStar.cast[2], "not picked: the script's own figure");
});

test("7 · the switch and the wiring: ACTED_NAMED_FIGURE=old (or ACTED_GRAMMAR=off) — the page as before", () => {
  assert.equal(namedFigureOn({}), true);
  assert.equal(namedFigureOn({ ACTED_NAMED_FIGURE: "old" }), false);
  assert.equal(namedFigureOn({ ACTED_NAMED_FIGURE: "off" }), false);
  assert.equal(namedFigureOn({ ACTED_NAMED_FIGURE: "on" }), true);
  assert.ok(ui.includes("    namedFigure: grammarOn() && namedFigureOn(),\n"));
  assert.ok(ui.includes('import { namedFigure, namedFigureOn } from "../lib/acted-grammar";'));
  assert.ok(ui.includes("  const fig = named ? namedFigure({ figure: tr?.figure, cast, speakers: [...speakers, ...(named.stars || [])] }) : null;"));
  // the picked monster is read first; the named figure before storyThreat
  const fn = between(ui, "function scriptThing(", "\n}\n");
  assert.ok(fn.indexOf("if (picked) {") < fn.indexOf("const fig = named ?") && fn.indexOf("const fig = named ?") < fn.indexOf("const found = storyThreat("));
  assert.ok(ui.includes("const thingEntry = monsterOn && !narrated ? scriptThing(tr2, pickedMonster?.name, null, undefined, d.namedFigure && { stars: pickedStars.map((r) => r.name) })?.entry : undefined;"));
  assert.ok(ui.includes("scriptThing(treatment, null, topic, cast.map((c) => c.name), d.namedFigure && { stars: pickedStars.map((r) => r.name) }) : null;"));
});

/* ═══ 10 · NOBODY ARRIVES TWICE, NOTHING IS SAID TWICE ═══ */

test("10 · the eighth script: JAMAL comes into room nine in shot 9 and again in shot 10; \"read it with me\" twice", () => {
  assert.deepEqual(arrivesTwice(EIGHTH.scenes, PAIR), [{ who: "JAMAL", first: 8, again: 9 }]);
  assert.deepEqual(saidTwice(EIGHTH.scenes), [{ first: 8, again: 9, words: "read it with me" }]);
  // the seventh: JAMAL comes in ONCE (shot 9; in shot 10 he only steps beside the bed), and no line repeats the one before
  assert.deepEqual(arrivesTwice(SEVENTH.scenes, PAIR), []);
  assert.deepEqual(saidTwice(SEVENTH.scenes), []);
  // an exit, another place, or the other alone between: a second arrival is a new one
  const base = [{ visual: "Mei and Omar sit in the kitchen.", where: "the kitchen" }, { visual: "Omar enters the cellar.", where: "the cellar" }];
  assert.deepEqual(arrivesTwice([...base, { visual: "Omar walks in again, out of breath.", where: "" }], ["MEI", "OMAR"]), [{ who: "OMAR", first: 1, again: 2 }]);
  assert.deepEqual(arrivesTwice([...base, { visual: "Omar steps out to the stairs.", where: "" }, { visual: "Omar walks in again.", where: "" }], ["MEI", "OMAR"]), []);
  assert.deepEqual(arrivesTwice([...base, { visual: "Mei and Omar in the kitchen.", where: "the kitchen" }, { visual: "Omar enters the cellar.", where: "the cellar" }], ["MEI", "OMAR"]), []);
  assert.deepEqual(arrivesTwice([...base, { visual: "Mei searches the shelves.", where: "the cellar", solo: "MEI" },{ visual: "Omar enters the cellar.", where: "the cellar" }], ["MEI", "OMAR"]), []);
  // a line apart is not "next to each other"; an echo of three words is no repeat; four words of their own shared are
  assert.deepEqual(saidTwice([{ caption: "RAJ: Read it with me." }, { caption: "MEI: What?" }, { caption: "RAJ: Read it with me." }]), []);
  assert.deepEqual(saidTwice([{ caption: "RAJ: Did you hear that?" }, { caption: "MEI: Hear what, Raj?" }]), []);
  // (round 6's repair — the SAME speaker only: the other's echo is an answer. These two pins said [[0, 1]] and
  //  [[0, 2, "read it with me"]] with RAJ, then MEI; with different speakers they now say nothing, and RAJ twice is held)
  assert.deepEqual(saidTwice([{ caption: "RAJ: The cellar door stood open, the lamp was burning." }, { caption: "MEI: Burning lamp, open cellar door — I saw." }]), []);
  assert.deepEqual(saidTwice([{ caption: "RAJ: The cellar door stood open, the lamp was burning." }, { caption: "RAJ: Burning lamp, open cellar door — I saw." }]).map((d) => [d.first, d.again]), [[0, 1]]);
  assert.deepEqual(saidTwice([{ caption: "RAJ: Read it with me." }, { caption: "" }, { caption: "MEI: Read it with me, please." }]), []);
  assert.deepEqual(saidTwice([{ caption: "RAJ: Read it with me." }, { caption: "" }, { caption: "RAJ: Read it with me, please." }]).map((d) => [d.first, d.again, d.words]), [[0, 2, "read it with me"]]);
});

/* ═══ THE REPAIR OF ROUND 6 (the review's findings on the writer's half) ═══ */

test("repair · arrivesIn: a possessive is not the person; ordinary movement inside the place is no arrival", () => {
  for (const [v, who] of [
    ["Valentina freezes as Jamal's voice comes through the intercom.", "JAMAL"],
    ["Jamal's flashlight beam slips through the gap under the door.", "JAMAL"],
    ["Valentina's hand slips into her pocket for the penlight.", "VALENTINA"],
    ["Valentina enters the vitals into the bedside computer, eyes on the dark corner.", "VALENTINA"],
    ["Jamal steps in closer to read the note over Valentina's shoulder.", "JAMAL"],
    ["Jamal steps in close beside the bed, his flashlight low.", "JAMAL"],
    ["Valentina walks in a slow circle around the empty bed.", "VALENTINA"],
    ["Jamal walks through the dark ward, his flashlight sweeping the beds.", "JAMAL"],
    ["Valentina slips into the chair behind the station.", "VALENTINA"],
    ["Jamal comes into view at the far end of the corridor.", "JAMAL"],
    ["Jamal steps into the lamp's weak light and stops.", "JAMAL"],
  ] as const) assert.equal(arrivesIn(v, who), false, v);
  for (const [v, who] of [["Jamal steps through the doorway into room nine.", "JAMAL"], ["Jamal walks in, flashlight first.", "JAMAL"], ["Omar enters room nine.", "OMAR"], ["Mei bursts into the kitchen.", "MEI"]] as const) assert.equal(arrivesIn(v, who), true, v);
  // (the stretch alone is no longer cut short by a voice heard: VALENTINA alone in shots 3–5, JAMAL comes in at 6)
  const W = "room nine";
  const s: Scene[] = [
    { visual: "Valentina and Jamal sit at the nurses' station.", where: "the ward corridor", beat: "hold" },
    { visual: "Valentina gets up and heads down the hall.", where: "the ward corridor", caption: "VALENTINA: I'll check on her." },
    { visual: "Valentina steps inside room nine and finds the bed empty.", where: W, caption: "VALENTINA: She's gone.", solo: "VALENTINA" },
    { visual: "Valentina lifts the pillow and finds a folded note.", where: W, caption: "VALENTINA: A note?", solo: "VALENTINA" },
    { visual: "Valentina freezes as Jamal's voice comes through the intercom.", where: W, caption: "VALENTINA: Jamal, come here.", solo: "VALENTINA" },
    { visual: "Jamal hurries into room nine behind Valentina.", where: W, caption: "JAMAL: What is it?" },
    { visual: "In the far corner the patient stands facing the wall.", where: W },
  ];
  const stretch = (env: Record<string, string>) => runOf({ idea: "", figure: "", cast: [], scenes: s }, { visuals: s.map((x) => x.visual), env }).run;
  assert.deepEqual([stretch({})?.from, stretch({})?.to], [2, 4], "shots 3–5, as with the switch off");
  assert.deepEqual([stretch({ ACTED_SOLO_OWN: "off" })?.from, stretch({ ACTED_SOLO_OWN: "off" })?.to], [2, 4]);
});

test("repair · arrivesTwice: going to fetch somebody is leaving; a good script with one arrival asks nothing", () => {
  const W = "room nine";
  const back: Scene[] = [
    { visual: "Jamal hurries into room nine behind Valentina.", where: W, caption: "JAMAL: Where is she?" },
    { visual: "Jamal goes to get the doctor while Valentina waits by the empty bed.", where: W, caption: "VALENTINA: Hurry." },
    { visual: "Valentina stares at the dark corner, alone.", where: W, caption: "" },
    { visual: "Jamal hurries back in with a flashlight, out of breath.", where: W, caption: "JAMAL: Nobody's answering at the desk." },
  ];
  assert.deepEqual(arrivesTwice(back, PAIR), []);
  assert.deepEqual(arrivesTwice([back[0], { ...back[1], visual: "Jamal checks the drip while Valentina waits by the empty bed." }, back[2], back[3]], PAIR), [{ who: "JAMAL", first: 0, again: 3 }]);
  const good: Scene[] = [
    { visual: "Valentina and Jamal sit at the nurses' station.", where: "the ward corridor", beat: "hold" },
    { visual: "Valentina steps inside room nine and finds the bed empty.", where: W, caption: "VALENTINA: Jamal! Come here." },
    { visual: "Jamal hurries into room nine and stops beside Valentina.", where: W, caption: "JAMAL: Where is she?" },
    { visual: "Valentina lifts the pillow and finds a folded note.", where: W, caption: "VALENTINA: She left this." },
    { visual: "Jamal steps in closer to read the note over Valentina's shoulder.", where: W, caption: "JAMAL: It says the time right now." },
    { visual: "In the far corner the patient stands facing the wall.", where: W },
  ];
  assert.deepEqual(heldFaults({ scenes: good, figure: "", once: { people: PAIR } }), heldFaults({ scenes: good, figure: "" }), "no new paid ask");
});

test("repair · AGAIN: another's echo is an answer; a repeat in the last shot is R3's alone (one ask, never two opposite words)", () => {
  for (const [a, b] of [
    ["VALENTINA: She's not in her bed.", "JAMAL: What do you mean, not in her bed?"],
    ["OMAR: Somebody is in the basement.", "MEI: Nobody is in the basement, Omar."],
    ["MEI: The basement door is open.", "OMAR: The basement door is open? I locked it myself."],
    ["VALENTINA: Something is wrong in room nine.", "JAMAL: Nothing is wrong in room nine, go sit down."],
  ]) assert.deepEqual(saidTwice([{ caption: a }, { caption: b }]), [], `${a} / ${b}`);
  const W = "room nine";
  const s: Scene[] = [
    { visual: "Valentina and Jamal sit at the station.", where: "the ward", caption: "VALENTINA: Rounds soon." },
    { visual: "Valentina finds the note.", where: W, caption: "JAMAL: What is it?" },
    { visual: "Valentina holds out the note.", where: W, caption: "VALENTINA: Read it with me, please." },
    { visual: "Valentina stares at the corner.", where: W, caption: "VALENTINA: Please, read it with me." },
  ];
  assert.deepEqual(saidTwice(s).map((d) => d.again), [3], "the repeat is still seen");
  const f = heldFaults({ scenes: s, figure: "", once: { people: PAIR } });
  assert.deepEqual(f.map((x) => [x.rule, x.shots]), [["R3", [2, 3]]], "…and asked of the ending only");
});

test("repair · takeHeld: a good rewrite of the ending is taken even when it brings in an ARRIVE (said in `still`)", () => {
  const W = "room nine";
  const ends: Scene[] = [
    { visual: "Valentina and Jamal sit at the nurses' station.", where: "the ward corridor", caption: "", beat: "hold" },
    { visual: "Jamal walks into room nine behind Valentina, both stopping at the empty bed.", where: W, caption: "JAMAL: She was right here an hour ago." },
    { visual: "Valentina lifts the pillow and finds a folded note.", where: W, caption: "VALENTINA: She left a note. It says she never left the room." },
    { visual: "Valentina and Jamal stand at the bed.", where: W, caption: "JAMAL: Then where is she?" },
    { visual: "The lamp flickers over the empty bed.", where: W, caption: "VALENTINA: Jamal. Look at the corner." },
  ];
  const back = [
    { shot: 4, visual: "Jamal hurries back into room nine, stopping beside Valentina at the dark corner.", caption: "JAMAL: Don't move. Don't say anything.", beat: "two" },
    { shot: 5, visual: "Valentina and Jamal stand frozen at the empty bed, staring into the dark corner, where nothing moves.", caption: "", beat: "" },
  ];
  const check = (s: Scene[]) => heldFaults({ scenes: s, figure: "", once: { people: PAIR } });
  const took = takeHeld(ends, back, { faults: check(ends), speakers: PAIR, check });
  assert.deepEqual([took.fixed, took.still, took.scenes[4].caption], [["R3"], ["ARRIVE"], ""]);
  // (once off — no ARRIVE can come — the same ending is taken, and nothing is said still wrong: as before)
  const off = (s: Scene[]) => heldFaults({ scenes: s, figure: "" });
  const was = takeHeld(ends, back, { faults: off(ends), speakers: PAIR, check: off });
  assert.deepEqual([was.fixed, was.still], [["R3"], []]);
  // (round 6c: the soft rules are one list — ARRIVE and AGAIN, and round 6c's PROPS, POSITIONS, EXIT and ABSENT)
  // (UPDATED 2026-12-02, round 11: …and round 11's NOTE and CALLED — tests/acted-round11.test.ts)
  assert.ok(grammarSrc.includes("[...after].every((r) => before.has(r) || SOFT_RULES.includes(r))") && grammarSrc.includes('const SOFT_RULES: readonly HeldRule[] = ["ARRIVE", "AGAIN", "PROPS", "POSITIONS", "EXIT", "ABSENT", "NOTE", "CALLED"];'));
});

test("repair · subjectFirst: a clause put first is not the subject's — the silent close-up is VALENTINA's", () => {
  for (const v of [
    "Hearing Jamal's footsteps behind her, Valentina freezes, her breath catching.",
    "As Jamal unfolds the note, Valentina's face drains of colour.",
    "When Jamal reads the last line aloud, Valentina's eyes fill.",
    "While Jamal checks the empty bed, Valentina stares at the dark corner.",
  ]) {
    assert.deepEqual(subjectFirst(v, PAIR), ["VALENTINA", "JAMAL"], v);
    assert.equal(beatWho({ who: subjectFirst(v, PAIR), pair: PAIR, lastSpeaker: "JAMAL" }), "VALENTINA", v);
  }
  assert.deepEqual(subjectFirst("He looks past Valentina as Jamal's smile fades.", PAIR), ["JAMAL", "VALENTINA"], "a clause AFTER the subject is unchanged");
  assert.deepEqual(subjectFirst(EIGHTH.scenes[3].visual, PAIR), ["JAMAL", "VALENTINA"]);
});

test("repair · whose words restyle whose hair, clause by clause; a figure keyed past 'the old'", () => {
  const tie = (v: string) => storyRestyles(...scopedOf(EIGHTH, [{ visual: v, where: EIGHTH.scenes[12].where }]));
  assert.equal(tie("In the far corner THE PATIENT IN BED NINE stands facing the wall, her thin white hair pinned back, as Valentina and Jamal freeze near the empty bed."), false, "the patient's hair, in a sentence that names the two");
  assert.equal(tie("Through the open door down the hall, the old woman in bed nine sits facing her corner, her white hair pinned back."), false, "the patient by description");
  assert.equal(tie("Valentina glances at the patient, whose white hair is pinned back."), false);
  assert.equal(tie("Valentina pulls her hair back as the old woman in bed nine watches."), true);
  assert.equal(tie("Valentina, her hair pinned back, glances at the patient."), true);
  assert.equal(tie("She pulls her hair into a ponytail before the rounds."), true);
  // (the live nurse-4 figure, "the old patient in bed nine": keyed "patient", never "old")
  const fig = "the old patient in bed nine";
  const cast = ["VALENTINA, a nurse with long dark waves", "JAMAL, a nurse with a beard", "THE OLD PATIENT IN BED NINE, an old woman, white hair pinned back"];
  const own = (v: string) => storyRestyles(...heldOwnWords({ held: PAIR, topic: "", cast, scenes: [{ visual: v, where: "the ward" }], figure: fig, env: {} }));
  assert.equal(own("She pulls her hair back into a tight bun as the old clock ticks toward 2:30."), true);
  assert.equal(own("Valentina and Jamal sit at the station."), false, "the figure's own line is still not theirs");
  assert.equal(own("Down the hall the old woman in bed nine sits, her hair pinned back."), false);
  // (off: every word, exactly as before — the pin above, "4 · the switch")
  assert.deepEqual(scopedOf(EIGHTH, [], { ACTED_RESTYLE_SCOPE: "off" }), oldWords(EIGHTH));
});

test("10 · heldFaults: ARRIVE and AGAIN ask the LATER shot only, inside the one rewrite; without `once`, as before", () => {
  const was = heldFaults({ scenes: EIGHTH.scenes, figure: EIGHTH.figure, early: true, shows: true, threat: [], truth: { idea: EIGHTH.idea, turn: 5 } });
  // (captured from 9043aa1a before any round-6 edit — the same call)
  assert.deepEqual(was.map((f) => [f.rule, f.shots]), [["CLOCK", [3]], ["FOUND", [9, 10]]]);
  const now = heldFaults({ scenes: EIGHTH.scenes, figure: EIGHTH.figure, early: true, shows: true, threat: [], truth: { idea: EIGHTH.idea, turn: 5 }, once: { people: PAIR } });
  assert.deepEqual(now.slice(0, was.length), was);
  assert.deepEqual(now.slice(was.length).map((f) => [f.rule, f.shots]), [["ARRIVE", [9]], ["AGAIN", [9]]]);
  assert.equal(now[2].why, 'JAMAL comes into "room nine" in shot 9 and AGAIN in shot 10, never having left');
  assert.match(now[3].why, /shot 9's line and shot 10's line, one after the other, say the same words \("read it with me"\)/);
  assert.deepEqual(heldFaults({ scenes: EIGHTH.scenes, figure: EIGHTH.figure, once: null }), heldFaults({ scenes: EIGHTH.scenes, figure: EIGHTH.figure }));
  assert.deepEqual(heldFaults({ scenes: SEVENTH.scenes, figure: SEVENTH.figure, once: { people: PAIR } }), heldFaults({ scenes: SEVENTH.scenes, figure: SEVENTH.figure }), "the seventh: nothing more asked");
  // the ask says both, plainly, and holds whatever else the rewrite makes of shot 10 (FOUND may make it an insert)
  const asked = heldAsk({ idea: EIGHTH.idea, figure: EIGHTH.figure, two: PAIR, scenes: EIGHTH.scenes, faults: now });
  assert.deepEqual(asked.shots, [3, 9, 10]);
  assert.ok(asked.ask.includes("· JAMAL ARRIVES TWICE — "));
  assert.ok(asked.ask.includes("REWRITE shot 10 so that nobody comes in again in it: from shot 9 on, JAMAL is ALREADY THERE. Its VISUAL never has JAMAL enter, step in, walk in, hurry in or arrive; where it shows them,"));
  assert.ok(asked.ask.includes("· THE SAME WORDS TWICE — "));
  assert.ok(asked.ask.includes("REWRITE shot 10's line — the same speaker, about as long (wherever this rewrite puts it) — so that it moves the moment on"));
});

test("10 · takeHeld: a shot 10 with JAMAL already there and a new line is taken; one that says it again is not", () => {
  const people = { people: PAIR };
  const check = (s: Scene[]) => heldFaults({ scenes: s, figure: EIGHTH.figure, once: people });
  const faults = check(EIGHTH.scenes);
  assert.deepEqual(faults.map((f) => f.rule), ["ARRIVE", "AGAIN"]);
  const good = [{ shot: 10, visual: "Jamal stands beside Valentina at the empty hospital bed and takes the note from her unsteady hand.", caption: "VALENTINA: It was under her pillow, Jamal, and it knows what time it is.", beat: "two" }];
  const took = takeHeld(EIGHTH.scenes, good, { faults, speakers: PAIR, check });
  assert.deepEqual([took.fixed, took.still], [["ARRIVE", "AGAIN"], []]);
  assert.equal(took.scenes[9].visual, good[0].visual);
  assert.equal(took.scenes[9].where, EIGHTH.scenes[9].where, "it keeps its WHERE");
  const again = [{ shot: 10, visual: "Jamal stands beside Valentina at the empty hospital bed.", caption: "VALENTINA: Please, read it with me, I can't do this alone.", beat: "two" }];
  const half = takeHeld(EIGHTH.scenes, again, { faults, speakers: PAIR, check });
  assert.deepEqual([half.fixed, half.still], [["ARRIVE"], ["AGAIN"]]);
});

test("10 · the switch and the wiring: ACTED_ARRIVE_ONCE=off — heldFaults never given `once`", () => {
  assert.equal(arriveOnceOn({}), true);
  assert.equal(arriveOnceOn({ ACTED_ARRIVE_ONCE: "off" }), false);
  assert.ok(engine.includes('import { arriveOnceOn } from "./acted-grammar";'));
  assert.ok(engine.includes("const once = arriveOnceOn() ? { people: [...chosenPeople, ...list.map((s) => (/^\\s*([^:]{1,40}):/.exec(typeof s.caption === \"string\" ? s.caption : \"\") || [])[1] || \"\")] } : null;"));
  // (round 6c: …beside `every` — the checks that are no genre's own, given only with ACTED_EVERY_GENRE on (its repair) — and
  //  `plain` for a film that is not horror)
  assert.ok(engine.includes("...(truthOn ? { truth: { idea: topic, turn: turnAt } } : {}), ...(once ? { once } : {}), ...(everyOn ? { every } : {}), ...(horrorHeld ? {} : { plain: true }) });"));
  // (the same ONE rewrite: no new ask, the two-asks cap unchanged)
  assert.equal((engine.match(/heldAsks\+\+/g) || []).length, 2);
  assert.ok(engine.includes("else if (heldAsks >= 2) console.error(`[film] held — "));
  // the regions takeHeld knows, ARRIVE and AGAIN last
  assert.ok(grammarSrc.includes('...(["ARRIVE", "AGAIN"] as const).map((r) => ({ rules: rules.filter((x) => x === r), at: o.faults.filter((f) => f.rule === r).flatMap((f) => f.shots) })),'));
});

/* ═══ THE INTERFACE THE PICTURE BUILDER WIRES ═══ */

test("the exports film-dialogue.server.ts calls — their shapes", () => {
  for (const f of [restyleScopeOn, heldOwnWords, reactSubjectOn, subjectFirst, soloOwnOn, arrivesIn, soloRunOwn, soloRunOf, soloRunPicture]) assert.equal(typeof f, "function");
  // (every switch reads the process when no env is given)
  const was = process.env.ACTED_SOLO_OWN;
  process.env.ACTED_SOLO_OWN = "off";
  try { assert.equal(soloOwnOn(), false); assert.deepEqual(soloRunOwn({ masterWords: "Raj holds the key.", moment: "Mei walks in." }), { gone: [], stands: false }); }
  finally { if (was === undefined) delete process.env.ACTED_SOLO_OWN; else process.env.ACTED_SOLO_OWN = was; }
});
