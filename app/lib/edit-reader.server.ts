/* THE EDIT READER: a small writer that reads what the maker typed over a scene and says what kind of edit it is.
 *
 * The owner, 2026-12-26: "There shouldn't be a toggle, it should accurately understand request. If we need a small writer to
 * help get edits accurate then so be it." A scene edit is one of two orders to the engine, and they cannot be one prompt: a
 * SMALL fix holds the whole scene still but the thing named; a BIG change remakes the scene to the words. Which one it is, whether
 * what is HEARD changes, and whether WRITING on a thing changes are all in the maker's words — so the words are read, by a
 * writer that also looks at a frame of the scene, and nobody is asked to pick.
 *
 * It never invents: the instruction it hands on is the maker's request made literal, with every spoken line kept word for word.
 * Any failure here falls back to the plain word-matching rules in cut-edit.ts, so a reader that is down never costs an edit. */
import { anthropicText, anthropicVision } from "./anthropic.server";
import { editPlanOf, type EditPlan, type EditHeard } from "./cut-edit";

const HEARD = (h?: EditHeard | null): string => !h || !(h.before || h.during || h.after) ? "" : `
What is said in the film around this scene (heard from its sound; speakers are not named):
- just BEFORE the scene: ${h.before ? `"${h.before}"` : "(nothing said)"}
- IN the scene as it is now: ${h.during ? `"${h.during}"` : "(nothing said)"}
- just AFTER the scene: ${h.after ? `"${h.after}"` : "(nothing said)"}
Use this to understand what they mean ("what she said", "his answer", "that line") and to make any line you write belong in this conversation.
`;
export const EDIT_READER_ASK = (words: string, seconds: number, hasFrame: boolean, heard?: EditHeard | null): string => `A film maker is editing ONE scene of their film (${seconds.toFixed(1)} seconds long) with an AI video-editing model. ${hasFrame ? "The picture is a frame from the middle of that scene. " : ""}They typed this request:

"""${words}"""
${HEARD(heard)}
Their words are sent to the video model exactly as typed. You do NOT rewrite them. Answer only this:

size — "small" when the scene stays the scene it is and named things change: a door shut, an expression, an object removed, a line of dialogue changed, a colour, a prop. SEVERAL small things at once are still "small". "big" ONLY when the people must do something different with their bodies or the camera must differ: someone enters, leaves, stands, walks, fights, a new framing, a different place. When in doubt, "small".

sound — true only when what is HEARD must change: someone says something different, a line is added or removed, a voice, music or a noise changes. Also true when they ask for someone to say, ask, answer or react out loud without giving the words. Writing on an object is not sound.

writing — true only when readable text on something IN the picture must change or appear (a sign, a page, a label, a screen).

line — ONLY when sound is true because of speech AND their request has no quote marks: the exact words to be spoken in the scene after the edit, and nothing else. If their own words contain what should be said ("have him ask what would that mean"), use exactly those words ("What would that mean?"). If they gave no words ("he asks her about it"), write ONE short line a real person would say at that moment, answering what was said just before the scene, speakable in ${seconds.toFixed(1)} seconds (about two and a half words a second), plain everyday speech. Never include the line that is spoken now, never mention what is not said. Otherwise an empty string.

speaker — when line is not empty: who says it, by what can be SEEN, in a few words ("the bearded man", "the woman in the green coat"). Otherwise an empty string.`;

const SCHEMA = { type: "object", properties: { size: { type: "string", enum: ["small", "big"] }, sound: { type: "boolean" }, writing: { type: "boolean" }, speaker: { type: "string" }, line: { type: "string" } }, required: ["size", "sound", "writing", "speaker", "line"] } as const;

/** Read the request. `frameUrl` is a public still of the scene, or "" for none. Never throws: the fallback is returned. */
export async function readEdit(words: string, seconds: number, frameUrl: string, fallback: EditPlan, heard?: EditHeard | null): Promise<EditPlan> {
  // (the owner 12-26: "The writer could think and help with edits behind the scenes" — sonnet-5 thinks by default; the words-only pass asks for it outright)
  const opts = { model: "claude-sonnet-5", maxTokens: 1500, jsonSchema: { name: "edit_plan", description: "What kind of edit the film maker asked for, and the instruction for the video model", schema: SCHEMA as unknown as Record<string, unknown> } };
  for (const withFrame of frameUrl ? [true, false] : [false]) {
    try {
      const raw = withFrame ? await anthropicVision(EDIT_READER_ASK(words, seconds, true, heard), [frameUrl], opts) : await anthropicText(EDIT_READER_ASK(words, seconds, false, heard), { ...opts, think: "medium" as const });
      const plan = editPlanOf(raw, fallback);
      if (plan.read) return plan;
    } catch (e) { console.warn(`[edit-reader] ${withFrame ? "with the frame" : "words only"} failed: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
  }
  return fallback;
}
