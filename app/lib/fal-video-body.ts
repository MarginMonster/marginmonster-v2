/* WHAT WE ASK A fal IMAGE-TO-VIDEO ENGINE FOR — one pure function, so it can be read and tested.
 *
 * It used to be built inline in falVideoSubmit, where nothing checked it, and it cost real money:
 *
 *   The Kling 3 branch was written on 2026-11-06 for the film engine's DIALOGUE shots — sound on, ten
 *   seconds unless told otherwise. But Kling 3 Pro had been the DEFAULT motion engine since 10-13, and
 *   the callers that take the default pass no word about sound and, some of them, no length. So from
 *   that day every DEFAULT-engine clip was rendered WITH generated sound, and at ten seconds where no
 *   length was given: a cartoon ad's motion and an anthem's (ten seconds, sound), every scene of a kids'
 *   or sung film (five seconds, sound). Those pipelines lay their own voice and music over the picture
 *   — the clip's sound was thrown away. fal's own price page (read 2026-11-23): Kling 3 Pro is $0.112 a
 *   second silent and $0.168 with sound. A cartoon or anthem clip meant to cost 5 × $0.112 = $0.56 cost
 *   10 × $0.168 = $1.68; a film scene $0.84 instead of $0.56.
 *   (The Commercial was not on that branch: it is pinned to Kling 2.6 Pro — commercial-ad-pipeline.server.ts,
 *   motionEngine. But Kling 2.6 Pro DOES make sound, and makes it unless told not to: fal's schema for
 *   fal-ai/kling-video/v2.6/pro/image-to-video, read 2026-11-24, has `generate_audio` defaulting to TRUE,
 *   and fal's price page the same day says $0.07 a second silent, $0.14 with sound. Until 2026-11-24 this
 *   file sent it the Kling 2.5 body — `image_url` where its schema REQUIRES `start_image_url`, and no
 *   `generate_audio` — so every Commercial beat was either refused by fal and rendered on another host, or
 *   accepted and billed sound the Commercial lays its own voice and music over. Which of the two it was
 *   cannot be told without a paid call; the body below is what its schema asks for either way.)
 *
 *   The Kling 3 branch also left out `negative_prompt`, which Kling 3 takes: "no talking mouth" for a narrated
 *   cartoon, "nobody vanishes" for a kids' scene, "the product does not morph" never reached the model.
 *
 * The rules now, the same for every engine:
 *   - LENGTH is what the caller asked for, else the engine's own five seconds — never a silent ten. An
 *     engine that makes only some lengths gets the nearest one it makes (klingTwoSeconds, seedanceSeconds).
 *   - SOUND is asked for, never assumed: `generateAudio: true` and nothing else turns it on. A pipeline
 *     asks exactly when it ships the clip's own sound (a Creator video, a product video, a film's
 *     dialogue shot). One that lays its own track over the clip does not pay for sound it will discard.
 *     Every engine that CAN make sound (Kling 2.6, Kling 3, the O3 models, Veo, Seedance 2.5) is sent the
 *     flag every time: in fal's schemas (read 2026-11-24) all but the O3 models make sound when it is left out.
 *   - A NEGATIVE prompt goes to the Kling 2.x and Kling 3 engines (not the Omni "O3" models and not
 *     Seedance, whose schemas have no such field). Veo's schema DOES have one (fal, read 2026-11-24) and
 *     it has never been sent one — sending it would change what a premium engine draws, so that waits for
 *     a render somebody has looked at.
 */

export type FalVideoOpts = {
  startImage: string; prompt: string; negativePrompt?: string; durationSec?: number; generateAudio?: boolean;
  /** The frame the caller wants — "16:9" for a wide clip, anything else is vertical. Veo reads it, and so
   *  does the Omni reference endpoint; the other Kling and Seedance engines take no shape of their own and
   *  follow the seed image. */
  aspect?: string;
  /** Pictures the clip must ARRIVE at or keep to, named in the prompt as @Image1, @Image2… — read only by
   *  the Omni "reference-to-video" endpoint (a found-footage take starts off its subject and is told to
   *  find the scene "exactly as in @Image1": take.server.ts). */
  referenceImages?: string[];
  /** THE FRAME THE CLIP ENDS ON — read only by the Omni "O3" image-to-video endpoints, where fal's schema has it as
   *  `end_image_url`, "URL of the end frame image (optional)" (read 2026-11-25 for both o3/pro and o3/standard). An acted
   *  film's shot that SHUTS a door ends on the picture of it shut (place-state.ts, film-dialogue.server.ts): told in
   *  words, from a still with the door open, the engine never finished "zips the tent door shut" — the owner's tent
   *  films. Sent only when given, and to no other engine. */
  endImage?: string;
  /** OUR ACTORS AS KLING ELEMENTS (2026-12-06 — take-elements.ts): each stock actor in an acted take, as fal's Omni REFERENCE
   *  endpoint takes them — the frontal picture, 1–3 more angles, and the Kling voice bound to them when one was made — named
   *  in the prompt @Element1, @Element2… (at most three with a first frame: Kling 3.0 Omni's own limit). Read by that
   *  endpoint only; given them, it is also sent the take's end frame and the still's own frame, square included. Without
   *  them every body below is exactly what it was. */
  elements?: FalElement[];
  /** A CAMERA THAT DOES NOT MOVE — read only by Seedance 1 Pro Fast, where fal's schema has it as `camera_fixed`, a boolean,
   *  "Whether to fix the camera position" (read off the model's page 2026-12-14; the same field its Replicate twin takes —
   *  presenter-kit-core.ts's turntable). A told story's DETAIL scene asks for it (story-motion.server.ts). Sent only when
   *  asked: every other body is exactly what it was. */
  cameraFixed?: boolean;
  /** the picture's size — read by the engines a maker picks one on (Wan 3.0, Kling 4, Seedance 2.5); 720p when nobody says */
  resolution?: "720p" | "1080p";
};
/** One element, as fal's schema (KlingV3ComboElementInput, read 2026-12-05) has it: `frontal_image_url`,
 *  `reference_image_urls` ("1-3 images supported. At least one image is required"), `voice_id` (from create-voice). */
export type FalElement = { frontalImage: string; referenceImages: string[]; voiceId?: string };

/** What every motion clip is told NOT to do when its caller names nothing more specific. */
export const DEFAULT_NEGATIVE_PROMPT =
  "object disappearing, product vanishing, flickering, morphing, distortion, extra fingers, deformed hands, text, watermark";

/** Kling 3 / O3 take any whole second from 3 to 15, as a string. */
export function klingThreeSeconds(sec: number | undefined): number {
  const n = Math.round(Number(sec));
  return Number.isFinite(n) && n > 0 ? Math.max(3, Math.min(15, n)) : 5;
}

/** Kling 2.x (2.5 Turbo, 2.6) makes five seconds or ten and nothing else — `duration` "5" | "10" in fal's
 *  schemas and 5 | 10 in Replicate's (both read 2026-11-24). A caller asking for any other length gets the
 *  nearer of the two: up to seven seconds is five, anything longer is ten — so a fifteen-second Creator
 *  video picked on Kling 2.6 comes back ten seconds long, and a three-second ask comes back five. (It used
 *  to be sent as asked, which fal refuses for anything but 5 and 10.) Replicate's copies of these engines
 *  have always rounded this way (animate-engines.ts). */
export function klingTwoSeconds(sec: number | undefined): 5 | 10 {
  const n = Number(sec);
  return Number.isFinite(n) && n > 7 ? 10 : 5;
}

/** Seedance 2.5 makes any whole second from 4 to 30 (fal: "4"…"30"; Replicate: an integer, "from 4 to 30
 *  seconds" in its readme — both read 2026-11-24); nothing said is its five. */
export function seedanceSeconds(sec: number | undefined): number {
  const n = Math.round(Number(sec));
  return Number.isFinite(n) && n > 0 ? Math.max(4, Math.min(30, n)) : 5;
}

/** Does this model make its own sound when asked? (Kling 2.6, Kling 3, Kling O3, Veo, Seedance 2.5.) */
export function modelMakesSound(model: string): boolean {
  return /kling-video\/(?:v3|o3|v2\.6)\//.test(model) || /veo/.test(model) || /seedance-2\.5/.test(model);
}

/**
 * CHEAPER DIALOGUE ENGINES, ON TRIAL (fal's own pages, read 2026-11-30; Kling 3 Omni standard with sound is $0.112 a
 * second). Each makes speech from the prompt, from a first picture:
 *   (seedance15 — Seedance 1.5 Pro, ~$0.052/s at 720p — was the third: fal REMOVED it on 2026-11-11. REMOVED_ENDPOINTS.)
 *   pixverse6  — fal-ai/pixverse/v6/image-to-video · $0.060/s at 720p with sound · 1–15 s (a number) · prompt ≤ 2048 bytes
 *   wan26f     — wan/v2.6/image-to-video/flash · $0.05/s at 720p · "5" | "10" | "15" only · prompt ≤ 1500 characters
 */
export const TRIAL_DIALOGUE_ENGINES: Readonly<Record<string, { model: string; name: string; promptMax: number; perSecond: number }>> = {
  pixverse6: { model: "fal-ai/pixverse/v6/image-to-video", name: "PixVerse v6", promptMax: 2000, perSecond: 0.06 },
  wan26f: { model: "wan/v2.6/image-to-video/flash", name: "Wan 2.6 Flash", promptMax: 1500, perSecond: 0.05 },
};
/** ENDPOINTS THE PROVIDER HAS REMOVED (fal's own page: "This model was removed on November 11, 2026. API requests are no
 *  longer supported." — read 2026-12-14). Nothing offered and no default may name one (tests/removed-endpoints-1214.test.ts),
 *  and falVideoBody refuses to build a request for one: a call to a dead endpoint is a failed shot nobody chose. */
export const REMOVED_ENDPOINTS: readonly string[] = ["fal-ai/bytedance/seedance/v1.5/pro/image-to-video"];
/** THE ENGINE A DRAWN (ANIME) FILM IS MADE ON, when it is a cheaper one on trial — "" is none: the film's own engine,
 *  Kling 3 Omni. (The owner, 2026-11-30, of the same script on Kling, Seedance and PixVerse — "Quality wise they all look
 *  similar tbh" — so anime ran on Seedance 1.5 Pro, the cheapest that held; fal removed that endpoint on 2026-11-11 and
 *  every drawn shot since was refused there and made on Kling 3 by the fall-back. Now it is asked of Kling 3 at once — what
 *  `ANIME_ENGINE=kling` always did. A key of TRIAL_DIALOGUE_ENGINES here puts drawn films on that engine instead.) */
export const ANIME_DIALOGUE_ENGINE: string = "";
export const trialEngineOf = (key: unknown): string => (typeof key === "string" && Object.prototype.hasOwnProperty.call(TRIAL_DIALOGUE_ENGINES, key) ? key : "");
/** Wan 2.6 Flash makes five, ten or fifteen seconds: the shortest that holds the shot. */
export function wanFlashSeconds(sec: number | undefined): 5 | 10 | 15 {
  const n = Number(sec);
  return !Number.isFinite(n) || n <= 5 ? 5 : n <= 10 ? 10 : 15;
}

export function falVideoBody(model: string, opts: FalVideoOpts): Record<string, unknown> {
  if (REMOVED_ENDPOINTS.includes(model)) throw new Error(`${model} was removed by its provider - nothing is sent to it`);
  if (/seedance\/v1\.5\//.test(model)) {
    const n = Math.round(Number(opts.durationSec));
    return {
      prompt: opts.prompt, image_url: opts.startImage, resolution: "720p",
      aspect_ratio: opts.aspect === "16:9" || opts.aspect === "1:1" || opts.aspect === "9:16" ? opts.aspect : "auto",
      duration: String(Number.isFinite(n) && n > 0 ? Math.max(4, Math.min(12, n)) : 5),
      generate_audio: opts.generateAudio === true,
      ...(opts.endImage ? { end_image_url: opts.endImage } : {}),
    };
  }
  if (/pixverse\/v6\//.test(model)) {
    const n = Math.round(Number(opts.durationSec));
    return {
      prompt: opts.prompt, image_url: opts.startImage, resolution: "720p",
      duration: Number.isFinite(n) && n > 0 ? Math.max(1, Math.min(15, n)) : 5,
      generate_audio_switch: opts.generateAudio === true,
      negative_prompt: opts.negativePrompt || DEFAULT_NEGATIVE_PROMPT,
    };
  }
  if (/^wan\/v2\.6\/image-to-video\/flash$/.test(model)) {
    return {
      prompt: opts.prompt, image_url: opts.startImage, resolution: "720p",
      duration: String(wanFlashSeconds(opts.durationSec)),
      generate_audio: opts.generateAudio === true, multi_shots: false, enable_prompt_expansion: false,
      negative_prompt: (opts.negativePrompt || DEFAULT_NEGATIVE_PROMPT).slice(0, 500),
    };
  }
  if (/veo/.test(model)) {
    // Veo makes sound UNLESS TOLD NOT TO (fal's page, 2026-11-23: generate_audio defaults to true, $0.15 a
    // second against $0.10 silent). The flag used to be left out for callers that did not ask — which is
    // asking for sound and paying for it. It is always sent now, true only when asked.
    // The frame: Veo takes "16:9" or "9:16" (and crops any other seed to fit). It was always told 9:16, so a
    // WIDE Creator video picked on Ultra came back vertical, failed the shape check and was refunded in full.
    return { prompt: opts.prompt, image_url: opts.startImage, aspect_ratio: opts.aspect === "16:9" ? "16:9" : "9:16", generate_audio: opts.generateAudio === true };
  }
  if (/kling-video\/(?:v3|o3)/.test(model)) {
    // Kling 3.0 / O3. V3's seed frame is `start_image_url`; O3 uses `image_url`. Both take a string
    // `duration` (3–15) and `generate_audio`. No aspect flag — the output follows the seed image's shape.
    const omni = /\/o3\//.test(model);
    if (omni && /\/reference-to-video$/.test(model)) {
      // THE OMNI REFERENCE ENDPOINT (fal's schema, read 2026-11-24): the first frame is `start_image_url`
      // (not `image_url`), the reference pictures are `image_urls` (at most four), and — having no single
      // seed to take its shape from — it is told the frame.
      // OUR ACTORS AS ELEMENTS (2026-12-06 — take-elements.ts; FalVideoOpts.elements): an acted take asked here with its
      // actors is the take as today's image-to-video asks it — the still, the frame it ENDS on (S12: a shut door stays shut;
      // fal's schema has end_image_url here too), sound, the length — plus the actors, and the still's own frame, square
      // included (the schema's enum is 16:9 | 9:16 | 1:1, its default 16:9). The thirteenth film's shot 6 on the bench: her
      // face held through the take (Facenet 0.39–0.45 against 0.70–0.76 today), the costume held, the line said word for word.
      // No elements: the body below, exactly as before.
      const els = (opts.elements || []).filter((e) => !!e && !!e.frontalImage && (e.referenceImages || []).some(Boolean)).slice(0, 3);
      if (els.length) {
        return {
          prompt: opts.prompt,
          start_image_url: opts.startImage,
          ...(opts.endImage ? { end_image_url: opts.endImage } : {}),
          elements: els.map((e) => ({ frontal_image_url: e.frontalImage, reference_image_urls: e.referenceImages.filter(Boolean).slice(0, 3), ...(e.voiceId ? { voice_id: e.voiceId } : {}) })),
          duration: String(klingThreeSeconds(opts.durationSec)),
          generate_audio: opts.generateAudio === true,
          aspect_ratio: opts.aspect === "16:9" || opts.aspect === "1:1" ? opts.aspect : "9:16",
        };
      }
      const refs = (opts.referenceImages || []).filter(Boolean).slice(0, 4);
      return {
        prompt: opts.prompt,
        start_image_url: opts.startImage,
        ...(refs.length ? { image_urls: refs } : {}),
        duration: String(klingThreeSeconds(opts.durationSec)),
        generate_audio: opts.generateAudio === true,
        aspect_ratio: opts.aspect === "16:9" ? "16:9" : "9:16",
      };
    }
    return {
      prompt: opts.prompt,
      ...(omni ? { image_url: opts.startImage } : { start_image_url: opts.startImage }),
      // (the frame the shot ends on — the O3 models only, and only when the caller has one: FalVideoOpts.endImage)
      ...(omni && opts.endImage ? { end_image_url: opts.endImage } : {}),
      duration: String(klingThreeSeconds(opts.durationSec)),
      generate_audio: opts.generateAudio === true,
      ...(omni ? {} : { negative_prompt: opts.negativePrompt || DEFAULT_NEGATIVE_PROMPT }),
    };
  }
  if (/^alibaba\/wan-3\.0\/image-to-video$/.test(model)) {
    // WAN 3.0 (fal's schema, read 2027-01-01): start_image_url, a whole number of seconds, `audio` and `enable_prompt_expansion`, which
    // both DEFAULT TO TRUE — a clip under a song needs no sound, and an engine that rewrites the prompt films something else.
    return { prompt: opts.prompt, start_image_url: opts.startImage, resolution: opts.resolution || "720p", duration: seedanceSeconds(opts.durationSec), audio: opts.generateAudio === true, enable_prompt_expansion: false };
  }
  if (/^kling\/v4\/image-to-video$/.test(model)) {
    // KLING 4 (fal's schema, read 2027-01-01): start_image_url, a whole number of seconds from 3 to 30, its size; no sound flag and no
    // negative_prompt in it. (Its resolution defaults to 1080p: always sent.)
    return { prompt: opts.prompt, start_image_url: opts.startImage, resolution: opts.resolution || "720p", duration: seedanceSeconds(opts.durationSec) };
  }
  if (/seedance-2\.5/.test(model)) {
    // SEEDANCE 2.5 (bytedance/seedance-2.5/image-to-video; fal's schema, read 2026-11-24): image_url,
    // duration "4"…"30", resolution (720p keeps COGS sane), and generate_audio — which DEFAULTS TO TRUE, so
    // leaving it out (as this did) asked for sound on every clip. fal bills the same with or without it, so
    // that cost nothing; it is sent now so a clip has sound only when its pipeline ships the sound, as on
    // every other engine. No negative_prompt in its schema, and its aspect_ratio is always "auto" for
    // image-to-video (the clip takes the seed's shape), so neither is sent.
    return { prompt: opts.prompt, image_url: opts.startImage, resolution: opts.resolution || "720p", duration: String(seedanceSeconds(opts.durationSec)), generate_audio: opts.generateAudio === true };
  }
  if (/seedance/.test(model)) {
    // SEEDANCE 1 PRO FAST (story-motion.ts; fal's schema, read 2026-11-24): image_url, duration "2"…"12",
    // resolution (its default is 1080p — asked for by name), no sound, no negative_prompt, and an "auto" aspect
    // that follows the seed. Its one caller asks a whole second from 2 to 12 (motionSeconds). (720p until the
    // owner, 2026-11-25, of the stories' "rough" look: "yes obviously upgrade the best image possible".)
    return { prompt: opts.prompt, image_url: opts.startImage, resolution: "1080p", duration: String(opts.durationSec ?? 5), ...(opts.cameraFixed === true ? { camera_fixed: true } : {}) };
  }
  if (/kling-video\/v2\.6\//.test(model)) {
    // KLING 2.6 PRO (fal's schema, read 2026-11-24): required ["prompt", "start_image_url"] — its seed is
    // `start_image_url`, not the `image_url` of Kling 2.5 below — duration "5" | "10", negative_prompt, and
    // generate_audio, which DEFAULTS TO TRUE: $0.14 a second with sound against $0.07 silent (fal's price
    // page, the same day). So the flag is always sent, true only when asked.
    return {
      prompt: opts.prompt,
      start_image_url: opts.startImage,
      duration: String(klingTwoSeconds(opts.durationSec)),
      generate_audio: opts.generateAudio === true,
      negative_prompt: opts.negativePrompt || DEFAULT_NEGATIVE_PROMPT,
    };
  }
  // KLING 2.5 TURBO PRO (fal's schema, read 2026-11-24): required ["prompt", "image_url"], duration "5" | "10",
  // negative_prompt; it makes no sound and has no flag for it.
  return {
    prompt: opts.prompt,
    image_url: opts.startImage,
    duration: String(klingTwoSeconds(opts.durationSec)),
    negative_prompt: opts.negativePrompt || DEFAULT_NEGATIVE_PROMPT,
  };
}
