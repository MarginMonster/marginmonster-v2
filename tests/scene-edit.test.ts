import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { SCENE_EDIT_MAX_SHOTS, SCENE_EDIT_WHAT_MAX, applySceneEdit, debriefOf, editSceneBrief, keptShot, parseSceneEdit } from "../app/lib/scene-edit.ts";

const scenes = [
  { where: "the living room", visual: "Daniel hangs an ornament while Mei untangles lights.", caption: "Mei: Star's in the basement." },
  { where: "the living room", visual: "Daniel sets the box down.", caption: "Daniel: I'll go." },
  { where: "the basement", visual: "Daniel searches the bins, breath fogging.", caption: "Mei: Blue bin, by the bike." },
  { where: "the basement", visual: "A red ornament rolls to Daniel's boot.", caption: "" },
];
const cast = ["Daniel", "MEI", "Lullaby"];

test("the debrief spells a scene out: who is seen, who is only heard, where, what happens, what is said", () => {
  const d = debriefOf(scenes, 1, cast)!;
  assert.deepEqual(d.inScene, ["Daniel"]);
  assert.deepEqual(d.heard, ["MEI"]);
  assert.equal(d.where, "the basement");
  assert.deepEqual(d.happens, ["Daniel searches the bins, breath fogging.", "A red ornament rolls to Daniel's boot."]);
  assert.deepEqual(d.lines, [{ who: "Mei", line: "Blue bin, by the bike." }]);
  assert.deepEqual(debriefOf(scenes, 0, cast)!.inScene, ["Daniel", "MEI"]);
  assert.equal(debriefOf(scenes, 5, cast), null);
});

test("the writer is told the member's change: who is in it (and who is not), where, what happens", () => {
  const b = editSceneBrief({ scenes, placeIndex: 1, edit: { people: ["Daniel", "Lullaby"], where: "the basement corner", what: "Lullaby steps out of the dark." }, cast });
  assert.ok(b.includes("<<< THE SCENE TO WRITE AGAIN") && b.includes("WHO IS IN IT: Daniel, Lullaby") && b.includes("MEI is NOT in it"));
  assert.ok(b.includes("WHERE: the basement corner.") && b.includes("Lullaby steps out of the dark."));
});

test("a one-place 1:00 film (one scene of 17 shots) can be rewritten; past the cap it cannot", () => {
  const many = (n: number) => ({ shots: Array.from({ length: n }, (_, i) => ({ visual: `Shot ${i + 1}: Daniel waits.`, speaker: "", line: "" })) });
  assert.equal(parseSceneEdit(many(17), cast)!.length, 17);
  assert.equal(parseSceneEdit(many(SCENE_EDIT_MAX_SHOTS), cast)!.length, SCENE_EDIT_MAX_SHOTS);
  assert.equal(parseSceneEdit(many(SCENE_EDIT_MAX_SHOTS + 1), cast), null);
});

test("a change at the end of a long scene (17 shots, ~2,500 characters) reaches the writer", () => {
  const lines = Array.from({ length: 17 }, (_, i) => `Medium: shot ${i + 1}, DANIEL waits by the bed in the hospital ward, the curtain still pulled shut beside him.`);
  lines[16] = "Wide: DANIEL grips the bed rail, staring across the room.";
  const what = lines.join("\n");
  assert.ok(what.length > 1200 && what.length < SCENE_EDIT_WHAT_MAX);
  const b = editSceneBrief({ scenes, placeIndex: 1, edit: { people: ["Daniel"], where: "", what }, cast });
  assert.ok(b.includes("DANIEL grips the bed rail, staring across the room."), "the last shot's change is in the brief");
  const box = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "app", "components", "film", "SceneDebrief.tsx"), "utf8");
  assert.ok(box.includes(`value={what} maxLength={${SCENE_EDIT_WHAT_MAX}}`), "the box takes as much as the writer reads");
});

test("what comes back is checked, and only the one scene is replaced", () => {
  assert.equal(parseSceneEdit({ shots: [{ visual: "x", speaker: "Nobody", line: "hi" }] }, cast), null, "a line by someone not in the cast");
  assert.equal(parseSceneEdit({ shots: [] }, cast), null);
  const shots = parseSceneEdit({ shots: [{ visual: "Daniel kneels.", speaker: "daniel", line: "Cold." }, { visual: "Lullaby steps out.", speaker: "", line: "" }] }, cast)!;
  assert.deepEqual(shots, [{ visual: "Daniel kneels.", caption: "Daniel: Cold." }, { visual: "Lullaby steps out.", caption: "" }]);
  const next = applySceneEdit(scenes, 1, shots, "the basement corner");
  assert.equal(next.length, 4);
  assert.deepEqual(next.slice(0, 2), scenes.slice(0, 2));
  assert.equal(next[2].where, "the basement corner");
  assert.equal(next[3].visual, "Lullaby steps out.");
});

test("the board shows it under each scene's picture, and the page wires the edit", () => {
  const board = readFileSync(new URL("../app/components/film/SceneBoard.tsx", import.meta.url), "utf8");
  const page = readFileSync(new URL("../app/routes/web.film.tsx", import.meta.url), "utf8");
  assert.ok(board.includes("<SceneDebrief debrief={props.debriefs[li]!}"));
  assert.ok(page.includes('intent === "editFilmScene"') && page.includes("applySceneEdit(ss, placeIndex, shots, where)"));
});

test("a rewritten scene keeps how its kept lines are said and how long its kept shots run — a new shot takes neither", () => {
  // ("Top Floor, Late", 12-19: one sound added to one shot came back with every delivery wiped and every shot 4 s)
  const W = "Garage top floor: concrete floor, parked cars";
  const before = [
    { where: W, visual: "Wide: DANIEL and MEI walk toward the camera between parked cars.", caption: "DANIEL: Quiet up here, huh.", tone: "tired, half joking", secs: 4 },
    { where: W, visual: "Close on MEI's face, listening, eyes wide.", caption: "MEI: Wait... is someone crying?", tone: "whispered, uneasy", secs: 4 },
    { where: W, visual: "Wide: MOURNING MARY stands alone at the far end of the row of parked cars, beside the last car, still, long black hair, torn dress.", caption: "", secs: 3 },
    { where: W, visual: "Close on DANIEL's hand, shaking, car keys slip and fall to the concrete floor.", caption: "", secs: 3 },
  ];
  const back = [
    { visual: "Wide: DANIEL and MEI walk toward the camera, passing between parked cars.", caption: "Daniel: Quiet up here, huh." },
    { visual: "Close on MEI's face, listening, eyes wide.", caption: "MEI: Wait... is someone crying?" },
    { visual: "Wide: DANIEL and MEI stand still while faint crying echoes from somewhere down the row.", caption: "" },
    { visual: "Wide: MOURNING MARY stands alone at the far end of the row of parked cars, beside the last car, perfectly still, long black hair, torn dress.", caption: "" },
    { visual: "Close on DANIEL's hand, shaking, as the car keys slip from his fingers and fall to the concrete floor.", caption: "" },
  ];
  const next = applySceneEdit(before, 0, back, W) as Array<{ tone?: string; secs?: number; visual: string }>;
  assert.equal(next.length, 5);
  assert.equal(next[0].tone, "tired, half joking"); assert.equal(next[0].secs, 4);
  assert.equal(next[1].tone, "whispered, uneasy"); assert.equal(next[1].secs, 4);
  assert.equal(next[2].tone, undefined, "a new shot has no delivery"); assert.equal(next[2].secs, undefined, "…and no seconds copied from the first shot");
  assert.equal(next[3].secs, 3, "the same picture keeps its 3 s"); assert.equal(next[3].tone, undefined);
  assert.equal(next[4].secs, 3);
  // (a line that changed past recognition keeps nothing; one old shot is never kept twice)
  assert.equal(keptShot(before, { visual: "x", caption: "MEI: Run. Now." }, new Set()), -1);
  assert.equal(keptShot(before, { visual: "Close on MEI's face, listening, eyes wide.", caption: "MEI: Wait... is someone crying?" }, new Set([1])), -1);
  assert.equal(keptShot(before, { visual: "y", caption: "DANIEL: Wait... is someone crying?" }, new Set()), -1, "another speaker's line is not theirs");
});
