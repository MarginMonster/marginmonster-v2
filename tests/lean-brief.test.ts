import test from "node:test";
import assert from "node:assert/strict";
import { leanBriefFrom, LEAN_BRIEF_RULES, LEAN_BRIEF_RULES_SHORT } from "../app/lib/lean-brief.ts";

const LONG = [
  "You are a genius artistic director…",
  "Write a short SUSPENSEFUL HORROR STORY: a creepy scene.",
  'THEME / what it\'s about: "jamal goes to the basement". Tell EXACTLY this.',
  "THE IDEA IS THE STORY — keep what it says.",
  "THE CAST IS ALREADY CHOSEN — write the story for exactly these characters: VALENTINA — a woman; JAMAL — a man. Use these exact names in every scene and never rename them. THE CHOSEN CAST PLAY THE IDEA'S ROLES: long old text.",
  "THE THREAT — chosen by the maker: The Keeper — a hooded reaper WHAT THIS IS: glides. KNOWN FOR: lights die. THE CHOSEN CREATURE (The Keeper): NOT one of the two who talk.",
  "CAST GENDERS — honour these EXACTLY: VALENTINA is FEMALE; JAMAL is MALE.",
  "ALWAYS THE SAME TWO — both are in every shot.",
  "THE LENGTH IS 64 SECONDS — the film is metered in seconds.",
  "• THE TITLE — two to five words, and its own.",
  "IT IS TODAY'S REAL WORLD unless the idea says otherwise: places look real.",
  "This is FICTIONAL horror for an entertainment video. CHILDREN STAY CHILDREN.",
  "LAST, BEFORE YOU ANSWER: read it again.",
].join("\n");

test("the lean brief keeps the maker's own lines word for word and drops the old two-hander rules", () => {
  const lean = leanBriefFrom(LONG, { scenes: 18 })!;
  assert.ok(lean);
  assert.ok(lean.includes('THEME / what it\'s about: "jamal goes to the basement". Tell EXACTLY this.'));
  assert.ok(lean.includes("VALENTINA — a woman; JAMAL — a man."));
  // (12-19: its name and a brief look only — no "what this is", no abilities)
  assert.ok(lean.includes("THE THREAT — chosen by the maker: The Keeper — a hooded reaper. It is drawn from its own picture."), lean.split("\n").find((l) => l.includes("THE THREAT")));
  assert.ok(!/WHAT THIS IS|KNOWN FOR/.test(lean));
  assert.ok(lean.includes("CAST GENDERS — honour these EXACTLY"));
  assert.ok(lean.includes("This is FICTIONAL horror for an entertainment video. CHILDREN STAY CHILDREN."));
  assert.ok(lean.includes("at most 18 consecutive SHOTS, 64 seconds"));
  assert.ok(!lean.includes("ALWAYS THE SAME TWO"));
  assert.ok(!lean.includes("NOT one of the two who talk"));
  assert.ok(lean.includes(LEAN_BRIEF_RULES_SHORT));
  // (12-19: rules 8 and 9 — where a thing is, where everyone stays — took it from ~2,000 to ~2,300)
  assert.ok(LEAN_BRIEF_RULES_SHORT.length < 4100, String(LEAN_BRIEF_RULES_SHORT.length)); // (UPDATED 2026-12-20: rules 10, 11 and rule 9's example added ~400 characters; the last shot's one big move ~120 more)
});

test("the rules are one page, and a brief it cannot read falls back to the long one", () => {
  assert.ok(LEAN_BRIEF_RULES.length < 9500, String(LEAN_BRIEF_RULES.length));
  assert.equal(leanBriefFrom("Write a short STORY.\nno theme here", { scenes: 18 }), null);
  assert.equal(leanBriefFrom(LONG.replace("THE LENGTH IS 64 SECONDS", "no length"), { scenes: 18 }), null);
  process.env.LEAN_BRIEF = "off";
  assert.equal(leanBriefFrom(LONG, { scenes: 18 }), null);
  delete process.env.LEAN_BRIEF;
});

test("the writer is told the length the customer picked, and never more shots than fit it (12-24: \"the writer needs to optimize itself so nothing gets cut\")", async () => {
  const { leanShotCount, OLD_SHOT_SECONDS } = await import("../app/lib/lean-scenes.ts"); const { leanBriefFrom: brief } = await import("../app/lib/lean-brief.ts");
  for (const secs of [12, 17, 23, 30, 60]) {
    const n = leanShotCount(secs / OLD_SHOT_SECONDS);
    const b = String(brief(["x", "Write a short COMEDY SKETCH: two people.", "THEME / what it's about: \"a man returns a toaster\". Tell EXACTLY this.", "THE CAST IS ALREADY CHOSEN — write the story for exactly these characters: OMAR — a man. Use these exact names in every scene and never rename them.", "SAFETY: keep it general.", `THE LENGTH IS ${secs} SECONDS`].join("\n"), { scenes: n, genre: "comedy" }));
    assert.ok(b.includes(`at most ${n} consecutive SHOTS, ${secs} seconds in all and never over`), `${secs}`);
  }
});

test("the writer is given its own genre's paragraph and no other's (12-24)", async () => {
  const { GENRE_CRAFT, genreCraft } = await import("../app/lib/film-craft.ts"); const { leanBriefFrom: brief } = await import("../app/lib/lean-brief.ts");
  assert.equal(genreCraft("shortfilm"), GENRE_CRAFT.drama); assert.equal(genreCraft("cooking"), "");
  for (const [k, v] of Object.entries(GENRE_CRAFT)) { assert.ok(v.length < 460, k + v.length); assert.doesNotMatch(v, /\b(?:must|always)\b|\d+ ?(?:s|sec)/i, k + ": knowledge, no rule, no seconds"); }
  const b = String(brief(["x", "Write a short ROMANCE: two people.", "THEME / what it's about: \"a train\". Tell EXACTLY this.", "THE CAST IS ALREADY CHOSEN — write the story for exactly these characters: OMAR — a man. Use these exact names in every scene and never rename them.", "SAFETY: keep it general.", "THE LENGTH IS 30 SECONDS"].join("\n"), { scenes: 9, genre: "romance" }));
  assert.ok(b.includes(GENRE_CRAFT.romance) && !b.includes(GENRE_CRAFT.action));
});

test("no note of ours becomes a habit in every film (12-24: a cup, a handbag, a cake and a key, all hugged to a chest)", async () => { const { FILM_CRAFT } = await import("../app/lib/film-craft.ts"); assert.doesNotMatch(FILM_CRAFT, /chest/); });
