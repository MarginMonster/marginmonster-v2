/* The character creator's 2026-12-12 round (the owner: "build all the fixes"): today's looks, Register under the picture
 * (one voice row; He/She from the words), "Start a new one", a new character when every word is replaced, and the
 * small things (the frame fits the picture, the cat steps aside, a creepier name hint, "about a minute"). */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { genderFromWords, wordsReplaced } from "../app/lib/character-prompts.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const cf = read("app", "components", "CharacterForge.tsx");

test("He or She from the description's own words — a woman is never defaulted to He", () => {
  assert.equal(genderFromWords("Demonic woman human body with a mouth too large to be human"), "f");
  assert.equal(genderFromWords("tall, pale, she never blinks"), "f");
  assert.equal(genderFromWords("an old witch with a crooked back"), "f");
  assert.equal(genderFromWords("a lanky man in a grey coat; his wife waits"), "m", "the first one said wins");
  assert.equal(genderFromWords("a round orange fox cub"), null, "the words say neither");
  assert.equal(genderFromWords("a shepherd with a hat"), null, "'she' inside a word is not she");
  // the dialog: on each look, unless the maker chose themselves, and that kind's default voice
  assert.ok(cf.includes("if (!seed && !voiceSet) {\n      const g = genderFromWords(desc) || \"m\";\n      setGender(g); setVoice(voiceFor(p.kind, g));"));
});

test("every word replaced is a new character — a few words are still a change", () => {
  assert.equal(wordsReplaced("a gaunt old man with sunken eyes and a long grey coat", "a chubby cheerful baker girl in a flour-dusted apron and pink sneakers"), true);
  assert.equal(wordsReplaced("a gaunt old man with sunken eyes and a long grey coat", "red hat"), false, "a few words say what changes");
  assert.equal(wordsReplaced("a gaunt old man with sunken eyes and a long grey coat", "a gaunt old man with sunken eyes and a long red coat and a hat"), false);
  assert.equal(wordsReplaced("", "a chubby cheerful baker girl in a flour-dusted apron"), false, "a look from a picture alone is edited");
  const api = read("app", "routes", "api.character.tsx");
  assert.ok(api.includes("const edit = editRec && editRec.kind === kind && !wordsReplaced(editRec.desc, desc) ? { file: editOf, desc: editRec.desc } : undefined;"));
});

test("TODAY'S LOOKS: this sitting's and earlier today's, a row to tap one back — the kind and the words come with it", () => {
  const pv = read("app", "lib", "character-preview.server.ts");
  assert.ok(pv.includes(".filter(([file, r]) => !r.src && r.at > since && ownsUpload(shopId, file))"), "drawn looks of the last 24 hours, still on the disk — not adopted portraits");
  assert.ok(read("app", "routes", "api.character.tsx").includes("looks: pv.todaysLooks(shop.id).map(({ file, refFile, kind, desc }) => ({ file, refFile, kind, desc })),"));
  assert.ok(cf.includes("if (!seed) addLooks([{ file: p.file, refFile: p.refFile, kind: p.kind, desc: desc.trim()"), "each new look joins the row");
  assert.ok(cf.includes("const looksRow = !seed && looks.length > 1 ? ("), "shown once there are two to choose between");
  assert.ok(cf.includes("setPreview({ file: l.file, refFile: l.refFile, ...(l.from ? { from: l.from } : {}) });"), "tapped: it is the current look again");
  assert.ok(cf.includes("if (l.kind !== kind) { setKind(l.kind); setVoice(voiceFor(l.kind, gender)); }\n    setDesc(l.desc);"));
  assert.equal(cf.split("{looksRow}").length - 1, 2, "under the picture, and on the describe step after 'Start a new one'");
  assert.match(cf, /\.cf-look\{flex:0 0 auto;width:44px;height:58px;/, "a 44 px tap");
});

test("REGISTER UNDER THE PICTURE: Name, ONE voice row with Change, then Register — the list folded away", () => {
  const right = cf.slice(cf.indexOf('<label className="cf-lbl" htmlFor="cf-name">'), cf.indexOf("{t(\"Register this character\")}"));
  assert.ok(right.indexOf('className="cf-voice"') > 0 && right.indexOf('className="cf-voice"') < right.indexOf("{voiceOpen ? ("), "the one row first");
  assert.ok(right.includes("{voiceOpen ? (\n                    <div className=\"cf-voice-more\">"), "He/She, the voices and the vibe only after Change");
  assert.ok(right.includes("{voiceOpen ? t(\"Done\") : t(\"Change\")}"));
  assert.match(cf, /\.cf-voice-ch\{flex:0 0 auto;min-height:44px;/);
  assert.match(cf, /\.cf-voice-play\{flex:0 0 auto;width:44px;height:44px;/);
});

test("the small things: the frame fits the picture, the cat steps aside, a creature's name hint, about a minute", () => {
  assert.match(cf, /\.cf-prev\{display:table;margin:0 auto;[^}]*\}\n\.cf-prev img\{display:block;width:auto;height:auto;max-width:100%;/, "no grey bars either side");
  assert.ok(!/\.cf-prev img\{[^}]*object-fit:contain/.test(cf));
  assert.ok(cf.includes("document.body.classList.add(\"cf-on\");") && cf.includes("body.cf-on .mm-fab{display:none;}"));
  assert.ok(cf.includes("kind === \"monster\" ? t(\"e.g. The Pale Lady, Old Crawley\")"));
  assert.ok(cf.includes("t(\"Drawing them — about a minute…\")") && !cf.includes("half a minute"));
});
