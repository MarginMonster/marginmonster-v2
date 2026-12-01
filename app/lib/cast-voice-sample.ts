/* THE CAST'S OWN VOICES, BY THEIR SAMPLES.
 *
 * Every member of the stock cast has a designed voice and a recorded sample of it (public/voices/<id>.mp3 — the one the
 * Presenters page plays). An acted film's lines are spoken by the video engine in a voice of its own, a new one in
 * every shot: the owner, of "Nine, She Never Sleeps" (2026-12-01): "one of the lines she has a strong Hispanic accent,
 * the beginning she does not" and "The voices of our cast should carry over right?". The older re-voice
 * (singing-voice.server.ts → revoiceClip) trains a model from the speech engine and so cannot do a designed voice —
 * which is every stock actor. A line is instead CONVERTED to the sample's voice with no training at all
 * (singing-voice.server.ts → revoiceClipFromSample), its timing and so its lips kept.
 *
 * This file is the pure part: which sample is whose. No imports at all, so the page, the server and a test read it. */

/** A stock cast member's sample, as a path under the site's own root — by the PORTRAIT they were cast with
 *  ("/avatars/valentina_2.jpg" → "/voices/valentina.mp3"): the surest sign of who a cast member is. A stock actor keeps
 *  their sample whatever voice id their casting arrived with, and somebody's own presenter who merely shares a stock
 *  name (their portrait is an upload) never gets a stock voice. "" for anything else. (tests/cast-voice-sample.test.ts
 *  holds every stock actor to having the file; a sample that is ever missing fails open — the line keeps the voice it
 *  had.) */
export function castSampleByFace(faceUrl: string | null | undefined): string {
  const m = /\/avatars\/([a-z0-9-]{1,40})_\d+\.(?:jpe?g|png|webp)(?:[?#].*)?$/i.exec(String(faceUrl || ""));
  return m ? `/voices/${m[1].toLowerCase()}.mp3` : "";
}

/** The switch: CAST_VOICES=off leaves every line in the voice the video engine gave it. */
export const castVoicesOn = (env: Record<string, string | undefined> = process.env): boolean => String(env.CAST_VOICES || "").trim().toLowerCase() !== "off";
