/* THE ENGINE, A REAL CHOICE (app/lib/film-engine-choice.ts, 2026-12-06). The owner: "Needs to be selectable also afterwards for
 * customers (Kling options, and other populars)" — "Also do it, let's go". These pin the list (Kling 4 first and picked, each
 * with its price a second), its switch (FILM_ENGINE_CHOICE: an operator's by default, "on" customers, "off" nobody), that a pick
 * reaches the film's job — and, at the top of the acted engine, the ONE early branch that makes a film lean. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_FILM_ENGINE, FILM_ENGINE_OPTIONS, engineChoiceOffered, engineJobFields, filmEngineChoiceMode, filmEngineOf, filmEngineOption, perSecondLabel,
} from "../app/lib/film-engine-choice.ts";
import { TRIAL_DIALOGUE_ENGINES, trialEngineOf } from "../app/lib/fal-video-body.ts";
import { LEAN_ENGINES, leanEngineOf } from "../app/lib/lean-scenes.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (...p: string[]): string => fs.readFileSync(path.join(here, "..", ...p), "utf8");
const count = (s: string, sub: string): number => s.split(sub).length - 1;

test("the list: ONLY Kling 4 1080p (recommended, the default) and 720p, Seedance 2.5 1080p and 720p — each priced a second", () => {
  // (the owner, 2026-12-20: "I thought we only had Kling 4 720/1080p and Seedance 720/1080p" — "Those should be the only options")
  assert.deepEqual(FILM_ENGINE_OPTIONS.map((o) => o.key), ["wan30720", "wan30", "kling4", "kling4720", "seedance25", "seedance25720"]);
  assert.equal(DEFAULT_FILM_ENGINE, "wan30720");
  assert.deepEqual(FILM_ENGINE_OPTIONS.filter((o) => o.tag === "recommended").map((o) => o.key), ["wan30720"]);
  const price = Object.fromEntries(FILM_ENGINE_OPTIONS.map((o) => [o.key, o.perSecond]));
  assert.deepEqual(price, { kling4: 0.235, kling4720: 0.157, seedance25: 1.164, seedance25720: 0.473, wan30: 0.2, wan30720: 0.1 });
  // every one of the four is made on the lean path, at its own size
  for (const o of FILM_ENGINE_OPTIONS) { const e = leanEngineOf(o.key); assert.ok(e, o.key); assert.equal(e!.perSecond, o.perSecond, o.key); }
  assert.equal(leanEngineOf("kling4720")!.resolution, "720p");
  assert.equal(leanEngineOf("seedance25")!.resolution, "1080p");
  assert.equal(leanEngineOf("seedance25720")!.resolution, "720p");
  for (const o of FILM_ENGINE_OPTIONS) { assert.ok(o.perSecond > 0 && o.name && o.blurb, o.key); assert.ok(!/"/.test(o.blurb)); }
  // the retired ones are no pick any more
  for (const k of ["kling4flash", "kling3", "veo", "pixverse6", "wan26f"]) assert.equal(filmEngineOption(k), null, k);
  void TRIAL_DIALOGUE_ENGINES;
  assert.equal(perSecondLabel(0.235), "$0.235/s");
  assert.equal(perSecondLabel(0.05), "$0.05/s");
  assert.equal(perSecondLabel(0.14), "$0.14/s");
});

test("the switch: FILM_ENGINE_CHOICE — every customer by default (2026-12-21), 'admin' operators only, 'off' nobody", () => {
  assert.equal(filmEngineChoiceMode({}), "on");
  assert.equal(filmEngineChoiceMode({ FILM_ENGINE_CHOICE: "admin" }), "admin");
  assert.equal(filmEngineChoiceMode({ FILM_ENGINE_CHOICE: "On" }), "on");
  assert.equal(filmEngineChoiceMode({ FILM_ENGINE_CHOICE: "off" }), "off");
  assert.equal(filmEngineChoiceMode({ FILM_ENGINE_CHOICE: "maybe" }), "on");
  assert.equal(engineChoiceOffered("admin", true), true);
  assert.equal(engineChoiceOffered("admin", false), false);
  assert.equal(engineChoiceOffered("on", false), true);
  assert.equal(engineChoiceOffered("off", true), false);
});

test("a pick reaches the job: the lean engines as filmEngine; Veo as dialogueEngine; the cheaper ones as the trial engine today's path reads", () => {
  assert.deepEqual(engineJobFields("kling4"), { filmEngine: "kling4", dialogueEngine: "kling3" });
  assert.deepEqual(engineJobFields("kling4flash"), { filmEngine: "kling4flash", dialogueEngine: "kling3" });
  assert.deepEqual(engineJobFields("kling3"), { filmEngine: "kling3", dialogueEngine: "kling3" });
  assert.deepEqual(engineJobFields("veo"), { filmEngine: "veo", dialogueEngine: "veo" });
  for (const k of ["pixverse6", "wan26f"] as const) {
    const f = engineJobFields(k);
    assert.deepEqual(f, { filmEngine: k, dialogueEngine: "kling3", filmTrialEngine: k });
    assert.equal(trialEngineOf(f.filmTrialEngine), k, "a key today's trial path takes");
  }
  // the lean path takes every one of the four picks (and a Flash job already queued)
  for (const k of ["kling4", "kling4720", "seedance25", "seedance25720", "kling4flash"] as const) {
    assert.deepEqual(engineJobFields(k), { filmEngine: k, dialogueEngine: "kling3" }, k);
    assert.ok(leanEngineOf(engineJobFields(k).filmEngine), k);
  }
  for (const k of ["kling3", "veo", "pixverse6"] as const) assert.equal(leanEngineOf(engineJobFields(k).filmEngine), null);
  // nothing posted that is not one of the four is a pick
  for (const bad of ["", "kling5", "KLING4", null, 4, "trial:wan26f", "seedance15", "kling4flash", "kling3", "wan26f"]) assert.equal(filmEngineOf(bad), "", String(bad));
  assert.equal(filmEngineOf(" kling4720 "), "kling4720");
  assert.equal(filmEngineOf("seedance25720"), "seedance25720");
});

test("the page: the loader says whom it is offered to; the Engine step lists every engine with its price; the pick is posted and read only from them", () => {
  const ui = read("app", "routes", "web.film.tsx");
  assert.ok(ui.includes("engineChoice: engineChoiceOffered(filmEngineChoiceMode(process.env), isAdminEmail(account.email)),"));
  assert.ok(ui.includes("const [filmEngine, setFilmEngine] = useState<FilmEngineKey>(DEFAULT_FILM_ENGINE);"));
  // (2026-12-14: only the engines this account is offered — one whose cost is not verified is an operator's — each with
  //  what a second of film on it is sold for, from the one table: film-engine-costs.ts)
  assert.ok(ui.includes("{FILM_ENGINE_OPTIONS.filter((o) => engineOfferedTo(o.key, d.leanAdmin)).map((o) => ("));
  assert.ok(ui.includes('<b>{t(o.name)} · {t("≈ {n} tokens / second", { n: String(engineRate(o.key)) })}'));
  assert.ok(ui.split("perSecondLabel(").length - 1 === 2 && ui.split("{d.leanAdmin ? <> · {perSecondLabel(").length - 1 === 2, "what an engine costs us is an operator's to see");
  assert.equal(count(ui, '<input type="hidden" name="filmEngine" value={filmEngine} />'), 2, "the stories' form and the music builder's own");
  assert.ok(ui.includes('{isStoryboard && !narrated && d.engineChoice && <input type="hidden" name="filmEngine" value={filmEngine} />}'));
  // the action: read only for an account it is offered to, an acted film only; spread AFTER today's engine fields
  assert.ok(ui.includes("const engineJob = !narrated && engineChoiceOffered(filmEngineChoiceMode(process.env), isAdminEmail(account.email)) && filmEngineOf(form.get(\"filmEngine\"))"));
  // (2026-12-14: the three are ONE object now — built once, priced from, and put on the job as it is; the pick still last)
  assert.ok(ui.includes("const jobEngine = { dialogueEngine, ...(filmTrialEngine ? { filmTrialEngine } : {}), ...(engineJob || {}), ...(storyEngine ? { filmStoryEngine: storyEngine.id } : {}) };"));
  assert.ok(ui.includes("        ...jobEngine, filmAspect,"));
  // (the page still never offers the trial engine's own field: a pick goes through filmEngine)
  assert.ok(!/name="filmTrialEngine"/.test(ui));
  // the old two-engine panel stays for whoever is not offered the choice
  assert.ok(ui.includes("{storyCard === \"voice\" && !narrated && !d.engineChoice && ("));
});

test("the job: the pick reaches the film's options; the acted engine hands it to the lean path in ONE early branch", () => {
  const q = read("app", "lib", "job-queue.server.ts");
  assert.ok(q.includes("filmEngine: typeof payload.filmEngine === \"string\" ? payload.filmEngine : undefined,"));
  const eng = read("app", "lib", "film-dialogue.server.ts");
  const film = eng.slice(eng.indexOf("export async function generateTestMovie("));
  assert.ok(film.includes("  filmEngine?: string;"));
  assert.equal(count(eng, "leanFilm("), 1);
  const at = film.indexOf("(await import(\"./lean-scenes.server\")).leanFilm({");
  assert.ok(at > 0);
  const branch = film.slice(at, film.indexOf("\n", at));
  for (const part of ["chosen: opts.filmEngine", "engine: dialogueEngine", "photoreal: !drawn && !cartoon && !sing", "seedsOnly: opts.seedsOnly", "resume, ckpt", "if (lean) return lean;"]) assert.ok(branch.includes(part), part);
  // after the cast and its voices are settled, before anything is drawn or filmed
  assert.ok(at > film.indexOf("const dialogueClip: typeof dialogueClipOf = (...a) => withTakeCast(takeCast, () => dialogueClipOf(...a));"));
  assert.ok(at < film.indexOf("renderCreativeSeed("), "before the cast reference picture");
  assert.ok(at < film.indexOf("anthropicText("), "before the wardrobe is asked");
  assert.ok(at < film.indexOf("await dialogueClip("), "before any take");
});
