/* EVERY WORD ON THE MOVIE MAKER HOME, THE ROOMS AND THE CASTING STUDIO IS IN ALL FIVE LANGUAGES (2026-12-21 — a tester in Pakistan:
 * "none of it is translating"). A new line of text without its translations fails here, before it ships. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const rq = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, "..");
const ts = rq("typescript");
const mod = { exports: {} as { UI_DICT: Record<string, Record<string, string>> } };
new Function("module", "exports", "require", ts.transpileModule(fs.readFileSync(path.join(root, "app/lib/ui-i18n-dict.ts"), "utf8"), { compilerOptions: { module: 1, target: 9 } }).outputText)(mod, mod.exports, rq);
const FILES = ["app/routes/web.memories.tsx", "app/components/LangChips.tsx", "app/components/film/GenreHall.tsx", "app/components/film/FilmPremiere.tsx", "app/components/film/TellCovers.tsx", "app/routes/web.narrated.tsx", "app/components/film/HorrorHouse.tsx", "app/components/CharacterForge.tsx", "app/components/OutfitMaker.tsx", "app/components/CastMaking.tsx", "app/components/VoicePicker.tsx", "app/routes/web.presenters.tsx", "app/routes/web.archive.tsx"];
// (a word that is the same in Spanish, French or German is left out of those on purpose; Chinese and Urdu have every one)
const NOT_WORDS = new Set([" — ", ", "]);

test("no untranslated text on the pages a customer meets first", () => {
  const missing: string[] = [], built: string[] = [];
  for (const f of FILES) {
    const sf = ts.createSourceFile(f, fs.readFileSync(path.join(root, f), "utf8"), 9, true, 4);
    const take = (x: any): void => {
      if (!x) return;
      if (ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x)) { if (/\p{L}{2}/u.test(x.text.replace(/\{\w+\}/g, "")) && !NOT_WORDS.has(x.text)) for (const l of ["zh", "ur"]) if (!mod.exports.UI_DICT[l][x.text]) missing.push(`${path.basename(f)} ${l}: ${x.text}`); }
      else if (ts.isTemplateExpression(x)) built.push(`${path.basename(f)}: ${x.getText().slice(0, 90)}`);
      else if (ts.isConditionalExpression(x)) { take(x.whenTrue); take(x.whenFalse); }
      else if (ts.isParenthesizedExpression(x)) take(x.expression);
    };
    const visit = (n: any): void => { if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "t") take(n.arguments[0]); ts.forEachChild(n, visit); };
    visit(sf);
  }
  assert.deepEqual(built, [], "a sentence put together from pieces can never be translated: give t() a {name}");
  assert.deepEqual(missing, []);
});

test("the rooms say what a film is SPOKEN in, and let it be changed", () => {
  const film = fs.readFileSync(path.join(root, "app/routes/web.film.tsx"), "utf8");
  assert.ok(film.includes("spoken={langOn ? (") && film.includes("onPick={pickStoryLang} label={t(\"What language should it speak?\")}"));
});

test("changing the page's language stays on the page", () => {
  const act = fs.readFileSync(path.join(root, "app/routes/set-ui-lang.tsx"), "utf8"), shell = fs.readFileSync(path.join(root, "app/routes/web.tsx"), "utf8");
  assert.ok(shell.includes("submitLang({ lang: c, to: loc.pathname + loc.search }"));
  assert.ok(act.includes('if (/^\\/web(?:[/?]|$)/.test(to)) return redirect(to,'), "only our own pages, never another site");
});

test("the film's language is asked in the open, in every place a film is made", () => {
  const read = (f: string) => fs.readFileSync(path.join(root, f), "utf8");
  assert.ok(read("app/routes/web.film.tsx").includes('armed={wipeArm.startsWith("lang:") ? wipeArm.slice(5) : null}'), "a first tap that only asks says so, on the button itself");
  assert.ok(read("app/routes/web.narrated.tsx").includes("<LangChips value={lang}"));
  assert.ok(/\.fp-cast\{[^}]*inset-inline-end:/.test(read("app/components/film/FilmPremiere.tsx")), "in Urdu the cast stands on the other side, never on the title");
});
