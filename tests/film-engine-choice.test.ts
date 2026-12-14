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

test("the list: Kling 4 (recommended, the default), Kling 4 Flash, Kling 3, Veo 3, then the cheaper engines — each priced a second", () => {
  assert.deepEqual(FILM_ENGINE_OPTIONS.map((o) => o.key), ["kling4", "kling4flash", "kling3", "veo", "seedance15", "pixverse6", "wan26f"]);
  assert.equal(DEFAULT_FILM_ENGINE, "kling4");
  assert.deepEqual(FILM_ENGINE_OPTIONS.filter((o) => o.tag === "recommended").map((o) => o.key), ["kling4"]);
  const price = Object.fromEntries(FILM_ENGINE_OPTIONS.map((o) => [o.key, o.perSecond]));
  assert.equal(price.kling4, 0.235);
  assert.equal(price.kling4flash, 0.094);
  assert.equal(price.kling4, LEAN_ENGINES.kling4.perSecond);
  assert.equal(price.kling4flash, LEAN_ENGINES.kling4flash.perSecond);
  assert.equal(price.kling3, 0.14, "fal's O3 pro with sound — today's take");
  for (const k of ["seedance15", "pixverse6", "wan26f"] as const) assert.equal(price[k], TRIAL_DIALOGUE_ENGINES[k].perSecond, k);
  for (const o of FILM_ENGINE_OPTIONS) { assert.ok(o.perSecond > 0 && o.name && o.blurb, o.key); assert.ok(!/"/.test(o.blurb)); }
  assert.match(filmEngineOption("kling4flash")!.blurb, /cheaper drafts/);
  assert.equal(perSecondLabel(0.235), "$0.235/s");
  assert.equal(perSecondLabel(0.05), "$0.05/s");
  assert.equal(perSecondLabel(0.14), "$0.14/s");
});

test("the switch: FILM_ENGINE_CHOICE — an operator's by default, 'on' every customer, 'off' nobody", () => {
  assert.equal(filmEngineChoiceMode({}), "admin");
  assert.equal(filmEngineChoiceMode({ FILM_ENGINE_CHOICE: "On" }), "on");
  assert.equal(filmEngineChoiceMode({ FILM_ENGINE_CHOICE: "off" }), "off");
  assert.equal(filmEngineChoiceMode({ FILM_ENGINE_CHOICE: "maybe" }), "admin");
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
  for (const k of ["seedance15", "pixverse6", "wan26f"] as const) {
    const f = engineJobFields(k);
    assert.deepEqual(f, { filmEngine: k, dialogueEngine: "kling3", filmTrialEngine: k });
    assert.equal(trialEngineOf(f.filmTrialEngine), k, "a key today's trial path takes");
  }
  // the lean path takes exactly the two Kling 4 picks
  assert.ok(leanEngineOf(engineJobFields("kling4").filmEngine) && leanEngineOf(engineJobFields("kling4flash").filmEngine));
  for (const k of ["kling3", "veo", "seedance15"] as const) assert.equal(leanEngineOf(engineJobFields(k).filmEngine), null);
  // nothing posted that is not ours is a pick
  for (const bad of ["", "kling5", "KLING4", null, 4, "trial:wan26f"]) assert.equal(filmEngineOf(bad), "", String(bad));
  assert.equal(filmEngineOf(" kling4flash "), "kling4flash");
});

test("the page: the loader says whom it is offered to; the Engine step lists every engine with its price; the pick is posted and read only from them", () => {
  const ui = read("app", "routes", "web.film.tsx");
  assert.ok(ui.includes("engineChoice: engineChoiceOffered(filmEngineChoiceMode(process.env), isAdminEmail(account.email)),"));
  assert.ok(ui.includes("const [filmEngine, setFilmEngine] = useState<FilmEngineKey>(DEFAULT_FILM_ENGINE);"));
  // (2026-12-14: only the engines this account is offered — one whose cost is not verified is an operator's — each with
  //  what a second of film on it is sold for, from the one table: film-engine-costs.ts)
  assert.ok(ui.includes("{FILM_ENGINE_OPTIONS.filter((o) => engineOfferedTo(o.key, d.unverifiedEngines)).map((o) => ("));
  assert.ok(ui.includes('<b>{t(o.name)} · {perSecondLabel(o.perSecond)} · {t("≈ {n} tokens / second", { n: String(engineRate(o.key)) })}</b>'));
  assert.equal(count(ui, '<input type="hidden" name="filmEngine" value={filmEngine} />'), 1);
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
