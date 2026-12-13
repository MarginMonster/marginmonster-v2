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
  assert.match(dir, /"says": NONE, one or two short lines/);
  assert.match(dir, /a parent at a birthday is warm and ordinary \("okay, ready\? blow!"\)/);
  assert.match(dir, /never a fresh start each moment/);
  assert.match(src("../app/lib/footage-film.ts"), /says: \{ type: "array", minItems: 0, maxItems: 2,/);
});

test("ONE voice for the one filming, the whole film through — steady, theirs (a woman's for a woman)", () => {
  assert.ok(FILM_VOICE_MAN.stability >= 0.5 && FILM_VOICE_MAN.style <= 0.4, "steady enough to stay one person");
  assert.ok(TAKE_ACTED.stability < FILM_VOICE_MAN.stability, "a single scare keeps its big performance");
  assert.equal(FILM_VOICE_WOMAN.stability, FILM_VOICE_MAN.stability);
  assert.ok(filmerIsWoman("mum, a woman in her thirties") && filmerIsWoman("the older sister") && !filmerIsWoman(DAD) && !filmerIsWoman(""));
  const srv = src("../app/lib/footage-film.server.ts");
  assert.match(srv, /voice: filmerIsWoman\(film\.filmer\) \? FILM_VOICE_WOMAN : FILM_VOICE_MAN,/);
  const ts = src("../app/lib/take.server.ts");
  assert.match(ts, /const voiced = await voiceTake\(rawName, take, trimmed, opts\.voice\);/);
  assert.match(ts, /const a = v \|\| TAKE_ACTED;/);
});

const take = (beats: [string, string, string], seconds = 6): Take & { title: string } => ({
  title: "3", who: "he", still: "", opens: "", first: "", finds: "", beats, says: ["", ""], asks: "found", sound: "clapping, kids laughing", seconds,
});
const glimpse = take(["the family keeps clapping; behind them his head and one shoulder lean out past the hallway door frame", "he watches the table for a moment", "he pulls back out of sight into the dark hallway"]);

test("a figure ARRIVES AND LEAVES BY MOVING, on a clock; nobody notices unless the idea says who", () => {
  const p = carriedPrompt(glimpse, "camcorder", TAKE_REF.replicate, { asIs: "The kids round the cake, candles out.", seen: true });
  assert.ok(p.includes(NOBODY_NOTICES));
  assert.match(p, /At first he is NOT in the picture: the doorway or edge he comes from is plainly EMPTY\./);
  assert.match(p, /At about 2 seconds he comes in BY MOVING — leans out from behind the door frame or edge, or steps out of the dark, a quick real body movement — and by about 3\.5 seconds pulls back the same way and is gone; then the doorway is plainly empty to the end\./);
  assert.ok(p.includes(`He ${ARRIVES_MOVING}`));
  assert.ok(p.includes(NOTHING_APPEARS));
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
  assert.match(p, /It starts on the first frame, everyone already in place, and stays on it\./);
  assert.match(ONE_RECORDING, /THE FIRST MOMENT OPENS WITH THE SCENE ALREADY AS IT IS/);
  assert.match(ONE_RECORDING, /never an empty room that fills/);
  assert.match(ONE_RECORDING, /arrives only by being carried or walking in from a real edge of the frame/);
  const srv = src("../app/lib/footage-film.server.ts");
  assert.match(srv, /if \(!from && heldOpening\(i, d\)\) opens = "-";/);
  assert.match(srv, /const heldOpening = \(i: number, d: DirectedMoment\): boolean => carrying && i === live\(\)\[0\] && live\(\)\.length > 1 && d\.cam === "hand" && !\(d\.seen && !!film\.thing\);/);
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
