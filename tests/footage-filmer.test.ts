/* THE ONE FILMING, WHO NOTICES, AND HOW A FIGURE COMES AND GOES (2026-12-13, the owner on the Howl birthday film):
 *  - "the narrator is fucked": every line was its own ElevenLabs call at stability 0.2, style 0.85 — 134 Hz on one
 *    line, 222 Hz on the next, a different man each time; and the one filming said "did something just move back
 *    there?" in a film where nobody notices anything.
 *  - "It is made out that the dad is recording, but he is also in frame."
 *  - "The initial view has the table bare, then the cake spawns in and everyone walks in."
 *  - "He kind of spawned in and spawned out."
 *  - "They also all look at the creature, when in reality it should be just ominous."
 *  - and a man in a white shirt stood in the doorway of a moment where nothing is seen; the candles came back lit. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ONE_RECORDING, cleanFootageOutline, filmerIsWoman, filmerOut, footageDirectionBrief, footageOutlineBrief, footageOutlineSchema, footageScenePrompt, parseFootageOutline, type FootageOutline } from "../app/lib/footage-film.ts";
import { ARRIVES_MOVING, FILM_VOICE_MAN, FILM_VOICE_WOMAN, NOBODY_NOTICES, NOBODY_THERE, NOTHING_APPEARS, TAKE_ACTED, TAKE_PROMPT_MAX, TAKE_REF, carriedPrompt, someoneNotices, type Take } from "../app/lib/take.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const DAD = "dad, a man in his forties";

test("WHO IS FILMING is never in the picture: a filmer 'dad' never yields a father in the place or the scene", () => {
  const place = "A small kitchen at night under one ceiling lamp. Mum and dad stand behind the table, clapping. A father in a blue shirt grins at the kids. Three kids in party hats sit round the cake.";
  const out = filmerOut(place, DAD);
  assert.doesNotMatch(out, /\b(?:dad|father|daddy|husband)\b/i);
  assert.match(out, /Mum stand behind the table/);
  assert.match(out, /Three kids in party hats sit round the cake/);
  assert.match(out, /A small kitchen at night/);
  // every relation the dad is known by; and the mum, when she films
  assert.doesNotMatch(filmerOut("Her husband and the kids lean in. Daddy laughs.", DAD), /husband|daddy/i);
  assert.doesNotMatch(filmerOut("The kids and their mother clap; grandpa watches.", "mum, a woman in her thirties"), /mother/i);
  // a filmer with no kin word leaves the words alone
  assert.equal(filmerOut(place, "a woman in her thirties"), place);
  const o = { kind: "scare" as const, camera: "camcorder" as const, aspect: "16:9" as const, place, thing: "", filmer: DAD };
  const p = footageScenePrompt(o, { still: "Dad stands at the head of the table, the kids round the cake, candles lit.", seen: false }, 0);
  assert.doesNotMatch(p.replace(/The one filming — dad, a man in his forties — is behind the camera/, ""), /\b(?:dad|father|daddy|husband)\b/i);
  assert.match(p, /The one filming — dad, a man in his forties — is behind the camera and is NOT in the picture\./);
});

test("the outline names who films and who notices; both kept, and told to every writer", () => {
  const sch = footageOutlineSchema(3).schema as { required: string[]; properties: Record<string, unknown> };
  assert.ok(sch.required.includes("filmer") && sch.required.includes("noticed"));
  const brief = footageOutlineBrief("A birthday party filmed on a camcorder; something watches from the hall.", "camcorder", 3);
  assert.match(brief, /THE ONE FILMING is ONE specific person — "filmer"/);
  assert.match(brief, /if dad films the party, there is no father at the table/);
  assert.match(brief, /WHO NOTICES — "noticed": "" when nobody in the picture notices the thing/);
  assert.match(brief, /"filmer": who is filming, a few words, "noticed": who notices the thing and how, or ""/);
  const raw = { title: "Candles", kind: "scare", place: "A family kitchen at night with a birthday cake.", thing: "a tall furred figure", filmer: DAD, noticed: "nobody", moments: [{ when: "12:20 AM", line: "The kids blow out the candles.", seconds: 8 }, { when: "12:20 AM", line: "Something leans out of the hallway.", seconds: 8 }] };
  const o = parseFootageOutline(raw, "camcorder", "16:9", 2) as FootageOutline;
  assert.equal(o.filmer, DAD);
  assert.equal(o.noticed, undefined, "'nobody' is nobody");
  const back = cleanFootageOutline(JSON.stringify({ ...o, noticed: "the youngest girl, in moment 2 — she goes quiet and stares" })) as FootageOutline;
  assert.equal(back.filmer, DAD);
  assert.match(back.noticed || "", /youngest girl/);
  // a house camera has nobody filming
  assert.equal((cleanFootageOutline(JSON.stringify({ ...o, camera: "house" })) as FootageOutline).filmer, undefined);
  const dir = footageDirectionBrief(o);
  assert.match(dir, /THE ONE FILMING: dad, a man in his forties — behind the camera and NEVER in the picture/);
  assert.match(dir, /WHO NOTICES THE THING: NOBODY\. Nobody in the picture looks toward it/);
  assert.match(dir, /the one filming does not notice it either: no line is about it/);
  assert.match(footageDirectionBrief(back), /WHO NOTICES THE THING: the youngest girl/);
  // what the one filming says: sounds like the scene, says little, runs on, never about the thing unseen by them
  assert.match(dir, /"says": NONE \(\[\]\) unless THE IDEA gives them words or says they speak/);
  assert.match(dir, /warm and ordinary \("okay, ready\? blow!"\)/);
  // (2026-12-13: no longer "one or two lines that run on" — ONE line at most, and only when the idea gives words)
  assert.match(src("../app/lib/footage-film.ts"), /says: \{ type: "array", minItems: 0, maxItems: 1,/);
});

test("ONE voice for the one filming, the whole film through — steady, theirs (a woman's for a woman)", () => {
  assert.ok(FILM_VOICE_MAN.stability >= 0.5 && FILM_VOICE_MAN.style <= 0.4, "steady enough to stay one person");
  assert.ok(TAKE_ACTED.stability >= 0.5 && TAKE_ACTED.style <= 0.2, "a single scare is an ordinary person too (2026-12-13)");
  assert.equal(FILM_VOICE_WOMAN.stability, FILM_VOICE_MAN.stability);
  assert.ok(filmerIsWoman("mum, a woman in her thirties") && filmerIsWoman("the older sister") && !filmerIsWoman(DAD) && !filmerIsWoman(""));
  const srv = src("../app/lib/footage-film.server.ts");
  assert.match(srv, /voice: filmerIsWoman\(film\.filmer\) \? FILM_VOICE_WOMAN : FILM_VOICE_MAN,/);
  const ts = src("../app/lib/take.server.ts");
  assert.match(ts, /const voiced = await voiceTake\(rawName, take, trimmed, opts\.voice, /);
  assert.match(ts, /const a = v \|\| TAKE_ACTED;/);
});

const take = (beats: [string, string, string], seconds = 6): Take & { title: string } => ({
  title: "3", who: "he", still: "", opens: "", first: "", finds: "", beats, says: ["", ""], asks: "found", sound: "clapping, kids laughing", seconds,
});
const glimpse = take(["the family keeps clapping; behind them his head and one shoulder lean out past the hallway door frame", "he watches the table for a moment", "he pulls back out of sight into the dark hallway"]);

test("a figure ARRIVES AND LEAVES BY MOVING, on a clock; nobody notices unless the idea says who", () => {
  const p = carriedPrompt(glimpse, "camcorder", TAKE_REF.replicate, { asIs: "The kids round the cake, candles out.", seen: true });
  assert.ok(p.includes(NOBODY_NOTICES));
  assert.match(p, /At first, until about 2 seconds, he is NOT in the picture: the doorway or edge he comes from is plainly EMPTY\./);
  assert.match(p, /At about 2 seconds ONLY HIS HEAD AND ONE SHOULDER lean out past the edge of the door frame or whatever hides them, at the height his own head would be — the rest of him stays behind the wall, never seen, never a step into the doorway — and by about 3\.5 seconds he pulls back the same way and is gone; the doorway is plainly empty again to the end\./);
  assert.match(p, /His mouth stays closed, his face still and neutral\./);
  assert.ok(p.includes(`He ${ARRIVES_MOVING}`));
  // (NOTHING_APPEARS is the first rule to give way to the beats — the figure's own ARRIVES_MOVING says it: footage-take-action.test.ts)
  assert.ok(p.includes(NOTHING_APPEARS) || p.includes("he watches the table for a moment"));
  assert.match(p, /looks exactly as in <<<image_1>>> \(who, never the place\)/);
  // a longer take: the clock moves with it
  assert.match(carriedPrompt(take(glimpse.beats, 10), "phone", TAKE_REF.fal, { asIs: "x", seen: true }), /At about 4 seconds .* by about 5\.5 seconds/);
  // someone notices: only them, a real reaction, the others react to THEM
  const n = carriedPrompt(glimpse, "camcorder", TAKE_REF.replicate, { asIs: "x", seen: true, noticed: "the youngest girl, at about 3 seconds" });
  assert.ok(n.includes(someoneNotices("the youngest girl, at about 3 seconds")) && !n.includes(NOBODY_NOTICES));
  assert.match(n, /the others react to THAT person, not in unison; nobody turns to look and then carries on as if nothing happened/);
});

test("a moment where nothing is seen: nobody in any doorway, and no figure is described at all", () => {
  const p = carriedPrompt(take(["the kids keep clapping", "mum cuts the cake", "the kids laugh"]), "camcorder", TAKE_REF.replicate, { asIs: "The kids round the cake.", seen: false });
  assert.ok(p.includes(NOBODY_THERE));
  assert.doesNotMatch(p, /looks exactly as in|comes in BY MOVING/);
  assert.match(NOBODY_THERE, /every doorway, window and dark place stays EMPTY and dark/);
});

test("the first moment of a held film starts ON its scene, everyone in place — and the writers are told so", () => {
  const p = carriedPrompt(take(["the kids lean in", "the birthday boy blows", "everyone claps"]), "camcorder", TAKE_REF.replicate, { asIs: "The kids at the table, the cake lit.", seen: false, opening: true });
  assert.match(p, /It starts on the first frame, everyone in place: The kids at the table, the cake lit\./); // (the lean one-take direction — footage-take-action.test.ts)
  assert.match(ONE_RECORDING, /THE FIRST MOMENT OPENS WITH THE SCENE ALREADY AS IT IS/);
  assert.match(ONE_RECORDING, /never an empty room that fills/);
  assert.match(ONE_RECORDING, /arrives only by being carried or walking in from a real edge of the frame/);
  const srv = src("../app/lib/footage-film.server.ts");
  assert.match(srv, /if \(!from && heldOpening\(i, d\)\) opens = "-";/);
  assert.match(srv, /const heldOpening = \(i: number, d: DirectedMoment\): boolean => carrying && i === live\(\)\[0\] && d\.cam === "hand" && \(live\(\)\.length > 1 \? !\(d\.seen && !!film\.thing\) : FOOTAGE_ONE_TAKE\);/);
});

test("a carried moment is NOT redrawn: its reference is the thing's portrait when it is seen, else the very frame it goes on from", () => {
  const srv = src("../app/lib/footage-film.server.ts");
  assert.match(srv, /if \(from\) await save\(i, \{ ckStill: \(d\.seen && !!film\.thing && givenThing\) \|\| from \}\);/);
  assert.doesNotMatch(srv, /if \(from\) await drawScene\(i, thing \? \[from, thing\] : \[from\], true\);/);
  assert.match(srv, /seen: d\.seen && !!film\.thing, noticed: film\.noticed/);
});

test("a held take always keeps its rules: long words give way, never the end of the direction", () => {
  const long = "the family keeps clapping and singing round the big birthday cake while the youngest boy bounces in his chair and the older girl straightens her party hat and grandma leans in to see, everyone laughing, the ceiling lamp swaying a little above them all";
  const p = carriedPrompt(take([`${long}; behind them his head leans out past the hallway door frame`, long, long]), "camcorder", TAKE_REF.replicate, { asIs: `${long}. ${long}`, seen: true });
  assert.ok(p.length <= TAKE_PROMPT_MAX);
  assert.match(p, /No voice at all\. No music\.$/);
  assert.ok(p.includes(NOBODY_NOTICES) && p.includes(ARRIVES_MOVING));
});

test("A GLIMPSE is only a head past the edge, its face closed unless the idea says, the doorway empty until it comes — and it is the whole of the take (the Howl proofs: whole body in the doorway, snarling, four seconds)", async () => {
  const { isGlimpse } = await import("../app/lib/take.ts");
  assert.ok(isGlimpse(glimpse) && !isGlimpse({ beats: ["she stands at the end of the hall", "she does not move", "the light dims"] }));
  const p = carriedPrompt(take(glimpse.beats, 5), "camcorder", TAKE_REF.replicate, { asIs: "The kids round the cake, candles out.", seen: true });
  assert.match(p, /At first, until about 2 seconds, he is NOT in the picture: the doorway or edge he comes from is plainly EMPTY\./);
  assert.match(p, /At about 2 seconds ONLY HIS HEAD AND ONE SHOULDER .* by about 3\.5 seconds he pulls back/);
  // (2026-12-13, "Behind the Birthday Cake": a glimpse's beats are no longer dropped — the candles were never blown out because the words that said so were never sent; footage-take-action.test.ts)
  assert.match(p, /WHAT HAPPENS, in this same frame — and it really happens, on screen, in these 5 seconds: .* THEN: /);
  assert.ok(p.includes("he watches the table"), "the beats are sent whole");
  assert.ok(p.length <= TAKE_PROMPT_MAX && p.endsWith("No voice at all. No music."));
  // one second is a second
  assert.match(carriedPrompt(take(glimpse.beats, 3), "camcorder", TAKE_REF.replicate, { asIs: "x", seen: true }), /until about 1 second, he .* At about 1 second ONLY/);
  // the idea's own mouth is kept
  assert.doesNotMatch(carriedPrompt(take(["his head leans out past the door frame, teeth bared", "x", "he pulls back out of sight"], 5), "camcorder", TAKE_REF.replicate, { asIs: "x", seen: true }), /mouth stays closed/);
  // not a glimpse: no clock on the empty doorway, the beats as written
  const walk = carriedPrompt(take(["the family claps", "a tall shape stands at the end of the hall", "it does not move"], 8), "camcorder", TAKE_REF.replicate, { asIs: "x", seen: true });
  assert.match(walk, /At first he is NOT in the picture/);
  assert.match(walk, /THEN: A tall shape stands at the end of the hall\./i);
});

test("A ONE-BEAT IDEA WITH A CAST FIGURE: after its beat the scene carries on and the thing is not seen again (live, 2026-12-13: Howl cast, the last moment came back 'the werewolf stands fully in the hallway light')", async () => {
  const ff = await import("../app/lib/footage-film.ts");
  const IDEA = "A kid's birthday party filmed on a camcorder: the kids clap round the cake, and behind them a head leans out past the hallway door frame for a second, then snaps back out of sight. Nobody at the table notices.";
  const howl = { id: "howl", name: "Howl", look: "a huge werewolf standing upright, with shaggy dark-grey fur, glowing yellow eyes and bared fangs, wearing the torn remains of a red plaid shirt", pic: "/avatars/howl_0.jpg" };
  for (const cast of [howl, { ...howl, surprise: true as const }]) {
    const b = ff.footageOutlineBrief(IDEA, "camcorder", 3, undefined, null, false, undefined, cast);
    assert.ok(!b.includes("in the payoff at least"), "a cast figure is no longer owed the last moment");
    assert.match(b, /in the film where THE IDEA puts (?:it|them) and nowhere else — in an idea of one beat, in that beat only, never again after it\./);
    assert.ok(b.includes("AFTER ITS BEAT THE THING IS NOT SEEN AGAIN: every moment after it is the scene carrying on as before"));
  }
  assert.match(ff.FOOTAGE_BUILD, /its beat IS the payoff\./);
  // "another take" on a later moment is told it too
  const o = ff.cleanFootageOutline({ v: 1, camera: "camcorder", aspect: "16:9", kind: "scare", title: "TEST Candles", place: "A TEST kitchen with a birthday cake and a dark hallway doorway.", thing: howl.look, moments: [{ when: "9:02 PM", line: "the kids clap round the cake", seconds: 8 }, { when: "9:02 PM", line: "a head leans out past the door frame and snaps back", seconds: 6 }, { when: "9:02 PM", line: "the kids keep clapping", seconds: 8 }] })!;
  assert.ok(ff.footageMomentBrief(o, 2).includes(ff.AFTER_ONE_BEAT) && ff.footageMomentBrief(o, 1).includes(ff.AFTER_ONE_BEAT) && !ff.footageMomentBrief(o, 0).includes(ff.AFTER_ONE_BEAT));
  assert.match(ff.AFTER_ONE_BEAT, /the scene carrying on as before — the thing is NOT seen again/);
});
