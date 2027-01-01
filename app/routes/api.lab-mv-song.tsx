/* JUST THE SONG — an operator's bench for the Music Video's song (the owner, 2026-12-31: "create a 1 minute song for each
 * genre … different actors … one of each with features 1 person two person then three person").
 *
 * A RESOURCE route (no component). It runs the Music Video's OWN writer and its OWN song stage — the same calls a real
 * video makes (film-engine previewFilmTreatment → music-video-pipeline generateMusicVideo with `songOnly`) — and stops
 * before a single picture or clip is made, so a song costs what a song costs.
 *
 *   POST  genre, seconds, topic, star, features ("A,B"), ownVoice ("1" = the star sings in their own saved voice),
 *         style (a subgenre key — mv-songcraft.ts SUBGENRES), sound (the maker's own words about the sound)
 *         → { id }. The cast is named, and found HERE: a built-in presenter by name, else one of this shop's own.
 *   POST  revoice (a song already in /renders, by file name), star, and optionally indexRate / protect / rmsMix / reverbWet /
 *         wav ("1") / octave ("down" | "up") → { id }: ONLY the re-voice step, on that one song, in the star's saved voice —
 *         so two settings can be heard on the SAME take (the owner, 2026-12-31: "The voices sound a bit \"too ai\" vibe").
 *   GET   ?id=<id> → { state: "writing" | "singing" | "done" | "failed", song, title, scenes[{ kind, singer, words }], … }
 *
 * OPERATORS ONLY: anyone else gets "Not found". Nothing is saved to an Archive and no tokens move. A run lives in this
 * server's memory: a restart ends it (its file then stays on "writing"/"singing"). */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { json, type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { getWebIdentity } from "../lib/web-auth.server";
import { isAdminEmail } from "../lib/admin.server";
import { AVATARS, avatarImg } from "../lib/avatars";
import { MAX_COSTARS, singerOf } from "../lib/mv-cast";
import { MV_MAX_SECONDS, paceFor } from "../lib/mv-pace";

const DIR = () => path.join(process.cwd(), "data", "renders");
const fileOf = (id: string) => path.join(DIR(), `mvsongtest-${id}.json`);

async function operator(request: Request) {
  const id = await getWebIdentity(request);
  if (!id) return { no: json({ error: "Sign in first." }, { status: 401 }), id: null } as const;
  if (!isAdminEmail(id.account.email)) return { no: json({ error: "Not found" }, { status: 404 }), id: null } as const;
  return { no: null, id } as const;
}

export async function loader({ request }: LoaderFunctionArgs) {
  const who = await operator(request);
  if (who.no) return who.no;
  const id = (new URL(request.url).searchParams.get("id") || "").trim();
  if (!/^[a-f0-9]{12}$/.test(id) || !fs.existsSync(fileOf(id))) return json({ error: "No such run" }, { status: 404 });
  return json(JSON.parse(fs.readFileSync(fileOf(id), "utf8")), { headers: { "Cache-Control": "no-store" } });
}

export async function action({ request }: ActionFunctionArgs) {
  const who = await operator(request);
  if (who.no) return who.no;
  const shopId = who.id.shop.id;
  const form = await request.formData();
  const { GENRES, genreOrDefault, previewFilmTreatment } = await import("../lib/film-engine.server");
  const { customCastFor } = await import("../lib/custom-avatars.server");
  const { singVoiceForImg } = await import("../lib/mv-voices.server");
  const genre = genreOrDefault(String(form.get("genre") || ""));
  const seconds = Math.max(10, Math.min(MV_MAX_SECONDS, Math.round(Number(form.get("seconds")) || 60)));
  const topic = String(form.get("topic") || "").trim().slice(0, 300);
  const D = paceFor(genre) === "slow" ? 10 : 5;
  const N = Math.max(2, Math.round(seconds / D));

  // WHO: a built-in presenter by name, else one of this shop's own — found here, never from a picture the page sends
  let mine: Awaited<ReturnType<typeof customCastFor>> | null = null;
  const find = async (name: string): Promise<{ name: string; img: string; gender: "m" | "f" } | null> => {
    const n = name.trim().toLowerCase();
    if (!n) return null;
    const a = AVATARS.find((x) => x.name.trim().toLowerCase() === n);
    if (a) return { name: a.name, img: avatarImg(a.id).split("?")[0], gender: a.gender };
    mine = mine || (await customCastFor(shopId));
    const c = mine.find((x) => (x.name || "").trim().toLowerCase() === n && !!x.img);
    return c ? { name: (c.name || "").trim(), img: c.img, gender: c.gender === "f" ? "f" : "m" } : null;
  };
  const star = await find(String(form.get("star") || ""));
  if (!star) return json({ error: "No such star" }, { status: 400 });
  // ONLY THE RE-VOICE, on a song that is already made (see the header)
  const revoice = path.basename(String(form.get("revoice") || "").split("?")[0]);
  // (a take made on the bench outside the app: only ever a Replicate output, and only Replicate fetches it)
  const takeUrl = /^https:\/\/replicate\.delivery\/[\w./-]+\.(?:mp3|wav)$/.exec(String(form.get("takeUrl") || ""))?.[0] || "";
  if (revoice || takeUrl) {
    if (!takeUrl && (!/^[\w.-]+\.mp3$/.test(revoice) || !fs.existsSync(path.join(DIR(), revoice)))) return json({ error: "No such song" }, { status: 400 });
    // `clone`: one of this shop's OWN recorded voices by its row id, whoever it is saved to (or nobody)
    const cloneId = String(form.get("clone") || "").trim();
    const own = cloneId ? await (await import("../db.server")).db.voiceClone.findFirst({ where: { id: cloneId, shopId, status: "ready" }, select: { voiceId: true } }) : null;
    if (cloneId && !own?.voiceId) return json({ error: "No such recorded voice" }, { status: 400 });
    const voice = own?.voiceId ? { voiceId: own.voiceId } : await singVoiceForImg(shopId, star.img);
    if (!voice) return json({ error: "That star has no saved voice" }, { status: 400 });
    const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
    const numOf = (k: string): number | undefined => { const raw = String(form.get(k) ?? "").trim(); const v = Number(raw); return raw && Number.isFinite(v) ? v : undefined; };
    const tune = { indexRate: numOf("indexRate"), protect: numOf("protect"), rmsMix: numOf("rmsMix"), reverbWet: numOf("reverbWet"), wav: String(form.get("wav") || "") === "1" };
    const octave = String(form.get("octave") || "");
    const rid = crypto.randomBytes(6).toString("hex");
    const t1 = Date.now();
    const save = (patch: Record<string, unknown>) => { try { fs.mkdirSync(DIR(), { recursive: true }); fs.writeFileSync(fileOf(rid), JSON.stringify({ id: rid, revoice, star: star.name, tune, octave, ...patch, tookSec: Math.round((Date.now() - t1) / 1000) })); } catch { /* a bench file */ } };
    save({ state: "singing" });
    void (async () => {
      try {
        const { ensureVoiceModel, coverSongInVoice } = await import("../lib/singing-voice.server");
        const model = await ensureVoiceModel(voice.voiceId, base);
        const out = await coverSongInVoice(takeUrl || `${base}/renders/${revoice}`, model.url, { pitchChange: octave === "down" ? "female-to-male" : octave === "up" ? "male-to-female" : "no-change", tune });
        save({ state: "done", song: `/renders/${path.basename(out)}` });
      } catch (e) { save({ state: "failed", error: (e instanceof Error ? e.message : String(e)).slice(0, 400) }); }
    })();
    return json({ id: rid });
  }
  const feats: Array<{ name: string; img: string; gender: "m" | "f" }> = [];
  for (const f of String(form.get("features") || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, MAX_COSTARS)) {
    const m = await find(f);
    if (!m) return json({ error: `No such feature: ${f.slice(0, 40)}` }, { status: 400 });
    feats.push(m);
  }
  const starVoice = String(form.get("ownVoice") || "") === "1" ? await singVoiceForImg(shopId, star.img) : null;
  const featureVoices: Array<{ name: string; voiceId: string; pitch: number; gender: "m" | "f" }> = [];
  for (const m of feats) { const v = await singVoiceForImg(shopId, m.img); if (v) featureVoices.push({ name: m.name, ...v }); }

  const id = crypto.randomBytes(6).toString("hex");
  const t0 = Date.now();
  let rec: Record<string, unknown> = {
    id, state: "writing", style: String(form.get("style") || "").trim().slice(0, 30), sound: String(form.get("sound") || "").slice(0, 300), genre, genreLabel: GENRES[genre].label, seconds: N * D, scenes: N, sceneSeconds: D, topic,
    star: star.name, starGender: star.gender, starOwnVoice: !!starVoice, askedOwnVoice: String(form.get("ownVoice") || "") === "1",
    features: feats.map((m) => ({ name: m.name, gender: m.gender, hasVoice: featureVoices.some((v) => v.name === m.name) })),
  };
  const put = (patch: Record<string, unknown>) => { rec = { ...rec, ...patch, tookSec: Math.round((Date.now() - t0) / 1000) }; try { fs.mkdirSync(DIR(), { recursive: true }); fs.writeFileSync(fileOf(id), JSON.stringify(rec)); } catch { /* a bench file */ } };
  put({});

  void (async () => {
    try {
      const castNames = feats.map((m) => m.name);
      const castGenders = feats.map((m) => ({ name: m.name, gender: m.gender }));
      const treatment = await previewFilmTreatment({ shopId, template: "musicvideo", topic, sceneCount: N, sceneSeconds: D, genre, artistName: star.name, castNames, artistGender: star.gender, castGenders, featureNames: castNames, songStyle: String(form.get("style") || "").trim().slice(0, 30), songNote: String(form.get("sound") || "").slice(0, 300) });
      treatment.scenes = treatment.scenes.slice(0, N);
      put({
        state: "singing", title: treatment.title, musicMood: treatment.musicMood,
        sheet: treatment.scenes.map((s, i) => { const k = singerOf(s, castNames); return { n: i + 1, kind: s.kind || "", singer: k >= 0 ? castNames[k] : star.name, words: s.caption || "" }; }),
      });
      const { generateMusicVideo } = await import("../lib/music-video-pipeline.server");
      const out = JSON.parse(await generateMusicVideo({
        shopId, topic, genre, sceneCount: N, sceneSeconds: D, treatment, songOnly: true,
        artistName: star.name, castNames, artistGender: star.gender, castGenders,
        castExtra: feats.map((m) => ({ img: m.img, name: m.name })),
        ...(starVoice ? { singVoice: true, artistVoiceId: starVoice.voiceId } : {}),
        ...(String(form.get("starOctave") || "") === "off" ? { starOctave: false } : {}),
        featureVoices,
      })) as { songPath: string; voiceMatched: boolean; featuredNames: string[]; featuredWhole: boolean | null; featuredMoves?: Array<{ name: string; from: number; to: number; at: number }>; songRefit?: string; seconds: number };
      put({ state: "done", song: `/renders/${path.basename(out.songPath)}`, songSeconds: out.seconds, starVoiceApplied: out.voiceMatched, featuredHeard: out.featuredNames, featuredWhole: out.featuredWhole, featuredMoves: out.featuredMoves || [], songRefit: out.songRefit || "" });
    } catch (e) {
      put({ state: "failed", error: (e instanceof Error ? e.message : String(e)).slice(0, 400) });
    }
  })();
  return json({ id });
}
