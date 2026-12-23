/* TEXT STORIES (the owner, 2026-12-23, of the styles found beside Meme Stories: "Do all three of the new styles" · of the first one, drawn
 * as a graphic: "The text doesn't look real enough"). A drama told as the screen recording of a phone: the reply is typed key by key,
 * "Delivered", dots while the other one writes. NO MODEL AND NO PICTURE: one .ass file draws the whole phone (textFilm) and every sound
 * is made here, sample by sample (textSound) — so it costs the script alone. Pure: the page, the maker and the tests read this file.
 * It is a phone, never a named one: no maker's mark, no app's name, no real person. */
import { PROFIT_SHARE, TOKEN_VALUE_ANNUAL } from "./plan-config.ts";

export type TextMsg = { me: boolean; say: string };
export type TextStory = { title: string; /** who is on the other end */ name: string; /** the clock in the corner, "11:52" */ clock: string; msgs: TextMsg[]; /** which phone it is on (TEXT_LOOKS) */ look?: TextLook };
export const TEXT_IDEA_MAX = 1500, TEXT_SAY_MAX = 90, TEXT_MSGS_MAX = 16;
export const TEXT_MOODS = [["scary", "Scary"], ["funny", "Funny"], ["drama", "Drama"], ["sweet", "Sweet"]] as const;
export type TextMood = (typeof TEXT_MOODS)[number][0];
export const textMood = (v: unknown): TextMood => TEXT_MOODS.find(([k]) => k === v)?.[0] ?? "scary";

const line = (v: unknown, n: number): string => String(typeof v === "string" ? v : "").replace(/\s+/g, " ").trim().slice(0, n);
export function textStoryIn(raw: unknown): TextStory | null {
  let v = raw as Record<string, unknown> | null;
  if (typeof raw === "string") { try { v = JSON.parse(raw) as Record<string, unknown>; } catch { return null; } }
  if (!v || typeof v !== "object") return null;
  const msgs = (Array.isArray(v.msgs) ? v.msgs : []).flatMap((m): TextMsg[] => { const q = (m && typeof m === "object" ? m : {}) as Record<string, unknown>; const say = line(q.say, TEXT_SAY_MAX); return say ? [{ me: q.me === true, say }] : []; }).slice(0, TEXT_MSGS_MAX);
  if (msgs.length < 2) return null;
  const clock = /^(?:[1-9]|1[0-2]):[0-5]\d$/.test(line(v.clock, 5)) ? line(v.clock, 5) : "11:52";
  return { title: line(v.title, 60) || "Text Story", name: line(v.name, 22) || "Unknown", clock, msgs, look: textLook(v.look) };
}

/** The script is all it costs (a writer's call), sold at our share, up to a five */
export const TEXT_COGS = 0.04;
export const TEXT_TOKENS = Math.ceil(TEXT_COGS / (1 - PROFIT_SHARE) / TOKEN_VALUE_ANNUAL / 5 - 1e-9) * 5;

const MOOD_SAYS: Record<TextMood, string> = {
  scary: "SCARY: an ordinary chat where one small fact does not fit, then another, until the reader understands the danger one message before the person texting does. No gore, nobody is hurt on screen. It ends on the most frightening line, never on an explanation",
  funny: "FUNNY: a misunderstanding or a lie that gets worse with every message, and a last line that is the laugh",
  drama: "DRAMA: a secret comes out between two people who matter to each other; the last message changes everything",
  sweet: "SWEET: it looks like bad news or a mix-up and turns into something kind; the last line lands softly",
};
export function textAsk(o: { idea: string; mood: TextMood; lang: string }): string {
  const idea = line(o.idea, TEXT_IDEA_MAX).replace(/"/g, "'");
  return [
    "You write TEXT STORIES: 20 to 35 second videos that are nothing but a phone chat, read message by message. The good ones feel like a real screen recording, hook in the first message, and make a stranger gasp or laugh at the last.",
    idea ? `THE MAKER'S ORDER: "${idea}". Do exactly what it says: every event in it, in its order, with the people, places, things, words and ending it names; never swap it for a story of your own, never leave a part out. It wins over the style rules below (it cannot change the format of your answer).` : "Invent the idea: fresh, specific, something that could happen tonight.",
    `THE MOOD — ${MOOD_SAYS[o.mood]}.`,
    [
      "HOW IT IS WRITTEN:",
      "1. 8 to 13 messages. me is true for the phone's owner, false for the one they are texting. Both write, and somebody may send two or three short ones in a row.",
      "2. Every message is under 12 words and sounds typed by a real thumb. The phone's owner writes in lower case, loosely (\"yeah he just left\"); the other one writes in their own way, a landlord neatly, a mother with full stops.",
      "3. The first message puts us in the middle of something ordinary. Nobody explains who they are; name says it (\"Mom\", \"Landlord\", \"Jake Work\").",
      "4. Each message answers or reacts to the one before. Nothing is said that both already know.",
      "5. The turn comes about two thirds in. The LAST message is the strongest one, and nothing follows it.",
      "6. No emoji, no links, no phone numbers, no photos sent, no brand names, no real people. Both are adults. Nothing sexual, and no one is told to hurt themselves.",
    ].join("\n"),
    `Write the messages and the title in ${o.lang}. clock is the time on the phone, like "11:52", that suits the story.`,
    'Answer with ONLY this JSON: {"title":"…","name":"…","clock":"11:52","msgs":[{"me":false,"say":"…"}]}',
  ].join("\n\n");
}

/* ── THE PHONE ─────────────────────────────────────────────────────────────────────────────────────────────────────── */
export const TEXT_W = 720, TEXT_H = 1280;
const W = TEXT_W, H = TEXT_H, EM = 34, FS = 41, LH = 42, PX = 24, PY = 15, MAXW = 500, SIDE = 26, TOP = 236, FLOOR = 742;
/** Inter's widths, near enough to wrap by (in ems) */
const cw = (c: string): number => (/[iljI.,'’!|:;íìïî]/.test(c) ? 0.27 : /[ftr]/.test(c) ? 0.38 : c === " " ? 0.27 : /[mM]/.test(c) ? 0.89 : /[wW]/.test(c) ? 0.82 : /\p{Lu}/u.test(c) ? 0.7 : c === "?" ? 0.52 : 0.585);
const wid = (s: string): number => [...s].reduce((n, c) => n + cw(c), 0) * EM;
export function wrapText(s: string, max = MAXW - PX * 2): string[] {
  const out: string[] = []; let l = "";
  for (const w of s.split(" ")) { const t = l ? `${l} ${w}` : w; if (wid(t) > max && l) { out.push(l); l = w; } else l = t; }
  return [...out, l];
}
type Typed = { from: number; step: number[]; say: string };
export type TextClock = { at: number[]; dots: Array<[number, number] | null>; typed: Typed[]; end: number };
/** WHEN EVERYTHING HAPPENS: dots before each of theirs, every key of each of mine, and time to read them all */
export function textClock(s: Pick<TextStory, "msgs">): TextClock {
  let t = 1; const at: number[] = [], dots: TextClock["dots"] = [], typed: Typed[] = []; const last = s.msgs.length - 1;
  s.msgs.forEach((m, i) => {
    if (!m.me) { if (i) { const d = i === last ? 2.3 : Math.min(1.5, 0.6 + m.say.length * 0.02); dots.push([t, t + d]); t += d; } else dots.push(null); at.push(t); }
    else {
      dots.push(null); t += m.say.length < 7 ? 0.7 : 0.35; const from = t, step: number[] = [];
      for (let k = 0; k < m.say.length; k++) { t += 0.034 + (((k * 7919) % 11) / 11) * 0.045 + (m.say[k] === "." ? 0.12 : 0); step.push(t); }
      typed.push({ from, step, say: m.say }); t += 0.28; at.push(t);
    }
    t += Math.min(1.9, 0.7 + m.say.length * 0.024);
  });
  return { at, dots, typed, end: Math.round((t + 1.8) * 100) / 100 };
}

const r1 = (n: number): number => Math.round(n * 10) / 10;
const box = (w: number, h: number, r: number): string => { const k = r * 0.45; return `m ${r} 0 l ${r1(w - r)} 0 b ${r1(w - k)} 0 ${w} ${k} ${w} ${r} l ${w} ${r1(h - r)} b ${w} ${r1(h - k)} ${r1(w - k)} ${h} ${r1(w - r)} ${h} l ${r} ${h} b ${k} ${h} 0 ${r1(h - k)} 0 ${r1(h - r)} l 0 ${r} b 0 ${k} ${k} 0 ${r} 0`; };
const tail = (w: number, h: number, me: boolean): string => (me ? ` m ${w - 22} ${h - 30} b ${w - 4} ${h - 14} ${w + 2} ${h - 3} ${w + 13} ${h} b ${w} ${h + 3} ${w - 16} ${h} ${w - 26} ${h - 9}` : ` m 26 ${h - 9} b 16 ${h} 0 ${h + 3} -13 ${h} b -2 ${h - 3} 4 ${h - 14} 22 ${h - 30}`);
const T = (s: number): string => { const x = Math.max(0, s); return `0:${String(Math.floor(x / 60)).padStart(2, "0")}:${(x % 60).toFixed(2).padStart(5, "0")}`; };
/** (a member's own words are words, never the drawing's commands) */
const safe = (s: string): string => s.replace(/[{}\\]/g, "").replace(/\r?\n/g, " ");

/* THE FOUR PHONES (the owner, 2026-12-23: "That's the IPhone dark theme, need one for android dark/light and iPhone light theme"). Two
 * SHAPES — one with tails on its bubbles, a name in the middle and a bordered box; one with round bubbles, the name at the left, a
 * filled box and a round send button — each in the dark and in the light. */
export const TEXT_LOOKS = [["ios-dark", "iPhone dark"], ["ios-light", "iPhone light"], ["droid-dark", "Android dark"], ["droid-light", "Android light"]] as const;
export type TextLook = (typeof TEXT_LOOKS)[number][0];
export const textLook = (v: unknown): TextLook => TEXT_LOOKS.find(([k]) => k === v)?.[0] ?? "ios-dark";
type Paint = { droid: boolean; bg: string; bar: string; line: string; text: string; grey: string; in: string; inText: string; me: string; meText: string; accent: string; onAccent: string; box: string; edge: string; hint: string; board: string; key: string; key2: string; keyText: string; pop: string };
/** the page's preview wears the same colours (web.texts.tsx) */
export const TEXT_PAINT: Record<TextLook, Paint> = {
  "ios-dark": { droid: false, bg: "#000000", bar: "#1A1A1C", line: "#37363A", text: "#FFFFFF", grey: "#8E8E93", in: "#26272B", inText: "#FFFFFF", me: "#0A84FF", meText: "#FFFFFF", accent: "#0A84FF", onAccent: "#FFFFFF", box: "#0B0B0C", edge: "#37363A", hint: "#5A5A60", board: "#27272A", key: "#6B6A6E", key2: "#464549", keyText: "#FFFFFF", pop: "#8B8A8E" },
  "ios-light": { droid: false, bg: "#FFFFFF", bar: "#F6F6F7", line: "#D6D6DA", text: "#000000", grey: "#8A8A8F", in: "#E9E9EB", inText: "#000000", me: "#007AFF", meText: "#FFFFFF", accent: "#007AFF", onAccent: "#FFFFFF", box: "#FFFFFF", edge: "#C6C6CB", hint: "#B4B4B9", board: "#D2D5DB", key: "#FFFFFF", key2: "#ABB0BA", keyText: "#000000", pop: "#FFFFFF" },
  "droid-dark": { droid: true, bg: "#131314", bar: "#131314", line: "#131314", text: "#E3E3E3", grey: "#A9ACAA", in: "#2D2F31", inText: "#E3E3E3", me: "#0842A0", meText: "#D9E6FF", accent: "#A8C7FA", onAccent: "#062E6F", box: "#2D2F31", edge: "#2D2F31", hint: "#A9ACAA", board: "#1E1F20", key: "#37393B", key2: "#2A2C2E", keyText: "#E3E3E3", pop: "#55585B" },
  "droid-light": { droid: true, bg: "#FFFFFF", bar: "#FFFFFF", line: "#FFFFFF", text: "#1F1F1F", grey: "#5F6368", in: "#E9EEF6", inText: "#1F1F1F", me: "#0B57D0", meText: "#FFFFFF", accent: "#0B57D0", onAccent: "#FFFFFF", box: "#E9EEF6", edge: "#E9EEF6", hint: "#5F6368", board: "#ECEFF4", key: "#FFFFFF", key2: "#D5DCE8", keyText: "#1F1F1F", pop: "#C9D7EF" },
};
/** "#RRGGBB" the way an .ass file says it */
const ink = (h: string): string => `&H${h.slice(5, 7)}${h.slice(3, 5)}${h.slice(1, 3)}&`;

export function textFilm(s: TextStory): { ass: string; clock: TextClock } {
  const clock = textClock(s), { at, dots, typed, end } = clock;
  const P = TEXT_PAINT[textLook(s.look)], D = P.droid;
  const C = Object.fromEntries(Object.entries(P).filter(([, v]) => typeof v === "string").map(([k, v]) => [k, ink(v as string)])) as Record<Exclude<keyof Paint, "droid">, string>;
  const ev: string[] = [];
  const add = (a: number, b: number, layer: number, tags: string, body: string): void => { if (b - a > 0.015) ev.push(`Dialogue: ${layer},${T(a)},${T(b)},T,,0,0,0,,{\\bord0\\shad0${tags}}${body}`); };
  const M = s.msgs.map((m, i, all) => { const ls = wrapText(safe(m.say)); return { me: m.me, ls, w: Math.round(Math.max(...ls.map(wid)) + PX * 2), h: ls.length * LH + PY * 2 + (D ? 6 : 0), tail: all[i + 1]?.me !== m.me, gap: all[i + 1]?.me === m.me ? 5 : 20 }; });
  // THE THREAD: at every change, everything slides from where it was to where it now is
  type Mark = { t: number; n: number; dots: boolean };
  const marks: Mark[] = [{ t: 0, n: 0, dots: false }];
  M.forEach((_, i) => { const d = dots[i]; if (d) marks.push({ t: d[0], n: i, dots: true }); marks.push({ t: at[i], n: i + 1, dots: false }); });
  const topFor = (k: Mark): number => { const need = 46 + M.slice(0, k.n).reduce((a, m) => a + m.h + m.gap, 0) + (k.dots ? 66 : 0) + (k.n && M[k.n - 1].me && !k.dots ? 30 : 0); return TOP - Math.max(0, need - (FLOOR - TOP)); };
  const clip = `\\clip(0,${TOP - 14},${W},${FLOOR + 4})`;
  const lastMine = s.msgs.map((m) => m.me).lastIndexOf(true);
  add(0, end, 0, `\\an7\\pos(0,0)\\1c${C.bg}\\p1`, `m 0 0 l ${W} 0 l ${W} ${H} l 0 ${H}`);
  let was = TOP;
  marks.forEach((k, j) => {
    const a = k.t, b = marks[j + 1]?.t ?? end, y0 = was, y1 = topFor(k); was = y1;
    const go = (x: number, dy: number): string => (Math.abs(y0 - y1) > 1 ? `\\move(${x},${r1(y0 + dy)},${x},${r1(y1 + dy)},0,170)` : `\\pos(${x},${r1(y1 + dy)})`);
    add(a, b, 1, `${clip}\\an5\\fs27\\1c${C.grey}${go(W / 2, 14)}`, D ? `${s.clock} PM` : `Today ${s.clock} PM`);
    let y = 46;
    M.slice(0, k.n).forEach((m, i) => {
      const x = m.me ? W - SIDE - m.w : SIDE, fresh = i === k.n - 1 && !k.dots;
      // (mine flies up from the box it was typed in; theirs comes in where the dots were)
      const put = (dx: number, dy: number): string => (fresh && m.me ? `\\move(${x + dx},${FLOOR + 14 + dy},${x + dx},${r1(y1 + y + dy)},0,190)` : go(x + dx, y + dy));
      add(a, b, 1, `${clip}\\an7${put(0, 0)}\\1c${m.me ? C.me : C.in}\\p1${fresh && !m.me ? "\\alpha&H60&\\t(0,90,\\alpha&H00&)" : ""}`, box(m.w, m.h, D ? 38 : 32) + (!D && (m.tail || i === k.n - 1) ? tail(m.w, m.h, m.me) : ""));
      m.ls.forEach((l, q) => add(a, b, 2, `${clip}\\an4\\fs${FS}\\1c${m.me ? C.meText : C.inText}${put(PX, PY + (D ? 3 : 0) + LH / 2 + q * LH)}`, l));
      y += m.h + m.gap;
      if (m.me && fresh) add(a + 0.45, b, 2, `${clip}\\an9\\fs25\\1c${C.grey}\\pos(${W - SIDE - 8},${r1(y1 + y - m.gap + 5)})\\fad(140,0)`, i === lastMine ? "Read" : "Delivered");
    });
    if (k.dots) {
      add(a, b, 1, `${clip}\\an7${go(SIDE, y)}\\1c${C.in}\\p1\\fad(120,0)`, box(104, 60, 30) + (D ? "" : tail(104, 60, false)));
      for (let d = 0; d < 3; d++) for (let c = a; c < b; c += 0.72) add(c, Math.min(b, c + 0.72), 3, `${clip}\\an5\\pos(${SIDE + 30 + d * 22},${r1(y1 + y + 30)})\\1c${C.grey}\\p1\\alpha&H70&\\t(${d * 130},${d * 130 + 150},\\alpha&H00&)\\t(${d * 130 + 190},${d * 130 + 360},\\alpha&H70&)`, "m 7 0 b 11 0 14 3 14 7 b 14 11 11 14 7 14 b 3 14 0 11 0 7 b 0 3 3 0 7 0");
    }
  });
  // THE BOX IT IS TYPED IN
  const BY = 760, BX = D ? 22 : 84, BW = D ? W - 122 : W - 110, IN = D ? 88 : 112;
  add(0, end, 4, `\\an7\\pos(0,${BY - 16})\\1c${C.bg}\\p1`, `m 0 0 l ${W} 0 l ${W} 96 l 0 96`);
  add(0, end, 5, `\\an7\\pos(${BX},${BY})\\1c${C.edge}\\p1`, box(BW, 62, 31));
  add(0, end, 6, `\\an7\\pos(${BX + 2},${BY + 2})\\1c${C.box}\\p1`, box(BW - 4, 58, 29));
  add(0, end, 7, `\\an5\\pos(${D ? 54 : 46},${BY + 31})\\fs${D ? 50 : 58}\\1c${C.grey}`, "+");
  if (D) add(0, end, 5, `\\an7\\pos(${W - 86},${BY - 1})\\1c${C.box}\\p1`, box(64, 64, 32));
  const hint = (a: number, b: number): void => add(a, b, 7, `\\an4\\pos(${IN},${BY + 31})\\fs39\\1c${C.hint}`, "Message");
  let free = 0;
  for (const w of typed) {
    hint(free, w.from);
    const shown = (x: string): string => { let y = x; while (wid(y) > (D ? BW - 100 : W - 210)) y = y.slice(1); return safe(y).replace(/^ | $/g, "\\h"); };
    const done = w.step[w.step.length - 1] + 0.28;
    w.step.forEach((a, i) => add(a, w.step[i + 1] ?? done, 7, `\\an4\\pos(${IN},${BY + 31})\\fs${FS}\\1c${C.text}`, shown(w.say.slice(0, i + 1))));
    if (D) {
      add(w.step[0], done, 8, `\\an7\\pos(${W - 86},${BY - 1})\\1c${C.accent}\\p1`, box(64, 64, 32));
      add(w.step[0], done, 9, `\\an7\\pos(${W - 69},${BY + 18})\\1c${C.onAccent}\\p1`, "m 0 0 l 32 13 l 0 26 l 0 16 l 18 13 l 0 10");
    } else {
      add(w.step[0], done, 8, `\\an7\\pos(${W - 78},${BY + 8})\\1c${C.accent}\\p1`, box(46, 46, 23));
      add(w.step[0], done, 9, `\\an7\\pos(${W - 55},${BY + 19})\\1c${C.onAccent}\\p1`, "m 0 0 l 11 12 l 7 15 l 2 9 l 2 25 l -2 25 l -2 9 l -7 15 l -11 12");
    }
    free = done;
  }
  hint(free, end);
  // THE KEYBOARD, with the key that is down
  const KY = 850, KH = D ? 80 : 78, KG = D ? 12 : 11, KW = (W - 12) / 10, KR = D ? 14 : 10;
  add(0, end, 4, `\\an7\\pos(0,${KY - 14})\\1c${C.board}\\p1`, `m 0 0 l ${W} 0 l ${W} ${H - KY + 14} l 0 ${H - KY + 14}`);
  const keys: Record<string, [number, number, number]> = {};
  const key = (x: number, y: number, w: number, label: string, col: string, id = "", r = KR, on = C.keyText): void => {
    if (!D && P.bg === "#FFFFFF") add(0, end, 4, `\\an7\\pos(${r1(x)},${y + 2})\\1c&H8E8A88&\\p1`, box(r1(w), KH, r));
    add(0, end, 5, `\\an7\\pos(${r1(x)},${y})\\1c${col}\\p1`, box(r1(w), KH, r));
    if (label) add(0, end, 6, `\\an5\\pos(${r1(x + w / 2)},${y + KH / 2 - 1})\\fs${label.length > 1 ? 32 : 48}\\1c${on}`, label);
    if (id) keys[id] = [x, y, w];
  };
  ["qwertyuiop", "asdfghjkl", "zxcvbnm"].forEach((row, i) => { const x0 = 6 + (i === 1 ? KW / 2 : i === 2 ? KW * 1.5 : 0); [...row].forEach((c, k) => key(x0 + k * KW + 4, KY + i * (KH + KG), KW - 8, c, C.key, c)); });
  const K3 = KY + 2 * (KH + KG), KB = KY + 3 * (KH + KG);
  key(10, K3, KW * 1.25, "", C.key2); key(W - 10 - KW * 1.25, K3, KW * 1.25, "", C.key2);
  add(0, end, 6, `\\an7\\pos(${r1(10 + KW * 0.625 - 14)},${K3 + 25})\\1c${C.keyText}\\p1`, "m 14 0 l 28 15 l 20 15 l 20 28 l 8 28 l 8 15 l 0 15");
  add(0, end, 6, `\\an7\\pos(${r1(W - 10 - KW * 0.625 - 20)},${K3 + 26})\\1c${C.keyText}\\p1`, "m 0 13 l 12 0 l 38 0 l 38 26 l 12 26");
  if (D) {
    key(10, KB, KW * 1.3, "?123", C.key2, "", 38); key(10 + KW * 1.3 + 8, KB, KW - 8, ",", C.key2, ",");
    key(10 + KW * 2.3 + 8, KB, W - 20 - KW * 4.6 - 16, "", C.key, " "); key(W - 10 - KW * 2.3, KB, KW - 8, ".", C.key2, ".");
    key(W - 10 - KW * 1.3, KB, KW * 1.3, "", C.accent, "", 38);
    add(0, end, 6, `\\an7\\pos(${r1(W - 10 - KW * 0.65 - 17)},${KB + 25})\\1c${C.onAccent}\\p1`, "m 0 15 l 13 2 l 13 12 l 29 12 l 29 0 l 35 0 l 35 18 l 13 18 l 13 28");
  } else {
    key(10, KB, KW * 1.25, "123", C.key2); key(10 + KW * 1.25 + 8, KB, KW * 1.1, "", C.key2);
    key(10 + KW * 2.35 + 16, KB, W - 20 - KW * 4.45 - 24, "space", C.key, " "); key(W - 10 - KW * 2.1, KB, KW * 2.1, "return", C.key2);
  }
  for (const w of typed) w.step.forEach((a, i) => {
    const c = w.say[i].toLowerCase(), k = keys[c], b = Math.min(a + 0.1, w.step[i + 1] ?? a + 1);
    if (!k) return;
    if (c === " ") { add(a, b, 7, `\\an7\\pos(${r1(k[0])},${k[1]})\\1c${C.grey}\\1a&H70&\\p1`, box(r1(k[2]), KH, KR)); return; }
    if (!D && P.bg === "#FFFFFF") add(a, b, 7, `\\an7\\pos(${r1(k[0] - 10)},${k[1] - 76})\\1c&HB4AFAC&\\p1`, box(r1(k[2] + 20), 86, 15));
    add(a, b, 8, `\\an7\\pos(${r1(k[0] - 8)},${k[1] - 74})\\1c${C.pop}\\p1`, box(r1(k[2] + 16), 82, D ? 24 : 14));
    add(a, b, 9, `\\an5\\pos(${r1(k[0] + k[2] / 2)},${k[1] - 36})\\fs62\\1c${C.keyText}`, c);
  });
  add(0, end, 6, `\\an7\\pos(${W / 2 - (D ? 90 : 110)},${H - 20})\\1c${C.keyText}\\p1`, box(D ? 180 : 220, D ? 6 : 8, D ? 3 : 4));
  // THE TOP: the phone's own bar, and who this is
  const name = safe(s.name), first = [...name][0]?.toUpperCase() || "?";
  add(0, end, 5, `\\an7\\pos(0,0)\\1c${C.bar}\\p1`, `m 0 0 l ${W} 0 l ${W} 218 l 0 218`);
  add(0, end, 6, `\\an7\\pos(0,218)\\1c${C.line}\\p1`, `m 0 0 l ${W} 0 l ${W} 1.5 l 0 1.5`);
  if (D) {
    add(0, end, 7, `\\an4\\pos(44,44)\\fs34\\1c${C.text}`, s.clock);
    // (wi-fi, signal, an upright battery nearly empty)
    add(0, end, 7, `\\an7\\pos(${W - 182},33)\\1c${C.text}\\p1`, "m 0 6 b 8 -2 24 -2 32 6 l 16 24");
    add(0, end, 7, `\\an7\\pos(${W - 142},33)\\1c${C.text}\\p1`, "m 24 0 l 24 24 l 0 24");
    add(0, end, 7, `\\an7\\pos(${W - 106},31)\\1c${C.text}\\p1`, "m 4 0 l 11 0 l 11 3 l 15 3 l 15 27 l 0 27 l 0 3 l 4 3"); add(0, end, 8, `\\an7\\pos(${W - 104},36)\\1c${C.bar}\\p1`, "m 0 0 l 11 0 l 11 15 l 0 15");
    add(0, end, 7, `\\an4\\pos(${W - 84},44)\\fs30\\1c${C.text}`, "9%");
    add(0, end, 7, `\\an7\\pos(34,126)\\1c${C.text}\\p1`, "m 0 16 l 16 0 l 19 3 l 8 14 l 32 14 l 32 18 l 8 18 l 19 29 l 16 32");
    add(0, end, 7, `\\an7\\pos(96,108)\\1c${ink("#7B61C9")}\\p1`, box(68, 68, 34)); add(0, end, 8, `\\an5\\pos(130,141)\\fs42\\1c&HFFFFFF&`, first);
    add(0, end, 7, `\\an4\\pos(186,141)\\fs47\\1c${C.text}`, name);
    [0, 1, 2].forEach((k) => add(0, end, 7, `\\an7\\pos(${W - 46},${127 + k * 12})\\1c${C.text}\\p1`, box(6, 6, 3)));
  } else {
    add(0, end, 7, `\\an5\\pos(92,44)\\fs40\\b1\\1c${C.text}`, s.clock);
    [0, 1, 2, 3].forEach((k) => add(0, end, 7, `\\an7\\pos(${W - 196 + k * 11},${48 - k * 6})\\1c${k > 2 ? C.grey : C.text}\\p1`, box(7.5, 8 + k * 6, 2.5)));
    add(0, end, 7, `\\an4\\pos(${W - 146},44)\\fs30\\b1\\1c${C.text}`, "5G");
    add(0, end, 7, `\\an7\\pos(${W - 92},32)\\1c${C.grey}\\p1`, box(48, 24, 8)); add(0, end, 8, `\\an7\\pos(${W - 90},34)\\1c${C.bar}\\p1`, box(44, 20, 6));
    add(0, end, 9, `\\an7\\pos(${W - 88},36)\\1c&H3B4BFF&\\p1`, box(9, 16, 4)); add(0, end, 7, `\\an7\\pos(${W - 42},40)\\1c${C.grey}\\p1`, box(4, 9, 2));
    add(0, end, 7, `\\an7\\pos(28,120)\\1c${C.accent}\\p1`, "m 17 0 l 21 4 l 6 20 l 21 36 l 17 40 l 0 22 l 0 18");
    add(0, end, 7, `\\an7\\pos(${W / 2 - 38},84)\\1c&H9A8A84&\\p1`, box(76, 76, 38));
    add(0, end, 8, `\\an5\\pos(${W / 2},121)\\fs48\\1c&HFFFFFF&`, first);
    add(0, end, 7, `\\an5\\pos(${W / 2},186)\\fs27\\1c${C.text}`, `${name} ›`);
  }
  const ass = ["[Script Info]", "ScriptType: v4.00+", `PlayResX: ${W}`, `PlayResY: ${H}`, "WrapStyle: 2", "ScaledBorderAndShadow: yes", "", "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: T,Inter,${FS},&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1`, "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text", ...ev, ""].join("\n");
  return { ass, clock };
}

/** THE SOUND, as a 16-bit mono .wav: the keys, the whoosh out, two notes in; a scary one's room goes cold after its turn */
export function textSound(s: TextStory, clock: TextClock, mood: TextMood): Uint8Array {
  const SR = 44100, buf = new Float32Array(Math.ceil(clock.end * SR));
  const put = (at: number, n: number, f: (x: number) => number): void => { const o = Math.floor(at * SR); for (let i = 0; i < n * SR && o + i < buf.length; i++) buf[o + i] += f(i / SR); };
  let seed = 7; const rnd = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (const w of clock.typed) for (const c of w.step) { let p = 0; put(c, 0.03, (x) => { p = p * 0.55 + rnd() * 0.45; return (p * 0.5 + Math.sin(x * 2 * Math.PI * 1500) * 0.25) * Math.exp(-x * 220) * 0.42; }); }
  s.msgs.forEach((m, i) => {
    if (m.me) { let p = 0; put(clock.at[i], 0.3, (x) => { p += (rnd() - p) * Math.min(0.9, 0.08 + x * 1.6); return p * Math.sin(Math.min(1, x / 0.3) * Math.PI) * 0.34 + Math.sin(2 * Math.PI * (420 * x + 1500 * x * x)) * Math.exp(-x * 14) * 0.13; }); }
    else put(clock.at[i], 0.5, (x) => (Math.sin(2 * Math.PI * 1046 * x) * Math.exp(-x * 16) + (x > 0.09 ? Math.sin(2 * Math.PI * 1396 * (x - 0.09)) * Math.exp(-(x - 0.09) * 12) : 0)) * 0.24);
  });
  if (mood === "scary") { const from = clock.at[Math.floor(s.msgs.length * 0.62)]; const n = clock.end - from; put(from, n, (x) => { const g = Math.min(1, x / n); return (Math.sin(2 * Math.PI * 49 * x) + 0.6 * Math.sin(2 * Math.PI * 51.5 * x) + 0.3 * Math.sin(2 * Math.PI * 98.3 * x)) * g * g * 0.3; }); }
  const out = new Uint8Array(44 + buf.length * 2), d = new DataView(out.buffer);
  const word = (at: number, w: string): void => { for (let i = 0; i < w.length; i++) out[at + i] = w.charCodeAt(i); };
  word(0, "RIFF"); d.setUint32(4, 36 + buf.length * 2, true); word(8, "WAVEfmt "); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, SR, true); d.setUint32(28, SR * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); word(36, "data"); d.setUint32(40, buf.length * 2, true);
  buf.forEach((v, i) => d.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, v)) * 32000), true));
  return out;
}
