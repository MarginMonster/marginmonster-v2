/* MAKE THE SONG, AND LET THEM HEAR IT — before one picture or one second of video is made (the owner, 2027-01-01: "if they like
 * they make video"). A RESOURCE route (no component), for whoever is signed in.
 *
 *   POST  treatment (the song as it was written: title, musicMood, scenes), genre, sceneSeconds, style, note, topic; who sings
 *         (star, starName, starGender, singVoice, cast [{img,name,gender}], features [name]);
 *         and, to change a song already heard: `beat` (what they want of the beat, in their words) and/or `words` (the whole
 *         lyric, as lines) → { job } — a ticket — or { error }; with `patch` (the id of the song they heard) only the lines that
 *         changed are sung again, in their place (song-repair.server.ts)
 *   GET   ?id=<ticket> → { state, payload?: { song: { id, url, seconds }, treatment } | { error } }
 *
 * The song is the Music Video's OWN song stage (generateMusicVideo songOnly), so what is heard here is what the video is made of:
 * mv-own-song.server.ts keeps it, and the job is handed that very file. Free, SONGS_A_DAY times a day. */
import path from "node:path";
import { json, type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { getWebIdentity } from "../lib/web-auth.server";
import { isAdminEmail } from "../lib/admin.server";
import { MAX_COSTARS } from "../lib/mv-cast";
import { MV_MAX_SECONDS } from "../lib/mv-pace";

type Scene = { visual: string; caption?: string; kind?: string; singer?: string; [k: string]: unknown };
const str = (v: unknown, max: number): string => (typeof v === "string" ? v.trim().slice(0, max) : "");
const arr = (raw: unknown): unknown[] => { try { const a = JSON.parse(String(raw || "")); return Array.isArray(a) ? a : []; } catch { return []; } };
const SIGN_IN = "Sign in first.";
const FAILED = "We couldn't sing it this time. Try again in a moment.";
const NOT_PATCHED = "We couldn't change just that part. Your song is safe, just as it was.";

export async function loader({ request }: LoaderFunctionArgs) {
  const who = await getWebIdentity(request);
  if (!who) return json({ error: SIGN_IN }, { status: 401 });
  const { scriptJobState } = await import("../lib/script-jobs.server");
  return json(scriptJobState(who.shop.id, new URL(request.url).searchParams.get("id")), { headers: { "Cache-Control": "no-store" } });
}

export async function action({ request }: ActionFunctionArgs) {
  const who = await getWebIdentity(request);
  if (!who) return json({ error: SIGN_IN }, { status: 401 });
  const shop = who.shop;
  if (!shop.activePlan?.active) return json({ error: "Pick a plan to make a song." }, { status: 403 });
  const form = await request.formData();
  let sent: { title?: unknown; musicMood?: unknown; scenes?: unknown; [k: string]: unknown } = {};
  try { sent = JSON.parse(String(form.get("treatment") || "{}")); } catch { /* refused below */ }
  const sceneSeconds = Number(form.get("sceneSeconds")) === 5 ? 5 : 10;
  const scenes = (Array.isArray(sent.scenes) ? (sent.scenes as Scene[]) : []).filter((s) => s && typeof s.visual === "string").slice(0, Math.floor(MV_MAX_SECONDS / sceneSeconds));
  // (ONE scene is a song: a ten-second video in a genre that cuts slow — country — is a single ten-second scene, and its one hook
  //  was refused here as "Write the words first." with the words on the page: the country walk, 2027-01-02)
  if (scenes.length < 1) return json({ error: "Write the words first." }, { status: 400 });

  const { genreOrDefault, GENRES } = await import("../lib/film-engine.server");
  const genre = genreOrDefault(str(form.get("genre"), 20));
  const words = String(form.get("words") || "");
  const beat = str(form.get("beat"), 600);
  const star = str(form.get("star"), 2000), starName = str(form.get("starName"), 60);
  const starGender = form.get("starGender") === "f" ? "f" as const : form.get("starGender") === "m" ? "m" as const : undefined;
  const cast = (arr(form.get("cast")) as Array<{ img?: unknown; name?: unknown; gender?: unknown }>).map((c) => ({ img: str(c?.img, 2000), name: str(c?.name, 40), gender: c?.gender === "f" ? "f" as const : c?.gender === "m" ? "m" as const : undefined })).filter((c) => c.img && c.name).slice(0, MAX_COSTARS);
  const features = arr(form.get("features")).map((f) => str(f, 40).toLowerCase()).filter(Boolean);
  const wantsVoice = form.get("singVoice") === "1";
  // (the beat they made, to be sung over: only a beat file of ours is taken — beat-combine.server.ts)
  const beatFile = str(form.get("beatFile"), 80);
  const asked = `${str(form.get("note"), 300)} ${str(form.get("topic"), 300)} ${beat}`;

  const { archiveSong, mayMakeSong, keepSong, changeBeat, SONGS_A_DAY } = await import("../lib/mv-own-song.server");
  if (!isAdminEmail(who.account.email) && !mayMakeSong(shop.id)) return json({ error: `That's ${SONGS_A_DAY} songs today. More tomorrow, or make the video with the one you have.` }, { status: 429 });
  const { startScriptJob } = await import("../lib/script-jobs.server");
  const patchOf = str(form.get("patch"), 20);
  if (patchOf) {
    const { songOf } = await import("../lib/mv-own-song.server");
    const { lineRuns, lyricLinesOf, putLines, songLines, sungCaptions } = await import("../lib/mv-own-song");
    const had = songOf(shop.id, patchOf);
    const was = had ? songLines(had.captions, had.kept) : [], now = lyricLinesOf(words), runs = lineRuns(was, now);
    if (!had || !runs || had.captions.length !== scenes.length) return json({ error: NOT_PATCHED }, { status: 409 });
    const job = startScriptJob(shop.id, "song", async () => {
      const { repairLines } = await import("../lib/song-repair.server");
      const file = path.basename(runs.length ? await repairLines({ songPath: had.path, was, now, runs }) : had.file);
      const captions = putLines(had.captions, had.kept, now);
      const treatment = { ...sent, title: str(sent.title, 120), musicMood: str(sent.musicMood, 900), scenes: scenes.map((s, i) => ({ ...s, visual: s.visual.slice(0, 900), caption: captions[i] })) };
      const { id: _id, at: _at, path: _path, ...same } = had;
      const song = keepSong({ ...same, file, captions, treatment });
      if (runs.length) await archiveSong({ shopId: shop.id, file, title: treatment.title, captions: sungCaptions(captions, had.kept), mood: treatment.musicMood, genre: had.genre, seconds: had.seconds || 0, ...(song.setup ? { songId: song.id } : {}) });
      return json({ song: { id: song.id, url: `/renders/${file}`, seconds: had.seconds || scenes.length * sceneSeconds, voiced: had.voiced, ...(had.kept?.length ? { kept: had.kept } : {}) }, treatment });
    }, { error: NOT_PATCHED }, "song", { part: "song", title: str(sent.title, 120) });
    return json({ job });
  }
  const job = startScriptJob(shop.id, "song", async () => {
    const { lyricLinesOf, spreadLines, beatShown, readSongSetup, sungCaptions } = await import("../lib/mv-own-song");
    const { hardBrief, hitsHard, subgenreOf } = await import("../lib/mv-songcraft");
    const style = str(form.get("style"), 30);
    const lines = lyricLinesOf(words);
    const caps = lines.length ? spreadLines(lines, scenes.length) : null;
    let mood = str(sent.musicMood, 900);
    if (beat) {
      let next = beat;
      try { next = await changeBeat(beatShown(mood), beat, GENRES[genre].label); }
      catch (e) { console.error(`[mv-song] the beat is sung as it was typed: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
      // (rap and rock keep hitting hard unless what was asked is soft — and then it is theirs, as they said it)
      mood = hitsHard(genre, style, asked) ? hardBrief({ genre, mood: next, asked: `${subgenreOf(genre, style)?.sound || ""} ${beat}` }) : next;
    }
    const treatment = { ...sent, title: str(sent.title, 120), musicMood: mood, scenes: scenes.map((s, i) => ({ ...s, visual: s.visual.slice(0, 900), caption: caps ? caps[i] : str(s.caption, 400) })) };

    const { singVoiceForImg } = await import("../lib/mv-voices.server");
    const starVoice = wantsVoice && star ? await singVoiceForImg(shop.id, star) : null;
    const featureVoices: Array<{ name: string; voiceId: string; pitch: number; gender: "m" | "f" }> = [];
    for (const c of cast) if (features.includes(c.name.toLowerCase())) { const v = await singVoiceForImg(shop.id, c.img); if (v) featureVoices.push({ name: c.name, ...v }); }
    const { generateMusicVideo } = await import("../lib/music-video-pipeline.server");
    const out = JSON.parse(await generateMusicVideo({
      shopId: shop.id, topic: str(form.get("topic"), 300), genre, sceneCount: scenes.length, sceneSeconds,
      treatment: treatment as unknown as NonNullable<Parameters<typeof generateMusicVideo>[0]["treatment"]>, songOnly: true,
      artistName: starName || undefined, artistGender: starGender, castNames: cast.map((c) => c.name),
      castGenders: cast.filter((c) => c.gender).map((c) => ({ name: c.name, gender: c.gender! })),
      castExtra: cast.map((c) => ({ img: c.img, name: c.name })),
      ...(beatFile && !beat ? { beatFile } : {}),
      ...(starVoice ? { singVoice: true, artistVoiceId: starVoice.voiceId } : {}),
      ...(featureVoices.length ? { featureVoices } : {}),
    })) as { songPath: string; overBeat?: boolean; voiceMatched?: boolean; featuredNames?: string[]; seconds?: number; kept?: number[] | null };
    const file = path.basename(out.songPath);
    // (the scenes as they stand NOW: a featured singer's scene may have changed places with the line it sings)
    const song = keepSong({ shopId: shop.id, file, captions: treatment.scenes.map((s) => s.caption || ""), sceneSeconds, genre, star, voiced: !!out.voiceMatched, featured: out.featuredNames || [], askedVoice: !!starVoice, askedFeatures: featureVoices.map((v) => v.name), ...(out.kept?.length ? { kept: out.kept } : {}), title: treatment.title, seconds: out.seconds || scenes.length * sceneSeconds, treatment, setup: readSongSetup(String(form.get("setup") || "")) });
    await archiveSong({ shopId: shop.id, file, title: treatment.title, captions: sungCaptions(song.captions, song.kept), mood, genre, seconds: song.seconds || 0, ...(song.setup ? { songId: song.id } : {}) });
    return json({ song: { id: song.id, url: `/renders/${file}`, seconds: out.seconds || scenes.length * sceneSeconds, voiced: song.voiced, ...(out.overBeat ? { overBeat: true } : {}), ...(song.kept?.length ? { kept: song.kept } : {}) }, treatment });
  }, { error: FAILED }, "song", { part: "song", title: str(sent.title, 120) });
  return json({ job });
}
