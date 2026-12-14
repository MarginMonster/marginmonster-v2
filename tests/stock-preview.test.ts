/* THE NEXT STOCK CHARACTERS — six horror creatures and six legends, ADMIN-ONLY until one flag is flipped.
 *
 * The owner, 2026-12-12, asked for "mythical" stock cast (folklore figures nobody owns) and more stock
 * horror creatures. They live beside the six everyone has (stock-characters.ts → PREVIEW_STOCK_CHARACTERS),
 * NOT among them: every list a member sees is built from STOCK_CHARACTERS, so a member's cast is what it
 * was. What is pinned here: the roster, each one's files on our own disk, the gate both ways, and the
 * owner's note on the new horror faces ("scarier than a smile is either no mouth, or a mouth position
 * that's confusing like a circle mouth, or open too far jaw unhinged mouth").
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PREVIEW_STOCK_CHARACTERS, STOCK_CHARACTERS, STOCK_PREVIEW_PUBLIC, isPreviewStock, stockCharactersFor, styleId } from "../app/lib/stock-characters.ts";
import { characterVoice } from "../app/lib/character-voices.ts";
import { AVATAR_VOICES, isPersonalVoice } from "../app/lib/avatar-voice-catalog.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
type Entry = { cuts?: number; v?: number; spins?: Array<{ n: number; w: number; h: number; dir: number } | null> };
const kits = JSON.parse(read("app", "lib", "presenter-kits.json")) as Record<string, Entry>;
const people = (JSON.parse(read("app", "lib", "avatars-data.json")) as string[][]).map((a) => a[0]);

// The Lodger (the no-mouth ghost) was removed 2026-12-13 on the owner's word: "He is terrible, remove him entirely".
const HORROR = ["lullaby", "neighbour", "crook", "grey", "ash"];
const LEGENDS = ["santa", "bunny", "bigfoot", "mothman", "krampus", "count"];
const by = (id: string) => PREVIEW_STOCK_CHARACTERS.find((c) => c.id === id)!;
/** The turns that were built and MEASURED as not one full rotation (2026-12-12: the draw budget ran out before
 *  they could be rolled again). Recorded with "dir": 0, so nobody is shown them — the card stands on its cut-out.
 *  Roll one again (scripts/build-presenter-kits.ts --asis --respin <id>) and take it off this list. */
const NO_TURN_YET = ["grey", "ash"];

test("the roster: six horror creatures and six legends, beside the six everyone has — never among them", () => {
  assert.deepEqual(PREVIEW_STOCK_CHARACTERS.map((c) => c.id), [...HORROR, ...LEGENDS]);
  assert.deepEqual(STOCK_CHARACTERS.map((c) => c.id), ["pip", "coco", "dot", "howl", "mary", "keeper"], "a member's stock characters are the six they were");
  const taken = new Set([...people, ...STOCK_CHARACTERS.map((c) => c.id)]);
  for (const c of PREVIEW_STOCK_CHARACTERS) {
    assert.ok(!taken.has(c.id), `${c.id}: the id is already taken`);
    taken.add(c.id);
    assert.ok(c.name && c.vibe && c.desc.length > 60, `${c.id} has no name, vibe or look in words`);
    assert.ok((c.continuity || "").length > 40, `${c.id} has no continuity note`);
    assert.ok((c.voiceStyle || "").length > 20, `${c.id} has no voice described in words`);
  }
  // a horror creature is a monster (so the Horror hub's monster place offers it) and is no legend
  for (const id of HORROR) assert.ok(by(id).kind === "monster" && !by(id).legend, `${id} is a horror creature`);
  // a legend is TAGGED — its kind stays one the film engine already knows
  for (const id of LEGENDS) assert.ok(by(id).legend === true && (by(id).kind === "person" || by(id).kind === "monster"), `${id} is a legend`);
  assert.equal(STOCK_CHARACTERS.some((c) => c.legend), false);
  // Crook's movement note, as the owner gave it
  assert.equal(by("crook").moves, "jerks and snaps between poses");
});

test("the new horror faces: no mouth, a round mouth, a jaw hung too far — and no smile on any of the three", () => {
  assert.equal(PREVIEW_STOCK_CHARACTERS.some((c) => c.id === "lodger"), false, "The Lodger is gone for good");
  assert.match(by("grey").desc, /small, perfectly round open mouth/);
  assert.match(by("ash").desc, /jaw hanging open far too wide/);
  for (const id of ["grey", "ash"]) assert.doesNotMatch(by(id).desc, /smil|grin/i, `${id} must not smile`);
  // the two the owner had already approved keep their smiles
  assert.match(by("lullaby").desc, /smile is far too wide/);
  assert.match(by("neighbour").desc, /fixed smile/);
  // nothing a picture model refuses is asked for: no gore in anybody's look
  for (const c of PREVIEW_STOCK_CHARACTERS) assert.doesNotMatch(c.desc, /\b(?:blood|gore|gory|wounds?|guts|entrails|severed|rotting flesh)\b/i, `${c.id}: gore in the look`);
});

test("each has an EXISTING voice that fits: a performed character voice, or a stock catalogue voice", () => {
  for (const c of PREVIEW_STOCK_CHARACTERS) {
    const acted = characterVoice(c.voiceId);
    const stock = AVATAR_VOICES.find((v) => v.id === c.voiceId);
    assert.ok(acted || stock, `${c.id}: voice "${c.voiceId}" is not a voice the app has`);
    assert.equal(isPersonalVoice(c.voiceId), false, `${c.id}: "${c.voiceId}" would be treated as someone's cloned voice`);
    if (acted) {
      assert.equal(acted.style, c.voiceStyle, `${c.id}: the voice in words differs between the character and its voice`);
      // (Ash and Lullaby whisper in a woman's voice, Grey growls in a man's — never crossed)
      if (c.kind === "monster" && !c.legend) assert.equal(acted.gender, c.gender, `${c.id}: a ${c.gender} wears a ${acted.gender} voice`);
      assert.notEqual(c.kind, "person", `${c.id}: a person does not wear a performed character voice`);
    } else {
      assert.equal(stock?.gender, c.gender, `${c.id}: a ${c.gender} wears a ${stock?.gender} voice`);
    }
  }
});

test("each has a portrait and a cut-out on our own disk — and a full 3D turn, or none that is shown", () => {
  for (const c of PREVIEW_STOCK_CHARACTERS) {
    const portrait = path.join(root, "public", "avatars", `${c.id}_0.jpg`);
    assert.ok(fs.existsSync(portrait) && fs.statSync(portrait).size > 20_000, `${c.id}: public/avatars/${c.id}_0.jpg is missing`);
    const kit = kits[c.id];
    assert.ok((kit?.cuts || 0) >= 1, `${c.id} has no cut-out — run scripts/build-presenter-kits.ts --asis ${c.id}`);
    assert.ok(fs.existsSync(path.join(root, "public", "kits", c.id, "o0.webp")), `${c.id}: public/kits/${c.id}/o0.webp is missing`);
    const spin = kit?.spins?.[0];
    if (NO_TURN_YET.includes(c.id)) assert.ok(spin && spin.n > 0 && spin.dir === 0, `${c.id}: its turn is now a full one (or gone) — take it off NO_TURN_YET`);
    else assert.ok(spin && spin.n > 0 && (spin.dir === 1 || spin.dir === -1), `${c.id} has no 3D view that is one full turn — run scripts/build-presenter-kits.ts --asis --respin ${c.id}`);
    const frames = fs.readdirSync(path.join(root, "public", "kits", c.id)).filter((f) => /^s\d{2}\.webp$/.test(f));
    assert.equal(frames.length, spin?.n, `${c.id}: ${frames.length} frames on disk, the manifest says ${spin?.n}`);
  }
});

test("THE GATE, both ways: a member is handed the six they had; the admin account the seventeen", () => {
  assert.equal(STOCK_PREVIEW_PUBLIC, false, "the preview characters are admin-only until the owner says otherwise");
  // a member: the very same array, so nothing built from it can differ
  assert.equal(stockCharactersFor(false), STOCK_CHARACTERS);
  assert.equal(stockCharactersFor(false).some((c) => HORROR.includes(c.id) || LEGENDS.includes(c.id)), false);
  // the admin account: the six first, in their order, then the twelve
  assert.deepEqual(stockCharactersFor(true).map((c) => c.id), [...STOCK_CHARACTERS.map((c) => c.id), ...HORROR, ...LEGENDS]);
  // …and which ids are behind the gate (a style of one is too; nobody else's is)
  for (const id of [...HORROR, ...LEGENDS]) assert.equal(isPreviewStock(id), true, id);
  assert.equal(isPreviewStock(styleId("lullaby", "film")), true);
  for (const id of ["howl", "mary", "keeper", "pip", "mei", "", null, undefined, "cav_123"]) assert.equal(isPreviewStock(id), false, String(id));
});

test("the pages ask the gate: the cast page and the Movie Maker show them to the admin account alone", () => {
  const hub = read("app", "routes", "web.presenters.tsx");
  // the cast page: after the cast every member has, and only for the admin account (or once the flag is flipped)
  assert.ok(hub.includes("if (STOCK_PREVIEW_PUBLIC || previewFor(account.email)) stock.push(...PREVIEW_STOCK_CHARACTERS.map(asMember));"));
  assert.equal(hub.split("PREVIEW_STOCK_CHARACTERS.map(").length, 2, "the preview characters reach the cast page in ONE place");
  assert.ok(hub.includes("const characters = STOCK_CHARACTERS.map(asMember);"), "the cast a member sees is mixed from the six, as it was");
  // nobody else can act on one (star it, give it a voice): the action turns them away first
  assert.ok(hub.includes("if (isPreviewStock(avatarId) && !previewOpen) return gone();"));
  assert.ok(hub.includes("const previewOpen = (await import(\"../lib/admin.server\")).isAdminEmail(account.email);"));
  assert.ok(hub.includes("...stockCharactersFor(previewOpen)].some((a) => a.id === avatarId);"));
  // the Legends filter: a chip only when this viewer's cast has a legend, and it shows the tagged ones
  assert.ok(hub.includes("{ id: \"legend\", label: \"Legends\", n: cast.filter((c) => c.legend).length },"));
  assert.ok(hub.includes("show === \"legend\" ? c.legend : c.kind === show"));
  assert.ok(hub.includes("legend: !!a.legend,"));

  // the Movie Maker: its roster — where the Horror hub's monster place reads its monsters — asks the same gate
  const film = read("app", "routes", "web.film.tsx");
  assert.ok(film.includes("...stockCharactersFor(isAdminEmail(account.email)).map((a) => ({ id: a.id,"));
  assert.equal(film.includes("PREVIEW_STOCK_CHARACTERS"), false, "the Movie Maker never reads the preview list past the gate");
  assert.ok(film.includes("monsters={d.roster.filter((r) => r.kind === \"monster\").map(roomFace)}"), "the hub's monsters are the roster's");
  assert.ok(film.includes("const monsterRoster = monsterOn ? rosterFor(template).filter((r) => r.kind === \"monster\") : [];"));

  // every other page that lists the stock characters still lists the six
  for (const file of ["web.channels.tsx", "web.studio.tsx", "web._index.tsx", "web.archive.tsx"]) {
    const src = read("app", "routes", file);
    assert.equal(/PREVIEW_STOCK_CHARACTERS|stockCharactersFor/.test(src), false, `${file} must not show the preview characters`);
  }
  // …while a job that was handed one can still find it by id (generation resolves after the picker's gate)
  const avatars = read("app", "lib", "avatars.ts");
  assert.ok(avatars.includes("...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].map((a) => [a.id, a])"));
});
