// The board's picture keeps the actor's cap, and shows shut what a later shot opens (Room Nine, 2026-12-20).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { hasHeadwear, headwearEditAsk, headwearFrom, withHeadwear } from "../app/lib/cast-headwear.ts";
import { namedAgain, shutEditAsk, shutTillOpened } from "../app/lib/place-state.ts";
import { wearOf } from "../app/lib/lean-scenes.ts";

const DANIEL_READ = "A man in his thirties with dark brown hair and a full beard, wearing a brown and green plaid shirt over a grey t-shirt";

test("headwear: named, asked for, said first in what they wear", () => {
  assert.equal(hasHeadwear("a man in his thirties, wearing a tan trucker cap"), true);
  assert.equal(hasHeadwear("a woman wearing a red beanie"), true);
  assert.equal(hasHeadwear("wearing a grey hoodie and a wool scarf"), false);
  assert.equal(hasHeadwear(DANIEL_READ), false);
  assert.equal(headwearFrom("no"), "");
  assert.equal(headwearFrom("No, nothing on the head."), "");
  assert.equal(headwearFrom("a plaid shirt"), "");
  assert.equal(headwearFrom("A tan trucker cap with a mesh back and a dark camouflage brim."), "A tan trucker cap with a mesh back and a dark camouflage brim");
  assert.equal(withHeadwear(DANIEL_READ, "A tan trucker cap with a mesh back"), "A man in his thirties with dark brown hair and a full beard, wearing a tan trucker cap with a mesh back, a brown and green plaid shirt over a grey t-shirt");
  assert.equal(withHeadwear("a woman in her twenties with long black hair", "a red beanie"), "a woman in her twenties with long black hair, wearing a red beanie");
  // (a look that already names something on the head is left as it is)
  assert.equal(withHeadwear("a man wearing a black cap and a coat", "a red beanie"), "a man wearing a black cap and a coat");
  assert.equal(withHeadwear(DANIEL_READ, ""), DANIEL_READ);
});

test("the kept picture's cap edit: the one in their photo, where they stand — nothing for a bare head", () => {
  const capped = withHeadwear(DANIEL_READ, "a dark olive trucker cap");
  assert.equal(headwearEditAsk({ look: capped, side: "left" }), "Keep picture 1 exactly: the same people in the same places, with the same faces, hair, clothes and poses; the same room, furniture, light and colours; the same camera position and lens. Change only this: the cap worn by the man on the left is exactly the cap in picture 2 — the same colours, the same front patch, the same brim. Change nothing else.");
  assert.match(headwearEditAsk({ look: "A woman in her twenties with long black hair, wearing a red beanie and a grey coat", side: "" }), /Change only this: the beanie worn by the woman is exactly the beanie in picture 2 — the same shape, colours and markings\./);
  assert.equal(headwearEditAsk({ look: DANIEL_READ, side: "left" }), "");
  const eng = fs.readFileSync(new URL("../app/lib/film-dialogue.server.ts", import.meta.url), "utf8");
  assert.ok(eng.includes("    if (url) url = (await capEdit(url, locKey, [[spkA, aOnLeft ? \"left\" : \"right\"], [spkB, aOnLeft ? \"right\" : \"left\"]])) || url;\n    masters[locKey] = { url, aOnLeft,"), "the two's place, after the door");
  assert.ok(eng.includes("    kept = (await capEdit(kept, locKey, [[who, \"\"]])) || kept;\n    soloMasters[locKey] = { url: kept, who };"), "the one-person place");
});

test("the cap survives the film's clothes line (wearOf cuts at 100 characters)", () => {
  const w = wearOf(withHeadwear(DANIEL_READ, "a tan trucker cap with a mesh back and a dark camouflage brim"));
  assert.match(w, /^wearing a tan trucker cap with a mesh back and a dark camouflage brim/);
});

test("a sentence that opens on It is about the opening named before it", () => {
  assert.equal(namedAgain("Close on the bathroom door. It slowly swings open by itself into total darkness."), "Close on the bathroom door. The bathroom door slowly swings open by itself into total darkness.");
  assert.equal(namedAgain("Wide: they sit. It is quiet."), "Wide: they sit. It is quiet.");
});

test("a door a later shot opens is shut in the place's first picture", () => {
  const scenes = JSON.parse(fs.readFileSync(new URL("./fixtures/room-nine-script.json", import.meta.url), "utf8")).scenes;
  assert.equal(shutTillOpened(scenes, 0), "The bathroom door is shut in this picture.");
  assert.equal(shutTillOpened([{ visual: "Wide: they sit." }, { visual: "The front door bursts open." }], 0), "The front door is shut in this picture.");
  assert.equal(shutTillOpened([{ visual: "Wide: they sit." }, { visual: "Close on the closet. The closet door creaks open." }], 0), "The closet door is shut in this picture.");
  // (opened in the picture's own shot: its words govern)
  assert.equal(shutTillOpened([{ visual: "MEI opens the front door." }, { visual: "Wide: they talk." }], 0), "");
  // (another place's door is not this place's)
  assert.equal(shutTillOpened([{ visual: "Wide: they sit." }, { visual: "The front door bursts open." }], 0, (j) => j === 0), "");
  // (slammed shut first, so it was open when the film came: nothing to say)
  assert.equal(shutTillOpened([{ visual: "Wide: they sit." }, { visual: "She slams the door shut." }, { visual: "The door bursts open." }], 0), "");
  assert.equal(shutTillOpened([{ visual: "Wide: they sit." }, { visual: "Nothing happens." }], 0), "");
});

test("the kept picture's one edit: only what a later shot opens, shut — and wired where a place's picture is kept", () => {
  const ask = shutEditAsk("The bathroom door is shut in this picture.");
  assert.match(ask, /^Keep picture 1 exactly: the same people in the same places/);
  assert.match(ask, /Change only this: the bathroom door is shut — closed in its frame/);
  assert.match(ask, /Change nothing else\.$/);
  assert.equal(shutEditAsk(""), "");
  const eng = fs.readFileSync(new URL("../app/lib/film-dialogue.server.ts", import.meta.url), "utf8");
  const at = (x: string): number => eng.indexOf(x);
  const door2 = at("    if (url) url = (await shutEdit(url, locKey)) || url;\n");
  assert.ok(door2 > 0 && door2 < at("    masters[locKey] = { url, aOnLeft,"), "the two's place");
  const door1 = at("    kept = (await shutEdit(kept, locKey)) || kept;\n");
  assert.ok(door1 > 0 && door1 < at("    soloMasters[locKey] = { url: kept, who };"), "the one-person place");
  assert.ok(eng.includes("if (!shutNow || !picAbs || process.env.ACTED_SHUT_EDIT === \"off\") return \"\";"), "nothing to shut, or off: as drawn");
});
