import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applySceneEdit, debriefOf, editSceneBrief, parseSceneEdit } from "../app/lib/scene-edit.ts";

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
