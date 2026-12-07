import { test } from "node:test";
import assert from "node:assert/strict";
import { recastTargets, recastBody, canPlay, type SavedCall } from "../app/lib/film-recast.ts";

const body = (n: number, start?: string): Record<string, unknown> => ({
  multi_prompt: [{ prompt: "Set in the place shown in @Image1. @Element2 (a silver-haired man in his fifties, grey suit) walks in. @Element1 looks up.", duration: 4 }],
  duration: 4, image_urls: ["https://x/place.jpg"], ...(start ? { start_image_url: start } : {}),
  elements: Array.from({ length: n }, (_, k) => ({ frontal_image_url: `https://x/e${k}.jpg`, reference_image_urls: [], voice_id: `v${k}` })),
});
const calls: SavedCall[] = [
  { scene: 0, part: 0, people: [{ name: "OMAR", id: "omar" }], body: body(1) },
  { scene: 1, part: 0, people: [{ name: "OMAR", id: "omar" }, { name: "CLIENT", id: "cole" }], body: body(2) },
  { scene: 1, part: 1, people: [{ name: "MEI", id: "mei" }], body: body(1, "https://x/last.jpg") },
  { scene: 2, part: 0, people: [{ name: "MEI", id: "mei" }], body: body(1) },
];

test("a swap re-films every part of each scene the person is in — a later part starts on the old actor otherwise", () => {
  assert.deepEqual(recastTargets(calls, "client"), [1, 2]);
  assert.deepEqual(recastTargets(calls, "OMAR"), [0, 1, 2]);
  assert.deepEqual(recastTargets(calls, "OMAR", 0), [0], "one scene only");
  assert.deepEqual(recastTargets(calls, "OMAR", 2), [], "not in that scene");
});

test("the new request changes that one element and its description — the words, place and others stay", () => {
  const b = recastBody(calls[1], { name: "Client", newId: "raj", base: "https://app", look: "a man in his thirties" })!;
  const els = b.elements as Array<Record<string, unknown>>;
  assert.equal(els[0].frontal_image_url, "https://x/e0.jpg", "OMAR untouched");
  assert.match(String(els[1].frontal_image_url), /^https:\/\/app\/cast-elements\/raj\/front\.jpg/);
  assert.equal((els[1].reference_image_urls as string[]).length, 3);
  assert.equal(els[1].voice_id, undefined, "Kling's own voice for the new face");
  const p = String((b.multi_prompt as Array<{ prompt: string }>)[0].prompt);
  assert.ok(p.includes("@Element2 (a man in his thirties) walks in"));
  assert.ok(!p.includes("silver-haired"));
  assert.deepEqual(b.image_urls, ["https://x/place.jpg"]);
  assert.equal(calls[1].body!.elements && (calls[1].body!.elements as Array<Record<string, unknown>>)[1].frontal_image_url, "https://x/e1.jpg", "the saved request is not changed in place");
});

test("a later part starts on the NEW part before it; none, when there is none", () => {
  assert.equal(recastBody(calls[2], { name: "CLIENT", newId: "raj", base: "", startImage: "https://x/new-last.jpg" })!.start_image_url, "https://x/new-last.jpg");
  assert.equal(recastBody(calls[2], { name: "CLIENT", newId: "raj", base: "" })!.start_image_url, undefined);
  assert.equal(recastBody({ scene: 0, part: 0, people: [], body: null }, { name: "X", newId: "raj", base: "" }), null);
});

test("only our element actors can be swapped in", () => {
  assert.ok(canPlay("raj"));
  assert.ok(!canPlay("someone"));
});

test("a new take of one scene: everyone as they are, every part of the scene filmed again (the editor's \"↻ New take\")", async () => {
  const { readFileSync } = await import("node:fs");
  const srv = readFileSync(new URL("../app/lib/film-recast.server.ts", import.meta.url), "utf8");
  assert.ok(srv.includes("const retake = !o.name && !o.newId && typeof o.scene === \"number\";"));
  assert.ok(srv.includes("(!retake && nameToken(p.name) === nameToken(o.name) ? { ...p, id: o.newId } : p)"), "nobody is recast");
  // (an empty name swaps nobody: the request is as it was, only a later part's first frame is new)
  const b = recastBody(calls[2], { name: "", newId: "", base: "", startImage: "https://x/new.jpg" })!;
  assert.deepEqual(b.elements, calls[2].body!.elements);
  assert.equal(b.start_image_url, "https://x/new.jpg");
  const ui = readFileSync(new URL("../app/routes/web.filmedit.$id.tsx", import.meta.url), "utf8");
  assert.ok(ui.includes("fx.submit({ op: \"retake\", scene: String(scene), ") && ui.includes("↻ New take"));
});

test("a new take from a later part of a scene: the parts before it are kept, and it starts where they end", async () => {
  const { readFileSync } = await import("node:fs");
  const srv = readFileSync(new URL("../app/lib/film-recast.server.ts", import.meta.url), "utf8");
  assert.ok(srv.includes("c.scene === o.scene && c.part >= fromPart"));
  assert.ok(srv.includes("let prevClip = keptClip && fsMod.existsSync(keptClip) ? keptClip : \"\";"));
  const ui = readFileSync(new URL("../app/routes/web.filmedit.$id.tsx", import.meta.url), "utf8");
  assert.ok(ui.includes("onClick={() => retake(s.scene, p.call)}") && ui.includes("<span>Redo from</span>"));
  assert.ok(ui.includes("...(/^\\d+$/.test(String(form.get(\"from\") ?? \"\")) ? { fromCall: Number(form.get(\"from\")) } : {})"));
});
