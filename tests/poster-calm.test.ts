/* ROUND 13 (2026-12-02) — A HORROR OR THRILLER POSTER BILLS THE FILM'S CALM HEADS, FRAMED AS PORTRAITS.
 *
 * Round 11 billed a horror or thriller film's poster with the film's own CALM heads (every stock portrait is a big toothy smile),
 * and its review drew one and LOOKED: a calm head is a square of the head alone, the top of the hair to just below the chin, and the
 * poster scales every picture to its share's full height — the gold rule, the billing and the title were drawn across the mouths.
 * So it was left off (ACTED_POSTER_CALM, off unless =on). The repair: a calm head is first framed AS A PORTRAIT IS — set in the
 * poster's own 800×1000 frame at the size and place a stock portrait's head has on the poster (story-poster.ts → posterHeadFrame),
 * its chin at 550; the highest the words ever reach is the gold rule at 610. Posters were drawn locally from JAMAL's real calm head
 * and a stand-in for VALENTINA's (cut from the ninth film, unsmiling) at one, two and three shares and the tallest layout, and
 * LOOKED at: no face under the words. So the switch is ON unless set =off. Style A — the dress, the shares — is untouched.
 *
 * THE REVIEW OF ROUND 13, REPAIRED (2026-12-02): (1) the head's own last 14% was faded into its blur — a chin low in the square lost
 * its edge: now nothing of the head is faded at its foot, its own last row runs on POSTER_HEAD_FADE px below it and fades there;
 * (2) a poster of one had stripes at its sides where hair or a shirt touched the square's edge: the backdrop is blurred most up and
 * down, one gradient; (3) a head that is not square made a sharp inset on a stretched blur of itself: it is cut to a square first.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  POSTER_CAST_MAX, POSTER_H, POSTER_HEAD_FADE, POSTER_HEAD_SIZE, POSTER_HEAD_TOP, POSTER_SIZES, POSTER_W,
  castPosterGraph, posterDress, posterHeadFrame, posterLayout, type PosterLayout,
} from "../app/lib/story-poster.ts";
import { POSTER_CALM_GENRES, posterCalmCast, posterCalmFor, posterCalmOn } from "../app/lib/acted-grammar.ts";
import { STOCK_HEADS } from "../app/lib/acted-picture.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// (a checkout with CRLF line endings must read the same as one with LF)
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");

/** where the words begin on a poster — the top of the gold rule (the highest thing the dress draws), read off the dress itself */
const wordsTop = (layout: PosterLayout): number => {
  const dress = posterDress(layout, "f.ttf");
  const rule = Number(/drawbox=x=\d+:y=(\d+):/.exec(dress)![1]);
  const texts = [...dress.matchAll(/drawtext=[^,]*:y=(\d+)/g)].map((m) => Number(m[1]));
  assert.ok(texts.every((y) => y > rule), "every word is drawn below the rule");
  return rule;
};
/** every layout posterLayout can give: each size at each line count it allows, with and without the billing, an episode, a
 *  second episode line — and the cut-off fallback (the smallest size, three lines) */
const everyLayout = (): PosterLayout[] => {
  const out: PosterLayout[] = [];
  for (const [size, , most] of POSTER_SIZES) {
    for (let n = 1; n <= most; n++) {
      for (const cast of ["", "VALENTINA  ·  JAMAL"]) {
        for (const ep of [{ episode: "" }, { episode: "EPISODE 2" }, { episode: "EPISODE 3  ·  THE DOOR", episode2: "THAT WAS NEVER THERE" }]) {
          out.push({ size, lines: Array.from({ length: n }, () => "Title"), cast, ...ep });
        }
      }
    }
  }
  return out;
};

test("the switch: ON unless set =off — a horror or thriller poster bills the calm heads; any other genre, and =off, the portraits", () => {
  assert.deepEqual([...POSTER_CALM_GENRES], ["horror", "thriller"]);
  assert.equal(posterCalmOn({}), true, "unset: on");
  assert.equal(posterCalmOn({ ACTED_POSTER_CALM: "off" }), false);
  assert.equal(posterCalmOn({ ACTED_POSTER_CALM: " OFF " }), false);
  assert.equal(posterCalmOn({ ACTED_POSTER_CALM: "on" }), true);
  for (const g of ["horror", "thriller", "Horror"]) assert.equal(posterCalmFor(g, {}), true, g);
  for (const g of ["comedy", "drama", "testmovie", "kids", "", undefined, null]) assert.equal(posterCalmFor(g, {}), false, `${String(g)}: unchanged`);
  for (const g of ["horror", "thriller"]) assert.equal(posterCalmFor(g, { ACTED_POSTER_CALM: "off" }), false, `=off, ${g}: as today`);
  // the cast it bills: names, order and everything else as they came — only a calm one's face is its framed head
  const cast = [{ name: "VALENTINA", faceUrl: "/avatars/valentina_0.jpg" }, { name: "JAMAL", faceUrl: "/avatars/tunde_0.jpg" }];
  assert.deepEqual(posterCalmCast(cast, { VALENTINA: "/renders/posterhead-1-a.jpg", JAMAL: "/renders/posterhead-2-b.jpg" }).map((c) => c.faceUrl), ["/renders/posterhead-1-a.jpg", "/renders/posterhead-2-b.jpg"]);
});

test("the head is set where a portrait's head is — in the poster's own frame, its chin no lower than a measured portrait's", () => {
  assert.equal(POSTER_HEAD_TOP, 30);
  assert.equal(POSTER_HEAD_SIZE, 520);
  const g = posterHeadFrame();
  const X = (POSTER_W - POSTER_HEAD_SIZE) / 2;
  // the frame IS the poster's shape (800×1000), the head a square in its middle, at POSTER_HEAD_TOP
  assert.ok(g.includes(`pad=${POSTER_W}:${POSTER_H}:${X}:${POSTER_HEAD_TOP},`), g);
  assert.ok(g.includes(`fillborders=left=${X}:right=${X}:top=${POSTER_HEAD_TOP}:bottom=${POSTER_H - POSTER_HEAD_TOP - POSTER_HEAD_SIZE}:mode=smear`), g);
  assert.ok(g.endsWith(`overlay=${X}:${POSTER_HEAD_TOP},format=gbrp,geq=r='r(X,Y)*(1-0.9*pow(clip((Y-${POSTER_HEAD_TOP + POSTER_HEAD_SIZE - 20})/260,0,1),0.7))':g='g(X,Y)*(1-0.9*pow(clip((Y-530)/260,0,1),0.7))':b='b(X,Y)*(1-0.9*pow(clip((Y-530)/260,0,1),0.7))'`), g);
  // (UPDATED 2026-12-02, the repair of round 13's review — it was: a head that is not square is FITTED in the square whole, never
  //  cropped; drawn, that was a sharp inset on a stretched blur of itself, a second face above it.) A head that is not square is cut
  //  to a square first — the middle of a wide one, the top of a tall one; a square one (every calm head is drawn 1:1) is not cut
  assert.ok(g.startsWith(`[0:v]crop=w='min(iw,ih)':h='min(iw,ih)':x='(iw-ow)/2':y=0,scale=${POSTER_HEAD_SIZE}:${POSTER_HEAD_SIZE},setsar=1,split=2[h][hb];`), g);
  assert.equal(g.match(/crop=/g)!.length, 1, "the square cut is the only cut");
  assert.ok(!/\[hq\]|\[hn\]/.test(g), "no stretched blur of the head under it");
  // nothing of the head is faded at its foot: its own last row runs on POSTER_HEAD_FADE px below it, fading out there
  assert.equal(POSTER_HEAD_FADE, 40);
  assert.ok(g.includes(`[h]pad=${POSTER_HEAD_SIZE}:${POSTER_HEAD_SIZE + POSTER_HEAD_FADE}:0:0,fillborders=bottom=${POSTER_HEAD_FADE}:mode=smear,format=rgba,`), g);
  assert.ok(g.includes(`a='255*clip(min(min((H-1-Y)/${POSTER_HEAD_FADE},`), g);
  // the backdrop is blurred most up and down — a smeared edge column's bands are one gradient
  assert.ok(g.includes("gblur=sigma=60:sigmaV=120[bg]"), g);
  // no words, no boxes: the frame is a picture — the dress is drawn once, by the poster, over it
  assert.ok(!/drawtext|drawbox/.test(g));
  // a stock portrait's head on the poster (acted-picture.ts → STOCK_HEADS, measured): its chin at (y + h) of the share's 1000 —
  // the framed head's chin is no lower than the highest of them (VALENTINA's, at 550)
  const chins = Object.values(STOCK_HEADS).map((b) => Math.round((b.y + b.h) * POSTER_H));
  assert.ok(POSTER_HEAD_TOP + POSTER_HEAD_SIZE <= Math.min(...chins), `${POSTER_HEAD_TOP + POSTER_HEAD_SIZE} vs ${chins}`);
  // …and as big as one: a portrait's head is half the poster's height or more; this one is 520 of the 1000
  assert.ok(POSTER_HEAD_SIZE >= POSTER_H / 2);
});

test("the title never crosses a face: every layout, every share — the head's foot is 60 px above the highest the words reach", () => {
  const foot = POSTER_HEAD_TOP + POSTER_HEAD_SIZE;
  const layouts = everyLayout();
  assert.ok(layouts.length > 80);
  const highest = Math.min(...layouts.map(wordsTop));
  assert.equal(highest, 610, "two 84-px title lines, the billing and a two-line episode");
  assert.ok(highest - foot >= 60, `${foot} vs ${highest}`);
  // …and the head's last row, run on below its foot and faded, is gone 20 px above them
  assert.ok(highest - (foot + POSTER_HEAD_FADE) >= 20, `${foot + POSTER_HEAD_FADE} vs ${highest}`);
  // …and the real layouts agree: the tallest a real title makes, and the ninth film's
  const worst = posterLayout({ title: "The Thursday Night Nurse — Episode 3: The Door That Was Never There Before the Rain", cast: ["VALENTINA", "JAMAL"] })!;
  assert.equal(worst.size, 84);
  assert.equal(wordsTop(worst), 610);
  assert.ok(wordsTop(posterLayout({ title: "The Corner Before Nine", cast: ["VALENTINA", "JAMAL"] })!) > 610);
  // EVERY SHARE keeps the frame's rows: the poster scales each picture to cover its share (w × 1000) and crops the middle — an
  // 800×1000 frame is scaled by max(w/800, 1000/1000) = 1, so only its sides are cut and the head's rows stay where they were set
  const layout = posterLayout({ title: "The Corner Before Nine", cast: ["VALENTINA", "JAMAL"] })!;
  for (let k = 1; k <= POSTER_CAST_MAX; k++) {
    const g = castPosterGraph(k, layout, "f.ttf");
    const widths = [...g.matchAll(/\[(\d):v\]scale=(\d+):1000:force_original_aspect_ratio=increase,crop=(\d+):1000,setsar=1/g)].map((m) => Number(m[2]));
    assert.equal(widths.length, k);
    for (const w of widths) {
      const scale = Math.max(w / POSTER_W, POSTER_H / POSTER_H);
      assert.equal(scale, 1, `share ${w}: the frame is not scaled`);
      // the head's middle stays the share's middle (the crop is centred), and a face (half the head's width) fits a share of three
      assert.ok(w >= POSTER_HEAD_SIZE / 2, `share ${w}`);
    }
  }
});

/* ---- drawn with a real ffmpeg (the one on PATH, else the app's own ffmpeg-static; skipped where there is none) ---- */

const ffmpeg = ((): string | null => {
  const cands = ["ffmpeg", path.join(root, "node_modules", "ffmpeg-static", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg")];
  for (const c of cands) {
    try { if (spawnSync(c, ["-version"], { encoding: "utf8" }).status === 0) return c; } catch { /* next */ }
  }
  return null;
})();
const canDrawText = !!ffmpeg && / drawtext /.test(spawnSync(ffmpeg, ["-hide_banner", "-filters"], { encoding: "utf8" }).stdout || "");
const ff = (args: string[]): void => {
  const r = spawnSync(ffmpeg!, ["-v", "error", "-y", ...args], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
};
/** a picture's pixels, RGB, row by row */
const pixels = (file: string, w: number, h: number): Buffer => {
  const raw = spawnSync(ffmpeg!, ["-v", "error", "-i", file, "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"], { encoding: "buffer", maxBuffer: 1 << 26 }).stdout;
  assert.equal(raw.length, w * h * 3, `${file} is ${w}×${h}`);
  return raw;
};
/** the rows (from the top) holding the stand-in FACE's red, in columns [x0, x1) */
const faceRows = (px: Buffer, w: number, h: number, x0 = 0, x1 = w): number[] => {
  const rows: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * w + x) * 3;
      if (px[i] > 150 && px[i + 1] < 90 && px[i + 2] < 90) { rows.push(y); break; }
    }
  }
  return rows;
};

test("drawn: a head framed by ffmpeg is the poster's shape, its face no lower than 550, dark under the words — and unframed it ran to the bottom", { skip: !ffmpeg && "no ffmpeg here" }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "poster-calm-"));
  try {
    // a stand-in calm head: a square, its "face" (red) from just below the top to just above the foot, on a blue backdrop
    const head = path.join(dir, "head.png");
    ff(["-f", "lavfi", "-i", "color=c=0x3060A0:s=512x512:d=1", "-vf", "drawbox=x=128:y=24:w=256:h=468:color=0xE02020@1:t=fill", "-frames:v", "1", head]);
    // BEFORE (round 11): the head straight into a share of two — the face fills the share to its foot, under the words
    const raw = path.join(dir, "raw.png");
    ff(["-i", head, "-vf", `scale=400:${POSTER_H}:force_original_aspect_ratio=increase,crop=400:${POSTER_H},setsar=1`, "-frames:v", "1", raw]);
    const before = faceRows(pixels(raw, 400, POSTER_H), 400, POSTER_H);
    assert.ok(Math.max(...before) > 900, `unframed, the face ran to ${Math.max(...before)}`);
    // AFTER: framed as a portrait
    const framed = path.join(dir, "framed.png");
    ff(["-i", head, "-filter_complex", posterHeadFrame(), "-frames:v", "1", framed]);
    const px = pixels(framed, POSTER_W, POSTER_H);
    const rows = faceRows(px, POSTER_W, POSTER_H);
    assert.ok(rows.length > 300, "the face is there");
    assert.ok(Math.min(...rows) >= POSTER_HEAD_TOP, `top ${Math.min(...rows)}`);
    assert.ok(Math.max(...rows) <= POSTER_HEAD_TOP + POSTER_HEAD_SIZE, `foot ${Math.max(...rows)}`);
    // under the head the frame darkens to almost black, where the words go (rows 800–999: a tenth of the backdrop at most)
    let sum = 0;
    for (let y = 800; y < POSTER_H; y++) for (let x = 0; x < POSTER_W; x++) { const i = (y * POSTER_W + x) * 3; sum += (px[i] + px[i + 1] + px[i + 2]) / 3; }
    assert.ok(sum / (200 * POSTER_W) < 16, `the foot's mean ${Math.round(sum / (200 * POSTER_W))}`);
    // (UPDATED 2026-12-02, the repair of round 13's review — it was: a tall head is fitted whole, its face ending at the head's foot.)
    // A head that is NOT square is cut to a square: a tall one keeps its top — the face starts where it did, scaled, and what runs
    // on below the foot (the cut's last row, fading) is gone before the words; a wide one keeps its middle, its face whole
    const highestWords = Math.min(...everyLayout().map(wordsTop));
    const tall = path.join(dir, "tall.png");
    ff(["-f", "lavfi", "-i", "color=c=0x3060A0:s=360x520:d=1", "-vf", "drawbox=x=60:y=20:w=240:h=480:color=0xE02020@1:t=fill", "-frames:v", "1", tall]);
    const tallFramed = path.join(dir, "tall-framed.png");
    ff(["-i", tall, "-filter_complex", posterHeadFrame(), "-frames:v", "1", tallFramed]);
    const tallRows = faceRows(pixels(tallFramed, POSTER_W, POSTER_H), POSTER_W, POSTER_H);
    assert.ok(tallRows.length > 300, "the tall head's face is there");
    assert.ok(Math.abs(Math.min(...tallRows) - (POSTER_HEAD_TOP + Math.round(20 * POSTER_HEAD_SIZE / 360))) <= 3, `tall top ${Math.min(...tallRows)}: its top kept`);
    assert.ok(Math.max(...tallRows) <= POSTER_HEAD_TOP + POSTER_HEAD_SIZE + POSTER_HEAD_FADE && Math.max(...tallRows) < highestWords, `tall foot ${Math.max(...tallRows)}`);
    const wide = path.join(dir, "wide.png");
    ff(["-f", "lavfi", "-i", "color=c=0x3060A0:s=928x520:d=1", "-vf", "drawbox=x=334:y=24:w=260:h=470:color=0xE02020@1:t=fill", "-frames:v", "1", wide]);
    const wideFramed = path.join(dir, "wide-framed.png");
    ff(["-i", wide, "-filter_complex", posterHeadFrame(), "-frames:v", "1", wideFramed]);
    const wideRows = faceRows(pixels(wideFramed, POSTER_W, POSTER_H), POSTER_W, POSTER_H);
    assert.ok(wideRows.length > 400, "the wide head's face is there, at full size");
    assert.ok(Math.min(...wideRows) >= POSTER_HEAD_TOP + 20 && Math.max(...wideRows) <= POSTER_HEAD_TOP + POSTER_HEAD_SIZE, `wide ${Math.min(...wideRows)}–${Math.max(...wideRows)}`);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("drawn: a chin low in the head stays sharp, and a poster of one has no stripes at its sides (the review of round 13)", { skip: !ffmpeg && "no ffmpeg here" }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "poster-calm-"));
  try {
    const at = (px: Buffer, x: number, y: number): number[] => { const i = (y * POSTER_W + x) * 3; return [px[i], px[i + 1], px[i + 2]]; };
    const lum = (px: Buffer, x: number, y: number): number => at(px, x, y).reduce((a, b) => a + b, 0) / 3;
    // A CHIN at 0.97 of the head (the real calm heads put it at 0.92–0.97): 6 px above it the face is its own colour — round 13 as
    // reviewed faded the head's last 14% into its blur and it was half gone (r 153 of 224) — and 10 px below it, the backdrop's
    const chin = path.join(dir, "chin.png");
    ff(["-f", "lavfi", "-i", "color=c=0x3060A0:s=520x520:d=1", "-vf", "drawbox=x=130:y=24:w=260:h=481:color=0xE02020@1:t=fill", "-frames:v", "1", chin]);
    const chinFramed = path.join(dir, "chin-framed.png");
    ff(["-i", chin, "-filter_complex", posterHeadFrame(), "-frames:v", "1", chinFramed]);
    const c = pixels(chinFramed, POSTER_W, POSTER_H);
    const above = at(c, POSTER_W / 2, POSTER_HEAD_TOP + 499), below = at(c, POSTER_W / 2, POSTER_HEAD_TOP + 515);
    assert.ok(above[0] > 200 && above[2] < 60, `6 px above the chin: ${above}`);
    assert.ok(below[0] < 100 && below[2] > below[0], `10 px below the chin: ${below}`);
    // THE SIDES of a poster of one: hair to the square's edges from half way down (backdrop above it) — down the frame's sides,
    // outside the square, the light changes gently (no more than 16 levels in any 20 rows; as reviewed, a band: 33)
    const sides = path.join(dir, "sides.png");
    ff(["-f", "lavfi", "-i", "color=c=0x3060A0:s=520x520:d=1", "-vf", "drawbox=x=0:y=260:w=520:h=260:color=0x000000@1:t=fill,drawbox=x=150:y=60:w=220:h=380:color=0xE02020@1:t=fill", "-frames:v", "1", sides]);
    const sidesFramed = path.join(dir, "sides-framed.png");
    ff(["-i", sides, "-filter_complex", posterHeadFrame(), "-frames:v", "1", sidesFramed]);
    const s = pixels(sidesFramed, POSTER_W, POSTER_H);
    let steep = 0;
    for (const x of [20, 60, 100, POSTER_W - 21, POSTER_W - 61, POSTER_W - 101]) for (let y = 40; y + 20 < 700; y++) steep = Math.max(steep, Math.abs(lum(s, x, y + 20) - lum(s, x, y)));
    assert.ok(steep <= 16, `the sides change by ${steep.toFixed(1)} in 20 rows`);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("drawn: the whole poster (style A's own graph) over framed heads — one, two and three shares, the tallest layout: no face under the words", { skip: !canDrawText && "no ffmpeg with drawtext here" }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "poster-calm-"));
  try {
    const font = path.join(root, "public", "fonts", "Poppins-Bold.ttf");
    const head = path.join(dir, "head.png");
    ff(["-f", "lavfi", "-i", "color=c=0x3060A0:s=512x512:d=1", "-vf", "drawbox=x=128:y=24:w=256:h=468:color=0xE02020@1:t=fill", "-frames:v", "1", head]);
    const framed = path.join(dir, "framed.png");
    ff(["-i", head, "-filter_complex", posterHeadFrame(), "-frames:v", "1", framed]);
    const worst = posterLayout({ title: "The Thursday Night Nurse — Episode 3: The Door That Was Never There Before the Rain", cast: ["VALENTINA", "JAMAL"] })!;
    for (let k = 1; k <= POSTER_CAST_MAX; k++) {
      const out = path.join(dir, `poster-${k}.png`);
      ff([...Array.from({ length: k }, () => ["-i", framed]).flat(), "-filter_complex", castPosterGraph(k, worst, font), "-frames:v", "1", out]);
      const rows = faceRows(pixels(out, POSTER_W, POSTER_H), POSTER_W, POSTER_H);
      assert.ok(rows.length > 300, `share of ${k}: the faces are there`);
      assert.ok(Math.max(...rows) < wordsTop(worst), `share of ${k}: a face reaches ${Math.max(...rows)}, the words begin at ${wordsTop(worst)}`);
    }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("the film frames each calm head before the poster bills it — one local ffmpeg frame, no model; one that cannot be framed: the portraits", () => {
  const dialogue = read("app", "lib", "film-dialogue.server.ts");
  assert.ok(dialogue.includes('import { posterHeadFrame } from "./story-poster";'));
  const block = dialogue.slice(dialogue.indexOf("let posterCast = opts.cast;"), dialogue.indexOf("if (process.env.STORY_POSTER !== \"off\") {\n    try { poster ="));
  assert.ok(block.length > 200, "the poster block");
  // only a calm head the film already made (round 11's repair, unchanged), then — only when every billed one has one — each framed
  const kept = block.indexOf("await calmFaceKept(n).catch(() => undefined);");
  const frame = block.indexOf("if (!without.length) for (const n of Object.keys(calm)) {");
  const bill = block.indexOf("if (!without.length) posterCast = posterCalmCast(opts.cast, calm);");
  assert.ok(kept > 0 && frame > kept && bill > frame, "kept → framed → billed");
  assert.ok(block.includes("const framed = await ffPicture([calm[n]], posterHeadFrame(), true, \"posterhead\");"));
  assert.ok(block.includes("if (framed) calm[n] = framed; else without.push(`${n} (the head could not be framed)`);"), "all of them framed, or none billed");
  assert.ok(!/calmFaceFor\(|renderDrawnShot|lookAt\(|anthropic/.test(block), "nothing is drawn or asked at poster time");
  // ffPicture: one ffmpeg run on pictures already made, kept with the renders — no model
  const fp = dialogue.slice(dialogue.indexOf("const ffPicture = async"), dialogue.indexOf("const readWith = async"));
  assert.ok(fp.includes("await runFfmpeg([") && !/renderDrawnShot|anthropic|repRun|fal\./.test(fp), fp);
  // the composer takes the framed head as it takes any portrait: story-poster.server.ts is unchanged
  const srv = read("app", "lib", "story-poster.server.ts");
  assert.ok(srv.includes("\"-filter_complex\", castPosterGraph(pictured.length, layout, font), \"-frames:v\", \"1\", \"-q:v\", \"3\", outPath]);"));
  assert.ok(!/posterHead|calm/.test(srv));
});
