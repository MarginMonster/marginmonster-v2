/* MUSIC VIDEO TEMPLATES — where and how the whole video is filmed (the owner, 2026-12-31, with a screenshot of a singer
 * filmed on a phone in a recording booth, one lyric line in plain white type across the frame: "Studio template for
 * Easymode music video").
 *
 * A template changes what the WRITER is told about the pictures, nothing else: the song is written, sung and fitted as
 * any other. The first one is the STUDIO SESSION — the artist records this very song in a studio's vocal booth and a
 * friend films it on a phone. One room for the whole video, so each scene is another ANGLE of the same session.
 *
 * Nothing is carried beside the script: whether a video IS a studio session is read off its scenes' own words
 * (isStudioSession) — so the storyboard, the render and a resumed job all agree with what the maker sees and edits. */

export type MvSet = "studio";
export const MV_SETS: ReadonlyArray<{ key: MvSet; label: string; line: string }> = [
  { key: "studio", label: "Studio session", line: "Your artist records the song in a studio booth, filmed on a phone." },
];
export const mvSetOf = (v: unknown): MvSet | "" => (MV_SETS.some((s) => s.key === v) ? (v as MvSet) : "");

/** What each VISUAL is, for a studio session (it stands where the "a different location in every scene" rule does).
 *  THE MOUTH: the lip-sync moves the singer's mouth, so the pop filter never covers it and nobody is in full profile. */
export const studioVisualRule = (): string =>
  `• VISUAL — what we SEE in that scene, in at most 40 words. THIS VIDEO IS A STUDIO SESSION: the artist is recording this very song, and a friend films it on a phone. EVERY scene is inside the SAME recording studio — its vocal booth (grey fabric acoustic panels, a large silver condenser microphone on a boom stand with a round black pop filter, a music stand with a lyric sheet, a wood-framed window onto the control room) or the control room behind that window (a mixing desk, studio monitors, a worn sofa). Never anywhere else: no stage, no audience, no street. For variety each scene is a different ANGLE or moment of the same session — at the microphone seen from the front-left, close on the face beside the pop filter, through the control-room glass, the whole booth from its doorway, at the desk hearing it back. THE MOUTH IS ALWAYS IN VIEW: the pop filter stands just to one side of the artist's lips or below the chin, never across them, and the artist is turned three-quarters toward the camera, never in full profile and never from behind. Ordinary indoor light from ceiling downlights, the same in every scene; handheld at eye level, a phone's plain look — no stage lighting, no smoke, no lens flare. ONE moment — a single frame of film, never a sequence of actions. Begin every VISUAL with "In the recording studio". NO on-screen text, logos or real named people.\n`;

/** …and the microphone rule that goes with it (the everyday rule is "most music videos have none"). */
export const studioMicRule = (featured: boolean): string =>
  `MICROPHONES — in every PERFORMANCE the singer is at the studio's ONE big microphone, studio headphones on, singing into it${featured ? " (a featured singer steps up to that same microphone for their own verse)" : ""}. Nobody holds a microphone in their hand and there is never a second one. In a CUT SCENE nobody sings: headphones round the neck — reading the lyric sheet, nodding to the playback at the desk, a laugh between takes.\n`;

/** Co-stars in a studio are in the ROOM, not dancing on a set. */
export const STUDIO_COSTARS = `IN THIS STUDIO the co-stars are in the room too — on the sofa, at the desk, or watching through the glass, nodding along — never dancing, never on a set.\n`;

/** The look the pictures are finished in (it stands where the genre's "PREMIUM … music video" look does). */
export const STUDIO_LOOK = "a real recording-studio session filmed on a friend's phone — the vocal booth's grey acoustic panels, a large condenser microphone with a round pop filter, studio headphones, everyday clothes; ordinary warm ceiling light, handheld and candid, natural skin; no stage lighting, no smoke, not glossy";

/** A video IS a studio session when most of its scenes say so in their own words. */
export function isStudioSession(visuals: ReadonlyArray<string | null | undefined>): boolean {
  const v = visuals.map((x) => (x || "").trim()).filter(Boolean);
  if (v.length < 1) return false;
  const hits = v.filter((x) => /\b(?:recording studio|vocal booth|control room|studio booth)\b/i.test(x)).length;
  return hits >= Math.max(1, Math.ceil(v.length * 0.7));
}

/* WHAT EACH SCENE IS in a studio session. The everyday shot list is three performances in eight scenes, the rest cut
 * scenes of places, dancing and arriving — and the first live studio test (2026-12-31, 3 scenes) came back with ONE scene
 * sung and two of the artist standing about. Someone recording a song is AT THE MICROPHONE: here every scene is a
 * performance but one in four, which is a break in the session — and the video always ends on a performance. */
export function studioRole(i: number, n: number): "perform" | "broll" {
  return i % 4 === 2 && i !== n - 1 ? "broll" : "perform";
}
const STUDIO_PERFORM = [
  "PERFORMANCE — the artist sings at the studio microphone, medium shot from the front-left, turned three-quarters to the phone",
  "PERFORMANCE — the artist sings at the microphone, a closer shot from the other side, the pop filter beside the mouth",
  "PERFORMANCE — the artist sings at the microphone, a wider shot from the booth doorway that shows the room",
  "PERFORMANCE — the artist sings at the microphone, a low angle from beside the music stand, the face clear",
];
const STUDIO_BREAK = [
  "CUT SCENE — a break in the session: in the control room hearing the take back at the mixing desk; not singing",
  "CUT SCENE — a break in the session: in the booth, headphones round the neck, reading over the lyric sheet on the music stand; not singing",
];
/** the line of the shot list for scene i (each performance and each break a different angle from the last) */
export function studioShotNote(role: "perform" | "broll", i: number): string {
  const pool = role === "perform" ? STUDIO_PERFORM : STUDIO_BREAK;
  const k = role === "perform" ? i - Math.floor((i + 1) / 4) : Math.floor(i / 4);
  return pool[((k % pool.length) + pool.length) % pool.length];
}
